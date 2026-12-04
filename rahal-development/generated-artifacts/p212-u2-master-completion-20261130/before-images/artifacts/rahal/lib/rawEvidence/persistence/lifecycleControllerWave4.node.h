/* Native, volatile lifecycle controller. Startup cleanliness is deliberately
 * NOT the runtime-retirement predicate. No persisted state or authority. */
#ifndef RAHAL_LIFECYCLE_CONTROLLER_WAVE4
#define RAHAL_LIFECYCLE_CONTROLLER_WAVE4
enum {R424_ACTIVE,R424_RETIRING,R424_LOCAL_RETIRED,R424_UNCERTAIN,
 R424_MARKER_RETIRING,R424_MARKER_RETIRED};
typedef struct {uint64_t epoch,namespaceId,generation;unsigned phase;} R424Lifecycle;
static R424Lifecycle lifecycle424;
/* The local adapter joins ACTUAL holders and checkpoint identity. Only a
 * separately governed native witness can supply the remaining physical proof.
 * It has no JS/SQL/configuration installer and is UNKNOWN without that supplier. */
static int r439_terminal(uint64_t,uint64_t,uint64_t);
static int (*terminal_authority424)(uint64_t,uint64_t,uint64_t)=r439_terminal;
static int r424_begin(R424Lifecycle *c,const R403Bootstrap *b,const R39Ledger *l){
 if(!c||!b||!l||c->phase!=R424_ACTIVE||!r39_owner(l)||
   (b->phase!=R403_BOOT_JOURNALS&&b->phase!=R403_BOOT_BOUND)||
   !b->epoch||!b->namespaceId||!b->generation||b->issuer!=l)return 0;
 for(unsigned i=0;i<R39_SLOTS;i++)
  if(l->obligations[i].state==R39_QUARANTINED)return 0;
 c->epoch=b->epoch;c->namespaceId=b->namespaceId;c->generation=b->generation;
 c->phase=R424_RETIRING;return 1;
}
static int r424_local_done(R424Lifecycle *c,const R403Bootstrap *b){
 if(!c||!b||c->phase!=R424_RETIRING||c->epoch!=b->epoch||
  c->namespaceId!=b->namespaceId||c->generation!=b->generation)return 0;
 c->phase=R424_LOCAL_RETIRED;return 1;
}
static int r424_same(const R424Lifecycle *c,const R403Bootstrap *b){
 return c&&b&&c->epoch&&c->epoch==b->epoch&&
  c->namespaceId==b->namespaceId&&c->generation==b->generation&&
  b->issuer==&engine39&&
  (b->phase==R403_BOOT_JOURNALS||b->phase==R403_BOOT_BOUND);
}
static void r424_uncertain(R424Lifecycle *c){if(c)c->phase=R424_UNCERTAIN;}
/* Local retirement eligibility is NOT all-obligations-destroyed eligibility.
 * The actual Guardian has durably created and checked its separate charged
 * Source refusal object before entering the one-shot marker transition. */
