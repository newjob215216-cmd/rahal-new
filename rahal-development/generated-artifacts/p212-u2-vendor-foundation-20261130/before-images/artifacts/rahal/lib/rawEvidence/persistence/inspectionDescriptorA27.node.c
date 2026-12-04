/* Cross-process pidfd_getfd control with a single-threaded descriptor owner.
 * Not a claim of all-thread serialization for the actual Node runtime. */
#define _GNU_SOURCE
#include "inspectionBrokerA27.node.h"
#include <linux/kcmp.h>
static void require(int yes,const char *why){if(!yes){dprintf(2,"A27_DESCRIPTOR_REFUSED:%s:%d\n",why,errno);exit(81);}}
static void byte(int fd,char value){ssize_t n;do{n=write(fd,&value,1);}while(n<0&&errno==EINTR);require(n==1,"gate-write");}
static void expect(int fd,char wanted){char value;ssize_t n;do{n=read(fd,&value,1);}while(n<0&&errno==EINTR);require(n==1&&value==wanted,"gate-read");}
static void vma(void *mapped){
  FILE *f=fopen("/proc/self/maps","r");require(f!=NULL,"maps");char line[4096];int found=0;
  while(fgets(line,sizeof(line),f)){
    unsigned long lo,hi,offset,ino;unsigned ma,mi;char mode[8];
    if(sscanf(line,"%lx-%lx %7s %lx %x:%x %lu",&lo,&hi,mode,&offset,&ma,&mi,&ino)==7&&(uintptr_t)mapped>=lo&&(uintptr_t)mapped<hi){
      dprintf(1,"{\"event\":\"child-vma\",\"pid\":%ld,\"address\":\"%lx\",\"start\":\"%lx\",\"end\":\"%lx\",\"offset\":%lu,\"device\":\"%x:%x\",\"inode\":%lu}\n",
        (long)getpid(),(unsigned long)mapped,lo,hi,offset,ma,mi,ino);found=1;break;
    }
  }fclose(f);require(found,"vma-correspondence");
}
int main(int argc,char **argv){
  require(argc==3,"original-runtime-file,replacement-fixture");
  int fd=open(argv[1],O_RDONLY|O_NOFOLLOW|O_CLOEXEC);require(fd>=0,"original");
  int replacement=open(argv[2],O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);require(replacement>=0,"private-replacement");
  unsigned char bytes[65536];off_t at=0;
  for(;;){ssize_t n=pread(fd,bytes,sizeof(bytes),at);require(n>=0,"source-read");if(!n)break;
    require(write(replacement,bytes,n)==n,"copy-fixture-data-only");at+=n;}
  require(!fsync(replacement)&&!close(replacement),"replacement-close");
  int gate[2],event[2];require(!pipe2(gate,O_CLOEXEC)&&!pipe2(event,O_CLOEXEC),"gates");
  pid_t parent=getpid(),child=fork();require(child>=0,"fork");
  if(!child){
    close(gate[1]);close(event[0]);
    require(!prctl(PR_SET_PDEATHSIG,SIGKILL)&&getppid()==parent,"parent-lifetime");
    DIR *tasks=opendir("/proc/self/task");require(tasks!=NULL,"task-list");unsigned count=0;struct dirent *entry;
    while((entry=readdir(tasks)))if(entry->d_name[0]>='0'&&entry->d_name[0]<='9')count++;
    closedir(tasks);require(count==1,"single-threaded-owner");
    byte(event[1],'R');expect(gate[0],'P');
    require(lseek(fd,0,SEEK_CUR)==123,"shared-OFD-parent-to-child");
    require(lseek(fd,456,SEEK_SET)==456,"shared-OFD-child-to-parent");byte(event[1],'P');expect(gate[0],'M');
    dprintf(1,"{\"event\":\"actual-mmap-entry\",\"pid\":%ld,\"fd\":%d,\"offset\":0,\"length\":4096,\"flags\":%d,\"prot\":%d,\"threads\":1}\n",(long)getpid(),fd,MAP_PRIVATE,PROT_READ);
    void *address=(void*)syscall(SYS_mmap,NULL,4096,PROT_READ,MAP_PRIVATE,fd,0);require(address!=MAP_FAILED,"actual-mmap");
    vma(address);byte(event[1],'M');expect(gate[0],'D');
    require(!close(fd),"close-original-child-slot");
    int reused=open(argv[2],O_RDONLY|O_NOFOLLOW|O_CLOEXEC);require(reused==fd,"exact-FD-slot-reuse");
    byte(event[1],'D');expect(gate[0],'X');vma(address);
    require(!munmap(address,4096)&&!close(reused),"child-close");_exit(0);
  }
  close(gate[0]);close(event[1]);expect(event[0],'R');
  int pidfd=(int)syscall(SYS_pidfd_open,child,0);require(pidfd>=0,"pidfd-open");
  int pinned=(int)syscall(SYS_pidfd_getfd,pidfd,fd,0);
  if(pinned<0){int error=errno;kill(child,SIGKILL);waitpid(child,NULL,0);
    dprintf(1,"{\"event\":\"cross-process-pidfd-getfd\",\"available\":false,\"errno\":%d,\"R4\":\"REFUSED\"}\n",error);return 82;}
  struct stat original;struct statfs fs;struct statx sx;char original_sha[65];
  require(!fstat(pinned,&original)&&!fstatfs(pinned,&fs)&&!a27_digest(pinned,original_sha),"kernel-pinned-original");
  require(!syscall(SYS_statx,pinned,"",AT_EMPTY_PATH,STATX_BASIC_STATS|STATX_MNT_ID,&sx),"pinned-statx");
  errno=0;long kcmp=syscall(SYS_kcmp,getpid(),child,KCMP_FILE,pinned,fd);int kcmp_errno=errno;
  require(lseek(pinned,123,SEEK_SET)==123,"set-shared-offset");byte(gate[1],'P');expect(event[0],'P');
  require(lseek(pinned,0,SEEK_CUR)==456,"bidirectional-OFD-proof");
  dprintf(1,"{\"event\":\"cross-process-pidfd-getfd\",\"available\":true,\"child\":%ld,\"childFd\":%d,\"kernelDuplicateFd\":%d,\"device\":\"%x:%x\",\"inode\":%llu,\"fsMagic\":\"%lx\",\"mountId\":%llu,\"sha256\":\"%s\",\"kcmpResult\":%ld,\"kcmpErrno\":%d,\"bidirectionalSharedOffset\":true}\n",
    (long)child,fd,pinned,major(original.st_dev),minor(original.st_dev),(unsigned long long)original.st_ino,
    (unsigned long)fs.f_type,(unsigned long long)sx.stx_mnt_id,original_sha,kcmp,kcmp_errno);
  byte(gate[1],'M');expect(event[0],'M');byte(gate[1],'D');expect(event[0],'D');
  int new_pin=(int)syscall(SYS_pidfd_getfd,pidfd,fd,0);require(new_pin>=0,"pidfd-after-FD-reuse");
  struct stat changed,still;char replacement_sha[65];
  require(!fstat(new_pin,&changed)&&!fstat(pinned,&still)&&!a27_digest(new_pin,replacement_sha),"FD-reuse-identities");
  require((changed.st_dev!=original.st_dev||changed.st_ino!=original.st_ino)&&still.st_dev==original.st_dev&&still.st_ino==original.st_ino&&
    !strcmp(original_sha,replacement_sha),"same-byte-replacement-not-original");
  dprintf(1,"{\"event\":\"FD-reuse-replacement-rejected\",\"fdNumber\":%d,\"originalInode\":%llu,\"replacementInode\":%llu,\"equalSHA256\":true,\"oldKernelDuplicateStayedOriginal\":true,\"acceptedAsOriginal\":false}\n",
    fd,(unsigned long long)original.st_ino,(unsigned long long)changed.st_ino);
  byte(gate[1],'X');int status;while(waitpid(child,&status,0)<0)require(errno==EINTR,"wait-child");
  require(WIFEXITED(status)&&WEXITSTATUS(status)==0,"child-success");
  require(!close(fd)&&!close(pinned)&&!close(new_pin)&&!close(pidfd)&&!close(gate[1])&&!close(event[0]),"all-descriptors-close");
  dprintf(1,"{\"event\":\"descriptor-control-complete\",\"childWaitStatus\":%d,\"actualNodeMultithreadedBridgeComplete\":false,\"R4\":\"REFUSED\"}\n",status);
  return 0;
}
