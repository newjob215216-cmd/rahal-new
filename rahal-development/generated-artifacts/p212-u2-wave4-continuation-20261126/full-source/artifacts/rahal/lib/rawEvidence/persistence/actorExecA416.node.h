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
/* Shared by construction and boundary validation. No inherited environment
 * enumeration; the six entries are built from native launch inputs below.
 * These are payload ceilings, not whole-engine/kernel cost admission. */
#define R416_EXEC_ENTRIES 32
#define R416_EXEC_STRING_BYTES 4096
#define R416_EXEC_VECTOR_BYTES 32768
#define R416_OWNER_ENV_ENTRIES 6
#define R416_ATOMIC_DIRECTORY "/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib"
typedef struct {
 uint64_t executable;
 char *const *argv,*const *envp;
 int descriptors[4];
 uint64_t oldMask;
 int statusWrite;
 int statusRead,preload;
 /* Written by the raw parent only; the child never reads these words. */
 int supervisor;long childError;int waitStatus;
} R416Exec;
_Static_assert(offsetof(R416Exec,argv)==8&&offsetof(R416Exec,envp)==16&&
 offsetof(R416Exec,descriptors)==24&&offsetof(R416Exec,oldMask)==40&&
 offsetof(R416Exec,statusWrite)==48&&offsetof(R416Exec,statusRead)==52&&
 offsetof(R416Exec,preload)==56&&offsetof(R416Exec,supervisor)==60&&
 offsetof(R416Exec,childError)==64&&offsetof(R416Exec,waitStatus)==72,"trampoline ABI");
enum {R418_LAUNCH_EMPTY,R418_LAUNCH_PREPARED,R418_LAUNCH_CHILD,
 R418_LAUNCH_EXEC_CHANNEL_CLOSED,R418_LAUNCH_ACTOR_AUTHENTICATED,
 R418_LAUNCH_REAPED,R418_LAUNCH_UNCERTAIN};
typedef struct {
 pid_t pid;int pidfd,statusRead,statusWrite,waitStatus;
 unsigned state;long childError;
} R418Launch;
/* Eight custody slots match the existing finite native session table.
 * A reaped child does NOT free a slot or its resource charge. Disjoint
 * stacks remain retained until the complete terminal graph is proved.
 * Whole-engine policy must charge this full static arena before entry. */
#define R420_LAUNCH_SLOTS 8
enum {R420_ROLE_OWNER=1,R420_ROLE_INSPECTOR,R420_ROLE_WORKER,R420_ROLE_RECOVERY};
typedef struct {
 R418Launch custody;
 uint64_t actorStart,session;
 unsigned used,role;
 _Alignas(16) unsigned char childStack[65536];
} R420LaunchSlot;
static R420LaunchSlot r420_launches[R420_LAUNCH_SLOTS];
/* Compatibility name is only the actual existing primary Owner slot. */
#define r418_launch (r420_launches[0].custody)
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
  size_t n=strnlen(values[i],R416_EXEC_STRING_BYTES);
  if(n==R416_EXEC_STRING_BYTES||bytes>R416_EXEC_VECTOR_BYTES-n-1)return 0;
  bytes+=n+1;
 }
 return 0;
}
static inline int r416_owner_environment(char *const values[]){
 static const char *const names[]={"RAHAL_A27_SOCKET=","RAHAL_A27_ROOT=",
  "LD_PRELOAD=","TMPDIR=","LD_LIBRARY_PATH=","RAHAL_A27_OUT="};
 if(!r418_exec_vector(values,R416_OWNER_ENV_ENTRIES))return 0;
 for(unsigned i=0;i<R416_OWNER_ENV_ENTRIES;i++){
  if(!values[i]||strncmp(values[i],names[i],strlen(names[i]))||
    !values[i][strlen(names[i])])return 0;
 }
 return !values[R416_OWNER_ENV_ENTRIES]&&
  !strcmp(values[0],"RAHAL_A27_SOCKET=20")&&
  !strcmp(values[2],"LD_PRELOAD=/proc/self/fd/24")&&
  !strcmp(values[4],"LD_LIBRARY_PATH=" R416_ATOMIC_DIRECTORY);
}
static inline int r418_launch_close(int *fd){
 if(*fd<0)return 1;
 int held=*fd;*fd=-1;
 return !close(held); /* no close retry after uncertainty */
}
static inline int r420_launch_abort_slot(R420LaunchSlot *slot){
 if(!slot||slot<r420_launches||slot>=r420_launches+R420_LAUNCH_SLOTS||!slot->used)return 0;
 R418Launch *launch=&slot->custody;
 if(launch->pid<=0||launch->pidfd<0)return 0;
 /* Only this exact unreaped child is targeted, through its owned pidfd.
  * This local abort does not settle resource/provider/storage obligations. */
 if(syscall(SYS_pidfd_send_signal,launch->pidfd,SIGKILL,NULL,0)&&errno!=ESRCH)
  return 0;
 int64_t now=r418_launch_now();
 if(now<0||now>INT64_MAX-5000)return 0;
 int64_t deadline=now+5000;
 for(;;){
  now=r418_launch_now();if(now<0||now>=deadline)return 0;
  struct pollfd life={launch->pidfd,POLLIN,0};
  int ready=poll(&life,1,(int)(deadline-now));
  if(ready<0&&errno==EINTR)continue;
  if(ready<=0||!(life.revents&POLLIN))return 0;
  int status=0;pid_t reaped=waitpid(launch->pid,&status,WNOHANG);
  if(reaped<0&&errno==EINTR)continue;
  if(reaped!=launch->pid)return 0;
  launch->waitStatus=status;
  int closed=r418_launch_close(&launch->statusRead)&
   r418_launch_close(&launch->statusWrite)&r418_launch_close(&launch->pidfd);
  launch->state=closed?R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
  return closed;
 }
}
static inline int r418_launch_abort(void){
 return r420_launch_abort_slot(&r420_launches[0]);
}
/* Raw kernel return: negative errno, zero never returns. All post-clone
 * child instructions are in this audited assembly block. close_range marks
 * inherited descriptors CLOEXEC in the child's distinct descriptor table;
 * only 0/1/2 and dup3-installed 20..24 survive. Sources must be >=25.
 * Parent and child run on disjoint stacks. Parent cannot return to C until
 * CLOEXEC pipe EOF proves exec/exit or pidfd+wait4 proves exact child exit.
 * A task stuck before exec is killed by exact pidfd after five seconds. If
 * even death cannot be proved, raw supervision retains custody indefinitely;
 * returning into C with a possibly shared mm is NEVER a recovery option.
 */
