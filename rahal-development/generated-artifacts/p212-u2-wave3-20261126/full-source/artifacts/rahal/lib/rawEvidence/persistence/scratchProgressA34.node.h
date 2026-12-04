/* Durable per-object state; shared by the real Owner interposer and Guardian.
 * Allocation evidence is NOT filesystem capacity admission. */
#ifndef RAHAL_PROGRESS_A34
#define RAHAL_PROGRESS_A34
enum {A34_REGISTERED=1,A34_COPY_INTENT,A34_COPY_PARTIAL,A34_COPY_FAILED,
  A34_COPY_VERIFIED,A34_CLOSE_UNCERTAIN,A34_CLEANING,A34_QUARANTINED,A34_RELEASED};
typedef struct {
  uint64_t writtenEnd,pendingOffset,pendingBytes,observedLogicalBytes,allocatedBlocks;
  uint64_t allocationRequestedBytes,fallocationSuccessfulBytes;
  unsigned phase,inFlight,lastErrno;
  unsigned allocationInFlight,allocationErrno;
} A34Progress;
static inline int allocation_entry34(A34Progress *p,uint64_t bytes,uint64_t maximum){
  if(p->inFlight||p->allocationInFlight||p->writtenEnd||bytes>maximum||
    (p->phase!=A34_REGISTERED&&p->phase!=A34_COPY_FAILED))return 0;
  p->allocationRequestedBytes=bytes;p->allocationInFlight=1;p->phase=A34_COPY_INTENT;return 1;
}
static inline int allocation_exit34(A34Progress *p,unsigned error){
  if(!p->allocationInFlight||error>4095)return 0;
  p->allocationInFlight=0;p->allocationErrno=error;
  p->fallocationSuccessfulBytes=error?0:p->allocationRequestedBytes;
  p->phase=error?A34_COPY_FAILED:A34_REGISTERED;return 1;
}
static inline int progress_entry34(A34Progress *p,uint64_t offset,uint64_t bytes,uint64_t maximum){
  if(p->inFlight||p->allocationInFlight||p->allocationErrno||
    (maximum&&p->fallocationSuccessfulBytes!=maximum)||
    (p->phase!=A34_REGISTERED&&p->phase!=A34_COPY_PARTIAL&&p->phase!=A34_COPY_FAILED)||
    offset!=p->writtenEnd||offset>maximum||bytes>maximum-offset)return 0;
  p->pendingOffset=offset;p->pendingBytes=bytes;p->inFlight=1;p->phase=A34_COPY_INTENT;return 1;
}
static inline int progress_exit34(A34Progress *p,uint64_t bytes,unsigned error){
  if(!p->inFlight||bytes>p->pendingBytes||error>4095||(error&&bytes))return 0;
  p->lastErrno=error;p->inFlight=0;
  if(error){p->phase=A34_COPY_FAILED;return 1;}
  p->writtenEnd=p->pendingOffset+bytes;p->phase=A34_COPY_PARTIAL;return 1;
}
#endif
