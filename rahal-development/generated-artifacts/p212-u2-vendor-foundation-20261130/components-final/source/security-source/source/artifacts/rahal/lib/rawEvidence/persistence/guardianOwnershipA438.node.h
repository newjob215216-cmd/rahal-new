/* Joins of ACTUAL native tables to the existing R39 issuer. No new records,
 * registry, capacity, actor permissions, journal layout or terminal issuer. */
#ifndef RAHAL_GUARDIAN_OWNERSHIP438
#define RAHAL_GUARDIAN_OWNERSHIP438
static const R40Local *r438_object_pool(const R40LocalObject *o){
 const R40Local *pools[2]={&local40,&source_controls423};
 for(unsigned p=0;p<2;p++)if(pools[p]->initialized)
  for(unsigned i=0;i<R40_LOCAL_SLOTS;i++)if(o==&pools[p]->objects[i])return pools[p];
 return NULL; /* Never dereference a foreign/stale object pointer. */
}
static const R39Obligation *r438_object_hold(const R40LocalObject *o){
 const R40Local *pool=r438_object_pool(o);
 if(!pool||pool->issuer!=&engine39||o->category>=R39_CATEGORIES||
   !o->reservation||!o->generation||!o->epoch||o->epoch!=pool->namespaceEpoch||
   !o->sourceToken||!o->maximum||!o->rounded)return NULL;
 const R40FilePlan *plan=&pool->plans[o->category];
 const R39Obligation *hold=r39_find(&engine39,o->reservation);
 if(plan->category!=o->category||plan->sourceToken!=o->sourceToken||
   !plan->sourceHash||!r40_hash(plan->sourceHash)||o->maximum>plan->maximumBytes||
   !hold||hold->object!=o->generation||hold->actorEpoch!=o->epoch||
   (hold->state!=R39_HELD&&hold->state!=R39_QUARANTINED&&hold->state!=R39_DESTROYED)||
   hold->bytes[R39_STORAGE][o->category]<o->rounded)return NULL;
 return hold;
}
static unsigned r438_session_role(const R415Service *s,int retired){
 if(!s||!s->identity.live||!s->identity.id||!s->identity.start||
   s->identity.actor<=0||!s->identity.guardianStart)return 0;
 unsigned role=0;
 for(unsigned i=0;i<R420_LAUNCH_SLOTS;i++){
  const R420LaunchSlot *slot=&r420_launches[i];
  if(!slot->used||slot->session!=s->identity.id)continue;
  if(role||slot->actorStart!=s->identity.start||slot->custody.pid!=s->identity.actor||
    slot->role<R420_ROLE_OWNER||slot->role>R420_ROLE_RECOVERY)return 0;
  if(slot->custody.state!=R418_LAUNCH_ACTOR_AUTHENTICATED&&
    !(retired&&slot->custody.state==R418_LAUNCH_REAPED&&
      (s->identity.lifecycle&R418_ACTOR_REAPED)))return 0;
  role=slot->role;
 }
 return role;
}
static int r438_effect_reference(const R415Service *s,const R415Reference *r,
 const R415Frame *q){
 if(!s||!s->bound||!r||!q||s->poisoned||s->identity.poisoned||s->identity.lifecycle||
   !r438_session_role(s,0))return 0;
 unsigned owned=0;
 for(unsigned i=0;i<R415_REFS;i++)if(r==&s->refs[i])owned++;
 if(owned!=1||!r->object||!r->connection||r->terminal)return 0;
 const R40Local *pool=r438_object_pool(r->object);
 const R39Obligation *hold=r438_object_hold(r->object);
 if(!pool||!hold||q->owner!=(uint32_t)s->identity.actor||q->ownerStart!=s->identity.start||
   q->namespaceId!=pool->namespaceId||q->namespaceGeneration!=pool->namespaceGeneration||
   q->connection!=r->connection||q->reservation!=hold->id||
   q->generation!=hold->object||q->category!=r->object->category||
   q->sourceToken!=r->object->sourceToken||q->maximum!=r->object->maximum)return 0;
 /* Closing an owned FD is not growth/release. Existing service gates still
  * apply. This join never creates a cleanup or role capability. */
 return q->object==R405_VFS_CLOSE?
  (hold->state==R39_HELD||hold->state==R39_QUARANTINED):hold->state==R39_HELD;
}
static unsigned r438_object_references(const R40LocalObject *o,unsigned *unknown){
 unsigned count=0;
 for(unsigned s=0;s<R417_SESSIONS;s++)for(unsigned i=0;i<R415_REFS;i++){
  const R415Reference *r=&r417_services[s].refs[i];
  if(r->object!=o)continue;
  if(!r->terminal)count++;
  if(!r->connection||!r417_services[s].bound||!r438_session_role(&r417_services[s],1)||
    (r->fd>=0&&(!r->ofdGeneration||r->closed))||
    (r->terminal&&(!r->closed||r->fd>=0||r->ticket||r->operationState||r->dirty)))
   *unknown=1;
 }
 return count;
}
#endif