extern long r416_clone_exec_raw(struct clone_args *,size_t,const R416Exec *);
__asm__(
 ".text\n"
 ".hidden r416_clone_exec_raw\n"
 ".type r416_clone_exec_raw,@function\n"
 "r416_clone_exec_raw:\n"
 "push %r12\npush %r13\nmov %rdx,%r12\n"
 "mov $435,%eax\nsyscall\ntest %rax,%rax\njs 9f\njnz 10f\n"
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
 "mov 56(%r12),%edi\nmov $24,%esi\nxor %edx,%edx\n"
 "mov $292,%eax\nsyscall\ntest %rax,%rax\njs 8f\n"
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
 /* Raw parent. 128 bytes on its original, disjoint stack: pollfd[2] at 0,
  * timespec at 16, pipe result at 32, deadline ns at 40, status at 48,
  * pidfd target address at 56. All signals are blocked here. */
 "10:\nmov %rax,%r13\nsub $128,%rsp\n"
 /* clone_args.pidfd is a parent-only kernel-written int*. Save that
  * address before reusing argument registers. */
 "mov 8(%rdi),%rax\nmov %rax,56(%rsp)\nmov (%rax),%eax\n"
 "test %eax,%eax\njs 28f\nmov %eax,8(%rsp)\n"
 "movw $1,12(%rsp)\nmovw $0,14(%rsp)\n"
 "mov 52(%r12),%eax\nmov %eax,(%rsp)\n"
 "movw $17,4(%rsp)\nmovw $0,6(%rsp)\n"
 "mov 48(%r12),%edi\nmov $3,%eax\nsyscall\ntest %rax,%rax\njs 22f\n"
 "mov $1,%edi\nlea 16(%rsp),%rsi\nmov $228,%eax\nsyscall\n"
 "test %rax,%rax\njs 22f\n"
 "imul $1000000000,16(%rsp),%rax\nadd 24(%rsp),%rax\n"
 "movabs $5000000000,%rdx\nadd %rdx,%rax\njc 22f\nmov %rax,40(%rsp)\n"
 /* A short poll slice plus a fresh CLOCK_MONOTONIC observation bounds
  * time across EINTR/readiness, not merely the number of poll calls. */
 "11:\nmov $1,%edi\nlea 16(%rsp),%rsi\nmov $228,%eax\nsyscall\n"
 "test %rax,%rax\njs 22f\n"
 "imul $1000000000,16(%rsp),%rax\nadd 24(%rsp),%rax\n"
 "cmp 40(%rsp),%rax\njae 22f\n"
 "mov %rsp,%rdi\nmov $2,%esi\nmov $10,%edx\nmov $7,%eax\nsyscall\n"
 "cmp $-4,%rax\nje 11b\ntest %rax,%rax\njs 22f\njz 11b\n"
 "testw $1,14(%rsp)\njnz 24f\n"
 "testw $56,14(%rsp)\njnz 22f\n"
 "testw $17,6(%rsp)\njz 22f\n"
 "mov 52(%r12),%edi\nlea 32(%rsp),%rsi\nmov $8,%edx\n"
 "mov $0,%eax\nsyscall\n"
 "test %rax,%rax\njz 21f\n"
 "cmp $-4,%rax\nje 11b\ncmp $-11,%rax\nje 11b\n"
 "cmp $8,%rax\njne 22f\nmov 32(%rsp),%rax\nmov %rax,64(%r12)\n"
 /* A child error report precedes exit. Never return to C upon the report
  * alone; terminate/reap the exact child before consuming its state. */
 "jmp 22f\n"
 "21:\nmovl $1,60(%r12)\njmp 29f\n"
 /* Deadline/error: only the owned pidfd may be signalled. No numeric-PID
  * kill, broad cgroup kill, fork fallback or resource release. */
 "22:\nmovl $4,60(%r12)\n"
 /* No diagnostic write to an arbitrary inherited (possibly blocking) FD
  * may delay the kill deadline. The raw plan retains uncertainty in memory. */
 "mov 8(%rsp),%edi\nmov $9,%esi\nxor %edx,%edx\nxor %r10d,%r10d\n"
 "mov $424,%eax\nsyscall\n"
 /* Kernel may retain an uninterruptible child. This raw loop may not enter
  * C or free shared plans. It polls only the pidfd until actual exit. */
 "23:\nlea 8(%rsp),%rdi\nmov $1,%esi\nmov $1000,%edx\nmov $7,%eax\nsyscall\n"
 "test %rax,%rax\njle 23b\ntestw $1,14(%rsp)\njz 23b\n"
 "24:\nmov %r13d,%edi\nlea 48(%rsp),%rsi\nmov $1,%edx\n"
 "xor %r10d,%r10d\nmov $61,%eax\nsyscall\n"
 "cmp $-4,%rax\nje 24b\ncmp %r13,%rax\njne 25f\n"
 "mov 48(%rsp),%eax\nmov %eax,72(%r12)\nmovl $2,60(%r12)\njmp 29f\n"
 /* pidfd exit readiness proves no shared mm remains even if reap status
  * is uncertain. Retain all launch/resource custody on return. */
 "25:\nmovl $3,60(%r12)\njmp 29f\n"
 /* Impossible broken CLONE_PIDFD contract: do not enter C while child
  * liveness is unknown and there is no exact handle to terminate it. */
 "28:\nmov $34,%eax\nsyscall\njmp 28b\n"
 "29:\nmov %r13,%rax\nadd $128,%rsp\n"
 "9:\npop %r13\npop %r12\nret\n"
 ".size r416_clone_exec_raw,.-r416_clone_exec_raw\n"
 ".pushsection .rodata\n.align 8\nr416_default_action:\n.quad 0,0,0,0\n"
 "r416_empty:\n.byte 0\n.popsection\n");
