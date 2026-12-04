/* Guardian-owned aggregate ledger. No JS authority, heap allocation, locks or
 * caller Boolean can turn an UNKNOWN capacity into a reservation. Only the
 * single native Guardian may mutate this ledger. All phase obligations are
 * charged simultaneously unless their real native destructor releases them.
 * A finite payload ledger is NOT proof of Node/kernel/allocator overhead.
 */
#ifndef RAHAL_RESOURCE_ADMISSION39
#define RAHAL_RESOURCE_ADMISSION39
#include <stdint.h>
#include <string.h>
#include <unistd.h>
#define R39_CATEGORIES 10
#define R39_SLOTS 256
enum {R39_MEMORY=0,R39_STORAGE=1,R39_DOMAINS=2};
enum {R39_UNKNOWN=0,R39_FINITE=1};
enum {R39_UNUSED=0,R39_HELD=1,R39_QUARANTINED=2,R39_DESTROYED=3};
enum {R39_OK=0,R39_CAPACITY_UNKNOWN,R39_OVER_LIMIT,R39_BAD_STATE,R39_EXHAUSTED};
typedef struct {uint64_t bytes,instances;unsigned knowledge;} R39Maximum;
typedef struct {
  R39Maximum aggregate[R39_DOMAINS],category[R39_DOMAINS][R39_CATEGORIES];
  uint64_t headroom[R39_DOMAINS];
} R39Policy;
typedef struct {
  uint64_t id,object,actorEpoch,bytes[R39_DOMAINS][R39_CATEGORIES];
  unsigned state;
} R39Obligation;
typedef struct {
  uint32_t magic,version;int64_t guardian;
  uint64_t sequence,charged[R39_DOMAINS],live[R39_DOMAINS];
  uint64_t byCategory[R39_DOMAINS][R39_CATEGORIES],instances[R39_DOMAINS][R39_CATEGORIES];
  R39Policy policy;R39Obligation obligations[R39_SLOTS];
} R39Ledger;
/* Guardian-private hooks into the EXISTING metadata authority. No second
 * issuer and no change to the frozen ledger/journal representation. Bind once
 * after bootstrap, before native object creation. Reserve runs after all R39
 * checks but before the atomic commit; quarantine never forgives charges. */
typedef struct {
  int (*reserve)(R39Ledger *,unsigned,const R39Obligation *);
  void (*quarantine)(R39Ledger *,const R39Obligation *);
  int (*terminal)(R39Ledger *,const R39Obligation *);
} R39Lifecycle;
static R39Ledger *r39_lifecycle_issuer;
static const R39Lifecycle *r39_lifecycle;
/* Synchronous native lifecycle callbacks may observe this issuer, but must
 * not recursively mutate/consume it before its atomic transition commits.
 * This is a callback guard, not a cross-thread/process allocator claim. */
static unsigned r39_lifecycle_callback;
static inline void r39_init(R39Ledger *l,const R39Policy *p){
  if(r39_lifecycle_callback||!l||!p)return;
  memset(l,0,sizeof(*l));l->magic=0x5233394c;l->version=1;l->guardian=getpid();l->policy=*p;
}
static inline int r39_owner(const R39Ledger *l){
  return l&&l->magic==0x5233394c&&l->version==1&&l->guardian==getpid();
}
static inline int r39_bind_lifecycle(R39Ledger *l,const R39Lifecycle *hooks){
  if(r39_lifecycle_callback||!l||!r39_owner(l)||!hooks||!hooks->reserve||!hooks->quarantine||!hooks->terminal)
    return R39_BAD_STATE;
  if(r39_lifecycle)
    return r39_lifecycle_issuer==l&&r39_lifecycle==hooks?R39_OK:R39_BAD_STATE;
  r39_lifecycle_issuer=l;r39_lifecycle=hooks;return R39_OK;
}
static inline int r39_complete_policy(const R39Ledger *l){
  if(!r39_owner(l))return 0;
  for(unsigned d=0;d<R39_DOMAINS;d++){
    if(l->policy.aggregate[d].knowledge!=R39_FINITE||
      !l->policy.aggregate[d].instances||l->policy.headroom[d]>l->policy.aggregate[d].bytes)return 0;
    for(unsigned c=0;c<R39_CATEGORIES;c++)
      if(l->policy.category[d][c].knowledge!=R39_FINITE)return 0;
  }return 1;
}
/* Atomic batch: no slot/counter changes until EVERY domain/category check
 * succeeds. Payload, metadata, block rounding and overlapping copies must be
 * present in request BEFORE invoking this function; unknown proof refuses. */
