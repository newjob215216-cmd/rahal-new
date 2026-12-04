/* Native-only, same-host ABI v4. Bounded SOCK_SEQPACKET transport shared by
 * the actual Guardian dispatcher and the extension. Framing is NOT authority.
 * All integers are native-endian: no network or cross-architecture use.
 * No packet, environment value or descriptor number can mint a reservation. */
#ifndef RAHAL_GUARDIAN_WIRE415
#define RAHAL_GUARDIAN_WIRE415
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/types.h>
#include <unistd.h>
#include <fcntl.h>
#include <poll.h>
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <stdio.h>
#include <stdlib.h>
#include <errno.h>
#include <time.h>
#include "sharedMemoryA420.node.h"
#define R415_MAGIC UINT32_C(0x41343135)
#define R415_VERSION 4
#define R415_DATA 8192
#define R415_DEADLINE_MS 5000
enum {R415_BIND=1,R415_ACQUIRE,R415_BEFORE,R415_IO,R415_AFTER,
 R415_OBJECT_SETTLE,R415_TICKET_SETTLE,R415_SHM_SETTLE,
 R418_NAMESPACE_OBSERVE,R420_TEMP_ACQUIRE,R420_SHARED};
enum {R415_NO_FD=0,R415_NAMESPACE_FD=1,R420_SHARED_OBJECT_FD=2};
enum {R415_REQUEST=0,R415_REPLY=1};
typedef struct {
 uint32_t magic,version,headerBytes,bytes,kind,op,result,systemError;
 uint32_t owner,guardian,category,action,flags,fdCount,fdPurpose,dataBytes;
 uint64_t sequence,ownerStart,guardianStart,namespaceId,namespaceGeneration;
 uint64_t connection,object,generation,sourceToken,reservation,ticket,cleanup;
 int64_t offset,length,observed;
 uint64_t maximum,rootDev,rootIno,rootMount,capabilities,reserved[4];
 unsigned char data[R415_DATA];
} R415Frame;
#define R415_HEADER offsetof(R415Frame,data)
_Static_assert(R415_HEADER%8==0,"A415_NATIVE_FRAME_LAYOUT");
typedef struct {
 /* Also fits exact-size legacy A27 packets (currently 8344 bytes). */
 unsigned char bytes[16384];
 size_t count;int fds[4];unsigned fdCount;
 struct ucred credentials;unsigned hasCredentials;
} R415Packet;
static inline int64_t r415_now(void){
 struct timespec t;
 if(clock_gettime(CLOCK_MONOTONIC,&t))return -1;
 return (int64_t)t.tv_sec*1000+t.tv_nsec/1000000;
}
static inline uint64_t r415_start(pid_t pid){
 char name[64],bytes[4096],extra;
 int n=snprintf(name,sizeof(name),"/proc/%ld/stat",(long)pid);
 if(n<=0||n>=(int)sizeof(name))return 0;
 int fd=open(name,O_RDONLY|O_CLOEXEC|O_NOFOLLOW);if(fd<0)return 0;
 ssize_t got=read(fd,bytes,sizeof(bytes)-1),tail=got>0?read(fd,&extra,1):-1;
 int closed=close(fd)==0;
 if(got<=0||tail||!closed)return 0;
 bytes[got]=0;char *p=strrchr(bytes,')');
 if(!p||p[1]!=' ')return 0;
 p+=2;
 for(unsigned field=3;field<22;field++){p=strchr(p,' ');if(!p)return 0;p++;}
 errno=0;char *end;unsigned long long value=strtoull(p,&end,10);
 return errno||end==p||*end!=' '||!value?0:(uint64_t)value;
}
static inline int r415_wait(int fd,short events,int64_t until){
 unsigned interrupts=0;
 for(;;){
  int64_t now=r415_now();
  if(now<0||now>=until){errno=ETIMEDOUT;return -1;}
  struct pollfd p={fd,events,0};int rc=poll(&p,1,(int)(until-now));
  if(rc<0&&errno==EINTR&&++interrupts<=64)continue;
  if(rc>0&&(p.revents&events))return 0;
  if(rc==0)errno=ETIMEDOUT;
  return -1;
 }
}
static inline int r415_dispose(R415Packet *p){
 int ok=1;
 for(unsigned i=0;i<p->fdCount;i++){
  int fd=p->fds[i];p->fds[i]=-1;
  if(fd>=0&&close(fd))ok=0; /* uncertain close is never retried */
 }
 p->fdCount=0;return ok;
}
static inline int r415_receive(int fd,R415Packet *p,int64_t until){
 memset(p,0,sizeof(*p));for(unsigned i=0;i<4;i++)p->fds[i]=-1;
 if(r415_wait(fd,POLLIN,until))return -1;
 union {struct cmsghdr alignment;unsigned char bytes[
  CMSG_SPACE(4*sizeof(int))+CMSG_SPACE(sizeof(struct ucred))];} control={0};
 struct iovec io={p->bytes,sizeof(p->bytes)};
 struct msghdr m={.msg_iov=&io,.msg_iovlen=1,.msg_control=control.bytes,
  .msg_controllen=sizeof(control.bytes)};
 ssize_t got=recvmsg(fd,&m,MSG_CMSG_CLOEXEC|MSG_DONTWAIT);
 if(got<0)return -1;
 int bad=(m.msg_flags&(MSG_TRUNC|MSG_CTRUNC))!=0,closeUncertain=0;
 for(struct cmsghdr *c=CMSG_FIRSTHDR(&m);c;c=CMSG_NXTHDR(&m,c)){
  size_t at=(size_t)((unsigned char *)c-control.bytes);
  if(at>m.msg_controllen||m.msg_controllen-at<sizeof(*c)||
    c->cmsg_len<CMSG_LEN(0)||c->cmsg_len>m.msg_controllen-at){bad=1;break;}
  size_t n=c->cmsg_len-CMSG_LEN(0);
  if(c->cmsg_level==SOL_SOCKET&&c->cmsg_type==SCM_RIGHTS){
   unsigned count=(unsigned)(n/sizeof(int));
   if(n%sizeof(int))bad=1;
   /* Control padding or omitted credentials can fit more than four FDs.
    * Own and close EVERY visible installed right before returning failure. */
   for(unsigned i=0;i<count;i++){
    int right;memcpy(&right,(unsigned char *)CMSG_DATA(c)+i*sizeof(int),sizeof(right));
    if(p->fdCount<4)p->fds[p->fdCount++]=right;
    else {bad=1;if(close(right))closeUncertain=1;}
   }
  }else if(c->cmsg_level==SOL_SOCKET&&c->cmsg_type==SCM_CREDENTIALS&&
    n==sizeof(struct ucred)&&!p->hasCredentials){
   memcpy(&p->credentials,CMSG_DATA(c),sizeof(struct ucred));p->hasCredentials=1;
  }else bad=1;
 }
 p->count=got>0?(size_t)got:0;
 if(got<=0||bad){
  int closed=r415_dispose(p);
  errno=closed&&!closeUncertain?(got==0?EPIPE:EBADMSG):EIO;return -1;
 }
 return 0;
}
static inline int r415_decode(const R415Packet *p,R415Frame *f){
 if(p->count<R415_HEADER||p->count>sizeof(*f))return 0;
 memset(f,0,sizeof(*f));memcpy(f,p->bytes,p->count);
 if(f->magic!=R415_MAGIC||f->version!=R415_VERSION||f->headerBytes!=R415_HEADER||
   f->bytes!=p->count||f->dataBytes>R415_DATA||f->bytes!=R415_HEADER+f->dataBytes||
   f->kind>R415_REPLY||f->op<R415_BIND||f->op>R420_SHARED||
   f->fdCount!=p->fdCount||f->fdCount>1||
   (f->fdCount?
    !((f->fdPurpose==R415_NAMESPACE_FD&&f->op==R415_BIND)||
      (f->fdPurpose==R420_SHARED_OBJECT_FD&&f->op==R420_SHARED&&
       f->kind==R415_REPLY&&f->action==R420_SHARED_MAP&&
       f->result==0&&f->observed==1)):
    (f->fdPurpose!=R415_NO_FD))||
   !f->sequence||!f->owner||!f->guardian||!f->ownerStart||!f->guardianStart)return 0;
 for(unsigned i=0;i<4;i++)if(f->reserved[i])return 0;
 return 1;
}
static inline int r415_send(int fd,const R415Frame *f,int right,int64_t until){
 if(f->headerBytes!=R415_HEADER||f->dataBytes>R415_DATA||
   f->bytes!=R415_HEADER+f->dataBytes||f->fdCount!=(unsigned)(right>=0)||
   r415_wait(fd,POLLOUT,until))return -1;
 union {struct cmsghdr align;unsigned char bytes[CMSG_SPACE(sizeof(int))];} control={0};
 struct iovec io={(void *)f,f->bytes};struct msghdr m={.msg_iov=&io,.msg_iovlen=1};
 if(right>=0){
  m.msg_control=control.bytes;m.msg_controllen=sizeof(control.bytes);
  struct cmsghdr *c=CMSG_FIRSTHDR(&m);c->cmsg_level=SOL_SOCKET;
  c->cmsg_type=SCM_RIGHTS;c->cmsg_len=CMSG_LEN(sizeof(int));
  memcpy(CMSG_DATA(c),&right,sizeof(right));
 }
 return sendmsg(fd,&m,MSG_NOSIGNAL|MSG_DONTWAIT)==(ssize_t)f->bytes?0:-1;
}
static inline void r415_frame(R415Frame *f,unsigned op,uint64_t seq){
 memset(f,0,sizeof(*f));f->magic=R415_MAGIC;f->version=R415_VERSION;
 f->headerBytes=R415_HEADER;f->bytes=R415_HEADER;f->op=op;f->sequence=seq;
}
#endif
