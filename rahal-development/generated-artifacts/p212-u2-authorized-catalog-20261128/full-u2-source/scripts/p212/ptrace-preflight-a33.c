/* Trusted disposable bootstrap only. No target, Node image or user code runs.
 * TRACEME feasibility is NOT equivalence with the retained SEIZE tracer. */
#define _GNU_SOURCE
#include <sys/ptrace.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <sys/syscall.h>
#include <unistd.h>
#include <signal.h>
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static void status(pid_t pid,const char *role){
  char path[64],line[1024];snprintf(path,sizeof(path),"/proc/%ld/status",(long)pid);
  FILE *f=fopen(path,"r");if(!f){printf("status-unavailable role=%s errno=%d\n",role,errno);return;}
  while(fgets(line,sizeof(line),f))
    if(!strncmp(line,"Pid:",4)||!strncmp(line,"PPid:",5)||!strncmp(line,"Tgid:",5)||
       !strncmp(line,"TracerPid:",10)||!strncmp(line,"Uid:",4)||!strncmp(line,"Gid:",4)||
       !strncmp(line,"Seccomp:",8)||!strncmp(line,"Seccomp_filters:",16)||!strncmp(line,"CapEff:",7))
      printf("status role=%s %s",role,line);
  fclose(f);
}
int main(void){
  alarm(8);setbuf(stdout,NULL);status(getpid(),"parent");
  int channel[2];if(pipe(channel)){perror("pipe");return 2;}
  pid_t child=fork();if(child<0){perror("fork");return 2;}
  if(!child){
    close(channel[0]);status(getpid(),"child-before-ptrace");
    errno=0;long r=ptrace(PTRACE_TRACEME,0,0,0);int e=errno;
    printf("request=PTRACE_TRACEME requestNumber=0 tid=%ld tgid=%ld parent=%ld result=%ld errno=%d\n",
      (long)syscall(SYS_gettid),(long)getpid(),(long)getppid(),r,e);
    int result[2]={(int)r,e};
    if(write(channel[1],result,sizeof(result))!=(ssize_t)sizeof(result))_exit(3);
    close(channel[1]);
    if(r<0)_exit(77); /* never retry a denied request */
    raise(SIGSTOP); /* no exec or untrusted target before this stop */
    _exit(0);
  }
  close(channel[1]);int result[2],waited=0;
  ssize_t n=read(channel[0],result,sizeof(result));close(channel[0]);
  if(n!=(ssize_t)sizeof(result)){kill(child,SIGKILL);waitpid(child,&waited,0);return 3;}
  if(waitpid(child,&waited,0)!=child)return 4;
  printf("wait pid=%ld status=%d stopped=%d signal=%d\n",(long)child,waited,WIFSTOPPED(waited),WIFSTOPPED(waited)?WSTOPSIG(waited):0);
  if(result[0]<0)return WIFEXITED(waited)&&WEXITSTATUS(waited)==77?77:5;
  if(!WIFSTOPPED(waited)||WSTOPSIG(waited)!=SIGSTOP){kill(child,SIGKILL);waitpid(child,&waited,0);return 6;}
  status(child,"child-initial-stop");
  long options=PTRACE_O_TRACESYSGOOD|PTRACE_O_TRACEFORK|PTRACE_O_TRACEVFORK|
    PTRACE_O_TRACECLONE|PTRACE_O_TRACEEXEC|PTRACE_O_TRACEEXIT|PTRACE_O_EXITKILL;
  errno=0;long r=ptrace(PTRACE_SETOPTIONS,child,0,(void*)options);
  printf("request=PTRACE_SETOPTIONS pid=%ld options=%ld result=%ld errno=%d\n",(long)child,options,r,errno);
  if(r<0){kill(child,SIGKILL);waitpid(child,&waited,0);return 7;}
  for(int i=0;i<32;i++){
    errno=0;r=ptrace(PTRACE_SYSCALL,child,0,0);
    printf("request=PTRACE_SYSCALL pid=%ld result=%ld errno=%d\n",(long)child,r,errno);
    if(r<0)break;
    if(waitpid(child,&waited,0)!=child)break;
    printf("event pid=%ld status=%d event=%u signal=%d\n",(long)child,waited,(unsigned)waited>>16,WIFSTOPPED(waited)?WSTOPSIG(waited):0);
    if(WIFEXITED(waited))return WEXITSTATUS(waited);
    if(WIFSIGNALED(waited))return 8;
  }
  kill(child,SIGKILL);waitpid(child,&waited,0);return 9;
}