static int r424_marker_begin(R424Lifecycle *c,const R403Bootstrap *b){
 if(!r424_same(c,b)||c->phase!=R424_LOCAL_RETIRED)return 0;
 c->phase=R424_MARKER_RETIRING;return 1;
}
static int r424_marker_done(R424Lifecycle *c,const R403Bootstrap *b,
 const R422MetadataSlot *baseline,const R422MetadataSlot *marker){
 if(!r424_same(c,b)||c->phase!=R424_MARKER_RETIRING||!baseline||!marker)return 0;
 const R422MetadataSlot *slots[2]={baseline,marker};
 for(unsigned i=0;i<2;i++){
  const R422MetadataSlot *s=slots[i];
  if(s->state!=R422_META_LOCAL_RETIRED||s->fd!=-1||!s->reservation||
    !s->object||s->epoch!=c->epoch||s->namespaceId!=c->namespaceId||
    s->generation!=c->generation||!s->checkpoint||
    s->accepted.phase!=R402_LOCAL_RELEASED||s->accepted.sequence!=s->checkpoint||
    s->accepted.reservation!=s->reservation||s->accepted.object!=s->object||
    s->accepted.epoch!=s->epoch||s->accepted.namespaceId!=s->namespaceId||
    s->accepted.generation!=s->generation||!s->accepted.serial||
    !s->accepted.referenceSequence||!r40_hash(s->accepted.baseHash)||
    !r40_hash(s->accepted.referenceHash)||!r40_hash(s->accepted.objectHash))return 0;
 }
 if(baseline->reservation==marker->reservation||baseline->object==marker->object)return 0;
 c->phase=R424_MARKER_RETIRED;return 1;
}
static int r424_predestroy_allowed(const R424Lifecycle *c,const R403Bootstrap *b,
 const R39Ledger *l,const R40Provider *p){
 if(!r424_same(c,b)||c->phase!=R424_MARKER_RETIRED||l!=b->issuer||!r39_owner(l)||
   !terminal_authority424||!r424_provider_released(p)||
   terminal_authority424(c->epoch,c->namespaceId,c->generation)!=R40_REFS_NONE)return 0;
 for(unsigned i=0;i<R39_SLOTS;i++)
  if(l->obligations[i].state!=R39_UNUSED&&l->obligations[i].state!=R39_HELD&&
    l->obligations[i].state!=R39_DESTROYED)return 0;
 return 1;
}
/* Actual Guardian canonical destruction caller. No local syscall, journal
 * ACK, JS request or provider state flag authorizes this boundary. The native
 * metadata terminal hook runs AGAIN inside r39_destroyed after full accounting
 * validation. The live root arena and bootstrap journals have no dynamic
 * LOCAL_RETIRED metadata record and cannot pass this object destructor. */
static int r424_destroy_one(R424Lifecycle *c,R403Bootstrap *b,uint64_t id){
 if(!r424_predestroy_allowed(c,b,&engine39,&provider40)||
   r39_lifecycle_issuer!=&engine39||r39_lifecycle!=&r422_lifecycle)return R39_BAD_STATE;
 const R39Obligation *o=r39_find(&engine39,id);
 R422MetadataSlot *s=r422_dynamic_slot(&engine39,id);
 if(!o||!s||o->state!=R39_HELD||s->reservation!=id||
   s->state!=R422_META_LOCAL_RETIRED||
   r422_terminal_eligible(&engine39,o)!=R39_OK)return R39_BAD_STATE;
 const R40Local *context=s->accepted.context;
 if((context!=&source_controls423&&context!=&local40)||
   s->accepted.index>=R40_LOCAL_SLOTS)return R39_BAD_STATE;
 const R40LocalObject *object=&context->objects[s->accepted.index];
 char hash[65];r423_object_hash(object,hash);
 if(context->issuer!=&engine39||context->namespaceEpoch!=s->epoch||
   context->namespaceId!=s->namespaceId||context->namespaceGeneration!=s->generation||
   object->reservation!=id||object->generation!=s->object||object->epoch!=s->epoch||
   object->category!=s->category||object->sourceToken!=s->sourceToken||object->fd!=-1||
   context->phases[s->accepted.index]!=R402_LOCAL_RELEASED||
   strcmp(hash,s->accepted.objectHash))return R39_BAD_STATE;
 return r39_destroyed(&engine39,id);
}
static int r424_final_allowed(const R424Lifecycle *c,const R403Bootstrap *b,
 const R39Ledger *l,const R40Provider *p){
 if(!r424_predestroy_allowed(c,b,l,p))return 0;
 /* No local transition destroys an R39 hold. Even authenticated provider
  * release + terminal proof cannot bypass the canonical settlement hooks. */
 for(unsigned i=0;i<R39_SLOTS;i++)
  if(l->obligations[i].state!=R39_UNUSED&&
    l->obligations[i].state!=R39_DESTROYED)return 0;
 return 1;
}
#endif
