/* Standalone supplier-side contract: no extension initialization, engine open,
 * allocator hook, private state, capacity ledger or authority implementation. */
#ifndef RAHAL_NATIVE_RESOURCE_CONTRACT
#define RAHAL_NATIVE_RESOURCE_CONTRACT
#include <stdint.h>
#include "originalBridgeA436.node.h"
typedef struct sqlite3_api_routines sqlite3_api_routines;
enum {R439_READER=1,R439_PREPARE,R439_STEP,R439_RESULT,R439_BACKUP_OPEN,
 R439_BACKUP_INIT,R439_BACKUP_STEP,R439_PROFILE,R439_RETIRE_STATEMENT,
 R439_RETIRE_BACKUP,R439_RETIRE_CONNECTION};
typedef struct {
 unsigned abi,nativeOnly,testOnly,role,category;
 uint64_t actor,actorStart,guardian,guardianStart,session,epoch,namespaceId,generation;
 uint64_t reservation,object,sourceToken;
 unsigned char sourceHash[32],runtimeHash[32],engineHash[32];
 const sqlite3_api_routines *engine;
 R436Grant original;
 int (*authenticate)(const void *);
 int (*effect)(const void *,unsigned,uint64_t,unsigned,const char *,const char *);
 int (*retire)(const void *,unsigned);
 void (*quarantine)(const void *);
} R439ResourceBinding;
#ifdef __cplusplus
extern "C" {
#endif
extern int rahal439_resource_binding(const sqlite3_api_routines *,R439ResourceBinding *)
#ifndef R439_NATIVE_RESOURCE_IMPLEMENTATION
 __attribute__((weak,visibility("hidden")));
#else
 __attribute__((visibility("hidden")));
#endif
#ifdef __cplusplus
}
#endif
#endif
