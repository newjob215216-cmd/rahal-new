/** Source-derived improvements only. This cannot grant preventive admission. */
import {freezeData} from '../serialization.ts';
import {CATALOG_BOUNDS28} from './inspectionLimitsA33.node.ts';
import {resourceProof33,maximumLive33} from './resourceProofA33.node.ts';
import {catalogReaderPayloadProof34,currentComparatorBinding34,type CatalogPayloadSources34} from './resourceCatalogProofA34.node.ts';
import {catalogAllocationProof,type CatalogAllocationSources} from './catalogAllocationProof.node.ts';
import {runtimeAllocationProof,type RuntimeAllocationSources} from './runtimeAllocationProof.node.ts';
export {CATALOG_PAYLOAD_SOURCES34,type CatalogPayloadSources34} from './resourceCatalogProofA34.node.ts';
export const READER_LIFETIMES34=freezeData([
  {term:'native Reader row arena',source:'catalogReaderA28.node.c#Reader.row',maximumInstances:null,perInvocationMaximumInstances:1,
    perExtensionImageMaximumInstances:1,
    maximumPayload:CATALOG_BOUNDS28.rowBytes,overhead:null,start:'image static storage, before claim',end:'image/process lifetime; physical residency unmeasured',
    overlap:'SQLite transient result and JS native-to-Buffer conversion may coexist',release:'destroy resets static workspace/claim; does not free image storage',enforcement:'ROWMAX, atomic per-image claim; global image count unknown'},
  {term:'SQLite result transient copy',source:'catalogReaderA28.node.c#send',maximumInstances:null,
    maximumPayload:CATALOG_BOUNDS28.rowBytes,overhead:null,start:'sqlite3_result_blob SQLITE_TRANSIENT',end:'SQLite releases result',
    overlap:'Native row arena and next JS Buffer must coexist conservatively',release:'same-engine statement release',enforcement:'ROWMAX; SQLite allocator total unproved'},
  {term:'JS wire arena',source:'catalogAcquireA28.node.ts#acquirePrivateRowBody28',maximumInstances:null,perInvocationMaximumInstances:1,
    maximumPayload:CATALOG_BOUNDS28.bodyBytes+32,overhead:null,start:'Buffer.allocUnsafeSlow',end:'observation/wire ownership released',
    overlap:'Receiver owns a second copy while source arena remains retained',release:'all JS retainers released; timing unproved',enforcement:'chunk length before arena.set'},
  {term:'receiver copy',source:'boundedObservation.node.ts#BoundedV2PhysicalObservation.receiver',maximumInstances:null,perInvocationMaximumInstances:1,
    maximumPayload:CATALOG_BOUNDS28.bodyBytes+32,overhead:null,start:'receiver allocation',end:'all observation retainers released',
    overlap:'Source arena, native row/result and comparator coexist',release:'private observation destruction unproved',enforcement:'receiver expected length and digest'},
]);
export const DISK_LIFETIMES34=freezeData([
  {term:'MAIN',source:'scratchRegistryA30.node.h#copy_progress34/copied_lifecycle30',
    bound:'copy offset+request <= pinned source size before pwrite; whole-lifecycle growth unproved',
    start:'exclusive create registered before any copy byte',end:'Guardian physical registered unlink + parent fsync',payload:null,overhead:null},
  {term:'WAL',source:'storeOwnership.node.ts#inspectV2A24OwnershipFixture; scratchRegistryA30.node.h#copied_lifecycle30',
    bound:'source presence must match copied inventory; source-sized copy, digest and writtenEnd required',
    start:'registered exclusive create if source present',end:'same registered unlink proof, not Worker exit alone',payload:null,overhead:null},
  {term:'SHM',source:'scratchRegistryA30.node.h#copied_lifecycle30',
    bound:'reconstruction, never source copy; existing 32768..4194304 aligned logical-size checks are not physical capacity',
    start:'registered reconstructed sidecar',end:'Guardian physical registered unlink after all users closed',payload:null,overhead:null},
  {term:'SQLiteTemp',source:'catalogReaderA28.node.c#begin/next',
    bound:'parser/pager/temp allocation semantics and preventive maximum not established',
    start:'engine bootstrap conservatively',end:'engine final physical destruction not yet proved',payload:null,overhead:null},
  {term:'WorkerFiles',source:'inspectionGuardianA27.node.c#quarantine_recovery',
    bound:'unregistered artifacts never receive cleanup authority',
    start:'Worker bootstrap conservatively',end:'all children reaped AND exact registered-object cleanup; other artifacts remain unknown',payload:null,overhead:null},
  {term:'Scratch',source:'scratchRegistryA30.node.h#register_root30/cleanup30',
    bound:'one registered root per registry; concurrent registry/actor count and directory allocation unknown',
    start:'exclusive root creation transferred by SCM_RIGHTS',end:'durable root unlink intent + rmdir + parent fsync',payload:null,overhead:null},
  {term:'Registry',source:'scratchRegistryA30.node.h#registry_save30',
    bound:'sizeof(A30Registry) per image, pending+current can coexist; filesystem blocks/quota/CoW unknown',
    start:'first durable root registration',end:'registered scratch removed before registry and lease-marker release',payload:null,overhead:null},
  {term:'CleanupJournal',source:'scratchRegistryA30.node.h#cleanup30/registry_save30',
    bound:'aliases physical Registry record; do not subtract shared charge without identity/lifetime proof',
    start:'before first registered unlink intent',end:'post-unlink fsync and durable removed state',payload:null,overhead:null},
  {term:'RecoveryMetadata',source:'inspectionGuardianA27.node.c#quarantine_recovery/release_proved; providerJournalA432.node.h#r432_checkpoint/r432_load/r432_provider_store_close',
    bound:'Owner loss preserves quarantine/lease; outer provider intent uses two separately authenticated pre-provisioned control-plane banks, never not-yet-created inner journals; capacity/overhead unknown',
    start:'lease marker/source bootstrap and pre-submission durable outer intent',
    end:'explicit recovery and cleanup; outer intent metadata survives through authenticated provider release and independent terminal metadata evidence before descriptor close',payload:null,overhead:null},
  {term:'OtherBoundedArtifacts',source:'runtimeTraceA28.node.c#emit',
    bound:'LOGMAX=268435456 trace payload only; helper artifacts/counts and filesystem metadata still unknown',
    start:'tracer/helper bootstrap',end:'all retainers, descendants and physical artifacts reconciled',payload:null,overhead:null},
]);
export function resourceProof34(catalogSources?:CatalogPayloadSources34,allocationSources?:CatalogAllocationSources,
  runtimeSources?:RuntimeAllocationSources){
  const base=resourceProof33();
  const runtime=runtimeSources===undefined?null:runtimeAllocationProof(runtimeSources);
  const memoryTerms=base.memory.terms.map(t=>t.id==='NodeV8'?{...t,
    capacityOrigin:'Canonical Node executable/support identities and SQLite/N-API compatibility accepted; preventive V8/process heap maximum still unproved'}:t);
  for(const [id,file,payloadBytes,capacityOrigin]of [
    ['DescriptorLedger35','mappingEvidenceA33.node.ts#DescriptorEvidence35',null,'100000 generation-key bound; global instance count, JS Map/object and copy overhead unproved'],
    ['VmaIntervals35','mappingEvidenceA33.node.ts#MappingEvidence33',null,'100000 trusted interval bound; split/coalescing transient arrays and global actor count unproved'],
    ['TraceWireArenas35','runtimeClosureA28.node.ts#collectCurrentRuntime28',131071,'65536-byte read arena + 65535-byte raw event arena per observer; decoder/string/global multiplicity unproved'],
    ['PostTraceReceiptGraph','runtimeReceiptA29.node.ts#emitRuntimeReceipt29',null,'Explicit validated receipt policy before I/O, bounded read/parse and two-pass digest-checked streaming output; pinned parent/stage/payload FDs, crypto state, retained quarantine and successful staging hardlinks overlap every retry; no global artifact bound or Guardian reservation. Actual CLI lacks approved policy and refuses; graphs still overlap outside observed trace'],
    ['ObserverFinishSnapshots','runtimeClosureA28.node.ts#collectCurrentRuntime28',null,'Private per-observer event/encoded-byte budgets and cached immutable revisions; owned input copies and escaped old results coexist until actual physical reclaim'],
    ['SupervisorChildAndPipes','inspectionSupervisor.node.ts#probeV2HeapFixture',null,'Dedicated fixture supervisor/child, stream/execFile/pipe/output buffers; fixture limit is not admitted Worker/global bound'],
    ['TraceDescriptorKernelState','runtimeClosureA28.node.ts#collectCurrentRuntime28',null,'One trace FD per collector; kernel/OFD/libc backing, concurrent collectors and actual close destruction unproved'],
  ] as const)memoryTerms.push({...base.memory.terms[0],id,actor:'trace receipt observer',
    source:'artifacts/rahal/lib/rawEvidence/persistence/'+file,payloadBytes,
    maximumInstances:null,capacityOrigin});
  memoryTerms.push({...base.memory.terms[0],id:'ProviderJournalArenas',
    actor:'Guardian provider control plane',
    source:'artifacts/rahal/lib/rawEvidence/persistence/providerJournalA432.node.h#provider_store432; providerReservationA40.node.h#provider_reply433',
    payloadBytes:null,maximumInstances:null,
    capacityOrigin:'Actual native root sizeof charge includes decoded intent/two signed outcomes, two record/readback frames and reply arena; canonical whole-engine admission precedes Guardian install; per-effect metadata permits precede journal effects. Process multiplicity, callbacks, allocator/kernel overhead and mapping lifetime remain UNKNOWN. Descriptor close never frees mapped static payload.'});
  const diskTerms=base.disk.terms.map(term=>term.id==='RecoveryMetadata'?{
    ...term,source:term.source+'; artifacts/rahal/lib/rawEvidence/persistence/providerJournalA432.node.h#r432_checkpoint/r432_provider_store_close',
    capacityOrigin:term.capacityOrigin+'; real outer pending intents use distinct authenticated pre-provisioned control-plane metadata. Two banks, inode/metadata/COW, aliases, recovery and terminal retention must coexist; a descriptor close does not delete control-plane history.',
  }:term);
  return freezeData({...base,memory:{...base.memory,terms:memoryTerms,...maximumLive33(memoryTerms)},
    disk:{...base.disk,terms:diskTerms,...maximumLive33(diskTerms)},
    reader:READER_LIFETIMES34,diskLifetimes:DISK_LIFETIMES34,
    catalogReaderPayload:catalogSources===undefined?null:catalogReaderPayloadProof34(catalogSources),
     catalogSemanticAllocation:allocationSources===undefined?null:catalogAllocationProof(allocationSources),
     runtimeSemanticAllocation:runtime,
     sourceResourceOwnership:runtime===null?null:{
       // Derived views of the SAME semantic sites and actual native issuer.
       // This is neither another inventory nor a runtime reservation.
       sites:runtime.sites.map(s=>({site:s.site,producer:s.producer,ownership:s.ownership})),
       canonicalAuthority:'Existing Guardian R39 ledger only',
       physicalAccountingComplete:false,allocationApproved:false,
     },
     wholeEngineSixCategoryGraph:{
       // References the SAME obligations used by maximumLive33. No second
       // allocator/ledger and no unproved phase or cross-process subtraction.
       categories:[
         {category:0,terms:memoryTerms.map(t=>t.id),reason:'Every actor bootstrap/loader/native allocator and process overlap'},
         {category:1,terms:['Worker','SQLiteParserVDBE'],reason:'Next-definition parse/VDBE may allocate before schema rejection'},
         {category:2,terms:['Worker','SQLitePagerCacheMappings','SharedMainWalShm'],reason:'Same-engine allocator, pager, WAL, mappings and COW overlap'},
         {category:3,terms:['ExternalBuffers','CatalogArena','RowDecoding','TraceWireArenas35'],reason:'Native/SQLite result and Buffer conversions, owned wire/observer copies'},
         {category:4,terms:['JSHeap','CellDecoding','DescriptorLedger35','VmaIntervals35','ObserverFinishSnapshots'],reason:'V8 rows/strings/containers, table forks and retained snapshots'},
         {category:5,terms:['ProjectionComparator','CopySerialization','PostTraceReceiptGraph','SupervisorChildAndPipes','ProviderJournalArenas'],reason:'Comparator validation/grouping, IPC, receipt and provider-intent encoding, recovery and teardown'},
       ].map(row=>({...row,producers:row.terms.map(id=>memoryTerms.find(t=>t.id===id)!),
         perInvocationMaximum:null,globalMaximum:null,allocatorAlignmentAndMetadata:null,
         simultaneousLiveBytes:null,physicalRetainersComplete:false,admissible:false})),
       calculation:maximumLive33(memoryTerms),actorGlobalMultiplicity:null,accountingComplete:false,
     },
     catalogComparatorBinding:catalogSources===undefined?null:currentComparatorBinding34(catalogSources),
    derivations:{maximumFrames:CATALOG_BOUNDS28.rows+CATALOG_BOUNDS28.projections,
      maximumCells:CATALOG_BOUNDS28.rows*8,
      simultaneousWirePayloadBytes:2*(CATALOG_BOUNDS28.bodyBytes+32),
      meaning:'Per-invocation payload-only source maxima; simultaneous global invocation count remains unknown'},
    nativeLifecycle:{source:'scratchRegistryA30.node.h#copy_progress34/cleanup30',
      registrySlots:4,copyDigestCompletion:'writtenEnd == pinned source size AND exact digest',
      journal:'fsync intent before pwrite; fsync completion before Owner acknowledgement',
      extentOwnership:'registered inode; unlink absence and directory fsync, then checked Guardian descriptor close, before release journal',
      partialCopy:'durable COPY_INTENT/COPY_PARTIAL/COPY_FAILED; unknown completion is not released',
      enospc:'recorded write errno when message channel/journal remain writable; failed journal leaves quarantine',
      uncertainClose:'CLOSE_UNCERTAIN until actual Owner fd scan and worker/child reap checks',
      abi:'private registry version 2; version 1 records refused, never reinterpreted'},
    filesystem:{source:'mapping-forensic-a34 + Guardian fstat/statx records',
      quotaGuarantee:null,copyOnWriteReservationGuarantee:null,metadataMaximum:null,
      capacityStatus:'NOT_RESERVED',release:'sole Guardian, registered objects, durable unlink intent and parent fsync'},
    preventiveReservationComplete:false,accountingComplete:false,maximumEngineBytes:null});
}

