/* Pure production predicates only. No Guardian/Owner entry, SQLite, provider
 * verifier, lease, physical allocation, journal or database function is run. */
#define _GNU_SOURCE
#define main unused_integrated_guardian_main
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <stdio.h>
static unsigned checks,failed;
#define CHECK(expr) do {checks++;if(!(expr)){failed++;fprintf(stderr,"failed line %d: %s\n",__LINE__,#expr);}} while(0)
int main(void){
 char leaf[80],corrupt[80];memset(corrupt,'x',sizeof(corrupt));
 CHECK(!r420_temp_kind(corrupt,1,2,0));
 CHECK(r420_temp_leaf(leaf,sizeof(leaf),1,2,0,SQLITE_OPEN_TEMP_DB));
 CHECK(r420_temp_kind(leaf,1,2,0)==SQLITE_OPEN_TEMP_DB);
 CHECK(!r420_temp_kind(leaf,1,3,0));
 CHECK(!r420_temp_kind(leaf,1,2,1));
 CHECK(!r420_temp_leaf(leaf,0,1,2,0,SQLITE_OPEN_TEMP_DB));
 R40Local local={0};R40LocalObject *o=&local.objects[0];
 local.plans[R39_MAIN].category=R39_MAIN;
 *o=(R40LocalObject){.category=R39_MAIN,.state=R39_HELD,.fd=9};strcpy(o->name,"catalog.sqlite");
 CHECK(r420_release_state(&local,o,0));o->copyInFlight=1;
 CHECK(!r420_release_state(&local,o,0));o->copyInFlight=0;
 o->fd=-1;CHECK(!r420_release_state(&local,o,0));
 local.phases[0]=R402_LOCAL_RELEASED;CHECK(r420_release_state(&local,o,0));
 o->fd=9;CHECK(!r420_release_state(&local,o,0));
 o->fd=-1;local.plans[0].category=1;CHECK(!r420_release_state(&local,o,0));
 local.plans[0].category=0;memset(o->name,'x',sizeof(o->name));CHECK(!r420_release_state(&local,o,0));
 R422MetadataSlot s={.reservation=1,.object=2,.epoch=3,.category=R39_MAIN,.sourceToken=r403_sites[R39_MAIN].token,
  .namespaceId=5,.generation=6,.parentDev=7,.parentIno=8,.parentMount=9,
  .bytes=10,.rounded=16,.dimensionEvidence=R40_ALL,.knownDimensions=15};
 local.namespaceId=5;local.namespaceGeneration=6;local.namespaceEpoch=3;local.dev=7;local.ino=8;local.mount=9;
 *o=(R40LocalObject){.reservation=1,.generation=2,.epoch=3,.category=R39_MAIN,
  .sourceToken=r403_sites[R39_MAIN].token,.maximum=10,.rounded=16};
 CHECK(r422_object_matches(&s,&local,o));
 #define ALTER(field,value) do {R422MetadataSlot wrong=s;wrong.field=value;CHECK(!r422_object_matches(&wrong,&local,o));}while(0)
 ALTER(category,R39_WAL);ALTER(rounded,32);ALTER(bytes,11);ALTER(parentIno,11);
 ALTER(parentMount,11);ALTER(generation,7);ALTER(sourceToken,8);ALTER(knownDimensions,7);
 ALTER(dimensionEvidence,0);ALTER(reservation,0);
 CHECK(!r422_object_matches(NULL,&local,o));CHECK(!r422_object_matches(&s,NULL,o));
 s.ino=1;strcpy(s.leaf,"catalog.sqlite");strcpy(o->name,"replacement");
 CHECK(!r422_object_matches(&s,&local,o));
 strcpy(o->name,s.leaf);CHECK(r422_object_matches(&s,&local,o));s.ino=0;
 R422MetadataSlot emptyFd=s;emptyFd.fd=-1;o->fd=-1;
 emptyFd.ino=o->ino=1;emptyFd.mount=o->mount=1;
 CHECK(!r422_physical_relation(&emptyFd,o,R402_RPC_CHECKPOINT));
 o->fd=-1;s.fd=-1;s.state=R422_META_LOCAL_RETIRED;local.phases[0]=R402_LOCAL_RELEASED;
 CHECK(r422_retirement_state(&s,&local,o,0));
 s.state=R422_META_RELEASED;CHECK(!r422_retirement_state(&s,&local,o,0));
 s.state=R422_META_QUARANTINED;CHECK(!r422_retirement_state(&s,&local,o,0));
 s.state=R422_META_SETTLED;CHECK(!r422_retirement_state(&s,&local,o,0));
 s.state=R422_META_LOCAL_RETIRED;o->fd=9;CHECK(!r422_retirement_state(&s,&local,o,0));o->fd=-1;
 /* Connected checkpoint rejects physical substitution BEFORE durable callback. */
 s.dev=o->dev=10;s.ino=o->ino=11;s.mount=o->mount=12;s.fd=o->fd=9;
 CHECK(r422_physical_relation(&s,o,R402_MATERIALIZED));
 o->ino=13;CHECK(!r422_physical_relation(&s,o,R402_MATERIALIZED));o->ino=11;
 o->mount=13;CHECK(!r422_physical_relation(&s,o,R402_RPC_CHECKPOINT));o->mount=12;
 o->fd=10;CHECK(!r422_physical_relation(&s,o,R402_SYNC_COMMITTED));
 o->fd=-1;CHECK(r422_physical_relation(&s,o,R402_LOCAL_RELEASED));
 CHECK(!r422_physical_relation(NULL,o,R402_INTENT));
 /* Invoke real connected entrypoints, not only extracted predicates.
  * No successful actor/admission/provider result is simulated. */
 R40LocalObject *unchanged=(R40LocalObject *)(uintptr_t)1;
 CHECK(engine_native_create402(NULL,&unchanged)==R39_BAD_STATE);
 CHECK(unchanged==(R40LocalObject *)(uintptr_t)1);
 CHECK(engine_native_temp420(SQLITE_OPEN_TEMP_DB,&unchanged)==R39_CAPACITY_UNKNOWN);
 CHECK(unchanged==(R40LocalObject *)(uintptr_t)1);
 CHECK(engine_created402(NULL)==R39_BAD_STATE);
 R415Reference refusedReference={0};R415Frame frame={0};
 CHECK(r420_delete_physical(&refusedReference,&frame)==SQLITE_IOERR_DELETE);
 CHECK(provider40.state==R40_PROVIDER_UNKNOWN);
 /* Real all-holder traversal must not accept the right MAIN reservation
  * from a different namespace/epoch; no physical backing is fabricated. */
 CHECK(!r420_shared_for(NULL));CHECK(!r421_shared_graph(NULL,1));
 CHECK(!r421_shared_main_graph(NULL));
 R40Local savedLocal=local40;
 local40.namespaceId=5;local40.namespaceGeneration=6;local40.namespaceEpoch=3;
 R40LocalObject mainObject={.category=R39_MAIN,.state=R39_HELD,.reservation=1,.generation=2,.epoch=3};
 R420SharedObjectRecord backing={.mainReservation=1,.mainGeneration=2,.epoch=3,
  .namespaceId=5,.namespaceGeneration=6};
 CHECK(r421_shared_parent(&mainObject,&backing));
 backing.namespaceId=7;CHECK(!r421_shared_parent(&mainObject,&backing));backing.namespaceId=5;
 backing.namespaceGeneration=7;CHECK(!r421_shared_parent(&mainObject,&backing));backing.namespaceGeneration=6;
 backing.epoch=4;CHECK(!r421_shared_parent(&mainObject,&backing));backing.epoch=3;
 mainObject.category=R39_WAL;CHECK(!r421_shared_parent(&mainObject,&backing));
 /* Pure graph fixture, never a native reservation, mapped FD or live actor. */
 mainObject.category=R39_MAIN;
 R415Service savedService=r417_services[0];
 memset(&r417_services[0],0,sizeof(r417_services[0]));
 R415Service *service=&r417_services[0];
 service->bound=1;service->identity.live=1;service->identity.id=9;
 R420NativeShared sharedFixture={.fd=9,.record={.live=1,.reservation=11,
  .generation=12,.epoch=3,.namespaceId=5,.namespaceGeneration=6,
  .mainReservation=1,.mainGeneration=2,.ino=7,.mount=8,
  .capacity=R420_SHM_CAPACITY,.presentPages=1}};
 R415Reference *reference=&service->refs[0];
 reference->object=&mainObject;reference->connection=1;reference->ofdGeneration=5;reference->fd=9;
 reference->shared=(R420SharedReferenceRecord){.state=R420_MAP_CONFIRMED,.mapped={1,0},
  .identity={.lease=13,.reservation=11,.generation=12,.epoch=3,.namespaceId=5,
   .namespaceGeneration=6,.mainReservation=1,.mainGeneration=2,.ino=7,.mount=8,
   .capacity=R420_SHM_CAPACITY,.pageBytes=R420_SHM_PAGE_BYTES,.session=9}};
 CHECK(r421_shared_graph(&sharedFixture,0));CHECK(!r421_shared_graph(&sharedFixture,1));
 service->bound=0;CHECK(!r421_shared_graph(&sharedFixture,0));service->bound=1;
 reference->shared.state=0;CHECK(!r421_shared_graph(&sharedFixture,0));
 reference->shared.state=R420_MAP_CONFIRMED;reference->shared.mapped[0]=2;
 CHECK(!r421_shared_graph(&sharedFixture,0));reference->shared.mapped[0]=1;
 reference->shared.exclusiveLocks=256;CHECK(!r421_shared_graph(&sharedFixture,0));
 reference->shared.exclusiveLocks=0;
 service->refs[1]=*reference;CHECK(!r421_shared_graph(&sharedFixture,0));
 memset(&service->refs[1],0,sizeof(service->refs[1]));
 reference->shared.state=R420_MAP_TERMINAL;
 CHECK(!r421_shared_graph(&sharedFixture,0)); /* terminal cannot retain a mapped page */
 r417_services[0]=savedService;
 CHECK(!r405_pool_candidate413(NULL,NULL));
 R405LocalPool pool={.epoch=3,.namespaceId=5,.generation=6};
 R405PoolSlot slot={.state=R405_POOL_PINNED,.category=R39_MAIN,.fd=9,
  .epoch=3,.namespaceId=5,.generation=6,.token=r403_sites[R39_MAIN].token};
 strcpy(slot.leaf,"catalog.sqlite");strcpy(slot.source,r403_site_hash(&r403_sites[R39_MAIN]));
 CHECK(r405_pool_candidate413(&pool,&slot));
 slot.namespaceId=8;CHECK(!r405_pool_candidate413(&pool,&slot));slot.namespaceId=5;
 slot.token=0;CHECK(!r405_pool_candidate413(&pool,&slot));slot.token=r403_sites[R39_MAIN].token;
 strcpy(slot.leaf,"../catalog.sqlite");CHECK(!r405_pool_candidate413(&pool,&slot));
 strcpy(slot.leaf,"catalog.sqlite");slot.source[0]=slot.source[0]=='0'?'1':'0';
 CHECK(!r405_pool_candidate413(&pool,&slot));
 local40=savedLocal;
 /* Cold inventory without exact namespace identity cannot mutate the pool. */
 R422MetadataPool before=metadata_pool422;R403NamespaceImage im={0};
 CHECK(!r422_recover_inventory(&im));CHECK(!memcmp(&before,&metadata_pool422,sizeof(before)));
 im.epoch=3;im.namespaceId=5;im.generation=6;
 im.ledger.obligations[0]=(R39Obligation){.id=1,.object=2,.actorEpoch=3,.state=R39_HELD};
 CHECK(r422_recover_inventory(&im));
 R422MetadataSlot *cold=&metadata_pool422.slots[R422_BOOTSTRAP_SLOTS];
 CHECK(cold->reservation==1&&cold->dimensionEvidence==0&&cold->knownDimensions==0);
 CHECK(cold->category==R39_CATEGORIES&&cold->state==R422_META_QUARANTINED);
 CHECK(!r422_object_matches(cold,&local,o));
 metadata_pool422=before; /* test-only volatile reset, no resource issued */
 CHECK(provider40.state==R40_PROVIDER_UNKNOWN);
 /* A derivative RELEASED marker never erases a canonical HELD charge. */
 R39Ledger savedLedger=engine39;R422MetadataPool savedPool=metadata_pool422;
 memset(&engine39,0,sizeof(engine39));memset(&metadata_pool422,0,sizeof(metadata_pool422));
 engine39.obligations[0]=(R39Obligation){.id=31,.object=32,.actorEpoch=33,.state=R39_HELD};
 metadata_pool422.slots[R422_BOOTSTRAP_SLOTS]=(R422MetadataSlot){
  .reservation=31,.object=32,.epoch=33,.state=R422_META_RELEASED};
 R40ProviderQuantity used;
 CHECK(!r422_dimensions_used(R39_MAIN,&used));
 engine39.obligations[0].state=R39_DESTROYED;
 /* Setting a lifecycle label is still not canonical native ownership. */
 CHECK(!r422_dimensions_used(R39_MAIN,&used));CHECK(!used.bytes&&!used.inodes&&!used.entries);
 engine39=savedLedger;metadata_pool422=savedPool;
 printf("{\"checks\":%u,\"failed\":%u,\"scope\":\"PURE_PRODUCTION_PREDICATES_ONLY\",\"provider\":\"UNKNOWN\"}\n",checks,failed);
 return failed?1:0;
}
