/* Original RAHAL implementation of the A40 phase contract. Not upstream code.
 * Evaluation is pure; the existing R39 native ledger remains the ONLY issuer.
 * Unknown source/allocator/destructor/ceiling evidence never becomes zero. */
#ifndef RAHAL_RESOURCE_ENVELOPE40
#define RAHAL_RESOURCE_ENVELOPE40
#include "resourceAdmissionA39.node.h"
#define R40_PHASES 8
#define R40_TERMS 64
enum {R40_BOOTSTRAP,R40_LOAD,R40_COPY,R40_INSPECT,R40_TRANSFER,R40_COMPARE,
  R40_RECOVER,R40_TERMINATE};
enum {R40_SITE=1,R40_BYTES=2,R40_INSTANCES=4,R40_LIFETIME=8,R40_OVERLAP=16,
  R40_METADATA=32,R40_DESTRUCTOR=64,R40_HASH=128,R40_ALL=255};
typedef struct {
  const char *id,*source,*function,*allocator,*admission,*destructor,*sourceHash;
  uint64_t payload,metadata,instances,actors;
  unsigned domain,category,phases,evidence;
} R40Term;
typedef struct {
  const R40Term *terms;unsigned count;
  uint64_t fixedRuntime,fixedMetadata,headroom,hardCeiling;
  unsigned fixedEvidence,inventoryComplete;
} R40Manifest;
typedef struct {
  uint64_t peak[R40_PHASES],dynamic[R40_PHASES],maximum,maximumDynamic;
  R39Policy policy;unsigned badTerm,missingEvidence;int result;
} R40Evaluation;
static inline int r40_add(uint64_t a,uint64_t b,uint64_t *out){
  if(a>UINT64_MAX-b)return 0;
  *out=a+b;return 1;
}
static inline int r40_mul(uint64_t a,uint64_t b,uint64_t *out){
  if(b&&a>UINT64_MAX/b)return 0;
  *out=a*b;return 1;
}
static inline int r40_hash(const char *s){
  if(!s)return 0;
  unsigned nonzero=0;
  for(unsigned k=0;k<64;k++){
    char c=s[k];
    if(!c||!((c>='0'&&c<='9')||(c>='a'&&c<='f')))return 0;
    nonzero|=(unsigned)(c!='0');
  }return s[64]==0&&nonzero;
}
static inline int r40_evaluate(const R40Manifest *m,R40Evaluation *out){
  if(!out)return R39_BAD_STATE;
  memset(out,0,sizeof(*out));out->result=R39_CAPACITY_UNKNOWN;
  if(!m||!m->terms||!m->count||m->count>R40_TERMS)return out->result;
  /* Validate every term even when global evidence is incomplete, so the
   * receipt identifies the first actual missing callsite proof. */
  for(unsigned i=0;i<m->count;i++){
    const R40Term *t=&m->terms[i];out->badTerm=i;
    out->missingEvidence=R40_ALL&~t->evidence;
    if(!t->id||!t->source||!t->function||!t->allocator||!t->admission||!t->destructor||
      !*t->id||!*t->source||!*t->function||!*t->allocator||!*t->admission||!*t->destructor||
      t->domain>=R39_DOMAINS||t->category>=R39_CATEGORIES||!t->phases||(t->phases&~255U)||
      out->missingEvidence||t->evidence!=R40_ALL||!t->instances||!t->actors||
      (!t->payload&&!t->metadata)||!r40_hash(t->sourceHash))return out->result;
    for(unsigned j=0;j<i;j++)if(!strcmp(t->id,m->terms[j].id)){
      out->result=R39_BAD_STATE;return out->result;
    }
  }
  /* A partial mask is not complete evidence. Unknown fixed/runtime/kernel
   * costs must not collapse to zero, even for a syntactically valid table. */
  if(m->inventoryComplete!=1||m->fixedEvidence!=R40_ALL||!m->fixedRuntime||
    !m->fixedMetadata||!m->headroom||!m->hardCeiling)return out->result;
  uint64_t fixed;
  if(!r40_add(m->fixedRuntime,m->fixedMetadata,&fixed)||!r40_add(fixed,m->headroom,&fixed)){
    out->result=R39_OVER_LIMIT;return out->result;
  }
  for(unsigned p=0;p<R40_PHASES;p++){
    uint64_t bytes[R39_DOMAINS][R39_CATEGORIES]={{0}},instances[R39_DOMAINS][R39_CATEGORIES]={{0}};
    uint64_t totals[R39_DOMAINS]={0},counts[R39_DOMAINS]={0};
    for(unsigned i=0;i<m->count;i++){
      const R40Term *t=&m->terms[i];if(!(t->phases&(1U<<p)))continue;
      uint64_t unit,count,n;
      if(!r40_add(t->payload,t->metadata,&unit)||!r40_mul(t->instances,t->actors,&count)||
        !r40_mul(unit,count,&n)||!r40_add(bytes[t->domain][t->category],n,&bytes[t->domain][t->category])||
        !r40_add(instances[t->domain][t->category],count,&instances[t->domain][t->category])||
        !r40_add(totals[t->domain],n,&totals[t->domain])||!r40_add(counts[t->domain],count,&counts[t->domain])){
        out->badTerm=i;out->result=R39_OVER_LIMIT;return out->result;
      }
    }
    for(unsigned d=0;d<R39_DOMAINS;d++){
      if(out->policy.aggregate[d].bytes<totals[d])out->policy.aggregate[d].bytes=totals[d];
      if(out->policy.aggregate[d].instances<counts[d])out->policy.aggregate[d].instances=counts[d];
      for(unsigned c=0;c<R39_CATEGORIES;c++){
        R39Maximum *cap=&out->policy.category[d][c];
        if(cap->bytes<bytes[d][c])cap->bytes=bytes[d][c];
        if(cap->instances<instances[d][c])cap->instances=instances[d][c];
      }
    }
    out->dynamic[p]=totals[R39_MEMORY];
    if(!r40_add(fixed,out->dynamic[p],&out->peak[p])){
      out->result=R39_OVER_LIMIT;return out->result;
    }
    if(out->peak[p]>out->maximum)out->maximum=out->peak[p];
    if(out->dynamic[p]>out->maximumDynamic)out->maximumDynamic=out->dynamic[p];
  }
  if(out->maximum>m->hardCeiling){out->result=R39_OVER_LIMIT;return out->result;}
  for(unsigned d=0;d<R39_DOMAINS;d++){
    /* A no-allocation domain still needs one obligation slot in the legacy
     * issuer ABI. Category zero caps continue to prohibit resource creation. */
    if(!out->policy.aggregate[d].instances)out->policy.aggregate[d].instances=1;
    out->policy.aggregate[d].knowledge=R39_FINITE;
    for(unsigned c=0;c<R39_CATEGORIES;c++)out->policy.category[d][c].knowledge=R39_FINITE;
  }
  out->missingEvidence=0;out->result=R39_OK;return out->result;
}
/* A phase-specific batch uses the same immutable source envelope and R39
 * issuer. It adds no counters. Global peak caps alone must not authorize an
 * allocation in a phase where its actual source terms are absent. */
