/** Source-derived obligations, NOT an allocation budget or admission token.
 * No caller-supplied completion, measurement, limit or capacity can close this
 * proof. Unknown maxima/overheads/counts propagate as null, never as zero. */
import {CATALOG_BOUNDS28} from './inspectionLimitsA33.node.ts';
import {freezeData} from '../serialization.ts';
export const U2_PHASES33=Object.freeze([
  'BOOTSTRAP','LOAD','COPY','INSPECT','TRANSFER','COMPARE','RECOVER','TERMINATE',
] as const);
export type Phase33=typeof U2_PHASES33[number];
type Domain33='MEMORY'|'DISK';
export interface Obligation33 {
  id:string;domain:Domain33;actor:string;source:string;capacityOrigin:string;
  payloadBytes:number|null;maximumInstances:number|null;overheadBytes:number|null;
  start:Phase33;end:Phase33;overlapProof:string;releaseCondition:string;enforcementPoint:string;
}
const source=(name:string)=>'artifacts/rahal/lib/rawEvidence/persistence/'+name;
function term(id:string,domain:Domain33,actor:string,file:string,capacityOrigin:string,
  payloadBytes:number|null=null,maximumInstances:number|null=null):Obligation33 {
  return {id,domain,actor,source:source(file),capacityOrigin,payloadBytes,maximumInstances,
    overheadBytes:null,start:'BOOTSTRAP',end:'TERMINATE',
    overlapProof:'No all-path exclusivity/release proof; conservatively coexists in every phase',
    releaseCondition:'Physical destruction/release with all retainers reconciled; not established for full engine',
    enforcementPoint:'Unconditional requireA22MemoryAdmission refusal before materialization'};
}
export const MEMORY_OBLIGATIONS33=freezeData([
  term('Owner','MEMORY','Owner','inspectionSupervisor.node.ts','Owner bootstrap/JS/native allocations not fully bounded'),
  term('EarlyGuardian','MEMORY','Guardian','inspectionGuardianA27.node.c','Native controller plus stdio/libc/stack; source sizeof alone insufficient'),
  term('Tracer','MEMORY','tracer','runtimeTraceA28.node.c','TASKS=256; SNAPSHOT=1048576; tables/stack/libc overhead still unresolved'),
  term('TracedTasks','MEMORY','all traced tasks','runtimeTraceA28.node.c','TASKS upper bound 256; per-task runtime maximum unproved',null,256),
  term('Worker','MEMORY','Worker','catalogReaderA28.node.c','Private worker runtime plus SQLite; no whole-worker preventive proof'),
  term('BrokerRecovery','MEMORY','broker/recovery','inspectionBrokerA27.node.h','Broker/source hash stack plus durable recovery/helper allocations'),
  term('NodeV8','MEMORY','all Node actors','inspectionMemory.node.ts','Pinned runtime/source not verified against A33 executable identity'),
  term('JSHeap','MEMORY','all JS actors','catalogBinary.node.ts','Strings/object graphs, allocator metadata and retained snapshots unproved'),
  term('AllocatorMetadata','MEMORY','all actors','inspectionMemory.node.ts','No complete malloc/V8 alignment, bins or simultaneous capacity proof'),
  term('ExternalBuffers','MEMORY','Owner/Worker','boundedObservation.node.ts','Buffer/ArrayBuffer backing and retained receiver ownership'),
  term('SQLiteParserVDBE','MEMORY','Worker','catalogReaderA28.node.c','Next-definition parser/VDBE allocation precedes post-allocation rejection'),
  term('SQLitePagerCacheMappings','MEMORY','Worker','catalogReaderA28.node.c','Pager/PCache/WAL/SHM/mappings maxima not enforced by cache_size'),
  term('SharedMainWalShm','MEMORY','all mapping actors','inspectionBrokerA27.node.h','Shared artifact charge ownership, private COW and relocation closure unproved'),
  term('CatalogArena','MEMORY','Worker','catalogAcquireA28.node.ts#acquirePrivateRowBody28',
    'Buffer.allocUnsafeSlow(CATALOG_BOUNDS28.bodyBytes+32); one per invocation, global overlapping invocations UNKNOWN',
    CATALOG_BOUNDS28.bodyBytes+32),
  term('RowDecoding','MEMORY','Worker','catalogAcquireA28.node.ts#acquirePrivateRowBody28',
    'Returned chunk <= rowBytes, native-to-JS overlap remains',CATALOG_BOUNDS28.rowBytes,null),
  term('CellDecoding','MEMORY','Worker','catalogReaderA28.node.c','Per-cell payload limit; simultaneous conversions/overhead unproved',
    CATALOG_BOUNDS28.cellBytes,null),
  term('ProjectionComparator','MEMORY','Owner/Worker','boundedComparator.node.ts','Comparator static expected caches/temporary structures and decoding overlap'),
  term('CopySerialization','MEMORY','broker/Worker/Owner','catalogBinary.node.ts','Copies remain live until proved release; encoded limit is not whole-copy count'),
  term('RegistryReceipt','MEMORY','Guardian/Owner','scratchRegistryA30.node.h','A30_OBJECTS=4 plus registry/durable pending copies, libc and stack'),
  term('RecoveryTermination','MEMORY','all actors','inspectionGuardianA27.node.c','Failure, diagnostics, kill/reap, interrupted cleanup coexistence unresolved'),
] as const);
export const DISK_OBLIGATIONS33=freezeData([
  term('MAIN','DISK','Scratch','inspectionBrokerA27.node.h','Source-backed copy size is not a universal maximum'),
  term('WAL','DISK','SQLite','catalogReaderA28.node.c','File-backed lifecycle/growth maximum unproved'),
  term('SHM','DISK','SQLite','catalogReaderA28.node.c','SHM reconstruction/lifetime and physical allocation unproved'),
  term('SQLiteTemp','DISK','SQLite','catalogReaderA28.node.c','Actual parser/temp path and preventive bound unproved'),
  term('WorkerFiles','DISK','Worker','inspectionSupervisor.node.ts','All worker diagnostics/runtime artifacts not yet bounded'),
  term('Scratch','DISK','Guardian','scratchRegistryA30.node.h','Directory metadata and filesystem allocation overhead not bounded'),
  term('Registry','DISK','Guardian','scratchRegistryA30.node.h','A30Registry and pending durable replacement; block/metadata overhead unknown'),
  term('CleanupJournal','DISK','Guardian','scratchRegistryA30.node.h','Unlink intents and pending/current record coexistence until physical release'),
  term('RecoveryMetadata','DISK','broker/recovery','inspectionGuardianA27.node.c','Quarantine/marker/recovery lifetime unresolved'),
  term('OtherBoundedArtifacts','DISK','tracer/helpers','runtimeTraceA28.node.c','LOGMAX=268435456 bounds trace payload, not all artifacts/physical overhead'),
] as const);
/** Pure conservative arithmetic; exported for verification, not admission.
 * Interval endpoints are inclusive: unproved same-phase release cannot remove
 * coexistence. Duplicate IDs and invalid numbers/intervals are rejected. */
