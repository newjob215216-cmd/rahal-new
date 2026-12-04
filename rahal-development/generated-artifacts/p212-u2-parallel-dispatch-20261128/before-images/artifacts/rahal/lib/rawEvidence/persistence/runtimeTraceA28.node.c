/* Build-wave implementation. NOT qualified and NOT application admission.
 * x86-64 SEIZE-before-exec supervisor. Exact MM/FD sharers are stopped
 * before a mapping pin; independent actors retain their syscall scheduler.
 * No /proc/fd reopen fallback. Any lost event, bound or pin aborts the trace. */
#define _GNU_SOURCE
#include <sys/ptrace.h>
#include <sys/user.h>
#include <sys/uio.h>
#include <linux/audit.h>
#include <linux/kcmp.h>
#include <linux/sched.h>
#include <elf.h>
#include <stdarg.h>
#include "inspectionBrokerA27.node.h"
#define TASKS 256
#define EVENTS 100000
#define SNAPSHOT 1048576
#define LOGMAX 268435456
typedef struct {
  pid_t tid,tgid,parent; int stopped,pending,status,interrupt,signal,live,denied;
  uint64_t nr,args[6],epoch,operation35,entry_nr36; int entered,approved_exec,syscall_logged36;
  uint64_t fdtable,clone_flags,open_flags;unsigned clone_exact,fd_inflight,tgid_known,first_logged;
  uint64_t mmspace,exec_generation,parent_epoch;unsigned lineage_known;
  uint64_t stop_scope30,last_scope30;
  struct clone_args clone40;unsigned clone_size40;
} Task;
typedef struct {
  uint8_t op,pad[3];uint32_t arch;uint64_t ip,sp;
  union {struct {uint64_t nr,args[6];} entry;struct {int64_t result;uint8_t error;} exit;} u;
} Info;
static Task tasks[TASKS];
static FILE *logfile;
static int logdir=-1,live;
static uint64_t sequence,logbytes,epochs,operations35;
static uint64_t artifactbytes;
static int64_t deadline;
static pid_t rootpid;static int rootstatus=91;
static sigset_t child_events30;
static uint64_t mm_sequence30,scope_sequence30;
static Task *active_scopes30[TASKS];
static unsigned scope_depth30;
static unsigned char transport_wait39[TASKS];
static void require(int,const char *);
static int clean_root40;
static int observer402=-1,control_parent402=-1;
static unsigned observer_messages402;
static int stream_read40[2]={-1,-1},stream_log40[2]={-1,-1};
static uint64_t stream_bytes40[2];
static void drain_streams40(void){
  if(!clean_root40)return;
  if(observer402>=0&&control_parent402>=0){
    char command[2];ssize_t got=recv(observer402,command,sizeof(command),MSG_DONTWAIT);
    if(got<0)require(errno==EAGAIN||errno==EWOULDBLOCK||errno==EINTR,"A402_OBSERVER_READ");
    else if(got>0){
      require(got==1&&(command[0]=='C'||command[0]=='R')&&++observer_messages402<=EVENTS,
        "A402_OBSERVER_PROTOCOL");
      require(send(control_parent402,command,1,MSG_DONTWAIT|MSG_NOSIGNAL)==1,"A402_OBSERVER_FORWARD");
    }
  }
  char bytes[4096];
  for(unsigned k=0;k<2;k++)if(stream_read40[k]>=0){
    for(unsigned n=0;n<16;n++){
      ssize_t got=read(stream_read40[k],bytes,sizeof(bytes));
      if(got<0&&(errno==EAGAIN||errno==EWOULDBLOCK))break;
      if(got==0)break;
      require(got>0&&stream_bytes40[k]+(uint64_t)got<=1048576,"A40_STREAM_BOUND");
      require(write(stream_log40[k],bytes,(size_t)got)==got,"A40_STREAM_LOG");
      stream_bytes40[k]+=(uint64_t)got;
    }
  }
}
static int transport_ready39(Task *);
static void process(Task *);
static void service_unrelated30(Task *);
static void exec_event(Task *);
static void socket_pair39(Task *,int64_t);
static void abort_trace(const char *why){
  if(logfile){fprintf(logfile,"{\"event\":\"trace-refused\",\"reason\":\"%s\",\"runtimeClosureComplete\":false}\n",why);fflush(logfile);}
  for(unsigned i=0;i<TASKS;i++)if(tasks[i].live)kill(tasks[i].tid,SIGKILL);
  for(unsigned i=0;i<TASKS*4;i++){int s;pid_t p=waitpid(-1,&s,__WALL|WNOHANG);if(p<=0)break;}
  _exit(91);
}
static void require(int yes,const char *why){if(!yes)abort_trace(why);}
static void emit(const char *format,...){
  require(++sequence<=EVENTS,"EVENT_BOUND");
  char line[4096];va_list args;va_start(args,format);int n=vsnprintf(line,sizeof(line),format,args);va_end(args);
  require(n>=0&&(size_t)n<sizeof(line)&&logbytes+(uint64_t)n<=LOGMAX,"LOG_BOUND");
  logbytes+=(uint64_t)n;require(fwrite(line,1,(size_t)n,logfile)==(size_t)n&&!fflush(logfile),"LOG_IO");
}
static int remote_bytes(Task *,uint64_t,void *,size_t);
#include "descriptorLineageA29.node.h"
#include "runtimeBootstrapA40.node.h"
#include "interpreterPinA40.node.h"
#include "restrictedProfileA402.node.h"
#include "kernelMappingA402.node.h"
static Task *task(pid_t tid){
  for(unsigned i=0;i<TASKS;i++)if(tasks[i].live&&tasks[i].tid==tid)return &tasks[i];
  /* Isolated handlers retain Task pointers while draining other actors.
   * Never overwrite a dead slot during this trace: otherwise a newly forked
   * actor can replace the caller beneath a pending stop/exit operation. */
  for(unsigned i=0;i<TASKS;i++)if(!tasks[i].epoch){
    tasks[i]=(Task){.tid=tid,.tgid=tid,.live=1,.epoch=++epochs};live++;return &tasks[i];
  }abort_trace("TASK_BOUND");return NULL;
}
static void leader(Task *t){
  char path[96],b[4096];snprintf(path,sizeof(path),"/proc/%ld/status",(long)t->tid);
  require(!a27_text(path,b,sizeof(b)),"TASK_STATUS");char *p=strstr(b,"Tgid:\t");
  require(p!=NULL,"TGID_MISSING");t->tgid=(pid_t)strtol(p+6,NULL,10);require(t->tgid>0,"TGID_INVALID");
  t->tgid_known=1;
}
static void capture(Task *t,int status){
  t->status=status;t->interrupt=0;
  if(WIFEXITED(status)||WIFSIGNALED(status)){
    emit("{\"event\":\"task-exit\",\"tid\":%ld,\"epoch\":%llu,\"waitStatus\":%d}\n",(long)t->tid,(unsigned long long)t->epoch,status);
    if(t->tid==rootpid)rootstatus=WIFEXITED(status)?WEXITSTATUS(status):128+WTERMSIG(status);
    if(t->fdtable){Table29 *b=table29(t->fdtable);if(t->fd_inflight&&b->busy){b->busy--;b->uncertain=1;}b->refs--;}
    t->live=0;live--;return;
  }
  require(WIFSTOPPED(status),"NONSTOP_EVENT");t->stopped=1;t->pending=1;
  unsigned event=(unsigned)status>>16;
  if(event==PTRACE_EVENT_CLONE||event==PTRACE_EVENT_FORK||event==PTRACE_EVENT_VFORK){
    unsigned long child=0;require(!ptrace(PTRACE_GETEVENTMSG,t->tid,0,&child)&&child>0,"LINEAGE_MESSAGE");
    Task *next=task((pid_t)child);next->parent=t->tid;
    next->parent_epoch=t->epoch;
    require(t->lineage_known&&t->mmspace&&t->clone_exact,"CLONE_SHARING_UNKNOWN");
    inherit29(t,next,event);
    next->mmspace=(t->clone_flags&CLONE_VM)?t->mmspace:++mm_sequence30;
    next->lineage_known=1;
    emit("{\"event\":\"mmspace-lineage\",\"parent\":%ld,\"parentEpoch\":%llu,\"child\":%ld,\"childEpoch\":%llu,\"mmspace\":%llu,\"parentMM\":%llu,\"fdtable\":%llu,\"parentTable\":%llu,\"flags\":%llu,\"sharedVM\":%s,\"kernelEvent\":%u}\n",
      (long)t->tid,(unsigned long long)t->epoch,(long)next->tid,(unsigned long long)next->epoch,
      (unsigned long long)next->mmspace,(unsigned long long)t->mmspace,(unsigned long long)next->fdtable,(unsigned long long)t->fdtable,
      (unsigned long long)t->clone_flags,next->mmspace==t->mmspace?"true":"false",event);
  }else if(event==PTRACE_EVENT_EXEC){
    uint64_t oldmm=t->mmspace,oldtable=t->fdtable;
    exec29(t);t->mmspace=++mm_sequence30;t->exec_generation++;t->lineage_known=1;t->tgid_known=0;
    emit("{\"event\":\"exec-resource-lineage\",\"tid\":%ld,\"oldMM\":%llu,\"mmspace\":%llu,\"oldTable\":%llu,\"fdtable\":%llu,\"execGeneration\":%llu}\n",
      (long)t->tid,(unsigned long long)oldmm,(unsigned long long)t->mmspace,
      (unsigned long long)oldtable,(unsigned long long)t->fdtable,(unsigned long long)t->exec_generation);
  }
}
static void exec_tid30(pid_t tid,int status){
  if(!WIFSTOPPED(status)||((unsigned)status>>16)!=PTRACE_EVENT_EXEC)return;
  unsigned long former=0;
  require(!ptrace(PTRACE_GETEVENTMSG,tid,0,&former),"EXEC_FORMER_TID");
  if(!former||former==(unsigned long)tid)return;
  Task *moving=NULL,*replaced=NULL;
  for(unsigned n=0;n<TASKS;n++)if(tasks[n].live){
    if(tasks[n].tid==(pid_t)former)moving=&tasks[n];
    if(tasks[n].tid==tid)replaced=&tasks[n];
  }
  require(moving&&moving->tgid==tid,"EXEC_TID_LINEAGE_UNKNOWN");
  if(replaced){
    if(replaced->fdtable){
      Table29 *b=table29(replaced->fdtable);
      if(replaced->fd_inflight){require(b->busy>0,"EXEC_RETIRED_FD_BUSY");b->busy--;b->uncertain=1;}
      b->refs--;
    }
    replaced->live=0;live--;
    emit("{\"event\":\"exec-leader-identity-retired\",\"tid\":%ld,\"epoch\":%llu,\"kernelExecEvent\":true}\n",
      (long)tid,(unsigned long long)replaced->epoch);
  }
  moving->tid=tid;moving->tgid=tid;moving->tgid_known=1;
  emit("{\"event\":\"exec-tid-transition\",\"formerTid\":%lu,\"tid\":%ld,\"epoch\":%llu}\n",former,(long)tid,(unsigned long long)moving->epoch);
}
static pid_t wait_event(int nonblock){
  for(;;){
    drain_streams40();
    require(a27_now_ms()<deadline,"TRACE_DEADLINE");
    int status;pid_t p=waitpid(-1,&status,__WALL|WNOHANG);
    if(p>0){exec_tid30(p,status);capture(task(p),status);return p;}
    if(p<0&&errno==EINTR)continue;
    require(p==0||(p<0&&errno==ECHILD&&live==0),"WAIT_EVENT");
    if(nonblock||!live)return 0;
    /* Ptrace generates a child notification for each newly waitable stop.
     * Keep SIGCHLD blocked and consume it atomically after the nonblocking
     * drain. Fixed polling added a millisecond to every isolated syscall and
     * let the Guardian's real-time poll loop exhaust the unchanged event cap.
     * Never alter the capture/all-stop protocol or deadline to hide that cost. */
    struct timespec pause={0,10000000};
    int got=sigtimedwait(&child_events30,NULL,&pause);
    require(got==SIGCHLD||(got<0&&(errno==EAGAIN||errno==EINTR)),"CHILD_EVENT_WAIT");
  }
}
static void confirm_exit30(Task *t,const char *operation){
  /* SIGKILL can invalidate a cached syscall stop before a ptrace request.
   * ESRCH alone does not prove death. Drain the actual kernel exit under the
   * original deadline; never fabricate a syscall result, VMA or FD effect. */
  emit("{\"event\":\"exit-reconciliation\",\"tid\":%ld,\"epoch\":%llu,\"operation\":\"%s\",\"runtimeClosureComplete\":false}\n",
    (long)t->tid,(unsigned long long)t->epoch,operation);
  while(t->live){
    /* A group leader's terminal wait can depend on sibling exit completion.
     * All-stop may already have collected their EXIT stops. Release only
     * those irreversible kernel exit stops, never a live syscall/signal stop. */
    for(unsigned n=0;n<TASKS;n++){
      Task *exiting=&tasks[n];
      if(!exiting->live||!exiting->stopped||!exiting->pending||
        !WIFSTOPPED(exiting->status)||((unsigned)exiting->status>>16)!=PTRACE_EVENT_EXIT)continue;
      emit("{\"event\":\"exit-stop-drained\",\"tid\":%ld,\"epoch\":%llu,\"runtimeClosureComplete\":false}\n",
        (long)exiting->tid,(unsigned long long)exiting->epoch);
      errno=0;long result=ptrace(PTRACE_CONT,exiting->tid,0,0);int failure=errno;
      require(!result||failure==ESRCH,"EXIT_RECONCILIATION_CONTINUE");
      exiting->stopped=0;exiting->pending=0;
    }
    pid_t pid=wait_event(0);
    if(pid!=t->tid||!t->live)continue;
    require(WIFSTOPPED(t->status)&&((unsigned)t->status>>16)==PTRACE_EVENT_EXIT,"EXIT_RECONCILIATION_NONEXIT_STOP");
  }
  emit("{\"event\":\"exit-reconciled\",\"tid\":%ld,\"epoch\":%llu,\"waitStatus\":%d,\"runtimeClosureComplete\":false}\n",
    (long)t->tid,(unsigned long long)t->epoch,t->status);
}
static void resume(Task *t,int signal){
  require(t->live&&t->stopped,"RESUME_NOT_STOPPED");
  errno=0;long result=ptrace(PTRACE_SYSCALL,t->tid,0,(void*)(long)signal);int failure=errno;
  if(result)emit("{\"event\":\"resume-refused\",\"tid\":%ld,\"errno\":%d,\"status\":%d,\"epoch\":%llu}\n",
    (long)t->tid,failure,t->status,(unsigned long long)t->epoch);
  if(result&&failure==ESRCH){confirm_exit30(t,"resume");return;}
  require(!result,"RESUME_FAILED");
  if(t->stop_scope30){
    emit("{\"event\":\"freeze-scope\",\"scope\":%llu,\"stage\":\"resume\",\"tid\":%ld,\"result\":%ld,\"signal\":%d}\n",
      (unsigned long long)t->stop_scope30,(long)t->tid,result,signal);t->stop_scope30=0;
  }
  t->stopped=0;t->pending=0;
}
static unsigned sharing30(Task *caller,Task *other){
  if(!caller->lineage_known||!other->lineage_known||!caller->mmspace||!other->mmspace||
    !caller->fdtable||!other->fdtable)return 4;
  return (caller->mmspace==other->mmspace?1u:0u)|(caller->fdtable==other->fdtable?2u:0u);
}
static void freeze(Task *caller){
  uint64_t scope=++scope_sequence30;
  unsigned required[TASKS]={0},initially_stopped[TASKS]={0},requested[TASKS]={0};
  int stop_result[TASKS]={0},stop_error[TASKS]={0};
  caller->last_scope30=scope;
  emit("{\"event\":\"freeze-scope\",\"scope\":%llu,\"stage\":\"begin\",\"caller\":%ld,\"tgid\":%ld,\"mmspace\":%llu,\"fdtable\":%llu}\n",
    (unsigned long long)scope,(long)caller->tid,(long)caller->tgid,
    (unsigned long long)caller->mmspace,(unsigned long long)caller->fdtable);
  for(;;){
    int all=1,unknown=0;
    /* Reconcile already-consumed FD table splits before choosing membership. */
    for(unsigned i=0;i<TASKS;i++){
      Task *u=&tasks[i];
      if(u->live&&u->stopped&&u->pending&&u->fd_inflight&&
        WIFSTOPPED(u->status)&&WSTOPSIG(u->status)==(SIGTRAP|0x80)&&
        (u->nr==SYS_unshare||(u->nr==SYS_close_range&&(u->args[2]&CLOSE_RANGE_UNSHARE)))){
        Info state={0};long n=ptrace(PTRACE_GET_SYSCALL_INFO,u->tid,(void*)sizeof(state),&state);
        require(n>0,"SPLIT_STOP_INFO");if(state.op==2)fd_exit29(u,state.u.exit.result);
      }
    }
    for(unsigned i=0;i<TASKS;i++)if(tasks[i].live){
      Task *u=&tasks[i];unsigned reason=sharing30(caller,u);
      if(reason==4){unknown=1;continue;}
      if(!reason)continue;
      if(!required[i])initially_stopped[i]=u->stopped;
      required[i]=reason;
      if(u==caller||u->stopped)continue;
      all=0;if(!u->interrupt){
        errno=0;long result=ptrace(PTRACE_INTERRUPT,u->tid,0,0);int failure=errno;
        requested[i]=1;stop_result[i]=(int)result;stop_error[i]=result?failure:0;
        require(!result||failure==ESRCH||(failure==EIO&&u->parent>0&&u->status==0),"INTERRUPT_FAILED");
        u->interrupt=1;
      }
    }
    if(unknown){
      int creating=0;
      for(unsigned i=0;i<TASKS;i++)if(tasks[i].live&&tasks[i].entered&&tasks[i].clone_exact&&
        (tasks[i].nr==SYS_clone||tasks[i].nr==SYS_clone3||tasks[i].nr==SYS_fork||tasks[i].nr==SYS_vfork))creating=1;
      emit("{\"event\":\"freeze-scope\",\"scope\":%llu,\"stage\":\"unknown-lineage\",\"awaitingKernelCreation\":%s}\n",
        (unsigned long long)scope,creating?"true":"false");
      require(creating,"FREEZE_SHARING_UNKNOWN");all=0;
    }
    if(all){
      if(wait_event(1))continue; /* drain births/exec/exits before stable proof */
      break;
    }
    service_unrelated30(caller);
    int still_running=0;
    for(unsigned i=0;i<TASKS;i++)if(tasks[i].live&&!tasks[i].stopped&&sharing30(caller,&tasks[i]))still_running=1;
    if(still_running||unknown)wait_event(0);
  }
  require(caller->live&&caller->stopped,"MAPPING_CALLER_LOST");
  char members[3500]={0},unrelated[3500]={0};size_t used=0,other_used=0;unsigned count=0,other_count=0;
  for(unsigned i=0;i<TASKS;i++)if(tasks[i].live){
    unsigned reason=sharing30(caller,&tasks[i]);require(reason!=4,"FREEZE_SHARING_UNKNOWN");
    if(reason){
      require(tasks[i].stopped,"SCOPED_STOP_NOT_PROVEN");
      if(!tasks[i].stop_scope30)tasks[i].stop_scope30=scope;
      int n=snprintf(members+used,sizeof(members)-used,"%s{\"tid\":%ld,\"epoch\":%llu,\"mmspace\":%llu,\"fdtable\":%llu,\"status\":%d,\"reason\":\"%s\",\"alreadyStopped\":%s,\"stopRequested\":%s,\"stopResult\":%d,\"stopErrno\":%d}",
        count?",":"",(long)tasks[i].tid,(unsigned long long)tasks[i].epoch,(unsigned long long)tasks[i].mmspace,
        (unsigned long long)tasks[i].fdtable,tasks[i].status,reason==3?"both":reason==1?"same-memory-space":"same-descriptor-table",
        initially_stopped[i]?"true":"false",requested[i]?"true":"false",stop_result[i],stop_error[i]);
      require(n>0&&(size_t)n<sizeof(members)-used,"FREEZE_MEMBERS_LOG_BOUND");used+=(size_t)n;
      if(++count==12){emit("{\"event\":\"freeze-scope\",\"scope\":%llu,\"stage\":\"stable-members\",\"members\":[%s]}\n",(unsigned long long)scope,members);used=0;count=0;members[0]=0;}
    }else{
      int n=snprintf(unrelated+other_used,sizeof(unrelated)-other_used,"%s{\"tid\":%ld,\"mmspace\":%llu,\"fdtable\":%llu,\"reason\":\"unrelated-process\",\"stopRequested\":false}",
        other_count?",":"",(long)tasks[i].tid,(unsigned long long)tasks[i].mmspace,(unsigned long long)tasks[i].fdtable);
      require(n>0&&(size_t)n<sizeof(unrelated)-other_used,"FREEZE_UNRELATED_LOG_BOUND");other_used+=(size_t)n;
      if(++other_count==24){emit("{\"event\":\"freeze-scope\",\"scope\":%llu,\"stage\":\"unrelated-members\",\"members\":[%s]}\n",(unsigned long long)scope,unrelated);other_used=0;other_count=0;unrelated[0]=0;}
    }
  }
  if(count)emit("{\"event\":\"freeze-scope\",\"scope\":%llu,\"stage\":\"stable-members\",\"members\":[%s]}\n",(unsigned long long)scope,members);
  if(other_count)emit("{\"event\":\"freeze-scope\",\"scope\":%llu,\"stage\":\"unrelated-members\",\"members\":[%s]}\n",(unsigned long long)scope,unrelated);
  service_unrelated30(caller);
}
static int scope_blocked30(Task *t){
  for(unsigned i=0;i<scope_depth30;i++){
    /* An outer isolated caller owns its pending return stop. A nested,
     * independent mapping may observe it, but must never dispatch it twice. */
    if(active_scopes30[i]==t)return 1;
    if(active_scopes30[i]->live&&sharing30(active_scopes30[i],t))return 1;
  }
  return 0;
}
static void service_unrelated30(Task *caller){
  for(unsigned i=0;i<TASKS;i++){
    Task *u=&tasks[i];
    if(u==caller||!u->live||!u->stopped||!u->lineage_known||sharing30(caller,u)||scope_blocked30(u)||
      (transport_wait39[u-tasks]&&!transport_ready39(u)))continue;
    if(u->pending)process(u);
    if(u->live&&u->stopped&&!u->pending&&!scope_blocked30(u)){
      int signal=u->signal;u->signal=0;resume(u,signal);
    }
  }
}
static void snapshot(Task *t,const char *kind,uint64_t id){
  for(unsigned region=0;region<2;region++){
  const char *suffix=region?"smaps":"maps";
  char path[128],name[128];snprintf(path,sizeof(path),"/proc/%ld/maps",(long)t->tid);
  snprintf(path,sizeof(path),"/proc/%ld/%s",(long)t->tid,suffix);
  snprintf(name,sizeof(name),"%llu-%ld-%s.%s",(unsigned long long)id,(long)t->tid,kind,suffix);
  int from=open(path,O_RDONLY|O_CLOEXEC|O_NOFOLLOW),to=openat(logdir,name,O_WRONLY|O_CREAT|O_EXCL|O_CLOEXEC|O_NOFOLLOW,0600);
  require(from>=0&&to>=0,"SNAPSHOT_OPEN");unsigned char b[16384];size_t total=0;
  for(;;){ssize_t n=read(from,b,sizeof(b));if(n<0&&errno==EINTR)continue;require(n>=0,"SNAPSHOT_READ");if(!n)break;
    require(total+(size_t)n<=SNAPSHOT&&artifactbytes+(uint64_t)n<=LOGMAX,"SNAPSHOT_BOUND");
    total+=(size_t)n;artifactbytes+=(uint64_t)n;require(write(to,b,(size_t)n)==n,"SNAPSHOT_WRITE");}
  require(!close(from)&&!close(to),"SNAPSHOT_CLOSE");
  }
}
static unsigned elf_depth40;
static void elf(int fd,uint64_t id){
  require(++elf_depth40<=2,"A40_INTERPRETER_RECURSION");
  Elf64_Ehdr e;require(pread(fd,&e,sizeof(e),0)==sizeof(e)&&!memcmp(e.e_ident,ELFMAG,SELFMAG)&&
    e.e_ident[EI_CLASS]==ELFCLASS64&&e.e_ident[EI_DATA]==ELFDATA2LSB&&e.e_machine==EM_X86_64&&
    (e.e_type==ET_EXEC||e.e_type==ET_DYN)&&e.e_phnum<=128&&e.e_phentsize==sizeof(Elf64_Phdr),"ELF_IDENTITY");
  emit("{\"event\":\"elf\",\"id\":%llu,\"class\":64,\"machine\":%u,\"type\":%u,\"entry\":%llu}\n",
    (unsigned long long)id,e.e_machine,e.e_type,(unsigned long long)e.e_entry);
  for(unsigned i=0;i<e.e_phnum;i++){
    Elf64_Phdr ph;require(e.e_phoff<=268435456&&pread(fd,&ph,sizeof(ph),(off_t)(e.e_phoff+i*sizeof(ph)))==sizeof(ph),"ELF_PHDR");
    if(ph.p_type==PT_LOAD)emit("{\"event\":\"PT_LOAD\",\"id\":%llu,\"offset\":%llu,\"vaddr\":%llu,\"filesz\":%llu,\"memsz\":%llu,\"flags\":%u,\"align\":%llu}\n",
      (unsigned long long)id,(unsigned long long)ph.p_offset,(unsigned long long)ph.p_vaddr,(unsigned long long)ph.p_filesz,
      (unsigned long long)ph.p_memsz,ph.p_flags,(unsigned long long)ph.p_align);
    if(ph.p_type==PT_INTERP){
      char interp[512];require(ph.p_filesz>1&&ph.p_filesz<=sizeof(interp)&&pread(fd,interp,(size_t)ph.p_filesz,(off_t)ph.p_offset)==(ssize_t)ph.p_filesz&&
        interp[ph.p_filesz-1]==0,"ELF_INTERP");
      /* Path is supplemental. Kernel interpreter backing is NOT proved by it. */
      for(unsigned j=0;j<ph.p_filesz-1;j++)require(interp[j]>=32&&interp[j]!='"'&&interp[j]!='\\',"ELF_INTERP_TEXT");
      uint64_t interpId=sequence+1;int interpreter=interpreter_pin40(interp,id);char hash[65];
      if(interpreter>=0){
        require(!a27_digest(interpreter,hash),"A40_INTERPRETER_DIGEST");
        emit("{\"event\":\"a40-interpreter-file-pin\",\"version\":1,\"id\":%llu,\"parent\":%llu,\"sha256\":\"%s\",\"filePinBound\":true,\"mappingBound\":false}\n",
          (unsigned long long)interpId,(unsigned long long)id,hash);
        elf(interpreter,interpId);require(!close(interpreter),"A40_INTERPRETER_CLOSE");
      }
      emit("{\"event\":\"PT_INTERP\",\"id\":%llu,\"path\":\"%s\",\"filePinBound\":%s,\"backingBound\":false,\"loadBias\":\"UNKNOWN\"}\n",
        (unsigned long long)id,interp,interpreter>=0?"true":"false");
    }
    if(ph.p_type==PT_NOTE){
      unsigned char notes[16384];require(ph.p_filesz<=sizeof(notes)&&pread(fd,notes,(size_t)ph.p_filesz,(off_t)ph.p_offset)==(ssize_t)ph.p_filesz,"ELF_NOTES");
      size_t at=0;while(at+sizeof(Elf64_Nhdr)<=ph.p_filesz){
        Elf64_Nhdr n;memcpy(&n,notes+at,sizeof(n));at+=sizeof(n);
        size_t ns=((size_t)n.n_namesz+3)&~(size_t)3,ds=((size_t)n.n_descsz+3)&~(size_t)3;
        require(ns<=sizeof(notes)&&ds<=sizeof(notes)&&at+ns+ds<=ph.p_filesz,"ELF_NOTE_BOUND");
        if(n.n_type==NT_GNU_BUILD_ID&&n.n_namesz==4&&!memcmp(notes+at,"GNU",4)){
          require(n.n_descsz<=64,"BUILD_ID_BOUND");char hex[129];static const char digits[]="0123456789abcdef";
          for(unsigned j=0;j<n.n_descsz;j++){unsigned b=notes[at+ns+j];hex[j*2]=digits[b>>4];hex[j*2+1]=digits[b&15];}hex[n.n_descsz*2]=0;
          emit("{\"event\":\"build-id\",\"id\":%llu,\"hex\":\"%s\"}\n",(unsigned long long)id,hex);
        }at+=ns+ds;
      }
    }
  }
  elf_depth40--;
}
static void syscall_entry36(Task *t){
  t->syscall_logged36=1;t->first_logged=1;t->entry_nr36=t->nr;
  emit("{\"event\":\"syscall-entry\",\"tid\":%ld,\"tgid\":%ld,\"epoch\":%llu,\"operation35\":%llu,\"fdtable\":%llu,\"mmspace\":%llu,\"nr\":%llu,\"args\":[%llu,%llu,%llu,%llu,%llu,%llu]}\n",
    (long)t->tid,(long)t->tgid,(unsigned long long)t->epoch,(unsigned long long)t->operation35,
    (unsigned long long)t->fdtable,(unsigned long long)t->mmspace,(unsigned long long)t->nr,
    (unsigned long long)t->args[0],(unsigned long long)t->args[1],(unsigned long long)t->args[2],
    (unsigned long long)t->args[3],(unsigned long long)t->args[4],(unsigned long long)t->args[5]);
}
/* Only an actual PTRACE_GET_SYSCALL_INFO EXIT result, never a fabricated
 * successful return at EXEC/EXIT notification. */
