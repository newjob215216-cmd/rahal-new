/* Executed transport-unit control, NOT a substitute for retained-path tests.
 * Uses the same absolute-deadline wait as the actual N-API exchange. */
#define _GNU_SOURCE
#include "inspectionBrokerA27.node.h"
static volatile sig_atomic_t signals=0;
static void interrupted(int value){(void)value;signals++;}
int main(void){
  int sockets[2];if(socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,sockets))return 81;
  struct sigaction action={0};action.sa_handler=interrupted;sigemptyset(&action.sa_mask);
  if(sigaction(SIGUSR1,&action,NULL))return 82;
  pid_t parent=getpid(),child=fork();if(child<0)return 83;
  if(!child){
    close(sockets[0]);close(sockets[1]);
    for(unsigned n=0;n<80;n++){usleep(1000);if(kill(parent,SIGUSR1))_exit(84);}
    _exit(0);
  }
  unsigned retries=0;int64_t start=a27_now_ms();
  int rc=a27_ready_until(sockets[0],POLLIN,start+30,&retries),error=errno;
  int64_t elapsed=a27_now_ms()-start;
  kill(child,SIGKILL);int status;while(waitpid(child,&status,0)<0)if(errno!=EINTR)return 85;
  close(sockets[0]);close(sockets[1]);
  printf("{\"test\":\"native-absolute-deadline-under-signals\",\"result\":%d,\"errno\":%d,\"elapsedMs\":%lld,\"budgetMs\":30,\"interruptions\":%u,\"signals\":%d,\"childWaitStatus\":%d,\"scope\":\"shared native wait primitive; actual exchange separately qualified\"}\n",
    rc,error,(long long)elapsed,retries,(int)signals,status);
  return rc==-1&&error==ETIMEDOUT&&elapsed>=30&&elapsed<1000&&retries>1?0:1;
}
