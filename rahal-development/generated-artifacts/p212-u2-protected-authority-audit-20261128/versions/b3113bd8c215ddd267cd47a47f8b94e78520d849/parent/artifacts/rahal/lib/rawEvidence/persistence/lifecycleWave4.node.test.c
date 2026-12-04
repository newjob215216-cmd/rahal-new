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
 printf("wave4 selected=%u passed=%u failed=%u skipped=0 cancelled=0\n",
  selected-start,passed-oldpassed,(selected-start)-(passed-oldpassed));
 printf("combined selected=%u passed=%u failed=%u skipped=0 cancelled=0\n",selected,passed,selected-passed);
 return previous_result||selected!=passed;
}
