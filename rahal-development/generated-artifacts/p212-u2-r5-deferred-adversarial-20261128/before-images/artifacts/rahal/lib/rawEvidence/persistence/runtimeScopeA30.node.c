/* Real Linux resource-sharing/control fixture. Not application admission. */
#define _GNU_SOURCE
#include <sys/mman.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <sys/wait.h>
#include <linux/sched.h>
#include <linux/close_range.h>
#include <sched.h>
#include <unistd.h>
#include <fcntl.h>
#include <signal.h>
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
static int hold_child(void *unused){
  (void)unused;for(;;){struct timespec t={0,1000000};syscall(SYS_nanosleep,&t,NULL);}
  return 0;
}
typedef struct {int closed,command,ack;} ExecProbe;
static int exec_probe(void *value){
  ExecProbe *p=value;char byte=0;
  assert(read(p->command,&byte,1)==1&&byte=='E'&&fcntl(p->closed,F_GETFD)>=0);
  assert(write(p->ack,"K",1)==1);return 0;
}
static void maps(void){
  for(unsigned i=0;i<24;i++){
    void *p=mmap(NULL,4096,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);
    assert(p!=MAP_FAILED);*(volatile char*)p=1;assert(!munmap(p,4096));
  }
}
int main(int argc,char **argv){
  assert(argc>=2);const char *mode=argv[1];
  if(!strcmp(mode,"exec-child")){
    assert(argc==7);int kept=atoi(argv[2]),closed=atoi(argv[3]),status;
    assert(fcntl(kept,F_GETFD)>=0&&fcntl(closed,F_GETFD)<0);
    assert(write(atoi(argv[5]),"E",1)==1);char ack=0;assert(read(atoi(argv[6]),&ack,1)==1&&ack=='K');
    assert(waitpid(atoi(argv[4]),&status,0)==atoi(argv[4])&&status==0);maps();return 0;
  }
  if(!strcmp(mode,"exec")){
    int kept=memfd_create("scope-exec-keep",0),closed=memfd_create("scope-exec-close",MFD_CLOEXEC);assert(kept>=0&&closed>=0);
    int command[2],ack[2];assert(!pipe(command)&&!pipe(ack));
    void *stack=mmap(NULL,65536,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANONYMOUS|MAP_STACK,-1,0);assert(stack!=MAP_FAILED);
    ExecProbe probe={closed,command[0],ack[1]};
    pid_t helper=clone(exec_probe,(char*)stack+65536,CLONE_FILES|SIGCHLD,&probe);assert(helper>0);
    char k[32],c[32],h[32],w[32],r[32];snprintf(k,sizeof(k),"%d",kept);snprintf(c,sizeof(c),"%d",closed);
    snprintf(h,sizeof(h),"%ld",(long)helper);snprintf(w,sizeof(w),"%d",command[1]);snprintf(r,sizeof(r),"%d",ack[0]);
    char *args[]={argv[0],"exec-child",k,c,h,w,r,NULL};execv("/proc/self/exe",args);return 81;
  }
  if(!strcmp(mode,"fork-vfork")){
    pid_t f=fork();assert(f>=0);if(!f){maps();_exit(0);}
    int s;assert(waitpid(f,&s,0)==f&&s==0);
    pid_t v=vfork();if(!v)_exit(0);
    assert(v>0&&waitpid(v,&s,0)==v&&s==0);maps();return 0;
  }
  if(!strcmp(mode,"unshare")){
    assert(syscall(SYS_close_range,900u,950u,CLOSE_RANGE_UNSHARE)==0);maps();return 0;
  }
  if(!strcmp(mode,"fd-reuse")){
    int fd=memfd_create("scope-first",0);assert(fd>=0&&!ftruncate(fd,4096)&&pwrite(fd,"1",1,0)==1);
    void *first=mmap(NULL,4096,PROT_READ,MAP_PRIVATE,fd,0);assert(first!=MAP_FAILED&&!munmap(first,4096)&&!close(fd));
    int again=memfd_create("scope-reused",0);assert(again==fd&&!ftruncate(again,4096)&&pwrite(again,"2",1,0)==1);
    void *second=mmap(NULL,4096,PROT_READ,MAP_PRIVATE,again,0);assert(second!=MAP_FAILED&&!munmap(second,4096));
    printf("{\"event\":\"fd-reuse-checked\",\"fd\":%d}\n",fd);maps();close(again);return 0;
  }
  int pair[2];assert(!socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,pair));
  pid_t guardian=fork();assert(guardian>=0);
  if(!guardian){
    close(pair[0]);char byte=0;struct iovec io={&byte,1};struct msghdr message={.msg_iov=&io,.msg_iovlen=1};
    assert(recvmsg(pair[1],&message,0)==1&&byte=='G');assert(send(pair[1],"R",1,MSG_NOSIGNAL)==1);_exit(0);
  }
  close(pair[1]);pid_t sharer=0;void *stack=NULL;
  if(!strcmp(mode,"independent")){
    sharer=fork();assert(sharer>=0);if(!sharer){maps();_exit(0);}
  }
  if(!strcmp(mode,"shared-mm")||!strcmp(mode,"shared-fd")){
    stack=mmap(NULL,65536,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANONYMOUS|MAP_STACK,-1,0);assert(stack!=MAP_FAILED);
    int flags=(!strcmp(mode,"shared-mm")?CLONE_VM:CLONE_FILES)|SIGCHLD;
    sharer=clone(hold_child,(char*)stack+65536,flags,NULL);assert(sharer>0);
  }
  maps();
  int fd=memfd_create("scope-exact-map",MFD_CLOEXEC);assert(fd>=0&&!ftruncate(fd,4096));
  void *image=mmap(NULL,4096,PROT_READ,MAP_PRIVATE,fd,0);assert(image!=MAP_FAILED&&!munmap(image,4096));close(fd);
  assert(send(pair[0],"G",1,MSG_NOSIGNAL)==1);char response=0;assert(recv(pair[0],&response,1,0)==1&&response=='R');
  int s;assert(waitpid(guardian,&s,0)==guardian&&s==0);
  if(sharer){
    if(stack){assert(!kill(sharer,SIGKILL));assert(waitpid(sharer,&s,0)==sharer&&WIFSIGNALED(s));assert(!munmap(stack,65536));}
    else assert(waitpid(sharer,&s,0)==sharer&&s==0);
  }
  printf("{\"event\":\"scope-fixture-handshake\",\"guardian\":%ld,\"sharer\":%ld,\"mode\":\"%s\",\"protocolCompleted\":true}\n",(long)guardian,(long)sharer,mode);
  return 0;
}
