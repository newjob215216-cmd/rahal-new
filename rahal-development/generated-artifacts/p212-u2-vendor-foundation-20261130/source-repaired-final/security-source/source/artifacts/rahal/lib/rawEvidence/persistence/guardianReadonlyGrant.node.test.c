/* Pure policy regression: no SQLite engine linkage, opens or native actors. */
#include <stdint.h>
#include <stdio.h>
#include "guardianGrantPolicyA417.node.h"
static unsigned selected,passed;
static int check(int actual,int expected,const char *name){
 selected++;
 if(actual!=expected){
  fprintf(stderr,"FAIL %s: actual=%d expected=%d\n",name,actual,expected);return 0;
 }
 passed++;return 1;
}
int main(void){
 R415Frame q={0};int ok=1;
 q.object=R405_VFS_HINT;q.length=4096;
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READONLY,4,0,&q),
  SQLITE_READONLY,"original MAIN cannot mint size-hint growth ticket");
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READWRITE,4,0,&q),
  SQLITE_OK,"authorized Scratch keeps optional size hint");
 q.flags=1;
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READWRITE,4,0,&q),
  SQLITE_AUTH,"unknown hint flags");
 q.flags=0;q.length=-1;
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READWRITE,4,0,&q),
  SQLITE_AUTH,"negative extent");
 q.length=4096;q.offset=1;
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READWRITE,4,0,&q),
  SQLITE_AUTH,"size hint must start at zero");
 q.offset=0;q.object=R405_VFS_WRITE;
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READONLY,4,0,&q),
  SQLITE_READONLY,"original MAIN write denied");
 q.object=R405_VFS_TRUNCATE;
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READONLY,4,0,&q),
  SQLITE_READONLY,"original MAIN truncate denied");
 q.object=R409_VFS_READ;
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READONLY,4,0,&q),
  SQLITE_OK,"read-only source still useful for Backup reads");
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READWRITE,4,0,&q),
  SQLITE_OK,"Scratch still supports read");
 q.object=R405_VFS_HINT;
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READWRITE,-1,0,&q),
  SQLITE_AUTH,"no extent ticket before physical open");
 ok&=check(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READWRITE,4,1,&q),
  SQLITE_AUTH,"no extent ticket after close");
 printf("selected=%u passed=%u failed=%u skipped=0 cancelled=0\n",selected,passed,selected-passed);
 return !ok;
}
