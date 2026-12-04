/* Composition of actual Guardian cold-start functions + actual A432 backend.
 * Only external supplier/crypto/metadata/vendor boundaries are fixture adapters.
 * Never executes Guardian main, SQLite, Owner or a live provider. */
#define R435_FILE_ENTRY retained_file_fixture435
/* Historical SHA source is intentionally single-inclusion, not a guarded
 * header. Keep its fixture crypto instance separate from Guardian's instance. */
#define A24Sha FixtureSha435
#define rr fixture_rr435
#define a24block fixture_block435
#define a24sha_init fixture_sha_init435
#define a24sha_update fixture_sha_update435
#define a24sha_final fixture_sha_final435
#include "provider-file-journal.test.c"
#undef A24Sha
#undef rr
#undef a24block
#undef a24sha_init
#undef a24sha_update
#undef a24sha_final
#define main retained_guardian_entry435
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
static unsigned supplierCalls435,supplierMode435;
int rahal_provider_contract433(R40Provider *p,R432StoreContract *c,unsigned *known){
 supplierCalls435++;supplierMode435=p->recoveryOnly;
 *p=file_provider();p->recoveryOnly=supplierMode435;
 *c=cap432;c->fresh=0; /* existing authenticated pair; never provision in cold mode */
 *known=0x3ff;active=p;return 1;
}
int main(int argc,char **argv){
 MUST(argc==2);
 int n=snprintf(fixtureRoot,sizeof(fixtureRoot),"%s/cold-provider.XXXXXX",argv[1]);
 MUST(n>0&&n<(int)sizeof(fixtureRoot)&&mkdtemp(fixtureRoot));
 pair(21);R40Provider before=file_provider();active=&before;begin_send(&before);
 MUST(r433_provider_poll(&before,20)&&before.phase==R427_CONFIRMED);
 MUST(r427_release_begin(&before,hashC,101)&&r427_request_send(&before));
 R427ProviderRequest originalRelease=before.intent;
 MUST(originalRelease.kind==R427_RELEASE&&
  provider_store432.record.phase==R427_RELEASE_UNCERTAIN);
 detach();reopen();replyReady=0; /* lost external response, NOT a fake receipt */
 unsigned initialSubmits=submits,initialLookups=lookups;
 uint64_t bytes=engine_root_payload435();
 R40Term term={.id="fixture-cold-actor-plus-retention",.source="fixture",
  .function="fixture",.allocator="fixture",.admission="fixture",.destructor="fixture",
  .sourceHash="1111111111111111111111111111111111111111111111111111111111111111",
  .payload=bytes*3,.metadata=64,.instances=1,.actors=1,.domain=R39_MEMORY,
  .category=0,.phases=1U<<R40_RECOVER,.evidence=R40_ALL};
 R40Manifest manifest={.terms=&term,.count=1,.fixedRuntime=1,.fixedMetadata=1,
  .headroom=1,.hardCeiling=bytes*4,.fixedEvidence=R40_ALL,.inventoryComplete=1};
 MUST(engine_recovery_admit435(&manifest,919)&&engine_root_held39());
 MUST(engine_provider_recover435());
 MUST(supplierCalls435==1&&supplierMode435==1);
 MUST(provider40.recoveryOnly&&provider40.recoveryAttempted);
 MUST(provider40.phase==R427_RELEASE_UNCERTAIN);
 MUST(r427_request_same(&provider40.intent,&originalRelease));
 MUST(submits==initialSubmits&&lookups==initialLookups+1);
 MUST(!engine_provider_ready427()); /* cleanup is not admission */
 MUST(!engine_provider_recover435()&&supplierCalls435==1);
 MUST(!r40_provider_reserved(&provider40,(uint64_t)time(NULL)));
 detach();
 printf("{\"checks\":%u,\"failed\":0,\"scope\":\"ACTUAL_COLD_CALLER_AND_FILE_BACKEND_RELEASE_RECONCILIATION\",\"productionActors\":0,\"liveProviderCalls\":0,\"supplierAuthority\":\"TEST_ONLY\",\"capacityReserved\":false}\n",file_checks);
 return 0;
}
