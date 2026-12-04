/* Test image only: no libc/loader/SQLite/application. Verify the five-slot
 * descriptor result AFTER exec, including executable FD3's close-on-exec. */
#include <stdint.h>
static long call3(long n,long a,long b,long c){
  long r;__asm__ volatile("syscall":"=a"(r):"a"(n),"D"(a),"S"(b),"d"(c):"rcx","r11","memory");return r;
}
__attribute__((noreturn)) void _start(void){
  int bad=0;
  for(long fd=0;fd<=5;fd++){
    long got=call3(72,fd,1,0); /* fcntl(F_GETFD) */
    if((fd==3||fd==5)?got!=-9:got<0)bad=1;
  }
  static const char ok[]="A402_AFTER_EXEC_FIVE_SLOT\n";
  if(!bad)(void)call3(1,1,(long)(uintptr_t)ok,sizeof(ok)-1);
  (void)call3(60,bad,0,0);__builtin_unreachable();
}
