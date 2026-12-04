/* Existing Guardian tables -> existing terminal controller -> independently
 * governed native all-holder witness. This is NOT a holder registry or proof
 * issuer. No positive witness, public setter, kernel inference or receipt. */
#ifndef RAHAL_GUARDIAN_TERMINAL_BOUNDARY
#define RAHAL_GUARDIAN_TERMINAL_BOUNDARY
#include "guardianTerminalContract.node.h"
static unsigned terminal_busy439,terminal_unknown439;
static void r439_control_graph(char hash[65]){
 A24Sha h;a24sha_init(&h);
 /* Read ONLY existing state. Never close, unlink, reserve, journal, change
  * phases or mark a hold destroyed to prepare an independent query. */
#define R439_HASH_CURRENT(value) a24sha_update(&h,(const unsigned char *)&(value),sizeof(value))
 R439_HASH_CURRENT(engine39);R439_HASH_CURRENT(bootstrap403);
 /* Provider release is an independent prerequisite, not a result supplied
  * by the all-holder witness. A callback must not change a previously checked
  * release/volume/epoch and still authorize retirement using that observation. */
 R439_HASH_CURRENT(provider40);
 R439_HASH_CURRENT(metadata_pool422);R439_HASH_CURRENT(local40);
 R439_HASH_CURRENT(source_controls423);R439_HASH_CURRENT(lifecycle424);
 R439_HASH_CURRENT(recovery424);R439_HASH_CURRENT(original_custody431);
 R439_HASH_CURRENT(r417_services);R439_HASH_CURRENT(r420_shared_objects);
 R439_HASH_CURRENT(r420_launches);R439_HASH_CURRENT(local_pool405);
 R439_HASH_CURRENT(source);R439_HASH_CURRENT(state);R439_HASH_CURRENT(root);
 R439_HASH_CURRENT(stage);R439_HASH_CURRENT(scratch);R439_HASH_CURRENT(lock);
 R439_HASH_CURRENT(baseline_fd);R439_HASH_CURRENT(sealed_baseline);
#undef R439_HASH_CURRENT
 a24sha_final(&h,hash);
}
static R439TerminalQuery r439_terminal_query(uint64_t epoch,uint64_t ns,uint64_t generation){
 R439TerminalQuery q={.epoch=epoch,.namespaceId=ns,.generation=generation,
  .resourceSequence=engine39.sequence,.journalSequence=bootstrap403.sequence,
  .referenceSequence=bootstrap403.references.sequence,.rootReservation=root_reservation39,
  .local=r428_local_holders(epoch,ns,generation),.abi=R439_TERMINAL_ABI,.bytesInQuery=sizeof(q)};
 memcpy(q.sourceManifestHash,R402_BUILD_SOURCE_SHA,sizeof(q.sourceManifestHash));
 const R40Local *locals[2]={&local40,&source_controls423};
 for(unsigned i=0;i<2;i++){
  const R40Local *l=locals[i];
  q.directories[i]=(R439DirectoryCustody){.fd=l->root,.previous=l->previousRoot,
   .dev=l->dev,.inode=l->ino,.mount=l->mount,.previousDev=l->previousRootDev,
   .previousInode=l->previousRootIno,.previousMount=l->previousRootMount,
   .owned=l->rootOwned,.unknown=l->rootUncertain};
 }
 const R403Directory *controls[3]={&metadata_pool422.root,&bootstrap403.storage,&bootstrap403.payload};
 for(unsigned i=0;i<3;i++){
  const R403Directory *d=controls[i];
  q.directories[i+2]=(R439DirectoryCustody){.fd=d->fd,.previous=-1,
   .dev=d->dev,.inode=d->ino,.mount=d->mount};
 }
 r439_control_graph(q.controlGraphHash);
 return q;
}
static int r439_terminal_equal(const R439TerminalQuery *a,const R439TerminalQuery *b){
 if(a->abi!=b->abi||a->bytesInQuery!=b->bytesInQuery||
   memcmp(a->controlGraphHash,b->controlGraphHash,sizeof(a->controlGraphHash)))return 0;
 for(unsigned i=0;i<R439_TERMINAL_DIRECTORIES;i++){
  const R439DirectoryCustody *x=&a->directories[i],*y=&b->directories[i];
  if(x->fd!=y->fd||x->previous!=y->previous||x->dev!=y->dev||x->inode!=y->inode||
    x->mount!=y->mount||x->previousDev!=y->previousDev||x->previousInode!=y->previousInode||
    x->previousMount!=y->previousMount||x->owned!=y->owned||x->unknown!=y->unknown)return 0;
 }
 return a->epoch==b->epoch&&a->namespaceId==b->namespaceId&&a->generation==b->generation&&
  a->resourceSequence==b->resourceSequence&&a->journalSequence==b->journalSequence&&
  a->referenceSequence==b->referenceSequence&&a->local.epoch==b->local.epoch&&
  a->local.namespaceId==b->local.namespaceId&&a->local.generation==b->local.generation&&
  a->local.open==b->local.open&&a->local.unknown==b->local.unknown&&
  a->local.sessions==b->local.sessions&&a->local.references==b->local.references&&
  a->local.mappings==b->local.mappings&&a->local.launches==b->local.launches&&
  a->local.objects==b->local.objects&&a->local.aliases==b->local.aliases&&
  a->reservation==b->reservation&&a->object==b->object&&a->sourceToken==b->sourceToken&&
  a->category==b->category&&a->objectScope==b->objectScope&&
  a->device==b->device&&a->inode==b->inode&&a->mount==b->mount&&
  a->bytes==b->bytes&&a->rounded==b->rounded&&a->checkpoint==b->checkpoint&&
  a->rootReservation==b->rootReservation&&
  !memcmp(a->sourceManifestHash,b->sourceManifestHash,sizeof(a->sourceManifestHash));
}
static int r439_terminal_scope(uint64_t epoch,uint64_t ns,uint64_t generation,const R422MetadataSlot *slot){
 if(terminal_busy439){terminal_unknown439=1;return R40_REFS_UNKNOWN;}
 if(terminal_unknown439||!r39_owner(&engine39)||
   !r39_complete_policy(&engine39))return R40_REFS_UNKNOWN;
 R439TerminalQuery before=r439_terminal_query(epoch,ns,generation);
 if(slot){
  before.reservation=slot->reservation;before.object=slot->object;
  before.sourceToken=slot->sourceToken;before.category=slot->category;before.objectScope=1;
  before.device=slot->dev;before.inode=slot->ino;before.mount=slot->mount;
  before.bytes=slot->bytes;before.rounded=slot->rounded;before.checkpoint=slot->checkpoint;
 }
 const R439TerminalQuery expected=before;
 if(!r428_local_retired(&before.local)||!rahal439_terminal_supplier)return R40_REFS_UNKNOWN;
 terminal_busy439=1;
 const R439TerminalSupplier *supplier=rahal439_terminal_supplier();
 if(terminal_unknown439||!supplier||supplier->abi!=R439_TERMINAL_ABI||
   supplier->nativeOnly!=1||supplier->testOnly||!supplier->verify){
  terminal_busy439=0;return R40_REFS_UNKNOWN;
 }
 const R439TerminalSupplier contract=*supplier;
 int result=contract.verify(&before);
 R439TerminalQuery after=r439_terminal_query(epoch,ns,generation);
 if(slot){
  after.reservation=slot->reservation;after.object=slot->object;
  after.sourceToken=slot->sourceToken;after.category=slot->category;after.objectScope=1;
  after.device=slot->dev;after.inode=slot->ino;after.mount=slot->mount;
  after.bytes=slot->bytes;after.rounded=slot->rounded;after.checkpoint=slot->checkpoint;
 }
 terminal_busy439=0;
 /* No changed actor/reference/epoch/journal is covered by an older witness.
  * A proof of one object's local close cannot authorize aggregate release. */
 if(terminal_unknown439||supplier->abi!=contract.abi||supplier->nativeOnly!=contract.nativeOnly||
   supplier->testOnly!=contract.testOnly||supplier->verify!=contract.verify||
   !r439_terminal_equal(&expected,&before)||!r439_terminal_equal(&expected,&after)||
   !r428_local_retired(&after.local)){
  terminal_unknown439=1;return R40_REFS_UNKNOWN;
 }
 return result==R40_REFS_NONE?R40_REFS_NONE:R40_REFS_UNKNOWN;
}
static int r439_terminal(uint64_t epoch,uint64_t ns,uint64_t generation){
 return r439_terminal_scope(epoch,ns,generation,NULL);
}
static int r439_metadata_terminal(const R422MetadataSlot *slot){
 int found=0;
 for(unsigned n=R422_BOOTSTRAP_SLOTS;n<R422_METADATA_SLOTS;n++)
  if(slot==&metadata_pool422.slots[n]){found=1;break;}
 if(!found||!slot||!slot->reservation||!slot->object||slot->category>=10||
   slot->referenceUnknown||slot->fd!=-1||slot->state!=R422_META_LOCAL_RETIRED||
   slot->knownDimensions!=15||slot->dimensionEvidence!=R40_ALL)return R40_REFS_UNKNOWN;
 const R39Obligation *held=r39_find(&engine39,slot->reservation);
 if(!held||held->state!=R39_HELD||held->object!=slot->object||held->actorEpoch!=slot->epoch)
  return R40_REFS_UNKNOWN;
 const R40Local *context=slot->accepted.context;
 if((context!=&local40&&context!=&source_controls423)||slot->accepted.index>=R40_LOCAL_SLOTS||
   context->issuer!=&engine39||context->namespaceEpoch!=slot->epoch||
   context->namespaceId!=slot->namespaceId||context->namespaceGeneration!=slot->generation)
  return R40_REFS_UNKNOWN;
 const R40LocalObject *object=&context->objects[slot->accepted.index];
 R422MetadataSlot saved=*slot;R40LocalObject original=*object;R39Obligation heldBefore=*held;char hash[65];
 r423_object_hash(object,hash);
 if(object->reservation!=slot->reservation||object->generation!=slot->object||
   object->fd!=-1||context->phases[slot->accepted.index]!=R402_LOCAL_RELEASED||
   strcmp(hash,slot->accepted.objectHash))return R40_REFS_UNKNOWN;
 int refs=r439_terminal_scope(slot->epoch,slot->namespaceId,slot->generation,slot);
 if(memcmp(&saved,slot,sizeof(saved))||memcmp(&original,object,sizeof(original))||
   memcmp(&heldBefore,held,sizeof(heldBefore))||context->rootUncertain||
   context->issuer!=&engine39||context->namespaceEpoch!=saved.epoch||
   context->namespaceId!=saved.namespaceId||context->namespaceGeneration!=saved.generation||
   context->phases[saved.accepted.index]!=R402_LOCAL_RELEASED){
  terminal_unknown439=1;return R40_REFS_UNKNOWN;
 }
 return refs;
}
#endif
