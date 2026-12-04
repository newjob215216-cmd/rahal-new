/* Finite kernel-authenticated channel custody, not a capacity issuer.
 * Each actor is a direct child of this native Guardian. An Owner cannot
 * register arbitrary PIDs/sockets over RPC. Only the native launcher/broker
 * can adopt its own inherited socketpair endpoint. No untrusted listener. */
#ifndef RAHAL_GUARDIAN_SESSIONS417
#define RAHAL_GUARDIAN_SESSIONS417
#include "guardianWireA415.node.h"
#include <sys/syscall.h>
#define R417_SESSIONS 8
typedef struct {
 uint64_t id,start,guardianStart,channelDev,channelIno;
 pid_t actor;int socket,pidfd,live,poisoned;
 unsigned lifecycle;int exitCode,exitStatus;
} R417SessionIdentity;
static inline pid_t r417_parent(pid_t actor){
 char name[64],text[4096];int n=snprintf(name,sizeof(name),"/proc/%ld/stat",(long)actor);
 if(n<=0||n>=(int)sizeof(name))return -1;
 int fd=open(name,O_RDONLY|O_CLOEXEC|O_NOFOLLOW);if(fd<0)return -1;
 ssize_t count=read(fd,text,sizeof(text)-1);int closed=close(fd)==0;
 if(count<=0||count>=(ssize_t)sizeof(text)-1||!closed)return -1;
 text[count]=0;char *end=strrchr(text,')');long parent=0;char status,tail;
 if(!end||sscanf(end+1," %c %ld%c",&status,&parent,&tail)!=3||
   tail!=' '||parent<=0||parent>INT32_MAX)return -1;
 return (pid_t)parent;
}
static inline int r417_channel_same(const R417SessionIdentity *s){
 struct stat st;struct pollfd life={.fd=s?s->pidfd:-1,.events=POLLIN};
 return s&&s->live&&!s->poisoned&&s->socket>=0&&s->actor>0&&s->start&&
  s->pidfd>=0&&poll(&life,1,0)==0&&
  r415_start(s->actor)==s->start&&r417_parent(s->actor)==getpid()&&
  r415_start(getpid())==s->guardianStart&&!fstat(s->socket,&st)&&S_ISSOCK(st.st_mode)&&
  (uint64_t)st.st_dev==s->channelDev&&(uint64_t)st.st_ino==s->channelIno;
}
static inline int r417_channel_adopt(R417SessionIdentity *out,int socket,pid_t actor,
 uint64_t start,uint64_t id){
 if(!out||out->live||!id||actor<=0||!start||r415_start(actor)!=start||
   r417_parent(actor)!=getpid())return 0;
 struct stat st;struct ucred peer;int type=0,enabled=1;
 socklen_t bytes=sizeof(peer),typeBytes=sizeof(type);
 if(fstat(socket,&st)||!S_ISSOCK(st.st_mode)||
   getsockopt(socket,SOL_SOCKET,SO_TYPE,&type,&typeBytes)||type!=SOCK_SEQPACKET||
   getsockopt(socket,SOL_SOCKET,SO_PEERCRED,&peer,&bytes)||bytes!=sizeof(peer)||
   /* socketpair is created in the Guardian before the admitted exec-first
    * launch. Its SO_PEERCRED remains the creator; every packet must ALSO
    * carry credentials from the exact launched actor below. */
   peer.pid!=getpid()||peer.uid!=geteuid()||peer.gid!=getegid()||
   setsockopt(socket,SOL_SOCKET,SO_PASSCRED,&enabled,sizeof(enabled)))return 0;
 uint64_t guardianStart=r415_start(getpid());if(!guardianStart)return 0;
 int pidfd=(int)syscall(SYS_pidfd_open,actor,0);
 if(pidfd<0)return 0; /* never substitute a numeric PID on an uncertain pin */
 *out=(R417SessionIdentity){.id=id,.actor=actor,.start=start,.guardianStart=guardianStart,
  .channelDev=st.st_dev,.channelIno=st.st_ino,.socket=socket,.pidfd=pidfd,.live=1};
 if(r417_channel_same(out))return 1;
 out->poisoned=1;return 0; /* retain pidfd/slot until exact reap and cleanup */
}
static inline int r417_packet_actor(const R417SessionIdentity *s,const R415Packet *p,
 const R415Frame *q,uint64_t previous){
 return r417_channel_same(s)&&p&&q&&p->hasCredentials&&
  p->credentials.pid==s->actor&&p->credentials.uid==geteuid()&&p->credentials.gid==getegid()&&
  q->owner==(uint32_t)s->actor&&q->ownerStart==s->start&&
  q->guardian==(uint32_t)getpid()&&q->guardianStart==s->guardianStart&&
  previous!=UINT64_MAX&&q->sequence==previous+1;
}
#endif
