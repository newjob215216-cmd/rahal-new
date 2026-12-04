/* Private Guardian exec-first launcher. NOT a general clone permission.
 * Upstream whole-engine/native admission must precede entry. This mechanism
 * grants no resource/provider/mapping authority and is not yet qualified.
 * The child never returns to C, libc, stdio, V8 or application code pre-exec.
 * x86-64 only, matching the frozen executable. No CLONE_FILES/SIGHAND/THREAD.
 */
#ifndef RAHAL_ACTOR_EXEC416
#define RAHAL_ACTOR_EXEC416
#include <linux/sched.h>
#include <linux/magic.h>
#include <sys/vfs.h>
#include <signal.h>
#include <stddef.h>
#include <sys/syscall.h>
#include <sys/wait.h>
#include <poll.h>
#include <time.h>
#if !defined(__x86_64__)
#error "A416 actor trampoline requires the approved x86-64 runtime ABI"
#endif
typedef struct {
 uint64_t executable;
 char *const *argv,*const *envp;
 int descriptors[4];
 uint64_t oldMask;
 int statusWrite;
} R416Exec;
_Static_assert(offsetof(R416Exec,argv)==8&&offsetof(R416Exec,envp)==16&&
 offsetof(R416Exec,descriptors)==24&&offsetof(R416Exec,oldMask)==40&&
 offsetof(R416Exec,statusWrite)==48,"trampoline ABI");
enum {R418_LAUNCH_EMPTY,R418_LAUNCH_PREPARED,R418_LAUNCH_CHILD,
 R418_LAUNCH_EXEC_CHANNEL_CLOSED,R418_LAUNCH_ACTOR_AUTHENTICATED,
 R418_LAUNCH_REAPED,R418_LAUNCH_UNCERTAIN};
typedef struct {
 pid_t pid;int pidfd,statusRead,statusWrite,waitStatus;
 unsigned state;long childError;
} R418Launch;
/* One admitted launch at a time. Never overwrite an unreaped/uncertain
 * child. This is custody state, NOT a runtime/COW/loader admission receipt. */
static R418Launch r418_launch={.pidfd=-1,.statusRead=-1,.statusWrite=-1};
static inline int64_t r418_launch_now(void){
 struct timespec t;
 if(clock_gettime(CLOCK_MONOTONIC,&t)||t.tv_sec<0||
   (uint64_t)t.tv_sec>(uint64_t)INT64_MAX/1000)return -1;
 return (int64_t)t.tv_sec*1000+t.tv_nsec/1000000;
}
static inline int r418_exec_vector(char *const values[],unsigned maximum){
 if(!values)return 0;
 size_t bytes=0;
 for(unsigned i=0;i<=maximum;i++){
  if(!values[i])return 1;
  if(i==maximum)return 0;
  size_t n=strnlen(values[i],4096);
  if(n==4096||bytes>32768-n-1)return 0;
  bytes+=n+1;
 }
 return 0;
}
static inline int r418_launch_close(int *fd){
 if(*fd<0)return 1;
 int held=*fd;*fd=-1;
 return !close(held); /* no close retry after uncertainty */
}
static inline int r418_launch_abort(void){
 if(r418_launch.pid<=0||r418_launch.pidfd<0)return 0;
 /* Only this exact unreaped child is targeted, through its owned pidfd.
  * This local abort does not settle resource/provider/storage obligations. */
 if(syscall(SYS_pidfd_send_signal,r418_launch.pidfd,SIGKILL,NULL,0)&&errno!=ESRCH)
  return 0;
 int64_t now=r418_launch_now();
 if(now<0||now>INT64_MAX-5000)return 0;
 int64_t deadline=now+5000;
 for(;;){
  now=r418_launch_now();if(now<0||now>=deadline)return 0;
  struct pollfd life={r418_launch.pidfd,POLLIN,0};
  int ready=poll(&life,1,(int)(deadline-now));
  if(ready<0&&errno==EINTR)continue;
  if(ready<=0||!(life.revents&POLLIN))return 0;
  int status=0;pid_t reaped=waitpid(r418_launch.pid,&status,WNOHANG);
  if(reaped<0&&errno==EINTR)continue;
  if(reaped!=r418_launch.pid)return 0;
  r418_launch.waitStatus=status;
  int closed=r418_launch_close(&r418_launch.statusRead)&
   r418_launch_close(&r418_launch.statusWrite)&r418_launch_close(&r418_launch.pidfd);
  r418_launch.state=closed?R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
  return closed;
 }
}
/* Raw kernel return: negative errno, zero never returns. All post-clone
 * child instructions are in this audited assembly block. close_range marks
 * inherited descriptors CLOEXEC in the child's distinct descriptor table;
 * only 0/1/2 and dup3-installed 20..23 survive. Sources must be >=24.
 * Parent waits by CLONE_VFORK; shared address space has no fork-COW domain.
 */
