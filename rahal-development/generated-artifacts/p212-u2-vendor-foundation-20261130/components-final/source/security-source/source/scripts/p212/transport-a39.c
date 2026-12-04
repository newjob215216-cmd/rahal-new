/* Real local sendmsg/recvmsg core regression; NOT a ptrace/all-actor run. */
#define main retained_tracer_main39
#include "../../artifacts/rahal/lib/rawEvidence/persistence/runtimeTraceA28.node.c"
#undef main
#include <assert.h>
int main(int argc,char **argv){
  assert(argc==2);int mode=atoi(argv[1]);logfile=stdout;
  Task *t=&tasks[0];*t=(Task){.tid=getpid(),.tgid=getpid(),.epoch=1,.live=1,.lineage_known=1,.operation35=1};
  Table29 *table=new_table29();t->fdtable=table->id;
  if(mode==3){mapping_lineage29(t,55,1);return 90;}
  int pair[2];
  t->nr=SYS_socketpair;t->args[0]=AF_UNIX;t->args[1]=SOCK_SEQPACKET|SOCK_CLOEXEC;
  t->args[3]=(uint64_t)(uintptr_t)pair;fd_entry29(t);
  assert(!socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,pair));fd_exit29(t,0);socket_pair39(t,0);
  t->nr=SYS_memfd_create;t->args[1]=MFD_CLOEXEC;fd_entry29(t);
  int source=(int)syscall(SYS_memfd_create,"a39-transport-fixture",MFD_CLOEXEC);assert(source>=0);fd_exit29(t,source);
  uint64_t generation=slot39(t,source)->generation,description=slot39(t,source)->description;
  if(mode==2){
    t->nr=SYS_close;t->args[0]=(unsigned)source;fd_entry29(t);assert(!close(source));fd_exit29(t,0);
    t->nr=SYS_memfd_create;t->args[1]=MFD_CLOEXEC;fd_entry29(t);
    assert((int)syscall(SYS_memfd_create,"a39-reused-slot",MFD_CLOEXEC)==source);fd_exit29(t,source);
    assert(slot39(t,source)->generation!=generation&&slot39(t,source)->description!=description);
    generation=slot39(t,source)->generation;description=slot39(t,source)->description;
  }
  A27Message payload={.magic=A27_MAGIC,.type=A27_HELLO,.owner=getpid()};
  struct iovec io={&payload,sizeof(payload)};
  unsigned char control[CMSG_SPACE(sizeof(int))]={0};
  struct msghdr h={.msg_iov=&io,.msg_iovlen=1,.msg_control=control,.msg_controllen=sizeof(control)};
  struct cmsghdr *c=CMSG_FIRSTHDR(&h);c->cmsg_level=SOL_SOCKET;c->cmsg_type=SCM_RIGHTS;
  c->cmsg_len=CMSG_LEN(sizeof(int));memcpy(CMSG_DATA(c),&source,sizeof(source));
  t->nr=SYS_sendmsg;t->args[0]=(unsigned)pair[0];t->args[1]=(uint64_t)(uintptr_t)&h;
  t->args[2]=MSG_DONTWAIT;Message39 sent;message39(t,t->args[1],&sent,0,0);
  if(mode==1)payload.type=A27_FINAL; /* actual kernel payload differs from captured intent */
  ssize_t n=sendmsg(pair[0],&h,MSG_DONTWAIT);assert(n==sizeof(payload));transport_commit39(t,&sent,n);
  unsigned char received[CMSG_SPACE(3*sizeof(int))]={0};A27Message response;
  struct iovec ri={&response,sizeof(response)};struct msghdr rh={
    .msg_iov=&ri,.msg_iovlen=1,.msg_control=received,.msg_controllen=sizeof(received)};
  t->nr=SYS_recvmsg;t->args[0]=(unsigned)pair[1];t->args[1]=(uint64_t)(uintptr_t)&rh;
  t->args[2]=MSG_DONTWAIT|MSG_CMSG_CLOEXEC;t->operation35++;fd_entry29(t);
  n=recvmsg(pair[1],&rh,MSG_DONTWAIT|MSG_CMSG_CLOEXEC);assert(n==sizeof(response));
  transport_commit39(t,NULL,n);fd_exit29(t,n);
  int receivedFD=-1;memcpy(&receivedFD,CMSG_DATA(CMSG_FIRSTHDR(&rh)),sizeof(int));
  Slot29 *got=slot39(t,receivedFD);
  assert(got->description==description&&got->parent==generation&&got->generation!=generation&&got->cloexec);
  assert(!close(receivedFD)&&!close(source)&&!close(pair[0])&&!close(pair[1]));
  emit("{\"event\":\"fixture-result\",\"mode\":%d,\"actualSCMRights\":true,\"allActorLifecycle\":false}\n",mode);
  return 0;
}
