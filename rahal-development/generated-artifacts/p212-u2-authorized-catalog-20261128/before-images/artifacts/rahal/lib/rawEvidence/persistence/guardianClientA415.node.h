/* Real native client for the existing Guardian-created FD20 channel.
 * No SQL/JS setter, alternate socket, environment selector or fake issuer.
 * Callback code and supplier are compiled into the Reader's own image. */
#ifndef RAHAL_GUARDIAN_CLIENT415
#define RAHAL_GUARDIAN_CLIENT415
#include "guardianWireA415.node.h"
#include "guardianRangeA416.node.h"
typedef struct {
 int channel,root,bound;atomic_int poisoned;
 uint64_t seq,ownerStart,guardianStart,namespaceId,namespaceGeneration;
 pid_t owner,guardian;
 R415Frame request,response;R415Packet packet;
} R415Client;
static R415Client r415_client={.channel=-1,.root=-1};
static atomic_flag r415_client_busy=ATOMIC_FLAG_INIT;
/* One authenticated session/channel per Owner process is intentional.
 * Independently numbered SQLite references share a bounded whole-operation
 * lane, not just a frame mutex: BEFORE through verified ticket settlement is
 * serialized so another connection cannot consume/interleave its effect.
 * This is not a substitute for cross-process Guardian/OFD locking. */
static _Atomic uint64_t r418_client_operation;
static int r418_operation_enter(uint64_t connection){
 if(!connection||r415_client.poisoned)return 0;
 int64_t now=r415_now();
 if(now<0||now>INT64_MAX-R415_DEADLINE_MS)return 0;
 int64_t until=now+R415_DEADLINE_MS;
 for(;;){
  uint64_t expected=0;
  if(atomic_compare_exchange_strong_explicit(&r418_client_operation,&expected,connection,
    memory_order_acquire,memory_order_relaxed))return 1;
  if(expected==connection||r415_client.poisoned)return 0; /* no recursive grant */
  now=r415_now();if(now<0||now>=until)return 0;
  struct timespec delay={.tv_nsec=1000000};
  if(nanosleep(&delay,NULL)&&errno!=EINTR)return 0;
 }
}
static int r418_operation_leave(uint64_t connection){
 uint64_t expected=connection;
 if(!connection||!atomic_compare_exchange_strong_explicit(&r418_client_operation,
   &expected,0,memory_order_release,memory_order_relaxed)){
  r415_client.poisoned=1;return 0;
 }
 return 1;
}
/* Per-call reply custody. No callback reads the shared decode arena after
 * releasing the exchange lock. The finite 4096-byte copy/stack cost remains
 * subject to the whole-engine source policy; it is not zero-cost admission. */
