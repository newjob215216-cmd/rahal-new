#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianWireA415.node.h"
#include <dirent.h>
#include <assert.h>
static unsigned descriptors(void){
 DIR *d=opendir("/proc/self/fd");assert(d);unsigned n=0;
 while(readdir(d))n++;
 assert(!closedir(d));return n;
}
int main(void){
 unsigned cases=0;int pair[2];assert(!socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,pair));
 R415Frame f,decoded;R415Packet p;
 r415_frame(&f,R415_BIND,1);f.owner=getpid();f.guardian=getppid();
 f.ownerStart=r415_start(getpid());f.guardianStart=r415_start(getppid());
 assert(!r415_send(pair[0],&f,-1,r415_now()+1000));
 assert(!r415_receive(pair[1],&p,r415_now()+1000)&&r415_decode(&p,&decoded));
 assert(!p.hasCredentials&&!p.fdCount);cases++;
 int enabled=1;assert(!setsockopt(pair[1],SOL_SOCKET,SO_PASSCRED,&enabled,sizeof(enabled)));
 assert(!r415_send(pair[0],&f,-1,r415_now()+1000));
 assert(!r415_receive(pair[1],&p,r415_now()+1000)&&r415_decode(&p,&decoded));
 assert(p.hasCredentials&&p.credentials.pid==getpid()&&p.credentials.uid==geteuid());cases++;
 for(unsigned mutation=0;mutation<12;mutation++){
  R415Frame bad=f;
  switch(mutation){
   case 0:bad.magic=0;break;case 1:bad.version++;break;
   case 2:bad.headerBytes--;break;case 3:bad.bytes++;break;
   case 4:bad.dataBytes++;break;case 5:bad.kind=2;break;
   case 6:bad.op=0;break;case 7:bad.sequence=0;break;
   case 8:bad.ownerStart=0;break;case 9:bad.reserved[3]=1;break;
   case 10:bad.fdCount=1;break;case 11:bad.fdPurpose=R415_NAMESPACE_FD;break;
  }
  memset(&p,0,sizeof(p));p.count=R415_HEADER;memcpy(p.bytes,&bad,R415_HEADER);
  assert(!r415_decode(&p,&decoded));cases++;
 }
 /* Ancillary overflow: kernel installs rights BEFORE protocol validation.
  * Disable credentials to make all eight fit the receiver's control buffer. */
 enabled=0;assert(!setsockopt(pair[1],SOL_SOCKET,SO_PASSCRED,&enabled,sizeof(enabled)));
 unsigned before=descriptors();
 for(unsigned rights=1;rights<=8;rights++){
  int fds[8];for(unsigned i=0;i<rights;i++){fds[i]=dup(pair[0]);assert(fds[i]>=0);}
  union {struct cmsghdr align;unsigned char bytes[CMSG_SPACE(8*sizeof(int))];} c={0};
  struct iovec io={&f,R415_HEADER};
  struct msghdr m={.msg_iov=&io,.msg_iovlen=1,.msg_control=c.bytes,
   .msg_controllen=CMSG_SPACE(rights*sizeof(int))};
  struct cmsghdr *h=CMSG_FIRSTHDR(&m);h->cmsg_level=SOL_SOCKET;h->cmsg_type=SCM_RIGHTS;
  h->cmsg_len=CMSG_LEN(rights*sizeof(int));memcpy(CMSG_DATA(h),fds,rights*sizeof(int));
  assert(sendmsg(pair[0],&m,MSG_NOSIGNAL)==R415_HEADER);
  int received=r415_receive(pair[1],&p,r415_now()+1000);
  if(received==0){assert(!r415_decode(&p,&decoded));assert(r415_dispose(&p));}
  for(unsigned i=0;i<rights;i++)assert(!close(fds[i]));
  assert(before==descriptors());cases++;
 }
 assert(!close(pair[0])&&!close(pair[1]));
 printf("{\"cases\":%u,\"scope\":\"REAL_WIRE_FRAMING_AND_FD_DISPOSAL_ONLY\",\"authorityIssued\":false}\n",cases);
 return 0;
}
