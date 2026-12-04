/* Production inventory, NOT a synthetic finite fixture. Known payload sizes
 * are separate from still-unproved allocator, actor, lifetime and destructor
 * bounds. Build tooling exports source hashes; absent reviewed bound evidence
 * refuses here, before Scratch. No measured peak or cgroup sample is policy. */
#ifndef RAHAL_SOURCE_POLICY40
#define RAHAL_SOURCE_POLICY40
#include "resourceEnvelopeA40.node.h"
#define TERM40(id_,source_,fn_,creator_,admit_,destroy_,payload_,category_) \
  {.id=id_,.source=source_,.function=fn_,.allocator=creator_,.admission=admit_, \
   .destructor=destroy_,.payload=payload_,.domain=R39_MEMORY,.category=category_, \
   .phases=255,.evidence=R40_SITE}
static R40Term production_terms40[]={
  TERM40("Owner","storeOwnership.node.ts","inspectV2A24OwnershipFixture","Node process","requireA22MemoryAdmission","Owner exit and independent backing release",0,0),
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
  TERM40("RegistryReceipt","scratchRegistryA30.node.h","registry_save30","native registry images","native admission","journal and recovery release",2*sizeof(A30Registry),0),
  TERM40("RecoveryTermination","inspectionGuardianA27.node.c","quarantine_recovery","native stack and retained state","native admission","confirmed destruction only",0,0),
  TERM40("DescriptorLedger35","mappingEvidenceA33.node.ts","DescriptorEvidence35","JS Map/object","100000 record cap and native admission","all lineage retainers",0,0),
  TERM40("VmaIntervals35","mappingEvidenceA33.node.ts","MappingEvidence33","JS interval arrays","100000 interval cap and native admission","all split and retained interval copies",0,0),
  TERM40("TraceWireArenas35","runtimeClosureA28.node.ts","collectCurrentRuntime28","Buffer/decoder","65535 wire event cap and native admission","wire/decoder release",131071,0),
  TERM40("GuardianLedger39","resourceAdmissionA39.node.h","r39_init","native fixed ledger","engine_admit39","Guardian destruction",sizeof(R39Ledger),0),
  TERM40("GuardianJournal39","scratchReservationA39.node.h","r39_journal","native journal stack","engine_admit39","journal stack and file release",2*sizeof(R39Journal),0),
};
#undef TERM40
#ifdef RAHAL_SOURCE_BINDING_HEADER
#include RAHAL_SOURCE_BINDING_HEADER
#endif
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
