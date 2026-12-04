#include <stdio.h>
static unsigned attempts;
static int inert_close(int fd){(void)fd;attempts++;return -1;}
#define close inert_close
int main(void){
 int source[]={17},fds[]={18};struct {unsigned index;}m={0};
 unsigned source_count=0,source_mask=0;
close(source[m.index]);source[m.index]=fds[0];source_count++;source_mask|=1U<<m.index;
 printf("{\"scope\":\"ACTUAL_BEFORE_STATEMENT_INERT_CLOSE\","
 "\"closeReturn\":-1,\"attempts\":%u,\"publishedDescriptor\":%d,"
 "\"sourceCount\":%u,\"sourceMask\":%u,\"actorOrSQLiteExecution\":false}\n",
 attempts,source[0],source_count,source_mask);
 return !(attempts==1&&source[0]==18&&source_count==1&&source_mask==1);
}
