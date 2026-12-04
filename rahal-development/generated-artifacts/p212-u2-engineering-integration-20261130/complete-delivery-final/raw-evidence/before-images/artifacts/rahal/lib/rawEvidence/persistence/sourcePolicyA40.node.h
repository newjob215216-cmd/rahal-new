/* Production inventory, NOT a synthetic finite fixture. Known payload sizes
 * are separate from still-unproved allocator, actor, lifetime and destructor
 * bounds. Build tooling exports source hashes; absent reviewed bound evidence
 * refuses here, before Scratch. No measured peak or cgroup sample is policy. */
#ifndef RAHAL_SOURCE_POLICY40
#define RAHAL_SOURCE_POLICY40
#include "resourceEnvelopeA40.node.h"
#ifndef R403_NATIVE_WORKSPACE_BYTES
#define R403_NATIVE_WORKSPACE_BYTES 0
#endif
#ifndef R417_SESSION_WORKSPACE_BYTES
#define R417_SESSION_WORKSPACE_BYTES 0
#endif
#ifndef R427_PROVIDER_WORKSPACE_BYTES
#define R427_PROVIDER_WORKSPACE_BYTES 0
#endif
#define TERM40(id_,source_,fn_,creator_,admit_,destroy_,payload_,category_) \
  {.id=id_,.source=source_,.function=fn_,.allocator=creator_,.admission=admit_, \
   .destructor=destroy_,.payload=payload_,.domain=R39_MEMORY,.category=category_, \
   .phases=255,.evidence=R40_SITE}
