/* Actual Guardian RecoveryMetadata producers. Same R39 issuer, metadata pool,
 * and A403 base/reference journals; no provider or terminal authority minted.
 * SOURCE control files are not SQLite writable-original grants. The existing
 * object array's last three slots retain their ordinary typed object meaning. */
#ifndef RAHAL_MARKER_LIFECYCLE_WAVE3
#define RAHAL_MARKER_LIFECYCLE_WAVE3
static int r423_control_record(R40Local *l,R40LocalObject *o,unsigned phase){
 R403Bootstrap *b=&bootstrap403;
 if(l!=b->sourceControls||!l->journalReady||b->phase==R403_BOOT_QUARANTINED||
  o<&l->objects[R40_LOCAL_SLOTS-3]||o>=l->objects+R40_LOCAL_SLOTS||
  o->category!=R39_RECOVERY||o->sourceToken!=r403_sites[R39_RECOVERY].token||
  l->dev!=b->expectedSourceDev||l->ino!=b->expectedSourceIno||
  l->mount!=b->storage.mount)return 0;
 unsigned index=(unsigned)(o-l->objects),previous=l->phases[index];
 if(phase!=R402_QUARANTINED&&phase!=previous+1)return 0;
 l->phases[index]=phase;
 if(!r403_record_for(b,b->boundLocal,b->phase,R39_RECOVERY))return 0;
 l->journalSequence=b->sequence;
 if(b->boundLocal){
  b->boundLocal->objects[index]=*o;b->boundLocal->phases[index]=phase;
  b->boundLocal->journalSequence=b->sequence;
 }
 return r423_accept(l,o,phase,phase,b->sequence,b->references.sequence,
  b->work[0].sha,b->references.work[0].sha);
}
static int r423_control_durable(R40Local *l,R40LocalObject *o,unsigned phase){
 return r422_checkpoint_with(l,o,phase,r423_control_record);
}
static void r423_control_seed(R40Local *l){
 /* Source and Scratch object generations must not alias bootstrap/root
  * objects in the ONE canonical ledger. This is a counter seed, not issuance. */
 for(unsigned i=0;i<R39_SLOTS;i++){
  const R39Obligation *o=&engine39.obligations[i];
  if(o->state!=R39_UNUSED&&o->object>l->sequence)l->sequence=o->object;
 }
}
static int r423_control_bind(void){
 R40Local *l=&source_controls423;R403Bootstrap *b=&bootstrap403;
 R403Directory directory;
 if(l->initialized||!r403_directory(root,&directory)||
  directory.dev!=b->expectedSourceDev||directory.ino!=b->expectedSourceIno||
  directory.mount!=b->storage.mount||directory.dev!=b->storage.dev||
  b->phase!=R403_BOOT_JOURNALS||!r403_metadata_valid(b)||!r403_provider_valid(b)||
  r39_bind_lifecycle(&engine39,&r422_lifecycle)!=R39_OK)return 0;
 /* Borrow the already pinned Guardian SOURCE directory; never duplicate it
  * before an admitted descriptor budget or mistake staging for Scratch. */
 l->issuer=&engine39;l->root=root;l->dev=directory.dev;l->ino=directory.ino;
 l->mount=directory.mount;l->initialized=l->metadataReserved=l->journalReady=1;
 l->namespaceEpoch=l->journalEpoch=b->epoch;l->namespaceId=b->namespaceId;
 l->namespaceGeneration=b->generation;l->journalContext=b;
 l->journalSequence=b->sequence;l->durable=r423_control_durable;
 memcpy(l->plans,file_plans40,sizeof(l->plans));r423_control_seed(l);
 b->sourceControls=l;return 1;
}
static int r423_control_reserve(unsigned index,int anonymous,R40LocalObject **out){
 R40Local *l=&source_controls423;
 if(!out||index<R40_LOCAL_SLOTS-3||index>=R40_LOCAL_SLOTS||
  !l->initialized||l->objects[index].reservation||l->sequence==UINT64_MAX||
  (bootstrap403.boundLocal&&bootstrap403.boundLocal->objects[index].reservation)||
  (index==R40_LOCAL_SLOTS-3&&r424_refusal_unsettled())||
  (anonymous!=(index==R40_LOCAL_SLOTS-2)))return 0;
 const R40FilePlan *plan=&l->plans[R39_RECOVERY];
 unsigned count=0;
 for(unsigned i=R40_LOCAL_SLOTS-3;i<R40_LOCAL_SLOTS;i++)count+=l->objects[i].reservation!=0;
 if(!plan->maximumObjects||count>=plan->maximumObjects||
  r422_plan(l,R39_RECOVERY,l->sequence+1,sizeof(A27Marker),anonymous)!=R39_OK)return 0;
 R422MetadataSlot *pending=&metadata_pool422.pending;
 if(pending->rounded>INT64_MAX){r422_cancel_unissued();return 0;}
 uint64_t request[R39_DOMAINS][R39_CATEGORIES]={{0}},id=0;
 request[R39_STORAGE][R39_RECOVERY]=pending->chargedStorage;
 request[R39_MEMORY][R39_RECOVERY]=pending->memory;
 uint64_t rounded=pending->rounded;
 int rc=r39_reserve(&engine39,l->sequence+1,l->namespaceEpoch,request,&id);
 r422_cancel_unissued();if(rc!=R39_OK)return 0;
 R40LocalObject *o=&l->objects[index];
 *o=(R40LocalObject){.reservation=id,.sourceToken=plan->sourceToken,
  .generation=++l->sequence,.epoch=l->namespaceEpoch,.maximum=sizeof(A27Marker),
  .rounded=rounded,.category=R39_RECOVERY,.state=R39_HELD,.fd=-1};
 if(index==R40_LOCAL_SLOTS-3)snprintf(o->name,sizeof(o->name),"%s",R424_REFUSAL);
 else if(anonymous)snprintf(o->name,sizeof(o->name),"@source-baseline");
 else snprintf(o->name,sizeof(o->name),".a27-quarantine-%ld.tmp",(long)getpid());
 if(!l->durable(l,o,R402_INTENT))return 0;
 *out=o;return 1;
}
static int r423_control_ready(void){
 R40Local *l=&source_controls423;R403Directory directory;
 if(bootstrap403.phase!=R403_BOOT_JOURNALS||!l->initialized||!l->journalReady||
  !r403_metadata_valid(&bootstrap403)||!r403_provider_valid(&bootstrap403)||
  !r403_directory(root,&directory)||directory.dev!=l->dev||
  directory.ino!=l->ino||directory.mount!=l->mount)return 0;
 for(unsigned i=R40_LOCAL_SLOTS-2;i<R40_LOCAL_SLOTS;i++){
  const R40LocalObject *o=&l->objects[i];
  R422MetadataSlot *s=r422_dynamic_slot(&engine39,o->reservation);
  const R39Obligation *hold=r39_find(&engine39,o->reservation);
  if(o->fd<0||o->state!=R39_HELD||l->phases[i]!=R402_SYNC_COMMITTED||
    !s||s->state!=R422_META_SETTLED||s->accepted.phase!=R402_SYNC_COMMITTED||
    !hold||hold->state!=R39_HELD||hold->object!=o->generation||
    hold->actorEpoch!=l->namespaceEpoch)return 0;
 }
 return 1;
}
static int r423_source_mirror(R40Local *l,R40LocalObject *o){
 if(l!=bootstrap403.boundLocal||bootstrap403.sourceControls!=&source_controls423||
   o<&l->objects[R40_LOCAL_SLOTS-3]||o>=l->objects+R40_LOCAL_SLOTS)return 0;
 unsigned i=(unsigned)(o-l->objects);
 return o->reservation&&o->category==R39_RECOVERY&&
  o->sourceToken==r403_sites[R39_RECOVERY].token&&
  !memcmp(o,&source_controls423.objects[i],sizeof(*o))&&
  l->phases[i]==source_controls423.phases[i];
}
static int r423_control_poison(R40LocalObject *o){
 if(o){o->state=R39_QUARANTINED;(void)r39_quarantine(&engine39,o->reservation);}
 (void)r403_quarantine(&bootstrap403);return 0;
}
static int r423_control_effect(R40LocalObject *o){
 return o&&o->category==R39_RECOVERY&&
  o->sourceToken==r403_sites[R39_RECOVERY].token&&
  engine_workspace39(sizeof(A27Marker))&&
  r39_authorize_effect(&engine39,o->reservation,o->generation,o->epoch,
   R39_RECOVERY,0,o->rounded)==R39_OK;
}
static int r423_control_physical(R40LocalObject *o,int anonymous){
 struct stat st;struct statx x={0};
 if(o->fd<0||fstat(o->fd,&st)||!S_ISREG(st.st_mode)||st.st_uid!=geteuid()||
  (st.st_mode&0777)!=0600||st.st_nlink!=(anonymous?0:1)||
  st.st_blocks<0||(uint64_t)st.st_blocks<(o->rounded+511)/512||
  syscall(SYS_statx,o->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
  !(x.stx_mask&STATX_MNT_ID))return 0;
 o->dev=st.st_dev;o->ino=st.st_ino;o->mount=x.stx_mnt_id;
 return 1;
}
static int r423_marker_write(int parent,const A27Marker *marker){
 R40Local *l=&source_controls423;R40LocalObject *o=NULL;struct stat named;
 if(parent!=l->root||marker!=&state||!l->initialized||
  !fstatat(parent,A27_MARKER,&named,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT||
  !r423_control_reserve(R40_LOCAL_SLOTS-1,0,&o))return -1;
 /* Own reserve+intent precede the FIRST O_CREAT. Never unlink on failure. */
 if(!r423_control_effect(o))return r423_control_poison(o),-1;
 o->fd=openat(parent,o->name,O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);
 if(o->fd<0||fallocate(o->fd,FALLOC_FL_KEEP_SIZE,0,o->rounded)||
  !r423_control_physical(o,0)||!l->durable(l,o,R402_OBJECT_CREATED)||
  !l->durable(l,o,R402_LOCAL_RESERVED)||!l->durable(l,o,R402_IDENTITY_VERIFIED)||
  !r423_control_effect(o)||write(o->fd,marker,sizeof(*marker))!=sizeof(*marker)||fsync(o->fd))
  return r423_control_poison(o),-1;
 if(!r423_control_effect(o)||renameat(parent,o->name,parent,A27_MARKER)||fsync(parent))
  return r423_control_poison(o),-1;
 memset(o->name,0,sizeof(o->name));snprintf(o->name,sizeof(o->name),"%s",A27_MARKER);
 R422MetadataSlot *s=r422_dynamic_slot(&engine39,o->reservation);
 memset(s->leaf,0,sizeof(s->leaf));
 memcpy(s->leaf,o->name,strlen(o->name)+1);
 if(!r40_local_identity(l,o)||!l->durable(l,o,R402_MATERIALIZED)||
   !l->durable(l,o,R402_SYNC_COMMITTED))return r423_control_poison(o),-1;
 return 0;
}
static int r423_baseline_create(const A27Marker *marker){
 R40Local *l=&source_controls423;R40LocalObject *o=NULL;
 if(marker!=&state||!r423_control_reserve(R40_LOCAL_SLOTS-2,1,&o))return -1;
 if(!r423_control_effect(o))return r423_control_poison(o),-1;
 o->fd=memfd_create("rahal-a27-source-baseline",MFD_ALLOW_SEALING|MFD_CLOEXEC);
 if(o->fd<0||fchmod(o->fd,0600)||ftruncate(o->fd,sizeof(*marker))||
  fallocate(o->fd,FALLOC_FL_KEEP_SIZE,0,o->rounded)||
  !r423_control_physical(o,1)||!l->durable(l,o,R402_OBJECT_CREATED)||
  !l->durable(l,o,R402_LOCAL_RESERVED)||!l->durable(l,o,R402_IDENTITY_VERIFIED)||
  !r423_control_effect(o)||write(o->fd,marker,sizeof(*marker))!=sizeof(*marker)||fsync(o->fd)||
  fcntl(o->fd,F_ADD_SEALS,15)||fcntl(o->fd,F_GET_SEALS)!=15||
  !l->durable(l,o,R402_MATERIALIZED)||!l->durable(l,o,R402_SYNC_COMMITTED))
  return r423_control_poison(o),-1;
 return o->fd; /* Guardian-owned borrowed descriptor, not transferred custody */
}
static int r423_control_retire(unsigned index){
 R40Local *l=&source_controls423;
 if(index<R40_LOCAL_SLOTS-2||index>=R40_LOCAL_SLOTS)return 0;
 R40LocalObject *o=&l->objects[index];
 if(o->fd<0||l->phases[index]!=R402_SYNC_COMMITTED||
  (index==R40_LOCAL_SLOTS-1&&!r40_local_identity(l,o))||
  !l->durable(l,o,R402_CLEANUP_INTENT))return 0;
 int fd=o->fd;o->fd=-1; /* exactly once, including a close error */
 if(close(fd))return r423_control_poison(o);
 if(index==R40_LOCAL_SLOTS-1){
  struct stat named;
  if(fstatat(l->root,o->name,&named,AT_SYMLINK_NOFOLLOW)||
    (uint64_t)named.st_dev!=o->dev||(uint64_t)named.st_ino!=o->ino||
    unlinkat(l->root,o->name,0)||fsync(l->root))return r423_control_poison(o);
 }
 if(!l->durable(l,o,R402_LOCAL_RELEASED))return r423_control_poison(o);
 return 1; /* no r39_destroyed, provider receipt, or all-reference assertion */
}
/* A separately charged ordinary RecoveryMetadata object, not an extension to
 * A403's frozen layout. Retained through terminal settlement. Any partial file
 * also refuses startup; failed admission NEVER creates it. Slot collision is
 * refused, never eviction/reuse of another object's still-charged slot. */
static int r424_refusal_create(void){
 R40Local *l=&source_controls423;R40LocalObject *o=NULL;struct stat named;
 if(!fstatat(l->root,R424_REFUSAL,&named,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT||
  !r423_control_reserve(R40_LOCAL_SLOTS-3,0,&o))return 0;
 memset(o->name,0,sizeof(o->name));snprintf(o->name,sizeof(o->name),"%s",R424_REFUSAL);
 if(!r423_control_effect(o))return r423_control_poison(o);
 o->fd=openat(l->root,o->name,O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);
 if(o->fd<0||fallocate(o->fd,FALLOC_FL_KEEP_SIZE,0,o->rounded)||
  !r423_control_physical(o,0)||!l->durable(l,o,R402_OBJECT_CREATED)||
  !l->durable(l,o,R402_LOCAL_RESERVED)||!l->durable(l,o,R402_IDENTITY_VERIFIED)||
  !r423_control_effect(o)||write(o->fd,&state,sizeof(state))!=sizeof(state)||fsync(o->fd)||fsync(l->root)||
  !l->durable(l,o,R402_MATERIALIZED)||!l->durable(l,o,R402_SYNC_COMMITTED))
   return r423_control_poison(o);
 return 1;
}
/* Pure prerequisite, not an existence-based settlement receipt. The exact
 * canonical charge/dimensions/checkpoint must still be retained. */
static int r424_refusal_bound(const R40Local *l,const R403Bootstrap *b){
 unsigned i=R40_LOCAL_SLOTS-3;
 if(l!=&source_controls423||!b||b->sourceControls!=l||b->issuer!=&engine39||
  !l->initialized||!l->journalReady||l->issuer!=&engine39||!r39_owner(&engine39)||
  b->phase==R403_BOOT_QUARANTINED||l->namespaceEpoch!=b->epoch||
  l->namespaceId!=b->namespaceId||l->namespaceGeneration!=b->generation)return 0;
 const R40LocalObject *o=&l->objects[i];
 const R39Obligation *hold=r39_find(&engine39,o->reservation);
 const R422MetadataSlot *s=r422_dynamic_slot(&engine39,o->reservation);
 uint64_t storage;
 if(!hold||hold->state!=R39_HELD||hold->object!=o->generation||
  hold->actorEpoch!=b->epoch||o->state!=R39_HELD||o->fd<0||
  o->epoch!=b->epoch||o->category!=R39_RECOVERY||
  o->sourceToken!=r403_sites[R39_RECOVERY].token||!r424_refusal_metadata(s)||
  s->state!=R422_META_SETTLED||s->fd!=o->fd||s->anonymous||
  s->dimensionEvidence!=R40_ALL||s->knownDimensions!=15||
  !s->rounded||!s->metadata||!s->inodes||!s->entries||s->memory||
  !r40_add(s->rounded,s->metadata,&storage)||storage!=s->chargedStorage||
  s->rounded!=o->rounded||s->bytes!=o->maximum||
  s->epoch!=b->epoch||s->namespaceId!=b->namespaceId||s->generation!=b->generation||
  s->parentDev!=l->dev||s->parentIno!=l->ino||s->parentMount!=l->mount||
  s->dev!=o->dev||s->ino!=o->ino||s->mount!=o->mount)return 0;
 for(unsigned c=0;c<10;c++)
  if(hold->bytes[R39_MEMORY][c]||
    hold->bytes[R39_STORAGE][c]!=(c==R39_RECOVERY?storage:0))return 0;
 char hash[65];r423_object_hash(o,hash);
 return memchr(o->name,0,sizeof(o->name))&&!strcmp(o->name,R424_REFUSAL)&&
  l->phases[i]==R402_SYNC_COMMITTED&&
  s->accepted.phase==R402_SYNC_COMMITTED&&s->accepted.serial&&s->checkpoint&&
  s->accepted.requested==R402_SYNC_COMMITTED&&s->accepted.index==i&&
  s->accepted.reservation==o->reservation&&s->accepted.object==o->generation&&
  s->accepted.epoch==b->epoch&&s->accepted.namespaceId==b->namespaceId&&
  s->accepted.generation==b->generation&&
  !strcmp(hash,s->accepted.objectHash)&&r40_hash(s->accepted.baseHash)&&
  r40_hash(s->accepted.referenceHash)&&s->accepted.referenceSequence&&
  s->checkpoint==s->accepted.sequence&&s->accepted.context==l&&s->object==o->generation;
}
static int r424_refusal_same(void){
 R40Local *l=&source_controls423;unsigned i=R40_LOCAL_SLOTS-3;
 if(!r424_refusal_bound(l,&bootstrap403))return 0;
 R40LocalObject *o=&l->objects[i];
 struct stat before,after;unsigned char bytes[256];
 if(o->fd<0||fstat(o->fd,&before)||before.st_size!=(off_t)sizeof(state)||
  before.st_uid!=geteuid()||(before.st_mode&0777)!=0600)return 0;
 for(size_t at=0;at<sizeof(state);){
  size_t n=sizeof(state)-at;if(n>sizeof(bytes))n=sizeof(bytes);
  if(pread(o->fd,bytes,n,(off_t)at)!=(ssize_t)n||
    memcmp(bytes,((const unsigned char *)&state)+at,n))return 0;
  at+=n;
 }
 return !fstat(o->fd,&after)&&before.st_mtim.tv_sec==after.st_mtim.tv_sec&&
  before.st_mtim.tv_nsec==after.st_mtim.tv_nsec&&
  before.st_ctim.tv_sec==after.st_ctim.tv_sec&&before.st_ctim.tv_nsec==after.st_ctim.tv_nsec&&
  r40_local_identity(l,o)&&r424_refusal_bound(l,&bootstrap403);
}
#endif
