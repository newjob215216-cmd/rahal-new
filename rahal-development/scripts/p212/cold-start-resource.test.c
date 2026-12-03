/* Current private production functions, never Guardian main/Owner/SQLite.
 * Finite source terms below are TEST INPUTS, not a production policy. */
#define main retained_guardian_main435
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
static unsigned checks435;
#define MUST435(x) do{checks435++;if(!(x)){fprintf(stderr,"COLD_RESOURCE:%u:%s\n",checks435,#x);return 1;}}while(0)
int main(void){
 uint64_t payload=engine_root_payload435();
 R40Term term={.id="fixture-current-and-retained-recovery",
  .source="fixture",.function="fixture",.allocator="fixture",
  .admission="fixture",.destructor="fixture",.sourceHash=
  "1111111111111111111111111111111111111111111111111111111111111111",
  .payload=payload*3,.metadata=64,.instances=1,.actors=1,
  .domain=R39_MEMORY,.category=0,.phases=1U<<R40_RECOVER,.evidence=R40_ALL};
 R40Manifest m={.terms=&term,.count=1,.fixedRuntime=1,.fixedMetadata=1,
  .headroom=1,.hardCeiling=payload*4,.fixedEvidence=R40_ALL,.inventoryComplete=1};
 uint64_t request[R39_DOMAINS][R39_CATEGORIES];
 memset(request,0xa5,sizeof(request));
 uint64_t original[R39_DOMAINS][R39_CATEGORIES];memcpy(original,request,sizeof(request));
 m.inventoryComplete=0;
 MUST435(r40_phase_request(&m,R40_RECOVER,request)!=R39_OK);
 MUST435(!memcmp(request,original,sizeof(request)));
 MUST435(!engine_recovery_admit435(&m,91)&&!engine39.magic&&!recovery_mode435);
 m.inventoryComplete=1;
 MUST435(r40_phase_request(&m,R40_RECOVER,request)==R39_OK);
 MUST435(request[R39_MEMORY][0]==term.payload+term.metadata);
 MUST435(!request[R39_STORAGE][R39_MAIN]);
 MUST435(r40_phase_request(&m,R40_PHASES,request)==R39_BAD_STATE);
 MUST435(engine_recovery_admit435(&m,91)&&engine_root_held39());
 MUST435(engine39.guardian==getpid()&&recovery_epoch435==91);
 MUST435(!engine_recovery_admit435(&m,92)); /* no reset/double charge */
 uint64_t id=root_reservation39,charged=engine39.charged[R39_MEMORY];
 /* Actual private supplier is unlinked: no fabricated control-plane fallback. */
 MUST435(!engine_provider_ready427());
 MUST435(!engine_provider_recover435()&&provider_configuration_attempted433);
 MUST435(provider40.recoveryOnly&&!provider_store432.bound);
 MUST435(root_reservation39==id&&engine39.charged[R39_MEMORY]==charged);
 static R403NamespaceImage image;
 image.ledger.magic=engine39.magic;image.ledger.version=engine39.version;
 image.ledger.guardian=123; /* never rewritten to current actor */
 image.ledger.byCategory[R39_MEMORY][0]=payload;
 image.ledger.charged[R39_MEMORY]=payload;
 MUST435(engine_recovery_overlap435(&image)&&image.ledger.guardian==123);
 MUST435(image.ledger.byCategory[R39_MEMORY][0]==payload);
 image.ledger.byCategory[R39_MEMORY][0]=charged;
 image.ledger.charged[R39_MEMORY]=charged;
 MUST435(!engine_recovery_overlap435(&image)); /* needs new actor + old overlap */
 image.ledger.byCategory[R39_MEMORY][0]=payload;
 MUST435(!engine_recovery_overlap435(&image)); /* inconsistent persisted totals */
 MUST435(root_reservation39==id&&engine39.charged[R39_MEMORY]==charged);
 printf("{\"checks\":%u,\"failed\":0,\"scope\":\"CURRENT_ACTOR_RECOVERY_SOURCE_BUDGET_ONLY\",\"productionActors\":0,\"sqliteOpens\":0,\"providerCalls\":0,\"qualification\":false}\n",checks435);
 return 0;
}
