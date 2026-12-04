/* Retained raw-image evidence, not a journal, issuer, provider or FD restore.
 * Cold recovery has no retained independent dimension proof and stays UNKNOWN.
 * Legacy translated layouts are explicitly excluded from exact raw binding. */
#ifndef RAHAL_RECOVERY_HANDOFF_WAVE4
#define RAHAL_RECOVERY_HANDOFF_WAVE4
/* Reconstructed obligations, NEVER live descriptors or global terminal
 * authority. These counts are consumed while the ORIGINAL raw image pair is
 * still available, before quarantine normalization destroys reference state. */
typedef struct {
 uint64_t epoch,namespaceId,generation,baseSequence,referenceSequence;
 unsigned sessions,references,ofds,operations,observations,sharedObjects,mappings,
  objects,quarantined,unreaped,unknownKernel,unknownOwnerWrappers,journalAliases;
} R430RecoveryHolders;
typedef struct {
 uint64_t epoch,namespaceId,generation,sequence,referenceSequence;
 unsigned accepted,baseVersion,referenceVersion;
 char baseHash[65],referenceHash[65],sourceHash[65];
 R430RecoveryHolders holders;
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
static R430RecoveryHolders r430_recovery_holders(const R403NamespaceImage *im,
 const R418ReferenceImage *ref){
 R430RecoveryHolders h={.epoch=im->epoch,.namespaceId=im->namespaceId,
  .generation=im->generation,.baseSequence=im->sequence,.referenceSequence=ref->sequence,
  .unknownKernel=1,.unknownOwnerWrappers=1,.journalAliases=4};
 /* Four existing journal aliases are STILL retained. Cold-start PID/FD
  * numbers and actor-reaped bits do not prove another process's mm/OFD table
  * vanished, or that the actual SQLite wrapper closed. */
 for(unsigned i=0;i<R40_LOCAL_SLOTS;i++){
  const R40LocalObject *o=&im->objects[i];
  if(!o->reservation)continue;
  h.objects++;
  if(o->state==R39_QUARANTINED||o->rpcCleanup)h.quarantined++;
 }
 for(unsigned i=0;i<R418_SESSIONS;i++){
  const R418SessionRecord *s=&ref->sessions[i];
  if(s->live){
   h.sessions++;
   if(!(s->lifecycle&R418_ACTOR_REAPED))h.unreaped++;
   if(s->quarantined||(s->lifecycle&R418_CLOSE_UNCERTAIN))h.quarantined++;
  }
  const R418ObservationRecord *v=&ref->observations[i];
  if(v->state&&v->state!=R418_OBS_TERMINAL)h.observations++;
  for(unsigned n=0;n<R418_REFERENCES;n++){
   const R418ReferenceRecord *r=&ref->references[i][n];
   const R420SharedReferenceRecord *m=&ref->sharedReferences[i][n];
   if(r->state){
    h.references++;
    if(r->state!=R418_REF_TERMINAL)h.ofds++;
    if(r->ticket||r->operationState||r->lock||r->dirty)h.operations++;
    if(r->cleanup||r->state==R418_REF_QUARANTINED)h.quarantined++;
   }
   if(m->state||m->identity.lease){
    h.mappings++;
    if(m->state!=R420_MAP_TERMINAL||m->pendingSequence||m->mapped[0]||
      m->mapped[1]||m->sharedLocks||m->exclusiveLocks||m->cleanup)h.operations++;
    if(m->state==R420_MAP_QUARANTINED)h.quarantined++;
   }
  }
 }
 for(unsigned i=0;i<R420_SHARED_OBJECTS;i++){
  const R420SharedObjectRecord *s=&ref->sharedObjects[i];
  if(!s->live)continue;
  h.sharedObjects++;
  if(!s->descriptorClosed||s->presentPages||s->cleanup)h.operations++;
  if(s->quarantined)h.quarantined++;
 }
 return h;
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
 if(pair)recovery424.holders=r430_recovery_holders(im,ref);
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