static inline int r40_phase_request(const R40Manifest *m,unsigned phase,
 uint64_t request[R39_DOMAINS][R39_CATEGORIES]){
 if(!m||!request||phase>=R40_PHASES)return R39_BAD_STATE;
 R40Evaluation evaluated;int rc=r40_evaluate(m,&evaluated);
 if(rc)return rc;
 uint64_t batch[R39_DOMAINS][R39_CATEGORIES]={{0}};
 for(unsigned i=0;i<m->count;i++){
  const R40Term *t=&m->terms[i];if(!(t->phases&(1U<<phase)))continue;
  uint64_t unit,count,amount;
  if(!r40_add(t->payload,t->metadata,&unit)||
    !r40_mul(t->instances,t->actors,&count)||!r40_mul(unit,count,&amount)||
    !r40_add(batch[t->domain][t->category],amount,&batch[t->domain][t->category]))
   return R39_OVER_LIMIT;
 }
 /* No caller-visible partial request on failure. This is a source projection,
  * not a second issuer or an authorization from a finite-looking scalar. */
 memcpy(request,batch,sizeof(batch));return R39_OK;
}
static inline int r40_reserve_request(R39Ledger *l,const R40Manifest *m,unsigned phase,
 uint64_t object,uint64_t epoch,const uint64_t request[R39_DOMAINS][R39_CATEGORIES],
 uint64_t *id){
 if(!l||!m||!request||!id||!r39_owner(l)||phase>=R40_PHASES)return R39_BAD_STATE;
 R40Evaluation evaluated;
 int rc=r40_evaluate(m,&evaluated);if(rc)return rc;
 if(memcmp(&l->policy,&evaluated.policy,sizeof(l->policy)))return R39_BAD_STATE;
 uint64_t maximum[R39_DOMAINS][R39_CATEGORIES]={{0}};
 for(unsigned i=0;i<m->count;i++){
  const R40Term *t=&m->terms[i];if(!(t->phases&(1U<<phase)))continue;
  uint64_t unit,count,amount;
  if(!r40_add(t->payload,t->metadata,&unit)||
   !r40_mul(t->instances,t->actors,&count)||!r40_mul(unit,count,&amount)||
   !r40_add(maximum[t->domain][t->category],amount,&maximum[t->domain][t->category]))
   return R39_OVER_LIMIT;
 }
 for(unsigned d=0;d<R39_DOMAINS;d++)for(unsigned c=0;c<R39_CATEGORIES;c++)
  if(request[d][c]>maximum[d][c]||
   l->byCategory[d][c]>maximum[d][c]-request[d][c])return R39_OVER_LIMIT;
 return r39_reserve(l,object,epoch,request,id);
}
/* A phase controller carries no byte counters and grants no capacity. Every
 * byte remains charged in R39. Term IDs are immutable manifest indices. */
