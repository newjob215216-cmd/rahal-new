/* Same-engine project-owned boundary, not a SQLite allocator replacement.
 * Fixed native adapter for the EXISTING authenticated Guardian R39 grant.
 * No SQL/JS install, new ledger, fake maxima or sqlite3* inference. */
#ifndef RAHAL_NATIVE_RESOURCE_BOUNDARY
#define RAHAL_NATIVE_RESOURCE_BOUNDARY
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <unistd.h>
#include "nativeResourceContract.node.h"
static R439ResourceBinding resource439;
/* Immutable native view, not a second reservation. Never invoke a callback
 * from a binding a failed supplier has just retargeted. */
static R439ResourceBinding resource_contract439;
static unsigned resource_attempted439,resource_busy439,resource_unknown439,resource_bound439;
static unsigned resource_quarantined439;
static inline void r439_quarantine(void);
static inline int r439_nonzero(const unsigned char *p,size_t n){
 unsigned v=0;for(size_t i=0;i<n;i++)v|=p[i];return v!=0;
}
static inline int r439_valid(const R439ResourceBinding *b){
 return b&&b->abi==439&&b->nativeOnly==1&&!b->testOnly&&
  (b->role==1||b->role==2)&&b->category<10&&b->actor==(uint64_t)getpid()&&
  b->actorStart&&b->guardian&&b->guardianStart&&b->session&&b->epoch&&
  b->namespaceId&&b->generation&&b->reservation&&b->object&&b->sourceToken&&
  b->engine==sqlite3_api&&b->authenticate&&b->effect&&b->retire&&b->quarantine&&
  b->original.abi==436&&b->original.bytes==sizeof(R436Grant)&&
   b->original.epoch==b->epoch&&b->original.namespaceId==b->namespaceId&&
   b->original.namespaceGeneration==b->generation&&
  b->original.reservation&&b->original.object&&b->original.sourceToken&&
  b->original.journalAbsent==1&&b->original.source[0].ino==b->original.object&&
  r439_nonzero(b->sourceHash,32)&&r439_nonzero(b->runtimeHash,32)&&r439_nonzero(b->engineHash,32);
}
static inline int r439_authenticate(void){
 if(resource_busy439){resource_unknown439=1;return 0;}
 if(resource_unknown439){r439_quarantine();return 0;}
 if(!resource_bound439||!r439_valid(&resource439)||
   memcmp(&resource_contract439,&resource439,sizeof(resource439))){
  r439_quarantine();return 0;
 }
 R439ResourceBinding saved=resource439;
 resource_busy439=1;
 int rc=resource_contract439.authenticate(&resource439);
 resource_busy439=0;
 if(rc!=SQLITE_OK||resource_unknown439||memcmp(&saved,&resource439,sizeof(saved))){
  r439_quarantine();return 0;
 }
 return 1;
}
static inline int r439_install(void){
 if(resource_attempted439)return r439_authenticate()?SQLITE_OK:SQLITE_AUTH;
 resource_attempted439=1;
 if(!rahal439_resource_binding)return SQLITE_AUTH;
 resource_busy439=1;
 int rc=rahal439_resource_binding(sqlite3_api,&resource439);
 resource_busy439=0;
 if(rc!=SQLITE_OK||resource_unknown439||!r439_valid(&resource439)){
  resource_unknown439=1;return SQLITE_AUTH;
 }
 resource_contract439=resource439;resource_bound439=1;
 if(!r439_authenticate()){resource_unknown439=1;return SQLITE_AUTH;}
 return SQLITE_OK;
}
static inline void r439_quarantine(void){
 resource_unknown439=1;
 if(resource_busy439)return;
 if(resource_bound439&&!resource_quarantined439&&resource_contract439.quarantine){
   /* Callback identity alone is insufficient: the mutable supplier view may
    * now name another hold. Pass original custody and never expose the pinned
    * private copy itself to a callback that has already violated its contract. */
   R439ResourceBinding original=resource_contract439;
   /* Authentication can fail before the caller reaches effect/retire. Notify
    * the original custodian there too, exactly once, without refunding a hold.
    * Mark before entry so recursive refusal cannot duplicate the callback. */
   resource_quarantined439=1;
   resource_busy439=1;resource_contract439.quarantine(&original);resource_busy439=0;
 }
}
static inline int r439_effect(unsigned kind,uint64_t payload,const char *source,const char *symbol){
 if(!source||!symbol||kind<R439_READER||kind>R439_PROFILE||
   r439_install()!=SQLITE_OK)return SQLITE_AUTH;
 resource_busy439=1;
 R439ResourceBinding saved=resource439;
 int rc=resource_contract439.effect(&resource439,kind,payload,1,source,symbol);
 resource_busy439=0;
 if(rc!=SQLITE_OK||memcmp(&saved,&resource439,sizeof(saved))||!r439_authenticate()){
  r439_quarantine();return rc==SQLITE_OK?SQLITE_AUTH:rc;
 }
 return SQLITE_OK;
}
/* Release-only operations do not allocate/reserve anew. A callback reports
 * local retirement, not destruction. Uncertainty remains in this binding. */
static inline int r439_retire(unsigned kind){
 if(kind<R439_RETIRE_STATEMENT||kind>R439_RETIRE_CONNECTION||
   !r439_authenticate())return SQLITE_AUTH;
 R439ResourceBinding saved=resource439;
 resource_busy439=1;int rc=resource_contract439.retire(&resource439,kind);resource_busy439=0;
 if(rc!=SQLITE_OK||memcmp(&saved,&resource439,sizeof(saved))||!r439_authenticate()){
  r439_quarantine();return rc==SQLITE_OK?SQLITE_AUTH:rc;
 }
 return SQLITE_OK;
}
#endif
