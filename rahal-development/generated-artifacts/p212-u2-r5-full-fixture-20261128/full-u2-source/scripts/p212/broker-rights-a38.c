/* Actual kernel SCM_RIGHTS transport between owned disposable processes.
 * This tests broker protocol ownership, NOT complete tracer/OFD lineage. */
#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionBrokerA27.node.h"
#include <assert.h>
static unsigned inventory38(void){
  unsigned n=0;for(int i=0;i<256;i++)if(fcntl(i,F_GETFD)>=0)n++;return n;
}
int main(int argc,char **argv){
  assert(argc==2);int mode=atoi(argv[1]);assert(mode>=0&&mode<=9);
  alarm(10);
  char directory[]="/tmp/rahal-p212-a38-rights-XXXXXX";assert(mkdtemp(directory));
  int dir=open(directory,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);assert(dir>=0);
  int object=openat(dir,"object",O_CREAT|O_EXCL|O_RDWR|O_CLOEXEC|O_NOFOLLOW,0600);assert(object>=0);
  struct stat original;assert(!fstat(object,&original));
  int pair[2];assert(!socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,pair));
  pid_t child=fork();assert(child>=0);
  if(!child){
    assert(!close(pair[0]));
    if(mode==9){close(pair[1]);_exit(0);}
    A27Message m={.magic=A27_MAGIC,.type=A27_ACK,.owner=getpid()};
    unsigned char payload[sizeof(m)+8];memset(payload,0,sizeof(payload));memcpy(payload,&m,sizeof(m));
    if(mode==2)((A27Message*)payload)->magic=0;
    size_t length=mode==3?sizeof(m)-1:mode==4?sizeof(payload):mode==7?0:sizeof(m);
    unsigned number=mode==0?0:mode==5?4:mode==6?8:mode==8?2:3;
    char ancillary[2*CMSG_SPACE(8*sizeof(int))];memset(ancillary,0,sizeof(ancillary));
    struct iovec io={payload,length};struct msghdr h={.msg_iov=&io,.msg_iovlen=1};
    if(number){
      h.msg_control=ancillary;
      h.msg_controllen=mode==8?2*CMSG_SPACE(sizeof(int)):CMSG_SPACE(number*sizeof(int));
      struct cmsghdr *c=CMSG_FIRSTHDR(&h);assert(c);
      c->cmsg_level=SOL_SOCKET;c->cmsg_type=SCM_RIGHTS;c->cmsg_len=CMSG_LEN((mode==8?1:number)*sizeof(int));
      int values[8];for(unsigned i=0;i<8;i++)values[i]=object;
      memcpy(CMSG_DATA(c),values,(mode==8?1:number)*sizeof(int));
      if(mode==8){c=CMSG_NXTHDR(&h,c);assert(c);c->cmsg_level=SOL_SOCKET;c->cmsg_type=SCM_RIGHTS;
        c->cmsg_len=CMSG_LEN(sizeof(int));memcpy(CMSG_DATA(c),&object,sizeof(object));}
    }
    assert(sendmsg(pair[1],&h,MSG_NOSIGNAL)==(ssize_t)length);close(pair[1]);_exit(0);
  }
  assert(!close(pair[1])&&!close(object));unsigned before=inventory38();
  A27Message m;memset(&m,0,sizeof(m));int fds[3]={99,99,99};unsigned count=99;
  int result=a27_recv(pair[0],&m,fds,&count),error=result<0?errno:0;
  if(mode==0||mode==1||mode==8){
    unsigned expected=mode==0?0:mode==8?2:3;
    assert(!result&&count==expected&&inventory38()==before+expected);
    for(unsigned i=0;i<count;i++){
      struct stat s;assert(!fstat(fds[i],&s)&&s.st_dev==original.st_dev&&s.st_ino==original.st_ino);
      assert(fcntl(fds[i],F_GETFD)&FD_CLOEXEC);assert(!close(fds[i]));
    }
  }else if(mode==9)assert(result==1&&!count);
  else assert(result==-1&&error==EBADMSG&&!count&&fds[0]==-1&&fds[1]==-1&&fds[2]==-1);
  assert(inventory38()==before);
  int status;assert(waitpid(child,&status,0)==child&&WIFEXITED(status)&&!WEXITSTATUS(status));
  assert(!close(pair[0])&&!unlinkat(dir,"object",0)&&!fsync(dir)&&!close(dir)&&!rmdir(directory));
  printf("{\"case\":%d,\"passed\":true,\"receiverPid\":%ld,\"senderPid\":%ld,\"recvResult\":%d,\"errno\":%d,\"acceptedDescriptors\":%u,\"fdInventoryReturnedToBaseline\":true,\"realScmRights\":true,\"allActorTraceClosure\":false,\"currentTestFilesRemoved\":true}\n",
    mode,(long)getpid(),(long)child,result,error,count);
  return 0;
}
