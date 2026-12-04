/* Pure, bounded transition validator used by the actual Guardian copy path.
 * It issues no capacity, performs no I/O and cannot create provider proof.
 * Failure preserves an outstanding intent for Guardian quarantine. */
#ifndef RAHAL_STORAGE_TRANSITION405
#define RAHAL_STORAGE_TRANSITION405
enum {R405_NO_IO,R405_COPY_IO,R405_ALLOCATION_IO};
static inline int r405_storage_transition(R40LocalObject *o,const char *phase,
  uint64_t at,uint64_t bytes,unsigned error){
  if(!o||!phase||!o->maximum)return 0;
  unsigned entry=!strcmp(phase,"copy-entry")?R405_COPY_IO:
    !strcmp(phase,"allocation-entry")?R405_ALLOCATION_IO:0;
  if(entry){
    if(error||o->copyInFlight||at>o->maximum||bytes>o->maximum-at)return 0;
    o->copyInFlight=entry;o->plannedOffset=at;o->plannedLength=bytes;return 1;
  }
  unsigned exit=!strcmp(phase,"copy-exit")?R405_COPY_IO:
    !strcmp(phase,"allocation-exit")?R405_ALLOCATION_IO:0;
  if(!exit||o->copyInFlight!=exit||at!=o->plannedOffset||
    error||bytes!=o->plannedLength||
    (exit==R405_COPY_IO&&o->copiedBytes>UINT64_MAX-bytes))return 0;
  if(exit==R405_COPY_IO)o->copiedBytes+=bytes;
  o->copyInFlight=R405_NO_IO;return 1;
}
#endif
