/* Native-private acceptance witness. No persisted layout or IPC authority.
 * Only successful writers publish this after their actual durable record(s).
 * The consumer matches the exact object bytes and requested transition. */
#ifndef RAHAL_JOURNAL_CHECKPOINT_WAVE3
#define RAHAL_JOURNAL_CHECKPOINT_WAVE3
typedef struct {
 const R40Local *context;
 uint64_t serial,sequence,referenceSequence,epoch,namespaceId,generation;
 uint64_t reservation,object;
 unsigned requested,phase,index;
 char baseHash[65],referenceHash[65],objectHash[65];
} R423Checkpoint;
static R423Checkpoint r423_accepted;
static inline void r423_object_hash(const R40LocalObject *o,char hash[65]){
 A24Sha h;a24sha_init(&h);
 a24sha_update(&h,(const unsigned char *)o,sizeof(*o));a24sha_final(&h,hash);
}
static inline int r423_accept(R40Local *l,R40LocalObject *o,unsigned requested,
 unsigned phase,uint64_t sequence,uint64_t referenceSequence,
 const char *baseHash,const char *referenceHash){
 if(!l||!o)return 0;
 uintptr_t at=(uintptr_t)o,first=(uintptr_t)l->objects;
 if(at<first||at>=first+sizeof(l->objects)||(at-first)%sizeof(*o)||
  !sequence||sequence!=l->journalSequence||!r40_hash(baseHash)||
  (referenceSequence&&!r40_hash(referenceHash))||
  r423_accepted.serial==UINT64_MAX)return 0;
 R423Checkpoint next={.context=l,.serial=r423_accepted.serial+1,
  .sequence=sequence,.referenceSequence=referenceSequence,
  .epoch=l->namespaceEpoch,.namespaceId=l->namespaceId,
  .generation=l->namespaceGeneration,.reservation=o->reservation,
  .object=o->generation,.requested=requested,.phase=phase,
  .index=(unsigned)((at-first)/sizeof(*o))};
 memcpy(next.baseHash,baseHash,65);
 if(referenceSequence)memcpy(next.referenceHash,referenceHash,65);
 r423_object_hash(o,next.objectHash);r423_accepted=next;return 1;
}
static inline int r423_matches(const R423Checkpoint *a,R40Local *l,
 const R40LocalObject *o,unsigned requested,uint64_t previousSerial,
 uint64_t previousSequence){
 if(!a||!l||!o||a->context!=l||previousSerial==UINT64_MAX||
  a->serial!=previousSerial+1||
  a->sequence<=previousSequence||a->sequence!=l->journalSequence||
  a->epoch!=l->namespaceEpoch||a->epoch!=o->epoch||
  a->namespaceId!=l->namespaceId||a->generation!=l->namespaceGeneration||
  !a->reservation||a->reservation!=o->reservation||a->object!=o->generation||
  a->requested!=requested||(requested!=R402_RPC_CHECKPOINT&&a->phase!=requested)||
  a->index>=R40_LOCAL_SLOTS||
  &l->objects[a->index]!=o||a->phase!=l->phases[a->index]||
  !r40_hash(a->baseHash)||
  (l->journalContext&&(!a->referenceSequence||!r40_hash(a->referenceHash))))return 0;
 char hash[65];r423_object_hash(o,hash);return !strcmp(hash,a->objectHash);
}
#endif