typedef struct {unsigned phase;uint16_t term[R39_SLOTS];} R40Phase;
static inline void r40_phase_init(R40Phase *p){memset(p,0,sizeof(*p));}
static inline int r40_advance(R39Ledger *l,const R40Manifest *m,R40Phase *p,unsigned next){
  if(!r39_owner(l)||next>=R40_PHASES||next<p->phase)return R39_BAD_STATE;
  for(unsigned i=0;i<R39_SLOTS;i++)if(l->obligations[i].state==R39_HELD||
      l->obligations[i].state==R39_QUARANTINED){
    if(!p->term[i]||p->term[i]>m->count||
      !(m->terms[p->term[i]-1].phases&(1U<<next)))return R39_BAD_STATE;
    for(unsigned phase=p->phase;phase<=next;phase++)
      if(!(m->terms[p->term[i]-1].phases&(1U<<phase)))return R39_BAD_STATE;
  }
  p->phase=next;return R39_OK;
}
static inline int r40_reserve(R39Ledger *l,const R40Manifest *m,R40Phase *p,unsigned term,
  uint64_t object,uint64_t epoch,uint64_t payload,uint64_t *id){
  if(!l||!m||!p||!id||!m->terms||!r39_owner(l)||term>=m->count||
    m->count>R40_TERMS||p->phase>=R40_PHASES)return R39_BAD_STATE;
  R40Evaluation evaluated;
  int validated=r40_evaluate(m,&evaluated);if(validated)return validated;
  if(memcmp(&l->policy,&evaluated.policy,sizeof(l->policy)))return R39_BAD_STATE;
  const R40Term *t=&m->terms[term];uint64_t cap,amount,limit;unsigned held=0;
  if(t->evidence!=R40_ALL||!(t->phases&(1U<<p->phase))||payload>t->payload||
    !r40_add(t->payload,t->metadata,&cap)||!r40_add(payload,t->metadata,&amount)||
    !r40_mul(t->instances,t->actors,&limit))return R39_BAD_STATE;
  uint64_t total=0;
  for(unsigned i=0;i<R39_SLOTS;i++)if(p->term[i]==term+1&&
    (l->obligations[i].state==R39_HELD||l->obligations[i].state==R39_QUARANTINED)){
    if(!r40_add(total,l->obligations[i].bytes[t->domain][t->category],&total))return R39_OVER_LIMIT;
    held++;
  }
  uint64_t maximum;
  if(!r40_mul(cap,limit,&maximum)||held>=limit||amount>maximum||total>maximum-amount)return R39_OVER_LIMIT;
  uint64_t request[R39_DOMAINS][R39_CATEGORIES]={{0}};request[t->domain][t->category]=amount;
  int rc=r39_reserve(l,object,epoch,request,id);if(rc)return rc;
  for(unsigned i=0;i<R39_SLOTS;i++)if(l->obligations[i].id==*id){p->term[i]=(uint16_t)(term+1);return R39_OK;}
  return R39_BAD_STATE; /* no rollback/release on an impossible issuer fault */
}
#endif
