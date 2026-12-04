/* U2 owned disposable child only. No DB, policy change, privilege request or
 * TRACEME substitution. Exit 77 means a mandatory capability is unavailable. */
#define _GNU_SOURCE
#include <sys/ptrace.h>
#include <sys/wait.h>
#include <sys/syscall.h>
#include <sys/mman.h>
#include <linux/kcmp.h>
#include <linux/memfd.h>
#include <linux/stat.h>
#include <signal.h>
#include <stdint.h>
#include <unistd.h>
#include <fcntl.h>
#include <errno.h>
#include <stdio.h>
#include <string.h>
static volatile sig_atomic_t owned=-1;
static void timeout36(int sig){
  (void)sig;if(owned>0)kill(owned,SIGKILL);_exit(124);
}
static int stopped36(pid_t pid,int *status){
  pid_t got;do{got=waitpid(pid,status,__WALL);}while(got<0&&errno==EINTR);
  return got==pid&&WIFSTOPPED(*status);
}
int main(void){
  signal(SIGALRM,timeout36);alarm(8);
  int ready[2],gate[2];if(pipe(ready)||pipe(gate))return 2;
  pid_t child=fork();if(child<0)return 2;owned=child;
  if(!child){
    close(ready[0]);close(gate[1]);
    int fd=(int)syscall(SYS_memfd_create,"rahal-u2-preflight",MFD_CLOEXEC|MFD_ALLOW_SEALING);
    if(fd<0||ftruncate(fd,4096))_exit(2);
    void *map=mmap(NULL,4096,PROT_READ,MAP_PRIVATE,fd,0);
    if(map==MAP_FAILED)_exit(2);
    uint64_t message[2]={(uint64_t)fd,(uint64_t)(uintptr_t)map};
    if(write(ready[1],message,sizeof(message))!=sizeof(message))_exit(2);
    close(ready[1]);char byte;
    if(read(gate[0],&byte,1)!=1)_exit(2);
    (void)syscall(SYS_getpid);_exit(0);
  }
  close(ready[1]);close(gate[0]);uint64_t message[2];int status=0;
  if(read(ready[0],message,sizeof(message))!=sizeof(message)){
    kill(child,SIGKILL);waitpid(child,NULL,0);return 2;
  }
  close(ready[0]);
  errno=0;long seized=ptrace(PTRACE_SEIZE,child,0,
    (void*)(uintptr_t)(PTRACE_O_TRACESYSGOOD|PTRACE_O_TRACECLONE|PTRACE_O_TRACEFORK|
    PTRACE_O_TRACEVFORK|PTRACE_O_TRACEEXEC|PTRACE_O_EXITKILL));
  int seize_errno=seized<0?errno:0;
  long interrupted=-1;int interrupt_errno=0,interrupt_stop=0;
  if(!seized){
    errno=0;interrupted=ptrace(PTRACE_INTERRUPT,child,0,0);
    interrupt_errno=interrupted<0?errno:0;
    if(!interrupted)interrupt_stop=stopped36(child,&status);
  }
  errno=0;int pidfd=(int)syscall(SYS_pidfd_open,child,0),pidfd_errno=pidfd<0?errno:0;
  errno=0;int duplicate=pidfd<0?-1:(int)syscall(SYS_pidfd_getfd,pidfd,(int)message[0],0);
  int duplicate_errno=duplicate<0?(pidfd<0?pidfd_errno:errno):0;
  errno=0;long files=syscall(SYS_kcmp,getpid(),child,KCMP_FILES,0,0);int files_errno=files<0?errno:0;
  errno=0;long vm=syscall(SYS_kcmp,getpid(),child,KCMP_VM,0,0);int vm_errno=vm<0?errno:0;
  errno=0;long ofd=duplicate<0?-1:syscall(SYS_kcmp,getpid(),child,KCMP_FILE,duplicate,message[0]);
  int ofd_errno=ofd<0?(duplicate<0?duplicate_errno:errno):0;
  char path[128],link[4096];
  snprintf(path,sizeof(path),"/proc/%ld/map_files/%llx-%llx",(long)child,
    (unsigned long long)message[1],(unsigned long long)(message[1]+4096));
  errno=0;ssize_t linked=readlink(path,link,sizeof(link));int link_errno=linked<0?errno:0;
  errno=0;int backing=open(path,O_PATH|O_CLOEXEC),backing_errno=backing<0?errno:0;
  snprintf(path,sizeof(path),"/proc/%ld/fdinfo/%d",(long)child,(int)message[0]);
  errno=0;int info=open(path,O_RDONLY|O_NOFOLLOW|O_CLOEXEC),info_errno=info<0?errno:0;
  struct statx basic={0},unique={0};
  errno=0;int sx=duplicate<0?-1:(int)syscall(SYS_statx,duplicate,"",AT_EMPTY_PATH,STATX_BASIC_STATS|STATX_MNT_ID,&basic);
  int sx_errno=sx<0?(duplicate<0?duplicate_errno:errno):0;
  errno=0;int ux=duplicate<0?-1:(int)syscall(SYS_statx,duplicate,"",AT_EMPTY_PATH,STATX_BASIC_STATS|0x4000U,&unique);
  int ux_errno=ux<0?(duplicate<0?duplicate_errno:errno):0;
  int entries=0,exits=0,syscall_errno=0;
  if(interrupt_stop){
    if(write(gate[1],"G",1)!=1)return 3;
    for(unsigned n=0;n<12&&(!entries||!exits);n++){
      errno=0;if(ptrace(PTRACE_SYSCALL,child,0,0)<0){syscall_errno=errno;break;}
      if(!stopped36(child,&status))break;
      if(WSTOPSIG(status)==(SIGTRAP|0x80)){
        struct {uint8_t op,pad[3];uint32_t arch;uint64_t ip,sp;uint64_t data[8];} si={0};
        errno=0;long got=ptrace(PTRACE_GET_SYSCALL_INFO,child,(void*)sizeof(si),&si);
        if(got<0){syscall_errno=errno;break;}
        if(si.op==1)entries++;else if(si.op==2)exits++;
      }
    }
  }
  /* Child is reaped on both success and refusal. No detach of a live actor. */
  kill(child,SIGKILL);pid_t reaped;
  do{reaped=waitpid(child,&status,__WALL);}while(reaped==child&&WIFSTOPPED(status)&&
    ptrace(PTRACE_CONT,child,0,(void*)(uintptr_t)SIGKILL)==0);
  int child_reaped=reaped==child&&(WIFEXITED(status)||WIFSIGNALED(status));
  if(duplicate>=0)close(duplicate);
  if(pidfd>=0)close(pidfd);
  if(backing>=0)close(backing);
  if(info>=0)close(info);
  close(gate[1]);alarm(0);owned=-1;
  int available=!seized&&!interrupted&&interrupt_stop&&entries&&exits&&
    duplicate>=0&&files>0&&vm>0&&ofd==0&&!sx&&(basic.stx_mask&STATX_BASIC_STATS)==STATX_BASIC_STATS&&child_reaped;
  printf("{\"pid\":%ld,\"ownedChild\":%ld,\"childReaped\":%s,"
    "\"seize\":{\"result\":%ld,\"errno\":%d},\"interrupt\":{\"result\":%ld,\"errno\":%d,\"stop\":%s},"
    "\"syscallStops\":{\"entries\":%d,\"exits\":%d,\"errno\":%d},"
    "\"pidfdOpen\":{\"result\":%d,\"errno\":%d},\"pidfdGetfd\":{\"result\":%d,\"errno\":%d},"
    "\"kcmpFiles\":{\"result\":%ld,\"errno\":%d},\"kcmpVM\":{\"result\":%ld,\"errno\":%d},\"kcmpFile\":{\"result\":%ld,\"errno\":%d},"
    "\"mapFilesReadlink\":{\"result\":%ld,\"errno\":%d},\"mapFilesOpen\":{\"result\":%d,\"errno\":%d},"
    "\"fdinfoOpen\":{\"result\":%d,\"errno\":%d},"
    "\"statx\":{\"result\":%d,\"errno\":%d,\"mask\":%u,\"mountId\":%llu},"
    "\"statxUnique\":{\"result\":%d,\"errno\":%d,\"mask\":%u,\"mountId\":%llu},"
    "\"causalCapabilitySubsetAvailable\":%s,\"runtimeClosureComplete\":false,\"noPolicyChanges\":true}\n",
    (long)getpid(),(long)child,child_reaped?"true":"false",
    seized,seize_errno,interrupted,interrupt_errno,interrupt_stop?"true":"false",entries,exits,syscall_errno,
    pidfd,pidfd_errno,duplicate,duplicate_errno,files,files_errno,vm,vm_errno,ofd,ofd_errno,
    (long)linked,link_errno,backing,backing_errno,info,info_errno,sx,sx_errno,basic.stx_mask,
    (unsigned long long)basic.stx_mnt_id,ux,ux_errno,unique.stx_mask,(unsigned long long)unique.stx_mnt_id,
    available?"true":"false");
  return available?0:77;
}