typedef struct {
 uint32_t result,category,dataBytes;
 int fd;
 uint64_t ticket,cleanup,reservation,generation,ownerStart,namespaceId,
  namespaceGeneration,maximum,sourceToken,rootDev,rootIno,rootMount;
 int64_t observed;unsigned char data[4096];
} R417Reply;
static int r415_exchange(unsigned op,const R405VfsRequest *q,
 R408OperationTicket ticket,unsigned action,const void *in,unsigned count,R417Reply *out){
 R415Client *c=&r415_client;
 if(!out||atomic_flag_test_and_set_explicit(&r415_client_busy,memory_order_acquire))return -1;
 int ok=0;R415Frame *f=&c->request;
 if(c->poisoned||c->channel!=20||c->seq==UINT64_MAX||count>4096||
   (count&&!in))goto end;
 r415_frame(f,op,++c->seq);f->owner=(uint32_t)c->owner;f->guardian=(uint32_t)c->guardian;
 f->ownerStart=c->ownerStart;f->guardianStart=c->guardianStart;
 f->namespaceId=c->namespaceId;f->namespaceGeneration=c->namespaceGeneration;
 f->action=action;f->ticket=ticket.value;
 if(q){
  size_t n=q->canonicalPath?strnlen(q->canonicalPath,4096):4096;
  if(!c->bound||n>=4096||q->epoch!=c->ownerStart||q->namespaceId!=c->namespaceId||
    q->category>=10||q->offset<0||q->length<0||q->offset>INT64_MAX-q->length)goto end;
  f->category=q->category;f->reservation=q->reservation.value;f->generation=q->generation;
  f->connection=q->connection;f->sourceToken=q->token;f->maximum=q->maximum;
  f->offset=q->offset;f->length=q->length;f->observed=q->observed;
  f->flags=(uint32_t)q->flags;f->object=q->operation;
  memcpy(f->data,q->canonicalPath,n+1);f->dataBytes=4096+count;
  if(count)memcpy(f->data+4096,in,count);
 }
 f->bytes=R415_HEADER+f->dataBytes;
 int64_t now=r415_now();if(now<0||now>INT64_MAX-R415_DEADLINE_MS)goto end;
 int64_t until=now+R415_DEADLINE_MS;
 if(r415_send(c->channel,f,-1,until)||r415_receive(c->channel,&c->packet,until))goto end;
 if(!r415_decode(&c->packet,&c->response))goto dispose;
 R415Frame *r=&c->response;
 if(r->kind!=R415_REPLY||r->sequence!=f->sequence||r->op!=f->op||
   r->owner!=f->owner||r->ownerStart!=f->ownerStart||r->guardian!=f->guardian||
   r->guardianStart!=f->guardianStart||!c->packet.hasCredentials||
   c->packet.credentials.pid!=c->guardian||c->packet.credentials.uid!=geteuid()||
   c->packet.credentials.gid!=getegid()||
   r415_start(c->guardian)!=c->guardianStart||
   (op!=R415_BIND&&(r->namespaceId!=c->namespaceId||
    r->namespaceGeneration!=c->namespaceGeneration||
    (r->fdCount&&!(op==R420_SHARED&&action==R420_SHARED_MAP&&
      r->fdPurpose==R420_SHARED_OBJECT_FD&&r->result==SQLITE_OK)))))goto dispose;
 if(op!=R415_BIND){
  if(r->connection!=f->connection||r->object!=f->object||
    r->action!=f->action||r->flags!=f->flags||
    r->offset!=f->offset||r->length!=f->length||
    (op!=R415_IO&&op!=R420_TEMP_ACQUIRE&&
     !(op==R420_SHARED&&action==R420_SHARED_MAP)&&r->dataBytes)||
    r->rootDev||r->rootIno||r->rootMount||r->capabilities)
   goto dispose;
  if(op!=R415_ACQUIRE&&op!=R420_TEMP_ACQUIRE&&(r->reservation!=f->reservation||
    r->generation!=f->generation||r->sourceToken!=f->sourceToken||
    r->category!=f->category||r->maximum!=f->maximum))goto dispose;
  if(op!=R415_BEFORE&&r->ticket!=f->ticket)goto dispose;
  if(op==R415_BEFORE&&r->result==SQLITE_OK&&!r->ticket)goto dispose;
  if(r->cleanup&&op!=R415_OBJECT_SETTLE&&op!=R415_TICKET_SETTLE&&
    op!=R415_SHM_SETTLE&&op!=R418_NAMESPACE_OBSERVE)
   goto dispose;
 }
 if(op==R415_BIND&&r->result==SQLITE_OK){
  if(c->packet.fdCount!=1||r->fdPurpose!=R415_NAMESPACE_FD)goto dispose;
  c->root=c->packet.fds[0];c->packet.fds[0]=-1;c->packet.fdCount=0;
 }else if(c->packet.fdCount&&!(op==R420_SHARED&&action==R420_SHARED_MAP&&
   r->result==SQLITE_OK&&r->observed==1&&c->packet.fdCount==1&&
   r->fdPurpose==R420_SHARED_OBJECT_FD))goto dispose;
 if(r->dataBytes>sizeof(out->data))goto dispose;
 *out=(R417Reply){.result=r->result,.category=r->category,.dataBytes=r->dataBytes,.fd=-1,
  .ticket=r->ticket,.cleanup=r->cleanup,.reservation=r->reservation,.generation=r->generation,
  .ownerStart=r->ownerStart,.namespaceId=r->namespaceId,.namespaceGeneration=r->namespaceGeneration,
  .maximum=r->maximum,.sourceToken=r->sourceToken,.rootDev=r->rootDev,
  .rootIno=r->rootIno,.rootMount=r->rootMount,.observed=r->observed};
 if(r->dataBytes)memcpy(out->data,r->data,r->dataBytes);
 if(op==R420_SHARED&&c->packet.fdCount==1){
  out->fd=c->packet.fds[0];c->packet.fds[0]=-1;c->packet.fdCount=0;
 }
 ok=1;
dispose:
 if(!r415_dispose(&c->packet))ok=0;
end:
 if(!ok)c->poisoned=1; /* no replay; charges remain with Guardian */
 atomic_flag_clear_explicit(&r415_client_busy,memory_order_release);
 return ok?0:-1;
}
static int r415_acquire(const R405VfsRequest *q,R407VfsGrant *grant){
 R417Reply reply,*r=&reply;
 if(r415_exchange(R415_ACQUIRE,q,(R408OperationTicket){0},0,NULL,0,r))return -1;
 if(r->result!=SQLITE_OK)return r->result==SQLITE_IOERR?-1:0;
 *grant=(R407VfsGrant){.reservation={r->reservation},.generation=r->generation,
  .epoch=r->ownerStart,.namespaceId=r->namespaceId,.maximum=r->maximum,
  .token=r->sourceToken,.category=r->category};
 return 1;
}
static int r420_temporary(const R405VfsRequest *q,R407VfsGrant *grant,
 char *path,unsigned capacity){
 if(!q||!grant||!path||capacity<2||!q->canonicalPath||q->canonicalPath[0])
  return 0;
 R417Reply reply;
 if(r415_exchange(R420_TEMP_ACQUIRE,q,(R408OperationTicket){0},0,NULL,0,&reply))
  return -1;
 if(reply.result!=SQLITE_OK)return reply.result==SQLITE_IOERR?-1:0;
 *grant=(R407VfsGrant){.reservation={reply.reservation},.generation=reply.generation,
  .epoch=reply.ownerStart,.namespaceId=reply.namespaceId,.maximum=reply.maximum,
  .token=reply.sourceToken,.category=reply.category};
 /* Preserve a partially issued grant even if its returned name is malformed.
  * Caller quarantines; it must not describe this as a clean refusal. */
 if(!reply.dataBytes||reply.dataBytes>capacity||reply.data[reply.dataBytes-1]||
   strnlen((char *)reply.data,reply.dataBytes)!=reply.dataBytes-1){
  r415_client.poisoned=1;return -1;
 }
 memcpy(path,reply.data,reply.dataBytes);return 1;
}
static int r420_shared(const R405VfsRequest *q,unsigned action,R420SharedTransfer *out){
 if(!q||!out)return SQLITE_MISUSE;
 *out=(R420SharedTransfer){.fd=-1};
 if(!r418_operation_enter(q->connection))return SQLITE_BUSY;
 R417Reply reply;
 if(r415_exchange(R420_SHARED,q,(R408OperationTicket){0},action,NULL,0,&reply))
  return SQLITE_IOERR;
 if(reply.result==SQLITE_OK&&action==R420_SHARED_MAP){
  if(reply.observed==1&&reply.fd>=0&&reply.dataBytes==sizeof(out->identity)){
   memcpy(&out->identity,reply.data,sizeof(out->identity));out->fd=reply.fd;
  }else if(reply.observed||reply.fd>=0||reply.dataBytes){
   if(reply.fd>=0){int consumed=reply.fd;reply.fd=-1;(void)close(consumed);}
   r415_client.poisoned=1;return SQLITE_IOERR;
  }
 }else if(reply.fd>=0){
  int consumed=reply.fd;reply.fd=-1;(void)close(consumed);
  r415_client.poisoned=1;return SQLITE_IOERR;
 }
 /* An IOERR may follow a persisted offer or lock/map transition. Keep the
  * lane poisoned/retained; no retry can be presented as a clean refusal. */
 if((reply.result&255)==SQLITE_IOERR){
  r415_client.poisoned=1;return (int)reply.result;
 }
 if(!r418_operation_leave(q->connection)){
  if(out->fd>=0){int consumed=out->fd;out->fd=-1;(void)close(consumed);}
  return SQLITE_IOERR;
 }
 return (int)reply.result;
}
static int r418_observe(const R405VfsRequest *q,int *out){
 if(!out)return SQLITE_MISUSE;
 *out=0;
 if(!q||(q->operation!=R409_VFS_ACCESS&&q->operation!=R405_VFS_DELETE)||
   q->reservation.value||q->generation||
   q->maximum||q->token||q->offset||q->length)return SQLITE_MISUSE;
 if(!r418_operation_enter(q->connection))return SQLITE_BUSY;
 R417Reply reply;
 if(r415_exchange(R418_NAMESPACE_OBSERVE,q,(R408OperationTicket){0},0,NULL,0,&reply))
  return SQLITE_IOERR_ACCESS;
 if(reply.result!=SQLITE_OK){
  if(!reply.cleanup&&!r418_operation_leave(q->connection))return SQLITE_IOERR_ACCESS;
  return (int)reply.result;
 }
 if(reply.cleanup||(reply.observed!=0&&reply.observed!=1)){
  r415_client.poisoned=1;return SQLITE_IOERR_ACCESS;
 }
 if(!r418_operation_leave(q->connection))return SQLITE_IOERR_ACCESS;
 *out=(int)reply.observed;return SQLITE_OK;
}
static int r415_before(const R405VfsRequest *q,R408OperationTicket *ticket){
 if(!q||!ticket)return 0;
 *ticket=(R408OperationTicket){0};
 if(!r418_operation_enter(q->connection))return 0; /* no request/effect issued */
 R417Reply reply,*r=&reply;
 if(r415_exchange(R415_BEFORE,q,(R408OperationTicket){0},0,NULL,0,r))return -1;
 if(r->result!=SQLITE_OK){
  if(r->result==SQLITE_IOERR)return -1; /* intent may have been journaled */
  return r418_operation_leave(q->connection)?0:-1;
 }
 *ticket=(R408OperationTicket){r->ticket,q->epoch,q->namespaceId,q->generation,q->connection};
 return 1;
}
static int r415_after(const R405VfsRequest *q,R408OperationTicket t,sqlite3_file *file,int rc){
 (void)file;
 if(!q||atomic_load_explicit(&r418_client_operation,memory_order_acquire)!=q->connection)return -1;
 R417Reply reply;
 if(r415_exchange(R415_AFTER,q,t,(unsigned)rc,NULL,0,&reply))return -1;
 return reply.result==SQLITE_OK?1:0;
}
static int r415_settle(const R405VfsRequest *q,R408OperationTicket t,unsigned op,
 unsigned action,R408AuthorityDomain domain,R408CleanupObligation *cleanup){
 R417Reply reply,*r=&reply;
 if(r415_exchange(op,q,t,action,NULL,0,r))return -1;
 if(r->cleanup)*cleanup=(R408CleanupObligation){
  r->cleanup,q->epoch,q->namespaceId,q->generation,q->connection,domain};
 return r->result==SQLITE_OK?1:0;
}
static int r415_object_settle(const R405VfsRequest *q,R408StorageId id,
 R408ObjectSettlement action,R408CleanupObligation *cleanup){
 if(id.value!=q->reservation.value)return 0;
 return r415_settle(q,(R408OperationTicket){0},R415_OBJECT_SETTLE,action,R408_OBJECT,cleanup);
}
static int r415_ticket_settle(const R405VfsRequest *q,R408OperationTicket t,
 R408TicketSettlement action,R408CleanupObligation *cleanup){
 if(!q||atomic_load_explicit(&r418_client_operation,memory_order_acquire)!=q->connection)return -1;
 int settled=r415_settle(q,t,R415_TICKET_SETTLE,action,R408_OPERATION,cleanup);
 if(settled==1&&!r418_operation_leave(q->connection))return -1;
 return settled;
}
static int r415_shm_settle(const R405VfsRequest *q,R408ShmLeaseId id,
 R408ShmSettlement action,R408CleanupObligation *cleanup){
 (void)q;(void)id;(void)action;(void)cleanup;
 /* No SHM lease has been issued by this profile. Never synthesize a release.
  * iVersion=1 is advertised by the actual opaque file facade. */
 return 0;
}
static int r415_io(const R405VfsRequest *q,R408OperationTicket t,
 const void *in,unsigned inBytes,void *out,unsigned outBytes,sqlite3_int64 *observed){
 if(!q||(!in&&inBytes)||(!out&&outBytes))return SQLITE_MISUSE;
 if(atomic_load_explicit(&r418_client_operation,memory_order_acquire)!=q->connection)
  return SQLITE_IOERR;
 R417Reply reply,*r=&reply;
 if(q->operation==R409_VFS_READ||q->operation==R405_VFS_WRITE){
  int read=q->operation==R409_VFS_READ;
  if(!r416_transfer(q->offset,q->length)||
    (read?(inBytes||outBytes!=(uint64_t)q->length):
      (outBytes||inBytes!=(uint64_t)q->length)))return SQLITE_TOOBIG;
  if(read&&outBytes)memset(out,0,outBytes);
  int64_t until=r415_now();
  if(until<0||until>INT64_MAX-R415_DEADLINE_MS)return SQLITE_IOERR;
  until+=R415_DEADLINE_MS;
  sqlite3_int64 done=0;
  do{
   if(r415_now()<0||r415_now()>=until){
    r415_client.poisoned=1;return SQLITE_IOERR;
   }
   unsigned count=(unsigned)(q->length-done);
   if(count>R416_CHUNK)count=R416_CHUNK;
   R405VfsRequest chunk=*q;chunk.offset+=done;chunk.length=count;
   if(r415_exchange(R415_IO,&chunk,t,0,read||!count?NULL:(const unsigned char *)in+done,
     read?0:count,r))return SQLITE_IOERR;
   if((read&&(r->dataBytes>count||
       r->observed!=(int64_t)r->dataBytes||
       (r->result==SQLITE_OK&&r->dataBytes!=count)||
       (r->result==SQLITE_IOERR_SHORT_READ&&r->dataBytes>=count)))||
     (!read&&(r->dataBytes||r->observed<0||r->observed>(int64_t)count||
       (r->result==SQLITE_OK&&r->observed!=(int64_t)count)))){
    r415_client.poisoned=1;return SQLITE_IOERR;
   }
   if(read&&r->dataBytes)memcpy((unsigned char *)out+done,r->data,r->dataBytes);
   if(observed)*observed=r->observed;
   if(r->result!=SQLITE_OK)return (int)r->result;
   done+=count;
  }while(done<q->length);
  return SQLITE_OK;
 }
 if(inBytes>R416_CHUNK||outBytes>R416_CHUNK)return SQLITE_TOOBIG;
 if(r415_exchange(R415_IO,q,t,0,in,inBytes,r))return SQLITE_IOERR;
 if(r->dataBytes>outBytes||(r->dataBytes&&!out)){
  r415_client.poisoned=1;return SQLITE_IOERR;
 }
 if(outBytes)memset(out,0,outBytes);
 if(r->dataBytes)memcpy(out,r->data,r->dataBytes);
 if(observed)*observed=r->observed;
 return (int)r->result;
}
__attribute__((visibility("hidden"))) int rahal_guardian_transport_bind413(
 const sqlite3_api_routines *api,R413GuardianBinding *binding){
 R415Client *c=&r415_client;
 if(!api||!binding||c->bound||c->poisoned||c->channel>=0)return SQLITE_MISUSE;
 struct ucred peer; socklen_t bytes=sizeof(peer),typeBytes=sizeof(int);int type=0;
 if(getsockopt(20,SOL_SOCKET,SO_TYPE,&type,&typeBytes)||type!=SOCK_SEQPACKET||
   getsockopt(20,SOL_SOCKET,SO_PEERCRED,&peer,&bytes)||bytes!=sizeof(peer)||
   peer.pid!=getppid()||peer.uid!=geteuid()||peer.gid!=getegid())return SQLITE_AUTH;
 c->owner=getpid();c->guardian=peer.pid;c->ownerStart=r415_start(c->owner);
 c->guardianStart=r415_start(c->guardian);
 if(!c->ownerStart||!c->guardianStart)return SQLITE_AUTH;
 int enabled=1;
 if(setsockopt(20,SOL_SOCKET,SO_PASSCRED,&enabled,sizeof(enabled)))return SQLITE_AUTH;
 c->channel=20;
 R417Reply reply,*r=&reply;
 if(r415_exchange(R415_BIND,NULL,(R408OperationTicket){0},0,NULL,0,r))return SQLITE_AUTH;
 if(r->result!=SQLITE_OK)return (int)r->result;
 if(!r->namespaceId||!r->namespaceGeneration||!r->dataBytes||r->dataBytes>4096||
   r->data[r->dataBytes-1]||strnlen((char *)r->data,r->dataBytes)!=r->dataBytes-1)
  return SQLITE_AUTH; /* retain received directory FD on uncertainty */
 c->namespaceId=r->namespaceId;c->namespaceGeneration=r->namespaceGeneration;c->bound=1;
 *binding=(R413GuardianBinding){.abi=413,.bytes=sizeof(*binding),.owner=c->owner,
  .guardian=c->guardian,.ownerStart=c->ownerStart,.guardianStart=c->guardianStart,
  .namespaceGeneration=c->namespaceGeneration,.channel=20,.namespaceFd=c->root,
  .rootDev=r->rootDev,.rootIno=r->rootIno,.rootMount=r->rootMount,.engine=api,
  .host={.before=r415_before,.after=r415_after,.acquire=r415_acquire,
   .object_settle=r415_object_settle,.ticket_settle=r415_ticket_settle,
   .shm_settle=r415_shm_settle,.io=r415_io,.observe=r418_observe,
   .temporary=r420_temporary,.shared=r420_shared,
   .epoch=c->ownerStart,.namespaceId=c->namespaceId,
   .namespaceGeneration=c->namespaceGeneration}};
 memcpy(binding->host.root,r->data,r->dataBytes);
 return SQLITE_OK;
}
#endif
