/* Pure source model only. The included Guardian entrypoint is never run;
 * existing Wave2/3 pure assertions remain maintained and execute once here. */
#define RAHAL_PURE_MODEL_ENTRY wave23_pure_main
#include "metadataLifecycleWave2.node.test.c"
#undef RAHAL_PURE_MODEL_ENTRY
static int terminal424_model(uint64_t e,uint64_t n,uint64_t g){
 return e==17&&n==23&&g==31?R40_REFS_NONE:R40_REFS_UNKNOWN;
}
static R418ReferenceImage raw_reference424;
static R403NamespaceImage raw_base424;
static int terminal_CONTINUATION_TEST_ONLY(uint64_t e,uint64_t n,uint64_t g){
 return e==17&&n==23&&g==31?reference_result:R40_REFS_UNKNOWN;
}
static uint64_t expected_reference_TEST_ONLY;
static int terminal_checkpoint_TEST_ONLY(const R422MetadataSlot *s){
 return s->accepted.referenceSequence==expected_reference_TEST_ONLY?
  reference_result:R40_REFS_UNKNOWN;
}
static void terminal_slot_TEST_ONLY(R422MetadataSlot *s,unsigned index){
 s->state=R422_META_LOCAL_RETIRED;s->fd=-1;s->checkpoint=9;
 s->accepted=(R423Checkpoint){.context=&source_controls423,.serial=8,
  .sequence=9,.referenceSequence=10,.epoch=s->epoch,.namespaceId=s->namespaceId,
  .generation=s->generation,.reservation=s->reservation,.object=s->object,
  .phase=R402_LOCAL_RELEASED,.requested=R402_LOCAL_RELEASED,.index=index};
 memcpy(s->accepted.baseHash,fixture_hash,65);
 memcpy(s->accepted.referenceHash,fixture_reference,65);
 source_controls423.objects[index]=(R40LocalObject){.reservation=s->reservation,
  .generation=s->object,.epoch=s->epoch,.category=s->category,
  .sourceToken=s->sourceToken,.maximum=s->bytes,.rounded=s->rounded,.fd=-1,.state=R39_HELD};
 source_controls423.phases[index]=R402_LOCAL_RELEASED;
 r423_object_hash(&source_controls423.objects[index],s->accepted.objectHash);
}
static uint64_t settlement_TEST_ONLY(R424Lifecycle *c){
 reset_model();uint64_t id=0;
 memset(&source_controls423,0,sizeof(source_controls423));
 source_controls423.issuer=&engine39;source_controls423.namespaceEpoch=17;
 source_controls423.namespaceId=23;source_controls423.namespaceGeneration=31;
 intent(R39_RECOVERY,41,1);CHECK(reserve_model(R39_RECOVERY,41,1,&id)==R39_OK);
 terminal_slot_TEST_ONLY(r422_dynamic_slot(&engine39,id),R40_LOCAL_SLOTS-2);
 intent(R39_RECOVERY,42,0);CHECK(reserve_model(R39_RECOVERY,42,0,&id)==R39_OK);
 terminal_slot_TEST_ONLY(r422_dynamic_slot(&engine39,id),R40_LOCAL_SLOTS-1);
 memset(&bootstrap403,0,sizeof(bootstrap403));
 bootstrap403.issuer=&engine39;bootstrap403.epoch=17;bootstrap403.namespaceId=23;
 bootstrap403.generation=31;bootstrap403.phase=R403_BOOT_BOUND;
 *c=(R424Lifecycle){.epoch=17,.namespaceId=23,.generation=31,.phase=R424_MARKER_RETIRED};
 terminal_authority424=terminal_CONTINUATION_TEST_ONLY;
 metadata_pool422.terminal=terminal_checkpoint_TEST_ONLY;
 expected_reference_TEST_ONLY=10;reference_result=R40_REFS_NONE;
 CHECK(release_TEST_ONLY());
 return id;
}
static void settlement_cases(void){
 R424Lifecycle c;uint64_t id=settlement_TEST_ONLY(&c);
 R422MetadataSlot *marker=r422_dynamic_slot(&engine39,id);
 R422MetadataSlot *baseline=r422_dynamic_slot(&engine39,1);
 /* Reproduce the former cycle, then follow separate local/terminal gates.
  * These are hypothetical accepted journal/terminal FIXTURES, not authority. */
 c.phase=R424_LOCAL_RETIRED;
 CHECK(!r424_final_allowed(&c,&bootstrap403,&engine39,&provider40));
 CHECK(!r424_predestroy_allowed(&c,&bootstrap403,&engine39,&provider40));
 CHECK(r424_marker_begin(&c,&bootstrap403));
 marker->state=R422_META_SETTLED; /* marker retirement failed/not performed */
 CHECK(!r424_marker_done(&c,&bootstrap403,baseline,marker));
 CHECK(r424_destroy_one(&c,&bootstrap403,id)==R39_BAD_STATE);
 marker->state=R422_META_LOCAL_RETIRED;
 CHECK(r424_marker_done(&c,&bootstrap403,baseline,marker));
 CHECK(r424_predestroy_allowed(&c,&bootstrap403,&engine39,&provider40));
 CHECK(!r424_final_allowed(&c,&bootstrap403,&engine39,&provider40));
 CHECK(r424_destroy_one(&c,&bootstrap403,1)==R39_OK);
 CHECK(engine39.charged[R39_STORAGE]==68&&engine39.charged[R39_MEMORY]==0);
 CHECK(!r424_final_allowed(&c,&bootstrap403,&engine39,&provider40)); /* marker still HELD */
 CHECK(r424_destroy_one(&c,&bootstrap403,id)==R39_OK);
 CHECK(r424_final_allowed(&c,&bootstrap403,&engine39,&provider40));
 CHECK(r424_destroy_one(&c,&bootstrap403,id)==R39_BAD_STATE); /* no duplicate decrement */
 CHECK(engine39.charged[0]==0&&engine39.charged[1]==0);
 for(unsigned mode=0;mode<27;mode++){
  id=settlement_TEST_ONLY(&c);marker=r422_dynamic_slot(&engine39,id);
  R39Ledger saved=engine39;
  switch(mode){
   case 0: provider40.state=R40_PROVIDER_RESERVED;break;
   case 1: memset(&provider_release424,0,sizeof(provider_release424));break;
   case 2: provider40.verify=verifier_NOT_AUTHORITY;break;
   case 3: provider40.reservation.categories[0].bytes++;break;
   case 4: terminal_authority424=NULL;break;
   case 5: reference_result=R40_REFS_UNKNOWN;break;
   case 6: reference_result=R40_REFS_OPEN;break;
   case 7: c.generation++;break;
   case 8: marker->object++;break;
   case 9: marker->namespaceId++;break;
   case 10: marker->generation++;break;
   case 11: marker->state=R422_META_SETTLED;break;
   case 12: marker->accepted.sequence--;break;
   case 13: marker->accepted.referenceSequence=0;break;
   case 14: metadata_pool422.terminal=NULL;break;
   case 15: marker->knownDimensions=7;break;
   case 16: marker->chargedStorage++;break;
   case 17: marker->fd=42;break;
   case 18: marker->accepted.object++;break;
   case 19: marker->accepted.namespaceId++;break;
   case 20: marker->accepted.generation++;break;
   case 21: r424_uncertain(&c);break;
   case 22: expected_reference_TEST_ONLY++;break; /* stale independent proof */
   case 23: marker->accepted.context=&local40;break;
   case 24: marker->accepted.index=0;break;
   case 25: source_controls423.objects[R40_LOCAL_SLOTS-1].generation++;break;
   case 26: marker->accepted.requested=R402_SYNC_COMMITTED;break;
  }
  CHECK(r424_destroy_one(&c,&bootstrap403,id)==R39_BAD_STATE);
  CHECK(!memcmp(&saved,&engine39,sizeof(saved)));
  CHECK(marker->state!=R422_META_RELEASED);
  CHECK(!r424_final_allowed(&c,&bootstrap403,&engine39,&provider40));
 }
 id=settlement_TEST_ONLY(&c);
 CHECK(r39_quarantine(&engine39,1)==R39_OK);
 R39Ledger saved=engine39;
 CHECK(r424_destroy_one(&c,&bootstrap403,id)==R39_BAD_STATE); /* other hold quarantined */
 CHECK(!memcmp(&saved,&engine39,sizeof(saved)));
 CHECK(!r424_final_allowed(&c,&bootstrap403,&engine39,&provider40));
 id=settlement_TEST_ONLY(&c);marker=r422_dynamic_slot(&engine39,id);
 engine39.charged[R39_STORAGE]=1;saved=engine39;
 CHECK(r424_destroy_one(&c,&bootstrap403,id)==R39_BAD_STATE);
 CHECK(!memcmp(&saved,&engine39,sizeof(saved))&&marker->state==R422_META_LOCAL_RETIRED);
 /* Journal failure: exercise the actual metadata wrapper, not a synthetic
  * destruction. The failed checkpoint quarantines the hold without decrement. */
 id=settlement_TEST_ONLY(&c);
 provider40.state=R40_PROVIDER_RESERVED;
 R40Local l={.issuer=&engine39,.namespaceEpoch=17,.namespaceId=23,.namespaceGeneration=31};
 l.objects[0]=(R40LocalObject){.reservation=id,.generation=42,.epoch=17,.fd=-1};
 marker=r422_dynamic_slot(&engine39,id);marker->state=R422_META_SETTLED;
 metadata_pool422.namespaceDurable=checkpoint_model;fail_checkpoint=1;
 uint64_t charge=engine39.charged[R39_STORAGE];
 CHECK(!r422_checkpoint(&l,&l.objects[0],R402_LOCAL_RELEASED));
 CHECK(marker->state==R422_META_QUARANTINED&&engine39.charged[R39_STORAGE]==charge);
 r424_uncertain(&c);
 CHECK(!r424_begin(&c,&bootstrap403,&engine39));
 CHECK(r424_destroy_one(&c,&bootstrap403,id)==R39_BAD_STATE);
 CHECK(!r424_final_allowed(&c,&bootstrap403,&engine39,&provider40));
 /* Partial baseline retirement + uncertainty cannot restart marker work. */
 id=settlement_TEST_ONLY(&c);c.phase=R424_LOCAL_RETIRED;
 baseline=r422_dynamic_slot(&engine39,1);CHECK(baseline->state==R422_META_LOCAL_RETIRED);
 r424_uncertain(&c);
 CHECK(!r424_marker_begin(&c,&bootstrap403));
 CHECK(!r424_final_allowed(&c,&bootstrap403,&engine39,&provider40));
 terminal_authority424=NULL;
}
/* No kernel call or actor entrypoint. IDs/FDs below are explicit pure-model
 * values, NOT observations of live provider capacity or runtime holders. */