export const PHASES35=Object.freeze(['bootstrap','pin-source','register-scratch','allocate-copy',
  'copy-and-sync','catalog-reader','compare-observation','cleanup-recovery'] as const);
const LOCATIONS35:Readonly<Record<string,string>>=Object.freeze({
  Owner:'storeOwnership.node.ts#captureBytes/inspectV2A24OwnershipFixture',
  EarlyGuardian:'inspectionGuardianA27.node.c#main/quarantine_recovery',
  Tracer:'runtimeTraceA28.node.c#main/process_one30',
  TracedTasks:'runtimeTraceA28.node.c#Task/tasks',
  Worker:'catalogReaderA28.node.c#Reader/begin/next',
  BrokerRecovery:'inspectionBrokerA27.node.h#A27Message/A27Source',
  NodeV8:'runtimeClosureA28.node.ts#APPROVED_RUNTIME28',
  JSHeap:'boundedComparator.node.ts#compareBoundedV2',
  AllocatorMetadata:'catalogReaderA28.node.c#next/sqlite3_malloc64',
  ExternalBuffers:'boundedObservation.node.ts#receiver/#finish',
  SQLiteParserVDBE:'catalogReaderA28.node.c#next',
  SQLitePagerCacheMappings:'catalogReaderA28.node.c#begin/next',
  SharedMainWalShm:'storeOwnership.node.ts#captureBytes',
  CatalogArena:'catalogAcquireA28.node.ts#acquirePrivateRowBody28',
  RowDecoding:'catalogReaderA28.node.c#next',
  CellDecoding:'boundedObservation.node.ts#finish',
  ProjectionComparator:'boundedComparator.node.ts#compareBoundedV2',
  CopySerialization:'storeOwnership.node.ts#captureBytes',
  RegistryReceipt:'scratchRegistryA30.node.h#registry_save30/copy_progress34',
  RecoveryTermination:'inspectionGuardianA27.node.c#quarantine_recovery',
});
/** Cross product deliberately assumes coexistence. A phase label is not proof
 * of mutual exclusion. Unknown overhead/counts are never replaced with zero. */
