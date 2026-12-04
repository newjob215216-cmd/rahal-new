/* Standalone native supplier ABI. No Guardian-private globals, SQLite open,
 * persisted representation, admission or implementation is defined here.
 * ABI 440 adds exact control-graph custody to the former 439 count query;
 * old suppliers MUST be refused, not read with a different structure size. */
#ifndef RAHAL_GUARDIAN_TERMINAL_CONTRACT
#define RAHAL_GUARDIAN_TERMINAL_CONTRACT
#include <stdint.h>
enum {R439_TERMINAL_ABI=440,R439_TERMINAL_DIRECTORIES=5};
enum {R428_SESSION=1,R428_REFERENCE=2,R428_MAPPING=4,R428_LAUNCH=8,
 R428_OBJECT=16,R428_ALIAS=32,R428_SOURCE=64,R428_IDENTITY=128};
typedef struct {
 uint64_t epoch,namespaceId,generation;
 unsigned open,unknown,sessions,references,mappings,launches,objects,aliases;
} R428Holders;
typedef struct {
 int64_t fd,previous;
 uint64_t dev,inode,mount,previousDev,previousInode,previousMount;
 unsigned owned,unknown;
} R439DirectoryCustody;
typedef struct {
 uint64_t epoch,namespaceId,generation,resourceSequence,journalSequence,referenceSequence;
 R428Holders local;
 uint64_t reservation,object,sourceToken;
 uint64_t device,inode,mount,bytes,rounded,checkpoint,rootReservation;
 char sourceManifestHash[65];
 unsigned category,objectScope;
 unsigned abi,bytesInQuery;
 R439DirectoryCustody directories[R439_TERMINAL_DIRECTORIES];
 /* Digest of the actual existing Guardian tables, including journal,
  * recovery, refusal and root/control memory. Not a new ledger or a kernel
  * proof; it prevents equal aggregate counts hiding changed local custody.
  * This is process-local observation, NOT a portable persisted hash format. */
 char controlGraphHash[65];
} R439TerminalQuery;
typedef struct {
 unsigned abi,nativeOnly,testOnly;
 int (*verify)(const R439TerminalQuery *);
} R439TerminalSupplier;
#ifdef __cplusplus
extern "C" {
#endif
extern const R439TerminalSupplier *rahal439_terminal_supplier(void)
#ifndef R439_TERMINAL_SUPPLIER_IMPLEMENTATION
 __attribute__((weak,visibility("hidden")));
#else
 __attribute__((visibility("hidden")));
#endif
#ifdef __cplusplus
}
#endif
#endif