extern long r416_clone_exec_raw(struct clone_args *,size_t,const R416Exec *);
__asm__(
 ".text\n"
 ".hidden r416_clone_exec_raw\n"
 ".type r416_clone_exec_raw,@function\n"
 "r416_clone_exec_raw:\n"
 "push %r12\npush %r13\nmov %rdx,%r12\n"
 "mov $435,%eax\nsyscall\ntest %rax,%rax\njnz 9f\n"
 /* Child: block inherited handlers until reset. Parent blocked all before
  * clone. Reset dispositions with the kernel ABI, not libc structures. */
 "mov $1,%r13d\n"
 "1:\ncmp $9,%r13d\nje 2f\ncmp $19,%r13d\nje 2f\n"
 "mov %r13d,%edi\nlea r416_default_action(%rip),%rsi\nxor %edx,%edx\n"
 "mov $8,%r10d\nmov $13,%eax\nsyscall\ntest %rax,%rax\njs 8f\n"
 "2:\ninc %r13d\ncmp $65,%r13d\njne 1b\n"
 "mov $3,%edi\nmov $-1,%esi\nmov $4,%edx\nmov $436,%eax\nsyscall\n"
 "test %rax,%rax\njs 8f\nxor %r13d,%r13d\n"
 "3:\nmov 24(%r12,%r13,4),%edi\nlea 20(%r13),%esi\nxor %edx,%edx\n"
 "mov $292,%eax\nsyscall\ntest %rax,%rax\njs 8f\n"
 "inc %r13d\ncmp $4,%r13d\njne 3b\n"
 /* All inherited caught handlers are now default. Restore the incoming
  * mask with rt_sigprocmask; any pending default signal may terminate the
  * child, never call back into the parent's runtime. */
 "mov $2,%edi\nlea 40(%r12),%rsi\nxor %edx,%edx\nmov $8,%r10d\n"
 "mov $14,%eax\nsyscall\ntest %rax,%rax\njs 8f\n"
 "mov 0(%r12),%rdi\nlea r416_empty(%rip),%rsi\nmov 8(%r12),%rdx\n"
 "mov 16(%r12),%r10\nmov $4096,%r8d\nmov $322,%eax\nsyscall\n"
 /* Failed raw syscall result is reported through a CLOEXEC pipe. This is
  * syscall-only, bounded, stack-preallocated; no libc or post-clone C path.
  * A lost/partial status is an uncertainty, never successful exec authority. */
 "8:\nsub $8,%rsp\nmov %rax,(%rsp)\nmov 48(%r12),%edi\n"
 "mov %rsp,%rsi\nmov $8,%edx\nmov $1,%eax\nsyscall\n"
 "mov $126,%edi\nmov $60,%eax\nsyscall\nud2\n"
 "9:\npop %r13\npop %r12\nret\n"
 ".size r416_clone_exec_raw,.-r416_clone_exec_raw\n"
 ".pushsection .rodata\n.align 8\nr416_default_action:\n.quad 0,0,0,0\n"
 "r416_empty:\n.byte 0\n.popsection\n");
