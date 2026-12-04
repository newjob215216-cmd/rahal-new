/* Source-bound pure lifecycle model. Includes the real Guardian translation
 * unit, but never calls its main, opens an FD, starts an actor, calls SQLite,
 * contacts a provider, or executes native qualification. All fixture ceilings
 * and terminal callbacks below are TEST DATA, not production authority. */
#define main guardian_main_NOT_EXECUTED
#include "inspectionGuardianA27.node.c"
#undef main
static unsigned selected,passed;
#define CHECK(e) do{selected++;if(e)passed++;else fprintf(stderr,"FAIL line %u: %s\n",__LINE__,#e);}while(0)
static int reference_result,checkpoints,fail_checkpoint,checkpoint_error;
static const char fixture_hash[]="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
static const char fixture_reference[]="bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
static int verifier_NOT_AUTHORITY(R40SignedBytes a,R40SignedBytes b,const char *key,
 const R40ProviderBody *body,char hash[65]){
 (void)a;(void)b;(void)key;(void)body;(void)hash;return 0;
}
/* Hypothetical signed-provider fixture ONLY. Production has no installer/key,
 * receipt or verifier. Exercise the real receipt-acceptance function, not a
 * direct RELEASED flag or a fabricated production control-plane response. */
static int verifier_SUCCESS_TEST_ONLY(R40SignedBytes a,R40SignedBytes b,const char *key,
 const R40ProviderBody *body,char hash[65]){
 (void)a;(void)b;(void)key;(void)body;
 memset(hash,'c',64);hash[64]=0;return 1;
}
static int release_TEST_ONLY(void){
 provider40.verify=verifier_SUCCESS_TEST_ONLY;
 provider40.provider="model";provider40.workspace="model";provider40.volume="mock-volume";
 provider40.lease="model";provider40.pinnedKey="model";
 R40ProviderBody released=provider40.reservation;released.kind=2;
 released.issued=(uint64_t)time(NULL);
 memcpy(released.reservationHash,provider40.signedHash,65);
 static const unsigned char fixture[]="NOT A REAL PROVIDER RECEIPT";
 R40SignedBytes bytes={fixture,sizeof(fixture)-1};
 return r40_provider_release(&provider40,&released,released.issued,bytes,bytes);
}
static int terminal_model(const R422MetadataSlot *s){(void)s;return reference_result;}
static int checkpoint_model(R40Local *l,R40LocalObject *o,unsigned phase){
 checkpoints++;
 if(fail_checkpoint)return 0;
 if(checkpoint_error==1)return 1; /* successful Boolean, missing accepted record */
 unsigned index=(unsigned)(o-l->objects);
 if(phase!=R402_RPC_CHECKPOINT)l->phases[index]=phase;
 l->journalSequence++;
 if(!r423_accept(l,o,phase,l->phases[index],l->journalSequence,
   l->journalContext?l->journalSequence:0,fixture_hash,
   l->journalContext?fixture_reference:NULL))return 0;
 if(checkpoint_error==2)r423_accepted.sequence--; /* stale */
 if(checkpoint_error==3)r423_accepted.generation++;
 if(checkpoint_error==4)r423_accepted.object++;
 if(checkpoint_error==5)r423_accepted.requested=R402_LOCAL_RELEASED;
 if(checkpoint_error==6)r423_accepted.namespaceId++;
 if(checkpoint_error==7)r423_accepted.objectHash[0]='c';
 return 1; /* production journal owner, NOT bootstrap metadata, advanced */
}
static void reset_model(void){
 R39Policy policy={0};
 for(unsigned d=0;d<2;d++){
  policy.aggregate[d]=(R39Maximum){1000000,256,R39_FINITE};
  for(unsigned c=0;c<10;c++)policy.category[d][c]=(R39Maximum){1000000,256,R39_FINITE};
 }
 r39_init(&engine39,&policy);
 memset(&metadata_pool422,0,sizeof(metadata_pool422));
 metadata_pool422.guardian=getpid();metadata_pool422.state=R422_META_SETTLED;
 metadata_pool422.receipt.epoch=17;metadata_pool422.receipt.namespaceId=23;
 metadata_pool422.receipt.generation=31;
 strcpy(metadata_pool422.receipt.providerVolume,"mock-volume");
 for(unsigned c=0;c<10;c++)
  metadata_pool422.receipt.categories[c]=(R40ProviderQuantity){10000,100,8,8};
 memset(&provider40,0,sizeof(provider40));
 memset(&provider_release424,0,sizeof(provider_release424));
 strcpy(provider40.reservation.volume,"mock-volume");
 provider40.state=R40_PROVIDER_RESERVED;provider40.verify=verifier_NOT_AUTHORITY;
 memset(provider40.signedHash,'a',64);
 provider40.reservation.version=1;provider40.reservation.expires=(uint64_t)time(NULL)+60;
 provider40.reservation.cowSnapshot=provider40.reservation.replicationSnapshot=1;
 strcpy(provider40.reservation.provider,"model");strcpy(provider40.reservation.workspace,"model");
 strcpy(provider40.reservation.reservation,"model");strcpy(provider40.reservation.lease,"model");
 strcpy(provider40.reservation.key,"model");
 metadata_pool422.receipt.expires=provider40.reservation.expires;
 reference_result=R40_REFS_UNKNOWN;checkpoints=fail_checkpoint=checkpoint_error=0;
 memset(&r423_accepted,0,sizeof(r423_accepted));metadata_pool422.sequence=91;
}
static void intent(unsigned category,uint64_t object,int anonymous){
 metadata_pool422.pending=(R422MetadataSlot){
  .object=object,.bytes=64,.rounded=64,.metadata=4,.inodes=1,
  .entries=anonymous?0:1,.epoch=17,.namespaceId=23,.generation=31,
  .sourceToken=r403_sites[category].token,.category=category,.state=R422_META_RESERVED,
  .dimensionEvidence=R40_ALL,.anonymous=(unsigned)anonymous,.chargedStorage=68,
  .memory=anonymous?68:0,.fd=-1,.referenceUnknown=1};
}
static int reserve_model(unsigned category,uint64_t object,int anonymous,uint64_t *id){
 uint64_t q[2][10]={{0}};q[1][category]=68;if(anonymous)q[0][category]=68;
 return r39_reserve(&engine39,object,17,q,id);
}
static unsigned f01_auth_calls;
static int f01_reject_verifier(R40SignedBytes a,R40SignedBytes b,const char *key,
 const R40ProviderBody *body,char hash[65]){
 f01_auth_calls++;return verifier_NOT_AUTHORITY(a,b,key,body,hash);
}
/* Pure quantity and issuer regressions. No bootstrap provision, physical
 * effect or real provider acceptance is executed or claimed by these cases. */
