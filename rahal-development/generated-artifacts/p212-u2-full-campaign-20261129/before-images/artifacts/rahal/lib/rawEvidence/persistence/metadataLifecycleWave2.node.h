/* Extension of metadata_pool422, NOT a new ledger/issuer. Its dynamic slot
 * index is the R39 obligation index plus the five immutable bootstrap slots.
 * Dimensions are derivative proofs tied to that ONE canonical reservation.
 * No serialized layouts are extended; recovery lacking dimensions remains
 * quarantined inventory and cannot authorize a new effect or release. */
#ifndef RAHAL_METADATA_LIFECYCLE_WAVE2
#define RAHAL_METADATA_LIFECYCLE_WAVE2
static R422MetadataSlot *r422_dynamic_slot(R39Ledger *l,uint64_t id){
 if(l!=&engine39||!r39_owner(l)||!id)return NULL;
 for(unsigned i=0;i<R39_SLOTS;i++)
  if(l->obligations[i].id==id)return &metadata_pool422.slots[R422_BOOTSTRAP_SLOTS+i];
 return NULL;
}
/* Native-owned classification used only to REFUSE release/reuse. No name
 * supplied over IPC can turn this into creation, settlement or free capacity.
 * There is no accepted persisted successor-barrier contract in the current
 * source. Until one is approved, this object cannot enter ordinary cleanup. */
static int r424_refusal_metadata(const R422MetadataSlot *s){
 return s&&s->reservation&&s->category==R39_RECOVERY&&
  s->sourceToken==r403_sites[R39_RECOVERY].token&&
  memchr(s->leaf,0,sizeof(s->leaf))&&!strcmp(s->leaf,R424_REFUSAL);
}
static int r424_refusal_unsettled(void){
 for(unsigned i=R422_BOOTSTRAP_SLOTS;i<R422_METADATA_SLOTS;i++){
  const R422MetadataSlot *s=&metadata_pool422.slots[i];
  if(!r424_refusal_metadata(s))continue;
  const R39Obligation *o=r39_find(&engine39,s->reservation);
  /* Lost/malformed/conflicting bookkeeping is not proof of retirement. */
  if(!o||o->state!=R39_DESTROYED||s->state!=R422_META_RELEASED)return 1;
 }
 return 0;
}
static int r422_dimensions_used(unsigned category,R40ProviderQuantity *out){
 R422MetadataPool *p=&metadata_pool422;
 if(category>=10||!out)return 0;
 memset(out,0,sizeof(*out));
 /* Bootstrap holds can span CleanupJournal and embedded Registry. Derive
  * bytes from their actual canonical R39 requests, never from file labels. */
 uint64_t storage=0;
 for(unsigned i=0;i<R422_BOOTSTRAP_SLOTS;i++){
  const R422MetadataSlot *s=&p->slots[i];
  if(!s->reservation)continue;
  const R39Obligation *o=r39_find(&engine39,s->reservation);
  if(!o||(o->state!=R39_HELD&&o->state!=R39_QUARANTINED)||
   !r40_add(storage,o->bytes[R39_STORAGE][category],&storage))return 0;
  if(s->category==category&&
   (!r40_add(out->inodes,s->inodes,&out->inodes)||
    !r40_add(out->entries,s->entries,&out->entries)))return 0;
  if((i==0&&(category==R39_CLEANUP_JOURNAL||category==R39_REGISTRY))||
    (i==4&&category==R39_SCRATCH))
   if(!r40_add(out->metadata,p->receipt.categories[category].metadata,&out->metadata))
    return 0;
 }
 if(storage<out->metadata)return 0;
 out->bytes=storage-out->metadata;
 for(unsigned i=R422_BOOTSTRAP_SLOTS;i<R422_METADATA_SLOTS;i++){
  const R422MetadataSlot *s=&p->slots[i];
  if(!s->reservation)continue;
  /* A derivative RELEASED tag cannot make canonical HELD storage disappear
   * from the next admission. Validate every slot, including other categories:
   * an unidentified recovered obligation has no safe zero-dimensional view. */
  const R39Obligation *hold=r39_find(&engine39,s->reservation);
  if(!hold||hold->object!=s->object||hold->actorEpoch!=s->epoch)return 0;
  if(s->state==R422_META_RELEASED){
   if(hold->state!=R39_DESTROYED)return 0;
   continue;
  }
  if((hold->state!=R39_HELD&&hold->state!=R39_QUARANTINED)||
    s->category>=10||s->anonymous>1||s->dimensionEvidence!=R40_ALL||
    s->knownDimensions!=15||s->sourceToken!=r403_sites[s->category].token)return 0;
  uint64_t charged;
  if(!r40_add(s->rounded,s->metadata,&charged)||charged!=s->chargedStorage)return 0;
  for(unsigned c=0;c<10;c++)
   if(hold->bytes[R39_STORAGE][c]!=(c==s->category?charged:0)||
     hold->bytes[R39_MEMORY][c]!=(c==s->category?s->memory:0))return 0;
  if(s->category!=category)continue;
  if(!s->inodes||(!s->anonymous&&!s->entries)||
   !r40_add(out->bytes,s->rounded,&out->bytes)||
   !r40_add(out->metadata,s->metadata,&out->metadata)||
   !r40_add(out->inodes,s->inodes,&out->inodes)||
   !r40_add(out->entries,s->entries,&out->entries))return 0;
 }
 return 1;
}
static int r422_dimensions_fit(const R40ProviderQuantity *used,
 const R40ProviderQuantity *next,const R40ProviderQuantity *cap){
 uint64_t sum;
 return r40_add(used->bytes,next->bytes,&sum)&&sum<=cap->bytes&&
  r40_add(used->metadata,next->metadata,&sum)&&sum<=cap->metadata&&
  r40_add(used->inodes,next->inodes,&sum)&&sum<=cap->inodes&&
  r40_add(used->entries,next->entries,&sum)&&sum<=cap->entries;
}
/* Pure candidate validation shared by the real native boundary and tests.
 * It checks exact identity and all independent dimensions BEFORE R39 commit. */