static inline int r39_reserve(R39Ledger *l,uint64_t object,uint64_t epoch,
  const uint64_t request[R39_DOMAINS][R39_CATEGORIES],uint64_t *id){
  if(r39_lifecycle_callback||!r39_owner(l)||!request||!object||!epoch||!id)return R39_BAD_STATE;
  if(!r39_complete_policy(l))return R39_CAPACITY_UNKNOWN;
  uint64_t total[R39_DOMAINS]={0,0};
  unsigned index=R39_SLOTS;
  for(unsigned i=0;i<R39_SLOTS;i++){
    if(l->obligations[i].state!=R39_UNUSED&&l->obligations[i].state!=R39_DESTROYED&&
      l->obligations[i].object==object)return R39_BAD_STATE;
    if(index==R39_SLOTS&&(l->obligations[i].state==R39_UNUSED||l->obligations[i].state==R39_DESTROYED))index=i;
  }
  for(unsigned d=0;d<R39_DOMAINS;d++){
    for(unsigned c=0;c<R39_CATEGORIES;c++){
      uint64_t n=request[d][c];if(!n)continue;
      R39Maximum limit=l->policy.category[d][c];
      if(n>limit.bytes||l->byCategory[d][c]>limit.bytes-n||
        l->instances[d][c]>=limit.instances||total[d]>UINT64_MAX-n)return R39_OVER_LIMIT;
      total[d]+=n;
    }
    uint64_t ceiling=l->policy.aggregate[d].bytes-l->policy.headroom[d];
    if(total[d]>ceiling||l->charged[d]>ceiling-total[d]||
      (total[d]&&l->live[d]>=l->policy.aggregate[d].instances))return R39_OVER_LIMIT;
  }
  if(!total[R39_MEMORY]&&!total[R39_STORAGE])return R39_BAD_STATE;
  if(index==R39_SLOTS||l->sequence==UINT64_MAX)return R39_EXHAUSTED;
  R39Obligation next={.id=l->sequence+1,.object=object,.actorEpoch=epoch,.state=R39_HELD};
  memcpy(next.bytes,request,sizeof(next.bytes));
  if(r39_lifecycle_issuer==l&&r39_lifecycle){
    r39_lifecycle_callback=1;
    int rc=r39_lifecycle->reserve(l,index,&next);
    r39_lifecycle_callback=0;
    if(rc!=R39_OK)return rc;
  }
  l->obligations[index]=next;l->sequence=next.id;
  for(unsigned d=0;d<R39_DOMAINS;d++){
    l->charged[d]+=total[d];if(total[d])l->live[d]++;
    for(unsigned c=0;c<R39_CATEGORIES;c++)if(request[d][c]){
      l->byCategory[d][c]+=request[d][c];l->instances[d][c]++;
    }
  }*id=next.id;return R39_OK;
}
static inline R39Obligation *r39_find(R39Ledger *l,uint64_t id){
  if(!r39_owner(l)||!id)return NULL;
  for(unsigned i=0;i<R39_SLOTS;i++)if(l->obligations[i].id==id)return &l->obligations[i];
  return NULL;
}
/* Consume only within an EXISTING reservation, immediately before the actual
 * producer effect. The full hold is already charged, including idle/overlap
 * time: this predicate never issues capacity or releases unused headroom.
 * Category and actor/object identity are part of the admission, not labels a
 * caller may substitute after the syscall. Unknown policy always refuses. */
