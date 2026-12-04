/* Actual Guardian-side RPC service. Included by the existing parent broker,
 * not a second daemon. Physical FDs never leave this process. Source/resource,
 * metadata, provider and namespace gates are the retained production gates.
 * Finite independent references and full-range tickets with bounded chunks.
 * NULL-name ephemeral issuance uses the same issuer and durable object slots.
 * SHM, named temporary aliases and original-source admission remain incomplete.
 * DELETE uses exact last-reference local destruction; aggregate/provider
 * charge release and reusable metadata pools are deliberately separate.
 */
#ifndef RAHAL_GUARDIAN_SERVICE415
#define RAHAL_GUARDIAN_SERVICE415
#include <sqlite3.h>
#include "guardianWireA415.node.h"
#include "guardianOpsA415.node.h"
#include "guardianRangeA416.node.h"
#include "guardianLocksA416.node.h"
#include "guardianIdentityA417.node.h"
#include "guardianSessionStateA417.node.h"
#include "guardianGrantPolicyA417.node.h"
#include "sqliteFilePolicyA420.node.h"
static R415Service r417_services[R417_SESSIONS];
static R415Service *r415_active;
static uint64_t r417_session_sequence;
static uint64_t r418_ofd_sequence;
#include "guardianOwnershipA438.node.h"
static int r418_reference_snapshot(R418ReferenceImage *im){
 if(!im)return 0;
 _Static_assert(R418_SESSIONS==R417_SESSIONS&&R418_REFERENCES==R415_REFS,
  "sideband cardinality must equal actual production tables");
 for(unsigned i=0;i<R420_SHARED_OBJECTS;i++)
  im->sharedObjects[i]=r420_shared_objects[i].record;
 for(unsigned i=0;i<R417_SESSIONS;i++){
  R415Service *s=&r417_services[i];R417SessionIdentity *a=&s->identity;
  if(!a->live)continue;
  im->sessions[i]=(R418SessionRecord){.id=a->id,.actor=(uint64_t)a->actor,
   .actorStart=a->start,.guardian=(uint64_t)getpid(),.guardianStart=a->guardianStart,
   .socketDev=a->channelDev,.socketIno=a->channelIno,.sequence=s->seq,
   .namespaceId=s->bound?im->namespaceId:0,
   .namespaceGeneration=s->bound?im->namespaceGeneration:0,
   .live=1,.bound=s->bound!=0,.quarantined=s->poisoned||a->poisoned,
   .lifecycle=a->lifecycle};
  im->observations[i]=s->observation;
  for(unsigned n=0;n<R415_REFS;n++){
   R415Reference *r=&s->refs[n];R40LocalObject *o=r->object;
   if(!o)continue;
   im->sharedReferences[i][n]=r->shared;
   unsigned state=r->terminal?R418_REF_TERMINAL:
    o->state==R39_QUARANTINED||s->poisoned?R418_REF_QUARANTINED:
    r->closed?(r->ofdGeneration?R418_REF_CLOSED:R418_REF_ISSUED):
    r->fd>=0?R418_REF_OPEN:R418_REF_ISSUED;
   im->references[i][n]=(R418ReferenceRecord){.session=a->id,.connection=r->connection,
    .objectToken=o->sourceToken,.reservation=o->reservation,.generation=o->generation,
    .namespaceId=im->namespaceId,.namespaceGeneration=im->namespaceGeneration,
    .ofdGeneration=r->ofdGeneration,.fileDev=o->dev,.fileIno=o->ino,.fileMount=o->mount,
    .ticket=r->ticket,.cleanup=o->rpcCleanup,.admittedSequence=r->admitted.sequence,
    .maximum=o->maximum,.offset=r->admitted.offset,.length=r->admitted.length,
    .progress=r->progressed,.deadline=r->deadline,.observed=r->observed,
    .state=state,.openFlags=r->acquireFlags,.lock=(unsigned)r->lock,
    .operation=(unsigned)r->admitted.object,.operationFlags=r->admitted.flags,
    .operationState=r->operationState,.result=(unsigned)r->result,
    .dirty=r->dirty,.category=o->category,.afterVerified=r->afterVerified};
  }
 }
 return 1;
}
static R415Service *r417_service_adopt(int socket,pid_t actor,uint64_t start){
 R420LaunchSlot *launch=NULL;
 for(unsigned i=0;i<R420_LAUNCH_SLOTS;i++){
  R420LaunchSlot *candidate=&r420_launches[i];
  if(candidate->used&&candidate->custody.pid==actor){
   if(launch||candidate->session||candidate->actorStart||
     candidate->custody.state!=R418_LAUNCH_EXEC_CHANNEL_CLOSED||
     candidate->custody.pidfd<0)return NULL;
   launch=candidate;
  }
 }
 if(!launch||!start||r415_start(actor)!=start)return NULL;
 for(unsigned i=0;i<R417_SESSIONS;i++){
  R417SessionIdentity *s=&r417_services[i].identity;
  if(s->live&&(s->socket==socket||(s->actor==actor&&s->start==start)))return NULL;
 }
 if(r417_session_sequence==UINT64_MAX)return NULL;
 for(unsigned i=0;i<R417_SESSIONS;i++){
  R415Service *s=&r417_services[i];
  if(!s->identity.live&&r417_channel_adopt(&s->identity,socket,actor,start,++r417_session_sequence)){
   launch->actorStart=start;launch->session=s->identity.id;
   launch->custody.state=R418_LAUNCH_ACTOR_AUTHENTICATED;
   return s;
  }
 }
 return NULL;
}
static int r423_shared_note(R40LocalObject *);
static int r415_journal(R40LocalObject *o,unsigned phase){
 if(phase==R402_SYNC_COMMITTED)phase=R402_RPC_CHECKPOINT;
 return local40.durable&&local40.durable(&local40,o,phase)&&r423_shared_note(o);
}
static int r415_root_valid(void){
 return engine_root_held39()&&scratch>=0&&local40.initialized&&local40.journalReady&&
  local40.metadataReserved&&local40.namespaceEpoch==state.ownerStart&&
  bootstrap403.phase==R403_BOOT_BOUND&&r403_metadata_valid(&bootstrap403)&&
  r403_provider_valid(&bootstrap403)&&r403_directory_same(&bootstrap403.payload);
}
static int r415_root_name(char name[4096]){
 int n=snprintf(name,4096,"%s/%s",state.stage,bootstrap403.scratchLeaf);
 return n>0&&n<4096;
}
static const char *r415_leaf(const R415Frame *q){
 static char rootName[4096];
 if(q->dataBytes<4096||!r415_root_name(rootName))return NULL;
 const char *p=(const char *)q->data;size_t n=strnlen(p,4096),r=strlen(rootName);
 if(n>=4096||n<=r+1||memcmp(p,rootName,r)||p[r]!='/'||strchr(p+r+1,'/'))return NULL;
 for(size_t i=n+1;i<4096;i++)if(q->data[i])return NULL;
 return p+r+1;
}
static int r415_request_same(const R415Frame *a,const R415Frame *b){
 return a->connection==b->connection&&a->reservation==b->reservation&&
  a->generation==b->generation&&a->sourceToken==b->sourceToken&&
  a->category==b->category&&a->maximum==b->maximum&&a->object==b->object&&
  a->flags==b->flags&&a->offset==b->offset&&a->length==b->length&&
  !memcmp(a->data,b->data,4096);
}
static R415Reference *r415_reference(const R415Frame *q){
 const char *leaf=r415_leaf(q);if(!leaf)return NULL;
 for(unsigned i=0;i<R415_REFS;i++){
  R415Reference *r=&r415_active->refs[i];R40LocalObject *o=r->object;
  if(!o||r->connection!=q->connection)continue;
  if(o->reservation==q->reservation&&o->generation==q->generation&&
    o->sourceToken==q->sourceToken&&o->category==q->category&&o->maximum==q->maximum&&
    o->epoch==state.ownerStart&&o->rpcConnection&&!strcmp(o->name,leaf))
   return r;
 }
 return NULL;
}
static int r415_quarantine(R415Reference *r,uint64_t seq){
 R40LocalObject *o=r->object;
 if(!o)return 0;
 o->state=R39_QUARANTINED;
 if(!o->rpcCleanup)o->rpcCleanup=seq;
 if(r39_quarantine(&engine39,o->reservation)!=R39_OK||
   !r415_journal(o,R402_QUARANTINED))return 0;
 return 1;
}
static void r417_session_quarantine(R415Service *s){
 s->poisoned=1;s->identity.poisoned=1;
 if(s->observation.state&&s->observation.state!=R418_OBS_TERMINAL){
  s->observation.state=R418_OBS_QUARANTINED;
  s->observation.cleanup=s->seq?s->seq:UINT64_MAX;
 }
 for(unsigned i=0;i<R415_REFS;i++)if(s->refs[i].object){
  R415Reference *r=&s->refs[i];
  if(r->shared.identity.lease&&r->shared.state!=R420_MAP_TERMINAL){
   r->shared.state=R420_MAP_QUARANTINED;
   r->shared.cleanup=s->seq?s->seq:UINT64_MAX;
   for(unsigned n=0;n<R420_SHARED_OBJECTS;n++){
    R420SharedObjectRecord *o=&r420_shared_objects[n].record;
    if(o->live&&o->reservation==r->shared.identity.reservation){
     o->quarantined=1;o->cleanup=r->shared.cleanup;
     (void)r39_quarantine(&engine39,o->reservation);
    }
   }
  }
  (void)r415_quarantine(r,s->seq?s->seq:UINT64_MAX);
 }
 if(bootstrap403.references.ready&&!bootstrap403.references.uncertain)
  (void)r418_reference_commit(&bootstrap403);
 /* Never recycle channel/reference slots until actual reap, FD closure and
  * durable cleanup obligations are independently reconciled. */
}
static void r415_service_quarantine(void){
 for(unsigned i=0;i<R417_SESSIONS;i++)
  if(r417_services[i].identity.live)r417_session_quarantine(&r417_services[i]);
}
/* Necessary LOCAL evidence only. A successful reap is not an OFD/VMA/COW,
 * fork-descendant, provider or canonical-resource release acknowledgement.
 * These are the existing actual native reference records, not a new table. */