static void syscall_exit36(Task *t,int64_t result){
  if(!t->syscall_logged36)return; /* e.g. a child's initial clone return */
  t->syscall_logged36=0;
  if(t->entry_nr36==SYS_clone3&&result>0&&t->clone_size40){
    int parentTid=0;
    if(t->clone40.flags&CLONE_PARENT_SETTID)
      require(remote_bytes(t,t->clone40.parent_tid,&parentTid,sizeof(parentTid))&&parentTid==result,
        "A40_CLONE3_PARENT_TID_MISMATCH");
    emit("{\"event\":\"a40-clone3-output\",\"version\":1,\"tid\":%ld,\"epoch\":%llu,\"operation\":%llu,\"child\":%lld,\"parentTid\":%d,\"parentTidRead\":%s,\"childTidPostState\":\"UNPROVED\",\"pidfdRoute\":\"REFUSED_BEFORE_CREATION\"}\n",
      (long)t->tid,(unsigned long long)t->epoch,(unsigned long long)t->operation35,(long long)result,parentTid,
      t->clone40.flags&CLONE_PARENT_SETTID?"true":"false");
    t->clone_size40=0;
  }
  emit("{\"event\":\"syscall-exit\",\"tid\":%ld,\"epoch\":%llu,\"operation35\":%llu,\"fdtable\":%llu,\"mmspace\":%llu,\"nr\":%llu,\"kernelNr\":%llu,\"result\":%lld,\"fdLifecycleIdentity\":\"must repin; never inherited from fd number\"}\n",
    (long)t->tid,(unsigned long long)t->epoch,(unsigned long long)t->operation35,
    (unsigned long long)t->fdtable,(unsigned long long)t->mmspace,(unsigned long long)t->entry_nr36,
    (unsigned long long)t->nr,(long long)result);
}
static int pin(Task *t,int fd,uint64_t id){
  mapping_lineage29(t,fd,id);
  leader(t);
  /* pidfd_getfd addresses the leader's table. A nonleader can unshare its FD
   * table: never silently substitute the leader's same-numbered descriptor. */
  if(t->tid!=t->tgid){
    Task *leader_task=NULL;
    for(unsigned k=0;k<TASKS;k++)if(tasks[k].live&&tasks[k].tid==t->tgid)leader_task=&tasks[k];
    require(leader_task&&leader_task->lineage_known&&t->lineage_known&&
      leader_task->fdtable==t->fdtable&&leader_task->stopped,"THREAD_LEADER_CAUSAL_FD_TABLE_NOT_EQUAL");
  }
  int p=(int)syscall(SYS_pidfd_open,t->tgid,0);require(p>=0,"PIDFD_OPEN");
  int held=(int)syscall(SYS_pidfd_getfd,p,fd,0);close(p);require(held>=0,"EXACT_PIDFD_GETFD_REQUIRED");
  struct stat s;struct statx x;struct statfs fs;char sha[65];
  require(!fstat(held,&s)&&!fstatfs(held,&fs)&&!syscall(SYS_statx,held,"",AT_EMPTY_PATH,STATX_BASIC_STATS|STATX_MNT_ID,&x),"PIN_METADATA");
  require((x.stx_mask&STATX_BASIC_STATS)==STATX_BASIC_STATS&&
    x.stx_ino==s.st_ino&&x.stx_dev_major==major(s.st_dev)&&x.stx_dev_minor==minor(s.st_dev)&&
    x.stx_size==(uint64_t)s.st_size&&x.stx_nlink==s.st_nlink&&x.stx_mode==s.st_mode,
    "PIN_STATX_FIELDS_NOT_VALID_OR_INCONSISTENT");
  struct statx unique={0};errno=0;
  int unique_result=(int)syscall(SYS_statx,held,"",AT_EMPTY_PATH,STATX_BASIC_STATS|0x4000U,&unique);
  int unique_errno=unique_result?errno:0;
  emit("{\"event\":\"pin-statx-fields\",\"id\":%llu,\"requestedMask\":%u,\"returnedMask\":%u,\"mode\":%u,\"links\":%u,\"atimeSec\":%lld,\"atimeNs\":%u,\"mountIdValid\":%s,\"uniqueRequestedMask\":%u,\"uniqueResult\":%d,\"uniqueErrno\":%d,\"uniqueReturnedMask\":%u,\"uniqueMountId\":%llu,\"uniqueMountIdValid\":%s}\n",
    (unsigned long long)id,STATX_BASIC_STATS|STATX_MNT_ID,x.stx_mask,x.stx_mode,x.stx_nlink,
    (long long)x.stx_atime.tv_sec,x.stx_atime.tv_nsec,(x.stx_mask&STATX_MNT_ID)?"true":"false",
    STATX_BASIC_STATS|0x4000U,unique_result,unique_errno,unique.stx_mask,(unsigned long long)unique.stx_mnt_id,
    (!unique_result&&(unique.stx_mask&0x4000U))?"true":"false");
  require(S_ISREG(s.st_mode)&&!a27_digest(held,sha),"PIN_HASH_BOUND");
  emit("{\"event\":\"kernel-pin\",\"id\":%llu,\"scope\":%llu,\"tid\":%ld,\"tgid\":%ld,\"fd\":%d,\"dev\":\"%x:%x\",\"inode\":%llu,\"size\":%lld,\"mtimeSec\":%lld,\"mtimeNs\":%ld,\"ctimeSec\":%lld,\"ctimeNs\":%ld,\"mountId\":%llu,\"fsMagic\":\"%lx\",\"flags\":%d,\"sha256\":\"%s\",\"method\":\"pidfd_getfd\",\"allTrackedTasksStopped\":false,\"scopedResourceSetStopped\":true}\n",
    (unsigned long long)id,(unsigned long long)t->last_scope30,(long)t->tid,(long)t->tgid,fd,major(s.st_dev),minor(s.st_dev),(unsigned long long)s.st_ino,(long long)s.st_size,
    (long long)s.st_mtim.tv_sec,s.st_mtim.tv_nsec,(long long)s.st_ctim.tv_sec,s.st_ctim.tv_nsec,
    (unsigned long long)x.stx_mnt_id,(unsigned long)fs.f_type,fcntl(held,F_GETFL),sha);
  unsigned char magic[4];if(pread(held,magic,4,0)==4&&!memcmp(magic,ELFMAG,4))elf(held,id);
  return held;
}
static Info info(Task *t){
  Info i={0};errno=0;long bytes=ptrace(PTRACE_GET_SYSCALL_INFO,t->tid,(void*)sizeof(i),&i);int failure=errno;
  if(bytes<=0)emit("{\"event\":\"syscall-info-refused\",\"tid\":%ld,\"errno\":%d,\"status\":%d,\"pending\":%d,\"stopped\":%d}\n",
    (long)t->tid,failure,t->status,t->pending,t->stopped);
  if(bytes<=0&&failure==ESRCH){confirm_exit30(t,"syscall-info");return (Info){0};}
  require(bytes>0,"GET_SYSCALL_INFO_REQUIRED");
  if(i.op==0){
    emit("{\"event\":\"syscall-info-none\",\"tid\":%ld,\"runtimeClosureComplete\":false}\n",(long)t->tid);
    confirm_exit30(t,"syscall-info-none");return (Info){0};
  }
  require(i.arch==AUDIT_ARCH_X86_64&&(i.op!=1||i.u.entry.nr<0x40000000ULL),"UNSUPPORTED_SYSCALL_ARCH_OR_X32");return i;
}
static void vma(Task *t,uint64_t id,uint64_t address,uint64_t length,uint64_t offset){
  require(length<=UINT64_MAX-4095&&address<=UINT64_MAX-((length+4095)&~4095ULL),"VMA_OVERFLOW");
  char path[96],line[4096],mode[8];snprintf(path,sizeof(path),"/proc/%ld/maps",(long)t->tid);FILE *f=fopen(path,"r");
  require(f!=NULL,"AFTER_MAPS");int found=0;unsigned long lo,hi,off,ino;unsigned ma,mi;
  while(fgets(line,sizeof(line),f))if(sscanf(line,"%lx-%lx %7s %lx %x:%x %lu",&lo,&hi,mode,&off,&ma,&mi,&ino)==7&&
      lo<=address&&hi>=address+((length+4095)&~4095ULL)){
    require(off<=UINT64_MAX-(address-lo)&&off+address-lo==offset,"VMA_OFFSET_UNBOUND");
    emit("{\"event\":\"causal-vma\",\"id\":%llu,\"address\":%llu,\"start\":%lu,\"end\":%lu,\"offset\":%lu,\"permissions\":\"%s\",\"dev\":\"%x:%x\",\"inode\":%lu,\"descriptorIdentityKeptSeparate\":true,\"proof\":\"scoped-mm-fd-stop+kernel-pin+isolated-syscall-exit\"}\n",
      (unsigned long long)id,(unsigned long long)address,lo,hi,off,mode,ma,mi,ino);found=1;break;
  }fclose(f);require(found,"VMA_RANGE_UNBOUND");
}
static void isolated_memory(Task *t){
  freeze(t);uint64_t id=sequence+1;int held=-1;
  if(t->nr==SYS_mmap&&!(t->args[3]&MAP_ANONYMOUS))held=pin(t,(int)t->args[4],id);
  snapshot(t,"before",id);
  emit("{\"event\":\"memory-entry\",\"id\":%llu,\"scope\":%llu,\"tid\":%ld,\"tgid\":%ld,\"mmspace\":%llu,\"fdtable\":%llu,\"epoch\":%llu,\"syscall\":%llu,\"args\":[%llu,%llu,%llu,%llu,%llu,%llu]}\n",
    (unsigned long long)id,(unsigned long long)t->last_scope30,(long)t->tid,(long)t->tgid,
    (unsigned long long)t->mmspace,(unsigned long long)t->fdtable,(unsigned long long)t->epoch,(unsigned long long)t->nr,(unsigned long long)t->args[0],(unsigned long long)t->args[1],
    (unsigned long long)t->args[2],(unsigned long long)t->args[3],(unsigned long long)t->args[4],(unsigned long long)t->args[5]);
  resume(t,0);
  for(;;){
    pid_t p=t->live?(t->pending?t->tid:wait_event(0)):0;
    if(!t->live){
      emit("{\"event\":\"mapping-abandoned\",\"id\":%llu,\"tid\":%ld,\"reason\":\"confirmed-task-death\",\"runtimeClosureComplete\":false}\n",
        (unsigned long long)id,(long)t->tid);
      if(held>=0){close(held);}
      return;
    }
    if(p!=t->tid){service_unrelated30(t);continue;}
    int sig=WSTOPSIG(t->status);unsigned event=(unsigned)t->status>>16;
    if(event==PTRACE_EVENT_EXIT){
      /* No syscall return/VMA proof is invented. Leave this kernel exit stop
       * pending for the normal dispatcher and preserve the independent
       * Guardian; killing every actor would defeat source-safe OOM cleanup. */
      emit("{\"event\":\"mapping-abandoned\",\"id\":%llu,\"tid\":%ld,\"reason\":\"kernel-exit-stop-before-return\",\"runtimeClosureComplete\":false}\n",
        (unsigned long long)id,(long)t->tid);
      if(held>=0){close(held);}
      return;
    }
    if(sig==(SIGTRAP|0x80)){Info i=info(t);
      if(!t->live)continue;
      require(i.op==2,"MAPPING_EXIT_EXPECTED");
      int64_t result=i.u.exit.result;
      syscall_exit36(t,result);
      emit("{\"event\":\"memory-exit\",\"id\":%llu,\"tid\":%ld,\"result\":%lld,\"failed\":%s}\n",
        (unsigned long long)id,(long)t->tid,(long long)result,i.u.exit.error?"true":"false");
      if(!i.u.exit.error&&held>=0)vma(t,id,(uint64_t)result,t->args[1],t->args[5]);
      snapshot(t,"after",id);if(held>=0)close(held);t->pending=0;t->entered=0;return;
    }
    require(!event,"UNEXPECTED_EVENT_DURING_MAPPING");
    require(!t->signal,"MULTIPLE_DEFERRED_SIGNALS");t->signal=sig;resume(t,0);
  }
}
static void isolated_exec(Task *t){
  freeze(t);uint64_t id=sequence+1;
  int held=pin(t,(int)t->args[0],id);
  if(t->exec_generation||t->args[0]!=3||t->args[4]!=AT_EMPTY_PATH||!r402_exec_image(held)){
    emit("{\"event\":\"a402-exec-profile-refused\",\"version\":1,\"tid\":%ld,\"reason\":\"INTERPRETER_RELOCATION_OR_WRITABLE_IMAGE_UNOBSERVED\",\"beforeKernelEffect\":true}\n",
      (long)t->tid);
    require(!close(held),"A402_EXEC_PIN_CLOSE");
    struct user_regs_struct regs;require(!ptrace(PTRACE_GETREGS,t->tid,0,&regs),"A402_EXEC_PROFILE_REGS");
    regs.orig_rax=(unsigned long)-1;
    require(!ptrace(PTRACE_SETREGS,t->tid,0,&regs),"A402_EXEC_PROFILE_REFUSAL");
    t->denied=1;resume(t,0);return;
  }
  if(t->approved_exec){
    char hash[65];require(fcntl(held,F_GET_SEALS)==15&&!a27_digest(held,hash)&&
      !strcmp(hash,"adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0"),"EXACT_SEALED_NODE_AT_EXEC");
  }
  emit("{\"event\":\"exec-fd-entry\",\"id\":%llu,\"tid\":%ld,\"fd\":%d,\"flags\":%llu}\n",
    (unsigned long long)id,(long)t->tid,(int)t->args[0],(unsigned long long)t->args[4]);
  resume(t,0);
  for(;;){
    pid_t p=t->live?(t->pending?t->tid:wait_event(0)):0;
    if(!t->live){
      emit("{\"event\":\"exec-abandoned\",\"id\":%llu,\"tid\":%ld,\"runtimeClosureComplete\":false}\n",
        (unsigned long long)id,(long)t->tid);
      close(held);return;
    }
    if(p!=t->tid){service_unrelated30(t);continue;}
    unsigned event=(unsigned)t->status>>16;int sig=WSTOPSIG(t->status);
    if(event==PTRACE_EVENT_EXEC){
      exec_event(t);
      Elf64_Ehdr image402;R402KernelMapping mapping402;
      require(pread(held,&image402,sizeof(image402),0)==sizeof(image402),"A402_EXEC_ELF_RECHECK");
      (void)r402_kernel_mapping(t->tid,image402.e_entry,held,&mapping402);
      emit("{\"event\":\"a402-kernel-vma-query\",\"version\":1,\"tid\":%ld,\"epoch\":%llu,\"queryErrno\":%d,\"metadataValid\":%s,\"inodeDeviceMatched\":%s,\"fileInode\":\"%llu\",\"vmaInode\":\"%llu\",\"fileMount\":\"%llu\",\"fileMajor\":%u,\"fileMinor\":%u,\"vmaMajor\":%u,\"vmaMinor\":%u,\"start\":\"%llu\",\"end\":\"%llu\",\"offset\":\"%llu\",\"kernelMountJoin\":false,\"exactBackingBound\":false,\"applicationAdmission\":\"CLOSED\"}\n",
        (long)t->tid,(unsigned long long)t->epoch,mapping402.queryErrno,mapping402.metadataValid?"true":"false",
        mapping402.inodeDeviceMatched?"true":"false",(unsigned long long)mapping402.fileInode,
        (unsigned long long)mapping402.vma.inode,(unsigned long long)mapping402.fileMount,
        mapping402.fileMajor,mapping402.fileMinor,mapping402.vma.major,mapping402.vma.minor,
        (unsigned long long)mapping402.vma.start,(unsigned long long)mapping402.vma.end,
        (unsigned long long)mapping402.vma.offset);
      close(held);t->pending=0;t->entered=0;return;
    }
    if(sig==(SIGTRAP|0x80)){
      Info i=info(t);if(!t->live)continue;
      require(i.op==2&&i.u.exit.error,"EXEC_FAILED_EXIT_EXPECTED");
      syscall_exit36(t,i.u.exit.result);
      emit("{\"event\":\"exec-fd-refused\",\"id\":%llu,\"result\":%lld}\n",(unsigned long long)id,(long long)i.u.exit.result);
      close(held);t->pending=0;t->entered=0;return;
    }
    require(!event&&!t->signal,"EXEC_UNEXPECTED_EVENT_OR_SIGNAL_BOUND");t->signal=sig;resume(t,0);
  }
}
static void normalize_exec(Task *t){
  /* No fd:80 alias, path reopen, or unpinned exec fallback. The canonical
   * initial five-slot FD3 exec is handled by isolated_exec. All subsequent
   * image transitions need new authority and remain refused in this profile. */
  emit("{\"event\":\"a402-path-exec-refused\",\"version\":1,\"tid\":%ld,\"operation\":%llu,\"beforeKernelEffect\":true}\n",
    (long)t->tid,(unsigned long long)t->operation35);
  struct user_regs_struct r;require(!ptrace(PTRACE_GETREGS,t->tid,0,&r),"A402_EXEC_REGS");
  r.orig_rax=(unsigned long)-1;require(!ptrace(PTRACE_SETREGS,t->tid,0,&r),"A402_EXEC_REFUSAL");
  t->denied=1;resume(t,0);
}
static const char *fd_operation(uint64_t nr){
  switch(nr){
    case SYS_open:return "open";case SYS_openat:return "openat";case SYS_openat2:return "openat2";
    case SYS_close:return "close";case SYS_close_range:return "close_range";
    case SYS_dup:return "dup";case SYS_dup2:return "dup2";case SYS_dup3:return "dup3";case SYS_fcntl:return "fcntl";
    case SYS_recvmsg:return "recvmsg";case SYS_recvmmsg:return "recvmmsg";
    case SYS_sendmsg:return "sendmsg";case SYS_sendmmsg:return "sendmmsg";
    case SYS_clone:return "clone";case SYS_clone3:return "clone3";case SYS_fork:return "fork";case SYS_vfork:return "vfork";
    case SYS_unshare:return "unshare";case SYS_socket:return "socket";case SYS_socketpair:return "socketpair";
    case SYS_pipe:return "pipe";case SYS_pipe2:return "pipe2";case SYS_accept:return "accept";case SYS_accept4:return "accept4";
    case SYS_memfd_create:return "memfd_create";case SYS_pidfd_open:return "pidfd_open";case SYS_pidfd_getfd:return "pidfd_getfd";
    default:return NULL;
  }
}
static int remote_bytes(Task *t,uint64_t address,void *bytes,size_t n){
  if(!address||n>16384||address>UINT64_MAX-n)return 0;
  struct iovec local={bytes,n},remote={(void*)(uintptr_t)address,n};
  return process_vm_readv(t->tid,&local,1,&remote,1,0)==(ssize_t)n;
}
#include "runtimeTransportA39.node.h"
static void isolated_fd_array29(Task *t){
  freeze(t);resume(t,0);
  for(;;){
    pid_t pid=t->live?(t->pending?t->tid:wait_event(0)):0;
    if(!t->live){
      emit("{\"event\":\"fd-array-abandoned\",\"tid\":%ld,\"runtimeClosureComplete\":false}\n",(long)t->tid);return;
    }
    if(pid!=t->tid){service_unrelated30(t);continue;}
    require(WSTOPSIG(t->status)==(SIGTRAP|0x80),"FD_ARRAY_INTERRUPTED_UNRESOLVED");
    Info i=info(t);if(!t->live)continue;
    require(i.op==2,"FD_ARRAY_EXIT_EXPECTED");
    syscall_exit36(t,i.u.exit.result);
    fd_exit29(t,i.u.exit.result);socket_pair39(t,i.u.exit.result);t->pending=0;t->entered=0;return;
  }
}
static void isolated_clone29(Task *t){
  freeze(t);t->clone_exact=1;t->clone_flags=0;
  if(t->nr==SYS_clone3){
    struct clone_args args={0};require((t->args[1]==64||t->args[1]==80||t->args[1]==88)&&t->args[1]<=sizeof(args)&&
      remote_bytes(t,t->args[0],&args,(size_t)t->args[1]),"EXACT_CLONE3_ARGUMENT_BOUND");
    const uint64_t allowed=CLONE_VM|CLONE_FS|CLONE_FILES|CLONE_SIGHAND|
      CLONE_VFORK|CLONE_PARENT|CLONE_THREAD|CLONE_SYSVSEM|CLONE_SETTLS|
      CLONE_PARENT_SETTID|CLONE_CHILD_CLEARTID|CLONE_CHILD_SETTID|CLONE_IO;
    require(!(args.flags&~allowed)&&!args.set_tid&&!args.set_tid_size&&!args.cgroup&&
      args.exit_signal<NSIG&&args.stack<=UINT64_MAX-args.stack_size,"A40_CLONE3_UNSUPPORTED_ABI");
    t->clone40=args;t->clone_size40=(unsigned)t->args[1];
    t->clone_flags=args.flags;
    emit("{\"event\":\"clone3-arguments\",\"version\":2,\"tid\":%ld,\"epoch\":%llu,\"operation\":%llu,\"bytes\":%llu,\"flags\":%llu,\"pidfdPointer\":%llu,\"childTidPointer\":%llu,\"parentTidPointer\":%llu,\"exitSignal\":%llu,\"stack\":%llu,\"stackSize\":%llu,\"tls\":%llu,\"setTidPointer\":%llu,\"setTidSize\":%llu,\"cgroup\":%llu,\"kernelConsumptionIsolated\":true}\n",
      (long)t->tid,(unsigned long long)t->epoch,(unsigned long long)t->operation35,
      (unsigned long long)t->args[1],(unsigned long long)args.flags,(unsigned long long)args.pidfd,
      (unsigned long long)args.child_tid,(unsigned long long)args.parent_tid,(unsigned long long)args.exit_signal,
      (unsigned long long)args.stack,(unsigned long long)args.stack_size,(unsigned long long)args.tls,
      (unsigned long long)args.set_tid,(unsigned long long)args.set_tid_size,(unsigned long long)args.cgroup);
  }else if(t->nr==SYS_clone)t->clone_flags=t->args[0];
  else if(t->nr==SYS_vfork)t->clone_flags=CLONE_VM|CLONE_VFORK;
  resume(t,0);
  for(;;){
    pid_t pid=t->live?(t->pending?t->tid:wait_event(0)):0;
    if(!t->live){
      emit("{\"event\":\"clone-abandoned\",\"tid\":%ld,\"runtimeClosureComplete\":false}\n",(long)t->tid);return;
    }
    if(pid!=t->tid){service_unrelated30(t);continue;}
    unsigned event=(unsigned)t->status>>16;
    if(event==PTRACE_EVENT_CLONE||event==PTRACE_EVENT_FORK||event==PTRACE_EVENT_VFORK){
      /* Kernel creation consumed exact args; child is already tracked/stopped.
       * Resume the ordinary scheduler so vfork can run its child safely. */
      return;
    }
    if(WSTOPSIG(t->status)==(SIGTRAP|0x80)){
      Info i=info(t);if(!t->live)continue;
      require(i.op==2&&i.u.exit.error,"CLONE_FAILURE_EXIT");
      syscall_exit36(t,i.u.exit.result);
      t->pending=0;t->entered=0;return;
    }
    require(!event,"CLONE_EVENT_UNRESOLVED");resume(t,0);
  }
}
static void descriptor_exit(Task *t,int64_t result){
  const char *kind=fd_operation(t->nr);if(!kind)return;
  emit("{\"event\":\"fd-lifecycle\",\"tid\":%ld,\"epoch\":%llu,\"operation\":\"%s\",\"result\":%lld,\"identityInheritedFromSlot\":false}\n",
    (long)t->tid,(unsigned long long)t->epoch,kind,(long long)result);
}
static int memory_op(uint64_t nr){
  return nr==SYS_mmap||nr==SYS_mremap||nr==SYS_munmap||nr==SYS_mprotect||nr==SYS_pkey_mprotect||
    nr==SYS_madvise||nr==SYS_msync;
}
/* Inspect every syscall stop as before. Persist the relevant mapping/FD/exec
 * and transport history, not unrelated futex/read/poll traffic. This does not
 * increase EVENTS/LOGMAX or skip a ptrace stop, security check or lineage update.
 * A first entry witnesses each actual thread even if it subsequently only waits. */
