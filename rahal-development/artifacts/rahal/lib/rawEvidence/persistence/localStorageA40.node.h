/* Ten-category guest namespace/extent mechanism. One R39 byte issuer.
 * Not a SQLite VFS and not proof of the outer provider or metadata allocator.
 * Only native source-site plans can reach this header; no exported JS handle. */
#ifndef RAHAL_LOCAL_STORAGE40
#define RAHAL_LOCAL_STORAGE40
#include "scratchReservationA39.node.h"
#include "resourceEnvelopeA40.node.h"
#include "storageSitesA403.node.h"
#include "guardianOpsA415.node.h"
#include "sqliteFilePolicyA420.node.h"
#include "inspectionPathA408.node.h"
#include <stddef.h>
#include <sys/vfs.h>
#define R40_LOCAL_SLOTS 64
enum {R40_LOCAL_UNKNOWN,R40_LOCAL_PARTIAL,R40_LOCAL_RESERVED,R40_LOCAL_RELEASED};
enum {R40_REFS_UNKNOWN,R40_REFS_OPEN,R40_REFS_NONE};
typedef struct {
  uint64_t sourceToken,maximumBytes,maximumObjects;
  uint64_t metadataBytes,inodes,directoryEntries;
  uint64_t providerCow,providerSnapshots,providerReplication;
  unsigned dimensionEvidence;
  unsigned category,evidence; /* R40_ALL, including callsite hash/destructor */
  const char *sourceHash;
  const char *leaf; /* native fixed source-site name, never a caller pathname */
} R40FilePlan;
typedef struct {
  uint64_t reservation,sourceToken,generation,epoch,dev,ino,mount,maximum,rounded;
  uint64_t plannedOffset,plannedLength,copiedBytes;unsigned copyInFlight;
  int fd;unsigned category,state;char name[80];
  /* Durable synchronous RPC ownership. A416 interprets rpcConnection as
   * retained reference COUNT. Each runtime reference has its own fresh OFD
   * and ticket ID; one in-flight operation/object is journaled at a time.
   * Recovery never reconstitutes authority from this field under either
   * the older single-ID or newer count interpretation. */
  uint64_t rpcConnection,rpcTicket,rpcCleanup;
  uint32_t rpcOperation,rpcState,rpcResult,rpcDirty;
  int64_t rpcObserved;
} R40LocalObject;
typedef struct R40Local R40Local;
enum {R402_EMPTY,R402_INTENT,R402_OBJECT_CREATED,R402_LOCAL_RESERVED,
  R402_IDENTITY_VERIFIED,R402_MATERIALIZED,R402_SYNC_COMMITTED,R402_CLEANUP_INTENT,
  R402_LOCAL_RELEASED,R402_PROVIDER_RELEASED,R402_FINAL_RELEASED,R402_QUARANTINED,
  R402_RPC_CHECKPOINT /* journal event only, never a lifecycle phase */};
struct R40Local {
  R39Ledger *issuer;int root;uint64_t dev,ino,mount,sequence;int64_t filesystemType;
  R40FilePlan plans[R39_CATEGORIES];R40LocalObject objects[R40_LOCAL_SLOTS];
  unsigned initialized,metadataReserved;
  unsigned phases[R40_LOCAL_SLOTS],journalReady;
  int journalFds[2];uint64_t journalReservations[2],journalEpoch,journalSequence;
  /* A403: the journal may live in the pinned staging directory. Its storage
   * identity is NOT this namespace directory's identity. Only the native
   * bootstrap binder populates this context and namespace generation. */
  void *journalContext;
  uint64_t namespaceId,namespaceGeneration,namespaceEpoch;
  int (*durable)(R40Local *,R40LocalObject *,unsigned);
  /* Volatile custody only, NOT a frozen journal representation. Source
   * controls borrow their root; local_init owns its duplicated namespace FD. */
  unsigned rootOwned,rootUncertain;
  int previousRoot;
  uint64_t previousRootDev,previousRootIno,previousRootMount;
};
typedef int (*R40ReferenceAuthority)(const R40LocalObject *object);
/* Volatile operation view ONLY: no second issuer/ledger or persisted layout.
 * Journal sequence/phases may advance, but their authority may not change. */
