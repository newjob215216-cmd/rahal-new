/* Cold raw-record obligations; not proof of actor death or physical release. */
#define R428_FIXTURE_MAIN retained_holder_fixture_main
#include "guardian-holder-retainers.test.c"
#include <assert.h>
static R403NamespaceImage raw_base;
static R418ReferenceImage raw_refs;
static unsigned current_checks;
#define REQUIRE(x) do{current_checks++;assert(x);}while(0)
int main(void){
 REQUIRE(!retained_holder_fixture_main());
 raw_base.epoch=11;raw_base.namespaceId=22;raw_base.generation=33;raw_base.sequence=44;
 raw_refs.sequence=55;
 R430RecoveryHolders h=r430_recovery_holders(&raw_base,&raw_refs);
 REQUIRE(h.epoch==11&&h.namespaceId==22&&h.generation==33&&
  h.baseSequence==44&&h.referenceSequence==55);
 REQUIRE(h.unknownKernel&&h.unknownOwnerWrappers&&h.journalAliases==4);
 REQUIRE(!h.sessions&&!h.references&&!h.objects&&!h.mappings);
 raw_base.objects[0].reservation=4;raw_base.objects[0].state=R39_QUARANTINED;
 raw_refs.sessions[0].live=1;raw_refs.sessions[0].quarantined=1;
 raw_refs.references[0][0]=(R418ReferenceRecord){.state=R418_REF_OPEN,.ticket=1,.lock=1,.dirty=1};
 raw_refs.observations[0].state=R418_OBS_INTENT;
 raw_refs.sharedReferences[0][0].state=R420_MAP_CONFIRMED;
 raw_refs.sharedReferences[0][0].identity.lease=1;
 raw_refs.sharedReferences[0][0].mapped[0]=1;
 raw_refs.sharedObjects[0].live=1;raw_refs.sharedObjects[0].presentPages=1;
 h=r430_recovery_holders(&raw_base,&raw_refs);
 REQUIRE(h.sessions==1&&h.unreaped==1&&h.references==1&&h.ofds==1);
 REQUIRE(h.objects==1&&h.quarantined==2&&h.mappings==1&&h.sharedObjects==1);
 REQUIRE(h.operations==3&&h.observations==1);
 /* Even entirely terminal labels do NOT provide original wrapper/kernel
  * proof or retire the four journal aliases. Never recreate journal FDs. */
 raw_refs.sessions[0].lifecycle=R418_ACTOR_REAPED|R418_SOCKET_CLOSED|R418_PIDFD_CLOSED;
 raw_refs.sessions[0].quarantined=0;
 raw_refs.references[0][0]=(R418ReferenceRecord){.state=R418_REF_TERMINAL};
 raw_refs.observations[0].state=R418_OBS_TERMINAL;
 memset(&raw_refs.sharedReferences,0,sizeof(raw_refs.sharedReferences));
 raw_refs.sharedObjects[0].presentPages=0;raw_refs.sharedObjects[0].descriptorClosed=1;
 h=r430_recovery_holders(&raw_base,&raw_refs);
 REQUIRE(!h.unreaped&&!h.ofds&&!h.operations&&!h.observations);
 REQUIRE(h.unknownKernel&&h.unknownOwnerWrappers&&h.journalAliases==4);
 /* Actual Guardian local-retirement caller consumes retained cold evidence. */
 R428Holders clean=scan();
 REQUIRE(r428_local_retired(&clean));
 bootstrap403.epoch=metadata_pool422.receipt.epoch=11;
 bootstrap403.namespaceId=metadata_pool422.receipt.namespaceId=22;
 bootstrap403.generation=metadata_pool422.receipt.generation=33;
 recovery424.accepted=1;recovery424.holders=h;
 R428Holders actual=r428_local_holders(11,22,33);
 REQUIRE(actual.unknown&R428_IDENTITY);
 REQUIRE(actual.open&R428_REFERENCE);
 REQUIRE(!r428_local_retired(&actual)&&terminal_authority424==r439_terminal);
 printf("{\"checks\":%u,\"failed\":0,\"scope\":\"COLD_RETAINED_OBLIGATIONS_ONLY\","
  "\"actorLaunches\":0,\"globalReleaseProved\":false}\n",current_checks);
 return 0;
}
