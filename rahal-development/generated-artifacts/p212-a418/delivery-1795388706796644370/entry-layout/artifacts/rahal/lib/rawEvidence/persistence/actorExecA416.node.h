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
#if !defined(__x86_64__)
#error "A416 actor trampoline requires the approved x86-64 runtime ABI"
#endif
typedef struct {
 uint64_t executable;
 char *const *argv,*const *envp;
 int descriptors[4];
 uint64_t oldMask;
} R416Exec;
_Static_assert(offsetof(R416Exec,argv)==8&&offsetof(R416Exec,envp)==16&&
 offsetof(R416Exec,descriptors)==24&&offsetof(R416Exec,oldMask)==40,"trampoline ABI");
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
 "8:\nmov $126,%edi\nmov $60,%eax\nsyscall\nud2\n"
 "9:\npop %r13\npop %r12\nret\n"
 ".size r416_clone_exec_raw,.-r416_clone_exec_raw\n"
 ".pushsection .rodata\n.align 8\nr416_default_action:\n.quad 0,0,0,0\n"
 "r416_empty:\n.byte 0\n.popsection\n");
static inline pid_t r416_actor_exec(int cgroup,int image,char *const argv[],
 char *const envp[],const int descriptors[4]){
 static _Alignas(16) unsigned char childStack[65536];
 struct statfs fs;struct stat group;int originalFlags=fcntl(image,F_GETFD);
 if(cgroup<0||image<0||!argv||!argv[0]||!envp||originalFlags<0||
   !(originalFlags&FD_CLOEXEC)||fcntl(image,F_GET_SEALS)!=15||
   fstat(cgroup,&group)||!S_ISDIR(group.st_mode)||fstatfs(cgroup,&fs)||
   fs.f_type!=CGROUP2_SUPER_MAGIC){errno=EINVAL;return -1;}
 R416Exec plan={.executable=(uint64_t)image,.argv=argv,.envp=envp};
 for(unsigned i=0;i<4;i++){
  if(descriptors[i]<24||fcntl(descriptors[i],F_GETFD)<0){errno=EBADF;return -1;}
  plan.descriptors[i]=descriptors[i];
 }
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
 if(syscall(SYS_rt_sigprocmask,SIG_SETMASK,&all,&old,sizeof(old)))return -1;
 plan.oldMask=old;
 long rc=r416_clone_exec_raw(&a,sizeof(a),&plan);
 int saved=rc<0?(int)-rc:0;
 if(syscall(SYS_rt_sigprocmask,SIG_SETMASK,&old,NULL,sizeof(old))){
  /* A possibly live child is never silently reaped/released on uncertainty.
   * Caller keeps the whole launch obligation and invokes recovery. */
  errno=EIO;return -1;
 }
 if(rc<0){errno=saved;return -1;}
 return (pid_t)rc;
}
#endif