static uint64_t refusal_bound_TEST_ONLY(R424Lifecycle *c){
 uint64_t id=settlement_TEST_ONLY(c);
 R40Local *l=&source_controls423;unsigned i=R40_LOCAL_SLOTS-3;
 R422MetadataSlot *s=r422_dynamic_slot(&engine39,id);
 l->initialized=l->journalReady=1;
 bootstrap403.sourceControls=l;
 l->objects[i]=l->objects[R40_LOCAL_SLOTS-1];
 memset(&l->objects[R40_LOCAL_SLOTS-1],0,sizeof(l->objects[i]));
 R40LocalObject *o=&l->objects[i];o->fd=77;
 snprintf(o->name,sizeof(o->name),"%s",R424_REFUSAL);
 snprintf(s->leaf,sizeof(s->leaf),"%s",R424_REFUSAL);
 s->fd=77;s->state=R422_META_SETTLED;
 s->accepted.index=i;s->accepted.phase=s->accepted.requested=R402_SYNC_COMMITTED;
 l->phases[i]=R402_SYNC_COMMITTED;
 r423_object_hash(o,s->accepted.objectHash);
 return id;
}
static void infrastructure_cases(void){
 R424Lifecycle c;uint64_t id=refusal_bound_TEST_ONLY(&c);
 R40Local *l=&source_controls423;unsigned i=R40_LOCAL_SLOTS-3;
 R422MetadataSlot *s=r422_dynamic_slot(&engine39,id);
 CHECK(r424_refusal_bound(l,&bootstrap403));
 CHECK(r424_refusal_metadata(s)&&r424_refusal_unsettled());
 int writes=checkpoints;R39Ledger saved=engine39;
 CHECK(!r422_checkpoint_with(l,&l->objects[i],R402_CLEANUP_INTENT,checkpoint_model));
 CHECK(!r422_checkpoint_with(l,&l->objects[i],R402_LOCAL_RELEASED,checkpoint_model));
 CHECK(!r422_checkpoint_with(l,&l->objects[i],R402_PROVIDER_RELEASED,checkpoint_model));
 CHECK(!r422_checkpoint_with(l,&l->objects[i],R402_FINAL_RELEASED,checkpoint_model));
 CHECK(checkpoints==writes&&!memcmp(&saved,&engine39,sizeof(saved)));
 /* Even a hypothetical independently accepted local-retirement checkpoint
  * cannot release the barrier without an approved successor representation. */
 terminal_slot_TEST_ONLY(s,i);
 snprintf(l->objects[i].name,sizeof(l->objects[i].name),"%s",R424_REFUSAL);
 r423_object_hash(&l->objects[i],s->accepted.objectHash);
 CHECK(r424_destroy_one(&c,&bootstrap403,id)==R39_BAD_STATE);
 CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE);
 CHECK(!memcmp(&saved,&engine39,sizeof(saved)));
 CHECK(!r422_retired(l,&l->objects[i]));
 CHECK(!r424_final_allowed(&c,&bootstrap403,&engine39,&provider40));
 /* A lost view/slot reset never frees the authoritative metadata hold. */
 memset(&l->objects[i],0,sizeof(l->objects[i]));
 R40LocalObject *issued=NULL;
 CHECK(r424_refusal_unsettled());
 CHECK(!r423_control_reserve(i,0,&issued)&&!issued);
 CHECK(!memcmp(&saved,&engine39,sizeof(saved)));
 CHECK(r39_quarantine(&engine39,id)==R39_OK);
 CHECK(r424_refusal_unsettled()&&s->state==R422_META_QUARANTINED);
 CHECK(!r423_control_reserve(i,0,&issued));
 for(unsigned mode=0;mode<18;mode++){
  id=refusal_bound_TEST_ONLY(&c);s=r422_dynamic_slot(&engine39,id);
  R39Obligation *o=r39_find(&engine39,id);
  switch(mode){
   case 0:o->state=R39_DESTROYED;break;
   case 1:o->state=R39_QUARANTINED;break;
   case 2:o->object++;break;
   case 3:o->actorEpoch++;break;
   case 4:o->bytes[R39_STORAGE][R39_RECOVERY]--;break;
   case 5:s->state=R422_META_LOCAL_RETIRED;break;
   case 6:s->knownDimensions=7;break;
   case 7:s->metadata=0;break;
   case 8:s->fd=-1;break;
   case 9:s->accepted.epoch++;break;
   case 10:s->accepted.namespaceId++;break;
   case 11:s->accepted.generation++;break;
   case 12:s->accepted.sequence--;break;
   case 13:s->accepted.context=&local40;break;
   case 14:s->parentIno++;break;
   case 15:bootstrap403.sourceControls=NULL;break;
   case 16:s->accepted.referenceSequence=0;break;
   case 17:s->accepted.objectHash[0]='f';break;
  }
  CHECK(!r424_refusal_bound(l,&bootstrap403));
 }
 terminal_authority424=NULL;
}
static void raw_pair_model(void){
 reset_model();intent(R39_MAIN,41,0);uint64_t id=0;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_OK);
 R422MetadataSlot *s=r422_dynamic_slot(&engine39,id);
 memset(&raw_base424,0,sizeof(raw_base424));
 R403NamespaceImage *im=&raw_base424;
 im->magic=UINT32_C(0x41343033);im->version=2;im->epoch=17;
 im->namespaceId=23;im->generation=31;im->sequence=7;im->ledger=engine39;
 memcpy(im->sourceHash,fixture_hash,65);
 im->objects[0]=(R40LocalObject){.reservation=id,.generation=41,.epoch=17,
  .sourceToken=s->sourceToken,.category=R39_MAIN,.maximum=64,.rounded=64,.fd=900,
  .state=R39_HELD};
 im->phases[0]=R402_SYNC_COMMITTED;
 A24Sha h;a24sha_init(&h);
 a24sha_update(&h,(const unsigned char *)im,offsetof(R403NamespaceImage,sha));
 a24sha_final(&h,im->sha);
 R418ReferenceImage *ref=&raw_reference424;memset(ref,0,sizeof(*ref));
 ref->magic=UINT32_C(0x41343138);ref->version=4;ref->bytes=sizeof(*ref);
 ref->sequence=13;ref->bootstrapSequence=im->sequence;ref->epoch=17;
 ref->namespaceId=23;ref->namespaceGeneration=31;ref->guardian=1;ref->guardianStart=2;
 ref->inodes[0]=3;ref->inodes[1]=4;ref->reservations[0]=5;ref->reservations[1]=6;
 memcpy(ref->bootstrapHash,im->sha,65);memcpy(ref->sourceHash,im->sourceHash,65);
 a24sha_init(&h);
 a24sha_update(&h,(const unsigned char *)ref,offsetof(R418ReferenceImage,sha));
 a24sha_final(&h,ref->sha);
 s->accepted=(R423Checkpoint){.context=&local40,.serial=9,.sequence=7,.referenceSequence=13,
  .epoch=17,.namespaceId=23,.generation=31,.reservation=id,.object=41,.index=0,
  .phase=R402_SYNC_COMMITTED};
 memcpy(s->accepted.baseHash,im->sha,65);memcpy(s->accepted.referenceHash,ref->sha,65);
 r423_object_hash(&im->objects[0],s->accepted.objectHash);
}
int main(void){
 int previous_result=wave23_pure_main();
 unsigned start=selected,oldpassed=passed;
 reset_model();intent(R39_MAIN,41,0);uint64_t id=0;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_OK);
 R39Ledger saved=engine39;
 R403Bootstrap *b=&bootstrap403;memset(b,0,sizeof(*b));
 b->issuer=&engine39;b->epoch=17;b->namespaceId=23;b->generation=31;
 b->phase=R403_BOOT_BOUND;
 R424Lifecycle c={0};
 CHECK(r424_begin(&c,b,&engine39)); /* active hold does NOT block local transition */
 CHECK(c.phase==R424_RETIRING&&!memcmp(&saved,&engine39,sizeof(saved)));
 CHECK(!r424_begin(&c,b,&engine39)); /* one-shot, no retry after uncertainty */
 CHECK(!r424_final_allowed(&c,b,&engine39,&provider40));
 CHECK(r424_local_done(&c,b)&&c.phase==R424_LOCAL_RETIRED);
 CHECK(!r424_local_done(&c,b));
 CHECK(!r424_final_allowed(&c,b,&engine39,&provider40));
 provider40.state=R40_PROVIDER_RELEASED;
 CHECK(!r424_final_allowed(&c,b,&engine39,&provider40)); /* NULL terminal authority */
 terminal_authority424=terminal424_model;
 CHECK(!r424_final_allowed(&c,b,&engine39,&provider40)); /* retained R39 hold */
 CHECK(!memcmp(&saved,&engine39,sizeof(saved)));
 b->generation++;
 CHECK(!r424_final_allowed(&c,b,&engine39,&provider40));b->generation--;
 c.phase=R424_UNCERTAIN;CHECK(!r424_begin(&c,b,&engine39));
 c=(R424Lifecycle){0};b->phase=R403_BOOT_QUARANTINED;
 CHECK(!r424_begin(&c,b,&engine39));
  b->phase=R403_BOOT_EMPTY;CHECK(!r424_begin(&c,b,&engine39));
  b->phase=R403_BOOT_BOUND;b->issuer=NULL;
  CHECK(!r424_begin(&c,b,&engine39));b->issuer=&engine39;
  b->epoch=0;CHECK(!r424_begin(&c,b,&engine39));b->epoch=17;
 b->phase=R403_BOOT_BOUND;
 CHECK(r39_quarantine(&engine39,id)==R39_OK);
 CHECK(!r424_begin(&c,b,&engine39));
 terminal_authority424=NULL;
 A27Message request={.magic=A27_MAGIC,.type=A403_PRELEASE_SOURCE_CONTROL,
  .owner=51,.rootDev=1,.rootIno=2,.index=8,.offset34=17,.bytes34=sizeof(A27Marker)};
 strcpy(request.path,"/model/source");
 A27Message reply=request;reply.type=A27_ACK;reply.error34=R424_PRELEASE_READ_ONLY;
 CHECK(r424_prelease_shape(&request,51,17));
 CHECK(r424_prelease_reply(&request,&reply));
 reply.error34=0;CHECK(!r424_prelease_reply(&request,&reply)); /* bare ACK refused */
 reply.error34=R424_PRELEASE_READ_ONLY;reply.offset34++;
 CHECK(!r424_prelease_reply(&request,&reply));reply.offset34--;
 reply.rootIno++;CHECK(!r424_prelease_reply(&request,&reply));reply.rootIno--;
 reply.owner++;CHECK(!r424_prelease_reply(&request,&reply));reply.owner--;
 strcpy(reply.path,"/model/substitution");CHECK(!r424_prelease_reply(&request,&reply));
 CHECK(!r424_prelease_shape(&request,52,17));
 CHECK(!r424_prelease_shape(&request,51,18));
 request.path[0]='x';CHECK(!r424_prelease_shape(&request,51,17));
 for(unsigned mode=0;mode<9;mode++){
  raw_pair_model();
  R422MetadataSlot *s=r422_dynamic_slot(&engine39,1);
  saved=engine39;
  if(mode==1)s->accepted.referenceSequence--;
  if(mode==2)raw_reference424.sha[0]='f';
  if(mode==3)raw_base424.objects[0].generation++;
  if(mode==4)s->inodes=0;
  if(mode==5)raw_base424.version=1;
  if(mode==6)s->accepted.object++;
  if(mode==7)memset(&metadata_pool422.slots[R422_BOOTSTRAP_SLOTS],
    0,sizeof(R422MetadataSlot)); /* cold process has no retained independent facts */
  CHECK(r424_recovery_handoff(&raw_base424,mode==8?NULL:&raw_reference424));
  CHECK(s->knownDimensions==(mode==0?15:mode==4?11:0));
  CHECK(s->state==R422_META_QUARANTINED&&s->fd==-1);
  CHECK(!memcmp(&saved,&engine39,sizeof(saved)));
  if(mode==0){
   r416_inventory_quarantine(&raw_base424.ledger,raw_base424.objects,raw_base424.phases);
   CHECK(raw_base424.objects[0].fd==-1&&raw_base424.phases[0]==R402_QUARANTINED);
   CHECK(s->knownDimensions==15&&recovery424.accepted&&
    !strcmp(recovery424.baseHash,s->accepted.baseHash)&&
    !strcmp(recovery424.referenceHash,s->accepted.referenceHash));
   CHECK(!r424_recovery_pair(&raw_base424,&raw_reference424)); /* normalized != raw */
  }
  CHECK(r424_recovery_handoff(NULL,NULL)&&!recovery424.accepted&&
    !recovery424.sequence&&!recovery424.referenceSequence);
 }
 settlement_cases();
 infrastructure_cases();
 printf("wave4 selected=%u passed=%u failed=%u skipped=0 cancelled=0\n",
  selected-start,passed-oldpassed,(selected-start)-(passed-oldpassed));
 printf("combined selected=%u passed=%u failed=%u skipped=0 cancelled=0\n",selected,passed,selected-passed);
 return previous_result||selected!=passed;
}
