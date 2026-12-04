#ifndef RAHAL_BROKER_A27
#define RAHAL_BROKER_A27
#define _GNU_SOURCE
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/statfs.h>
#include <sys/syscall.h>
#include <sys/file.h>
#include <sys/resource.h>
#include <sys/prctl.h>
#include <sys/wait.h>
#include <sys/mman.h>
#include <sys/sysmacros.h>
#include <linux/stat.h>
#include "inspectionPathA408.node.h"
#include <fcntl.h>
#include <unistd.h>
#include <poll.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include <dirent.h>
#include <signal.h>
#include <time.h>
#include "inspectionSha256A24.node.h"
#define A27_MAGIC 0x41323731U
#define A27_MARKER ".a27-inspection.quarantine"
enum {A27_HELLO=1,A27_SOURCE,A27_SCRATCH,A27_PHASE,A27_FINAL,A27_ACK,A27_VERIFY,
  A30_SCRATCH_CREATE,A30_SCRATCH_FILE,A30_SCRATCH_CLEAN,A34_COPY_IO,A34_RESERVE_IO,
  A39_ENGINE_ADMIT,A39_ENGINE_REFUSED,A40_CREATE_PREFLIGHT,A402_NATIVE_CREATE,A403_NAMESPACE_CREATE,
  A403_PRELEASE_SOURCE_CONTROL};