export function phaseResourceMatrix35(){
  const proof=resourceProof34();
  const terms=[
    ...proof.memory.terms.map(term=>({term:term.id,maximumBytes:term.payloadBytes,
      sourceLocation:LOCATIONS35[term.id]??term.source})),
  ];
  return PHASES35.flatMap(phase=>terms.map(term=>({
    phase,term:term.term,sourceLocation:term.sourceLocation,
    allocationOrCapacitySite:term.sourceLocation,
    payloadMaximumBytes:term.maximumBytes??null,
    maximumInstanceCount:null,maximumTotalBytes:null,allocatorMetadataBytes:null,
    lifetimeStart:'conservatively bootstrap until independently proved later',
    lifetimeEnd:'confirmed process death and physical release; not inferred from phase',
    overlapsWith:'all other terms; no unproved mutual-exclusion subtraction',
    releaseProof:'not observed in this deferred qualification wave',
    peakContributionBytes:null,
    preventiveEnforcementPoint:term.term==='TraceWireArenas35'?'65535 raw bytes checked before UTF-8 decode; fixed arenas only':
      term.term==='DescriptorLedger35'?'100000 distinct descriptor generations; whole-engine gate still refuses':
      term.term==='VmaIntervals35'?'100000 trusted segments; whole-engine gate still refuses':
      'requireA22MemoryAdmission: whole-engine proof incomplete, REFUSED before catalog admission',
    unresolvedReason:'global actor/instance multiplicity, allocator overhead and overlapping lifetimes remain unproved',
  })));
}
export function diskObligationMatrix35(){
  return resourceProof34().disk.terms.map(term=>({
    ...term,sourceLocation:term.id==='RecoveryMetadata'?term.source:'scratchRegistryA30.node.h#copy_progress34/cleanup30/registry_save30',
    allocationSite:term.id==='RecoveryMetadata'?'providerJournalA432.node.h#r432_provider_store_bind/r432_checkpoint: authenticated preallocated FD pair, exact dev/inode/mount/blocks, operation permit before lock/write; not outer provider capacity':
      'inspectionAddressSpace.node.c#reserve; posix_fallocate is not an overall quota reservation',
    chargedWhile:'REGISTERED/COPY_INTENT/COPY_PARTIAL/COPY_FAILED/COPY_VERIFIED/CLOSE_UNCERTAIN/CLEANING/QUARANTINED',
    retainedAfterOwnerOrWorkerLoss:true,chargedAfterUncertainCloseOrUnlink:true,
    releaseProof:term.id==='RecoveryMetadata'?'inner metadata keeps its registered physical release proof; outer store actor custody needs authenticated terminal evidence and checked descriptor closes, while durable files remain with the control-plane owner':
      'registered identity + zero live holders + durable unlink + physical absence + parent sync',
    parentVolume:term.id==='RecoveryMetadata'?'distinct inner namespace and pre-provisioned control-plane parent/alias authority; never relabel the latter as Scratch':
      'must bind actual private Scratch ancestor; this wave creates no SQLite fixture',
    quotaAvailability:null,copyOnWriteSemantics:null,filesystemMetadataMaximum:null,
    maximumInstanceCount:null,maximumTotalBytes:null,
    preventiveEnforcementPoint:'requireDiskReservation35: incomplete whole-volume proof always refuses',
    unresolvedReason:'no proven quota/CoW/metadata bound or maximum overlapping unreleased obligations',
  }));
}
export function requireDiskReservation35():void{
  /* No caller boolean or post-hoc block count can manufacture capacity. */
  throw new Error('A35_DISK_RESERVATION_UNPROVED');
}
