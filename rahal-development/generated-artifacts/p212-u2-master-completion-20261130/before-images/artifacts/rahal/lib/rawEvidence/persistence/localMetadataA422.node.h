/* Guardian-private physical bootstrap allocator. One canonical R39 issuer.
 * No RPC, JS option, locally signed provider receipt or free-space heuristic.
 * It reserves the complete bounded plan BEFORE the first kernel allocation,
 * then pins the real inodes, extents and directory entries before granting
 * borrowed descriptors to bootstrap. An interrupted provision is quarantined:
 * no automatic unlink, close retry, generation reuse or charge forgiveness.
 *
 * This is not whole-engine metadata coverage: object pools and SHM still
 * require their own production plans. Provider metadata/COW bounds must be
 * authenticated externally; stat.st_blocks is never their replacement.
 */
#ifndef RAHAL_LOCAL_METADATA422
#define RAHAL_LOCAL_METADATA422
enum {R422_META_EMPTY,R422_META_RESERVED,R422_META_PHYSICAL,
 R422_META_CONSUMED,R422_META_SETTLED,R422_META_QUARANTINED,
 R422_META_LOCAL_RETIRED,R422_META_RELEASED};
#define R422_BOOTSTRAP_SLOTS 5
#define R422_METADATA_SLOTS (R422_BOOTSTRAP_SLOTS+R39_SLOTS)
typedef struct {
 uint64_t object,reservation,dev,ino,mount,bytes,rounded;
 unsigned category,directory,state;int fd;char leaf[96];
 /* Separate dimensions; never interpret the combined R39 storage charge as
  * inode/entry authority. Dynamic entries are indexed by their R39 slot. */
 uint64_t metadata,inodes,entries,namespaceId,generation,epoch,sourceToken;
 uint64_t memory,chargedStorage,parentDev,parentIno,parentMount,checkpoint;
 unsigned dimensionEvidence,anonymous,referenceUnknown;
 /* Volatile derivative acceptance, NEVER serialized as new A403 fields. */
 R423Checkpoint accepted;
 unsigned knownDimensions;
} R422MetadataSlot;
typedef struct {
 R403LocalReceipt receipt;R403Directory root;R422MetadataSlot slots[R422_METADATA_SLOTS];
 pid_t guardian;uint64_t sequence,rootBlocksBefore;
 unsigned state,checkpointPhase;char checkpoint[65];
 R422MetadataSlot pending;
 /* Native reference authority only. NULL is UNKNOWN; no IPC error, unlink,
  * process exit or close return can populate this proof. */
 int (*terminal)(const R422MetadataSlot *);
 int (*namespaceDurable)(R40Local *,R40LocalObject *,unsigned);
} R422MetadataPool;
/* Connected native verifier adapter, NOT a positive terminal authority. The
 * real independent witness is obtained only by the governed native bridge. */
static int r439_metadata_terminal(const R422MetadataSlot *);
static R422MetadataPool metadata_pool422={.terminal=r439_metadata_terminal};
/* Bootstrap Registry bytes are a partition of the SAME physical journal,
 * not a second object/charge. Validate both categories at each physical edge.
 * Dynamic slots keep their original category, source, parent and issuer. */
