/* Focused emitter regression ONLY. Does not invoke ptrace or prove causality. */
#define main retained_tracer_main36
#include "../../artifacts/rahal/lib/rawEvidence/persistence/runtimeTraceA28.node.c"
#undef main
#include <assert.h>
int main(void){
  char *bytes=NULL;size_t size=0;logfile=open_memstream(&bytes,&size);assert(logfile);
  Task t={.tid=1,.tgid=1,.epoch=3,.operation35=7,.fdtable=5,.mmspace=6,.nr=SYS_mmap};
  syscall_exit36(&t,0);assert(sequence==0); /* no synthetic child return */
  syscall_entry36(&t);assert(t.syscall_logged36&&t.first_logged&&sequence==1);
  syscall_exit36(&t,-ENOMEM);assert(!t.syscall_logged36&&sequence==2);
  syscall_exit36(&t,0);assert(sequence==2); /* never duplicate a consumed EXIT */
  t.nr=SYS_pipe2;t.operation35++;
  syscall_entry36(&t);syscall_exit36(&t,0);
  t.nr=SYS_clone;t.operation35++;
  syscall_entry36(&t);syscall_exit36(&t,-EPERM);
  t.nr=SYS_execve;t.operation35++;
  syscall_entry36(&t);t.nr=SYS_execveat;syscall_exit36(&t,-ENOENT);
  assert(sequence==8&&!t.syscall_logged36);assert(!fclose(logfile));
  assert(strstr(bytes,"\"operation35\":7")&&strstr(bytes,"\"result\":-12")&&
    strstr(bytes,"\"operation35\":9")&&strstr(bytes,"\"result\":-1"));
  assert(strstr(bytes,"\"nr\":59,\"kernelNr\":322,\"result\":-2"));
  free(bytes);
  puts("{\"focusedCases\":4,\"scope\":\"emitter-only\",\"actualPtraceQualification\":false}");
  return 0;
}
