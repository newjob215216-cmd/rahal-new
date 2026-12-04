/* Real local child/pidfd reaping through actual maintenance; no Guardian or
 * Owner entrypoint, authenticated session or capacity issuer is launched. */
#define main guardian_entry_not_launched438
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static void child438(unsigned status,unsigned pending){
 memset(r417_services,0,sizeof(r417_services));memset(r420_launches,0,sizeof(r420_launches));
 int gate[2],sockets[2];assert(!pipe2(gate,O_CLOEXEC)&&!socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,sockets));
 pid_t child=fork();assert(child>=0);
 if(!child){close(gate[1]);char b;ssize_t got=read(gate[0],&b,1);_exit(got==1?(int)status:99);}
 close(gate[0]);int pidfd=(int)syscall(SYS_pidfd_open,child,0);assert(pidfd>=0);
 uint64_t start=a27_start(child);assert(start);
 R415Service *s=&r417_services[1];
 s->identity=(R417SessionIdentity){.id=1,.actor=child,.start=start,.live=1,.socket=sockets[0],.pidfd=pidfd};
 if(pending){
  s->packet.fdCount=1;s->packet.fds[0]=open("/dev/null",O_RDONLY|O_CLOEXEC);
  assert(s->packet.fds[0]>=0);
 }
 R420LaunchSlot *launch=&r420_launches[0];launch->used=1;launch->session=1;launch->actorStart=start;
 launch->custody=(R418Launch){.pid=child,.pidfd=dup(pidfd),.statusRead=-1,.statusWrite=-1,.state=R418_LAUNCH_ACTOR_AUTHENTICATED};
 assert(launch->custody.pidfd>=0);
 assert(write(gate[1],"x",1)==1);close(gate[1]);
 struct pollfd p={.fd=pidfd,.events=POLLIN};assert(poll(&p,1,5000)==1);
 assert(r417_service_maintenance());
 assert(s->identity.lifecycle==(R418_ACTOR_REAPED|R418_SOCKET_CLOSED|R418_PIDFD_CLOSED));
 assert(s->identity.socket==-1&&s->identity.pidfd==-1&&launch->custody.state==R418_LAUNCH_REAPED);
 assert(s->identity.live); /* no slot recycling or resource-budget refund */
 assert(status||pending?s->poisoned:!s->poisoned);
 printf("{\"componentChildPid\":%ld,\"startTicks\":%llu,\"exitCode\":%d,\"exitStatus\":%d,"
  "\"lifecycle\":%u,\"pendingDescriptor\":%u,\"poisoned\":%u,\"productionAuthenticationProven\":false}\n",
  (long)child,(unsigned long long)start,s->identity.exitCode,s->identity.exitStatus,
  s->identity.lifecycle,pending,s->poisoned);
 assert(r417_service_maintenance());int result;assert(waitpid(child,&result,WNOHANG)<0&&errno==ECHILD);
 if(pending){
  assert(fcntl(s->packet.fds[0],F_GETFD)>=0);
  R428Holders held=r428_local_holders(1,1,1);
  assert((held.open&R428_ALIAS)&&(held.unknown&R428_ALIAS)&&held.aliases);
  assert(r415_dispose(&s->packet));assert(s->poisoned);
 }
 close(sockets[1]);
}
int main(void){
 R415Service s={0};R40LocalObject object={0};
 assert(r417_session_local_drained(&s));
 s.refs[0]=(R415Reference){.object=&object,.connection=1,.terminal=1,.closed=1,.fd=-1};
 assert(r417_session_local_drained(&s));
 s.refs[0].ticket=1;assert(!r417_session_local_drained(&s));s.refs[0].ticket=0;
 s.refs[0].shared.identity.lease=1;s.refs[0].shared.state=R420_MAP_TERMINAL;
 s.refs[0].shared.mapped[0]=1;assert(!r417_session_local_drained(&s));
 s.refs[0].shared.mapped[0]=0;assert(r417_session_local_drained(&s));
 s.refs[0].shared.pendingSequence=1;assert(!r417_session_local_drained(&s));
 s.refs[0].shared.pendingSequence=0;s.packet.fdCount=1;assert(!r417_session_local_drained(&s));
 s.packet.fdCount=0;s.identity.lifecycle=R418_CLOSE_UNCERTAIN;assert(!r417_session_local_drained(&s));
 child438(0,0);child438(7,0);child438(0,1);
 puts("{\"nativeSessionCases\":11,\"realKernelChildrenReaped\":3,\"globalRetirementClaimed\":false,\"qualification\":false}");
}
