/* Guardian SHM page/lock service. Same authenticated session dispatcher,
 * R39 issuer and durable reference journal as ordinary file operations.
 * A memfd is NOT an external/provider reservation. Unknown native plans
 * refuse before reserve/memfd/ftruncate/fallocate/SCM effects. */
#ifndef RAHAL_GUARDIAN_SHARED420
#define RAHAL_GUARDIAN_SHARED420
#include <linux/memfd.h>
#include <sys/mman.h>
_Static_assert(SQLITE_SHM_NLOCK==8,"frozen SQLite WAL lock cardinality");
/* A terminal object is still a ledger/recovery obligation, not a free slot.
 * Distinguish it from the one current backing for this MAIN generation.
 * A later WAL lifetime may allocate a separately charged fresh object; it
 * must never resurrect the consumed descriptor or erase the tombstone. */
static R420NativeShared *r420_shared_for(R40LocalObject *main){
 if(!main||main->category!=R39_MAIN||main->state!=R39_HELD||
   !main->reservation||!main->generation)return NULL;
 R420NativeShared *found=NULL;
 for(unsigned i=0;i<R420_SHARED_OBJECTS;i++){
  R420SharedObjectRecord *o=&r420_shared_objects[i].record;
  if(o->live&&!o->descriptorClosed&&o->mainReservation==main->reservation&&
    o->mainGeneration==main->generation){
   if(found)return NULL; /* caller independently rejects duplicate backing */
   found=&r420_shared_objects[i];
  }
 }
 return found;
}
static int r421_shared_graph(R420NativeShared *b,int requireTerminal){
 if(!b||(requireTerminal!=0&&requireTerminal!=1))return 0;
 const R420SharedObjectRecord *o=&b->record;
 if(!o->live||o->quarantined||!o->reservation||!o->generation||!o->epoch||
   !o->namespaceId||!o->namespaceGeneration||!o->mainReservation||!o->mainGeneration||
   !o->ino||!o->mount||o->capacity!=R420_SHM_CAPACITY||
   o->presentPages>R420_SHM_PAGES||o->descriptorClosed>1||
   (o->descriptorClosed?b->fd!=-1:b->fd<0))return 0;
 for(unsigned s=0;s<R417_SESSIONS;s++)for(unsigned n=0;n<R415_REFS;n++){
  const R415Reference *r=&r417_services[s].refs[n];
  const R420SharedReferenceRecord *m=&r->shared;
  if(m->identity.reservation!=o->reservation)continue;
  if(!m->state||m->state>R420_MAP_QUARANTINED||
    !m->identity.lease||m->identity.pageBytes!=R420_SHM_PAGE_BYTES||
    !r->object||!r->connection||!r->ofdGeneration||
    r->object->reservation!=o->mainReservation||
    r->object->generation!=o->mainGeneration||r->object->epoch!=o->epoch||
    r->object->category!=R39_MAIN||
    !r417_services[s].bound||r417_services[s].poisoned||
    !r417_services[s].identity.live||r417_services[s].identity.poisoned||
    !r417_services[s].identity.id||
    ((m->sharedLocks|m->exclusiveLocks)&~((1U<<SQLITE_SHM_NLOCK)-1U))||
    (m->sharedLocks&m->exclusiveLocks))return 0;
  if(m->state==R420_MAP_TERMINAL){
   if(m->pendingSequence||m->mapped[0]||m->mapped[1]||
     m->sharedLocks||m->exclusiveLocks)return 0;
  }else if(r->terminal||r->closed||r->fd<0)return 0;
  if((m->pendingSequence&&m->pendingPage>=R420_SHM_PAGES)||
    (m->state==R420_MAP_UNMAPPING&&!m->pendingSequence))return 0;
  for(unsigned page=o->presentPages;page<R420_SHM_PAGES;page++)
   if(m->mapped[page/64]&(UINT64_C(1)<<(page%64)))return 0;
  /* One connection/reference identity per session. Inode equality cannot
   * collapse two real owners or bless a duplicated bookkeeping slot. */
  for(unsigned n2=n+1;n2<R415_REFS;n2++){
   const R415Reference *other=&r417_services[s].refs[n2];
   if(other->object&&other->connection==r->connection)return 0;
  }
  if(m->identity.generation!=o->generation||m->identity.epoch!=o->epoch||
    m->identity.namespaceId!=o->namespaceId||
    m->identity.namespaceGeneration!=o->namespaceGeneration||
    m->identity.mainReservation!=o->mainReservation||
    m->identity.mainGeneration!=o->mainGeneration||
    m->identity.dev!=o->dev||m->identity.ino!=o->ino||
    m->identity.mount!=o->mount||m->identity.capacity!=o->capacity||
    m->identity.session!=r417_services[s].identity.id||
    m->state==R420_MAP_QUARANTINED||m->cleanup)return 0;
  if(requireTerminal&&(m->state!=R420_MAP_TERMINAL||m->pendingSequence||
    m->mapped[0]||m->mapped[1]||m->sharedLocks||m->exclusiveLocks||r->ticket||
    r->operationState||!r->object||r->object->rpcTicket||r->object->rpcCleanup||
    r417_services[s].poisoned||r417_services[s].identity.poisoned||
    !r417_services[s].identity.live))return 0;
 }
 return 1;
}
static int r421_shared_parent(const R40LocalObject *main,const R420SharedObjectRecord *o){
 return main&&o&&main->category==R39_MAIN&&main->state==R39_HELD&&
  main->reservation&&main->generation&&main->epoch==local40.namespaceEpoch&&
  o->mainReservation==main->reservation&&o->mainGeneration==main->generation&&
  o->epoch==main->epoch&&o->namespaceId==local40.namespaceId&&
  o->namespaceGeneration==local40.namespaceGeneration;
}
/* A consumed descriptor is not evidence that an old page offer was revoked.
 * Retired generations must have a completely terminal reference graph before
 * a *new slot and reservation* may be created for the same MAIN. Old slots,
 * generations and charges remain inventoried until actual release authority. */
