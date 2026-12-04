/* Original implementation of the public close_range/SCM_CREDENTIALS APIs.
 * Child-side setup is allocation-free. This is not a path/FD-number trust
 * shortcut: the parent supplies only objects it just created or sealed. */
#ifndef RAHAL_RUNTIME_BOOTSTRAP40
#define RAHAL_RUNTIME_BOOTSTRAP40
#include <limits.h>
#include <poll.h>
typedef struct {int32_t original;uint32_t target;uint64_t generation;} R40FdEdge;
typedef struct {
  uint32_t magic;uint16_t version,count;uint64_t child;
  R40FdEdge edges[5];
} R40Bootstrap;
_Static_assert(sizeof(R40Bootstrap)==96,"fixed bootstrap ABI");
typedef struct {
  int fd,fdflags,statusflags;uint64_t generation,description;
  struct stat st;uint64_t mount;
} R40SourceFd;
static inline int r40_source_pin(R40SourceFd *p,int fd,uint64_t generation,uint64_t description){
  struct statx x={0};memset(p,0,sizeof(*p));
  if(!generation||!description||fstat(fd,&p->st)||
    (p->fdflags=fcntl(fd,F_GETFD))<0||(p->statusflags=fcntl(fd,F_GETFL))<0||
    syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_BASIC_STATS|STATX_MNT_ID,&x)||
    !(x.stx_mask&STATX_MNT_ID))return 0;
  p->fd=fd;p->generation=generation;p->description=description;p->mount=x.stx_mnt_id;return 1;
}
static inline int r40_source_same(const R40SourceFd *p){
  R40SourceFd now;
  return r40_source_pin(&now,p->fd,p->generation,p->description)&&
    now.st.st_dev==p->st.st_dev&&now.st.st_ino==p->st.st_ino&&
    now.st.st_mode==p->st.st_mode&&now.st.st_nlink==p->st.st_nlink&&
    now.mount==p->mount&&now.fdflags==p->fdflags&&now.statusflags==p->statusflags;
}
static inline int r402_whitelist(const R40SourceFd s[5]){
  if(!S_ISCHR(s[0].st.st_mode)||major(s[0].st.st_rdev)!=1||minor(s[0].st.st_rdev)!=3||
    (s[0].statusflags&O_ACCMODE)!=O_RDONLY||!S_ISFIFO(s[1].st.st_mode)||
    !S_ISFIFO(s[2].st.st_mode)||(s[1].statusflags&O_ACCMODE)!=O_WRONLY||
    (s[2].statusflags&O_ACCMODE)!=O_WRONLY||!S_ISREG(s[3].st.st_mode)||
    fcntl(s[3].fd,F_GET_SEALS)!=15||!S_ISSOCK(s[4].st.st_mode))return 0;
  int type=0,domain=0;socklen_t size=sizeof(int);
  if(getsockopt(s[4].fd,SOL_SOCKET,SO_TYPE,&type,&size)||type!=SOCK_SEQPACKET||
    getsockopt(s[4].fd,SOL_SOCKET,SO_DOMAIN,&domain,&size)||domain!=AF_UNIX)return 0;
  for(unsigned i=0;i<5;i++)for(unsigned j=0;j<i;j++)
    if(s[i].fd==s[j].fd||s[i].generation==s[j].generation||s[i].description==s[j].description||
      (s[i].st.st_dev==s[j].st.st_dev&&s[i].st.st_ino==s[j].st.st_ino))return 0;
  return 1;
}
static inline int r40_child_table(const R40SourceFd sources[5]){
  if(!r402_whitelist(sources))return 0;
  int temp[5]={-1,-1,-1,-1,-1};
  R40Bootstrap receipt={.magic=0x41343042,.version=1,.count=5,.child=(uint64_t)getpid()};
  for(unsigned i=0;i<5;i++){
    if(!r40_source_same(&sources[i]))return 0;
    temp[i]=fcntl(sources[i].fd,F_DUPFD_CLOEXEC,5);
    if(temp[i]<0)return 0; /* caller exits; never attempts ambiguous recovery */
    receipt.edges[i]=(R40FdEdge){.original=sources[i].fd,.target=i,.generation=sources[i].generation};
  }
  for(unsigned i=0;i<5;i++)if(dup3(temp[i],(int)i,i==3?O_CLOEXEC:0)!=(int)i)return 0;
  if(syscall(SYS_close_range,5U,UINT_MAX,0))return 0; /* no guessed loop fallback */
  struct iovec v={&receipt,sizeof(receipt)};struct msghdr m={.msg_iov=&v,.msg_iovlen=1};
  if(sendmsg(4,&m,MSG_NOSIGNAL)!=(ssize_t)sizeof(receipt))return 0;
  char go=0;return recv(4,&go,1,0)==1&&go=='G';
}
static inline int r40_parent_receipt(int channel,pid_t child,const R40SourceFd sources[5],
  R40Bootstrap *receipt){
  if(!r402_whitelist(sources))return 0;
  struct pollfd poller={.fd=channel,.events=POLLIN};
  if(poll(&poller,1,5000)!=1||!(poller.revents&POLLIN))return 0;
  unsigned char control[CMSG_SPACE(sizeof(struct ucred))]={0};
  struct iovec v={receipt,sizeof(*receipt)};
  struct msghdr m={.msg_iov=&v,.msg_iovlen=1,.msg_control=control,.msg_controllen=sizeof(control)};
  if(recvmsg(channel,&m,MSG_CMSG_CLOEXEC|MSG_DONTWAIT)!=(ssize_t)sizeof(*receipt)||
    m.msg_flags&(MSG_CTRUNC|MSG_TRUNC)||receipt->magic!=0x41343042||
    receipt->version!=1||receipt->count!=5||receipt->child!=(uint64_t)child)return 0;
  struct cmsghdr *c=CMSG_FIRSTHDR(&m);
  if(!c||c->cmsg_level!=SOL_SOCKET||c->cmsg_type!=SCM_CREDENTIALS||
    c->cmsg_len!=CMSG_LEN(sizeof(struct ucred))||CMSG_NXTHDR(&m,c))return 0;
  struct ucred credential;memcpy(&credential,CMSG_DATA(c),sizeof(credential));
  if(credential.pid!=child||credential.uid!=geteuid()||credential.gid!=getegid())return 0;
  for(unsigned i=0;i<5;i++)if(!r40_source_same(&sources[i])||receipt->edges[i].target!=i||
    receipt->edges[i].original!=sources[i].fd||receipt->edges[i].generation!=sources[i].generation)return 0;
  unsigned char extra;
  errno=0;
  return recv(channel,&extra,1,MSG_PEEK|MSG_DONTWAIT)<0&&(errno==EAGAIN||errno==EWOULDBLOCK);
}
#endif