typedef struct {
 R39Ledger *issuer;void *context;
 uint64_t namespaceId,generation,epoch,journalEpoch,reservations[2],dev,ino,mount;
 int root,fds[2];unsigned initialized,metadataReserved,journalReady,rootOwned;
 R40FilePlan plans[R39_CATEGORIES];
 int (*durable)(R40Local *,R40LocalObject *,unsigned);
} R40OperationContext;
static inline R40OperationContext r40_operation_context(const R40Local *l){
 R40OperationContext c={.issuer=l->issuer,.context=l->journalContext,
  .namespaceId=l->namespaceId,.generation=l->namespaceGeneration,.epoch=l->namespaceEpoch,
  .journalEpoch=l->journalEpoch,.dev=l->dev,.ino=l->ino,.mount=l->mount,.root=l->root,
  .initialized=l->initialized,.metadataReserved=l->metadataReserved,
  .journalReady=l->journalReady,.rootOwned=l->rootOwned,.durable=l->durable};
 memcpy(c.fds,l->journalFds,sizeof(c.fds));memcpy(c.reservations,l->journalReservations,sizeof(c.reservations));
 memcpy(c.plans,l->plans,sizeof(c.plans));
 return c;
}
static inline int r40_same_operation_context(const R40Local *l,const R40OperationContext *c){
 return !l->rootUncertain&&l->issuer==c->issuer&&l->journalContext==c->context&&
  l->namespaceId==c->namespaceId&&l->namespaceGeneration==c->generation&&l->namespaceEpoch==c->epoch&&
  l->journalEpoch==c->journalEpoch&&l->dev==c->dev&&l->ino==c->ino&&l->mount==c->mount&&l->root==c->root&&
  l->initialized==c->initialized&&l->metadataReserved==c->metadataReserved&&
  l->journalReady==c->journalReady&&l->rootOwned==c->rootOwned&&l->durable==c->durable&&
  !memcmp(c->fds,l->journalFds,sizeof(c->fds))&&!memcmp(c->reservations,l->journalReservations,sizeof(c->reservations))&&
  !memcmp(c->plans,l->plans,sizeof(c->plans));
}
static inline void r40_uncertain_operation_context(R40Local *l,const R40OperationContext *c){
 if(!l->rootUncertain){
  l->previousRoot=c->root;l->previousRootDev=c->dev;l->previousRootIno=c->ino;l->previousRootMount=c->mount;
 }
 l->rootUncertain=1;
}
static inline int r40_local_init(R40Local *l,R39Ledger *issuer,int dir,const R40FilePlan plans[10]){
  /* The real Scratch binder is one-shot. A repeated initialization must not
   * memset away its root FD, live objects, namespace or outstanding charges.
   * Null arguments also refuse before touching caller-owned state. */
  if(!l||!plans||l->initialized)return R39_BAD_STATE;
  memset(l,0,sizeof(*l));l->root=l->previousRoot=-1;l->journalFds[0]=l->journalFds[1]=-1;
  struct stat st;struct statx x={0};struct statfs fs;
  if(!r39_owner(issuer)||fstat(dir,&st)||!S_ISDIR(st.st_mode)||st.st_uid!=geteuid()||
    (st.st_mode&0777)!=0700||fstatfs(dir,&fs)||
    syscall(SYS_statx,dir,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
    !(x.stx_mask&STATX_MNT_ID))return R39_BAD_STATE;
  for(unsigned i=0;i<10;i++){
    if(plans[i].category!=i)return R39_BAD_STATE;
    /* UNKNOWN plans are retained and will refuse their category before create. */
    l->plans[i]=plans[i];
  }
  int held=fcntl(dir,F_DUPFD_CLOEXEC,3);if(held<0)return R39_BAD_STATE;
  l->issuer=issuer;l->root=held;l->dev=st.st_dev;l->ino=st.st_ino;l->mount=x.stx_mnt_id;
  l->filesystemType=fs.f_type;l->initialized=l->rootOwned=1;return R39_OK;
}
/* One retained semantic parent-identity observation, reused by creation,
 * object verification and release-only namespace retirement. */
static inline int r40_parent_identity(const R40Local *l){
  struct statx dir={0};
  return l&&!l->rootUncertain&&
    !syscall(SYS_statx,l->root,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_BASIC_STATS|STATX_MNT_ID,&dir)&&
    (dir.stx_mask&STATX_MNT_ID)&&S_ISDIR(dir.stx_mode)&&dir.stx_uid==geteuid()&&
    dir.stx_mnt_id==l->mount&&dir.stx_ino==l->ino&&
    makedev(dir.stx_dev_major,dir.stx_dev_minor)==l->dev;
}
static inline int r40_local_identity(R40Local *l,R40LocalObject *o){
  R408PathIdentity physical;
  if(!l||!o||!memchr(o->name,0,sizeof(o->name))||!o->name[0]||strchr(o->name,'/')||
    r408_source_at(o->fd,l->root,o->name,&physical)||
    physical.inode!=o->ino||physical.mount!=o->mount||physical.nlink!=1)return 0;
  struct stat st;struct statx x={0};
  return !fstat(o->fd,&st)&&S_ISREG(st.st_mode)&&st.st_uid==geteuid()&&st.st_nlink==1&&
    st.st_dev==o->dev&&st.st_ino==o->ino&&st.st_size>=0&&(uint64_t)st.st_size<=o->maximum&&
    !syscall(SYS_statx,o->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)&&
    (x.stx_mask&STATX_MNT_ID)&&x.stx_mnt_id==o->mount&&
    r40_parent_identity(l);
}
/* Fixed-size native slots bound inodes/entries actually created here. Plans
 * alone do not physically reserve future namespace or metadata allocator
 * capacity. Both metadataReserved and full local status remain PARTIAL. */
static inline int r420_local_create_kind(R40Local *l,unsigned category,uint64_t sourceToken,
  uint64_t epoch,R40LocalObject **result,unsigned temporaryKind){
  if(!l||!l->initialized||l->rootUncertain||!r39_owner(l->issuer)||category>=10||!epoch||!result)return R39_BAD_STATE;
  if(!l->journalReady||!l->durable||l->journalEpoch!=epoch||!l->metadataReserved)
    return R39_CAPACITY_UNKNOWN;
  const R40FilePlan *plan=&l->plans[category];
  if(plan->category!=category)return R39_BAD_STATE;
  size_t leafBytes=plan->leaf?strnlen(plan->leaf,sizeof(l->objects[0].name)):0;
  if(plan->leaf&&leafBytes==sizeof(l->objects[0].name))return R39_BAD_STATE;
  R420FilePolicy temporaryPolicy={0};
  if(temporaryKind&&(category!=R39_SQLITE_TEMP||
    !r420_file_policy(temporaryKind|SQLITE_OPEN_READWRITE|SQLITE_OPEN_CREATE|
      SQLITE_OPEN_DELETEONCLOSE,&temporaryPolicy)||!temporaryPolicy.ephemeral))
    return R39_BAD_STATE;
  /* Re-derive the canonical site inside the mutation boundary, including
   * internal callers. A correct category/token with a substituted native
   * plan hash or leaf must not reserve, journal, create or truncate. */
  const R403StorageSite *site=plan->leaf?
    r403_site_request(category,sourceToken,plan->leaf,leafBytes+1,
      R403_SCOPE_SCRATCH,R403_CREATE,0):
    r408_dynamic_site(category,sourceToken,R403_SCOPE_SCRATCH,R403_CREATE);
  if(!site||!plan->sourceHash||strcmp(plan->sourceHash,r403_site_hash(site))||
    !l->namespaceId||!l->namespaceGeneration||l->namespaceEpoch!=epoch)return R39_BAD_STATE;
  if(!sourceToken||sourceToken!=plan->sourceToken||plan->evidence!=R40_ALL||
    plan->dimensionEvidence!=R40_ALL||!plan->metadataBytes||!plan->inodes||!plan->directoryEntries||
    !plan->providerCow||!plan->providerSnapshots||!plan->providerReplication||
    !r40_hash(plan->sourceHash)||!plan->maximumObjects||!plan->maximumBytes)return R39_CAPACITY_UNKNOWN;
  /* Validate static/dynamic cardinality BEFORE consuming a generation or
   * issuing a reservation. Invalid native plans have no partial effects. */
  if(plan->maximumObjects>R40_LOCAL_SLOTS||
    (!temporaryKind&&plan->leaf&&plan->maximumObjects!=1))
    return R39_BAD_STATE;
   const R40OperationContext context=r40_operation_context(l);
   unsigned slot=R40_LOCAL_SLOTS;uint64_t count=0;
  for(unsigned i=0;i<R40_LOCAL_SLOTS;i++){
    R40LocalObject *o=&l->objects[i];
    if(o->state==R39_HELD||o->state==R39_QUARANTINED){if(o->category==category)count++;}
    else if(!o->state&&slot==R40_LOCAL_SLOTS)slot=i;
  }
  if(slot==R40_LOCAL_SLOTS||count>=plan->maximumObjects||l->sequence==UINT64_MAX)return R39_EXHAUSTED;
  struct statvfs fs;uint64_t rounded;
  if(fstatvfs(l->root,&fs)||(fs.f_flag&ST_RDONLY)||
    !r39_round(plan->maximumBytes,fs.f_frsize,&rounded)||rounded>INT64_MAX)return R39_BAD_STATE;
  uint64_t request[R39_DOMAINS][R39_CATEGORIES]={{0}},id=0;
  if(!r40_add(rounded,plan->metadataBytes,&request[R39_STORAGE][category]))return R39_OVER_LIMIT;
  uint64_t object=++l->sequence;
  int rc=r39_reserve(l->issuer,object,epoch,request,&id);if(rc)return rc;
  R40LocalObject *o=&l->objects[slot];memset(o,0,sizeof(*o));
  *o=(R40LocalObject){.reservation=id,.sourceToken=sourceToken,.generation=object,.epoch=epoch,
    .maximum=plan->maximumBytes,.rounded=rounded,.fd=-1,.category=category,.state=R39_HELD};
  if(temporaryKind){
    if(!r420_temp_leaf(o->name,sizeof(o->name),epoch,object,slot,temporaryKind))
      goto uncertain;
  }else if(plan->leaf){
    if(plan->maximumObjects!=1||!plan->leaf[0]||strchr(plan->leaf,'/')||
      !strcmp(plan->leaf,".")||!strcmp(plan->leaf,"..")||
      snprintf(o->name,sizeof(o->name),"%s",plan->leaf)>=(int)sizeof(o->name))goto uncertain;
  }else if(!r408_dynamic_leaf(o->name,sizeof(o->name),site,epoch,object,slot,R40_LOCAL_SLOTS))
    goto uncertain;
  /* The native obligation and full namespace intent are durable BEFORE
   * O_CREAT. No ACK or application FD escapes an unjournaled transaction. */
  char effectName[sizeof(o->name)];memcpy(effectName,o->name,sizeof(effectName));
  const R40LocalObject intended=*o;const R40FilePlan intendedPlan=*plan;
  const int intendedRoot=l->root;
  const unsigned intendedRootOwned=l->rootOwned;
  const uint64_t rootDev=l->dev,rootIno=l->ino,rootMount=l->mount;
  if(!l->durable(l,o,R402_INTENT))goto uncertain;
   if(!r40_same_operation_context(l,&context)||l->rootOwned!=intendedRootOwned||
    l->root!=intendedRoot||l->dev!=rootDev||l->ino!=rootIno||l->mount!=rootMount){
    l->rootUncertain=1;l->previousRoot=intendedRoot;
    l->previousRootDev=rootDev;l->previousRootIno=rootIno;l->previousRootMount=rootMount;
    goto uncertain;
  }
  if(!r40_parent_identity(l)){
    l->rootUncertain=1;l->previousRoot=intendedRoot;
    l->previousRootDev=rootDev;l->previousRootIno=rootIno;l->previousRootMount=rootMount;
    goto uncertain;
  }
  if(memcmp(&intended,o,sizeof(intended))||memcmp(&intendedPlan,plan,sizeof(intendedPlan))||
    l->root!=intendedRoot||l->dev!=rootDev||l->ino!=rootIno||l->mount!=rootMount||
    o->state!=R39_HELD||o->reservation!=id||o->generation!=object||o->epoch!=epoch||
    o->category!=category||o->sourceToken!=sourceToken||memcmp(effectName,o->name,sizeof(effectName))||
    r39_authorize_effect(l->issuer,id,object,epoch,category,0,
    request[R39_STORAGE][category])!=R39_OK)goto uncertain;
  o->fd=openat(l->root,o->name,O_RDWR|O_CREAT|O_EXCL|O_CLOEXEC|O_NOFOLLOW,0600);
  struct stat st;struct statx x={0};
  if(o->fd<0||fstat(o->fd,&st)||!S_ISREG(st.st_mode)||st.st_size||st.st_nlink!=1||
    st.st_uid!=geteuid()||st.st_dev!=l->dev||
    syscall(SYS_statx,o->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
    !(x.stx_mask&STATX_MNT_ID)||x.stx_mnt_id!=l->mount)goto uncertain;
  o->dev=st.st_dev;o->ino=st.st_ino;o->mount=x.stx_mnt_id;
  const R40LocalObject created=*o;const int createdRoot=l->root;
  if(!l->durable(l,o,R402_OBJECT_CREATED))goto uncertain;
  /* The durable callback may quarantine or change admission. Reservation at
   * ticket issue is not continuing permission for physical preallocation. */
   if(!r40_same_operation_context(l,&context)||l->rootOwned!=intendedRootOwned||
    memcmp(&created,o,sizeof(created))||l->root!=createdRoot||!r40_local_identity(l,o)||
    o->state!=R39_HELD||o->reservation!=id||o->generation!=object||o->epoch!=epoch||
    o->category!=category||o->sourceToken!=sourceToken||memcmp(effectName,o->name,sizeof(effectName))||
    r39_authorize_effect(l->issuer,id,object,epoch,category,0,
    request[R39_STORAGE][category])!=R39_OK)goto uncertain;
  if(fallocate(o->fd,FALLOC_FL_KEEP_SIZE,0,(off_t)rounded)||!r40_local_identity(l,o)||
    fstat(o->fd,&st)||st.st_blocks<0||(uint64_t)st.st_blocks<rounded/512+(rounded%512!=0)||
     fsync(o->fd)||fsync(l->root)||!context.durable(l,o,R402_LOCAL_RESERVED)||
     !r40_same_operation_context(l,&context)||memcmp(&created,o,sizeof(created))||
     memcmp(&intendedPlan,plan,sizeof(intendedPlan))||
     !context.durable(l,o,R402_IDENTITY_VERIFIED)||
     !r40_same_operation_context(l,&context)||memcmp(&created,o,sizeof(created))||
     memcmp(&intendedPlan,plan,sizeof(intendedPlan)))goto uncertain;
  *result=o;return R39_OK;
uncertain:
   o->state=R39_QUARANTINED;(void)r39_quarantine(context.issuer,id);
   if(context.durable&&r40_same_operation_context(l,&context))(void)context.durable(l,o,R402_QUARANTINED);
   if(!r40_same_operation_context(l,&context))r40_uncertain_operation_context(l,&context);
  return R39_BAD_STATE;
}
static inline int r40_local_create(R40Local *l,unsigned category,uint64_t sourceToken,
 uint64_t epoch,R40LocalObject **result){
 return r420_local_create_kind(l,category,sourceToken,epoch,result,0);
}
/* Namespace parent retirement is a distinct release-only effect after ALL
 * actual object children and in-flight tickets retire. It never destroys an
 * R39 hold. A borrowed Source root is not closed by its mirror context. */
static inline int r40_local_retire_root(R40Local *l){
 if(!l||!l->initialized||!r39_owner(l->issuer)||l->rootUncertain)return R39_BAD_STATE;
 if(!l->rootOwned)return R39_OK;
 if(l->root<0)return R39_OK;
 for(unsigned n=0;n<R40_LOCAL_SLOTS;n++){
  const R40LocalObject *o=&l->objects[n];if(!o->state&&!o->reservation)continue;
  if(o->state!=R39_HELD||l->phases[n]!=R402_LOCAL_RELEASED||o->fd>=0||
    o->copyInFlight||o->rpcConnection||o->rpcTicket||o->rpcState||o->rpcDirty||o->rpcCleanup)
   return R39_BAD_STATE;
 }
 if(!r40_parent_identity(l)){
  l->rootUncertain=1;l->previousRoot=l->root;l->previousRootDev=l->dev;
  l->previousRootIno=l->ino;l->previousRootMount=l->mount;return R39_BAD_STATE;
 }
 int owned=l->root;l->root=-1;
 if(close(owned)){
  l->previousRoot=owned;l->previousRootDev=l->dev;l->previousRootIno=l->ino;
  l->previousRootMount=l->mount;l->rootUncertain=1;return R39_BAD_STATE;
 }
 return R39_OK;
}
/* Shared with the actual release boundary, before reference callbacks,
 * journal transitions, hole punching or unlink. No new layout or authority. */
static inline int r420_release_state(const R40Local *l,const R40LocalObject *o,size_t index){
 if(!l||!o||l->rootUncertain||index>=R40_LOCAL_SLOTS||o!=&l->objects[index]||
  o->state!=R39_HELD||o->category>=10||o->copyInFlight||
  !memchr(o->name,0,sizeof(o->name))||!o->name[0]||
  l->plans[o->category].category!=o->category)return 0;
 if(l->phases[index]==R402_LOCAL_RELEASED)return o->fd==-1;
 return o->fd>=0;
}
/* This private native API cannot be driven by a JavaScript Boolean. A missing
 * graph authority is UNKNOWN. Neither process death nor path absence can
 * replace independent FD/VMA reference proof. No retry after uncertain close. */
static inline int r420_local_release_ticket(R40Local *l,R40LocalObject *o,
 R40ReferenceAuthority authority,uint64_t deleteTicket){
  if(!l||!o||!l->initialized||!r39_owner(l->issuer))return R39_BAD_STATE;
  uintptr_t address=(uintptr_t)o,first=(uintptr_t)l->objects;
  if(address<first||address>=first+sizeof(l->objects)||(address-first)%sizeof(*o))return R39_BAD_STATE;
  size_t index=(address-first)/sizeof(*o);
  if(!r420_release_state(l,o,index))return R39_BAD_STATE;
  /* A DELETE operation retains its own last reference and exact journaled
   * ticket throughout destruction. Never clear those fields to simulate
   * reference closure or evade recovery inventory. */
  if(o->rpcCleanup)return R39_BAD_STATE;
  if(deleteTicket){
    if(o->rpcConnection!=1||o->rpcTicket!=deleteTicket||o->rpcState!=1||
      o->rpcOperation!=R405_VFS_DELETE)
      return R39_BAD_STATE;
  }else if(o->rpcConnection||o->rpcTicket)return R39_BAD_STATE;
  const R40FilePlan *plan=&l->plans[o->category];
  unsigned temporaryKind=o->category==R39_SQLITE_TEMP?
    r420_temp_kind(o->name,o->epoch,o->generation,(unsigned)index):0;
  const R403StorageSite *site=plan->leaf?
    r403_site_request(o->category,o->sourceToken,temporaryKind?plan->leaf:o->name,
      temporaryKind?strlen(plan->leaf)+1:sizeof(o->name),
      R403_SCOPE_SCRATCH,R403_CLEAN,0):
    r408_dynamic_site(o->category,o->sourceToken,R403_SCOPE_SCRATCH,R403_CLEAN);
  if(!plan->leaf){
    char expected[sizeof(o->name)];
    if(!r408_dynamic_leaf(expected,sizeof(expected),site,o->epoch,o->generation,
      (unsigned)index,R40_LOCAL_SLOTS)||!memchr(o->name,0,sizeof(o->name))||
      strcmp(o->name,expected))return R39_BAD_STATE;
  }
  const R39Obligation *obligation=r39_find(l->issuer,o->reservation);
  if(!site||!plan->sourceHash||strcmp(plan->sourceHash,r403_site_hash(site))||
    o->epoch!=l->namespaceEpoch||o->sourceToken!=plan->sourceToken||
    !obligation||obligation->state!=R39_HELD||obligation->actorEpoch!=o->epoch||
    obligation->object!=o->generation||obligation->bytes[R39_STORAGE][o->category]<o->rounded)
    return R39_BAD_STATE;
  if(l->phases[index]==R402_LOCAL_RELEASED)return R39_OK; /* local-only idempotence */
   const R40OperationContext context=r40_operation_context(l);
   const R40FilePlan cleanupPlan=*plan;const R39Obligation cleanupObligation=*obligation;
   const R40LocalObject cleanup=*o;const int cleanupRoot=l->root;
  int refs=authority?authority(o):R40_REFS_UNKNOWN;
   if(!r40_same_operation_context(l,&context)||memcmp(&cleanup,o,sizeof(cleanup))||
     memcmp(&cleanupPlan,plan,sizeof(cleanupPlan))||
     memcmp(&cleanupObligation,obligation,sizeof(cleanupObligation)))goto uncertain;
   if(refs==R40_REFS_OPEN)return R39_BAD_STATE;
   if(refs!=R40_REFS_NONE||!r40_local_identity(l,o)||!context.durable||
     !context.durable(l,o,R402_CLEANUP_INTENT))goto uncertain;
  /* Journal/reference callbacks cannot retarget a destructive syscall to
   * another FD/name/extent or silently revoke the canonical hold. Recheck
   * BEFORE hole punching, not after damage to a substituted object. */
   if(!r40_same_operation_context(l,&context)||memcmp(&cleanup,o,sizeof(cleanup))||l->root!=cleanupRoot||
     memcmp(&cleanupPlan,plan,sizeof(cleanupPlan))||
     memcmp(&cleanupObligation,obligation,sizeof(cleanupObligation))||
     !r40_local_identity(l,o)||obligation->state!=R39_HELD)goto uncertain;
  struct stat named,st;
  if(fstatat(l->root,o->name,&named,AT_SYMLINK_NOFOLLOW)||named.st_dev!=o->dev||named.st_ino!=o->ino||
    fallocate(o->fd,FALLOC_FL_PUNCH_HOLE|FALLOC_FL_KEEP_SIZE,0,(off_t)o->rounded)||
    fsync(o->fd)||fstat(o->fd,&st)||st.st_blocks!=0||
    unlinkat(l->root,o->name,0)||fsync(l->root))goto uncertain;
  int held=o->fd;o->fd=-1;
  if(close(held))goto uncertain;
  /* R39 charge is intentionally retained until provider and namespace-journal
   * release are also proved. Local destruction is NOT aggregate release. */
  /* Keep the object and byte obligation HELD until exact provider release.
   * A locally unlinked slot must not be recycled over its retained charge. */
   const R40LocalObject released=*o;
   if(!context.durable(l,o,R402_LOCAL_RELEASED)||!r40_same_operation_context(l,&context)||
     memcmp(&released,o,sizeof(released)))goto uncertain;
  return R39_OK;
uncertain:
   o->state=R39_QUARANTINED;(void)r39_quarantine(context.issuer,cleanup.reservation);
   if(context.durable&&r40_same_operation_context(l,&context))(void)context.durable(l,o,R402_QUARANTINED);
   if(!r40_same_operation_context(l,&context))r40_uncertain_operation_context(l,&context);
  return R39_BAD_STATE;
}
static inline int r40_local_release(R40Local *l,R40LocalObject *o,R40ReferenceAuthority authority){
  return r420_local_release_ticket(l,o,authority,0);
}
#endif
