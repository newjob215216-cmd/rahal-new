/* Actual Guardian-owned retainer view. No claims about kernel COW release,
 * arbitrary inherited holders, allocator reclamation or provider capacity.
 * This is a NECESSARY local check before the separate native all-holder
 * authority, not its replacement and not a new admission/release issuer.
 * Every table below is the actual production table; no caller supplies a
 * "closed" boolean or a fabricated inventory. No entries are cleared here. */
#ifndef RAHAL_GUARDIAN_HOLDERS428
#define RAHAL_GUARDIAN_HOLDERS428
enum {R428_SESSION=1,R428_REFERENCE=2,R428_MAPPING=4,R428_LAUNCH=8,
 R428_OBJECT=16,R428_ALIAS=32,R428_SOURCE=64,R428_IDENTITY=128};
typedef struct {
 uint64_t epoch,namespaceId,generation;
 unsigned open,unknown,sessions,references,mappings,launches,objects,aliases;
} R428Holders;
static int r438_shared_locally_retired(const R420NativeShared *s){
 const R420SharedObjectRecord *o=&s->record;
 const R39Obligation *hold=r39_find(&engine39,o->reservation);
 if(!o->descriptorClosed||s->fd!=-1||!o->deleteRequested||!o->cleanup||
   o->quarantined||!hold||hold->object!=o->generation||hold->actorEpoch!=o->epoch||
   !r421_shared_graph((R420NativeShared *)s,1))return 0;
 unsigned matches=0;
 for(unsigned n=0;n<R422_METADATA_SLOTS;n++){
  const R422MetadataSlot *slot=&metadata_pool422.slots[n];
  if(slot->reservation!=o->reservation)continue;
  if(slot->object!=o->generation||slot->epoch!=o->epoch||
    slot->namespaceId!=o->namespaceId||slot->generation!=o->namespaceGeneration||
    !((slot->state==R422_META_LOCAL_RETIRED&&hold->state==R39_HELD)||
      (slot->state==R422_META_RELEASED&&hold->state==R39_DESTROYED))||
    slot->referenceUnknown||slot->fd>=0)return 0;
  matches++;
 }
 return matches==1; /* Observe paired states; NEVER perform/infer R39 release. */
}
static void r428_local_objects(R428Holders *v,const R40Local *l){
 if(!l->initialized)return;
 if(l->rootOwned&&l->root>=0){v->aliases++;v->open|=R428_ALIAS;}
 if(l->rootUncertain){v->unknown|=R428_ALIAS;if(l->previousRoot>=0)v->aliases++;}
 if(l->namespaceEpoch!=v->epoch||l->namespaceId!=v->namespaceId||
   l->namespaceGeneration!=v->generation)v->unknown|=R428_IDENTITY;
 for(unsigned i=0;i<R40_LOCAL_SLOTS;i++){
  const R40LocalObject *o=&l->objects[i];
  if(!o->state&&!o->reservation)continue;
  /* SOURCE-control mirrors are observations of the SAME reservation, not a
   * second physical object. Still merge BOTH observations' open/unknown flags. */
  unsigned duplicate=0;
  if(l==&source_controls423&&o->reservation)
   for(unsigned n=0;n<R40_LOCAL_SLOTS;n++){
    const R40LocalObject *other=&local40.objects[n];
    if(other->reservation!=o->reservation)continue;
    duplicate=1;
    if(other->generation!=o->generation||other->epoch!=o->epoch||
      other->category!=o->category||other->sourceToken!=o->sourceToken)
     v->unknown|=R428_IDENTITY;
   }
  if(!duplicate)v->objects++;
  unsigned graphUnknown=0;
  unsigned references=r438_object_references(o,&graphUnknown);
  if(!r438_object_hold(o)||graphUnknown||references!=o->rpcConnection)
   v->unknown|=R428_REFERENCE;
  const R39Obligation *held=r39_find(&engine39,o->reservation);
  if(!held||held->object!=o->generation||held->actorEpoch!=o->epoch||
    held->state==R39_QUARANTINED||
    (held->state!=R39_HELD&&held->state!=R39_DESTROYED)||
    (held->state==R39_DESTROYED&&(l->phases[i]!=R402_LOCAL_RELEASED||
      o->fd>=0||o->copyInFlight||o->rpcConnection||o->rpcTicket||o->rpcState||o->rpcDirty)))
   v->unknown|=R428_OBJECT;
  if(!o->reservation||!o->generation||o->epoch!=v->epoch||
    o->state==R39_QUARANTINED||o->rpcCleanup)v->unknown|=R428_OBJECT;
  if(o->fd>=0||o->copyInFlight||o->rpcConnection||o->rpcTicket||o->rpcState||
    o->rpcDirty)v->open|=R428_OBJECT;
  if(l->phases[i]!=R402_LOCAL_RELEASED)v->unknown|=R428_OBJECT;
 }
}
static R428Holders r428_local_holders(uint64_t epoch,uint64_t ns,uint64_t generation){
 R428Holders v={.epoch=epoch,.namespaceId=ns,.generation=generation};
 if(!epoch||!ns||!generation||bootstrap403.epoch!=epoch||
   bootstrap403.namespaceId!=ns||bootstrap403.generation!=generation||
   metadata_pool422.receipt.epoch!=epoch||metadata_pool422.receipt.namespaceId!=ns||
   metadata_pool422.receipt.generation!=generation)
  v.unknown|=R428_IDENTITY;
 for(unsigned i=0;i<R417_SESSIONS;i++){
  const R415Service *s=&r417_services[i];const R417SessionIdentity *a=&s->identity;
  if(a->live){
   v.sessions++;
   unsigned closed=R418_ACTOR_REAPED|R418_SOCKET_CLOSED|R418_PIDFD_CLOSED;
   if(!a->id||!a->start||a->lifecycle&~closed||a->lifecycle!=closed)
    v.unknown|=R428_SESSION;
   if(a->socket>=0||a->pidfd>=0||!(a->lifecycle&R418_ACTOR_REAPED))v.open|=R428_SESSION;
   if(s->poisoned||a->poisoned)v.unknown|=R428_SESSION;
   if(s->bound&&!r438_session_role(s,1))v.unknown|=R428_IDENTITY;
   if(s->observation.state&&s->observation.state!=R418_OBS_TERMINAL)v.unknown|=R428_REFERENCE;
  }
   /* SCM_RIGHTS may already own a descriptor before reference binding.
    * Inspect the actual receive workspace, even for an invalid/dead session.
    * Pending/invalid transfer identity is unknown, never terminal authority. */
   if(s->packet.fdCount){
    v.unknown|=R428_ALIAS;
    for(unsigned n=0;n<s->packet.fdCount&&n<4;n++)
     if(s->packet.fds[n]>=0){v.open|=R428_ALIAS;v.aliases++;}
   }
   for(unsigned n=0;n<R415_REFS;n++){
   const R415Reference *r=&s->refs[n];
   if(!r->object)continue;
   v.references++;
   if(!a->live||!r->connection||!r->terminal||r->dirty||r->operationState)
    v.unknown|=R428_REFERENCE;
   if(r->fd>=0||!r->closed||r->ticket||r->lock)v.open|=R428_REFERENCE;
   if(r->shared.identity.lease){
    v.mappings++;
    if(r->shared.state!=R420_MAP_TERMINAL||r->shared.cleanup||
      r->shared.pendingSequence||r->shared.reserved)v.unknown|=R428_MAPPING;
    if(r->shared.mapped[0]||r->shared.mapped[1]||
      r->shared.sharedLocks||r->shared.exclusiveLocks)v.open|=R428_MAPPING;
   }
  }
 }
 for(unsigned i=0;i<R420_SHARED_OBJECTS;i++){
  const R420NativeShared *s=&r420_shared_objects[i];
  if(!s->record.live)continue;
  v.mappings++;
  const R39Obligation *child=r39_find(&engine39,s->record.reservation);
  const R40LocalObject *parent=NULL;unsigned parents=0;
  /* MAIN is the real parent reservation, not the SHM descriptor/lease ID.
   * Duplicate mirror observations do not create a second parent charge. */
  const R40Local *pools[2]={&local40,&source_controls423};
  for(unsigned p=0;p<2;p++)if(pools[p]->initialized)
   for(unsigned n=0;n<R40_LOCAL_SLOTS;n++){
    const R40LocalObject *candidate=&pools[p]->objects[n];
    if(candidate->reservation!=s->record.mainReservation||
      candidate->generation!=s->record.mainGeneration)continue;
    if(!parent){parent=candidate;parents=1;}
    else if(parent->epoch!=candidate->epoch||parent->category!=candidate->category||
      parent->sourceToken!=candidate->sourceToken)parents++;
   }
  if(parents!=1||!parent||parent->category!=R39_MAIN||!r438_object_hold(parent)||
    !child||child->object!=s->record.generation||child->actorEpoch!=s->record.epoch||
    (child->state!=R39_HELD&&child->state!=R39_DESTROYED)||
    (child->state==R39_DESTROYED&&!r438_shared_locally_retired(s))||
    child->bytes[R39_MEMORY][R39_SHM]<s->record.capacity||
    child->bytes[R39_STORAGE][R39_SHM]<s->record.capacity||
    !r421_shared_graph((R420NativeShared *)s,0))v.unknown|=R428_MAPPING;
  if(!s->record.reservation||s->record.epoch!=epoch||s->record.namespaceId!=ns||
    s->record.namespaceGeneration!=generation||s->record.quarantined||
    (s->record.cleanup&&!r438_shared_locally_retired(s)))
   v.unknown|=R428_MAPPING;
  if(s->fd>=0||!s->record.descriptorClosed)v.open|=R428_MAPPING;
 }
 for(unsigned i=0;i<R420_LAUNCH_SLOTS;i++){
  const R420LaunchSlot *s=&r420_launches[i];
  if(!s->used)continue;
  v.launches++;
  if(s->custody.state!=R418_LAUNCH_REAPED)v.unknown|=R428_LAUNCH;
  if(s->custody.pidfd>=0||s->custody.statusRead>=0||s->custody.statusWrite>=0)
   v.open|=R428_LAUNCH;
 }
 r428_local_objects(&v,&local40);r428_local_objects(&v,&source_controls423);
 /* A producer admitted into the native metadata plan cannot disappear from
  * terminal consideration during its reserve -> physical handoff. This is
  * the existing plan, not a second holder registry or a release receipt. */
 if(metadata_pool422.pending.state)v.unknown|=R428_OBJECT;
 if(!bootstrap403.references.ready||bootstrap403.references.uncertain)
  v.unknown|=R428_IDENTITY;
 for(unsigned i=0;i<R422_METADATA_SLOTS;i++){
  const R422MetadataSlot *s=&metadata_pool422.slots[i];
  if(!s->reservation)continue;
  v.aliases++;
  if(s->epoch!=epoch||s->namespaceId!=ns||s->generation!=generation||
    s->state==R422_META_QUARANTINED||s->referenceUnknown)v.unknown|=R428_ALIAS;
  if(s->fd>=0)v.open|=R428_ALIAS;
  if(s->state!=R422_META_LOCAL_RETIRED&&s->state!=R422_META_RELEASED)
   v.unknown|=R428_ALIAS;
 }
 for(unsigned p=0;p<2;p++){
  const R405LocalPool *pool=p?&scratch_pool413:&local_pool405;
  if(!pool->initialized)continue;
  for(unsigned i=0;i<R405_POOL_SLOTS;i++){
   const R405PoolSlot *s=&pool->slots[i];if(!s->state)continue;
   v.aliases++;
   if(s->epoch!=epoch||s->namespaceId!=ns||s->generation!=generation||
     s->state==R405_POOL_QUARANTINED)v.unknown|=R428_ALIAS;
   if(s->fd>=0)v.open|=R428_ALIAS;
  }
 }
 for(unsigned i=0;i<3;i++)if(source[i]>=0)v.open|=R428_SOURCE;
 for(unsigned i=0;i<3;i++){
  const R431OriginalCustody *s=&original_custody431[i];
  if(!s->phase)continue;
  if(s->epoch!=epoch||s->ownerStart!=epoch||s->namespaceId!=ns||
    s->namespaceGeneration!=generation||s->phase==R431_UNCERTAIN||
    s->ownerWrapperUnknown)v.unknown|=R428_SOURCE;
  if(s->previousFd>=0||s->incomingFd>=0)v.open|=R428_SOURCE;
 }
 if(sealed_baseline||baseline_fd>=0)v.open|=R428_SOURCE;
 /* A local live-table scan cannot erase obligations decoded from a prior
  * process. No journal FD/PID is reinstated as a capability. Recovery must
  * independently settle the exact old actors, wrapper and kernel ownership. */
 if(recovery424.accepted){
  const R430RecoveryHolders *h=&recovery424.holders;
  if(h->epoch!=epoch||h->namespaceId!=ns||h->generation!=generation||
    h->unknownKernel||h->unknownOwnerWrappers)v.unknown|=R428_IDENTITY;
  if(h->ofds||h->operations||h->observations||h->unreaped||
    h->journalAliases)v.open|=R428_REFERENCE;
  if(h->quarantined)v.unknown|=R428_REFERENCE;
 }
 return v;
}
static int r428_local_retired(const R428Holders *v){
 return v&&v->epoch&&v->namespaceId&&v->generation&&!v->open&&!v->unknown;
}
#endif
