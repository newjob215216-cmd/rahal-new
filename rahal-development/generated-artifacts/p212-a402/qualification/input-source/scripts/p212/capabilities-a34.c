/* External VM preflight only. Disposable child, no SQLite or application.
 * EPERM is final evidence, never a reason to change privileges/policy. */
#define _GNU_SOURCE
#include <sys/ptrace.h>
#include <sys/wait.h>
#include <sys/syscall.h>
#include <signal.h>
#include <unistd.h>
#include <fcntl.h>
#include <errno.h>
#include <stdio.h>
int main(void){
  int p[2];if(pipe(p))return 2;
  pid_t child=fork();if(child<0)return 2;
  if(!child){
    close(p[0]);int fd=open("/dev/null",O_RDONLY|O_CLOEXEC);
    if(fd<0||write(p[1],&fd,sizeof(fd))!=sizeof(fd))_exit(2);
    close(p[1]);raise(SIGSTOP);_exit(0);
  }
  close(p[1]);int fd=-1,status=0;
  if(read(p[0],&fd,sizeof(fd))!=sizeof(fd)){kill(child,SIGKILL);waitpid(child,NULL,0);return 2;}close(p[0]);
  if(waitpid(child,&status,WUNTRACED)!=child||!WIFSTOPPED(status)){kill(child,SIGKILL);waitpid(child,NULL,0);return 2;}
  errno=0;long seized=ptrace(PTRACE_SEIZE,child,0,PTRACE_O_TRACECLONE|PTRACE_O_TRACEFORK|PTRACE_O_TRACEEXEC|PTRACE_O_EXITKILL);
  int seize_errno=errno;errno=0;
  int pidfd=(int)syscall(SYS_pidfd_open,child,0);int open_errno=errno;errno=0;
  int duplicate=pidfd<0?-1:(int)syscall(SYS_pidfd_getfd,pidfd,fd,0);int get_errno=errno;
  int good=seized==0&&pidfd>=0&&duplicate>=0;
  if(duplicate>=0)close(duplicate);if(pidfd>=0)close(pidfd);
  kill(child,SIGKILL);waitpid(child,NULL,__WALL);
  printf("{\"ptraceSeize\":%ld,\"ptraceErrno\":%d,\"pidfdOpen\":%d,\"pidfdOpenErrno\":%d,\"pidfdGetfd\":%d,\"pidfdGetfdErrno\":%d,\"requiredCapabilitySubsetAvailable\":%s,\"noPolicyChanges\":true}\n",
    seized,seize_errno,pidfd,open_errno,duplicate,get_errno,good?"true":"false");
  return good?0:1;
}
