#ifndef RAHAL_NAMESPACE_OPERATION402
#define RAHAL_NAMESPACE_OPERATION402
/* Versioned metadata inside the existing fixed-size A27 frame. No ABI change
 * to historical marker/registry/frame layouts. Tokens select native objects;
 * they never grant capacity without the matching Guardian/R39 state. */
typedef struct {
  uint32_t magic,version,category,reserved;
  uint64_t sourceToken,epoch,generation,reservation,dev,ino,mount,maximum;
} R402Operation;
_Static_assert(sizeof(R402Operation)==80,"A402 operation wire ABI");
static inline void r402_operation_pack(A27Message *m,const R402Operation *o){
  memset(m->stage,0,sizeof(m->stage));memcpy(m->stage,o,sizeof(*o));
}
static inline int r402_operation_read(const A27Message *m,R402Operation *o){
  memcpy(o,m->stage,sizeof(*o));
  if(o->magic!=0x41343032||o->version!=1||o->reserved||o->category>=10||
    !o->sourceToken||!o->epoch||!o->generation||!o->reservation||!o->ino||!o->mount||!o->maximum)return 0;
  for(size_t i=sizeof(*o);i<sizeof(m->stage);i++)if(m->stage[i])return 0;
  return 1;
}
#endif