static int r422_candidate(unsigned index,const R39Obligation *next,
 const R422MetadataSlot *intent,const R403LocalReceipt *receipt,
 const R40ProviderQuantity *used){
 if(index>=R39_SLOTS||!next||!intent||!receipt||!used||
  next->state!=R39_HELD||!next->id||!next->object||
  !receipt->epoch||!receipt->namespaceId||!receipt->generation||
  intent->state!=R422_META_RESERVED||intent->reservation||
  intent->anonymous>1||
  intent->dimensionEvidence!=R40_ALL||intent->category>=10||
  intent->sourceToken!=r403_sites[intent->category].token||
  intent->epoch!=receipt->epoch||next->actorEpoch!=intent->epoch||
  intent->namespaceId!=receipt->namespaceId||intent->generation!=receipt->generation||
  next->object!=intent->object||!intent->object||!intent->metadata||
  !intent->inodes||(!intent->anonymous&&!intent->entries))return R39_BAD_STATE;
 for(unsigned c=0;c<10;c++){
  uint64_t expected=c==intent->category?intent->chargedStorage:0;
  if(next->bytes[R39_STORAGE][c]!=expected||
   next->bytes[R39_MEMORY][c]!=(c==intent->category?intent->memory:0))return R39_BAD_STATE;
 }
 uint64_t total;
 if(!r40_add(intent->rounded,intent->metadata,&total))return R39_OVER_LIMIT;
 if(total!=intent->chargedStorage)return R39_BAD_STATE;
 R40ProviderQuantity q={intent->rounded,intent->metadata,intent->inodes,intent->entries};
 return r422_dimensions_fit(used,&q,&receipt->categories[intent->category])?
  R39_OK:R39_OVER_LIMIT;
}
static int r422_plan(R40Local *l,unsigned category,uint64_t object,
 uint64_t physicalBytes,int anonymous){
 R422MetadataPool *p=&metadata_pool422;
 if(!l||!l->initialized||l->issuer!=&engine39||!r39_owner(&engine39)||
  category>=10||!object||(anonymous!=0&&anonymous!=1)||p->pending.state||p->guardian!=getpid()||
  l->namespaceEpoch!=p->receipt.epoch||l->namespaceId!=p->receipt.namespaceId||
  l->namespaceGeneration!=p->receipt.generation||
  p->state==R422_META_QUARANTINED)return R39_BAD_STATE;
 const R40FilePlan *f=&l->plans[category];
 const R403StorageSite *site=&r403_sites[category];
 /* A category slot and hash of a module are not a native producer. Refuse
  * placeholder WorkerFiles/Other before provider verification or a pending
  * metadata intent. Recovery's admitted named/anonymous control paths retain
  * their existing separate SOURCE topology and are not Scratch aliases. */
 if(!site->function||!strcmp(site->function,"<module>"))return R39_BAD_STATE;
 if(!l->metadataReserved||!l->journalReady||!r422_provider_ready(l->namespaceEpoch)||
  !r422_metadata_verify(&p->receipt,p->root.fd,p->receipt.epoch,p->receipt.sourceHash)||
  f->category!=category||f->sourceToken!=site->token||!f->sourceHash||
  !r403_site_hash(site)||strcmp(f->sourceHash,r403_site_hash(site))||
  f->evidence!=R40_ALL||f->dimensionEvidence!=R40_ALL||
  !f->metadataBytes||!f->inodes||!f->maximumObjects||
  !f->providerCow||!f->providerSnapshots||!f->providerReplication||
  (!anonymous&&!f->directoryEntries)||!f->maximumBytes||
  !physicalBytes||physicalBytes>f->maximumBytes)return R39_CAPACITY_UNKNOWN;
 uint64_t rounded;
 if(anonymous){
  long page=sysconf(_SC_PAGESIZE);
  if(page<=0||!r39_round(physicalBytes,(uint64_t)page,&rounded))return R39_BAD_STATE;
 }
 else{
  struct statvfs fs;
  if(fstatvfs(l->root,&fs)||!r39_round(physicalBytes,fs.f_frsize,&rounded))
   return R39_BAD_STATE;
 }
 R422MetadataSlot next={.object=object,.fd=-1,.bytes=physicalBytes,.rounded=rounded,
  .metadata=f->metadataBytes,.inodes=f->inodes,
  .entries=anonymous?0:f->directoryEntries,.namespaceId=l->namespaceId,
  .generation=l->namespaceGeneration,.epoch=l->namespaceEpoch,.category=category,
  .sourceToken=f->sourceToken,.state=R422_META_RESERVED,.anonymous=(unsigned)anonymous,
  .dimensionEvidence=R40_ALL,.referenceUnknown=1,
  .parentDev=l->dev,.parentIno=l->ino,.parentMount=l->mount};
 if(!r40_add(rounded,next.metadata,&next.chargedStorage))return R39_OVER_LIMIT;
 if(anonymous)next.memory=next.chargedStorage;
 R40ProviderQuantity used,q={rounded,next.metadata,next.inodes,next.entries};
 if(!r422_dimensions_used(category,&used))return R39_CAPACITY_UNKNOWN;
 if(!r422_dimensions_fit(&used,&q,&p->receipt.categories[category]))return R39_OVER_LIMIT;
 p->pending=next;return R39_OK;
}
static void r422_cancel_unissued(void){
 /* Cancels ONLY an unissued intent. A committed obligation is never undone. */
 if(!metadata_pool422.pending.reservation)
  memset(&metadata_pool422.pending,0,sizeof(metadata_pool422.pending));
}
static int r422_reserve_hook(R39Ledger *l,unsigned index,const R39Obligation *next){
 if(l!=&engine39||!next||index>=R39_SLOTS)return R39_BAD_STATE;
 R422MetadataPool *p=&metadata_pool422;
 if(p->guardian!=getpid()||p->state==R422_META_QUARANTINED)
  return R39_CAPACITY_UNKNOWN;
 unsigned storage=0;for(unsigned c=0;c<10;c++)storage|=next->bytes[R39_STORAGE][c]!=0;
 if(!storage)return R39_OK; /* no metadata claim for pure memory obligations */
 if(!r422_provider_ready(p->receipt.epoch)||
  p->receipt.expires<=(uint64_t)time(NULL))return R39_CAPACITY_UNKNOWN;
 R422MetadataSlot *slot=&p->slots[R422_BOOTSTRAP_SLOTS+index];
 if(slot->reservation&&slot->state!=R422_META_RELEASED)return R39_BAD_STATE;
 R40ProviderQuantity used;
 if(p->pending.state!=R422_META_RESERVED)return R39_CAPACITY_UNKNOWN;
 if(!r422_dimensions_used(p->pending.category,&used))return R39_CAPACITY_UNKNOWN;
 int rc=r422_candidate(index,next,&p->pending,&p->receipt,&used);if(rc)return rc;
 *slot=p->pending;slot->reservation=next->id;slot->knownDimensions=15;
 memset(&p->pending,0,sizeof(p->pending));return R39_OK;
}
static void r422_quarantine_hook(R39Ledger *l,const R39Obligation *held){
 R422MetadataSlot *s=r422_dynamic_slot(l,held->id);
 if(s&&s->reservation==held->id){s->state=R422_META_QUARANTINED;s->referenceUnknown=1;}
}
static int r422_terminal_eligible(R39Ledger *l,const R39Obligation *held){
 R422MetadataPool *p=&metadata_pool422;
 if(!held||l!=&engine39||!r39_owner(l)||p->guardian!=getpid()||held->state!=R39_HELD||
  !r424_provider_released(&provider40))return R39_BAD_STATE;
 R422MetadataSlot *s=r422_dynamic_slot(l,held->id);
 if(r424_refusal_metadata(s))return R39_BAD_STATE;
 unsigned storage=0;for(unsigned c=0;c<10;c++)storage|=held->bytes[R39_STORAGE][c]!=0;
 if(!storage)return R39_OK;
 if(!s||s->reservation!=held->id||s->epoch!=held->actorEpoch||
  s->object!=held->object||s->state!=R422_META_LOCAL_RETIRED||
  s->dimensionEvidence!=R40_ALL||s->knownDimensions!=15||
  !s->checkpoint||s->accepted.sequence!=s->checkpoint||s->fd!=-1||
  !s->accepted.context||!s->accepted.serial||!s->accepted.referenceSequence||
  s->accepted.phase!=R402_LOCAL_RELEASED||s->accepted.requested!=R402_LOCAL_RELEASED||
  s->accepted.epoch!=s->epoch||s->accepted.namespaceId!=s->namespaceId||
  s->accepted.generation!=s->generation||
  s->accepted.reservation!=s->reservation||s->accepted.object!=s->object||
  !r40_hash(s->accepted.baseHash)||!r40_hash(s->accepted.referenceHash)||
  !r40_hash(s->accepted.objectHash)||
  s->namespaceId!=p->receipt.namespaceId||s->generation!=p->receipt.generation||
  s->epoch!=p->receipt.epoch||
  provider40.state!=R40_PROVIDER_RELEASED||
  strcmp(provider40.reservation.volume,p->receipt.providerVolume)||!p->terminal||
  p->terminal(s)!=R40_REFS_NONE)return R39_BAD_STATE;
 uint64_t total;
 if(s->category>=10||!r40_add(s->rounded,s->metadata,&total)||
  total!=s->chargedStorage||!s->metadata||!s->inodes||
  (!s->anonymous&&!s->entries))return R39_BAD_STATE;
 for(unsigned c=0;c<10;c++)
  if(held->bytes[R39_STORAGE][c]!=(c==s->category?total:0)||
    held->bytes[R39_MEMORY][c]!=(c==s->category?s->memory:0))return R39_BAD_STATE;
 return R39_OK;
}
static int r422_terminal_hook(R39Ledger *l,const R39Obligation *held){
 int rc=r422_terminal_eligible(l,held);if(rc)return rc;
 unsigned storage=0;for(unsigned c=0;c<10;c++)storage|=held->bytes[R39_STORAGE][c]!=0;
 if(!storage)return R39_OK;
 R422MetadataSlot *s=r422_dynamic_slot(l,held->id);
 /* The only mutating caller is r39_destroyed AFTER complete accounting validation.
  * No close/release is retried and no metadata count is separately decremented. */
 s->state=R422_META_RELEASED;s->referenceUnknown=0;return R39_OK;
}
static const R39Lifecycle r422_lifecycle={
 r422_reserve_hook,r422_quarantine_hook,r422_terminal_hook};
