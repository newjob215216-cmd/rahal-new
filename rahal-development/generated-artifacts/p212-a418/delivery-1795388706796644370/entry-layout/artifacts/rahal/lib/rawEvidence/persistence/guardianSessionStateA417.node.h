#ifndef RAHAL_GUARDIAN_SESSION_STATE417
#define RAHAL_GUARDIAN_SESSION_STATE417
#include "localStorageA40.node.h"
#include "guardianSessionsA417.node.h"
#define R415_REFS 16
typedef struct {
 R40LocalObject *object;uint64_t connection;
 unsigned acquired,acquireFlags;
 int fd,closed,lock,result;int64_t observed;
 R415Frame admitted;unsigned afterVerified;
 int64_t progressed,deadline;uint64_t ticket;
} R415Reference;
typedef struct {
 R417SessionIdentity identity;
 uint64_t seq;int bound,poisoned;
 R415Reference refs[R415_REFS];
 R415Frame request,response;R415Packet packet;
} R415Service;
/* Exact static payload, not a bound on stack/kernel/allocator/runtime costs.
 * Actor multiplicity, overlap and destruction evidence remain mandatory. */
#define R417_SESSION_WORKSPACE_BYTES \
 (sizeof(R415Service)*R417_SESSIONS+sizeof(R415Service *)+sizeof(uint64_t)+4096)
#endif
