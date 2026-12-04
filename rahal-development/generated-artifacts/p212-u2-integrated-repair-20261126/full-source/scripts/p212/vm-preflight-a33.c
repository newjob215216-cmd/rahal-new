/* VM-only capability preflight. Not run in Replit; never escalates privilege.
 * Own-child SEIZE + stop + descriptor duplication + resource lineage probe.
 * A successful preflight is not an executed U2 acceptance suite. */
#define _GNU_SOURCE
#include <sys/ptrace.h>
#include <sys/wait.h>
#include <sys/syscall.h>
#include <linux/kcmp.h>
#include <signal.h>
#include <unistd.h>
#include <stdio.h>
#include <stdlib.h>
#include <errno.h>
#include <fcntl.h>
int main(void){
  alarm(10);setbuf(stdout,NULL);
  int fd=open("/dev/null",O_RDONLY|O_CLOEXEC);if(fd<0)return 2;
  pid_t child=fork();if(child<0)return 2;
  if(!child){for(;;)pause();}
  errno=0;long result=ptrace(PTRACE_SEIZE,child,0,(void*)(PTRACE_O_TRACESYSGOOD|PTRACE_O_TRACEFORK|
    PTRACE_O_TRACEVFORK|PTRACE_O_TRACECLONE|PTRACE_O_TRACEEXEC|PTRACE_O_TRACEEXIT|PTRACE_O_EXITKILL));
  printf("request=PTRACE_SEIZE pid=%ld parent=%ld result=%ld errno=%d\n",(long)child,(long)getpid(),result,errno);
  int status=0,ok=result==0;
  if(ok){
    errno=0;result=ptrace(PTRACE_INTERRUPT,child,0,0);
    printf("request=PTRACE_INTERRUPT result=%ld errno=%d\n",result,errno);ok=result==0;
  }
  if(ok){
    ok=waitpid(child,&status,0)==child&&WIFSTOPPED(status);
    printf("wait pid=%ld status=%d\n",(long)child,status);
  }
  if(ok){
    int pidfd=(int)syscall(SYS_pidfd_open,child,0);errno=0;
    int pinned=pidfd>=0?(int)syscall(SYS_pidfd_getfd,pidfd,fd,0):-1;
    printf("request=pidfd_getfd fd=%d pinned=%d errno=%d\n",fd,pinned,errno);
    ok=pinned>=0;if(pinned>=0)close(pinned);if(pidfd>=0)close(pidfd);
  }
  if(ok){
    errno=0;result=syscall(SYS_kcmp,getpid(),child,KCMP_FILES,0,0);
    printf("request=kcmp_FILES result=%ld errno=%d\n",result,errno);
    ok=result>=0;
  }
  kill(child,SIGKILL);
  while(waitpid(child,&status,0)==child){
    if(WIFEXITED(status)||WIFSIGNALED(status))break;
    ptrace(PTRACE_CONT,child,0,(void*)(long)SIGKILL);
  }
  close(fd);return ok?0:77;
}
