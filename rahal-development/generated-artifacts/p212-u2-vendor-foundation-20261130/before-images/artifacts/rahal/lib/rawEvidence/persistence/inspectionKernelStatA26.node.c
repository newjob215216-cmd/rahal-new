/* Distinguish libc-visible metadata from the actual x86-64 kernel fstat.
 * No interpretation of equal hashes/inodes repairs a device mismatch. */
#define _GNU_SOURCE
#include <sys/stat.h>
#include <sys/sysmacros.h>
#include <sys/syscall.h>
#include <sys/mman.h>
#include <fcntl.h>
#include <unistd.h>
#include <stdio.h>
#include <stdlib.h>
static long kernel_stat(int fd,struct stat *s){
  long result;
  __asm__ volatile("syscall":"=a"(result):"a"((long)SYS_fstat),"D"((long)fd),"S"(s):"rcx","r11","memory");
  return result;
}
int main(int argc,char **argv){
  if(argc!=2)return 81;
  int fd=open(argv[1],O_RDONLY|O_CLOEXEC);if(fd<0)return 82;
  struct stat libc,kernel;
  if(fstat(fd,&libc)||kernel_stat(fd,&kernel))return 83;
  void *view=mmap(NULL,4096,PROT_READ,MAP_PRIVATE,fd,0);if(view==MAP_FAILED)return 84;
  FILE *f=fopen("/proc/self/maps","r");if(!f)return 85;
  char b[4096],perm[8];unsigned long lo,hi,offset,inode;unsigned a,c;int found=0,exact=0;
  while(fgets(b,sizeof(b),f))if(sscanf(b,"%lx-%lx %7s %lx %x:%x %lu",&lo,&hi,perm,&offset,&a,&c,&inode)==7&&lo==(unsigned long)view){
    found=1;exact=major(kernel.st_dev)==a&&minor(kernel.st_dev)==c&&kernel.st_ino==inode;
    printf("{\"pid\":%ld,\"fd\":%d,\"libcDevice\":\"%x:%x\",\"libcInode\":%lu,\"rawKernelDevice\":\"%x:%x\",\"rawKernelInode\":%lu,\"vmaDevice\":\"%x:%x\",\"vmaInode\":%lu,\"rawKernelExact\":%s}\n",
      (long)getpid(),fd,major(libc.st_dev),minor(libc.st_dev),(unsigned long)libc.st_ino,
      major(kernel.st_dev),minor(kernel.st_dev),(unsigned long)kernel.st_ino,a,c,inode,exact?"true":"false");break;
  }
  fclose(f);munmap(view,4096);close(fd);return found&&exact?0:86;
}