static int r421_shared_main_graph(R40LocalObject *main){
 if(!main||main->category!=R39_MAIN||main->state!=R39_HELD||
   !main->reservation||!main->generation||main->epoch!=local40.namespaceEpoch)return 0;
 unsigned active=0;
 for(unsigned i=0;i<R420_SHARED_OBJECTS;i++){
  R420NativeShared *b=&r420_shared_objects[i];R420SharedObjectRecord *o=&b->record;
  if(!o->live||o->mainReservation!=main->reservation||
    o->mainGeneration!=main->generation)continue;
  if(!r421_shared_parent(main,o))return 0;
  if(o->descriptorClosed){
   if(b->fd!=-1||!o->deleteRequested||!o->cleanup||!r421_shared_graph(b,1))return 0;
  }else if(++active>1||!r421_shared_graph(b,0))return 0;
 }
 return 1;
}
static int r420_shared_identity(R420NativeShared *b){
 struct stat s;struct statx x={0};R420SharedObjectRecord *o=&b->record;
 const R39Obligation *hold=r39_find(&engine39,o->reservation);
 return o->live&&!o->quarantined&&!o->descriptorClosed&&b->fd>=0&&
  hold&&hold->state==R39_HELD&&hold->object==o->generation&&
  hold->actorEpoch==o->epoch&&hold->bytes[R39_STORAGE][R39_SHM]>=o->capacity&&
  hold->bytes[R39_MEMORY][R39_SHM]>=o->capacity&&
  !fstat(b->fd,&s)&&S_ISREG(s.st_mode)&&s.st_uid==geteuid()&&!s.st_nlink&&
  (s.st_mode&0777)==0600&&(uint64_t)s.st_dev==o->dev&&(uint64_t)s.st_ino==o->ino&&
  s.st_size==(off_t)o->capacity&&
  fcntl(b->fd,F_GET_SEALS)==(F_SEAL_GROW|F_SEAL_SHRINK|F_SEAL_SEAL)&&
  !syscall(SYS_statx,b->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)&&
  (x.stx_mask&STATX_MNT_ID)&&x.stx_mnt_id==o->mount;
}
static int r420_shared_poison(R415Reference *r,R420NativeShared *b,uint64_t sequence){
 if(b){
  b->record.quarantined=1;b->record.cleanup=sequence;
  if(b->record.reservation)(void)r39_quarantine(&engine39,b->record.reservation);
 }
 if(r){
  if(r->shared.identity.lease){
   r->shared.state=R420_MAP_QUARANTINED;r->shared.cleanup=sequence;
  }
  (void)r415_quarantine(r,sequence);
 }
 (void)r418_reference_commit(&bootstrap403);
 return SQLITE_IOERR;
}
/* Derive the SHM witness from the exact accepted base/reference pair, not a
 * bootstrap metadata sequence or an acknowledged application callback. */