export function maximumLive33(terms:readonly Obligation33[]){
  const ids=new Set<string>(),domains=new Set(terms.map(t=>t.domain));
  if(!terms.length||domains.size!==1)throw new Error('A33_RESOURCE_DOMAIN');
  for(const t of terms){
    if(ids.has(t.id))throw new Error('A33_DUPLICATE_OBLIGATION');ids.add(t.id);
    for(const n of [t.payloadBytes,t.maximumInstances,t.overheadBytes])
      if(n!==null&&(!Number.isSafeInteger(n)||n<0))throw new Error('A33_INVALID_BOUND');
    if(t.maximumInstances===0)throw new Error('A33_ZERO_INSTANCE_PROOF_NOT_SUPPORTED');
    if(!U2_PHASES33.includes(t.start)||!U2_PHASES33.includes(t.end)||
      U2_PHASES33.indexOf(t.start)>U2_PHASES33.indexOf(t.end))throw new Error('A33_INVALID_LIFETIME');
  }
  const phases=U2_PHASES33.map((phase,index)=>{
    const live=terms.filter(t=>U2_PHASES33.indexOf(t.start)<=index&&U2_PHASES33.indexOf(t.end)>=index);
    const unknown=live.filter(t=>t.payloadBytes===null||t.maximumInstances===null||t.overheadBytes===null).map(t=>t.id);
    const exact=unknown.length?null:live.reduce((n,t)=>n+(BigInt(t.payloadBytes!)+BigInt(t.overheadBytes!))*BigInt(t.maximumInstances!),0n);
    return {phase,live:live.map(t=>t.id),unknown,bytes:exact?.toString()??null};
  });
  return freezeData({phases,maximumBytes:phases.some(p=>p.bytes===null)?null:
    phases.reduce((max,p)=>BigInt(p.bytes!)>BigInt(max)?p.bytes!:max,'0')});
}
export function resourceProof33(){
  return freezeData({
    memory:{formula:'max over phases(sum of simultaneous live obligations)',terms:MEMORY_OBLIGATIONS33,
      ...maximumLive33(MEMORY_OBLIGATIONS33)},
    disk:{formula:'MAIN+WAL+SHM+SQLiteTemp+WorkerFiles+Scratch+Registry+CleanupJournal+RecoveryMetadata+OtherBoundedArtifacts',
      terms:DISK_OBLIGATIONS33,...maximumLive33(DISK_OBLIGATIONS33),
      filesystemQualification:'UNPROVED; prior tmpfs ENOSPC evidence applies only to its exact private tmpfs fixture'},
    accountingComplete:false,capacityStatus:'NOT_RESERVED',nativeMaterialization:'REFUSED',
    applicationAdmission:'CLOSED',U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED',
  } as const);
}
