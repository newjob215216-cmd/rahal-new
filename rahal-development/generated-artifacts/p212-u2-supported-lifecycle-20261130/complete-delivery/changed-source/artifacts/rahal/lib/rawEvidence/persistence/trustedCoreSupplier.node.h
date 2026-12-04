/* Native embedding adapter, not a capability issuer or a JS installation API.
 * This contract carries the existing Guardian R39 hold and A28 bound plan;
 * it creates no ledger, sqlite3* bridge, reservation or persisted layout.
 * The real governed supplier must be LINKED into the pinned native image.
 * No implementation, trust provenance or production grant is supplied here. */
#ifndef RAHAL_TRUSTED_CORE_SUPPLIER
#define RAHAL_TRUSTED_CORE_SUPPLIER
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include "authorityA28.node.h"
enum {R29_SUPPLIER_ABI=1,R29_OWNER_ROLE=1};
enum {R29_CONNECTION=1,R29_REFERENCE,R29_EXTERNAL,R29_SCALAR,R29_CONTROL,
 R29_READ_PREPARE,R29_READ_STEP,R29_MUTATION_PREPARE,R29_MUTATION_STEP};
typedef struct {int code;char fields[4][256];unsigned nulls;} R29Action;
typedef struct {
 uint64_t actor,actorStart,guardian,guardianStart,session,epoch,namespaceId,generation;
 uint64_t reservation,object,sourceToken,sourceDevice,sourceInode,sourceMount;
 unsigned role,category,nativeOnly,testOnly,accountingComplete;
 unsigned char sourceHash[32],runtimeHash[32],engineHash[32],supplierHash[32];
} R29Identity;
typedef struct {
 /* databaseObject is only the actual N-API object-identity observation for
  * the supported native embedding. NEVER unwrap/cast it as sqlite3*. The
  * governed bridge must prove the real same-engine connection separately.
  * Host retains the actual JS object; the supplier owns plan string storage
  * through retire_operation, independently of transient N-API handles. */
 uintptr_t environment,context,databaseObject;
 uint64_t transaction;
 char plan[65],sql[65],bindings[65],resource[65];
} R29Request;
typedef struct {
 R29Identity identity;
 R29Request request;
 Rahal28BoundPlan plan;
 /* Opaque to JS and this adapter. Only the authenticated native supplier
  * may interpret it; NEVER cast it to a SQLite or Node object pointer. */
 uint64_t custody;
} R29Capability;
typedef struct {
 unsigned abi,nativeOnly,testOnly;
 int (*connection)(const R29Request *,R29Capability *);
 int (*authenticate)(const R29Capability *);
 int (*operation)(const R29Capability *,const R29Request *,R29Capability *,
   R29Action *,unsigned,unsigned *);
 /* Existing Guardian authority authorizes the exact effect inside the
  * retained hold. unknownPhysicalCost is explicit, NEVER a zero-cost claim.
  * The supplier must resolve a qualified bound or refuse; no local maxima. */
 int (*effect)(const R29Capability *,unsigned,uint64_t,unsigned);
 int (*retire_operation)(const R29Capability *);
 int (*retire_connection)(const R29Capability *);
 void (*quarantine)(const R29Capability *);
} R29Supplier;
#if defined(__GNUC__)
#ifdef __cplusplus
extern "C" {
#endif
extern const R29Supplier *rahal29_governed_supplier(void)
#ifndef R29_NATIVE_SUPPLIER_IMPLEMENTATION
 __attribute__((weak,visibility("hidden")));
#else
 __attribute__((visibility("hidden")));
#endif
#ifdef __cplusplus
}
#endif
#endif
static inline int r29_nonzero(const unsigned char *p,size_t n){
 unsigned value=0;for(size_t i=0;i<n;i++)value|=p[i];return value!=0;
}
static inline int r29_hash(const char text[65]){
 return memchr(text,0,65)==text+64&&strspn(text,"0123456789abcdef")==64;
}
static inline int r29_supplier_valid(const R29Supplier *s){
 return s&&s->abi==R29_SUPPLIER_ABI&&s->nativeOnly==1&&!s->testOnly&&
  s->connection&&s->authenticate&&s->operation&&s->effect&&
  s->retire_operation&&s->retire_connection&&s->quarantine;
}
static inline int r29_identity_valid(const R29Identity *i){
 return i&&i->actor&&i->actorStart&&i->guardian&&i->guardianStart&&i->session&&
  i->epoch&&i->namespaceId&&i->generation&&i->reservation&&i->object&&
  i->sourceToken&&i->sourceInode&&i->sourceMount&&i->role==R29_OWNER_ROLE&&
  i->category<10&&i->nativeOnly==1&&!i->testOnly&&i->accountingComplete==1&&
  r29_nonzero(i->sourceHash,32)&&r29_nonzero(i->runtimeHash,32)&&
  r29_nonzero(i->engineHash,32)&&r29_nonzero(i->supplierHash,32);
}
static inline int r29_capability_valid(const R29Capability *c,const R29Request *q,
 const R29Identity *connection){
 return c&&q&&q->environment&&q->context&&q->databaseObject&&c->custody&&r29_identity_valid(&c->identity)&&
  !memcmp(&c->request,q,sizeof(*q))&&
  (!connection||!memcmp(&c->identity,connection,sizeof(*connection)));
}
static inline int r29_operation_valid(const R29Capability *c,const R29Request *q,
 const R29Identity *connection,const R29Action *actions,unsigned count){
 if(!r29_capability_valid(c,q,connection)||!q->transaction||
   !r29_hash(q->plan)||!r29_hash(q->sql)||!r29_hash(q->bindings)||!r29_hash(q->resource)||
   c->plan.transaction!=q->transaction||!c->plan.writer_epoch||!c->plan.one_use_grant||
   c->plan.accounting_complete!=1||c->plan.final_catalog_bound!=1||
   !r29_nonzero(c->plan.plan_digest,32)||!r29_nonzero(c->plan.resource_digest,32)||
   !c->plan.transitions||c->plan.transitions>8||!count||count>256)return 0;
 /* No caller's JS action list can become authorization. Derive the exact
  * schedule from the authenticated native supplier, with bounded strings. */
 for(unsigned n=0;n<count;n++){
  if(actions[n].code<=0||actions[n].code==24||actions[n].code==25||actions[n].nulls>15)return 0;
  for(unsigned f=0;f<4;f++)
   if(!memchr(actions[n].fields[f],0,256)||
     ((actions[n].nulls&(1U<<f))&&actions[n].fields[f][0]))return 0;
 }
 if(!c->plan.namespace_id[0]||!memchr(c->plan.namespace_id,0,sizeof(c->plan.namespace_id))||
   !c->plan.operation[0]||!memchr(c->plan.operation,0,sizeof(c->plan.operation))||
   !c->plan.event_id[0]||!memchr(c->plan.event_id,0,sizeof(c->plan.event_id))||
   !c->plan.invocation_id[0]||!memchr(c->plan.invocation_id,0,sizeof(c->plan.invocation_id)))return 0;
 for(unsigned n=0;n<c->plan.transitions;n++)
  if(!c->plan.rows[n].guard||!c->plan.rows[n].table||!c->plan.rows[n].event||
    !c->plan.rows[n].before||!c->plan.rows[n].after)return 0;
 for(unsigned n=0;n<32;n++){
  static const char hex[]="0123456789abcdef";
  if(q->plan[n*2]!=hex[c->plan.plan_digest[n]>>4]||
    q->plan[n*2+1]!=hex[c->plan.plan_digest[n]&15]||
    q->resource[n*2]!=hex[c->plan.resource_digest[n]>>4]||
    q->resource[n*2+1]!=hex[c->plan.resource_digest[n]&15])return 0;
 }
 return 1;
}
#endif
