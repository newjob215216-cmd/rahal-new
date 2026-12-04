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
 R422MetadataSlot s={.reservation=1,.object=2,.epoch=3,.category=R39_MAIN,.sourceToken=4,
  .namespaceId=5,.generation=6,.parentDev=7,.parentIno=8,.parentMount=9,
  .bytes=10,.rounded=16,.dimensionEvidence=R40_ALL,.knownDimensions=15};
 local.namespaceId=5;local.namespaceGeneration=6;local.namespaceEpoch=3;local.dev=7;local.ino=8;local.mount=9;
 *o=(R40LocalObject){.reservation=1,.generation=2,.epoch=3,.category=R39_MAIN,
  .sourceToken=4,.maximum=10,.rounded=16};
 CHECK(r422_object_matches(&s,&local,o));
 #define ALTER(field,value) do {R422MetadataSlot wrong=s;wrong.field=value;CHECK(!r422_object_matches(&wrong,&local,o));}while(0)
 ALTER(category,R39_WAL);ALTER(rounded,32);ALTER(bytes,11);ALTER(parentIno,11);
 ALTER(parentMount,11);ALTER(generation,7);ALTER(sourceToken,8);ALTER(knownDimensions,7);
 ALTER(dimensionEvidence,0);ALTER(reservation,0);
 CHECK(!r422_object_matches(NULL,&local,o));CHECK(!r422_object_matches(&s,NULL,o));
 o->fd=-1;s.fd=-1;s.state=R422_META_LOCAL_RETIRED;local.phases[0]=R402_LOCAL_RELEASED;
 CHECK(r422_retirement_state(&s,&local,o,0));
 s.state=R422_META_RELEASED;CHECK(!r422_retirement_state(&s,&local,o,0));
 s.state=R422_META_QUARANTINED;CHECK(!r422_retirement_state(&s,&local,o,0));
 s.state=R422_META_SETTLED;CHECK(!r422_retirement_state(&s,&local,o,0));
 s.state=R422_META_LOCAL_RETIRED;o->fd=9;CHECK(!r422_retirement_state(&s,&local,o,0));o->fd=-1;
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
 printf("{\"checks\":%u,\"failed\":%u,\"scope\":\"PURE_PRODUCTION_PREDICATES_ONLY\",\"provider\":\"UNKNOWN\"}\n",checks,failed);
 return failed?1:0;
}
