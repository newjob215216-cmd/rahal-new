/* Retained raw-image evidence, not a journal, issuer, provider or FD restore.
 * Cold recovery has no retained independent dimension proof and stays UNKNOWN.
 * Legacy translated layouts are explicitly excluded from exact raw binding. */
#ifndef RAHAL_RECOVERY_HANDOFF_WAVE4
#define RAHAL_RECOVERY_HANDOFF_WAVE4
typedef struct {
 uint64_t epoch,namespaceId,generation,sequence,referenceSequence;
 unsigned accepted,baseVersion,referenceVersion;
 char baseHash[65],referenceHash[65],sourceHash[65];
} R424RecoveryEvidence;
static R424RecoveryEvidence recovery424;
static int r424_recovery_pair(const R403NamespaceImage *im,const R418ReferenceImage *ref){
 if(!im||!ref||im->magic!=UINT32_C(0x41343033)||im->version!=2||ref->version!=4||
  !im->epoch||!im->namespaceId||!im->generation||!r418_reference_shape(ref)||
  !im->sequence||!r40_hash(im->sha)||!r40_hash(ref->sha)||
  im->epoch!=ref->epoch||im->namespaceId!=ref->namespaceId||
  im->generation!=ref->namespaceGeneration||
  ref->bootstrapSequence!=im->sequence||!ref->sequence||
  memcmp(ref->bootstrapHash,im->sha,65)||
  memcmp(ref->sourceHash,im->sourceHash,65)||
  !r418_reference_matches_base(ref,im))return 0;
 char hash[65];A24Sha h;
 a24sha_init(&h);a24sha_update(&h,(const unsigned char *)im,offsetof(R403NamespaceImage,sha));
 a24sha_final(&h,hash);if(strcmp(hash,im->sha))return 0;
 a24sha_init(&h);a24sha_update(&h,(const unsigned char *)ref,offsetof(R418ReferenceImage,sha));
 a24sha_final(&h,hash);return !strcmp(hash,ref->sha);
}
static int r424_recovery_handoff(const R403NamespaceImage *im,const R418ReferenceImage *ref){
 memset(&recovery424,0,sizeof(recovery424));
 if(!im){
  /* A failed next decode cannot leave a prior known-mask usable. Keep the
   * independent historical quantities and their accepted record for possible
   * exact matching, but never retain live FD or admission state. */
  for(unsigned i=0;i<R422_METADATA_SLOTS;i++){
   R422MetadataSlot *s=&metadata_pool422.slots[i];
   if(s->reservation){s->knownDimensions=0;s->fd=-1;
    s->state=R422_META_QUARANTINED;s->referenceUnknown=1;}
  }
  return ref?0:1;
 }
 int pair=r424_recovery_pair(im,ref);
 if(!r422_recover_inventory(im))return 0;
 recovery424=(R424RecoveryEvidence){.epoch=im->epoch,.namespaceId=im->namespaceId,
  .generation=im->generation,.sequence=im->sequence,.baseVersion=im->version,
  .referenceVersion=ref?ref->version:0,.referenceSequence=ref?ref->sequence:0,
  .accepted=(unsigned)pair};
 memcpy(recovery424.baseHash,im->sha,65);
 memcpy(recovery424.sourceHash,im->sourceHash,65);
 if(ref)memcpy(recovery424.referenceHash,ref->sha,65);
 for(unsigned i=0;i<R39_SLOTS;i++){
  R422MetadataSlot *s=&metadata_pool422.slots[R422_BOOTSTRAP_SLOTS+i];
  const R39Obligation *o=&im->ledger.obligations[i];
  /* Preserve only separately retained proofs for THIS exact accepted pair.
   * Base normalization can now change fd/state/phase without destroying the
   * consumed evidence. No normalized image is reinterpreted as raw bytes. */
  if(!pair||s->reservation!=o->id||s->object!=o->object||
    s->epoch!=o->actorEpoch||s->accepted.reservation!=o->id||
    s->accepted.object!=o->object||!s->accepted.context||!s->accepted.serial||
    s->accepted.referenceSequence!=ref->sequence||
    memcmp(s->accepted.referenceHash,ref->sha,65)){
   s->knownDimensions=0;s->dimensionEvidence=0;
  }
  /* Even a retained open FD number in the old metadata arena is not a live
   * capability after recovery. No file close/reopen or slot recycling here. */
  s->fd=-1;
 }
 return 1; /* quarantine inventory only, including legacy/missing facts */
}
#endif
