/* Included by the actual A28 tracer. Bounded x86-64 FD-table lineage.
 * Concurrent unsynchronized mutators and unpaired transfers are explicit
 * uncertainty, not permission to reuse a prior slot's object identity. */
#ifndef RAHAL_LINEAGE29
#define RAHAL_LINEAGE29
#include <linux/sched.h>
#include <linux/close_range.h>
#define FDS29 1024
typedef struct {uint64_t generation,description,parent;unsigned live,cloexec;} Slot29;
typedef struct {uint64_t id;unsigned refs,busy,uncertain;Slot29 fd[FDS29];} Table29;
static Table29 tables29[TASKS];static uint64_t table_sequence29,fd_sequence29,description_sequence29;
static Table29 *table29(uint64_t id){
  for(unsigned i=0;i<TASKS;i++)if(tables29[i].refs&&tables29[i].id==id)return &tables29[i];
  abort_trace("FD_TABLE_NOT_REGISTERED");return NULL;
}
static Table29 *new_table29(void){
  for(unsigned i=0;i<TASKS;i++)if(!tables29[i].refs){
    memset(&tables29[i],0,sizeof(Table29));tables29[i].refs=1;tables29[i].id=++table_sequence29;return &tables29[i];
  }abort_trace("FD_TABLE_BOUND");return NULL;
}
static void install29(Table29 *b,int fd,uint64_t description,uint64_t parent,unsigned cloexec){
  require(fd>=0&&fd<FDS29,"FD_SLOT_BOUND");Slot29 *s=&b->fd[fd];
  *s=(Slot29){.generation=++fd_sequence29,.description=description,.parent=parent,.live=1,.cloexec=cloexec};
  emit("{\"event\":\"descriptor-generation\",\"table\":%llu,\"fd\":%d,\"generation\":%llu,\"description\":%llu,\"parentGeneration\":%llu,\"cloexec\":%s}\n",
    (unsigned long long)b->id,fd,(unsigned long long)s->generation,(unsigned long long)description,
    (unsigned long long)parent,cloexec?"true":"false");
}
static void split29(Task *t,const char *why){
  Table29 *old=table29(t->fdtable),*next=new_table29();next->uncertain=old->uncertain||old->busy>0;
  for(unsigned i=0;i<FDS29;i++)if(old->fd[i].live){
    Slot29 *s=&old->fd[i];install29(next,(int)i,s->description,s->generation,s->cloexec);
  }
  old->refs--;t->fdtable=next->id;
  emit("{\"event\":\"fd-table-split\",\"tid\":%ld,\"table\":%llu,\"parentTable\":%llu,\"reason\":\"%s\"}\n",
    (long)t->tid,(unsigned long long)next->id,(unsigned long long)old->id,why);
}
static void inherit29(Task *parent,Task *child,unsigned event){
  require(parent->fdtable!=0,"PARENT_DESCRIPTOR_TABLE_UNKNOWN");
  child->fdtable=parent->fdtable;Table29 *b=table29(parent->fdtable);b->refs++;
  if(!(parent->clone_flags&CLONE_FILES))split29(child,"kernel-fork-or-private-clone");
  emit("{\"event\":\"fd-table-lineage\",\"parent\":%ld,\"child\":%ld,\"table\":%llu,\"flags\":%llu,\"shared\":%s,\"flagsExact\":%s,\"kernelEvent\":%u}\n",
    (long)parent->tid,(long)child->tid,(unsigned long long)child->fdtable,
    (unsigned long long)parent->clone_flags,child->fdtable==parent->fdtable?"true":"false",parent->clone_exact?"true":"false",event);
  if(!parent->clone_exact)table29(child->fdtable)->uncertain=1;
}
static int mutator29(uint64_t n){
  return n==SYS_open||n==SYS_openat||n==SYS_openat2||n==SYS_close||n==SYS_close_range||
    n==SYS_dup||n==SYS_dup2||n==SYS_dup3||n==SYS_fcntl||n==SYS_recvmsg||n==SYS_recvmmsg||
    n==SYS_unshare||n==SYS_socket||n==SYS_socketpair||n==SYS_pipe||n==SYS_pipe2||
    n==SYS_accept||n==SYS_accept4||n==SYS_memfd_create||n==SYS_pidfd_open||n==SYS_pidfd_getfd||
    n==SYS_creat||n==SYS_eventfd||n==SYS_eventfd2||n==SYS_epoll_create||n==SYS_epoll_create1||
    n==SYS_inotify_init||n==SYS_inotify_init1||n==SYS_timerfd_create||n==SYS_signalfd||n==SYS_signalfd4;
}
static void fd_entry29(Task *t){
  if(mutator29(t->nr)){
    Table29 *b=table29(t->fdtable);if(b->busy)b->uncertain=1;b->busy++;t->fd_inflight=1;
  }
}
static void fd_exit29(Task *t,int64_t result){
  if(!t->fd_inflight)return;
  Table29 *b=table29(t->fdtable);require(b->busy>0,"FD_INFLIGHT_UNDERFLOW");b->busy--;t->fd_inflight=0;
  if(result<0){
    /* EINTR/EIO do not establish whether a close consumed the descriptor.
     * Retrying a numeric slot can close an unrelated new generation. */
    if(t->nr==SYS_close&&result!=-EBADF)b->uncertain=1;
    return;
  }
  uint64_t n=t->nr;int fd=(int)t->args[0];
  if(n==SYS_close){require(fd>=0&&fd<FDS29,"CLOSE_FD_BOUND");b->fd[fd].live=0;}
  else if(n==SYS_close_range){
    unsigned flags=(unsigned)t->args[2];
    if(flags&CLOSE_RANGE_UNSHARE){split29(t,"CLOSE_RANGE_UNSHARE");b=table29(t->fdtable);}
    for(unsigned i=0;i<FDS29;i++)if(i>=t->args[0]&&i<=t->args[1]){
      if(flags&CLOSE_RANGE_CLOEXEC)b->fd[i].cloexec=1;else b->fd[i].live=0;
    }
  }else if(n==SYS_unshare&&(t->args[0]&CLONE_FILES))split29(t,"unshare-CLONE_FILES");
  else if(n==SYS_dup||n==SYS_dup2||n==SYS_dup3||(n==SYS_fcntl&&(t->args[1]==F_DUPFD||t->args[1]==F_DUPFD_CLOEXEC))){
    require(fd>=0&&fd<FDS29,"DUP_SOURCE_BOUND");
    if(result==fd&&n==SYS_dup2)return;
    Slot29 *source=&b->fd[fd];if(!source->live){b->uncertain=1;return;}
    install29(b,(int)result,source->description,source->generation,
      (n==SYS_dup3&&(t->args[2]&O_CLOEXEC))||(n==SYS_fcntl&&t->args[1]==F_DUPFD_CLOEXEC));
  }else if(n==SYS_fcntl&&t->args[1]==F_SETFD){
    require(fd>=0&&fd<FDS29&&b->fd[fd].live,"SETFD_BOUND_OR_UNKNOWN");b->fd[fd].cloexec=(t->args[2]&FD_CLOEXEC)!=0;
  }else if(n==SYS_open||n==SYS_openat||n==SYS_openat2||n==SYS_socket||n==SYS_accept||n==SYS_accept4||
    n==SYS_memfd_create||n==SYS_pidfd_open||n==SYS_creat||
    n==SYS_eventfd||n==SYS_eventfd2||n==SYS_epoll_create||n==SYS_epoll_create1||
    n==SYS_inotify_init||n==SYS_inotify_init1||n==SYS_timerfd_create||
    n==SYS_signalfd||n==SYS_signalfd4){
    /* Updating an existing signalfd does not create a new open description. */
    if((n==SYS_signalfd||n==SYS_signalfd4)&&(int)t->args[0]>=0){
      require(fd<FDS29&&b->fd[fd].live&&result==fd,"SIGNALFD_REPLACEMENT_UNKNOWN");return;
    }
    uint64_t flags=n==SYS_open?t->args[1]:n==SYS_openat?t->args[2]:n==SYS_openat2?t->open_flags:
      n==SYS_socket?t->args[1]:n==SYS_accept4?t->args[3]:n==SYS_memfd_create?t->args[1]:
      n==SYS_eventfd2?t->args[1]:n==SYS_epoll_create1||n==SYS_inotify_init1?t->args[0]:
      n==SYS_timerfd_create?t->args[1]:n==SYS_signalfd4?t->args[3]:0;
    unsigned clo=(flags&O_CLOEXEC)!=0||(n==SYS_memfd_create&&(flags&MFD_CLOEXEC))||n==SYS_pidfd_open;
    install29(b,(int)result,++description_sequence29,0,clo);
  }else if(n==SYS_pipe||n==SYS_pipe2||n==SYS_socketpair){
    int pair[2];uint64_t address=n==SYS_socketpair?t->args[3]:t->args[0];
    require(remote_bytes(t,address,pair,sizeof(pair)),"EXACT_FD_ARRAY_OUTPUT");
    unsigned clo=(n==SYS_pipe2&&(t->args[1]&O_CLOEXEC))||(n==SYS_socketpair&&(t->args[1]&SOCK_CLOEXEC));
    for(unsigned i=0;i<2;i++)install29(b,pair[i],++description_sequence29,0,clo);
  }
}
static void exec29(Task *t){
  Table29 *b=table29(t->fdtable);if(b->refs>1){split29(t,"exec-private-files");b=table29(t->fdtable);}
  for(unsigned i=0;i<FDS29;i++)if(b->fd[i].cloexec&&b->fd[i].live){
    emit("{\"event\":\"exec-cloexec-close\",\"tid\":%ld,\"table\":%llu,\"fd\":%u,\"generation\":%llu}\n",
      (long)t->tid,(unsigned long long)b->id,i,(unsigned long long)b->fd[i].generation);
    b->fd[i].live=0;
  }
}
static void mapping_lineage29(Task *t,int fd,uint64_t event){
  Table29 *b=table29(t->fdtable);require(fd>=0&&fd<FDS29,"MAPPING_FD_BOUND");
  /* Exact pin is still taken by A28. Unresolved history is never labelled
   * complete even if a fresh pin can identify the current descriptor. */
  require(b->fd[fd].live,"MAPPING_DESCRIPTOR_ORIGIN_UNOBSERVED");
  emit("{\"event\":\"mapping-descriptor-lineage\",\"id\":%llu,\"tid\":%ld,\"table\":%llu,\"generation\":%llu,\"description\":%llu,\"lineageComplete\":%s}\n",
    (unsigned long long)event,(long)t->tid,(unsigned long long)b->id,(unsigned long long)b->fd[fd].generation,
    (unsigned long long)b->fd[fd].description,b->uncertain?"false":"true");
}
#endif
