/* RESOURCE-U2-R5 native identity domains. These values are not capabilities
 * minted by SQLite. Only the private Guardian transport may issue/settle them.
 * In particular, completing an operation never releases an object hold, and
 * closing a local reference is NOT a provider reclaim receipt.
 */
#ifndef RAHAL_VFS_AUTHORITY408
#define RAHAL_VFS_AUTHORITY408
#include <stdint.h>
typedef struct { uint64_t value; } R408StorageId;
typedef struct { uint64_t value; } R408ShmLeaseId;
typedef struct {
  uint64_t value,epoch,namespaceId,generation,connection;
} R408OperationTicket;
typedef enum {
  R408_OBJECT=1,R408_OPERATION=2,R408_SHM_LEASE=3
} R408AuthorityDomain;
typedef struct {
  uint64_t value,epoch,namespaceId,generation,connection;
  R408AuthorityDomain domain;
} R408CleanupObligation;
typedef enum {
  R408_OBJECT_CANCEL_BEFORE_EFFECT=1,
  R408_OBJECT_CLOSE_LOCAL_REFERENCE,
  R408_OBJECT_QUARANTINE
} R408ObjectSettlement;
typedef enum {
  R408_TICKET_CANCEL_BEFORE_EFFECT=1,
  R408_TICKET_COMPLETE,
  R408_TICKET_QUARANTINE
} R408TicketSettlement;
typedef enum {
  R408_SHM_CANCEL_BEFORE_EFFECT=1,
  R408_SHM_ATTACH_REFERENCE,
  R408_SHM_DETACH_REFERENCE,
  R408_SHM_RELEASE_LOCAL_REFERENCE,
  R408_SHM_QUARANTINE
} R408ShmSettlement;
typedef enum {
  R408_SHM_NONE=0,R408_SHM_RESERVED,R408_SHM_ATTACHED,R408_SHM_MAPPED,
  R408_SHM_DETACHING,R408_SHM_RELEASE_PENDING,R408_SHM_RELEASED,
  R408_SHM_QUARANTINED
} R408ShmState;
#endif
