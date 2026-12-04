/* Qualification harness only. Suppress legacy A24 diagnostic reads BEFORE
 * a kernel open. No PFN/map_files/kpagecgroup query is issued by this shim. */
#define _GNU_SOURCE
#include <dlfcn.h>
#include <fcntl.h>
#include <stdarg.h>
#include <string.h>
#include <unistd.h>
#include <errno.h>
#include <stdlib.h>
#include <stdint.h>
#include <stdio.h>
#include <sys/stat.h>
#include <sys/statvfs.h>
static int blocked(const char *p){
  if(p&&(strstr(p,"/pagemap")||strstr(p,"/kpagecgroup")||strstr(p,"/map_files"))){
    static const char msg[]="A26_BLOCKED_LEGACY_PAGE_DIAGNOSTIC_BEFORE_KERNEL_OPEN\n";
    (void)write(2,msg,sizeof(msg)-1);errno=EACCES;return 1;
  }return 0;
}
#define OPEN_WRAPPER(name) \
int name(const char *p,int flags,...){ \
  mode_t mode=0;if(flags&O_CREAT){va_list a;va_start(a,flags);mode=va_arg(a,int);va_end(a);} \
  if(blocked(p))return -1; \
  int(*real)(const char*,int,...)=dlsym(RTLD_NEXT,#name); \
  if(!real){errno=ENOSYS;return -1;}return real(p,flags,mode); \
}
OPEN_WRAPPER(open)
OPEN_WRAPPER(open64)
int posix_fallocate(int fd,off_t offset,off_t length){
  int(*real)(int,off_t,off_t)=dlsym(RTLD_NEXT,"posix_fallocate");
  if(!real)return ENOSYS;
  const char *enabled=getenv("RAHAL_A26_RESERVATION_RACE");
  if(!enabled||strcmp(enabled,"1"))return real(fd,offset,length);
  /* This is called only AFTER the retained NAPI's free-space preflight.
   * Consume free extents on its private tmpfs with a real competing file,
   * then return the REAL target reservation result, never a mocked errno. */
  unsetenv("RAHAL_A26_RESERVATION_RACE");
  struct statvfs fs;struct stat before,after;
  if(fstatvfs(fd,&fs)||fstat(fd,&before)||offset||length<=0||fs.f_blocks*fs.f_frsize>4194304ULL)
    return EINVAL;
  const char *dir=getenv("TMPDIR");if(!dir)return EINVAL;
  char path[4096];int n=snprintf(path,sizeof(path),"%s/a26-competing-reservation",dir);
  if(n<=0||(size_t)n>=sizeof(path))return EINVAL;
  int competing=open(path,O_RDWR|O_CREAT|O_EXCL|O_CLOEXEC,0600);if(competing<0)return errno;
  off_t consume=(off_t)((uint64_t)fs.f_bavail*fs.f_frsize);
  int competitor=real(competing,0,consume),rc=competitor?competitor:real(fd,offset,length);
  int observed=!fstat(fd,&after);
  dprintf(2,"{\"a26RealReservationRace\":{\"pid\":%ld,\"fd\":%d,\"preflightAlreadyReturned\":true,\"filesystemBytes\":%llu,\"competingBytes\":%lld,\"competingResult\":%d,\"targetExtent\":%lld,\"targetResult\":%d,\"beforeBytes\":%lld,\"beforeBlocks\":%lld,\"afterBytes\":%lld,\"afterBlocks\":%lld}}\n",
    (long)getpid(),fd,(unsigned long long)fs.f_blocks*fs.f_frsize,(long long)consume,competitor,(long long)length,rc,
    (long long)before.st_size,(long long)before.st_blocks,observed?(long long)after.st_size:-1,observed?(long long)after.st_blocks:-1);
  close(competing);unlink(path);
  return rc;
}
