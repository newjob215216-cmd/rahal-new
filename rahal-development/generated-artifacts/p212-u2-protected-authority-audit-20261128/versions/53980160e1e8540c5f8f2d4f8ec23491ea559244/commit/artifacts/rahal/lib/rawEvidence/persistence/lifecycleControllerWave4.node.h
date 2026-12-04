/* Native, volatile lifecycle controller. Startup cleanliness is deliberately
 * NOT the runtime-retirement predicate. No persisted state or authority. */
#ifndef RAHAL_LIFECYCLE_CONTROLLER_WAVE4
#define RAHAL_LIFECYCLE_CONTROLLER_WAVE4
enum {R424_ACTIVE,R424_RETIRING,R424_LOCAL_RETIRED,R424_UNCERTAIN};
typedef struct {uint64_t epoch,namespaceId,generation;unsigned phase;} R424Lifecycle;
static R424Lifecycle lifecycle424;
/* Only an independently supplied native all-holder verifier could satisfy
 * this boundary. No implementation/installer exists: NULL stays UNKNOWN. */
static int (*terminal_authority424)(uint64_t,uint64_t,uint64_t);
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
static int r424_final_allowed(const R424Lifecycle *c,const R403Bootstrap *b,
 const R39Ledger *l,const R40Provider *p){
 if(!c||!b||!l||!p||c->phase!=R424_LOCAL_RETIRED||
  c->epoch!=b->epoch||c->namespaceId!=b->namespaceId||
  c->generation!=b->generation||!r39_owner(l)||
  !terminal_authority424||p->state!=R40_PROVIDER_RELEASED||!p->verify||
  terminal_authority424(c->epoch,c->namespaceId,c->generation)!=R40_REFS_NONE)return 0;
 /* No local transition destroys an R39 hold. Even authenticated provider
  * release + terminal proof cannot bypass the canonical settlement hooks. */
 for(unsigned i=0;i<R39_SLOTS;i++)
  if(l->obligations[i].state!=R39_UNUSED&&
    l->obligations[i].state!=R39_DESTROYED)return 0;
 return 1;
}
#endif