static inline pid_t r420_actor_exec_slot(unsigned ordinal,unsigned role,
 int cgroup,int image,char *const argv[],char *const envp[],
 const int descriptors[4],int preload){
 if(ordinal>=R420_LAUNCH_SLOTS||role<R420_ROLE_OWNER||role>R420_ROLE_RECOVERY||
   (ordinal==0)!=(role==R420_ROLE_OWNER)){errno=EINVAL;return -1;}
 R420LaunchSlot *slot=&r420_launches[ordinal];
 R418Launch *launch=&slot->custody;
 struct statfs fs;struct stat group;int originalFlags=fcntl(image,F_GETFD);
 if(cgroup<0||image<25||preload<25||preload==image||preload==cgroup||
   fcntl(preload,F_GET_SEALS)!=15||!argv||!argv[0]||!envp||originalFlags<0||
   slot->used||
   !r418_exec_vector(argv,R416_EXEC_ENTRIES)||!r416_owner_environment(envp)||
   !(originalFlags&FD_CLOEXEC)||fcntl(image,F_GET_SEALS)!=15||
   fstat(cgroup,&group)||!S_ISDIR(group.st_mode)||fstatfs(cgroup,&fs)||
   fs.f_type!=CGROUP2_SUPER_MAGIC){errno=EINVAL;return -1;}
 R416Exec plan={.executable=(uint64_t)image,.argv=argv,.envp=envp,.preload=preload};
 for(unsigned i=0;i<4;i++){
  if(descriptors[i]<25||descriptors[i]==image||descriptors[i]==cgroup||descriptors[i]==preload||
    fcntl(descriptors[i],F_GETFD)<0){errno=EBADF;return -1;}
  for(unsigned j=0;j<i;j++)if(descriptors[i]==descriptors[j]){errno=EINVAL;return -1;}
  plan.descriptors[i]=descriptors[i];
 }
 /* Slot ownership precedes pipe/kernel effects. Even failed preparation
  * retains the slot until terminal resource accounting is implemented. */
 slot->used=1;slot->role=role;
 *launch=(R418Launch){.pidfd=-1,.statusRead=-1,.statusWrite=-1,
  .state=R418_LAUNCH_PREPARED};
 int statusPipe[2];
 if(pipe2(statusPipe,O_CLOEXEC|O_NONBLOCK))return -1;
 /* Do not let the 20..23 dup3 targets overwrite the error pipe. All parent
  * preparation precedes clone and each original close is consumed once. */
 int readHigh=fcntl(statusPipe[0],F_DUPFD_CLOEXEC,25);
 int writeHigh=fcntl(statusPipe[1],F_DUPFD_CLOEXEC,25);
 int closed=r418_launch_close(&statusPipe[0])&r418_launch_close(&statusPipe[1]);
 *launch=(R418Launch){.pidfd=-1,.statusRead=readHigh,.statusWrite=writeHigh,
  .state=R418_LAUNCH_PREPARED};
 if(readHigh<0||writeHigh<0||!closed){
  int clean=r418_launch_close(&launch->statusRead)&r418_launch_close(&launch->statusWrite);
  launch->state=closed&&clean?R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
  errno=EIO;return -1;
 }
 plan.statusWrite=writeHigh;plan.statusRead=readHigh;
 /* Kernel writes the stack only in this statically bounded private arena.
  * The arena, clone/FD/sighand/kernel costs remain unaccepted in R3 until
  * source-bound admission/trace qualification; no literal "finite" claim. */
 struct clone_args a={.flags=CLONE_VM|CLONE_INTO_CGROUP|CLONE_PIDFD,
  .pidfd=(uintptr_t)&launch->pidfd,
  .exit_signal=SIGCHLD,.stack=(uintptr_t)slot->childStack,.stack_size=sizeof(slot->childStack),
  .cgroup=(uint64_t)cgroup};
 /* Do not use glibc sigprocmask here: NPTL filters its internal real-time
  * signals, which could leave a caught handler runnable in the child before
  * the reset loop. The frozen x86-64 kernel sigset is exactly eight bytes. */
 uint64_t all=UINT64_MAX,old=0;
 if(syscall(SYS_rt_sigprocmask,SIG_SETMASK,&all,&old,sizeof(old))){
  int saved=errno;
  int closed=r418_launch_close(&launch->statusRead)&r418_launch_close(&launch->statusWrite);
  launch->state=closed?R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
  errno=saved;return -1;
 }
 plan.oldMask=old;
 long rc=r416_clone_exec_raw(&a,sizeof(a),&plan);
 int saved=rc<0?(int)-rc:0;
 if(rc>0){
  launch->pid=(pid_t)rc;launch->state=R418_LAUNCH_CHILD;
  /* The raw supervisor consumed the parent write descriptor before any
   * readiness wait; it is not retried/closed again from C. */
  launch->statusWrite=-1;launch->childError=plan.childError;
  launch->waitStatus=plan.waitStatus;
 }
 if(syscall(SYS_rt_sigprocmask,SIG_SETMASK,&old,NULL,sizeof(old))){
  /* A possibly live child is never silently reaped/released on uncertainty.
   * Caller keeps the whole launch obligation and invokes recovery. */
  launch->state=R418_LAUNCH_UNCERTAIN;errno=EIO;return -1;
 }
 if(rc<0){
  int closed=r418_launch_close(&launch->statusRead)&r418_launch_close(&launch->statusWrite);
  launch->state=closed?R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
  errno=saved;return -1;
 }
 if(!r418_launch_close(&launch->statusRead)){
  launch->state=R418_LAUNCH_UNCERTAIN;errno=EIO;return -1;
 }
 if(plan.supervisor==1){
  /* EOF is not application authentication: exit/signal can close this pipe,
   * too. Preserve pidfd custody and require the real FD20 actor handshake. */
  struct pollfd life={launch->pidfd,POLLIN,0};
  if(!poll(&life,1,0)){
   launch->state=R418_LAUNCH_EXEC_CHANNEL_CLOSED;return (pid_t)rc;
  }
 }
 if(plan.supervisor==2){
  launch->state=r418_launch_close(&launch->pidfd)?
   R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
 }else{
  launch->state=R418_LAUNCH_UNCERTAIN;
 }
 errno=plan.childError<0&&plan.childError>=-4095?(int)-plan.childError:EIO;
 return -1;
}
static inline pid_t r416_actor_exec(int cgroup,int image,char *const argv[],
 char *const envp[],const int descriptors[4],int preload){
 return r420_actor_exec_slot(0,R420_ROLE_OWNER,cgroup,image,argv,envp,descriptors,preload);
}
#endif