static void f01_quantity_contract(void){
 unsigned start=selected,oldpassed=passed;
 reset_model();R39Ledger before=engine39;
 R40ProviderQuantity required[10]={{0}},out[10];
 R403LocalReceipt receipt={0};R40ProviderBody ceilings={0};
 uint64_t baseRounded,referenceRounded;
 CHECK(r39_round(sizeof(R403NamespaceImage),4096,&baseRounded)&&
  r39_round(sizeof(R418ReferenceImage),4096,&referenceRounded));
 required[R39_CLEANUP_JOURNAL]=(R40ProviderQuantity){
  2*(baseRounded-R403_REGISTRY_BYTES)+2*referenceRounded,0,4,4};
 required[R39_REGISTRY].bytes=2*R403_REGISTRY_BYTES;
 required[R39_SCRATCH]=(R40ProviderQuantity){0,0,1,1};
 for(unsigned c=0;c<10;c++)ceilings.categories[c]=(R40ProviderQuantity){
  required[c].bytes+8192,4096,required[c].inodes+8,required[c].entries+8};
 CHECK(r422_metadata_quantities(required,&ceilings,out));
 CHECK(!memcmp(out,ceilings.categories,sizeof(out)));
 memcpy(receipt.categories,out,sizeof(out));R403LocalReceipt original=receipt;
 CHECK(r403_bootstrap_quantities(required,&receipt));
 CHECK(!memcmp(&original,&receipt,sizeof(receipt)));
 CHECK(!memcmp(&before,&engine39,sizeof(before))); /* ceilings issue no holds */
 CHECK(!r403_bootstrap_quantities(NULL,&receipt));
 CHECK(!r403_bootstrap_quantities(required,NULL));
 for(unsigned c=0;c<10;c++){
  R40ProviderBody shortfall=ceilings;
  shortfall.categories[c].bytes=UINT64_MAX;
  CHECK(!r422_metadata_quantities(required,&shortfall,out)); /* sum overflow */
  if(c!=R39_CLEANUP_JOURNAL&&c!=R39_REGISTRY&&c!=R39_SCRATCH)
   CHECK(!required[c].bytes&&!required[c].metadata&&!required[c].inodes&&!required[c].entries);
  for(unsigned d=0;d<4;d++){
   R40ProviderQuantity *q=&shortfall.categories[c];shortfall=ceilings;
   uint64_t *value=d==0?&q->bytes:d==1?&q->metadata:d==2?&q->inodes:&q->entries;
   uint64_t need=d==0?required[c].bytes:d==1?required[c].metadata:
    d==2?required[c].inodes:required[c].entries;
   if(!need)continue;
   *value=need-1;CHECK(!r422_metadata_quantities(required,&shortfall,out));
   receipt=original;receipt.categories[c]=*q;
   CHECK(!r403_bootstrap_quantities(required,&receipt));
  }
 }
 for(unsigned i=0;i<2;i++){
  unsigned c=i?R39_SCRATCH:R39_CLEANUP_JOURNAL;
  ceilings.categories[c].metadata=0;
  CHECK(!r422_metadata_quantities(required,&ceilings,out));
  receipt=original;receipt.categories[c].metadata=0;
  CHECK(!r403_bootstrap_quantities(required,&receipt));
  ceilings.categories[c]=original.categories[c];
 }
 CHECK(!r422_metadata_quantities(NULL,&ceilings,out));
 CHECK(!r422_metadata_quantities(required,NULL,out));
 CHECK(!r422_metadata_quantities(required,&ceilings,NULL));
 for(unsigned c=0;c<10;c++){
  reset_model();before=engine39;uint64_t id=0;
  CHECK(reserve_model(c,41,0,&id)==R39_CAPACITY_UNKNOWN&&id==0);
  CHECK(!memcmp(&before,&engine39,sizeof(before))); /* ceiling without intent */
  intent(c,41,0);CHECK(reserve_model(c,41,0,&id)==R39_OK&&id==1);
  CHECK(engine39.charged[R39_STORAGE]==68&&engine39.live[R39_STORAGE]==1);
  for(unsigned other=0;other<10;other++)
   CHECK(engine39.byCategory[R39_STORAGE][other]==(other==c?68U:0U));
  CHECK(r39_quarantine(&engine39,id)==R39_OK);
  CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE&&engine39.charged[R39_STORAGE]==68);
 }
 /* Reject verifier/missing verifier/expiry/shape before any authority can be
  * installed. These deliberately invalid fixtures are not provider receipts. */
 reset_model();before=engine39;R40ProviderBody body=provider40.reservation;
 memcpy(body.categories,ceilings.categories,sizeof(body.categories));body.kind=1;
 uint64_t now=(uint64_t)time(NULL);body.issued=now-1;body.expires=now+60;
 R40Provider p={.provider="model",.workspace="model",.volume="mock-volume",
  .lease="model",.pinnedKey="model",.verify=f01_reject_verifier};
 static const unsigned char invalid[]="NOT AUTHENTIC PROVIDER BYTES";
 R40SignedBytes bytes={invalid,sizeof(invalid)-1};f01_auth_calls=0;
 CHECK(!r40_provider_reserve(&p,&body,required,1,1,now,bytes,bytes)&&f01_auth_calls==1);
 p.verify=NULL;CHECK(!r40_provider_reserve(&p,&body,required,1,1,now,bytes,bytes));
 p.verify=f01_reject_verifier;body.expires=now;
 CHECK(!r40_provider_reserve(&p,&body,required,1,1,now,bytes,bytes)&&f01_auth_calls==1);
 body.expires=now+60;memset(body.provider,'x',sizeof(body.provider));
 CHECK(!r40_provider_reserve(&p,&body,required,1,1,now,bytes,bytes)&&f01_auth_calls==1);
 CHECK(p.state==R40_PROVIDER_UNKNOWN&&!memcmp(&before,&engine39,sizeof(before)));
 printf("f01 selected=%u passed=%u failed=%u skipped=0 cancelled=0\n",
  selected-start,passed-oldpassed,(selected-start)-(passed-oldpassed));
}
#ifndef RAHAL_PURE_MODEL_ENTRY
#define RAHAL_PURE_MODEL_ENTRY main
#endif
int RAHAL_PURE_MODEL_ENTRY(void){
 reset_model();
 CHECK(r39_bind_lifecycle(&engine39,&r422_lifecycle)==R39_OK);
 CHECK(r39_bind_lifecycle(&engine39,&r422_lifecycle)==R39_OK);
 CHECK(r39_bind_lifecycle(&engine39,NULL)==R39_BAD_STATE);
 R39Ledger before=engine39;uint64_t id=0;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_CAPACITY_UNKNOWN);
 CHECK(!memcmp(&engine39,&before,sizeof(before))&&id==0); /* pre-effect */
 intent(R39_MAIN,41,0);
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_OK);
 CHECK(engine39.charged[1]==68&&id==1);
 R422MetadataSlot *slot=r422_dynamic_slot(&engine39,id);
 CHECK(slot&&slot->reservation==id&&slot->inodes==1&&slot->entries==1&&
  slot->metadata==4&&slot->rounded==64&&slot->state==R422_META_RESERVED);
 CHECK(metadata_pool422.pending.state==0);
 before=engine39;intent(R39_MAIN,41,0);uint64_t duplicate=0;
 CHECK(reserve_model(R39_MAIN,41,0,&duplicate)==R39_BAD_STATE);
 CHECK(!memcmp(&engine39,&before,sizeof(before)));r422_cancel_unissued();
 CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE&&engine39.charged[1]==68);
 /* No message/unlink/close model can stand in for terminal graph authority. */
 slot->state=R422_META_LOCAL_RETIRED;slot->fd=-1;slot->checkpoint=5;
 slot->accepted=(R423Checkpoint){.context=&local40,.serial=1,.sequence=5,.referenceSequence=6,
  .phase=R402_LOCAL_RELEASED,.requested=R402_LOCAL_RELEASED,.epoch=17,.namespaceId=23,.generation=31,
  .reservation=id,.object=41}; /* TEST-only accepted terminal record */
 memcpy(slot->accepted.baseHash,fixture_hash,65);
 memcpy(slot->accepted.referenceHash,fixture_reference,65);
 memcpy(slot->accepted.objectHash,fixture_hash,65);
 CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE);
 provider40.state=R40_PROVIDER_RELEASED;
 CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE);
 provider40.state=R40_PROVIDER_RESERVED;CHECK(release_TEST_ONLY());
 metadata_pool422.terminal=terminal_model;reference_result=R40_REFS_OPEN;
 CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE&&engine39.charged[1]==68);
 reference_result=R40_REFS_UNKNOWN;
 CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE);
 reference_result=R40_REFS_NONE;
 CHECK(r39_destroyed(&engine39,id)==R39_OK&&engine39.charged[1]==0&&
  slot->state==R422_META_RELEASED);
 CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE&&engine39.charged[1]==0);
 intent(R39_MAIN,42,0);
 CHECK(reserve_model(R39_MAIN,42,0,&id)==R39_CAPACITY_UNKNOWN); /* released provider cannot renew itself */
 reset_model();intent(R39_MAIN,42,0);
 CHECK(reserve_model(R39_MAIN,42,0,&id)==R39_OK);
 CHECK(r39_quarantine(&engine39,id)==R39_OK&&slot->state==R422_META_QUARANTINED);
 CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE&&engine39.charged[1]==68);
 R40ProviderQuantity used;
 CHECK(r422_dimensions_used(R39_MAIN,&used)&&used.bytes==64&&used.metadata==4&&
  used.inodes==1&&used.entries==1); /* quarantine remains charged */
 for(unsigned category=0;category<10;category++){
  reset_model();intent(category,41,0);
  CHECK(reserve_model(category,41,0,&id)==R39_OK);
  CHECK(r39_quarantine(&engine39,id)==R39_OK&&r422_dimensions_used(category,&used)&&
   used.bytes==64&&used.metadata==4&&used.inodes==1&&used.entries==1);
 }
 R40ProviderQuantity required[10]={{0}},quantities[10];
 R40ProviderBody ceilings={0};
 for(unsigned c=0;c<10;c++)ceilings.categories[c]=(R40ProviderQuantity){64,4,1,1};
 CHECK(r422_metadata_quantities(required,&ceilings,quantities));
 CHECK(quantities[R39_OTHER].metadata==4&&quantities[R39_MAIN].inodes==1);
 required[R39_MAIN].inodes=2;
 CHECK(!r422_metadata_quantities(required,&ceilings,quantities));
 required[R39_MAIN].inodes=0;ceilings.categories[R39_MAIN].bytes=UINT64_MAX;
 CHECK(!r422_metadata_quantities(required,&ceilings,quantities));

 f01_quantity_contract();
 for(unsigned dimension=0;dimension<4;dimension++){
  reset_model();intent(R39_MAIN,41,0);
  R40ProviderQuantity *q=&metadata_pool422.receipt.categories[R39_MAIN];
  if(dimension==0){q->bytes=63;}
  if(dimension==1){q->metadata=3;}
  if(dimension==2){q->inodes=0;}
  if(dimension==3){q->entries=0;}
  before=engine39;
  CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_OVER_LIMIT);
  CHECK(!memcmp(&engine39,&before,sizeof(before)));
 }
 reset_model();intent(R39_MAIN,41,0);metadata_pool422.pending.epoch=18;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_BAD_STATE);
 metadata_pool422.pending.epoch=17;metadata_pool422.pending.generation=32;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_BAD_STATE);
 metadata_pool422.pending.generation=31;metadata_pool422.pending.namespaceId=24;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_BAD_STATE);
 metadata_pool422.pending.namespaceId=23;metadata_pool422.pending.sourceToken++;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_BAD_STATE);
 intent(R39_MAIN,41,0);metadata_pool422.pending.rounded=UINT64_MAX;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_OVER_LIMIT);
 R40ProviderQuantity huge={UINT64_MAX,0,0,0},one={1,0,0,0},ceiling={UINT64_MAX,1,1,1};
 CHECK(!r422_dimensions_fit(&huge,&one,&ceiling));
 reset_model();intent(R39_MAIN,41,0);metadata_pool422.pending.dimensionEvidence=0;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_BAD_STATE);
 CHECK(engine39.charged[1]==0);
 reset_model();intent(R39_MAIN,41,0);provider40.verify=NULL;before=engine39;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_CAPACITY_UNKNOWN);
 CHECK(!memcmp(&before,&engine39,sizeof(before)));
 reset_model();intent(R39_MAIN,41,0);metadata_pool422.receipt.expires=1;
 CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_CAPACITY_UNKNOWN);

 /* Actual journal wrapper: successful intent, failed next checkpoint,
  * idempotent quarantine and no cleanup-error charge forgiveness. */
 reset_model();intent(R39_MAIN,41,0);CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_OK);
 R40Local local={.issuer=&engine39,.namespaceId=23,.namespaceGeneration=31,
  .namespaceEpoch=17,.initialized=1};
 local.objects[0]=(R40LocalObject){.reservation=id,.generation=41,.epoch=17,.fd=-1};
 metadata_pool422.namespaceDurable=checkpoint_model;
 CHECK(r422_checkpoint(&local,&local.objects[0],R402_INTENT)&&checkpoints==1);
 CHECK(local.journalSequence==1&&metadata_pool422.sequence==91&&slot->checkpoint!=91);
 CHECK(!r422_checkpoint(&local,&local.objects[0],R402_SYNC_COMMITTED)&&checkpoints==1);
 r422_dynamic_slot(&engine39,id)->state=R422_META_PHYSICAL; /* modeled physical evidence */
 CHECK(r422_checkpoint(&local,&local.objects[0],R402_MATERIALIZED));
 CHECK(r422_checkpoint(&local,&local.objects[0],R402_SYNC_COMMITTED)&&
  r422_dynamic_slot(&engine39,id)->state==R422_META_SETTLED);
 fail_checkpoint=1;
 CHECK(!r422_checkpoint(&local,&local.objects[0],R402_SYNC_COMMITTED));
 CHECK(r422_dynamic_slot(&engine39,id)->state==R422_META_QUARANTINED&&
  engine39.charged[1]==68);
 CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE);
 /* Decode is performed by the production caller, not this model. The
  * recovered image's missing metadata dimensions cannot become authority. */
 static R403NamespaceImage image;
 image.epoch=17;image.namespaceId=23;image.generation=31;image.ledger=engine39;
 CHECK(r422_recover_inventory(&image));
 CHECK(metadata_pool422.state==R422_META_QUARANTINED&&engine39.charged[1]==68);
 CHECK(reserve_model(R39_MAIN,42,0,&duplicate)==R39_CAPACITY_UNKNOWN);
 CHECK(!r422_recover_inventory(NULL));

 reset_model();intent(R39_SHM,41,1);CHECK(reserve_model(R39_SHM,41,1,&id)==R39_OK);
 R423Checkpoint shared={.context=&local,.serial=10,.sequence=7,.referenceSequence=20,
  .epoch=17,.namespaceId=23,.generation=31,.reservation=id,.object=41,
  .requested=R402_RPC_CHECKPOINT,.phase=R402_MATERIALIZED};
 memcpy(shared.baseHash,fixture_hash,65);memcpy(shared.referenceHash,fixture_reference,65);
 memcpy(shared.objectHash,fixture_hash,65);
 CHECK(r422_anonymous_settled(id,41,17,23,31,900,1,2,3,&shared));
 CHECK(!r422_anonymous_settled(id,41,17,23,32,900,1,2,3,&shared));
 CHECK(!r422_anonymous_retired(id,41,17,&shared)); /* not a terminal record */
 shared.phase=R402_LOCAL_RELEASED;shared.serial++;shared.sequence++;shared.referenceSequence++;
 R423Checkpoint invalid=shared;invalid.referenceSequence--;
 CHECK(!r422_anonymous_retired(id,41,17,&invalid));
 invalid=shared;invalid.generation++;
 CHECK(!r422_anonymous_retired(id,41,17,&invalid));
 invalid=shared;invalid.reservation++;
 CHECK(!r422_anonymous_retired(id,41,17,&invalid));
 CHECK(!r422_anonymous_retired(id,41,17,NULL));
 CHECK(r422_anonymous_retired(id,41,17,&shared));
 CHECK(!r422_anonymous_retired(id,41,17,&shared)); /* no second retirement */
 CHECK(engine39.charged[0]==68&&engine39.charged[1]==68);
 CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE);

 /* Production sequence ownership regression: bootstrap sequence never moves.
  * A true callback return/nonzero sequence is insufficient without the exact
  * writer's accepted object/transition/namespace receipt. */
 for(int mode=0;mode<=7;mode++){
  reset_model();intent(R39_MAIN,41,0);
  CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_OK);
  memset(&local,0,sizeof(local));local.issuer=&engine39;
  local.namespaceId=23;local.namespaceGeneration=31;local.namespaceEpoch=17;
  local.objects[0]=(R40LocalObject){.reservation=id,.generation=41,.epoch=17,.fd=-1};
  metadata_pool422.namespaceDurable=checkpoint_model;checkpoint_error=mode;
  int rc=r422_checkpoint(&local,&local.objects[0],R402_INTENT);
  CHECK(rc==(mode==0));
  CHECK(metadata_pool422.sequence==91&&engine39.charged[1]==68);
  if(mode)CHECK(r422_dynamic_slot(&engine39,id)->state==R422_META_QUARANTINED);
  else CHECK(r422_dynamic_slot(&engine39,id)->checkpoint==local.journalSequence);
 }
 a27_marker_writer=NULL;
 CHECK(a27_marker(-1,NULL)==-1&&errno==EPERM); /* no bare O_CREAT */
 CHECK(r423_marker_write(-1,NULL)==-1);
 memset(&source_controls423,0,sizeof(source_controls423));
 R40LocalObject *unissued=NULL;
 CHECK(!r423_control_reserve(R40_LOCAL_SLOTS-1,0,&unissued)&&!unissued);
 before=engine39;r423_control_seed(&source_controls423);
 CHECK(source_controls423.sequence>=41&&!memcmp(&before,&engine39,sizeof(before)));
 /* Accepted dimensions can survive only the exact matching image, each
  * independently. Cold/stale/conflicting records retain UNKNOWN, not zero. */
 for(unsigned mode=0;mode<4;mode++){
  reset_model();intent(R39_MAIN,41,0);
  CHECK(reserve_model(R39_MAIN,41,0,&id)==R39_OK);
  R422MetadataSlot *s=r422_dynamic_slot(&engine39,id);
  memset(&image,0,sizeof(image));image.epoch=17;image.namespaceId=23;
  image.generation=31;image.sequence=7;image.ledger=engine39;
  memcpy(image.sha,fixture_hash,65);
  image.objects[0]=(R40LocalObject){.reservation=id,.generation=41,.epoch=17,
   .sourceToken=s->sourceToken,.category=R39_MAIN,.maximum=64,.rounded=64};
  image.phases[0]=R402_SYNC_COMMITTED;
  s->accepted=(R423Checkpoint){.sequence=7,.epoch=17,.namespaceId=23,
   .generation=31,.index=0,.phase=R402_SYNC_COMMITTED};
  memcpy(s->accepted.baseHash,fixture_hash,65);
  r423_object_hash(&image.objects[0],s->accepted.objectHash);
  if(mode==1)s->accepted.sequence--; /* correct object, stale journal */
  if(mode==2)image.objects[0].generation++;
  if(mode==3)s->inodes=0; /* independently missing, not inferred from bytes */
  CHECK(r422_recover_inventory(&image));
  CHECK(s->knownDimensions==(mode==0?15:mode==3?11:0));
  CHECK(s->state==R422_META_QUARANTINED&&engine39.charged[1]==68);
  CHECK(r39_destroyed(&engine39,id)==R39_BAD_STATE);
 }

 /* R40 phase-specific admission with modeled finite terms. These are NOT
  * production maxima; real unproved diagnostic terms remain unchanged. */
 R40Term terms[2]={{.id="model-copy",.source="test",.function="test",.allocator="model",
  .admission="model",.destructor="model",.sourceHash=
  "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  .payload=64,.metadata=4,.instances=1,.actors=1,.domain=0,.category=0,
  .phases=1U<<R40_COPY,.evidence=R40_ALL}};
 terms[1]=terms[0];terms[1].id="model-load";terms[1].payload=128;
 terms[1].instances=3;terms[1].phases=1U<<R40_LOAD;
 R40Manifest manifest={.terms=terms,.count=2,.fixedRuntime=1,.fixedMetadata=1,
  .headroom=1,.hardCeiling=1000,.fixedEvidence=R40_ALL,.inventoryComplete=1};
 R40Evaluation evaluation;CHECK(r40_evaluate(&manifest,&evaluation)==R39_OK);
 reset_model();r39_init(&engine39,&evaluation.policy);
 uint64_t request[2][10]={{32}};
 CHECK(r40_reserve_request(&engine39,&manifest,R40_BOOTSTRAP,71,17,request,&id)==R39_OVER_LIMIT);
 CHECK(r40_reserve_request(&engine39,&manifest,R40_COPY,71,17,request,&id)==R39_OK);
 request[0][0]=40;
 CHECK(r40_reserve_request(&engine39,&manifest,R40_COPY,72,17,request,&id)==R39_OVER_LIMIT);
 manifest.inventoryComplete=0;before=engine39;
 CHECK(r40_reserve_request(&engine39,&manifest,R40_LOAD,72,17,request,&id)==R39_CAPACITY_UNKNOWN);
 CHECK(!memcmp(&before,&engine39,sizeof(before)));
 R40Phase phase={.phase=R40_COPY};
 CHECK(r40_reserve(&engine39,&manifest,&phase,0,72,17,1,&id)==R39_CAPACITY_UNKNOWN);
 CHECK(r40_reserve(&engine39,NULL,&phase,0,72,17,1,&id)==R39_BAD_STATE);
 R40Manifest production=production_manifest40();unsigned diagnostics=0;
 for(unsigned i=0;i<production.count;i++)
  if(!strcmp(production.terms[i].id,"InspectionAsyncLifetime")||
   !strcmp(production.terms[i].id,"InspectionFailureIPC")){
   CHECK(production.terms[i].payload==0&&production.terms[i].evidence!=R40_ALL);
   diagnostics++;
  }
 CHECK(diagnostics==2);
 printf("selected=%u passed=%u failed=%u skipped=0 cancelled=0\n",
  selected,passed,selected-passed);
 return passed!=selected;
}
