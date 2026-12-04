/* Actual Guardian-side RPC service. Included by the existing parent broker,
 * not a second daemon. Physical FDs never leave this process. Source/resource,
 * metadata, provider and namespace gates are the retained production gates.
 * Finite independent references and full-range tickets with bounded chunks.
 * SHM, temp classes, original-source admission and destructive cleanup are NOT
 * falsely advertised by this subset. They still block U2 completion.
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
static R415Service r417_services[R417_SESSIONS];
static R415Service *r415_active;
static uint64_t r417_session_sequence;
static uint64_t r418_ofd_sequence;
static int r418_reference_snapshot(R418ReferenceImage *im){
 if(!im)return 0;
 _Static_assert(R418_SESSIONS==R417_SESSIONS&&R418_REFERENCES==R415_REFS,
  "sideband cardinality must equal actual production tables");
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
 for(unsigned i=0;i<R417_SESSIONS;i++){
  R417SessionIdentity *s=&r417_services[i].identity;
  if(s->live&&(s->socket==socket||(s->actor==actor&&s->start==start)))return NULL;
 }
 if(r417_session_sequence==UINT64_MAX)return NULL;
 for(unsigned i=0;i<R417_SESSIONS;i++){
  R415Service *s=&r417_services[i];
  if(!s->identity.live&&r417_channel_adopt(&s->identity,socket,actor,start,++r417_session_sequence))
   return s;
 }
 return NULL;
}
static int r415_journal(R40LocalObject *o,unsigned phase){
 if(phase==R402_SYNC_COMMITTED)phase=R402_RPC_CHECKPOINT;
 return local40.durable&&local40.durable(&local40,o,phase);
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
 for(unsigned i=0;i<R415_REFS;i++)if(s->refs[i].object)
  (void)r415_quarantine(&s->refs[i],s->seq?s->seq:UINT64_MAX);
 if(bootstrap403.references.ready&&!bootstrap403.references.uncertain)
  (void)r418_reference_commit(&bootstrap403);
 /* Never recycle channel/reference slots until actual reap, FD closure and
  * durable cleanup obligations are independently reconciled. */
}
static void r415_service_quarantine(void){
 for(unsigned i=0;i<R417_SESSIONS;i++)
  if(r417_services[i].identity.live)r417_session_quarantine(&r417_services[i]);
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
  r417_session_quarantine(s);
  siginfo_t exited={0};
  if(waitid(P_PIDFD,(id_t)a->pidfd,&exited,WEXITED|WNOHANG)||
    exited.si_pid!=a->actor||
    (exited.si_code!=CLD_EXITED&&exited.si_code!=CLD_KILLED&&exited.si_code!=CLD_DUMPED)){
   sound=0;continue;
  }
  a->lifecycle|=R418_ACTOR_REAPED;
  a->exitCode=exited.si_code;a->exitStatus=exited.si_status;
  /* No close retry: the consumed number can never be applied to a reused
   * descriptor. A close error remains explicitly uncertain in inventory. */
  int socket=a->socket,pidfd=a->pidfd;a->socket=a->pidfd=-1;
  if(!close(socket))a->lifecycle|=R418_SOCKET_CLOSED;
  else {a->lifecycle|=R418_CLOSE_UNCERTAIN;sound=0;}
  if(!close(pidfd))a->lifecycle|=R418_PIDFD_CLOSED;
  else {a->lifecycle|=R418_CLOSE_UNCERTAIN;sound=0;}
  if(bootstrap403.references.ready&&!bootstrap403.references.uncertain&&
    !r418_reference_commit(&bootstrap403))sound=0;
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
static int r415_physical(R415Reference *r,const R415Frame *q,R415Frame *reply){
 R40LocalObject *o=r->object;
 if(q->length<0||q->offset<0||q->offset>INT64_MAX-q->length)return SQLITE_IOERR;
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
 return SQLITE_NOTFOUND; /* no destructive cleanup or SHM bypass */
}
static int r415_acquire_service(const R415Frame *q,R415Frame *reply){
 const char *leaf=r415_leaf(q);
 if(!leaf||!q->connection||q->category>=4||q->category==2||
   (q->object!=R405_VFS_OPEN&&q->object!=R409_VFS_ACCESS)||
   q->sourceToken||q->reservation||q->generation||
   q->ticket||q->action||q->offset||q->length||q->maximum||q->observed||
   q->dataBytes!=4096)return SQLITE_AUTH;
 int probe=q->object==R409_VFS_ACCESS;
 const uint32_t kind=q->category==R39_MAIN?SQLITE_OPEN_MAIN_DB:
   q->category==R39_WAL?SQLITE_OPEN_WAL:SQLITE_OPEN_MAIN_JOURNAL;
 const uint32_t allowed=kind|SQLITE_OPEN_READONLY|SQLITE_OPEN_READWRITE|
   SQLITE_OPEN_CREATE|SQLITE_OPEN_EXCLUSIVE|SQLITE_OPEN_URI|SQLITE_OPEN_NOFOLLOW;
 unsigned access=q->flags&(SQLITE_OPEN_READONLY|SQLITE_OPEN_READWRITE);
 if(probe){
  if(q->flags!=SQLITE_ACCESS_EXISTS&&q->flags!=SQLITE_ACCESS_READ&&
    q->flags!=SQLITE_ACCESS_READWRITE)return SQLITE_AUTH;
 }else if((q->flags&~allowed)||!(q->flags&kind)||
   (access!=SQLITE_OPEN_READONLY&&access!=SQLITE_OPEN_READWRITE)||
   ((q->flags&SQLITE_OPEN_CREATE)&&access!=SQLITE_OPEN_READWRITE)||
   ((q->flags&SQLITE_OPEN_EXCLUSIVE)&&!(q->flags&SQLITE_OPEN_CREATE)))return SQLITE_AUTH;
 const R403StorageSite *site=&r403_sites[q->category];
 if(!r403_site_request(q->category,site->token,leaf,strlen(leaf)+1,
   R403_SCOPE_SCRATCH,R403_CREATE,1))return SQLITE_AUTH;
 R40LocalObject *o=NULL;
 for(unsigned i=0;i<R40_LOCAL_SLOTS;i++)
  if(local40.objects[i].state==R39_HELD&&!strcmp(local40.objects[i].name,leaf))
   o=&local40.objects[i];
 if(!probe&&o&&(q->flags&SQLITE_OPEN_EXCLUSIVE))return SQLITE_CANTOPEN;
 if(!probe&&!o&&(q->flags&SQLITE_OPEN_CREATE)){
  A27Message m={.owner=state.owner,.rootIno=state.ownerStart,.index=q->category,
   .offset34=site->token,.originalFd=O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC};
  snprintf(m.path,sizeof(m.path),"%s",leaf);
  /* Creation/journaling failure may have issued a retained native object.
   * Never describe that as a clean unissued allocation to the client. */
  if(engine_native_create402(&m,&o)!=R39_OK)return SQLITE_IOERR;
 }
 if(!o||o->rpcConnection>=R415_REFS*R417_SESSIONS||o->category!=q->category||o->sourceToken!=site->token||
   !r40_local_identity(&local40,o))return SQLITE_CANTOPEN;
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
  .acquired=(unsigned)q->object,.acquireFlags=q->flags};
 /* Durable field now holds the number of independently opened references,
  * not one chosen connection ID. Runtime reference IDs remain private.
  * Recovery quarantines all nonzero ownership under either interpretation. */
 o->rpcConnection++;
 if(!r415_journal(o,R402_SYNC_COMMITTED)){
  (void)r415_quarantine(r,q->sequence);return SQLITE_IOERR;
 }
 reply->reservation=o->reservation;reply->generation=o->generation;
 reply->sourceToken=o->sourceToken;reply->maximum=o->maximum;reply->category=o->category;
 return SQLITE_OK;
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
 if(!leaf||!q->connection||q->category>=4||q->object!=R409_VFS_ACCESS||
   q->sourceToken||q->reservation||q->generation||q->ticket||q->action||
   q->offset||q->length||q->maximum||q->observed||q->dataBytes!=4096||
   (q->flags!=SQLITE_ACCESS_EXISTS&&q->flags!=SQLITE_ACCESS_READ&&
    q->flags!=SQLITE_ACCESS_READWRITE))return SQLITE_AUTH;
 const R403StorageSite *site=&r403_sites[q->category];
 const R40FilePlan *plan=&local40.plans[q->category];
 const char *hash=r403_site_hash(site);
 if(!r403_site_request(q->category,site->token,leaf,strlen(leaf)+1,
     R403_SCOPE_SCRATCH,R403_RECOVER,1)||!hash||!r40_hash(hash)||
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
  .state=R418_OBS_INTENT,.category=q->category,.flags=q->flags};
 if(strlen(leaf)>=sizeof(o->leaf))return SQLITE_AUTH;
 memcpy(o->leaf,leaf,strlen(leaf)+1);memcpy(o->siteHash,hash,65);
 if(!r418_reference_commit(&bootstrap403))return SQLITE_IOERR_ACCESS;
 R408PathIdentity parent={.inode=local40.ino,.mount=local40.mount,
  .major=major(local40.dev),.minor=minor(local40.dev),.mode=S_IFDIR|0700,.uid=geteuid()};
 int observed=0;int rc=r417_namespace_access(local40.root,leaf,(int)q->flags,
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
static int r415_service_dispatch(R415Service *s,R415Packet *packet){
 int socket=s->identity.socket;
 r415_active=s;R415Frame *q=&s->request,*reply=&s->response;
 if(!r415_decode(packet,q)||q->kind!=R415_REQUEST||packet->fdCount||
   q->result||q->systemError||q->rootDev||q->rootIno||q->rootMount||q->capabilities||q->cleanup||
   !r417_packet_actor(&s->identity,packet,q,s->seq)||s->poisoned){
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
   reply->result=q->op==R418_NAMESPACE_OBSERVE?r418_observe_service(q,reply):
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
