/* Only the actual native table scanner/predicates; no actor main, kernel
 * probe, SQLite, provider, lease, cleanup or production authority is run. */
#define _GNU_SOURCE
#define main unused_guardian_holder_main
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
static unsigned checks,failed;
#define CHECK(x) do{checks++;if(!(x)){failed++;fprintf(stderr,"line %d: %s\n",__LINE__,#x);}}while(0)
static R428Holders scan(void){return r428_local_holders(1,2,3);}
#ifndef R428_FIXTURE_MAIN
#define R428_FIXTURE_MAIN main
#endif
int R428_FIXTURE_MAIN(void){
 CHECK(!r428_local_retired(NULL));
 R428Holders v=scan();CHECK(v.unknown&R428_IDENTITY);
 bootstrap403.epoch=metadata_pool422.receipt.epoch=1;
 bootstrap403.namespaceId=metadata_pool422.receipt.namespaceId=2;
 bootstrap403.generation=metadata_pool422.receipt.generation=3;
 /* Pure table predicate input, NOT provisioned journal/production authority.
  * Current production correctly refuses an unready reference journal. */
 v=scan();CHECK(v.unknown&R428_IDENTITY);
 bootstrap403.references.ready=1;
 v=scan();CHECK(r428_local_retired(&v));
 /* This necessary LOCAL predicate does not install the missing independent
  * terminal verifier or mint global release, even with an empty table. */
 CHECK(terminal_authority424==r439_terminal&&metadata_pool422.terminal==r439_metadata_terminal);
 R415Service *s=&r417_services[0];
 s->identity=(R417SessionIdentity){.id=4,.start=5,.live=1,.socket=9,.pidfd=10};
 v=scan();CHECK(v.open&R428_SESSION);CHECK(v.unknown&R428_SESSION);
 s->identity.socket=s->identity.pidfd=-1;
 s->identity.lifecycle=R418_ACTOR_REAPED|R418_SOCKET_CLOSED|R418_PIDFD_CLOSED;
 v=scan();CHECK(r428_local_retired(&v)&&v.sessions==1);
 s->identity.lifecycle|=R418_CLOSE_UNCERTAIN;
 v=scan();CHECK(!r428_local_retired(&v));
 s->identity.lifecycle&=~R418_CLOSE_UNCERTAIN;
 R40LocalObject object={0};
 s->refs[0]=(R415Reference){.object=&object,.connection=1,.fd=8};
 v=scan();CHECK(v.open&R428_REFERENCE);CHECK(v.unknown&R428_REFERENCE);
 s->refs[0].fd=-1;s->refs[0].closed=s->refs[0].terminal=1;
 v=scan();CHECK(r428_local_retired(&v));
 s->refs[0].shared=(R420SharedReferenceRecord){.identity={.lease=2},
  .state=R420_MAP_TERMINAL,.mapped={1,0}};
 v=scan();CHECK(v.open&R428_MAPPING);
 s->refs[0].shared.mapped[0]=0;s->refs[0].shared.pendingSequence=1;
 v=scan();CHECK(v.unknown&R428_MAPPING);
 s->refs[0].shared.pendingSequence=0;
 v=scan();CHECK(r428_local_retired(&v));
 r420_shared_objects[0]=(R420NativeShared){.fd=7,.record={.live=1,.reservation=9,
  .epoch=1,.namespaceId=2,.namespaceGeneration=3}};
 v=scan();CHECK(v.open&R428_MAPPING);
 r420_shared_objects[0].fd=-1;r420_shared_objects[0].record.descriptorClosed=1;
 /* Descriptor closure alone cannot settle an unbound, fabricated reservation:
  * the actual parent/ledger/metadata graph is deliberately absent here. */
 v=scan();CHECK(!r428_local_retired(&v)&&(v.unknown&R428_MAPPING));
 memset(&r420_shared_objects[0],0,sizeof(r420_shared_objects[0]));
 r420_launches[1].used=1;
 r420_launches[1].custody=(R418Launch){.pidfd=-1,.statusRead=-1,.statusWrite=-1,
  .state=R418_LAUNCH_UNCERTAIN};
 v=scan();CHECK(v.unknown&R428_LAUNCH);
 r420_launches[1].custody.state=R418_LAUNCH_REAPED;
 v=scan();CHECK(r428_local_retired(&v));
 metadata_pool422.slots[7]=(R422MetadataSlot){.reservation=9,.epoch=1,.namespaceId=2,
  .generation=3,.fd=8,.state=R422_META_LOCAL_RETIRED};
 v=scan();CHECK(v.open&R428_ALIAS);
 metadata_pool422.slots[7].fd=-1;
 v=scan();CHECK(r428_local_retired(&v));
 metadata_pool422.slots[7].referenceUnknown=1;
 v=scan();CHECK(v.unknown&R428_ALIAS);
 metadata_pool422.slots[7].referenceUnknown=0;
 scratch_pool413.initialized=1;
 scratch_pool413.slots[0]=(R405PoolSlot){.state=R405_POOL_HELD,.fd=4,
  .epoch=1,.namespaceId=2,.generation=3};
 v=scan();CHECK(v.open&R428_ALIAS);
 scratch_pool413.slots[0].fd=-1;
 v=scan();CHECK(r428_local_retired(&v));
 source[0]=5;v=scan();CHECK(v.open&R428_SOURCE);source[0]=-1;
 CHECK(terminal_authority424==r439_terminal&&metadata_pool422.terminal==r439_metadata_terminal);
 printf("{\"checks\":%u,\"failed\":%u,\"scope\":\"NATIVE_RETAINER_TABLE_PREDICATES\","
  "\"actorsLaunched\":0,\"globalReleaseProved\":false}\n",checks,failed);
 return failed?1:0;
}