static int r417_session_local_drained(const R415Service *s){
 if(!s||s->poisoned||s->identity.poisoned||s->packet.fdCount||
   (s->identity.lifecycle&R418_CLOSE_UNCERTAIN)||
   (s->observation.state&&s->observation.state!=R418_OBS_TERMINAL))return 0;
 for(unsigned i=0;i<R415_REFS;i++){
  const R415Reference *r=&s->refs[i];
  if(!r->object)continue;
  if(!r->connection||!r->terminal||r->dirty||r->operationState||
    r->fd>=0||!r->closed||r->ticket||r->lock)return 0;
  if(r->shared.identity.lease&&(r->shared.state!=R420_MAP_TERMINAL||
    r->shared.cleanup||r->shared.pendingSequence||r->shared.reserved||
    r->shared.mapped[0]||r->shared.mapped[1]||
    r->shared.sharedLocks||r->shared.exclusiveLocks))return 0;
 }
 return 1;
}
static int r417_service_maintenance(void){
 /* Fixed table, no blocking wait and no socket-EOF-as-reap shortcut.
  * The kernel pidfd identifies our exact unreaped child even after exit.
  * Unknown object/ticket/metadata/provider obligations keep their slots. */
 int sound=1;
 for(unsigned i=0;i<R417_SESSIONS;i++){
  R415Service *s=&r417_services[i];R417SessionIdentity *a=&s->identity;
  if(!a->live||a->pidfd<0||(a->lifecycle&R418_ACTOR_REAPED))continue;
  struct pollfd p={.fd=a->pidfd,.events=POLLIN};
  int ready=poll(&p,1,0);
  if(ready<0&&errno==EINTR)continue;
  if(ready<0||(p.revents&(POLLERR|POLLNVAL))){
   r417_session_quarantine(s);sound=0;continue;
  }
  if(!ready)continue;
  if(!(p.revents&POLLIN)){r417_session_quarantine(s);sound=0;continue;}
   int drained=r417_session_local_drained(s);
  siginfo_t exited={0};
  if(waitid(P_PIDFD,(id_t)a->pidfd,&exited,WEXITED|WNOHANG)||
    exited.si_pid!=a->actor||
    (exited.si_code!=CLD_EXITED&&exited.si_code!=CLD_KILLED&&exited.si_code!=CLD_DUMPED)){
    r417_session_quarantine(s);sound=0;continue;
  }
   if(!drained||exited.si_code!=CLD_EXITED||exited.si_status)
    r417_session_quarantine(s);
   int sessionSound=1;
  a->lifecycle|=R418_ACTOR_REAPED;
  a->exitCode=exited.si_code;a->exitStatus=exited.si_status;
  /* Reconcile the launcher's separately owned pidfd after this exact
   * session's waitid consumed child exit. Never wait/reap the same PID
   * again from the launch-abort route or confuse a reused numeric PID. */
  unsigned matchingLaunch=0;
  for(unsigned n=0;n<R420_LAUNCH_SLOTS;n++){
   R420LaunchSlot *slot=&r420_launches[n];R418Launch *launch=&slot->custody;
   if(!slot->used||slot->session!=a->id)continue;
   matchingLaunch++;
   if(launch->pid!=a->actor||slot->actorStart!=a->start||
     launch->state!=R418_LAUNCH_ACTOR_AUTHENTICATED){
     launch->state=R418_LAUNCH_UNCERTAIN;sessionSound=0;continue;
   }
   int closed=r418_launch_close(&launch->pidfd)&
    r418_launch_close(&launch->statusRead)&r418_launch_close(&launch->statusWrite);
   launch->state=closed?R418_LAUNCH_REAPED:R418_LAUNCH_UNCERTAIN;
    if(!closed)sessionSound=0;
  }
   if(matchingLaunch!=1)sessionSound=0;
  /* No close retry: the consumed number can never be applied to a reused
   * descriptor. A close error remains explicitly uncertain in inventory. */
  int socket=a->socket,pidfd=a->pidfd;a->socket=a->pidfd=-1;
  if(!close(socket))a->lifecycle|=R418_SOCKET_CLOSED;
   else {a->lifecycle|=R418_CLOSE_UNCERTAIN;sessionSound=0;}
  if(!close(pidfd))a->lifecycle|=R418_PIDFD_CLOSED;
   else {a->lifecycle|=R418_CLOSE_UNCERTAIN;sessionSound=0;}
  if(bootstrap403.references.ready&&!bootstrap403.references.uncertain&&
     !r418_reference_commit(&bootstrap403)){
    bootstrap403.references.uncertain=1;sessionSound=0;
   }
   if(!sessionSound){r417_session_quarantine(s);sound=0;}
  /* Deliberately retain the session record. Exact reap is not permission
   * to discard unresolved file/mapping/actor-budget or provider holds. */
 }
 return sound;
}
static int r417_reference_moved(R415Reference *r,int *moved){
 R40LocalObject *o=r->object;
 if(!o)return SQLITE_IOERR_FSTAT;
 R408PathIdentity parent={.inode=local40.ino,.mount=local40.mount,
  .major=major(local40.dev),.minor=minor(local40.dev),.mode=S_IFDIR|0700,.uid=geteuid()};
 R408PathIdentity file={.inode=o->ino,.mount=o->mount,.major=major(o->dev),
  .minor=minor(o->dev),.mode=S_IFREG|0600,.uid=geteuid()};
 int fd=r->fd>=0?r->fd:r->closed?o->fd:-1;
 return r417_has_moved(local40.root,fd,o->name,&parent,&file,moved);
}
static int r417_operation_identity(R415Reference *r,const R415Frame *q){
 if(r->object&&local40.phases[r->object-local40.objects]==R402_LOCAL_RELEASED){
  /* An unlinked pathname is not an identity check. Only this exact
   * already-journaled DELETE may finish its retained ticket/reference. */
  return r->closed&&r->fd<0&&r->object->fd<0&&
   r->admitted.object==R405_VFS_DELETE&&q->object==R405_VFS_DELETE&&
   r->object->rpcConnection==1&&r->object->generation==q->generation&&
   r->object->reservation==q->reservation&&
   (q->op==R415_AFTER||q->op==R415_TICKET_SETTLE||q->op==R415_OBJECT_SETTLE);
 }
 if(q->object==R405_VFS_CLOSE||
   (q->object==R409_VFS_CONTROL&&q->flags==SQLITE_FCNTL_HAS_MOVED)){
  int moved=1;return r417_reference_moved(r,&moved)==SQLITE_OK;
 }
 return r40_local_identity(&local40,r->object);
}
static int r415_fd_valid(R415Reference *r){
 if(!r->object||r->fd<0||!r40_local_identity(&local40,r->object))return 0;
 struct stat s;struct statx x={0};
 return !fstat(r->fd,&s)&&S_ISREG(s.st_mode)&&s.st_nlink==1&&
  (uint64_t)s.st_dev==r->object->dev&&(uint64_t)s.st_ino==r->object->ino&&
  !syscall(SYS_statx,r->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)&&
  (x.stx_mask&STATX_MNT_ID)&&x.stx_mnt_id==r->object->mount;
}
static int r420_delete_references(const R40LocalObject *o){
 unsigned own=0;
 for(unsigned s=0;s<R417_SESSIONS;s++)
  for(unsigned n=0;n<R415_REFS;n++){
   const R415Reference *r=&r417_services[s].refs[n];
   if(r->object!=o)continue;
   if(&r417_services[s]!=r415_active||r->fd>=0||r->ticket!=o->rpcTicket||
     r->admitted.object!=R405_VFS_DELETE||r->lock||r->terminal)
    return R40_REFS_OPEN;
   own++;
  }
 /* SHM category is not admitted here. MAIN cannot disappear under another
  * database handle: all retained session refs are enumerated above. */
 return own==1&&o->rpcConnection==1?R40_REFS_NONE:R40_REFS_UNKNOWN;
}
static int r420_delete_physical(R415Reference *r,const R415Frame *q){
 R40LocalObject *o=r->object;
 if(!o||q->flags>1||r->fd>=0||o->copyInFlight||
   o->category==R39_MAIN||o->category==R39_SHM||
   o->rpcOperation!=R405_VFS_DELETE||
   r420_delete_references(o)!=R40_REFS_NONE)return SQLITE_IOERR_DELETE;
 /* Pool entries BORROW the object's base FD. Invalidate the exact retainer
  * before consuming that descriptor; never leave a stale number reusable as
  * authority. Its slot/charge remains retained, not recycled. */
 R405PoolSlot *pool=NULL;
 if(!r405_pool_root(&scratch_pool413))return SQLITE_IOERR_DELETE;
 for(unsigned i=0;i<R405_POOL_SLOTS;i++){
  R405PoolSlot *p=&scratch_pool413.slots[i];
  if(!p->state||p->objectGeneration!=o->generation)continue;
  if(pool||p->state!=R405_POOL_PINNED||p->directory||p->epoch!=o->epoch||
    p->namespaceId!=local40.namespaceId||p->generation!=local40.namespaceGeneration||
    !r40_hash(p->source)||strcmp(p->source,r403_site_hash(&r403_sites[o->category]))||
    p->fd!=o->fd||p->dev!=o->dev||p->ino!=o->ino||p->mount!=o->mount||
    p->token!=o->sourceToken||p->category!=o->category||strcmp(p->leaf,o->name))
   return SQLITE_IOERR_DELETE;
  pool=p;
 }
 if(!pool)return SQLITE_IOERR_DELETE;
 if(r420_local_release_ticket(&local40,o,r420_delete_references,r->ticket)!=R39_OK){
  pool->state=R405_POOL_QUARANTINED;
  if(o->fd<0)pool->fd=-1;
  return SQLITE_IOERR_DELETE;
 }
 pool->fd=-1;pool->state=R405_POOL_QUARANTINED; /* held until aggregate release */
 if(!r422_retired(&local40,o)){
  o->state=R39_QUARANTINED;(void)r39_quarantine(&engine39,o->reservation);
  if(local40.durable)(void)local40.durable(&local40,o,R402_QUARANTINED);
  return SQLITE_IOERR_DELETE;
 }
 r->closed=1;r->lock=SQLITE_LOCK_NONE;
 /* Local release always synchronizes its pinned directory, which is a
  * stronger durability operation than syncDir=0. No remote release claim. */
 return SQLITE_OK;
}
static int r415_physical(R415Reference *r,const R415Frame *q,R415Frame *reply){
 if(!r438_effect_reference(r415_active,r,q))return SQLITE_AUTH;
 R40LocalObject *o=r->object;
 if(q->length<0||q->offset<0||q->offset>INT64_MAX-q->length)return SQLITE_IOERR;
 /* Revalidate the real hold at the producer, not merely when its ticket was
  * admitted. Quarantine/policy changes between BEFORE and IO forbid effects. */
 if(q->object!=R405_VFS_CLOSE){
 uint64_t storage=q->object==R405_VFS_WRITE||q->object==R405_VFS_TRUNCATE||
  q->object==R405_VFS_HINT?(uint64_t)(q->offset+q->length):0;
 const R39Obligation *workspace=r39_find(&engine39,root_reservation39);
 /* File holds are storage-only. The two actual RPC frames belong to the
  * Guardian's existing fixed runtime reservation, NOT to each file payload.
  * Do not fabricate per-file memory consumption or count the frames twice. */
 if(!engine_root_held39()||!workspace||
   r39_authorize_effect(&engine39,workspace->id,workspace->object,state.ownerStart,
    R39_MAIN,2*sizeof(R415Frame),0)!=R39_OK)return SQLITE_AUTH;
 if(!o||r39_authorize_effect(&engine39,o->reservation,o->generation,o->epoch,
   o->category,0,storage)!=R39_OK)return SQLITE_AUTH;
 }
 /* CLOSE retires an already-owned descriptor using the established identity
  * and single-close checks below. Do not turn lost growth admission into a
  * new obstruction to cleanup. It releases no R39/provider capacity. */
 if(q->object==R405_VFS_DELETE)return r420_delete_physical(r,q);
 if(q->object==R405_VFS_OPEN){
  if(r->fd>=0||r->closed)return SQLITE_CANTOPEN;
  if(r418_ofd_sequence==UINT64_MAX)return SQLITE_FULL;
  int access=(int)q->flags&(SQLITE_OPEN_READONLY|SQLITE_OPEN_READWRITE);
  if(access!=SQLITE_OPEN_READONLY&&access!=SQLITE_OPEN_READWRITE)return SQLITE_CANTOPEN;
  /* A fresh open, NOT dup of the base FD: independently owned OFD locks. */
  r->ofdGeneration=++r418_ofd_sequence;
  r->fd=openat(local40.root,o->name,(access==SQLITE_OPEN_READONLY?O_RDONLY:O_RDWR)|
   O_CLOEXEC|O_NOFOLLOW|O_NONBLOCK);
  if(!r415_fd_valid(r))return SQLITE_CANTOPEN;
  reply->observed=q->flags;return SQLITE_OK;
 }
 if(q->object==R409_VFS_CONTROL&&q->flags==SQLITE_FCNTL_HAS_MOVED){
  int moved=1;int rc=r417_reference_moved(r,&moved);
  reply->observed=moved;return rc;
 }
 if(q->object==R409_VFS_ACCESS){
  R408PathIdentity parent={.inode=local40.ino,.mount=local40.mount,
   .major=major(local40.dev),.minor=minor(local40.dev),.mode=S_IFDIR|0700,.uid=geteuid()};
  int exists=0;int rc=r417_namespace_access(local40.root,o->name,(int)q->flags,
   &parent,o->maximum,&exists);
  reply->observed=exists;r->closed=1;return rc;
 }
 if(q->object==R405_VFS_CLOSE){
  int moved=1;
  if(r->fd<0||r->closed||r417_reference_moved(r,&moved)!=SQLITE_OK)return SQLITE_IOERR_CLOSE;
  int fd=r->fd;r->fd=-1;r->closed=1;
  if(close(fd))return SQLITE_IOERR_CLOSE; /* no close retry */
  r->lock=SQLITE_LOCK_NONE;return SQLITE_OK;
 }
 if(!r415_fd_valid(r))return SQLITE_IOERR;
 if(q->object==R409_VFS_READ){
  if(q->length>4096||q->dataBytes!=4096)return SQLITE_TOOBIG;
  size_t at=0;
  while(at<(size_t)q->length){
   ssize_t n=pread(r->fd,reply->data+at,(size_t)q->length-at,q->offset+(off_t)at);
   if(n<0){
    reply->observed=(int64_t)at;reply->dataBytes=(unsigned)at;return SQLITE_IOERR_READ;
   }
   if(!n)break;
   at+=(size_t)n;
  }
  reply->dataBytes=(unsigned)at;
  reply->observed=(int64_t)at;
  return at<(size_t)q->length?SQLITE_IOERR_SHORT_READ:SQLITE_OK;
 }
 if(q->object==R405_VFS_WRITE){
  if(q->length>4096||q->dataBytes!=4096+q->length||
    (uint64_t)(q->offset+q->length)>o->maximum)return SQLITE_FULL;
  size_t at=0;
  while(at<(size_t)q->length){
   ssize_t n=pwrite(r->fd,q->data+4096+at,(size_t)q->length-at,q->offset+(off_t)at);
   if(n<=0){reply->observed=(int64_t)at;return SQLITE_IOERR_WRITE;}
   at+=(size_t)n;
  }
  reply->observed=(int64_t)at;return SQLITE_OK;
 }
 if(q->object==R405_VFS_TRUNCATE)
  return (uint64_t)q->length>o->maximum?SQLITE_FULL:
   ftruncate(r->fd,q->length)?SQLITE_IOERR_TRUNCATE:SQLITE_OK;
 if(q->object==R405_VFS_SYNC){
  int mode=(int)q->flags&~SQLITE_SYNC_DATAONLY;
  if(mode!=SQLITE_SYNC_NORMAL&&mode!=SQLITE_SYNC_FULL)return SQLITE_IOERR_FSYNC;
  return (q->flags&SQLITE_SYNC_DATAONLY?fdatasync(r->fd):fsync(r->fd))?
   SQLITE_IOERR_FSYNC:SQLITE_OK;
 }
 if(q->object==R409_VFS_SIZE){
  struct stat s;if(fstat(r->fd,&s)||s.st_size<0||(uint64_t)s.st_size>o->maximum)
   return SQLITE_IOERR_FSTAT;
  reply->observed=s.st_size;return SQLITE_OK;
 }
 if(q->object==R405_VFS_LOCK||q->object==R405_VFS_UNLOCK)
  return r416_change_lock(r->fd,&r->lock,(int)q->flags,q->object==R405_VFS_UNLOCK);
 if(q->object==R409_VFS_RESERVED){
  struct flock l={.l_type=F_WRLCK,.l_whence=SEEK_SET,.l_start=0x40000001,.l_len=1};
  if(fcntl(r->fd,F_OFD_GETLK,&l))return SQLITE_IOERR_CHECKRESERVEDLOCK;
  reply->observed=r->lock>=SQLITE_LOCK_RESERVED||l.l_type!=F_UNLCK;return SQLITE_OK;
 }
 if(q->object==R409_VFS_CONTROL){
  if(q->flags==SQLITE_FCNTL_VFSNAME){
   /* The Guardian sends bytes, never a process pointer or SQLite allocation.
    * The proxy constructs char** with its actual engine API allocator. */
   static const char name[]=R405_VFS_NAME;
   memcpy(reply->data,name,sizeof(name));reply->dataBytes=sizeof(name);
   reply->observed=sizeof(name);return SQLITE_OK;
  }
  if(q->flags==SQLITE_FCNTL_LOCKSTATE){reply->observed=r->lock;return SQLITE_OK;}
  /* These are documented notifications, NOT an fsync/commit/overwrite
   * receipt. No pointer (including super-journal text) crosses the wire. */
  if(q->flags==SQLITE_FCNTL_SYNC||q->flags==SQLITE_FCNTL_COMMIT_PHASETWO||
    q->flags==SQLITE_FCNTL_OVERWRITE)return SQLITE_OK;
  /* DATA_VERSION is not invented from a local counter. */
  return SQLITE_NOTFOUND;
 }
 if(q->object==R405_VFS_HINT)return SQLITE_NOTFOUND; /* no fake preallocation */
 if(q->object==R409_VFS_SECTOR){reply->observed=4096;return SQLITE_OK;}
 if(q->object==R411_VFS_CHARACTERISTICS){reply->observed=0;return SQLITE_OK;}
 return SQLITE_NOTFOUND; /* no unsupported physical-operation bypass */
}
static int r420_issue_reference(const R415Frame *q,R40LocalObject *o,R415Frame *reply){
 if(!r438_session_role(r415_active,0)||!r438_object_hold(o))return SQLITE_AUTH;
 if(!o||o->rpcConnection>=R415_REFS*R417_SESSIONS||o->category!=q->category||
   o->sourceToken!=r403_sites[q->category].token||!r40_local_identity(&local40,o))
  return SQLITE_CANTOPEN;
 R39Obligation *held=r39_find(&engine39,o->reservation);
 if(!held||held->state!=R39_HELD||held->actorEpoch!=state.ownerStart||
   held->object!=o->generation)return SQLITE_AUTH;
 R415Reference *r=NULL;
 for(unsigned i=0;i<R415_REFS;i++){
  R415Reference *existing=&r415_active->refs[i];
  if(existing->object&&existing->connection==q->connection)return SQLITE_AUTH;
  if(!existing->object&&!r)r=existing;
 }
 if(!r)return SQLITE_FULL;
 *r=(R415Reference){.object=o,.connection=q->connection,.fd=-1,
  .acquired=R405_VFS_OPEN,.acquireFlags=q->flags};
 /* Ordinary ACCESS/DELETE retain their narrower operation capability. */
 if(q->object!=R405_VFS_OPEN)r->acquired=(unsigned)q->object;
 o->rpcConnection++;
 if(!r415_journal(o,R402_SYNC_COMMITTED)){
  (void)r415_quarantine(r,q->sequence);return SQLITE_IOERR;
 }
 reply->reservation=o->reservation;reply->generation=o->generation;
 reply->sourceToken=o->sourceToken;reply->maximum=o->maximum;reply->category=o->category;
 return SQLITE_OK;
}
static int r420_temp_acquire_service(const R415Frame *q,R415Frame *reply){
 R420FilePolicy p;
 if(!q->connection||q->category!=R39_SQLITE_TEMP||q->object!=R405_VFS_OPEN||
   !r420_file_policy(q->flags,&p)||!p.ephemeral||!p.create||p.readOnly||
   p.kind==SQLITE_OPEN_SUPER_JOURNAL|| /* multi-DB linkage not yet issued */
   q->reservation||q->generation||q->sourceToken||q->maximum||q->ticket||
   q->action||q->offset||q->length||q->observed||q->dataBytes!=4096)
  return SQLITE_AUTH;
 /* No desired path crosses this boundary. Every request byte is empty.
  * Refuse duplicate/exhausted connection capacity BEFORE creating anything. */
 for(unsigned i=0;i<4096;i++)if(q->data[i])return SQLITE_AUTH;
 unsigned available=0;
 for(unsigned i=0;i<R415_REFS;i++){
  R415Reference *r=&r415_active->refs[i];
  if(r->object&&r->connection==q->connection)return SQLITE_AUTH;
  if(!r->object)available=1;
 }
 if(!available)return SQLITE_FULL;
 /* Validate all root/output capacity BEFORE the native creator can reserve,
  * journal, create an object or issue a reference. The maximum leaf includes
  * its NUL. No later path-formatting failure may strand an issued grant. */
 char name[4096];
 if(!r415_root_name(name))return SQLITE_CANTOPEN;
 size_t n=strlen(name);
 if(n+1+sizeof(((R40LocalObject *)0)->name)>sizeof(reply->data)||
   n+1+sizeof(((R40LocalObject *)0)->name)>4096)return SQLITE_TOOBIG;
 R40LocalObject *o=NULL;
 if(engine_native_temp420(p.kind,&o)!=R39_OK)return SQLITE_IOERR;
 int rc=r420_issue_reference(q,o,reply);
 if(rc!=SQLITE_OK){
  o->state=R39_QUARANTINED;(void)r39_quarantine(&engine39,o->reservation);
  (void)r415_journal(o,R402_QUARANTINED);return SQLITE_IOERR;
 }
 size_t leaf=strnlen(o->name,sizeof(o->name));
 if(leaf==sizeof(o->name)||
   !r420_temp_kind(o->name,o->epoch,o->generation,(unsigned)(o-local40.objects))){
  /* A violated native name invariant after issue is an explicit durable
   * cleanup obligation, never a clean pre-effect refusal. */
  for(unsigned i=0;i<R415_REFS;i++){
   R415Reference *r=&r415_active->refs[i];
   if(r->object==o&&r->connection==q->connection)
    (void)r415_quarantine(r,q->sequence);
  }
  return SQLITE_IOERR;
 }
 memcpy(reply->data,name,n);reply->data[n]='/';
 memcpy(reply->data+n+1,o->name,leaf+1);reply->dataBytes=(unsigned)(n+leaf+2);
 return SQLITE_OK;
}
/* One canonical resolver shared by acquisition and namespace observation.
 * A generated temp basename is NOT authority by itself: it must still name
 * the exact Guardian-created slot/generation in this namespace. No named
 * temp create, suffix fallback or category substitution is authorized here. */