static int logged_syscall30(uint64_t nr){
  return memory_op(nr)||mutator29(nr)||nr==SYS_execve||nr==SYS_execveat||nr==SYS_sendmsg||
    nr==SYS_clone||nr==SYS_clone3||nr==SYS_fork||nr==SYS_vfork||
    nr==SYS_io_uring_setup||nr==SYS_io_uring_enter||nr==SYS_io_uring_register;
}
static void exec_event(Task *t){
  leader(t);require(t->tid==t->tgid,"NONLEADER_EXEC_UNRESOLVED");snapshot(t,"exec",sequence+1);
  char path[96];snprintf(path,sizeof(path),"/proc/%ld/auxv",(long)t->tid);int fd=open(path,O_RDONLY|O_CLOEXEC|O_NOFOLLOW);
  require(fd>=0,"AUXV_OPEN");Elf64_auxv_t aux;unsigned n=0;int ended=0;
  while(n++<128&&read(fd,&aux,sizeof(aux))==sizeof(aux)){
    if(aux.a_type==AT_ENTRY||aux.a_type==AT_BASE||aux.a_type==AT_PHDR||aux.a_type==AT_PHNUM)
      emit("{\"event\":\"auxv\",\"tid\":%ld,\"key\":%llu,\"value\":%llu}\n",(long)t->tid,(unsigned long long)aux.a_type,(unsigned long long)aux.a_un.a_val);
    if(aux.a_type==AT_NULL){ended=1;break;}
  }close(fd);require(ended,"AUXV_BOUND");
  emit("{\"event\":\"exec-observed\",\"tid\":%ld,\"interpreterBackingBound\":false,\"runtimeClosureComplete\":false}\n",(long)t->tid);
}
static void process_one30(Task *t){
  if(transport_wait39[t-tasks]){isolated_transport39(t);return;}
  int sig=WSTOPSIG(t->status);unsigned event=(unsigned)t->status>>16;t->pending=0;
  if(sig==(SIGTRAP|0x80)){
    Info i=info(t);
    if(!t->live)return;
    if(i.op==1){
      t->nr=i.u.entry.nr;memcpy(t->args,i.u.entry.args,sizeof(t->args));t->entered=1;if(!t->tgid_known)leader(t);
      require(operations35<UINT64_MAX,"SYSCALL_OPERATION_OVERFLOW");t->operation35=++operations35;
      require(t->fdtable!=0,"SYSCALL_WITHOUT_FD_TABLE");
      require(t->lineage_known&&t->mmspace,"SYSCALL_WITHOUT_MMSPACE");
      /* BEFORE dispatch: isolated handlers consume their own EXIT stops. */
      if(logged_syscall30(t->nr)||!t->first_logged)syscall_entry36(t);
      unsigned refused402=r402_route(t->nr,t->args);
      if(refused402){
        emit("{\"event\":\"a402-profile-refusal\",\"version\":1,\"tid\":%ld,\"epoch\":%llu,\"operation\":%llu,\"nr\":%llu,\"reason\":\"%s\",\"beforeKernelEffect\":true,\"COWObserved\":false}\n",
          (long)t->tid,(unsigned long long)t->epoch,(unsigned long long)t->operation35,
          (unsigned long long)t->nr,r402_route_name(refused402));
        struct user_regs_struct regs;require(!ptrace(PTRACE_GETREGS,t->tid,0,&regs),"A402_REFUSAL_REGS");
        regs.orig_rax=(unsigned long)-1;
        require(!ptrace(PTRACE_SETREGS,t->tid,0,&regs),"A402_REFUSAL_INSTALL");
        t->denied=1;resume(t,0);return;
      }
      if(t->nr==SYS_clone||t->nr==SYS_clone3||t->nr==SYS_fork||t->nr==SYS_vfork){isolated_clone29(t);return;}
      if(t->nr==SYS_openat2){
        freeze(t);uint64_t how[3]={0};require(t->args[3]>=24&&t->args[3]<=24&&remote_bytes(t,t->args[2],how,24),"OPENAT2_HOW_BOUND");
        t->open_flags=how[0];table29(t->fdtable)->uncertain=1; /* pointer consumption not isolated */
      }
      fd_entry29(t);
      if(t->nr==SYS_sendmsg||t->nr==SYS_recvmsg){isolated_transport39(t);return;}
      if(t->nr==SYS_pipe||t->nr==SYS_pipe2||t->nr==SYS_socketpair){isolated_fd_array29(t);return;}
      if(t->nr==SYS_io_uring_setup||t->nr==SYS_io_uring_enter||t->nr==SYS_io_uring_register||
        t->nr==SYS_pidfd_getfd||t->nr==SYS_recvmmsg||t->nr==SYS_sendmmsg||
        t->nr==SYS_userfaultfd||t->nr==SYS_perf_event_open||t->nr==SYS_bpf){
        emit("{\"event\":\"a39-operation-denied-before-materialization\",\"tid\":%ld,\"epoch\":%llu,\"operation\":%llu,\"nr\":%llu,\"reason\":\"unsupported-causal-route\"}\n",
          (long)t->tid,(unsigned long long)t->epoch,(unsigned long long)t->operation35,(unsigned long long)t->nr);
        struct user_regs_struct r;require(!ptrace(PTRACE_GETREGS,t->tid,0,&r),"URING_REGS");r.orig_rax=(unsigned long)-1;
        require(!ptrace(PTRACE_SETREGS,t->tid,0,&r),"URING_DISABLE");t->denied=1;
      }else if(memory_op(t->nr)){isolated_memory(t);return;}
      else if(t->nr==SYS_execveat){isolated_exec(t);return;}
      else if(t->nr==SYS_execve){normalize_exec(t);return;}
    }else if(i.op==2){
      if(t->denied){struct user_regs_struct r;require(!ptrace(PTRACE_GETREGS,t->tid,0,&r),"URING_EXIT");r.rax=(unsigned long)-ENOSYS;
        require(!ptrace(PTRACE_SETREGS,t->tid,0,&r),"URING_ENOSYS");t->denied=0;}
      syscall_exit36(t,i.u.exit.result);t->entered=0;
      descriptor_exit(t,i.u.exit.result);
      fd_exit29(t,i.u.exit.result);
    }else abort_trace("SYSCALL_INFO_OP");
  }else if(event){
    if(event==PTRACE_EVENT_EXEC)exec_event(t);
    else if(event==PTRACE_EVENT_FORK||event==PTRACE_EVENT_VFORK||event==PTRACE_EVENT_CLONE){
      unsigned long child=0;require(!ptrace(PTRACE_GETEVENTMSG,t->tid,0,&child),"CLONE_MESSAGE");
      emit("{\"event\":\"lineage\",\"parent\":%ld,\"child\":%lu,\"kind\":%u,\"cloneArgsUntrustedUntilKernelEvent\":true}\n",(long)t->tid,child,event);
    }else require(event==PTRACE_EVENT_STOP||event==PTRACE_EVENT_EXIT,"UNKNOWN_PTRACE_EVENT");
  }else {require(!t->signal,"SIGNAL_QUEUE_BOUND");t->signal=sig;}
}
static void process(Task *t){
  require(scope_depth30<TASKS,"ISOLATION_NESTING_BOUND");
  active_scopes30[scope_depth30++]=t;
  process_one30(t);
  require(scope_depth30&&active_scopes30[scope_depth30-1]==t,"ISOLATION_STACK");
  scope_depth30--;
}
int main(int argc,char **argv){
  /* output directory (private/new), finite owner cgroup, admitted ELF, SHA, args */
  if(argc<6)return 81;
  /* Explicit launcher ABI. Legacy broker fd:10/fd:80 assumptions are NOT
   * silently rewritten; that route retains its historical UNKNOWN roots.
   * Only clean: actors compatible with the five-slot ABI enter this path. */
  require(!strncmp(argv[3],"clean:",6),"A402_CANONICAL_FIVE_SLOT_REQUIRED_NO_LEGACY_FALLBACK");
  clean_root40=1;argv[3]+=6;
  if(argc>=14&&!strcmp(argv[6],"--bootstrap")){
    char *end=NULL;long fd=strtol(argv[13],&end,10);
    require(end&&!*end&&fd>=0&&fd<FDS29,"A402_OBSERVER_FD");
    struct ucred peer;socklen_t len=sizeof(peer);int type=0;socklen_t size=sizeof(type);
    require(!getsockopt((int)fd,SOL_SOCKET,SO_TYPE,&type,&size)&&type==SOCK_SEQPACKET&&
      !getsockopt((int)fd,SOL_SOCKET,SO_PEERCRED,&peer,&len)&&peer.pid==getppid()&&
      peer.uid==geteuid()&&peer.gid==getegid(),"A402_LEGACY_OBSERVER_PARENT_BINDING");
    observer402=(int)fd;argv[13]="4";
  }
  require(a27_now_ms()>0,"MONOTONIC");deadline=a27_now_ms()+120000;
  struct rlimit fds={1024,1024},as={536870912,536870912},stack={8388608,8388608};
  /* Apply observer-only limits AFTER fork. Do not lower the child's inherited
   * finite 16-GiB Owner hard limit or try to raise its 96-FD hard limit. */
  struct rlimit inherited;require(!getrlimit(RLIMIT_NOFILE,&inherited)&&inherited.rlim_cur>=81,"INHERITED_FD_LIMIT");
  fds.rlim_cur=fds.rlim_max=inherited.rlim_cur<1024?inherited.rlim_cur:1024;
  logdir=open(argv[1],O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);struct stat d;
  require(logdir>=0&&!fstat(logdir,&d)&&(d.st_mode&0777)==0700&&d.st_uid==geteuid(),"PRIVATE_LOG_DIRECTORY");
  int output=openat(logdir,"events.ndjson",O_WRONLY|O_CREAT|O_EXCL|O_CLOEXEC|O_NOFOLLOW,0600);require(output>=0,"LOG_CREATE");
  logfile=fdopen(output,"w");require(logfile!=NULL,"LOG_FD");
  char control[4096],b[128];snprintf(control,sizeof(control),"%s/memory.max",argv[2]);
  require(!a27_text(control,b,sizeof(b))&&strcmp(b,"max\n")&&strtoull(b,NULL,10)>0,"FINITE_OWNER_GROUP");
  int input;
  if(!strncmp(argv[3],"fd:",3)){
    char *end=NULL;long n=strtol(argv[3]+3,&end,10);require(end&&!*end&&n>=0&&n<=1023,"INHERITED_EXEC_FD");
    input=fcntl((int)n,F_DUPFD_CLOEXEC,3);
  }else input=open(argv[3],O_RDONLY|O_CLOEXEC|O_NOFOLLOW);
  char sha[65];
  require(input>=0&&!a27_digest(input,sha)&&!strcmp(sha,argv[4]),"ADMITTED_EXECUTABLE_DIGEST");
  int image;unsigned char bytes[65536];off_t at=0;
  if(!strncmp(argv[3],"fd:",3)){
    /* Retained broker proves /proc/self/exe is the SAME object as fd 10.
     * A second byte-identical memfd would violate that accepted proof. */
    require(fcntl(input,F_GET_SEALS)==15,"INHERITED_EXEC_IMMUTABLE");image=input;
  }else{
    image=(int)syscall(SYS_memfd_create,"rahal-a28-exec",MFD_ALLOW_SEALING);require(image>=0,"EXEC_MEMFD");
    for(;;){ssize_t n=pread(input,bytes,sizeof(bytes),at);require(n>=0,"EXEC_READ");if(!n)break;require(write(image,bytes,(size_t)n)==n,"EXEC_WRITE");at+=n;}
    require(!fcntl(image,F_ADD_SEALS,15)&&!a27_digest(image,sha)&&!strcmp(sha,argv[4]),"EXEC_IMMUTABLE");close(input);
  }elf(image,sequence+1);
  sigset_t previous_mask30;sigemptyset(&child_events30);sigaddset(&child_events30,SIGCHLD);
  require(!sigprocmask(SIG_BLOCK,&child_events30,&previous_mask30),"CHILD_EVENT_MASK");
  int gate[2],control40[2]={-1,-1},writers40[2]={-1,-1},null40=-1;
  R40SourceFd sources40[5];memset(sources40,0,sizeof(sources40));
  if(clean_root40){
    require(!socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,control40),"A40_CONTROL_PAIR");
    int yes=1;require(!setsockopt(control40[0],SOL_SOCKET,SO_PASSCRED,&yes,sizeof(yes)),"A40_RECEIPT_CREDENTIALS");
    null40=open("/dev/null",O_RDONLY|O_CLOEXEC|O_NOFOLLOW);struct stat ns;
    require(null40>=0&&!fstat(null40,&ns)&&S_ISCHR(ns.st_mode)&&major(ns.st_rdev)==1&&minor(ns.st_rdev)==3,"A40_STDIN");
    for(unsigned k=0;k<2;k++){
      int p[2];require(!pipe2(p,O_CLOEXEC),"A40_STREAM_PIPE");
      stream_read40[k]=p[0];writers40[k]=p[1];
      require(fcntl(p[0],F_SETFL,O_NONBLOCK)==0,"A40_STREAM_NONBLOCK");
      stream_log40[k]=openat(logdir,k?"stderr.a40":"stdout.a40",O_WRONLY|O_CREAT|O_EXCL|O_CLOEXEC|O_NOFOLLOW,0600);
      require(stream_log40[k]>=0,"A40_STREAM_FILE");
    }
    int supplied[5]={null40,writers40[0],writers40[1],image,control40[1]};
    for(unsigned k=0;k<5;k++){
      require(fd_sequence29<UINT64_MAX&&description_sequence29<UINT64_MAX,"A40_GENERATION_OVERFLOW");
      require(r40_source_pin(&sources40[k],supplied[k],++fd_sequence29,++description_sequence29),"A40_SOURCE_PIN");
    }
    require(fcntl(image,F_GET_SEALS)==15,"A40_IMAGE_NOT_IMMUTABLE");
    gate[0]=control40[1];gate[1]=control40[0];
  }else require(!pipe2(gate,O_CLOEXEC),"INITIAL_GATE");
  rootpid=fork();require(rootpid>=0,"OWNER_FORK");
  if(!rootpid){
    require(!sigprocmask(SIG_SETMASK,&previous_mask30,NULL),"TRACE_CHILD_SIGNAL_MASK");
    if(!clean_root40){
      close(gate[1]);char go;require(read(gate[0],&go,1)==1&&go=='G',"OWNER_GATE");close(gate[0]);
    }
    char path[4096];snprintf(path,sizeof(path),"%s/cgroup.procs",argv[2]);
    int g=open(path,O_WRONLY|O_CLOEXEC|O_NOFOLLOW);require(g>=0&&write(g,"0",1)==1,"OWNER_MEMBERSHIP");close(g);
    if(clean_root40){
      if(!r40_child_table(sources40))_exit(125);
      argv[5]=argv[3];syscall(SYS_execveat,3,"",&argv[5],environ,AT_EMPTY_PATH);_exit(126);
    }
    close(output);close(logdir);
    /* Native child has an independent FD table; all later CLONE_FILES holders
     * descend from it and are covered by ptrace's kernel clone/fork events. */
    argv[5]=argv[3];syscall(SYS_execveat,image,"",&argv[5],environ,AT_EMPTY_PATH);_exit(92);
  }
  Table29 *initial29=new_table29();
  if(clean_root40){
    R40Bootstrap receipt;
    require(r40_parent_receipt(control40[0],rootpid,sources40,&receipt),"A40_BOOTSTRAP_RECEIPT");
    /* The child is now blocked on the one-byte native go message at FD 4.
     * All original FDs >=5 were closed BEFORE the receipt. Pin metadata is
     * captured in the independent parent, not trusted from child claims. */
    for(unsigned k=0;k<5;k++){
      R40SourceFd *s=&sources40[k];
      install29(initial29,(int)k,s->description,s->generation,k==3);
      emit("{\"event\":\"a40-bootstrap-fd\",\"version\":1,\"tid\":%ld,\"slot\":%u,\"originalFd\":%d,\"sourceGeneration\":%llu,\"generation\":%llu,\"description\":%llu,\"dev\":\"%llu\",\"inode\":\"%llu\",\"mount\":\"%llu\",\"mode\":%llu,\"access\":%d,\"sourceFdFlags\":%d,\"origin\":\"supervisor-created-or-sealed\",\"aliasClass\":\"distinct-causal-creation\",\"childCredentialsVerified\":true}\n",
        (long)rootpid,k,s->fd,(unsigned long long)s->generation,(unsigned long long)initial29->fd[k].generation,
        (unsigned long long)s->description,(unsigned long long)s->st.st_dev,(unsigned long long)s->st.st_ino,
        (unsigned long long)s->mount,(unsigned long long)s->st.st_mode,s->statusflags&O_ACCMODE,s->fdflags);
    }
    require(!close(null40)&&!close(writers40[0])&&!close(writers40[1])&&!close(control40[1]),"A40_PARENT_HANDOFF_CLOSE");
  }else{
  initial29->uncertain=1; /* inherited pre-trace OFD equivalence is not guessed */
  /* Native supervisor's inherited upper bound, not a fabricated child FD
   * snapshot: child may already have closed a gate end before its first stop.
   * Pre-observation origins, aliases and close timing stay UNKNOWN. */
  for(unsigned k=0;k<FDS29;k++){
    int flags=fcntl((int)k,F_GETFD);
    if(flags<0){require(errno==EBADF,"A39_INHERITED_FD_INVENTORY");continue;}
    if((int)k==gate[1])continue; /* child closed this end before its gate read */
    struct stat st;require(!fstat((int)k,&st),"A39_INHERITED_FD_METADATA");
    install29(initial29,(int)k,++description_sequence29,0,(flags&FD_CLOEXEC)!=0);
    emit("{\"event\":\"a39-inherited-fd-root\",\"tid\":%ld,\"fd\":%u,\"generation\":%llu,\"dev\":%llu,\"inode\":%llu,\"upstreamOrigin\":\"UNKNOWN\",\"aliasEquivalence\":\"UNKNOWN\",\"causalBoundary\":\"single-threaded-supervisor-fork\"}\n",
      (long)rootpid,k,(unsigned long long)initial29->fd[k].generation,(unsigned long long)st.st_dev,(unsigned long long)st.st_ino);
  }
  close(gate[0]);
  }
  Task *initial30=task(rootpid);initial30->fdtable=initial29->id;
  initial30->mmspace=++mm_sequence30;initial30->lineage_known=1;
  emit("{\"event\":\"initial-resource-lineage\",\"tid\":%ld,\"mmspace\":%llu,\"fdtable\":%llu}\n",
    (long)initial30->tid,(unsigned long long)initial30->mmspace,(unsigned long long)initial30->fdtable);
  require(!setrlimit(RLIMIT_NOFILE,&fds)&&!setrlimit(RLIMIT_AS,&as)&&!setrlimit(RLIMIT_STACK,&stack),"OBSERVER_LIMITS");
  unsigned long options=PTRACE_O_TRACESYSGOOD|PTRACE_O_TRACECLONE|PTRACE_O_TRACEFORK|PTRACE_O_TRACEVFORK|
    PTRACE_O_TRACEEXEC|PTRACE_O_TRACEEXIT|PTRACE_O_EXITKILL;
  require(!ptrace(PTRACE_SEIZE,rootpid,0,(void*)options),"SEIZE_BEFORE_EXEC_REQUIRED");
  require(!ptrace(PTRACE_INTERRUPT,rootpid,0,0),"INITIAL_INTERRUPT");wait_event(0);
  require(tasks[0].stopped&&send(gate[1],"G",1,MSG_NOSIGNAL)==1,"INITIAL_STOP");
  if(observer402>=0)control_parent402=gate[1];else close(gate[1]);
  while(live){
    int work=0;
    for(unsigned i=0;i<TASKS;i++)if(tasks[i].live&&tasks[i].stopped&&tasks[i].pending&&
      (!transport_wait39[i]||transport_ready39(&tasks[i]))){process(&tasks[i]);work=1;}
    for(unsigned i=0;i<TASKS;i++)if(tasks[i].live&&tasks[i].fdtable&&tasks[i].mmspace&&tasks[i].lineage_known&&tasks[i].stopped&&!tasks[i].pending){int sig=tasks[i].signal;tasks[i].signal=0;resume(&tasks[i],sig);}
    if(live&&!work)wait_event(0);
  }
  drain_streams40();
  if(control_parent402>=0)require(!close(control_parent402),"A402_PROXY_CLOSE");
  for(unsigned k=0;k<2;k++)if(stream_read40[k]>=0){
    require(!fsync(stream_log40[k])&&!close(stream_log40[k])&&!close(stream_read40[k]),"A40_STREAM_CLOSE");
  }
  emit("{\"event\":\"trace-ended\",\"runtimeClosureComplete\":false,\"allTrackedActorsReaped\":true,\"rootExit\":%d,\"cleanBootstrap40\":%s}\n",rootstatus,clean_root40?"true":"false");
  close(image);close(logdir);fclose(logfile);return rootstatus;
}
