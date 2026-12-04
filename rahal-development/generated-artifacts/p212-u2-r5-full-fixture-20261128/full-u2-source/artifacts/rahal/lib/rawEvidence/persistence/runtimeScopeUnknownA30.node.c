/* Unknown sharing must refuse even with a real ptrace-stopped live actor. */
#define main trace_entry30
#include "runtimeTraceA28.node.c"
#undef main
int main(int argc,char **argv){
  require(argc==2,"UNKNOWN_FIXTURE_ARGS");
  logfile=fopen(argv[1],"wx");require(logfile!=NULL,"UNKNOWN_FIXTURE_LOG");deadline=a27_now_ms()+3000;
  sigemptyset(&child_events30);sigaddset(&child_events30,SIGCHLD);sigprocmask(SIG_BLOCK,&child_events30,NULL);
  pid_t child=fork();require(child>=0,"UNKNOWN_FIXTURE_FORK");if(!child){for(;;)pause();}
  printf("{\"fixtureTarget\":%ld}\n",(long)child);fflush(stdout);
  require(!ptrace(PTRACE_SEIZE,child,0,(void*)PTRACE_O_EXITKILL),"UNKNOWN_FIXTURE_SEIZE");
  require(!ptrace(PTRACE_INTERRUPT,child,0,0),"UNKNOWN_FIXTURE_STOP");
  Task *t=task(child);wait_event(0);
  t->fdtable=new_table29()->id;t->mmspace=++mm_sequence30;t->lineage_known=0;
  freeze(t);require(0,"UNKNOWN_SHARING_WAS_ACCEPTED");return 99;
}
