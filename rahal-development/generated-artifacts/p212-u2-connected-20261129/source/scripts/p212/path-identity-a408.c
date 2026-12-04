#define _GNU_SOURCE
#include <sys/stat.h>
#include <stdio.h>
#include <assert.h>
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionPathA408.node.h"
#ifndef RAHAL_A408_TEST_ROOT
#error Isolated compiler-pinned fixture root required
#endif
int main(void){
  int root=open(RAHAL_A408_TEST_ROOT,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  assert(root>=0);struct stat s;assert(!fstat(root,&s)&&(s.st_mode&0777)==0700);
  int create=openat(root,"catalog.sqlite",O_WRONLY|O_CREAT|O_EXCL|O_CLOEXEC,0600);
  assert(create>=0&&write(create,"disposable",10)==10&&!close(create));
  int fd=r408_open_source_at(root,"catalog.sqlite");assert(fd>=0);
  R408PathIdentity first,again;
  assert(!r408_source_at(fd,root,"catalog.sqlite",&first)&&first.mount&&first.inode);
  assert(r408_open_source_at(root,"../catalog.sqlite")<0&&errno==EINVAL);
  assert(!symlinkat("catalog.sqlite",root,"alias"));
  assert(r408_open_source_at(root,"alias")<0&&errno==ELOOP);
  assert(!renameat(root,"catalog.sqlite",root,"original"));
  create=openat(root,"catalog.sqlite",O_WRONLY|O_CREAT|O_EXCL|O_CLOEXEC,0600);
  assert(create>=0&&!close(create));
  assert(r408_source_at(fd,root,"catalog.sqlite",&again)<0);
  assert(!r408_source_at(fd,root,"original",&again)&&r408_same_object(&first,&again));
  assert(!fchmod(root,0701));
  assert(r408_source_at(fd,root,"original",&again)<0);
  assert(!fchmod(root,0700));
  assert(!r408_source_at(fd,root,"original",&again));
  assert(!close(fd));assert(r408_fd_identity(fd,&again)<0);
  assert(!close(root));
  printf("{\"event\":\"a408-pinned-source\",\"cases\":7,\"mount\":%llu,\"device\":\"%u:%u\","
    "\"symlinkRefused\":true,\"replacementDetected\":true,\"vmaIdentity\":\"UNKNOWN\","
    "\"providerAuthority\":\"UNKNOWN\"}\n",(unsigned long long)first.mount,first.major,first.minor);
}