static int r422_metadata_effect(const R422MetadataSlot *s){
 R422MetadataPool *p=&metadata_pool422;
 if(!s||p->guardian!=getpid()||s->epoch!=p->receipt.epoch||
  s->namespaceId!=p->receipt.namespaceId||s->generation!=p->receipt.generation||
  s->category>=R39_CATEGORIES||s->state==R422_META_QUARANTINED||
  s->state==R422_META_LOCAL_RETIRED||s->state==R422_META_RELEASED)return 0;
 uint64_t bytes=s->rounded,registry=0;
 if(s==&p->slots[0]||s==&p->slots[1]){
  if(s->category!=R39_CLEANUP_JOURNAL||bytes<R403_REGISTRY_BYTES)return 0;
  bytes-=R403_REGISTRY_BYTES;registry=R403_REGISTRY_BYTES;
 }
 if(!engine_workspace39(sizeof(R422MetadataSlot))||
  r39_authorize_effect(&engine39,s->reservation,s->object,s->epoch,
    s->category,s->memory,bytes)!=R39_OK)return 0;
 return !registry||r39_authorize_effect(&engine39,s->reservation,s->object,
  s->epoch,R39_REGISTRY,0,registry)==R39_OK;
}
static int r422_metadata_poison(void){
 metadata_pool422.state=R422_META_QUARANTINED;
 for(unsigned i=0;i<R422_METADATA_SLOTS;i++)if(metadata_pool422.slots[i].reservation)
  (void)r39_quarantine(&engine39,metadata_pool422.slots[i].reservation);
 return 0;
}
static int r422_provider_ready(uint64_t epoch){
 time_t now=time(NULL);
 return epoch&&r39_complete_policy(&engine39)&&
  now>0&&r40_provider_reserved(&provider40,(uint64_t)now)&&
  provider40.reservation.epoch==epoch&&
  r40_provider_shape(&provider40.reservation)&&
  provider40.reservation.cowSnapshot&&provider40.reservation.replicationSnapshot;
}
static int r422_metadata_same(const R422MetadataSlot *s){
 struct stat actual,named;struct statx x={0};
 const R39Obligation *hold=r39_find(&engine39,s->reservation);
 if(!hold||hold->state!=R39_HELD||hold->object!=s->object||
  hold->actorEpoch!=metadata_pool422.receipt.epoch)return 0;
 /* A future directory has an exact held inode/entry plan, not a fabricated
  * physical inode. Its creation waits for the durable directory intent. */
 if(s->directory&&s->state==R422_META_RESERVED)
  return s->fd==-1&&fstatat(metadata_pool422.root.fd,s->leaf,&named,
   AT_SYMLINK_NOFOLLOW)<0&&errno==ENOENT;
 if(s->fd<0||!s->reservation||fstat(s->fd,&actual)||
  fstatat(metadata_pool422.root.fd,s->leaf,&named,AT_SYMLINK_NOFOLLOW)||
  actual.st_dev!=named.st_dev||actual.st_ino!=named.st_ino||
  (uint64_t)actual.st_dev!=s->dev||(uint64_t)actual.st_ino!=s->ino||
  actual.st_uid!=geteuid()||actual.st_size<0||actual.st_blocks<0||
  syscall(SYS_statx,s->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
  !(x.stx_mask&STATX_MNT_ID)||x.stx_mnt_id!=s->mount||
  s->mount!=metadata_pool422.root.mount)return 0;
 if(s->directory){
  if(!S_ISDIR(actual.st_mode)||(actual.st_mode&0777)!=0700||
   (uint64_t)actual.st_blocks>s->rounded/512)return 0;
 }else if(!S_ISREG(actual.st_mode)||(actual.st_mode&0777)!=0600||
  actual.st_nlink!=1||(uint64_t)actual.st_size!=s->bytes||
  (uint64_t)actual.st_blocks<s->rounded/512+(s->rounded%512!=0))return 0;
 return 1;
}
static int r422_metadata_verify(const R403LocalReceipt *receipt,int rootFd,
 uint64_t epoch,const char *sourceHash){
 R422MetadataPool *p=&metadata_pool422;R403Directory rootIdentity;
 if(!receipt||!sourceHash||p->guardian!=getpid()||
  p->state<R422_META_PHYSICAL||p->state>=R422_META_QUARANTINED||
  memcmp(receipt,&p->receipt,sizeof(*receipt))||receipt->epoch!=epoch||
  strcmp(sourceHash,receipt->sourceHash)||!r422_provider_ready(epoch)||
  strcmp(receipt->providerVolume,provider40.reservation.volume)||
  !r403_directory(rootFd,&rootIdentity)||
  rootIdentity.dev!=p->root.dev||rootIdentity.ino!=p->root.ino||
  rootIdentity.mount!=p->root.mount||!r403_directory_same(&p->root))return 0;
 uint64_t ceiling=0,allocated=0;struct stat parent;
 if(fstat(p->root.fd,&parent)||parent.st_blocks<0||
  (uint64_t)parent.st_blocks<p->rootBlocksBefore)return 0;
 uint64_t delta=(uint64_t)parent.st_blocks-p->rootBlocksBefore;
 if(delta>UINT64_MAX/512)return 0;
 allocated=delta*512;
 for(unsigned i=0;i<10;i++){
  uint64_t category;
  if(!r40_add(receipt->categories[i].bytes,receipt->categories[i].metadata,&category)||
   !r40_add(ceiling,category,&ceiling))return 0;
 }
 for(unsigned i=0;i<5;i++){
  const R422MetadataSlot *s=&p->slots[i];struct stat physical;
  if(!r422_metadata_same(s))return 0;
  if(s->directory&&s->state==R422_META_RESERVED)continue; /* proved absent */
  if(fstat(s->fd,&physical)||physical.st_blocks<0||
   (uint64_t)physical.st_blocks>UINT64_MAX/512||
   !r40_add(allocated,(uint64_t)physical.st_blocks*512,&allocated))return 0;
 }
 if(allocated>ceiling)return 0; /* extent/metadata excess is never forgiven */
 return 1;
}
/* Pure plan validation, not proof that any capacity has been reserved. */
static int r422_metadata_quantities(const R40ProviderQuantity required[10],
 const R40ProviderBody *external,R40ProviderQuantity out[10]){
 if(!required||!external||!out)return 0;
 memset(out,0,10*sizeof(*out));
 uint64_t ceiling=0;
 for(unsigned c=0;c<10;c++){
  const R40ProviderQuantity *limit=&external->categories[c];
  R40ProviderQuantity q=required[c];
  if(q.bytes>limit->bytes||q.metadata>limit->metadata||
   q.inodes>limit->inodes||q.entries>limit->entries||
   ((c==R39_CLEANUP_JOURNAL||c==R39_SCRATCH)&&!limit->metadata)||
   (c==R39_SCRATCH&&!limit->bytes))return 0;
  /* Retain authenticated category ceilings, NOT physical reservation claims.
   * Each actual object still needs its own R39 hold and physical verification.
   * Bootstrap does not consume future MAIN/WAL/SHM/etc. inode capacity. */
  out[c]=*limit;
  uint64_t category;
  if(!r40_add(limit->bytes,limit->metadata,&category)||
    !r40_add(ceiling,category,&ceiling))return 0;
 }
 return 1;
}
static int r422_metadata_reserve(int rootFd,const R40ProviderQuantity required[10],
 uint64_t epoch,uint64_t ns,uint64_t generation,R403LocalReceipt *out){
 R422MetadataPool *p=&metadata_pool422;struct statvfs fs;struct stat parent;
 if(!out||!required||!epoch||!ns||!generation||p->state||
  !r422_provider_ready(epoch)||!r403_directory(rootFd,&p->root)||
  fstatvfs(rootFd,&fs)||!fs.f_frsize||(fs.f_flag&ST_RDONLY)||
  fstat(rootFd,&parent)||parent.st_blocks<0)return 0;
#ifndef R402_BUILD_SOURCE_SHA
 return 0; /* no current-input source binding, no provisioning */
#else
 if(!r40_hash(R402_BUILD_SOURCE_SHA))return 0;
 memset(&p->receipt,0,sizeof(p->receipt));
 p->rootBlocksBefore=(uint64_t)parent.st_blocks;
 p->guardian=getpid();p->receipt.epoch=epoch;p->receipt.namespaceId=ns;
 p->receipt.generation=generation;p->receipt.dev=p->root.dev;
 p->receipt.mount=p->root.mount;p->receipt.stageIno=p->root.ino;
 p->receipt.expires=provider40.reservation.expires;
 memcpy(p->receipt.sourceHash,R402_BUILD_SOURCE_SHA,65);
 memcpy(p->receipt.providerVolume,provider40.reservation.volume,
  sizeof(p->receipt.providerVolume));
 /* Retain the authenticated finite metadata maximum, not a guessed inode
  * byte cost. No provider verifier/lease means this branch is unreachable. */
 if(!r422_metadata_quantities(required,&provider40.reservation,
   p->receipt.categories))return 0;
 uint64_t journalRounded,referenceRounded;
 if(!r39_round(sizeof(R403NamespaceImage),fs.f_frsize,&journalRounded)||
  !r39_round(sizeof(R418ReferenceImage),fs.f_frsize,&referenceRounded)||
  journalRounded<R403_REGISTRY_BYTES||journalRounded>INT64_MAX||
  referenceRounded>INT64_MAX)return 0;
 /* Every native slot and every R39 hold is acquired before ANY O_CREAT,
  * mkdir, fallocate or data write. Five is a source-derived exact count. */
 for(unsigned i=0;i<5;i++){
  R422MetadataSlot *s=&p->slots[i];memset(s,0,sizeof(*s));s->fd=-1;
  s->directory=i==4;s->category=i==4?R39_SCRATCH:R39_CLEANUP_JOURNAL;
  s->inodes=1;s->entries=1;s->namespaceId=ns;s->generation=generation;
  s->epoch=epoch;s->dimensionEvidence=R40_ALL;s->referenceUnknown=1;
  s->object=(i<2?UINT64_C(0xa403000000000000):
    i<4?UINT64_C(0xa418000000000000):UINT64_C(0xa403100000000000))^ns;
  if(i<4)s->object^=(uint64_t)(i%2+1);
  s->bytes=i<2?sizeof(R403NamespaceImage):i<4?sizeof(R418ReferenceImage):0;
  s->rounded=i<2?journalRounded:i<4?referenceRounded:
    p->receipt.categories[R39_SCRATCH].bytes;
  int n=i<2?snprintf(s->leaf,sizeof(s->leaf),".a403-journal-%016llx-%u",
    (unsigned long long)ns,i):i<4?snprintf(s->leaf,sizeof(s->leaf),
    ".a418-references-%016llx-%u",(unsigned long long)ns,i-2):
    snprintf(s->leaf,sizeof(s->leaf),"rahal-v2-stage-%ld-native",(long)state.owner);
  uint64_t request[2][10]={{0}};
  if(n<0||(size_t)n>=sizeof(s->leaf)||!s->object)return r422_metadata_poison();
  request[R39_STORAGE][s->category]=s->rounded;
  if(i<2){
   request[R39_STORAGE][R39_CLEANUP_JOURNAL]-=R403_REGISTRY_BYTES;
   request[R39_STORAGE][R39_REGISTRY]=R403_REGISTRY_BYTES;
  }
  if(i==0){
   if(!r40_add(request[1][R39_CLEANUP_JOURNAL],
     p->receipt.categories[R39_CLEANUP_JOURNAL].metadata,&request[1][R39_CLEANUP_JOURNAL])||
    !r40_add(request[1][R39_REGISTRY],p->receipt.categories[R39_REGISTRY].metadata,
     &request[1][R39_REGISTRY]))return r422_metadata_poison();
  }
  if(i==4&&!r40_add(request[1][R39_SCRATCH],
    p->receipt.categories[R39_SCRATCH].metadata,&request[1][R39_SCRATCH]))
    return r422_metadata_poison();
  s->metadata=i==0?p->receipt.categories[R39_CLEANUP_JOURNAL].metadata:0;
  if(i==4)s->metadata=p->receipt.categories[R39_SCRATCH].metadata;
  if(r39_reserve(&engine39,s->object,epoch,request,&s->reservation)!=R39_OK)
   return r422_metadata_poison();
  s->state=R422_META_RESERVED;
 }
 p->state=R422_META_RESERVED;
 for(unsigned i=0;i<4;i++){
  R422MetadataSlot *s=&p->slots[i];struct stat st;struct statx x={0};
  if(!r422_metadata_effect(s))return r422_metadata_poison();
  s->fd=openat(rootFd,s->leaf,O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);
  if(s->fd<0||!r422_metadata_effect(s)||fallocate(s->fd,FALLOC_FL_KEEP_SIZE,0,(off_t)s->rounded)||
   ftruncate(s->fd,(off_t)s->bytes)||fsync(s->fd))return r422_metadata_poison();
  if(s->fd<0||fstat(s->fd,&st)||
   syscall(SYS_statx,s->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
   !(x.stx_mask&STATX_MNT_ID))return r422_metadata_poison();
  s->dev=st.st_dev;s->ino=st.st_ino;s->mount=x.stx_mnt_id;
  if(!r422_metadata_same(s)||fsync(s->fd))return r422_metadata_poison();
  s->state=R422_META_PHYSICAL;
 }
 if(fsync(rootFd))return r422_metadata_poison();
 /* Private capability fingerprint, NOT an external provider receipt. Actual
  * authority is the native issuer + exact held FDs + named-edge revalidation. */
 A24Sha hash;a24sha_init(&hash);
 a24sha_update(&hash,(const unsigned char *)&p->receipt,sizeof(p->receipt));
 for(unsigned i=0;i<5;i++)a24sha_update(&hash,
  (const unsigned char *)&p->slots[i],sizeof(p->slots[i]));
 a24sha_final(&hash,p->receipt.receiptHash);p->state=R422_META_PHYSICAL;
 *out=p->receipt;
 return r422_metadata_verify(out,rootFd,epoch,R402_BUILD_SOURCE_SHA)?1:r422_metadata_poison();
#endif
}
static int r422_metadata_consume(const R403LocalReceipt *receipt,unsigned slot,
 uint64_t *object,uint64_t *reservation,int *fd){
 R422MetadataPool *p=&metadata_pool422;
 if(!receipt||slot>=5||!object||!reservation||!fd||
  !r422_metadata_verify(receipt,p->root.fd,receipt->epoch,receipt->sourceHash))return 0;
 R422MetadataSlot *s=&p->slots[slot];
 if(slot==4){
  struct stat st;struct statx x={0};
  if(s->state!=R422_META_RESERVED||!p->sequence||
   p->checkpointPhase!=R403_BOOT_DIRECTORY_INTENT)return 0;
  if(!r422_metadata_effect(s)||mkdirat(p->root.fd,s->leaf,0700))return r422_metadata_poison();
  s->fd=openat(p->root.fd,s->leaf,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  if(s->fd<0||fstat(s->fd,&st)||
   syscall(SYS_statx,s->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
   !(x.stx_mask&STATX_MNT_ID))return r422_metadata_poison();
  s->dev=st.st_dev;s->ino=st.st_ino;s->mount=x.stx_mnt_id;s->state=R422_META_PHYSICAL;
  if(!r422_metadata_same(s)||fsync(s->fd)||fsync(p->root.fd))return r422_metadata_poison();
 }else if(s->state!=R422_META_PHYSICAL)return 0;
 s->state=R422_META_CONSUMED;
 *object=s->object;*reservation=s->reservation;*fd=s->fd;
 return 1; /* borrowed; no duplicate FD, second hold or generation */
}
static int r422_metadata_settle(const R403LocalReceipt *receipt,uint64_t sequence,
 const char *hash,unsigned phase){
 R422MetadataPool *p=&metadata_pool422;
 if(!receipt||!sequence||!r40_hash(hash)||sequence<p->sequence||
  !r422_metadata_verify(receipt,p->root.fd,receipt->epoch,receipt->sourceHash))return 0;
 if(sequence==p->sequence)return phase==p->checkpointPhase&&!strcmp(hash,p->checkpoint);
 /* Called only AFTER base and reference journals have completed fsync. */
 p->sequence=sequence;p->checkpointPhase=phase;
 memcpy(p->checkpoint,hash,65);p->state=R422_META_SETTLED;
 return 1;
}
#include "metadataLifecycleWave2.node.h"
#endif