static int r422_checkpoint(R40Local *,R40LocalObject *,unsigned);
static int r422_bind(R40Local *l){
 if(!l||l->issuer!=&engine39||!l->initialized||!l->journalReady||
  l->namespaceId!=metadata_pool422.receipt.namespaceId||
  l->namespaceGeneration!=metadata_pool422.receipt.generation||
  l->namespaceEpoch!=metadata_pool422.receipt.epoch)return R39_BAD_STATE;
 if(l->durable==r422_checkpoint)
  return metadata_pool422.namespaceDurable?R39_OK:R39_BAD_STATE;
 if(!l->durable||metadata_pool422.namespaceDurable)return R39_BAD_STATE;
 int rc=r39_bind_lifecycle(&engine39,&r422_lifecycle);if(rc)return rc;
 metadata_pool422.namespaceDurable=l->durable;l->durable=r422_checkpoint;
 return R39_OK;
}
/* One exact derivative object/parent relation for physical creation,
 * checkpoints and local retirement. Never recover dimensions from a path. */
static int r422_object_matches(const R422MetadataSlot *s,const R40Local *l,
 const R40LocalObject *o){
 return s&&l&&o&&s->reservation==o->reservation&&s->reservation&&
  s->object==o->generation&&s->epoch==o->epoch&&
  s->category<10&&s->category==o->category&&s->sourceToken==o->sourceToken&&
  s->sourceToken==r403_sites[s->category].token&&
  (!s->ino||(memchr(s->leaf,0,sizeof(s->leaf))&&
    memchr(o->name,0,sizeof(o->name))&&!strcmp(s->leaf,o->name)))&&
  s->namespaceId==l->namespaceId&&s->generation==l->namespaceGeneration&&
  s->epoch==l->namespaceEpoch&&s->parentDev==l->dev&&
  s->parentIno==l->ino&&s->parentMount==l->mount&&
  s->bytes==o->maximum&&s->rounded==o->rounded&&
  s->dimensionEvidence==R40_ALL&&s->knownDimensions==15;
}
static int r422_object_physical(R40Local *l,R40LocalObject *o){
 if(!l||!o)return 0;
 R422MetadataSlot *s=r422_dynamic_slot(l->issuer,o->reservation);
 if(!r422_object_matches(s,l,o)||s->state!=R422_META_RESERVED)return 0;
 if(s->anonymous){
  struct stat st;struct statx x={0};
  if(o->category!=R39_RECOVERY||o->fd<0||fstat(o->fd,&st)||
   !S_ISREG(st.st_mode)||st.st_uid!=geteuid()||st.st_nlink||
   (st.st_mode&0777)!=0600||st.st_size!=(off_t)o->maximum||
   (uint64_t)st.st_dev!=o->dev||(uint64_t)st.st_ino!=o->ino||
   syscall(SYS_statx,o->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
   !(x.stx_mask&STATX_MNT_ID)||x.stx_mnt_id!=o->mount)return 0;
 }else if(!r40_local_identity(l,o))return 0;
 s->dev=o->dev;s->ino=o->ino;s->mount=o->mount;s->fd=o->fd;
 memcpy(s->leaf,o->name,sizeof(o->name));s->state=R422_META_PHYSICAL;return 1;
}
/* Reservation equality alone cannot authorize a checkpoint for a substituted
 * physical inode/descriptor. The release transition consumes only the local
 * FD; the recorded backing identity remains charged after unlink/close. */
static int r422_physical_relation(const R422MetadataSlot *s,
 const R40LocalObject *o,unsigned phase){
 if(!s||!o)return 0;
 if(phase==R402_INTENT||phase==R402_OBJECT_CREATED||phase==R402_QUARANTINED)return 1;
 return s->dev==o->dev&&s->ino&&s->ino==o->ino&&s->mount&&s->mount==o->mount&&
  (phase==R402_LOCAL_RELEASED?o->fd==-1:
   s->fd>=0&&o->fd>=0&&s->fd==o->fd);
}
static int r422_checkpoint_with(R40Local *l,R40LocalObject *o,unsigned phase,
 int (*durable)(R40Local *,R40LocalObject *,unsigned)){
 if(!l||!o||!durable)return 0;
 R422MetadataSlot *s=r422_dynamic_slot(l->issuer,o->reservation);
 if(!r422_object_matches(s,l,o)||!r422_physical_relation(s,o,phase)||
  (s->state==R422_META_QUARANTINED&&phase!=R402_QUARANTINED)||
  s->state==R422_META_RELEASED)return 0;
 if(r424_refusal_metadata(s)&&phase>=R402_CLEANUP_INTENT&&
   phase!=R402_QUARANTINED)return 0;
 if(phase==R402_MATERIALIZED&&s->state!=R422_META_PHYSICAL)return 0;
 if(phase==R402_SYNC_COMMITTED&&s->state!=R422_META_CONSUMED&&
  s->state!=R422_META_SETTLED&&s->state!=R422_META_LOCAL_RETIRED)return 0;
 if(phase==R402_LOCAL_RELEASED&&(o->fd!=-1||
  (s->state!=R422_META_SETTLED&&s->state!=R422_META_LOCAL_RETIRED)))return 0;
 if(phase==R402_OBJECT_CREATED&& !r422_object_physical(l,o))return 0;
 uint64_t serial=r423_accepted.serial,sequence=l->journalSequence;
 if(!durable(l,o,phase)||
  !r423_matches(&r423_accepted,l,o,phase,serial,sequence)){
  (void)r39_quarantine(l->issuer,o->reservation);return 0;
 }
 s->accepted=r423_accepted;s->checkpoint=r423_accepted.sequence;
 if(phase==R402_MATERIALIZED)s->state=R422_META_CONSUMED;
 if(phase==R402_SYNC_COMMITTED&&s->state!=R422_META_LOCAL_RETIRED)
  s->state=R422_META_SETTLED;
 if(phase==R402_LOCAL_RELEASED){
  s->fd=-1;s->state=R422_META_LOCAL_RETIRED;
 }
 return 1;
}
static int r422_checkpoint(R40Local *l,R40LocalObject *o,unsigned phase){
 return r422_checkpoint_with(l,o,phase,metadata_pool422.namespaceDurable);
}
static int r422_retirement_state(const R422MetadataSlot *s,const R40Local *l,
 const R40LocalObject *o,size_t index){
 return l&&o&&index<R40_LOCAL_SLOTS&&o==&l->objects[index]&&
  r422_object_matches(s,l,o)&&o->fd==-1&&s->fd==-1&&
  l->phases[index]==R402_LOCAL_RELEASED&&s->state==R422_META_LOCAL_RETIRED;
}
static int r422_retired(R40Local *l,R40LocalObject *o){
 if(!l||!o)return 0;
 uintptr_t address=(uintptr_t)o,first=(uintptr_t)l->objects;
 if(address<first||address>=first+sizeof(l->objects)||(address-first)%sizeof(*o))
  return 0;
 size_t i=(address-first)/sizeof(*o);
 R422MetadataSlot *s=r422_dynamic_slot(l->issuer,o->reservation);
 if(r424_refusal_metadata(s))return 0;
 if(!r422_retirement_state(s,l,o,i))return 0;
 if(s->accepted.sequence!=s->checkpoint||!s->accepted.serial||
  !r423_matches(&s->accepted,l,o,R402_LOCAL_RELEASED,s->accepted.serial-1,0))return 0;
 s->fd=-1;s->state=R422_META_LOCAL_RETIRED;
 return 1; /* no r39_destroyed: all-reference/provider proof still required */
}
static int r422_anonymous_settled(uint64_t reservation,uint64_t object,uint64_t epoch,
 uint64_t ns,uint64_t generation,int fd,uint64_t dev,uint64_t ino,uint64_t mount,
 const R423Checkpoint *accepted){
 R422MetadataSlot *s=r422_dynamic_slot(&engine39,reservation);
 if(!s||s->reservation!=reservation||s->object!=object||s->epoch!=epoch||
  s->namespaceId!=ns||s->generation!=generation||s->state!=R422_META_RESERVED||
  !s->anonymous||s->category!=R39_SHM||fd<0||!ino||!mount||!accepted||
  !accepted->context||!accepted->serial||!accepted->sequence||!accepted->referenceSequence||
  accepted->requested!=R402_RPC_CHECKPOINT||accepted->phase!=R402_MATERIALIZED||
  accepted->epoch!=epoch||accepted->namespaceId!=ns||accepted->generation!=generation||
   accepted->serial<=s->accepted.serial||
  accepted->reservation!=reservation||accepted->object!=object||
  !r40_hash(accepted->baseHash)||!r40_hash(accepted->referenceHash)||
  !r40_hash(accepted->objectHash))return 0;
 /* Actual SHM caller has just checked seals, size, blocks and backing identity
  * and committed the exact reference image. No physical fact comes from IPC. */
 s->fd=fd;s->dev=dev;s->ino=ino;s->mount=mount;
 s->accepted=*accepted;s->checkpoint=accepted->sequence;
 s->state=R422_META_SETTLED;return 1;
}
static int r422_anonymous_retired(uint64_t reservation,uint64_t object,uint64_t epoch,
 const R423Checkpoint *accepted){
 R422MetadataSlot *s=r422_dynamic_slot(&engine39,reservation);
 if(!s||s->reservation!=reservation||s->object!=object||s->epoch!=epoch||
  !s->anonymous||s->category!=R39_SHM||s->state!=R422_META_SETTLED||!accepted||
  !accepted->context||accepted->serial<=s->accepted.serial||
  accepted->requested!=R402_RPC_CHECKPOINT||accepted->phase!=R402_LOCAL_RELEASED||
  accepted->reservation!=reservation||accepted->object!=object||
  accepted->epoch!=epoch||accepted->namespaceId!=s->namespaceId||
  accepted->generation!=s->generation||accepted->sequence<=s->checkpoint||
  accepted->referenceSequence<=s->accepted.referenceSequence||
  !r40_hash(accepted->baseHash)||!r40_hash(accepted->referenceHash)||
  !r40_hash(accepted->objectHash))return 0;
 s->fd=-1;s->checkpoint=accepted->sequence;s->accepted=*accepted;
 s->state=R422_META_LOCAL_RETIRED;
 return 1; /* descriptor/graph disposition only; retains the canonical hold */
}
static int r422_recover_inventory(const R403NamespaceImage *im){
 if(!im||!im->epoch||!im->namespaceId||!im->generation)return 0;
 R422MetadataPool *p=&metadata_pool422;
 for(unsigned i=0;i<R39_SLOTS;i++){
  const R39Obligation *o=&im->ledger.obligations[i];
  if(o->state!=R39_HELD&&o->state!=R39_QUARANTINED)continue;
  R422MetadataSlot *s=&p->slots[R422_BOOTSTRAP_SLOTS+i];
  if(s->reservation&&(s->reservation!=o->id||s->object!=o->object||
    s->epoch!=o->actorEpoch||s->namespaceId!=im->namespaceId||
    s->generation!=im->generation))return r422_metadata_poison();
  if(!s->reservation)*s=(R422MetadataSlot){.reservation=o->id,.object=o->object,
   .epoch=o->actorEpoch,.namespaceId=im->namespaceId,.generation=im->generation,
   .fd=-1,.dimensionEvidence=0,.category=R39_CATEGORIES};
  /* Recovered inventory cannot manufacture per-dimension authority from a
   * combined ledger byte count. Only a retained exact accepted image can
   * preserve its separately proved quantities; all other facts stay UNKNOWN.
   * A subsequent record for another object is not the same checkpoint. */
  unsigned known=0;
  if(s->accepted.sequence==im->sequence&&r40_hash(im->sha)&&
    !strcmp(s->accepted.baseHash,im->sha)&&s->accepted.index<R40_LOCAL_SLOTS&&
    s->accepted.epoch==im->epoch&&s->accepted.namespaceId==im->namespaceId&&
    s->accepted.generation==im->generation&&s->accepted.reservation==s->reservation&&
    s->accepted.object==s->object&&s->accepted.serial&&s->accepted.context&&
    s->accepted.referenceSequence){
   const R40LocalObject *object=&im->objects[s->accepted.index];
   char hash[65];r423_object_hash(object,hash);
   if(s->category<10&&s->anonymous<=1&&object->reservation==s->reservation&&object->generation==s->object&&
     object->sourceToken==s->sourceToken&&object->category==s->category&&
     object->epoch==s->epoch&&s->sourceToken==r403_sites[s->category].token&&
     object->dev==s->dev&&object->ino==s->ino&&object->mount==s->mount&&
     !strcmp(hash,s->accepted.objectHash)&&
     im->phases[s->accepted.index]==s->accepted.phase&&
     s->dimensionEvidence==R40_ALL){
    uint64_t total;
    if(object->maximum==s->bytes&&object->rounded==s->rounded)known|=1;
    unsigned charges=1;
    if(!r40_add(s->rounded,s->metadata,&total)||!s->rounded||!s->metadata||
      total!=s->chargedStorage)charges=0;
    else for(unsigned c=0;c<10;c++)
      if(o->bytes[R39_STORAGE][c]!=(c==s->category?total:0)||
        o->bytes[R39_MEMORY][c]!=(c==s->category?s->memory:0))charges=0;
    if(charges)known|=2;
    if(s->inodes)known|=4;
    if(s->entries||s->anonymous)known|=8;
   }
  }
  s->knownDimensions=known;if(known!=15)s->dimensionEvidence=0;
  s->state=R422_META_QUARANTINED;s->referenceUnknown=1;
 }
 p->state=R422_META_QUARANTINED;return 1;
}
#endif