static R40Term production_terms40[]={
  TERM40("NativeTerminalContract","guardianTerminalContract.node.h","R439TerminalQuery",
   "native ABI 440 exact control/root/query custody; no persisted representation or issuer",
   "independent governed supplier must check ABI and query bytes; old ABI refuses",
   "immutable stack observation; all actual canonical holds retained",0,0),
  TERM40("SameEngineResourceContract","nativeResourceContract.node.h","R439ResourceBinding",
   "standalone native contract; immutable original binding and callback table",
   "existing real R39 role, exact same engine and actual original source required",
   "failed callback retains original plus uncertain view, never refunds R39",0,0),
  TERM40("NativeCoreAdapter","trustedCoreSupplier.node.h","R29Supplier",
   "retained native capability, source/actor/role/session/runtime/engine and R39 hold",
   "real governed linked supplier; authenticate and pre-effect inside the SAME R39 reservation",
   "statement close precedes operation retirement; connection close precedes custody retirement; uncertainty retained",0,0),
  TERM40("SameEngineResourceBoundary","nativeResourceBoundary.node.h","r439_effect",
   "native same-engine Reader/Backup prepare/step/result/profile workspace and retained binding",
   "actual authenticated R39 role hold; unknown physical cost is explicit, not zero",
   "local retire callback after statement/Backup/connection destructor; no counter refund",0,0),
  TERM40("NativeTerminalAdapter","guardianTerminalBoundary.node.h","r439_terminal",
   "stack-only snapshot of EXISTING holder/checkpoint/resource tables",
   "already charged Guardian root; no mutation/reentry and real independent native all-holder witness",
   "snapshot dies locally; actual charges, actors and backing remain retained",0,0),
  TERM40("GuardianRetainerScan428","guardianHoldersA428.node.h","r428_local_holders",
   "bounded view over actual session/reference/SHM/launch/object/metadata/pool tables",
   "already-admitted Guardian retirement; no local scan is global release authority",
   "stack view dies after native verifier call; actual table retainers remain charged",0,0),
  TERM40("ProviderAdapter427","providerReservationA40.node.h","r427_request_send",
   "one retained provider request, native configuration, receipt and verification snapshots",
   "canonical engine_admit39 before transport effects; null backend DISABLED",
   "authenticated release plus local terminal accounting; uncertain requests retained",
   R427_PROVIDER_WORKSPACE_BYTES,R39_REGISTRY),
  TERM40("ProviderAdapterCallbacks427","providerReservationA40.node.h","r427_verify",
   "external encoder, signature verifier, durable checkpoint and request/lookup transport workspace",
   "canonical whole-engine resource admission; callback costs UNKNOWN, not included as zero",
   "actual callback/receipt retainers, crash reconciliation and terminal acknowledgement",0,R39_REGISTRY),
  /* These new connected lifetimes are inventoried, NOT implicitly free.
   * Diagnostic payload ceilings do not bound Promise/V8/Map/IPC overhead.
   * R40_SITE only keeps whole-engine admission unknown pending semantic proof. */
  TERM40("InspectionAsyncLifetime","inspectionAsyncCleanup.node.ts","withInspectionAsyncCleanup",
   "Promise continuation, callbacks and nested cleanup AggregateError",
   "whole-engine admission before Inspector/Owner work",
   "await operation and cleanup; uncertain resources retain their existing ledger",0,0),
  TERM40("InspectionFailureIPC","inspectionFailure.node.ts","inspectionFailureEnvelope",
   "bounded diagnostic graph and text; Map, Error and IPC backing still unproved",
   "diagnostic 64-node/16384-text-byte checks; whole-engine admission separately required",
   "worker reap and receiver diagnostic lifetime, no storage release authority",0,0),
  TERM40("SharedBackingA420","guardianSharedA420.node.h","r420_shared_create",
   "Guardian memfd, seals, preallocated pages, SCM offers, native lease and kernel objects",
   "engine_admit39 plus source-bound SHM file plan and R39 reserve before memfd",
   "exact native unmap/close acknowledgements, final Guardian FD close; provider hold retained",0,R39_SHM),
  TERM40("SharedMappingA420","proxySharedA420.node.h","r420_shared_mapping",
   "65536-byte static maps inventory, per-connection page pointers and kernel mapping attestation FD",
   "engine_admit39 plus source-bound image and page offers before mmap",
   "native unmap/close with durable Guardian terminal acknowledgement",65536,R39_SHM),
  TERM40("GuardianRPC415","guardianServiceA415.node.h","r415_service_dispatch","bounded per-actor references, frames, kernel credential/FD receiver and fair dispatcher","same whole-engine gate plus native namespace and durable ticket","OFD close or retained quarantine; original object/provider hold not released",R417_SESSION_WORKSPACE_BYTES,0),
  TERM40("GuardianClient415","guardianClientA415.node.h","r415_exchange","fixed native client frame arenas and serialized request stream","private inherited FD20 peer/epoch; no alternate socket","process/image lifetime; ambiguous request never replayed",0,0),
  TERM40("RegistrationAnchor413","guardianAnchorA413.node.ts","registerGuardianAnchor413","one node:sqlite memory registration connection and verified DSO load","native Guardian authentication plus whole-engine admission","disable extension loading; anchor close; permanent DSO retained",0,0),
  TERM40("GuardianRegistration413","guardianRegistrationA413.node.h","r413_register_guardian413","native binding, bounded proc/path buffers and transient directory FD","native peer/epoch/namespace verification plus transport authority","supplier retains uncertain installation; process-resident image",0,0),
  TERM40("Owner","privateConnectionA29.node.ts","openStoreConnection29","native-admitted actual Store Owner connection","one-use native Inspector admission and whole-engine source policy","native invalidate or quarantine; actual Owner reap and backing release",0,0),
  TERM40("EarlyGuardian","inspectionGuardianA27.node.c","main","native static and stack","engine_admit39","Guardian reap and kernel release",0,0),
  TERM40("Tracer","runtimeTraceA28.node.c","emit","native static/stdio/stack","engine_admit39","Tracer reap and retained evidence release",0,0),
  TERM40("TracedTasks","runtimeTraceA28.node.c","task","tasks[TASKS]","TASK_BOUND","all TIDs reaped",0,0),
  TERM40("Worker","catalogReaderA28.node.c","begin","SQLite allocator","native admission","reader destroy and SQLite allocator release",0,0),
  TERM40("BrokerRecovery","inspectionBrokerA27.node.h","a27_recv","native stack","native admission","message/rights destruction",sizeof(A27Message),0),
  TERM40("NodeV8","runtimeClosureA28.node.ts","collectCurrentRuntime28","Node/V8","whole-engine admission","all heap and kernel backing released",0,0),
  TERM40("JSHeap","boundedComparator.node.ts","compareBoundedV2","V8 object allocations","requireA22MemoryAdmission","all retainers and physical release",0,0),
  TERM40("AllocatorMetadata","catalogReaderA28.node.c","next","sqlite3_malloc64","native admission","SQLite destructor",0,0),
  TERM40("ExternalBuffers","boundedObservation.node.ts","receiver","Buffer backing store","receiver bounds and whole-engine admission","all retainers",0,0),
  TERM40("SQLiteParserVDBE","catalogReaderA28.node.c","next","same-engine SQLite","reader limits and native admission","statement finalize",0,0),
  TERM40("SQLitePagerCacheMappings","catalogReaderA28.node.c","begin","same-engine pager","native admission","pager and mapping destruction",0,0),
  TERM40("SharedMainWalShm","storeOwnership.node.ts","captureBytes","Buffer and file copy","native admission","copy and mapping release",0,0),
  TERM40("CatalogArena","catalogAcquireA28.node.ts","acquirePrivateRowBody28","Buffer.allocUnsafeSlow","catalog length and native admission","all wire retainers",0,0),
  TERM40("RowDecoding","catalogReaderA28.node.c","next","Reader.row","ROWMAX","reader destructor",0,0),
  TERM40("CellDecoding","boundedObservation.node.ts","finish","V8 arrays and strings","native admission","all decoded retainers",0,0),
  TERM40("ProjectionComparator","boundedComparator.node.ts","compareBoundedV2","V8 arrays","native admission","comparison destructor",0,0),
  TERM40("CopySerialization","storeOwnership.node.ts","captureBytes","Buffer copies","native admission","all source/copy retainers",0,0),
  TERM40("RegistryReceipt","scratchRegistryA30.node.h","registry_save30","native registry state and registration temporary (embedded journal copies accounted by GuardianJournal39)","native admission","journal and recovery release",2*sizeof(A30Registry),0),
  TERM40("RecoveryTermination","inspectionGuardianA27.node.c","quarantine_recovery","native stack and retained state","native admission","confirmed destruction only",0,0),
  TERM40("DescriptorLedger35","mappingEvidenceA33.node.ts","DescriptorEvidence35","JS Map/object","100000 record cap and native admission","all lineage retainers",0,0),
  TERM40("VmaIntervals35","mappingEvidenceA33.node.ts","MappingEvidence33","JS interval arrays","100000 interval cap and native admission","all split and retained interval copies",0,0),
  TERM40("TraceWireArenas35","runtimeClosureA28.node.ts","collectCurrentRuntime28","Buffer/decoder","65535 wire event cap and native admission","wire/decoder release",131071,0),
  TERM40("GuardianLedger39","resourceAdmissionA39.node.h","r39_init","native fixed ledger","engine_admit39","Guardian destruction",sizeof(R39Ledger),0),
  TERM40("GuardianJournal39","bootstrapJournalA403.node.h","r403_record_for","single static bootstrap workspace (including embedded snapshot copies)","engine_admit39","Guardian reap plus independently proven backing release",R403_NATIVE_WORKSPACE_BYTES,0),
  TERM40("GuardianExec416","actorExecA416.node.h","r416_actor_exec","static trampoline stack; clone FD/sighand/kernel objects; runtime sealed copy","engine_admit39","exec/actor reap plus independently verified backing release",65536,0),
  TERM40("JournalCompatibility416","journalCompatibilityA416.node.h","r416_journal_read","static v1 decoder arenas and normalized inventory","engine_admit39","Guardian teardown and retained accounting disposition",0,0),
  TERM40("OwnerSupportPin416","pinnedImageA415.node.ts","pinImage415","third sealed DSO FD, bounded streaming buffer, V8 pin metadata","engine_admit39","process lifetime plus verified DSO/backing release",0,0),
  TERM40("InheritedLeasePin419","pinnedImageA415.node.ts","bindInheritedLease415","fourth sealed DSO FD; same-image preload/N-API; native module and pin retainers","engine_admit39 and pinned native launch contract","process lifetime plus independently verified DSO/backing destruction; load failure retains quarantine",0,0),
};
#undef TERM40
#include "sourceBindingA403.node.h"
static inline R40Manifest production_manifest40(void){
  /* Hashes bind allocator terms to their actual build inputs. This does not
   * supply missing metadata, actor, destructor, or library-inventory bounds. */
#ifdef RAHAL_SOURCE_BINDING_HEADER
  for(unsigned i=0;i<sizeof(production_terms40)/sizeof(production_terms40[0]);i++){
    for(unsigned j=0;j<sizeof(r402_source_bindings)/sizeof(r402_source_bindings[0]);j++){
      if(!strcmp(production_terms40[i].id,r402_source_bindings[j].id)){
        production_terms40[i].sourceHash=r402_source_bindings[j].sha;
        production_terms40[i].source=r402_source_bindings[j].path;
        production_terms40[i].evidence|=R40_HASH;
      }
    }
  }
#endif
  return (R40Manifest){.terms=production_terms40,
    .count=sizeof(production_terms40)/sizeof(production_terms40[0]),
    .inventoryComplete=0,.fixedEvidence=0};
}
#endif