static inline int r39_authorize_effect(R39Ledger *l,uint64_t id,uint64_t object,
  uint64_t epoch,unsigned category,uint64_t memory,uint64_t storage){
  if(r39_lifecycle_callback||!l||!r39_owner(l)||!id||!object||!epoch||category>=R39_CATEGORIES)
    return R39_BAD_STATE;
  if(!r39_complete_policy(l))return R39_CAPACITY_UNKNOWN;
  const R39Obligation *o=r39_find(l,id);
  if(!o||o->state!=R39_HELD||o->object!=object||o->actorEpoch!=epoch||
    (!o->bytes[R39_MEMORY][category]&&!o->bytes[R39_STORAGE][category]))
    return R39_BAD_STATE;
  if(memory>o->bytes[R39_MEMORY][category]||
    storage>o->bytes[R39_STORAGE][category])return R39_OVER_LIMIT;
  return R39_OK;
}
/* Retained fixed workspace/journal use is not new growth. A quarantined
 * obligation still pays for it, but destruction or foreign identity never
 * does. This function issues/releases nothing and cannot authorize creation. */
static inline int r39_authorize_retained(R39Ledger *l,uint64_t id,uint64_t object,
 uint64_t epoch,unsigned category,uint64_t memory,uint64_t storage){
 if(!l||!r39_owner(l)||!id||!object||!epoch||category>=R39_CATEGORIES)return R39_BAD_STATE;
 const R39Obligation *o=r39_find(l,id);
 if(!o||(o->state!=R39_HELD&&o->state!=R39_QUARANTINED)||
   o->object!=object||o->actorEpoch!=epoch||
   (!o->bytes[R39_MEMORY][category]&&!o->bytes[R39_STORAGE][category]))return R39_BAD_STATE;
 return memory<=o->bytes[R39_MEMORY][category]&&storage<=o->bytes[R39_STORAGE][category]?
  R39_OK:R39_OVER_LIMIT;
}
static inline int r39_quarantine(R39Ledger *l,uint64_t id){
  if(r39_lifecycle_callback)return R39_BAD_STATE;
  R39Obligation *o=r39_find(l,id);
  if(!o||(o->state!=R39_HELD&&o->state!=R39_QUARANTINED))return R39_BAD_STATE;
  o->state=R39_QUARANTINED;
  if(r39_lifecycle_issuer==l&&r39_lifecycle){
    r39_lifecycle_callback=1;r39_lifecycle->quarantine(l,o);r39_lifecycle_callback=0;
  }
  return R39_OK;
}
/* Private native destructor boundary, NOT an exported capability operation.
 * Quarantine cannot be released by a retry in this process. New recovery must
 * re-derive all actor/FD/VMA/filesystem/provider facts before a new ledger.
 * No release-on-error/timeout/owner-death, and no double decrement. */
static inline int r39_destroyed(R39Ledger *l,uint64_t id){
  if(r39_lifecycle_callback)return R39_BAD_STATE;
  R39Obligation *o=r39_find(l,id);
  if(!o||o->state!=R39_HELD)return R39_BAD_STATE;
  for(unsigned d=0;d<R39_DOMAINS;d++){
    uint64_t total=0;
    for(unsigned c=0;c<R39_CATEGORIES;c++){
      uint64_t n=o->bytes[d][c];
      if(total>UINT64_MAX-n||l->byCategory[d][c]<n||(n&&!l->instances[d][c]))return R39_BAD_STATE;
      total+=n;
    }
    if(l->charged[d]<total||(total&&!l->live[d]))return R39_BAD_STATE;
  }
  if(r39_lifecycle_issuer==l&&r39_lifecycle){
    r39_lifecycle_callback=1;
    int rc=r39_lifecycle->terminal(l,o);
    r39_lifecycle_callback=0;
    if(rc!=R39_OK)return rc;
  }
  for(unsigned d=0;d<R39_DOMAINS;d++){
    uint64_t total=0;
    for(unsigned c=0;c<R39_CATEGORIES;c++)if(o->bytes[d][c]){
      total+=o->bytes[d][c];l->byCategory[d][c]-=o->bytes[d][c];l->instances[d][c]--;
    }
    l->charged[d]-=total;if(total)l->live[d]--;
  }o->state=R39_DESTROYED;return R39_OK;
}
#endif
