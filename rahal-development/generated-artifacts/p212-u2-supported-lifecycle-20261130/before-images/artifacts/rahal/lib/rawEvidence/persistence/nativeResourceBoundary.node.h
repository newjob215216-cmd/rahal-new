/* Same-engine project-owned boundary, not a SQLite allocator replacement.
 * Fixed native adapter for the EXISTING authenticated Guardian R39 grant.
 * No SQL/JS install, new ledger, fake maxima or sqlite3* inference. */
#ifndef RAHAL_NATIVE_RESOURCE_BOUNDARY
#define RAHAL_NATIVE_RESOURCE_BOUNDARY
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <unistd.h>
#include "originalBridgeA436.node.h"
enum {R439_READER=1,R439_PREPARE,R439_STEP,R439_RESULT,R439_BACKUP_OPEN,
 R439_BACKUP_INIT,R439_BACKUP_STEP,R439_PROFILE,R439_RETIRE_STATEMENT,
 R439_RETIRE_BACKUP,R439_RETIRE_CONNECTION};
typedef struct {
 unsigned abi,nativeOnly,testOnly,role,category;
 uint64_t actor,actorStart,guardian,guardianStart,session,epoch,namespaceId,generation;
 uint64_t reservation,object,sourceToken;
 unsigned char sourceHash[32],runtimeHash[32],engineHash[32];
 const sqlite3_api_routines *engine;
 R436Grant original; /* Source ownership, separate from the memory hold. */
 /* No callback can reinterpret a borrowed JS database as this engine. */
 int (*authenticate)(const void *);
 int (*effect)(const void *,unsigned,uint64_t,unsigned,const char *,const char *);
 int (*retire)(const void *,unsigned);
 void (*quarantine)(const void *);
} R439ResourceBinding;
extern int rahal439_resource_binding(const sqlite3_api_routines *,R439ResourceBinding *)
 __attribute__((weak,visibility("hidden")));
static R439ResourceBinding resource439;
static unsigned resource_attempted439,resource_busy439,resource_unknown439;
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
 if(resource_busy439||resource_unknown439||!r439_valid(&resource439))return 0;
 R439ResourceBinding saved=resource439;
 resource_busy439=1;
 int rc=resource439.authenticate(&resource439);
 resource_busy439=0;
 if(rc!=SQLITE_OK||memcmp(&saved,&resource439,sizeof(saved))){
  resource_unknown439=1;return 0;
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
 if(rc!=SQLITE_OK||!r439_authenticate()){resource_unknown439=1;return SQLITE_AUTH;}
 return SQLITE_OK;
}
static inline void r439_quarantine(void){
 if(resource_busy439)return;
 resource_unknown439=1;
 if(resource439.quarantine){
  resource_busy439=1;resource439.quarantine(&resource439);resource_busy439=0;
 }
}
static inline int r439_effect(unsigned kind,uint64_t payload,const char *source,const char *symbol){
 if(!source||!symbol||kind<R439_READER||kind>R439_PROFILE||
   r439_install()!=SQLITE_OK)return SQLITE_AUTH;
 resource_busy439=1;
 R439ResourceBinding saved=resource439;
 int rc=resource439.effect(&resource439,kind,payload,1,source,symbol);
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
 resource_busy439=1;int rc=resource439.retire(&resource439,kind);resource_busy439=0;
 if(rc!=SQLITE_OK||memcmp(&saved,&resource439,sizeof(saved))||!r439_authenticate()){
  r439_quarantine();return rc==SQLITE_OK?SQLITE_AUTH:rc;
 }
 return SQLITE_OK;
}
#endif