static int r423_shared_checkpoint(R420NativeShared *b,unsigned phase,R423Checkpoint *out){
 if(!b||!out||b<r420_shared_objects||b>=r420_shared_objects+R420_SHARED_OBJECTS||
  bootstrap403.references.uncertain||bootstrap403.references.busy||
  r423_accepted.sequence!=bootstrap403.sequence||
  r423_accepted.referenceSequence!=bootstrap403.references.sequence||
  strcmp(r423_accepted.baseHash,bootstrap403.work[0].sha)||
  strcmp(r423_accepted.referenceHash,bootstrap403.references.work[0].sha))return 0;
 unsigned index=(unsigned)(b-r420_shared_objects);
 const R420SharedObjectRecord *record=&bootstrap403.references.work[0].sharedObjects[index];
 if(memcmp(record,&b->record,sizeof(*record))||
  r423_accepted.reservation!=record->mainReservation||
  r423_accepted.object!=record->mainGeneration||
  r423_accepted.requested!=R402_RPC_CHECKPOINT||
  record->epoch!=local40.namespaceEpoch||record->namespaceId!=local40.namespaceId||
  record->namespaceGeneration!=local40.namespaceGeneration||
  record->quarantined||!record->live||
  (phase==R402_LOCAL_RELEASED&&(!record->descriptorClosed||b->fd!=-1)))return 0;
 *out=r423_accepted;out->reservation=record->reservation;out->object=record->generation;
 out->index=index;out->phase=phase;
 A24Sha hash;a24sha_init(&hash);
 a24sha_update(&hash,(const unsigned char *)record,sizeof(*record));
 a24sha_final(&hash,out->objectHash);return 1;
}
static int r423_shared_note(R40LocalObject *main){
 for(unsigned i=0;i<R420_SHARED_OBJECTS;i++){
  R420NativeShared *b=&r420_shared_objects[i];
  if(!b->record.live||b->record.mainReservation!=main->reservation||
    b->record.mainGeneration!=main->generation||b->record.descriptorClosed)continue;
  R422MetadataSlot *s=r422_dynamic_slot(&engine39,b->record.reservation);
  if(!s||s->state==R422_META_RESERVED)continue;
  R423Checkpoint accepted;
  if(s->state!=R422_META_SETTLED||
    !r423_shared_checkpoint(b,R402_RPC_CHECKPOINT,&accepted)||
    accepted.sequence<=s->checkpoint||
    accepted.referenceSequence<=s->accepted.referenceSequence)return 0;
  s->accepted=accepted;s->checkpoint=accepted.sequence;
 }
 return 1;
}
static int r420_shared_create(R415Reference *r,uint64_t sequence,R420NativeShared **out){
 R40FilePlan *p=&local40.plans[R39_SHM];
 const char *source=r403_site_hash(&r403_sites[R39_SHM]);
 if(!r421_shared_main_graph(r->object)||
   !r408_dynamic_site(R39_SHM,r403_sites[R39_SHM].token,
    R403_SCOPE_SCRATCH,R403_CREATE)||
   !r39_complete_policy(&engine39)||!local40.metadataReserved||
   !r403_metadata_valid(&bootstrap403)||!r403_provider_valid(&bootstrap403)||
   p->evidence!=R40_ALL||p->dimensionEvidence!=R40_ALL||
   !r40_hash(source)||!p->sourceHash||strcmp(p->sourceHash,source)||
   p->sourceToken!=r403_sites[R39_SHM].token||p->maximumBytes<R420_SHM_CAPACITY||
   !p->maximumObjects||!p->metadataBytes||!p->inodes||!p->directoryEntries||
   !p->providerCow||!p->providerSnapshots||!p->providerReplication||
   local40.sequence==UINT64_MAX)return SQLITE_FULL;
 unsigned slot=R420_SHARED_OBJECTS,count=0;
 for(unsigned i=0;i<R420_SHARED_OBJECTS;i++){
  if(r420_shared_objects[i].record.live)count++;
  else if(slot==R420_SHARED_OBJECTS)slot=i;
 }
 if(slot==R420_SHARED_OBJECTS||count>=p->maximumObjects)return SQLITE_FULL;
 uint64_t request[R39_DOMAINS][R39_CATEGORIES]={{0}},id=0;
 if(!r40_add(R420_SHM_CAPACITY,p->metadataBytes,&request[R39_MEMORY][R39_SHM]))
  return SQLITE_FULL;
 request[R39_STORAGE][R39_SHM]=request[R39_MEMORY][R39_SHM];
 uint64_t generation=local40.sequence+1;
 if(r422_plan(&local40,R39_SHM,generation,R420_SHM_CAPACITY,1)!=R39_OK)
  return SQLITE_FULL;
 int reserved=r39_reserve(&engine39,generation,state.ownerStart,request,&id);
 r422_cancel_unissued();
 if(reserved!=R39_OK)return SQLITE_FULL;
 local40.sequence=generation;
 R420NativeShared *b=&r420_shared_objects[slot];b->fd=-1;
 b->record=(R420SharedObjectRecord){.live=1,.reservation=id,.generation=generation,
  .mainReservation=r->object->reservation,.mainGeneration=r->object->generation,
  .capacity=R420_SHM_CAPACITY,.epoch=state.ownerStart,.namespaceId=local40.namespaceId,
  .namespaceGeneration=local40.namespaceGeneration};
 /* Reserve + record intent BEFORE allocating any shared backing. */
 if(r39_authorize_effect(&engine39,id,generation,state.ownerStart,R39_SHM,
   R420_SHM_CAPACITY,R420_SHM_CAPACITY)!=R39_OK)
  return r420_shared_poison(r,b,sequence);
 if(!r415_journal(r->object,R402_SYNC_COMMITTED))
  return r420_shared_poison(r,b,sequence);
 b->fd=(int)syscall(SYS_memfd_create,"rahal-guardian-shm",MFD_CLOEXEC|MFD_ALLOW_SEALING);
 struct stat s;struct statx x={0};
 if(b->fd<0||fchmod(b->fd,0600)||ftruncate(b->fd,R420_SHM_CAPACITY)||
   fallocate(b->fd,0,0,R420_SHM_CAPACITY)||
   fcntl(b->fd,F_ADD_SEALS,F_SEAL_GROW|F_SEAL_SHRINK|F_SEAL_SEAL)||
   fstat(b->fd,&s)||s.st_blocks<0||(uint64_t)s.st_blocks<R420_SHM_CAPACITY/512||
   syscall(SYS_statx,b->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||
   !(x.stx_mask&STATX_MNT_ID))return r420_shared_poison(r,b,sequence);
 b->record.dev=s.st_dev;b->record.ino=s.st_ino;b->record.mount=x.stx_mnt_id;
 R423Checkpoint accepted;
 if(!r420_shared_identity(b)||!r415_journal(r->object,R402_SYNC_COMMITTED)||
   !r423_shared_checkpoint(b,R402_MATERIALIZED,&accepted)||
   !r422_anonymous_settled(id,generation,state.ownerStart,local40.namespaceId,
    local40.namespaceGeneration,b->fd,b->record.dev,b->record.ino,b->record.mount,&accepted))
  return r420_shared_poison(r,b,sequence);
 *out=b;return SQLITE_OK;
}
static int r420_shared_locks(R415Reference *r,const R415Frame *q){
 R420SharedReferenceRecord *m=&r->shared;
 if(q->offset<0||q->length<=0||q->length>SQLITE_SHM_NLOCK||
   q->offset>SQLITE_SHM_NLOCK-q->length||
   (q->flags!=(SQLITE_SHM_LOCK|SQLITE_SHM_SHARED)&&
    q->flags!=(SQLITE_SHM_LOCK|SQLITE_SHM_EXCLUSIVE)&&
    q->flags!=(SQLITE_SHM_UNLOCK|SQLITE_SHM_SHARED)&&
    q->flags!=(SQLITE_SHM_UNLOCK|SQLITE_SHM_EXCLUSIVE)))return SQLITE_IOERR_SHMLOCK;
 unsigned mask=((1U<<(unsigned)q->length)-1U)<<(unsigned)q->offset;
 int lock=!!(q->flags&SQLITE_SHM_LOCK),exclusive=!!(q->flags&SQLITE_SHM_EXCLUSIVE);
 if((exclusive?m->sharedLocks:m->exclusiveLocks)&mask)return SQLITE_IOERR_SHMLOCK;
 if(lock){
  for(unsigned s=0;s<R417_SESSIONS;s++)for(unsigned n=0;n<R415_REFS;n++){
   R420SharedReferenceRecord *other=&r417_services[s].refs[n].shared;
   if(other==m||!other->state||other->state==R420_MAP_TERMINAL||
     other->identity.reservation!=m->identity.reservation)continue;
   if(other->identity.generation!=m->identity.generation||
     other->identity.epoch!=m->identity.epoch||
     other->identity.namespaceId!=m->identity.namespaceId||
     other->identity.namespaceGeneration!=m->identity.namespaceGeneration||
     other->state==R420_MAP_QUARANTINED)return SQLITE_IOERR_SHMLOCK;
   if((other->exclusiveLocks&mask)||(exclusive&&(other->sharedLocks&mask)))
    return SQLITE_BUSY; /* real conflict only, never transport uncertainty */
  }
  if(exclusive)m->exclusiveLocks|=mask;else m->sharedLocks|=mask;
 }else{
  if(exclusive)m->exclusiveLocks&=~mask;else m->sharedLocks&=~mask;
 }
 return SQLITE_OK;
}
static int r420_shared_service(const R415Frame *q,R415Frame *reply,int *right){
 R415Reference *r=r415_reference(q);
 if(!r||!r->object||r->object->category!=R39_MAIN||r->fd<0||r->closed||
   r->ticket||r->object->rpcTicket||q->ticket||q->dataBytes!=4096||
   q->action<R420_SHARED_MAP||q->action>R420_SHARED_QUARANTINE||
   !r415_fd_valid(r))return SQLITE_AUTH;
 if(!r421_shared_main_graph(r->object))return SQLITE_IOERR_SHMMAP;
 R420NativeShared *b=r420_shared_for(r->object);
 R420SharedReferenceRecord *m=&r->shared;
 if(q->action==R420_SHARED_QUARANTINE)return r420_shared_poison(r,b,q->sequence);
 if(m->state==R420_MAP_QUARANTINED)return SQLITE_IOERR;
 if(q->action==R420_SHARED_MAP){
  if(b&&r39_authorize_effect(&engine39,b->record.reservation,b->record.generation,
    state.ownerStart,R39_SHM,b->record.capacity,b->record.capacity)!=R39_OK)
   return r420_shared_poison(r,b,q->sequence);
  if(q->sequence>INT64_MAX||q->offset<0||q->offset>=R420_SHM_PAGES||
    q->length!=R420_SHM_PAGE_BYTES||
    q->flags>1||q->observed||m->pendingSequence||m->state==R420_MAP_UNMAPPING)
   return SQLITE_IOERR_SHMMAP;
  unsigned page=(unsigned)q->offset;
  if(!q->flags&&(!b||page>=b->record.presentPages))return SQLITE_OK; /* OK/NULL */
  if(!b){
   int rc=r420_shared_create(r,q->sequence,&b);
   if(rc!=SQLITE_OK)return rc;
  }
  if(!r420_shared_identity(b))return r420_shared_poison(r,b,q->sequence);
  if(!m->state||m->state==R420_MAP_TERMINAL){
   *m=(R420SharedReferenceRecord){.state=R420_MAP_OFFERED,.identity={
    .lease=q->sequence,.reservation=b->record.reservation,.generation=b->record.generation,
    .dev=b->record.dev,.ino=b->record.ino,.mount=b->record.mount,.capacity=b->record.capacity,
    .pageBytes=R420_SHM_PAGE_BYTES,.mainReservation=r->object->reservation,
    .mainGeneration=r->object->generation,.namespaceId=local40.namespaceId,
    .namespaceGeneration=local40.namespaceGeneration,.epoch=state.ownerStart,
    .session=r415_active->identity.id}};
  }
  if(m->identity.reservation!=b->record.reservation||
    m->identity.generation!=b->record.generation||
    m->identity.epoch!=b->record.epoch||
    m->identity.namespaceId!=b->record.namespaceId||
    m->identity.namespaceGeneration!=b->record.namespaceGeneration||
    m->identity.session!=r415_active->identity.id)
   return r420_shared_poison(r,b,q->sequence);
  /* Full capacity was physically allocated before first exposure. Logical
   * page visibility never performs an unreserved ftruncate/growth. */
  if(page>=b->record.presentPages)b->record.presentPages=page+1;
  m->pendingSequence=q->sequence;m->pendingPage=page;
  if(!r415_journal(r->object,R402_SYNC_COMMITTED))
   return r420_shared_poison(r,b,q->sequence);
  memcpy(reply->data,&m->identity,sizeof(m->identity));reply->dataBytes=sizeof(m->identity);
  reply->fdCount=1;reply->fdPurpose=R420_SHARED_OBJECT_FD;reply->observed=1;
  *right=b->fd;return SQLITE_OK; /* ownership offer, not a mapping receipt */
 }
 if(!b||!r420_shared_identity(b)||!m->state||m->state==R420_MAP_TERMINAL||
   q->observed<=0||(uint64_t)q->observed!=m->identity.lease)
  return SQLITE_IOERR;
 if(q->action==R420_SHARED_CONFIRM||q->action==R420_SHARED_CANCEL){
  if(!m->pendingSequence||q->offset!=m->pendingPage||
    q->length!=R420_SHM_PAGE_BYTES||q->flags)return SQLITE_IOERR_SHMMAP;
  if(q->action==R420_SHARED_CONFIRM)r420_shared_set(m->mapped,m->pendingPage);
  m->pendingSequence=0;m->state=R420_MAP_CONFIRMED;
 }else if(q->action==R420_SHARED_LOCK){
  if(m->pendingSequence||m->state!=R420_MAP_CONFIRMED||
    !(m->mapped[0]|m->mapped[1]))return SQLITE_IOERR_SHMLOCK;
  /* Record a pending transition before changing the process-wide lock graph. */
  m->pendingSequence=q->sequence;
  if(!r415_journal(r->object,R402_SYNC_COMMITTED))
   return r420_shared_poison(r,b,q->sequence);
  int rc=r420_shared_locks(r,q);m->pendingSequence=0;
  if(!r415_journal(r->object,R402_SYNC_COMMITTED))
   return r420_shared_poison(r,b,q->sequence);
  return rc;
 }else if(q->action==R420_SHARED_UNMAP_BEGIN){
  if(q->offset||q->length||q->flags>1||m->pendingSequence||
    m->state!=R420_MAP_CONFIRMED)return SQLITE_IOERR_SHMMAP;
  m->state=R420_MAP_UNMAPPING;m->pendingSequence=q->sequence;
  m->deleteRequested=q->flags;
 }else if(q->action==R420_SHARED_UNMAP_END){
  if(q->offset||q->length||q->flags||m->state!=R420_MAP_UNMAPPING||
    !m->pendingSequence)return SQLITE_IOERR_SHMMAP;
  m->mapped[0]=m->mapped[1]=0;m->sharedLocks=m->exclusiveLocks=0;
  m->pendingSequence=0;m->state=R420_MAP_TERMINAL;
  if(m->deleteRequested)b->record.deleteRequested=1;
 }else return SQLITE_AUTH;
 if(!r415_journal(r->object,R402_SYNC_COMMITTED))
  return r420_shared_poison(r,b,q->sequence);
 if(q->action==R420_SHARED_UNMAP_END&&b->record.deleteRequested){
  if(r421_shared_graph(b,1)){
   /* All exact native map/FD holders have acknowledged terminal unmap.
    * Record a cleanup obligation BEFORE consuming Guardian's last FD.
    * External/provider release is deliberately not inferred here. */
   b->record.cleanup=q->sequence;
   if(!r415_journal(r->object,R402_SYNC_COMMITTED))
    return r420_shared_poison(r,b,q->sequence);
   int fd=b->fd;b->fd=-1;
   if(close(fd))return r420_shared_poison(r,b,q->sequence);
   b->record.descriptorClosed=1;
   R423Checkpoint accepted;
   if(!r415_journal(r->object,R402_SYNC_COMMITTED)||
     !r423_shared_checkpoint(b,R402_LOCAL_RELEASED,&accepted)||
     !r422_anonymous_retired(b->record.reservation,b->record.generation,state.ownerStart,&accepted))
    return r420_shared_poison(r,b,q->sequence);
  }
 }
 return SQLITE_OK;
}
#endif
