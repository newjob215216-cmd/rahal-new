/* One same-host SHM ABI. No MAIN/WAL descriptor is transferable by this
 * protocol. A numeric lease is not allocator/provider authority. */
#ifndef RAHAL_SHARED_MEMORY420
#define RAHAL_SHARED_MEMORY420
#include <stdint.h>
#define R420_SHM_PAGE_BYTES 32768
#define R420_SHM_PAGES 128
#define R420_SHARED_OBJECTS 64
#define R420_SHM_CAPACITY (UINT64_C(32768)*R420_SHM_PAGES)
enum {R420_SHARED_MAP=1,R420_SHARED_CONFIRM,R420_SHARED_CANCEL,
 R420_SHARED_LOCK,R420_SHARED_UNMAP_BEGIN,R420_SHARED_UNMAP_END,
 R420_SHARED_QUARANTINE};
enum {R420_MAP_EMPTY,R420_MAP_OFFERED,R420_MAP_CONFIRMED,
 R420_MAP_UNMAPPING,R420_MAP_TERMINAL,R420_MAP_QUARANTINED};
typedef struct {
 uint64_t lease,reservation,generation,dev,ino,mount,capacity,pageBytes,
  mainReservation,mainGeneration,namespaceId,namespaceGeneration,epoch,session;
} R420SharedDescriptor;
typedef struct {
 uint64_t reservation,generation,mainReservation,mainGeneration,dev,ino,mount,
  capacity,presentPages,epoch,namespaceId,namespaceGeneration,cleanup;
 uint32_t live,deleteRequested,descriptorClosed,quarantined;
} R420SharedObjectRecord;
typedef struct {
 R420SharedDescriptor identity;
 uint64_t mapped[2],pendingSequence,cleanup;
 uint32_t state,pendingPage,sharedLocks,exclusiveLocks,deleteRequested;
 uint32_t reserved;
} R420SharedReferenceRecord;
static inline int r420_shared_bit(const uint64_t bits[2],unsigned page){
 return page<R420_SHM_PAGES&&!!(bits[page/64]&(UINT64_C(1)<<(page%64)));
}
static inline void r420_shared_set(uint64_t bits[2],unsigned page){
 bits[page/64]|=UINT64_C(1)<<(page%64);
}
#endif
