#ifndef RAHAL_GUARDIAN_SESSION_STATE417
#define RAHAL_GUARDIAN_SESSION_STATE417
#include "localStorageA40.node.h"
#include "guardianSessionsA417.node.h"
#include "referenceJournalA418.node.h"
#define R415_REFS 16
typedef struct {
 R40LocalObject *object;uint64_t connection;
 unsigned acquired,acquireFlags;
 int fd,closed,lock,result;int64_t observed;
 R415Frame admitted;unsigned afterVerified;
 int64_t progressed,deadline;uint64_t ticket;
 /* OFD identity is Guardian-epoch + this monotone fresh-open generation,
  * not a claim that an inode number is an OS OFD identifier. Never restored
  * into an FD from journal bytes. */
 uint64_t ofdGeneration;
 unsigned terminal,operationState,dirty;
 R420SharedReferenceRecord shared;
} R415Reference;
typedef struct {R420SharedObjectRecord record;int fd;} R420NativeShared;
static R420NativeShared r420_shared_objects[R420_SHARED_OBJECTS];
typedef struct {
 R417SessionIdentity identity;
 uint64_t seq;int bound,poisoned;
 R415Reference refs[R415_REFS];
 R415Frame request,response;R415Packet packet;
 R418ObservationRecord observation;
} R415Service;
/* Exact static payload, not a bound on stack/kernel/allocator/runtime costs.
 * Actor multiplicity, overlap and destruction evidence remain mandatory. */
#define R417_SESSION_WORKSPACE_BYTES \
 (sizeof(R415Service)*R417_SESSIONS+sizeof(r420_shared_objects)+ \
  sizeof(R415Service *)+2*sizeof(uint64_t)+4096)
#endif