static const R403StorageSite *r421_storage_request(const char *leaf,unsigned category,
 unsigned operation){
 if(!leaf||category>=4||category==R39_SHM)return NULL;
 const R403StorageSite *site=&r403_sites[category];
 if(r403_site_request(category,site->token,leaf,strlen(leaf)+1,
   R403_SCOPE_SCRATCH,operation,1))return site;
 if(category!=R39_SQLITE_TEMP||!operation||(operation&~site->operations)||
   !r420_temp_kind(leaf,state.ownerStart,0,R40_LOCAL_SLOTS)||
   !r40_hash(r403_site_hash(site)))return NULL;
 unsigned found=0;
 for(unsigned i=0;i<R40_LOCAL_SLOTS;i++){
  const R40LocalObject *o=&local40.objects[i];
  if(o->state!=R39_HELD||o->category!=category||o->epoch!=state.ownerStart||
    o->sourceToken!=site->token||strcmp(o->name,leaf))continue;
  if(!r420_temp_kind(leaf,o->epoch,o->generation,i))return NULL;
  const R39Obligation *held=r39_find(&engine39,o->reservation);
  if(!held||held->state!=R39_HELD||held->actorEpoch!=o->epoch||
    held->object!=o->generation)return NULL;
  found++;
 }
 return found==1?site:NULL;
}
static int r415_acquire_service(const R415Frame *q,R415Frame *reply){
 const char *leaf=r415_leaf(q);
 if(!leaf||!q->connection||q->category>=4||q->category==2||
   (q->object!=R405_VFS_OPEN&&q->object!=R409_VFS_ACCESS&&q->object!=R405_VFS_DELETE)||
   q->sourceToken||q->reservation||q->generation||
   q->ticket||q->action||q->offset||q->length||q->maximum||q->observed||
   q->dataBytes!=4096)return SQLITE_AUTH;
 int probe=q->object==R409_VFS_ACCESS;
 int deleting=q->object==R405_VFS_DELETE;
 R420FilePolicy policy={0};
 if(probe){
  if(q->flags!=SQLITE_ACCESS_EXISTS&&q->flags!=SQLITE_ACCESS_READ&&
    q->flags!=SQLITE_ACCESS_READWRITE)return SQLITE_AUTH;
 }else if(deleting){
  if(q->flags>1||q->category==R39_MAIN)return SQLITE_AUTH;
 }else if(!r420_file_policy(q->flags,&policy)||policy.category!=q->category)
  return SQLITE_AUTH;
 const R403StorageSite *site=r421_storage_request(leaf,q->category,
   deleting?R403_CLEAN:probe?R403_RECOVER:R403_CREATE);
 if(!site)return SQLITE_AUTH;
 R40LocalObject *o=NULL;
 for(unsigned i=0;i<R40_LOCAL_SLOTS;i++)
  if(local40.objects[i].state==R39_HELD&&!strcmp(local40.objects[i].name,leaf))
   o=&local40.objects[i];
 /* Reopening a retained generated name cannot substitute another SQLite
  * file-kind or create a physical object under caller-chosen naming. */
 if(!probe&&!deleting&&policy.ephemeral&&(!o||
   r420_temp_kind(leaf,o->epoch,o->generation,(unsigned)(o-local40.objects))
    !=policy.kind))return SQLITE_CANTOPEN;
 if(!probe&&!deleting&&o&&policy.exclusive)return SQLITE_CANTOPEN;
 if(!probe&&!deleting&&!o&&policy.create){
  A27Message m={.owner=state.owner,.rootIno=state.ownerStart,.index=q->category,
   .offset34=site->token,.originalFd=O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC};
  snprintf(m.path,sizeof(m.path),"%s",leaf);
  /* Creation/journaling failure may have issued a retained native object.
   * Never describe that as a clean unissued allocation to the client. */
  if(engine_native_create402(&m,&o)!=R39_OK)return SQLITE_IOERR;
 }
 if(!o||o->rpcConnection>=R415_REFS*R417_SESSIONS||o->category!=q->category||o->sourceToken!=site->token||
   !r40_local_identity(&local40,o))return SQLITE_CANTOPEN;
 if(deleting&&o->rpcConnection)return SQLITE_BUSY;
 return r420_issue_reference(q,o,reply);
}
static int r415_operation_service(const R415Frame *q,R415Frame *reply){
 R415Reference *r=r415_reference(q);
 if(!r)return SQLITE_AUTH;
 R40LocalObject *o=r->object;
 if(q->dataBytes<4096||
   (q->op!=R415_IO&&q->dataBytes!=4096)||
   ((q->op==R415_BEFORE||q->op==R415_IO)&&q->action))return SQLITE_AUTH;
 if((q->op==R415_OBJECT_SETTLE&&q->action==3)||
    (q->op==R415_TICKET_SETTLE&&q->action==3)){
  if(!r415_quarantine(r,q->sequence))return SQLITE_IOERR;
  reply->cleanup=o->rpcCleanup;return SQLITE_OK;
 }
 if(o->state!=R39_HELD||!r417_operation_identity(r,q))return SQLITE_AUTH;
 if(q->op==R415_BEFORE){
  if(r->shared.pendingSequence)return SQLITE_BUSY;
  if(q->object==R405_VFS_CLOSE&&r->shared.state&&
    r->shared.state!=R420_MAP_TERMINAL)return SQLITE_IOERR_CLOSE;
  int route=r417_grant_operation(r->acquired,r->acquireFlags,r->fd,r->closed,q);
  if(route!=SQLITE_OK)return route;
  if(q->ticket||o->rpcTicket||q->dataBytes!=4096||q->offset<0||q->length<0||
    q->offset>INT64_MAX-q->length)return SQLITE_AUTH;
  if((q->object==R405_VFS_WRITE||q->object==R409_VFS_READ)&&
    !r416_transfer(q->offset,q->length))return SQLITE_TOOBIG;
  if((q->object==R405_VFS_WRITE||q->object==R405_VFS_TRUNCATE||
      q->object==R405_VFS_HINT)&&(uint64_t)(q->offset+q->length)>o->maximum)return SQLITE_FULL;
  int64_t now=r415_now();if(now<0||now>INT64_MAX-R415_DEADLINE_MS)return SQLITE_IOERR;
  r->admitted=*q;r->afterVerified=0;r->progressed=0;r->deadline=now+R415_DEADLINE_MS;
  r->ticket=q->sequence;o->rpcTicket=q->sequence;r->operationState=1;
  o->rpcOperation=(uint32_t)q->object;o->rpcState=1;
  if(q->object==R405_VFS_WRITE||q->object==R405_VFS_TRUNCATE){o->rpcDirty=1;r->dirty=1;}
  if(!r415_journal(o,R402_SYNC_COMMITTED))return SQLITE_IOERR;
  reply->ticket=o->rpcTicket;return SQLITE_OK;
 }
 if(q->op==R415_OBJECT_SETTLE){
  if(r->shared.state&&r->shared.state!=R420_MAP_TERMINAL)return SQLITE_AUTH;
  if(o->rpcTicket||r->fd>=0||(q->action!=1&&q->action!=2)||
    (q->action==2&&!r->closed))return SQLITE_AUTH;
  if(!o->rpcConnection||r->ticket)return SQLITE_AUTH;
  o->rpcConnection--;
  r->terminal=1;
  if(!r415_journal(o,R402_SYNC_COMMITTED))return SQLITE_IOERR;
  memset(r,0,sizeof(*r));return SQLITE_OK;
 }
 if(!o->rpcTicket||q->ticket!=o->rpcTicket||q->ticket!=r->ticket)
  return SQLITE_AUTH;
 R415Frame compared=*q;
 int transfer=q->object==R409_VFS_READ||q->object==R405_VFS_WRITE;
 if(q->op==R415_IO&&transfer){
  if(!r416_chunk(r->admitted.offset,r->admitted.length,r->progressed,q->offset,q->length))
   return SQLITE_AUTH;
  compared.offset=r->admitted.offset;compared.length=r->admitted.length;
 }
 if(!r415_request_same(&compared,&r->admitted))return SQLITE_AUTH;
 if(q->op==R415_IO){
  if(o->rpcState!=1||(q->object!=R405_VFS_WRITE&&q->dataBytes!=4096))
   return SQLITE_AUTH; /* no duplicate effect or ignored extra payload */
  int64_t now=r415_now();
  if(now<0||now>=r->deadline){
   (void)r415_quarantine(r,q->sequence);return SQLITE_IOERR;
  }
  errno=0;int rc=r415_physical(r,q,reply);
  if(rc==SQLITE_OK&&q->object==R405_VFS_SYNC){o->rpcDirty=0;r->dirty=0;}
  if(rc!=SQLITE_OK&&rc!=SQLITE_IOERR_SHORT_READ&&rc!=SQLITE_NOTFOUND)
   reply->systemError=(unsigned)errno;
  r->result=rc;r->observed=reply->observed;o->rpcResult=(unsigned)rc;
  o->rpcObserved=reply->observed;
  if(transfer){
   if(reply->observed<0||reply->observed>q->length){
    (void)r415_quarantine(r,q->sequence);return SQLITE_IOERR;
   }
   r->progressed+=reply->observed;
  }
  o->rpcState=transfer&&rc==SQLITE_OK&&r->progressed<r->admitted.length?1:2;
  r->operationState=o->rpcState;
  if(!r415_journal(o,R402_SYNC_COMMITTED))return SQLITE_IOERR;
  return rc;
 }
 if(q->op==R415_AFTER){
  if(q->dataBytes!=4096||o->rpcState!=2||q->action!=(unsigned)r->result)return SQLITE_AUTH;
  int observes=q->object==R409_VFS_SIZE||q->object==R409_VFS_ACCESS||q->object==R409_VFS_RESERVED||
   q->object==R409_VFS_SECTOR||q->object==R411_VFS_CHARACTERISTICS||
   (q->object==R409_VFS_CONTROL&&q->flags!=SQLITE_FCNTL_VFSNAME);
  if(observes&&q->observed!=r->observed)return SQLITE_AUTH;
  r->afterVerified=1;
  return r418_reference_commit(&bootstrap403)?SQLITE_OK:SQLITE_IOERR;
 }
 if(q->op==R415_TICKET_SETTLE){
  if(q->dataBytes!=4096||!((q->action==1&&o->rpcState==1&&!r->progressed)||
    (q->action==2&&o->rpcState==2&&r->afterVerified)))return SQLITE_AUTH;
  o->rpcTicket=0;o->rpcOperation=0;o->rpcState=0;r->ticket=0;r->operationState=0;
  return r415_journal(o,R402_SYNC_COMMITTED)?SQLITE_OK:SQLITE_IOERR;
 }
 return SQLITE_NOTFOUND;
}
static int r418_observe_service(const R415Frame *q,R415Frame *reply){
 const char *leaf=r415_leaf(q);
 int deleting=q->object==R405_VFS_DELETE;
 if(!leaf||!q->connection||q->category>=4||
   (!deleting&&q->object!=R409_VFS_ACCESS)||
   (deleting&&(q->category==R39_MAIN||q->category==R39_SHM))||
   q->sourceToken||q->reservation||q->generation||q->ticket||q->action||
   q->offset||q->length||q->maximum||q->observed||q->dataBytes!=4096||
   (deleting?q->flags>1:
    (q->flags!=SQLITE_ACCESS_EXISTS&&q->flags!=SQLITE_ACCESS_READ&&
     q->flags!=SQLITE_ACCESS_READWRITE)))return SQLITE_AUTH;
 const R403StorageSite *site=r421_storage_request(leaf,q->category,
   deleting?R403_CLEAN:R403_RECOVER);
 if(!site||strlen(leaf)>=sizeof(r415_active->observation.leaf))return SQLITE_AUTH;
 const R40FilePlan *plan=&local40.plans[q->category];
 const char *hash=r403_site_hash(site);
 if(!hash||!r40_hash(hash)||
   !plan->sourceHash||strcmp(plan->sourceHash,hash)||plan->sourceToken!=site->token||
   !plan->maximumBytes||plan->maximumBytes>INT64_MAX||
   !r39_complete_policy(&engine39)||!bootstrap403.references.ready||
   bootstrap403.references.uncertain)return SQLITE_AUTH;
 R418ObservationRecord *o=&r415_active->observation;
 if(o->state&&o->state!=R418_OBS_TERMINAL)return SQLITE_BUSY;
 /* Connection IDs are never reused in a session. A terminal observation may
  * be replaced only after a later sequence/connection; stale/replayed packets
  * have already failed the kernel-authenticated dispatcher sequence check. */
 if(o->state&&(q->connection<=o->connection||q->sequence<=o->ticket))return SQLITE_AUTH;
 for(unsigned i=0;i<R415_REFS;i++)
  if(r415_active->refs[i].object&&r415_active->refs[i].connection==q->connection)
   return SQLITE_AUTH;
 *o=(R418ObservationRecord){.session=r415_active->identity.id,.connection=q->connection,
  .ticket=q->sequence,.namespaceId=local40.namespaceId,
  .namespaceGeneration=local40.namespaceGeneration,.rootDev=local40.dev,.rootIno=local40.ino,
  .rootMount=local40.mount,.sourceToken=site->token,.maximum=plan->maximumBytes,
  .state=R418_OBS_INTENT,.category=q->category,.flags=q->flags,
  .operation=deleting?R420_OBSERVE_DELETE_PROBE:R420_OBSERVE_ACCESS};
 memcpy(o->leaf,leaf,strlen(leaf)+1);memcpy(o->siteHash,hash,65);
 if(!r418_reference_commit(&bootstrap403))return SQLITE_IOERR_ACCESS;
 R408PathIdentity parent={.inode=local40.ino,.mount=local40.mount,
  .major=major(local40.dev),.minor=minor(local40.dev),.mode=S_IFDIR|0700,.uid=geteuid()};
 int observed=0;int rc=r417_namespace_access(local40.root,leaf,
  deleting?SQLITE_ACCESS_EXISTS:(int)q->flags,
  &parent,plan->maximumBytes,&observed);
 o->result=(uint32_t)rc;o->observed=observed;
 o->state=rc==SQLITE_OK?R418_OBS_OBSERVED:R418_OBS_QUARANTINED;
 if(rc!=SQLITE_OK)o->cleanup=q->sequence;
 if(!r418_reference_commit(&bootstrap403))return SQLITE_IOERR_ACCESS;
 if(rc!=SQLITE_OK){reply->cleanup=o->cleanup;return rc;}
 o->state=R418_OBS_TERMINAL;
 if(!r418_reference_commit(&bootstrap403))return SQLITE_IOERR_ACCESS;
 reply->observed=observed;return SQLITE_OK;
}
#include "guardianSharedA420.node.h"
static int r415_service_dispatch(R415Service *s,R415Packet *packet){
 int socket=s->identity.socket;
 r415_active=s;R415Frame *q=&s->request,*reply=&s->response;
 /* Already allocated decode/callback workspace belongs to this Guardian's
  * retained runtime hold. Permit bounded release/error decoding after
  * quarantine, never fresh growth using that retained permission. */
 if(!engine_retained_workspace39(sizeof(*s))){s->poisoned=1;return 0;}
 if(!r415_decode(packet,q)||q->kind!=R415_REQUEST||packet->fdCount||
   q->result||q->systemError||q->rootDev||q->rootIno||q->rootMount||q->capabilities||q->cleanup||
    !r417_packet_actor(&s->identity,packet,q,s->seq)||!r438_session_role(s,0)||s->poisoned){
  r417_session_quarantine(s);return -1;
 }
 s->seq=q->sequence;
 r415_frame(reply,q->op,q->sequence);reply->kind=R415_REPLY;
 reply->owner=q->owner;reply->ownerStart=q->ownerStart;
 reply->guardian=q->guardian;reply->guardianStart=q->guardianStart;
 reply->connection=q->connection;reply->category=q->category;
 reply->action=q->action;reply->flags=q->flags;reply->object=q->object;
 reply->generation=q->generation;reply->sourceToken=q->sourceToken;
 reply->reservation=q->reservation;reply->ticket=q->ticket;
 reply->offset=q->offset;reply->length=q->length;reply->maximum=q->maximum;
 reply->namespaceId=local40.namespaceId;reply->namespaceGeneration=local40.namespaceGeneration;
 reply->result=SQLITE_AUTH;int right=-1;
 if(r415_root_valid()){
  if(q->op==R415_BIND&&!s->bound&&!q->namespaceId&&!q->namespaceGeneration&&
    !q->dataBytes&&!q->object&&!q->ticket&&!q->reservation&&!q->connection&&
    !q->category&&!q->action&&!q->flags&&!q->generation&&!q->sourceToken&&
    !q->offset&&!q->length&&!q->maximum&&!q->observed){
   char name[4096];
   if(r415_root_name(name)){
    reply->result=SQLITE_OK;reply->rootDev=local40.dev;reply->rootIno=local40.ino;
    reply->rootMount=local40.mount;reply->fdCount=1;reply->fdPurpose=R415_NAMESPACE_FD;
    reply->dataBytes=(unsigned)strlen(name)+1;memcpy(reply->data,name,reply->dataBytes);
    right=local40.root;s->bound=1;
    if(!r418_reference_commit(&bootstrap403)){
     reply->result=SQLITE_IOERR;reply->fdCount=0;reply->fdPurpose=R415_NO_FD;
     reply->rootDev=reply->rootIno=reply->rootMount=0;reply->dataBytes=0;right=-1;
    }
   }
  }else if(s->bound&&q->namespaceId==local40.namespaceId&&
    q->namespaceGeneration==local40.namespaceGeneration){
   reply->result=q->op==R420_SHARED?r420_shared_service(q,reply,&right):
    q->op==R420_TEMP_ACQUIRE?r420_temp_acquire_service(q,reply):
    q->op==R418_NAMESPACE_OBSERVE?r418_observe_service(q,reply):
    q->op==R415_ACQUIRE?r415_acquire_service(q,reply):
    r415_operation_service(q,reply);
  }
 }
 reply->bytes=R415_HEADER+reply->dataBytes;
 if(r415_send(socket,reply,right,r415_now()+R415_DEADLINE_MS)){
  r417_session_quarantine(s);return -1;
 }
 dprintf(1,"{\"event\":\"guardian-rpc415\",\"session\":%llu,\"actor\":%u,\"sequence\":%llu,\"op\":%u,\"operation\":%llu,\"result\":%u,\"fdsOut\":%u}\n",
  (unsigned long long)s->identity.id,q->owner,(unsigned long long)q->sequence,
  q->op,(unsigned long long)q->object,reply->result,reply->fdCount);
 return 0;
}
#endif