typedef struct {
  uint32_t magic,type,index,originalFd;uint64_t rootDev,rootIno;pid_t owner;
  char path[4096],stage[4096],phase[64];
  uint64_t offset34,bytes34;uint32_t error34;
} A27Message;
typedef struct {
  uint64_t dev,ino,size,mode,nlink,uid,mtime,mtimeNs,ctime,ctimeNs,mount;
  char sha[65];
} A27Source;
typedef struct {
  uint32_t magic,version,baseline;
  pid_t owner,broker;uint64_t ownerStart,brokerStart,rootDev,rootIno,stageDev,stageIno,lockDev,lockIno;
  char source[4096],stage[4096],run[4096];
  A27Source sources[3];
} A27Marker;
static const char *const a27_names[]={"catalog.sqlite","catalog.sqlite-wal","catalog.sqlite-shm"};
static inline int a27_send_mode(int socket,const A27Message *m,const int *fds,unsigned n,int flags){
  if(n>3)return -1;
  char control[CMSG_SPACE(3*sizeof(int))]={0};struct iovec io={(void*)m,sizeof(*m)};
  struct msghdr h={0};h.msg_iov=&io;h.msg_iovlen=1;
  if(n){h.msg_control=control;h.msg_controllen=CMSG_SPACE(n*sizeof(int));struct cmsghdr *c=CMSG_FIRSTHDR(&h);
    c->cmsg_level=SOL_SOCKET;c->cmsg_type=SCM_RIGHTS;c->cmsg_len=CMSG_LEN(n*sizeof(int));memcpy(CMSG_DATA(c),fds,n*sizeof(int));}
  return sendmsg(socket,&h,MSG_NOSIGNAL|flags)==sizeof(*m)?0:-1;
}
static inline int a27_send(int socket,const A27Message *m,const int *fds,unsigned n){
  return a27_send_mode(socket,m,fds,n,0);
}
static inline int a27_recv_mode(int socket,A27Message *m,int *fds,unsigned *count,int flags){
  char control[CMSG_SPACE(3*sizeof(int))]={0};struct iovec io={m,sizeof(*m)};struct msghdr h={0};
  h.msg_iov=&io;h.msg_iovlen=1;h.msg_control=control;h.msg_controllen=sizeof(control);
  *count=0;for(unsigned i=0;i<3;i++)fds[i]=-1;
  /* The kernel installs SCM_RIGHTS descriptors even on a short/bad payload or
   * ancillary truncation. Parse and own all visible descriptors BEFORE any
   * protocol refusal; otherwise the error return leaks holders. Padding can
   * fit a fourth int even though the accepted protocol maximum is three. */
  int received[sizeof(control)/sizeof(int)];unsigned used=0;int bad=0;
  ssize_t n=recvmsg(socket,&h,flags|MSG_CMSG_CLOEXEC);if(n<0)return -1;
  for(struct cmsghdr *c=CMSG_FIRSTHDR(&h);c;c=CMSG_NXTHDR(&h,c)){
    size_t offset=(size_t)((char*)c-control);
    if(offset>h.msg_controllen||h.msg_controllen-offset<sizeof(*c)||
      c->cmsg_len<CMSG_LEN(0)||c->cmsg_len>h.msg_controllen-offset){bad=1;break;}
    if(c->cmsg_level==SOL_SOCKET&&c->cmsg_type==SCM_CREDENTIALS&&
      c->cmsg_len==CMSG_LEN(sizeof(struct ucred))){
      struct ucred peer;memcpy(&peer,CMSG_DATA(c),sizeof(peer));
      if(peer.pid<=0||peer.uid!=geteuid()||peer.gid!=getegid())bad=1;
      continue; /* A415 enables PASSCRED; legacy packets remain exact size. */
    }
    if(c->cmsg_level!=SOL_SOCKET||c->cmsg_type!=SCM_RIGHTS){bad=1;continue;}
    size_t bytes=c->cmsg_len-CMSG_LEN(0),k=bytes/sizeof(int);
    if(bytes%sizeof(int)||k>(sizeof(received)/sizeof(received[0]))-used){bad=1;break;}
    memcpy(received+used,CMSG_DATA(c),k*sizeof(int));used+=(unsigned)k;
  }
  if(n==0&&!used&&!bad&&!h.msg_controllen&&!(h.msg_flags&(MSG_TRUNC|MSG_CTRUNC)))return 1;
  bad|=n!=sizeof(*m)||(h.msg_flags&(MSG_TRUNC|MSG_CTRUNC))!=0||m->magic!=A27_MAGIC||used>3;
  if(bad){
    int uncertain=0;
    for(unsigned i=0;i<used;i++)if(close(received[i]))uncertain=1; /* never retry */
    errno=uncertain?EIO:EBADMSG;return -1;
  }
  memcpy(fds,received,used*sizeof(int));*count=used;return 0;
}
static inline int a27_recv(int socket,A27Message *m,int *fds,unsigned *count){
  return a27_recv_mode(socket,m,fds,count,0);
}
static inline int64_t a27_now_ms(void){
  struct timespec t;if(clock_gettime(CLOCK_MONOTONIC,&t))return -1;
  return (int64_t)t.tv_sec*1000+t.tv_nsec/1000000;
}
static inline int a27_ready_until(int socket,short events,int64_t deadline,unsigned *interruptions){
  for(;;){
    int64_t now=a27_now_ms();if(now<0)return -1;
    if(now>=deadline){errno=ETIMEDOUT;return -1;}
    struct pollfd p={socket,events,0};int result=poll(&p,1,(int)(deadline-now));
    if(result<0&&errno==EINTR){(*interruptions)++;continue;}
    if(result<0)return -1;
    if(result==0){errno=ETIMEDOUT;return -1;}
    if(p.revents&events)return 0;
    errno=EPIPE;return -1;
  }
}
static inline int a27_text(const char *path,char *b,size_t cap){
  int fd=open(path,O_RDONLY|O_CLOEXEC|O_NOFOLLOW);if(fd<0)return -1;
  ssize_t n=read(fd,b,cap-1);char extra;int bad=n<0||read(fd,&extra,1)!=0;close(fd);
  if(bad)return -1;
  b[n]=0;return 0;
}
static inline uint64_t a27_start(pid_t pid){
  char path[128],b[4096];snprintf(path,sizeof(path),"/proc/%ld/stat",(long)pid);
  if(a27_text(path,b,sizeof(b)))return 0;
  char *p=strrchr(b,')');if(!p)return 0;p+=2;
  for(unsigned field=3;field<22;field++){p=strchr(p,' ');if(!p)return 0;p++;}
  return strtoull(p,NULL,10);
}
static inline int a27_live(pid_t pid,uint64_t start){return start&&a27_start(pid)==start;}
static inline int a27_put(const char *dir,const char *name,const char *v){
  char path[4096],readback[128];if(snprintf(path,sizeof(path),"%s/%s",dir,name)>=(int)sizeof(path))return -1;
  int fd=open(path,O_WRONLY|O_CLOEXEC|O_NOFOLLOW);if(fd<0)return -1;
  int bad=write(fd,v,strlen(v))!=(ssize_t)strlen(v);close(fd);
  if(bad||!strcmp(name,"cgroup.procs")||!strcmp(name,"cgroup.kill"))return bad?-1:0;
  if(a27_text(path,readback,sizeof(readback)))return -1;
  return strncmp(readback,v,strlen(v))||readback[strlen(v)]!='\n'?-1:0;
}
static inline int a27_digest(int fd,char hex[65]){
  struct stat a,b;if(fstat(fd,&a)||!S_ISREG(a.st_mode)||a.st_size<0||a.st_size>268435456)return -1;
  A24Sha hash;a24sha_init(&hash);unsigned char bytes[65536];off_t at=0;
  while(at<a.st_size){size_t want=(uint64_t)(a.st_size-at)>sizeof(bytes)?sizeof(bytes):(size_t)(a.st_size-at);
    ssize_t n=pread(fd,bytes,want,at);if(n<=0)return -1;a24sha_update(&hash,bytes,(size_t)n);at+=n;}
  a24sha_final(&hash,hex);
  return fstat(fd,&b)||a.st_dev!=b.st_dev||a.st_ino!=b.st_ino||a.st_size!=b.st_size||
    a.st_mtim.tv_sec!=b.st_mtim.tv_sec||a.st_mtim.tv_nsec!=b.st_mtim.tv_nsec||
    a.st_ctim.tv_sec!=b.st_ctim.tv_sec||a.st_ctim.tv_nsec!=b.st_ctim.tv_nsec?-1:0;
}
static inline int a27_source_metadata(int fd,int root,unsigned index,A27Source *out){
  if(index>2)return -1;
  struct stat a,n;if(fstat(fd,&a)||fstatat(root,a27_names[index],&n,AT_SYMLINK_NOFOLLOW)||
    !S_ISREG(a.st_mode)||a.st_dev!=n.st_dev||a.st_ino!=n.st_ino||a.st_size>4194304||
    a.st_nlink!=1||(a.st_mode&0777)!=0600||a.st_uid!=geteuid())return -1;
  memset(out,0,sizeof(*out));out->dev=a.st_dev;out->ino=a.st_ino;out->size=a.st_size;out->mode=a.st_mode;
  out->nlink=a.st_nlink;out->uid=a.st_uid;out->mtime=a.st_mtim.tv_sec;out->mtimeNs=a.st_mtim.tv_nsec;
  out->ctime=a.st_ctim.tv_sec;out->ctimeNs=a.st_ctim.tv_nsec;
  R408PathIdentity physical;
  if(r408_source_at(fd,root,a27_names[index],&physical)||
    physical.inode!=(uint64_t)a.st_ino||physical.major!=major(a.st_dev)||
    physical.minor!=minor(a.st_dev)||physical.nlink!=(uint32_t)a.st_nlink||
    physical.mode!=(uint32_t)a.st_mode||physical.uid!=a.st_uid)return -1;
  out->mount=physical.mount;
  return 0;
}
static inline int a27_source(int fd,int root,unsigned index,A27Source *out){
  A27Source after;
  if(a27_source_metadata(fd,root,index,out)||a27_digest(fd,out->sha)||a27_source_metadata(fd,root,index,&after))return -1;
  memcpy(after.sha,out->sha,sizeof(after.sha));
  return memcmp(out,&after,sizeof(after))?-1:0;
}
static inline int a27_marker(int root,const A27Marker *marker){
  char temp[128];snprintf(temp,sizeof(temp),".a27-quarantine-%ld.tmp",(long)getpid());
  int fd=openat(root,temp,O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);if(fd<0)return -1;
  int bad=write(fd,marker,sizeof(*marker))!=sizeof(*marker)||fsync(fd);if(close(fd))bad=1;
  if(!bad&&(renameat(root,temp,root,A27_MARKER)||fsync(root)))bad=1;
  if(bad)unlinkat(root,temp,0);
  return bad?-1:0;
}
static inline int a27_journal_absent(int root){
  struct stat s;return fstatat(root,"catalog.sqlite-journal",&s,AT_SYMLINK_NOFOLLOW)<0&&errno==ENOENT;
}
static inline void a27_log(const char *event,pid_t owner,const char *detail){
  /* All dynamic detail arguments are internal phase tokens, never paths. */
  dprintf(1,"{\"event\":\"%s\",\"broker\":%ld,\"owner\":%ld,\"detail\":\"%s\"}\n",event,(long)getpid(),(long)owner,detail);
}
#endif
