/* Focused real-kernel exit tests, not runtime closure or SQLite qualification. */
#define main trace_program_main
#include "runtimeTraceA28.node.c"
#undef main
#include <pthread.h>
static int thread_ready30;
static void *exit_thread30(void *unused){
  (void)unused;pid_t tid=(pid_t)syscall(SYS_gettid);
  if(write(thread_ready30,&tid,sizeof(tid))!=sizeof(tid))_exit(82);
  for(;;)syscall(SYS_getpid);
  return NULL;
}
int main(int argc,char **argv){
  if(argc!=3)return 80;
  const char *mode=argv[1];
  require(!strcmp(mode,"exit-info")||!strcmp(mode,"exit-resume")||
    !strcmp(mode,"exit-none")||!strcmp(mode,"live-detached")||!strcmp(mode,"thread-group-exit"),"FIXED_TEST_MODE");
  struct rlimit as={536870912,536870912},fds={96,96},stack={8388608,8388608};
  require(!setrlimit(RLIMIT_AS,&as)&&!setrlimit(RLIMIT_NOFILE,&fds)&&!setrlimit(RLIMIT_STACK,&stack),"FIXTURE_LIMITS");
  logfile=fopen(argv[2],"wx");require(logfile!=NULL,"FRESH_FIXTURE_LOG");
  deadline=a27_now_ms()+5000;
  sigemptyset(&child_events30);sigaddset(&child_events30,SIGCHLD);
  require(!sigprocmask(SIG_BLOCK,&child_events30,NULL),"FIXTURE_SIGNAL_MASK");
  int ready[2];require(!pipe2(ready,O_CLOEXEC),"FIXTURE_READY_PIPE");
  rootpid=fork();require(rootpid>=0,"FIXTURE_FORK");
  if(!rootpid){
    close(ready[0]);
    if(!strcmp(mode,"thread-group-exit")){
      pthread_t thread;thread_ready30=ready[1];
      if(pthread_create(&thread,NULL,exit_thread30,NULL))_exit(83);
    }
    for(;;)syscall(SYS_getpid);
  }
  close(ready[1]);
  if(!strcmp(mode,"thread-group-exit")){
    pid_t tid=0;require(read(ready[0],&tid,sizeof(tid))==sizeof(tid)&&tid!=rootpid&&tid>0,"FIXTURE_THREAD_READY");
    require(!ptrace(PTRACE_SEIZE,tid,0,(void*)(PTRACE_O_TRACESYSGOOD|PTRACE_O_TRACEEXIT)),"FIXTURE_THREAD_SEIZE");
    require(!ptrace(PTRACE_INTERRUPT,tid,0,0),"FIXTURE_THREAD_INTERRUPT");
    task(tid);require(wait_event(0)==tid,"FIXTURE_THREAD_STOP");
  }
  close(ready[0]);
  printf("{\"fixtureTarget\":%ld,\"mode\":\"%s\"}\n",(long)rootpid,mode);fflush(stdout);
  require(!ptrace(PTRACE_SEIZE,rootpid,0,(void*)(PTRACE_O_TRACESYSGOOD|PTRACE_O_TRACEEXIT)),"FIXTURE_SEIZE");
  require(!ptrace(PTRACE_INTERRUPT,rootpid,0,0),"FIXTURE_INTERRUPT");
  Task *t=task(rootpid);require(wait_event(0)==rootpid,"FIXTURE_INITIAL_STOP");
  resume(t,0);require(wait_event(0)==rootpid&&WSTOPSIG(t->status)==(SIGTRAP|0x80),"FIXTURE_SYSCALL_STOP");
  if(strcmp(mode,"exit-none")&&strcmp(mode,"thread-group-exit")){
    /* Deliberately lose tracing to force ESRCH, while retaining the actual
     * child-parent wait obligation. A lost attachment is never death proof. */
    require(!ptrace(PTRACE_DETACH,rootpid,0,0),"FIXTURE_DETACH");
  }
  if(!strcmp(mode,"live-detached")){
    deadline=a27_now_ms()+200;
    (void)info(t); /* must refuse at the unchanged absolute deadline */
    require(0,"LIVE_ESRCH_WAS_NOT_REFUSED");
  }
  require(!kill(rootpid,SIGKILL),"FIXTURE_KILL");
  for(;;){
    int ready=0;
    if(!strcmp(mode,"exit-none")||!strcmp(mode,"thread-group-exit")){
      unsigned long message=0;
      ready=!ptrace(PTRACE_GETEVENTMSG,rootpid,0,&message)&&message==9;
    }else{
      char path[96],status[4096];snprintf(path,sizeof(path),"/proc/%ld/stat",(long)rootpid);
      if(!a27_text(path,status,sizeof(status))){char *end=strrchr(status,')');ready=end&&end[2]=='Z';}
    }
    if(ready)break;
    require(a27_now_ms()<deadline,"FIXTURE_EXIT_DEADLINE");
    struct timespec delay={0,1000000};nanosleep(&delay,NULL);
  }
  if(!strcmp(mode,"exit-resume"))resume(t,0);else (void)info(t);
  require(!t->live&&t->status==9,"ACTUAL_KERNEL_DEATH_REQUIRED");
  while(live){
    for(unsigned n=0;n<TASKS;n++)if(tasks[n].live&&tasks[n].stopped&&tasks[n].pending){
      require(((unsigned)tasks[n].status>>16)==PTRACE_EVENT_EXIT,"FIXTURE_ONLY_EXITING_SIBLINGS");
      resume(&tasks[n],0);
    }
    if(live)wait_event(0);
  }
  emit("{\"event\":\"fixture-passed\",\"mode\":\"%s\",\"runtimeClosureComplete\":false}\n",mode);
  require(!fclose(logfile),"FIXTURE_LOG_CLOSE");
  return 0;
}