static inline pid_t r416_actor_exec(int cgroup,int image,char *const argv[],
 char *const envp[],const int descriptors[4]){
 static _Alignas(16) unsigned char childStack[65536];
 struct statfs fs;struct stat group;int originalFlags=fcntl(image,F_GETFD);
 if(cgroup<0||image<0||!argv||!argv[0]||!envp||originalFlags<0||
   (r418_launch.state!=R418_LAUNCH_EMPTY&&r418_launch.state!=R418_LAUNCH_REAPED)||
   !r418_exec_vector(argv,32)||!r418_exec_vector(envp,32)||
   !(originalFlags&FD_CLOEXEC)||fcntl(image,F_GET_SEALS)!=15||
   fstat(cgroup,&group)||!S_ISDIR(group.st_mode)||fstatfs(cgroup,&fs)||
   fs.f_type!=CGROUP2_SUPER_MAGIC){errno=EINVAL;return -1;}
 R416Exec plan={.executable=(uint64_t)image,.argv=argv,.envp=envp};
 for(unsigned i=0;i<4;i++){
  if(descriptors[i]<24||descriptors[i]==image||descriptors[i]==cgroup||
    fcntl(descriptors[i],F_GETFD)<0){errno=EBADF;return -1;}
  for(unsigned j=0;j<i;j++)if(descriptors[i]==descriptors[j]){errno=EINVAL;return -1;}
  plan.descriptors[i]=descriptors[i];
 }
 int statusPipe[2];
 if(pipe2(statusPipe,O_CLOEXEC|O_NONBLOCK))return -1;
 /* Do not let the 20..23 dup3 targets overwrite the error pipe. All parent
  * preparation precedes clone and each original close is consumed once. */
 int readHigh=fcntl(statusPipe[0],F_DUPFD_CLOEXEC,24);
 int writeHigh=fcntl(statusPipe[1],F_DUPFD_CLOEXEC,24);
 int closed=r418_launch_close(&statusPipe[0])&r418_launch_close(&statusPipe[1]);
 r418_launch=(R418Launch){.pidfd=-1,.statusRead=readHigh,.statusWrite=writeHigh,
  .state=R418_LAUNCH_PREPARED};
 if(readHigh<0||writeHigh<0||!closed){
  int clean=r418_launch_close(&r418_launch.statusRead)&r418_launch_close(&r418_launch.statusWrite);
  r418_launch.state=closed&&clean?R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
  errno=EIO;return -1;
 }
 plan.statusWrite=writeHigh;
 /* Kernel writes the stack only in this statically bounded private arena.
  * The arena, clone/FD/sighand/kernel costs remain unaccepted in R3 until
  * source-bound admission/trace qualification; no literal "finite" claim. */
 struct clone_args a={.flags=CLONE_VM|CLONE_VFORK|CLONE_INTO_CGROUP,
  .exit_signal=SIGCHLD,.stack=(uintptr_t)childStack,.stack_size=sizeof(childStack),
  .cgroup=(uint64_t)cgroup};
 /* Do not use glibc sigprocmask here: NPTL filters its internal real-time
  * signals, which could leave a caught handler runnable in the child before
  * the reset loop. The frozen x86-64 kernel sigset is exactly eight bytes. */
 uint64_t all=UINT64_MAX,old=0;
 if(syscall(SYS_rt_sigprocmask,SIG_SETMASK,&all,&old,sizeof(old))){
  int saved=errno;
  int closed=r418_launch_close(&r418_launch.statusRead)&r418_launch_close(&r418_launch.statusWrite);
  r418_launch.state=closed?R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
  errno=saved;return -1;
 }
 plan.oldMask=old;
 long rc=r416_clone_exec_raw(&a,sizeof(a),&plan);
 int saved=rc<0?(int)-rc:0;
 if(rc>0){
  r418_launch.pid=(pid_t)rc;r418_launch.state=R418_LAUNCH_CHILD;
  r418_launch.pidfd=(int)syscall(SYS_pidfd_open,(pid_t)rc,0);
 }
 if(syscall(SYS_rt_sigprocmask,SIG_SETMASK,&old,NULL,sizeof(old))){
  /* A possibly live child is never silently reaped/released on uncertainty.
   * Caller keeps the whole launch obligation and invokes recovery. */
  r418_launch.state=R418_LAUNCH_UNCERTAIN;errno=EIO;return -1;
 }
 if(rc<0){
  int closed=r418_launch_close(&r418_launch.statusRead)&r418_launch_close(&r418_launch.statusWrite);
  r418_launch.state=closed?R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
  errno=saved;return -1;
 }
 if(!r418_launch_close(&r418_launch.statusWrite)||r418_launch.pidfd<0){
  (void)r418_launch_abort();
  if(r418_launch.state==R418_LAUNCH_REAPED){errno=EIO;return -1;}
  r418_launch.state=R418_LAUNCH_UNCERTAIN;errno=EIO;return -1;
 }
 int64_t now=r418_launch_now();
 if(now<0||now>INT64_MAX-5000){r418_launch.state=R418_LAUNCH_UNCERTAIN;errno=EIO;return -1;}
 int64_t deadline=now+5000;long failure=0;ssize_t count=-1;
 for(;;){
  now=r418_launch_now();
  if(now<0||now>=deadline)break;
  struct pollfd fds[2]={{r418_launch.statusRead,POLLIN|POLLHUP,0},
   {r418_launch.pidfd,POLLIN,0}};
  int ready=poll(fds,2,(int)(deadline-now));
  if(ready<0&&errno==EINTR)continue;
  if(ready<=0)break;
  if(fds[0].revents&(POLLIN|POLLHUP)){
   count=read(r418_launch.statusRead,&failure,sizeof(failure));
   if(count<0&&(errno==EINTR||errno==EAGAIN))continue;
   break;
  }
  if(fds[1].revents)break;
 }
 if(!r418_launch_close(&r418_launch.statusRead)){
  r418_launch.state=R418_LAUNCH_UNCERTAIN;errno=EIO;return -1;
 }
 if(count==0){
  /* EOF is not application authentication: exit/signal can close this pipe,
   * too. Preserve pidfd custody and require the real FD20 actor handshake. */
  struct pollfd life={r418_launch.pidfd,POLLIN,0};
  if(!poll(&life,1,0)){
   r418_launch.state=R418_LAUNCH_EXEC_CHANNEL_CLOSED;return (pid_t)rc;
  }
 }
 r418_launch.childError=count==(ssize_t)sizeof(failure)?failure:0;
 int status=0;pid_t reaped=waitpid((pid_t)rc,&status,WNOHANG);
 if(reaped==(pid_t)rc){
  r418_launch.waitStatus=status;
  r418_launch.state=r418_launch_close(&r418_launch.pidfd)?
   R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
 }else{
  r418_launch.state=R418_LAUNCH_UNCERTAIN;
  (void)r418_launch_abort();
 }
 errno=failure<0&&failure>=-4095?(int)-failure:EIO;
 return -1;
}
#endif
