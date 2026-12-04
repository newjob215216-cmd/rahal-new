/* Exact-fd fixture, deliberately not a runtime-closure certificate. */
#define _GNU_SOURCE
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/sysmacros.h>
#include <fcntl.h>
#include <unistd.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include "inspectionSha256A24.node.h"
static void need(int ok,const char *s){if(!ok){perror(s);exit(91);}}
static void identity(int fd,void *view,const char *phase){
  struct stat s;need(!fstat(fd,&s),"fstat actual descriptor");
  char path[128],info[2048]={0};snprintf(path,sizeof(path),"/proc/self/fdinfo/%d",fd);
  FILE *f=fopen(path,"r");need(f!=NULL,"fdinfo");size_t n=fread(info,1,sizeof(info)-1,f);need(!ferror(f)&&n<sizeof(info)-1,"fdinfo bound");fclose(f);
  char *mount=strstr(info,"mnt_id:");unsigned long mid=mount?strtoul(mount+7,NULL,10):0;
  f=fopen("/proc/self/maps","r");need(f!=NULL,"maps");char line[4096],perm[8];
  unsigned long lo=0,hi=0,offset=0,inode=0;unsigned major_v=0,minor_v=0;int found=0;
  while(fgets(line,sizeof(line),f))if(sscanf(line,"%lx-%lx %7s %lx %x:%x %lu",&lo,&hi,perm,&offset,&major_v,&minor_v,&inode)==7&&lo==(unsigned long)view){found=1;break;}
  fclose(f);need(found,"mapped VMA");unsigned char bytes[4096];need(pread(fd,bytes,sizeof(bytes),0)==sizeof(bytes),"hash read");
  A24Sha hash;char hex[65];a24sha_init(&hash);a24sha_update(&hash,bytes,sizeof(bytes));a24sha_final(&hash,hex);
  int exact=major(s.st_dev)==major_v&&minor(s.st_dev)==minor_v&&s.st_ino==inode&&offset==0&&hi-lo==4096;
  printf("{\"phase\":\"%s\",\"pid\":%ld,\"fd\":%d,\"fdDevice\":\"%x:%x\",\"fdInode\":%lu,\"size\":%ld,\"mountId\":%lu,\"sha256\":\"%s\",\"start\":\"%lx\",\"end\":\"%lx\",\"permissions\":\"%s\",\"offset\":%lu,\"vmaDevice\":\"%x:%x\",\"vmaInode\":%lu,\"exact\":%s}\n",
    phase,(long)getpid(),fd,major(s.st_dev),minor(s.st_dev),(unsigned long)s.st_ino,(long)s.st_size,mid,hex,lo,hi,perm,offset,major_v,minor_v,inode,exact?"true":"false");
}
int main(void){
  char dir[]="/tmp/rahal-a26-identity-XXXXXX";need(mkdtemp(dir)!=NULL,"fixture");char path[256],old[256];
  snprintf(path,sizeof(path),"%s/image",dir);snprintf(old,sizeof(old),"%s/original",dir);
  int fd=open(path,O_RDWR|O_CREAT|O_EXCL|O_CLOEXEC,0600);need(fd>=0,"open");unsigned char b[4096];memset(b,0x62,sizeof(b));need(write(fd,b,sizeof(b))==sizeof(b),"write");
  void *view=mmap(NULL,sizeof(b),PROT_READ,MAP_PRIVATE,fd,0);need(view!=MAP_FAILED,"mmap");
  identity(fd,view,"original");need(!rename(path,old),"rename");
  int replacement=open(path,O_RDWR|O_CREAT|O_EXCL|O_CLOEXEC,0600);need(replacement>=0&&write(replacement,b,sizeof(b))==sizeof(b),"replacement");
  identity(fd,view,"after-path-replacement");struct stat a,c;need(!fstat(fd,&a)&&!fstat(replacement,&c),"replacement stats");
  need(a.st_dev!=c.st_dev||a.st_ino!=c.st_ino,"replacement must differ");
  printf("{\"replacementDifferentIdentity\":true,\"sameBytes\":true,\"pinnedOriginalStillReadable\":%s,\"descriptorLifetime\":\"open before mmap; retained through replacement; closed after munmap\"}\n",memcmp(view,b,sizeof(b))?"false":"true");
  need(!munmap(view,sizeof(b))&&!close(replacement)&&!close(fd)&&!unlink(path)&&!unlink(old)&&!rmdir(dir),"cleanup");
  return 0;
}
