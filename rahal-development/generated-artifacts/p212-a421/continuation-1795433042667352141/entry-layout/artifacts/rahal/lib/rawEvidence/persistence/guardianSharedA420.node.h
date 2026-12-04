/* Guardian SHM page/lock service. Same authenticated session dispatcher,
 * R39 issuer and durable reference journal as ordinary file operations.
 * A memfd is NOT an external/provider reservation. Unknown native plans
 * refuse before reserve/memfd/ftruncate/fallocate/SCM effects. */
#ifndef RAHAL_GUARDIAN_SHARED420
#define RAHAL_GUARDIAN_SHARED420
#include <linux/memfd.h>
#include <sys/mman.h>
_Static_assert(SQLITE_SHM_NLOCK==8,"frozen SQLite WAL lock cardinality");
static R420NativeShared *r420_shared_for(R40LocalObject *main){
 for(unsigned i=0;i<R420_SHARED_OBJECTS;i++){
  R420SharedObjectRecord *o=&r420_shared_objects[i].record;
  if(o->live&&o->mainReservation==main->reservation&&o->mainGeneration==main->generation)
   return &r420_shared_objects[i];
 }
 return NULL;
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
static int r420_shared_create(R415Reference *r,uint64_t sequence,R420NativeShared **out){
 R40FilePlan *p=&local40.plans[R39_SHM];
 const char *source=r403_site_hash(&r403_sites[R39_SHM]);
 if(!r408_dynamic_site(R39_SHM,r403_sites[R39_SHM].token,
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
 uint64_t generation=++local40.sequence;
 if(r39_reserve(&engine39,generation,state.ownerStart,request,&id)!=R39_OK)
  return SQLITE_FULL;
 R420NativeShared *b=&r420_shared_objects[slot];b->fd=-1;
 b->record=(R420SharedObjectRecord){.live=1,.reservation=id,.generation=generation,
  .mainReservation=r->object->reservation,.mainGeneration=r->object->generation,
  .capacity=R420_SHM_CAPACITY,.epoch=state.ownerStart,.namespaceId=local40.namespaceId,
  .namespaceGeneration=local40.namespaceGeneration};
 /* Reserve + record intent BEFORE allocating any shared backing. */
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
 if(!r420_shared_identity(b)||!r415_journal(r->object,R402_SYNC_COMMITTED))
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
   if(other->state==R420_MAP_QUARANTINED)return SQLITE_IOERR_SHMLOCK;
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
 R420NativeShared *b=r420_shared_for(r->object);
 R420SharedReferenceRecord *m=&r->shared;
 if(q->action==R420_SHARED_QUARANTINE)return r420_shared_poison(r,b,q->sequence);
 if(m->state==R420_MAP_QUARANTINED)return SQLITE_IOERR;
 if(q->action==R420_SHARED_MAP){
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
  if(m->identity.reservation!=b->record.reservation)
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
  unsigned live=0;
  for(unsigned s=0;s<R417_SESSIONS;s++)for(unsigned n=0;n<R415_REFS;n++){
   R415Reference *other=&r417_services[s].refs[n];
   R420SharedReferenceRecord *held=&other->shared;
   if(held->identity.reservation!=b->record.reservation)continue;
   if(held->state!=R420_MAP_TERMINAL||held->pendingSequence||
     held->sharedLocks||held->exclusiveLocks||held->mapped[0]||held->mapped[1]||
     other->ticket)live++;
  }
  if(!live){
   /* All exact native map/FD holders have acknowledged terminal unmap.
    * Record a cleanup obligation BEFORE consuming Guardian's last FD.
    * External/provider release is deliberately not inferred here. */
   b->record.cleanup=q->sequence;
   if(!r415_journal(r->object,R402_SYNC_COMMITTED))
    return r420_shared_poison(r,b,q->sequence);
   int fd=b->fd;b->fd=-1;
   if(close(fd))return r420_shared_poison(r,b,q->sequence);
   b->record.descriptorClosed=1;
   if(!r415_journal(r->object,R402_SYNC_COMMITTED))
    return r420_shared_poison(r,b,q->sequence);
  }
 }
 return SQLITE_OK;
}
#endif
