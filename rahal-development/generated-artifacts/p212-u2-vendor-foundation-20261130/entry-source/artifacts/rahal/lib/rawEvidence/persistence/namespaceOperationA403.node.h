/* Versioned private selector, never a transferable capacity authority.
 * The Guardian re-derives every field from its live namespace/plan/ledger.
 * A402's 80-byte diagnostic ABI remains separately readable by its parser. */
#ifndef RAHAL_NAMESPACE_OPERATION403
#define RAHAL_NAMESPACE_OPERATION403
#include <stddef.h>
#include "namespaceOperationA402.node.h"
#include "resourceEnvelopeA40.node.h"
typedef struct {
  uint32_t magic,version,category,reserved;
  uint64_t sourceToken,epoch,generation,reservation,dev,ino,mount,maximum;
  uint64_t namespaceId,namespaceGeneration,metadataBytes,inodes,entries;
  uint64_t providerCow,providerSnapshots,providerReplication;
  char sourceHash[65];
} R403Operation;
_Static_assert(offsetof(R403Operation,sourceHash)==144,"A403 operation wire ABI");
#define R403_OPERATION_BYTES (144+65)
static inline void r403_operation_pack(A27Message *m,const R403Operation *o){
  memset(m->stage,0,sizeof(m->stage));memcpy(m->stage,o,R403_OPERATION_BYTES);
}
static inline int r403_operation_read(const A27Message *m,R403Operation *o){
  memset(o,0,sizeof(*o));memcpy(o,m->stage,R403_OPERATION_BYTES);
  if(o->magic!=0x41343033||o->version!=2||o->reserved||o->category>=10||
    !o->sourceToken||!o->epoch||!o->generation||!o->reservation||!o->ino||!o->mount||!o->maximum||
    !o->namespaceId||!o->namespaceGeneration||!o->metadataBytes||!o->inodes||!o->entries||
    !o->providerCow||!o->providerSnapshots||!o->providerReplication||!r40_hash(o->sourceHash))return 0;
  for(size_t i=R403_OPERATION_BYTES;i<sizeof(m->stage);i++)if(m->stage[i])return 0;
  return 1;
}
#endif
