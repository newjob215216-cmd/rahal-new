/* Read-only same-file mmap/loader experiment; no ptrace, privilege, DB or addon.
 * The canonical FD stays open through dlopen, mmap, maps/statx and teardown. */
#define _GNU_SOURCE
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/statfs.h>
#include <sys/sysmacros.h>
#include <sys/syscall.h>
#include <linux/stat.h>
#include <dlfcn.h>
#include <fcntl.h>
#include <unistd.h>
#include <errno.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static void text(const char *s){
  putchar('"');for(;*s;s++){unsigned char c=(unsigned char)*s;
    if(c=='"'||c=='\\')printf("\\%c",c);
    else if(c<32)printf("\\u%04x",c);else putchar(c);
  }putchar('"');
}
static void sx(const char *stage,int fd,const char *path){
  struct statx x={0};errno=0;
  int rc=(int)syscall(SYS_statx,fd,path,AT_EMPTY_PATH,STATX_BASIC_STATS|STATX_MNT_ID,&x),error=errno;
  printf("{\"event\":\"statx\",\"stage\":");text(stage);
  printf(",\"result\":%d,\"errno\":%d,\"mask\":%u,\"devMajor\":%u,\"devMinor\":%u,\"inode\":%llu,\"mountId\":%llu,\"mode\":%u,\"links\":%u,\"size\":%llu",
    rc,error,x.stx_mask,x.stx_dev_major,x.stx_dev_minor,(unsigned long long)x.stx_ino,
    (unsigned long long)x.stx_mnt_id,x.stx_mode,x.stx_nlink,(unsigned long long)x.stx_size);
  struct statx unique={0};errno=0;
  unsigned requested=STATX_BASIC_STATS|STATX_MNT_ID|0x4000U;
  int urc=(int)syscall(SYS_statx,fd,path,AT_EMPTY_PATH,requested,&unique);
  printf(",\"requestedMask\":%u,\"uniqueRequestedMask\":%u,\"uniqueMountRequestResult\":%d,\"uniqueMountErrno\":%d,\"uniqueMountMask\":%u,\"uniqueMountId\":%llu,\"uniqueSupported\":%s}\n",
    STATX_BASIC_STATS|STATX_MNT_ID,requested,urc,errno,unique.stx_mask,(unsigned long long)unique.stx_mnt_id,
    urc==0&&(unique.stx_mask&0x4000U)?"true":"false");
}
static void maps(const char *stage,const char *canonical,void *control,int *attempted){
  FILE *f=fopen("/proc/self/maps","r");if(!f)exit(3);
  char line[8192],permissions[8],path[4096];unsigned long lo,hi,off,ino;unsigned ma,mi;
  while(fgets(line,sizeof(line),f)){
    path[0]=0;
    if(sscanf(line,"%lx-%lx %7s %lx %x:%x %lu %4095[^\n]",&lo,&hi,permissions,&off,&ma,&mi,&ino,path)!=8)continue;
    char *name=path;while(*name==' ')name++;
    if(strcmp(name,canonical))continue;
    printf("{\"event\":\"mapping\",\"stage\":");text(stage);
    printf(",\"start\":\"%lx\",\"end\":\"%lx\",\"offset\":\"%lx\",\"permissions\":",lo,hi,off);text(permissions);
    printf(",\"devMajor\":%u,\"devMinor\":%u,\"inode\":%lu,\"controlAddressContained\":%s,\"path\":",
      ma,mi,ino,control&&(uintptr_t)control>=lo&&(uintptr_t)control<hi?"true":"false");text(name);puts("}");
    if(!*attempted){
      *attempted=1;char link[128],target[4096];snprintf(link,sizeof(link),"/proc/self/map_files/%lx-%lx",lo,hi);
      errno=0;ssize_t n=readlink(link,target,sizeof(target)-1);int error=errno;if(n>=0)target[n]=0;else target[0]=0;
      printf("{\"event\":\"map-files-one-readlink\",\"result\":%ld,\"errno\":%d,\"path\":",(long)n,error);
      text(link);printf(",\"target\":");text(target);puts("}");
      /* One explicitly authorized open, distinct from reading a target name.
       * No O_NOFOLLOW: we need the mapped object, not the symlink inode. */
      errno=0;int backing=openat(AT_FDCWD,link,O_PATH|O_CLOEXEC);int open_error=errno;
      printf("{\"event\":\"map-files-one-openat\",\"fd\":%d,\"errno\":%d,\"flags\":\"O_PATH|O_CLOEXEC\",\"path\":",backing,open_error);text(link);puts("}");
      if(backing>=0){
        struct stat object;
        if(!fstat(backing,&object))printf("{\"event\":\"mapped-object-fstat\",\"devMajor\":%u,\"devMinor\":%u,\"inode\":%llu,\"mode\":%u,\"size\":%lld,\"links\":%lu}\n",
          major(object.st_dev),minor(object.st_dev),(unsigned long long)object.st_ino,object.st_mode,(long long)object.st_size,(unsigned long)object.st_nlink);
        sx("map-files-returned-descriptor",backing,"");close(backing);
      }
    }
  }fclose(f);
}
int main(int argc,char **argv){
  if(argc!=2)return 2;
  char canonical[4096];if(!realpath(argv[1],canonical))return 2;
  int fd=open(argv[1],O_RDONLY|O_CLOEXEC);struct stat before,after;struct statfs fs;
  if(fd<0||fstat(fd,&before)||!S_ISREG(before.st_mode)||fstatfs(fd,&fs))return 2;
  printf("{\"event\":\"pinned-fstat\",\"fd\":%d,\"devMajor\":%u,\"devMinor\":%u,\"inode\":%llu,\"size\":%lld,\"mode\":%u,\"links\":%lu,\"fsMagic\":\"%lx\",\"path\":",
    fd,major(before.st_dev),minor(before.st_dev),(unsigned long long)before.st_ino,(long long)before.st_size,
    before.st_mode,(unsigned long)before.st_nlink,(unsigned long)fs.f_type);text(canonical);puts("}");
  sx("canonical-path",AT_FDCWD,canonical);sx("pinned-fd-before",fd,"");
  printf("{\"event\":\"descriptor-lifetime-start\",\"fd\":%d,\"openFlags\":%d,\"statusFlags\":%d,\"reopened\":false}\n",fd,fcntl(fd,F_GETFD),fcntl(fd,F_GETFL));
  char info[96],bytes[8192];snprintf(info,sizeof(info),"/proc/self/fdinfo/%d",fd);
  int meta=open(info,O_RDONLY|O_CLOEXEC);ssize_t n=meta>=0?read(meta,bytes,sizeof(bytes)-1):-1;
  if(meta>=0)close(meta);
  if(n>=0){bytes[n]=0;printf("{\"event\":\"fdinfo\",\"text\":");text(bytes);puts("}");}
  void *library=dlopen(canonical,RTLD_NOW|RTLD_LOCAL);
  if(!library){printf("{\"event\":\"dlopen-failed\",\"error\":");text(dlerror());puts("}");close(fd);return 3;}
  int attempted=0;maps("loader",canonical,NULL,&attempted);
  void *control=mmap(NULL,(size_t)before.st_size,PROT_READ,MAP_PRIVATE,fd,0);
  if(control==MAP_FAILED){perror("mmap");dlclose(library);close(fd);return 4;}
  printf("{\"event\":\"control-mmap\",\"address\":\"%lx\",\"bytes\":%lld,\"fd\":%d,\"flags\":\"MAP_PRIVATE\",\"protection\":\"PROT_READ\",\"writes\":false}\n",
    (unsigned long)(uintptr_t)control,(long long)before.st_size,fd);
  maps("control-live",canonical,control,&attempted);sx("pinned-fd-control-live",fd,"");
  if(munmap(control,(size_t)before.st_size)||fstat(fd,&after))return 4;
  int same=before.st_dev==after.st_dev&&before.st_ino==after.st_ino&&before.st_size==after.st_size&&
    before.st_mtim.tv_sec==after.st_mtim.tv_sec&&before.st_mtim.tv_nsec==after.st_mtim.tv_nsec&&
    before.st_ctim.tv_sec==after.st_ctim.tv_sec&&before.st_ctim.tv_nsec==after.st_ctim.tv_nsec;
  sx("pinned-fd-after-unmap",fd,"");
  printf("{\"event\":\"completed\",\"samePinnedObject\":%s,\"mapFilesAttempts\":%d}\n",same?"true":"false",attempted);
  dlclose(library);close(fd);
  printf("{\"event\":\"descriptor-lifetime-end\",\"fd\":%d,\"closedAfterControlUnmapAndLoaderClose\":true}\n",fd);
  return same?0:5;
}
