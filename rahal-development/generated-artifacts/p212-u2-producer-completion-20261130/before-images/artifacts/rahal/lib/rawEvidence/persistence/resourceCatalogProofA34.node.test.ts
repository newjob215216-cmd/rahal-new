import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CATALOG_BOUNDS28} from './inspectionLimitsA33.node.ts';
import {CATALOG_PAYLOAD_SOURCES34,resourceProof34,READER_LIFETIMES34,
  type CatalogPayloadSources34} from './resourceProofA34.node.ts';
import {requireA22MemoryAdmission} from './inspectionMemory.node.ts';
import {PROCESS_PAYLOAD_SOURCES34,READINESS_PAYLOAD_SOURCES34,COMPARATOR_PAYLOAD_SOURCES34,historicalProcessSource34,
  historicalComparatorSource34,currentComparatorBinding34,
  type ReadinessEvidenceProof34} from './resourceCatalogProofA34.node.ts';
import {boundedReadinessEvidence24,A24_READY_BYTES,A24_READY_DEPTH,A24_READY_VISITS} from './readinessEvidenceA24.node.ts';

// Read source text only. No database, native module, worker, filesystem
// allocation witness or GC experiment. These tests establish source facts.
const sources=Object.fromEntries(Object.keys({...CATALOG_PAYLOAD_SOURCES34,...PROCESS_PAYLOAD_SOURCES34,...READINESS_PAYLOAD_SOURCES34,...COMPARATOR_PAYLOAD_SOURCES34}).map(file=>
  [file,readFileSync(new URL('./'+file,import.meta.url),'utf8')])) as CatalogPayloadSources34;
const proof=()=>resourceProof34(sources).catalogReaderPayload!;
const mutate=(file:keyof CatalogPayloadSources34,text:string)=>({...sources,[file]:text});
const digest=(text:string)=>createHash('sha256').update(text,'utf8').digest('hex');
test('Comparator compatibility binds both current files without replacing corrected production source',()=>{
  const binding=currentComparatorBinding34(sources)!;
  assert.equal(binding.bindings.length,2);
  assert.equal(binding.helperBootstrapAndAllocatorMaximum,null);
  assert.equal(binding.admission,'REFUSED');
  assert.equal(digest(historicalComparatorSource34(sources['boundedComparator.node.ts'])),
    CATALOG_PAYLOAD_SOURCES34['boundedComparator.node.ts']);
  assert.ok(sources['boundedComparator.node.ts'].includes('.map(catalogColumnAttributes)'));
});
test('Comparator compatibility rejects helper drift, omission and arbitrary comparator edits',()=>{
  for(const file of Object.keys(COMPARATOR_PAYLOAD_SOURCES34) as (keyof typeof COMPARATOR_PAYLOAD_SOURCES34)[])
    assert.throws(()=>currentComparatorBinding34(mutate(file,sources[file]+'\n')),/STALE_SOURCE_HASH/);
  assert.throws(()=>currentComparatorBinding34({...sources,'catalogColumnAttributes.node.ts':undefined}),/SOURCE_INPUT/);
  assert.throws(()=>historicalComparatorSource34(sources['boundedComparator.node.ts']+'\n'),/STALE_SOURCE_HASH/);
});
test('Comparator compatibility preserves accepted Reader/Supervisor arithmetic and exposes actual current identities',()=>{
  const p=resourceProof34(sources);
  assert.deepEqual(p.catalogComparatorBinding,currentComparatorBinding34(sources));
  const {processWorker,...accepted}=p.catalogReaderPayload!;
  assert.ok(processWorker);
  assert.equal(digest(JSON.stringify(accepted)),
    'f8edf80ca29b6eaed3ff8495396675a6e2e671be52a9617d0bc0034a8485dffb');
  assert.equal(p.accountingComplete,false);assert.equal(p.maximumEngineBytes,null);
});
for(const [symbol,key] of [['ROWMAX','rowBytes'],['CELLMAX','cellBytes'],['TOTALMAX','bodyBytes']] as const){
  test('Catalog payload source equality: '+symbol+' / '+key,()=>{
    const row=proof().consistency.find(v=>v.symbol===symbol)!;
    assert.equal(row.nativeBytes,row.tsBytes);assert.equal(row.tsBytes,CATALOG_BOUNDS28[key]);
    assert.ok(row.nativeExpression.length>0);assert.ok(row.tsExpression.length>0);
  });
}
test('Catalog payload Reader cardinality is per loaded image, not per process',()=>{
  const p=proof(),row=p.terms[0];
  assert.equal(p.perExtensionImage.readerWorkspaces,1);
  assert.equal(p.perExtensionImage.readerDefinitionsPerCombinedImage,1);
  assert.match(p.perExtensionImage.imageScope,/not a claim about arbitrary unreviewed build products/);
  assert.equal(row.maximumInstances,1);assert.equal(row.scope,'PER_EXTENSION_IMAGE_KNOWN');
  assert.equal(p.perExtensionImage.fixedRowPayloadBytes,CATALOG_BOUNDS28.rowBytes);
  assert.equal(READER_LIFETIMES34[0].maximumInstances,null);
  assert.match(READER_LIFETIMES34[0].release,/does not free image storage/);
  assert.match(row.lifetimeStart,/before claim/);assert.equal(row.physicalReleaseProved,false);
});
test('Catalog payload competing claim source guard refuses before workspace initialization',()=>{
  const c=sources['catalogReaderA28.node.c'];
  assert.match(c,/if\(atomic_flag_test_and_set_explicit\(&reader_claim405,memory_order_acquire\)\)\s*return SQLITE_BUSY;\s*Reader \*s=&reader_arena405/);
  assert.match(proof().perExtensionImage.claim,/not before static storage exists/);
  assert.throws(()=>resourceProof34(mutate('catalogReaderA28.node.c',
    c.replace('return SQLITE_BUSY;','return SQLITE_OK;'))),/STALE_SOURCE_HASH/);
});
test('Catalog payload frame relationship preserves the looser existing TypeScript guard',()=>{
  const f=proof().frame;
  assert.equal(f.nativeFrameUpperBound,f.rows+f.projections);
  assert.ok(f.nativeFrameUpperBound<=CATALOG_BOUNDS28.frames);
  assert.equal(f.tsFrameGuard,CATALOG_BOUNDS28.frames);
  assert.match(f.relationship,/not an equality/);
  assert.equal(f.wireBytes,f.bodyBytes+f.headerBytes);
});
test('Catalog payload arena derives its exact fixed allocation from the source expression',()=>{
  const p=proof(),arena=p.terms.find(t=>t.sourceSymbol==='acquirePrivateRowBody28 arena')!;
  assert.equal(arena.payloadBytes,CATALOG_BOUNDS28.bodyBytes+p.frame.headerBytes);
  assert.equal(arena.maximumInstances,1);assert.equal(arena.scope,'PER_INVOCATION_KNOWN');
  assert.equal(p.perInvocation.arenaPayloadBytes,arena.payloadBytes);
  assert.equal(arena.sourceHash,digest(sources['catalogAcquireA28.node.ts']));
});
test('Catalog payload receiver derives a maximum, not a claim that every receive is full-sized',()=>{
  const p=proof(),receiver=p.terms.find(t=>t.sourceSymbol==='BoundedV2PhysicalObservation.receiver')!;
  assert.equal(receiver.payloadBytes,p.frame.wireBytes);assert.equal(receiver.maximumInstances,1);
  assert.match(p.perInvocation.receiverActualExpression,/length = at/);
  assert.equal(p.perInvocation.offsetPayloadBytes,p.perInvocation.offsetElements*Uint32Array.BYTES_PER_ELEMENT);
  assert.equal(receiver.sourceHash,digest(sources['boundedObservation.node.ts']));
});
test('Catalog payload retains two distinct wire backing stores during receiver copy/comparison',()=>{
  const p=proof();
  assert.equal(p.perInvocation.knownFullPayloadBuffers,2);
  assert.equal(p.perInvocation.simultaneousWirePayloadMaximum,2*p.frame.wireBytes);
  assert.match(p.terms.find(t=>t.sourceSymbol==='acquirePrivateRowBody28 arena')!.releaseEvidence,/subarray retains/);
  assert.match(p.terms.find(t=>t.sourceSymbol==='BoundedV2PhysicalObservation.receiver')!.overlap,/Second distinct backing store/);
});
test('Catalog payload transient-copy and native-to-JS overlap is conservative, not measured',()=>{
  const p=proof(),copy=p.terms.find(t=>t.sourceSymbol==='send_row28')!;
  assert.equal(copy.payloadBytes,p.frame.rowBytes);assert.equal(copy.scope,'PER_ACTIVE_RESULT_KNOWN');
  assert.equal(p.perInvocation.transientAndJSConversionOverlap,'CONSERVATIVE_NOT_MEASURED');
  assert.equal(p.perInvocation.historicalChunkRetentionMaximum,null);
  assert.match(copy.releaseEvidence,/not an allocator\/OS release receipt/);
});
test('Catalog payload global image, actor and invocation multiplicity remain unknown',()=>{
  const p=proof();
  assert.equal(p.perExtensionImage.loadedImageCount,null);
  assert.equal(p.perExtensionImage.globalRowPayloadMaximum,null);
  assert.equal(p.unknown.globalImageCount,null);assert.equal(p.unknown.globalActorCount,null);
  assert.equal(p.unknown.globalInvocationCount,null);
  assert.ok(p.terms.every(t=>t.globalMaximumInstances===null));
  assert.ok(p.classification.includes('GLOBAL_MAXIMUM_UNKNOWN'));
});
test('Catalog payload allocator, Reader remainder, SQLite and kernel overheads remain unknown',()=>{
  const p=proof();
  assert.equal(p.perExtensionImage.readerStructureOtherBytes,null);
  assert.equal(p.unknown.allocatorMetadata,null);assert.equal(p.unknown.SQLiteInternal,null);
  assert.equal(p.unknown.kernelAndIPC,null);assert.ok(p.terms.every(t=>t.allocatorOverheadBytes===null));
  assert.ok(p.classification.includes('ALLOCATOR_OVERHEAD_UNKNOWN'));
});
test('Catalog payload V8/WeakMap reachability never proves physical memory release',()=>{
  const p=proof();
  assert.equal(p.unknown.V8Retention,null);assert.ok(p.terms.every(t=>t.runtimeRetentionBytes===null));
  assert.ok(p.terms.every(t=>t.physicalReleaseProved===false));
  assert.match(p.transport.wireReturn,/unknown GC/);assert.ok(p.classification.includes('RUNTIME_RETENTION_UNKNOWN'));
});
test('Catalog payload transport accounts for a separate framed receiver without a cross-actor maximum',()=>{
  const p=proof();
  assert.equal(p.transport.receiverCountPerFrame,1);
  assert.equal(p.transport.receiverPayloadMaximum,p.frame.wireBytes);
  assert.equal(p.transport.crossActorSimultaneousMaximum,null);
  assert.equal(p.transport.ipcKernelAndStreamPayloadMaximum,null);
  assert.equal(p.transport.processSupervisorOtherBuffersMaximum,null);
  assert.ok(p.transport.headerPayloadBytes>p.frame.headerBytes);
  assert.ok(p.bindings.some(b=>b.file==='workerTransformA28.node.mjs'));
  assert.ok(p.bindings.some(b=>b.file==='inspectionProtocolA24.node.ts'));
});
test('Catalog payload rejects stale source hashes, even a nonsemantic source change',()=>{
  assert.throws(()=>resourceProof34(mutate('catalogAcquireA28.node.ts',
    sources['catalogAcquireA28.node.ts']+'\n')),/STALE_SOURCE_HASH:catalogAcquireA28/);
});
test('Catalog payload rejects changed C limits and retains both conflicting values',()=>{
  const variant=sources['catalogReaderA28.node.c'].replace(/^#define ROWMAX[^\n]+/m,
    '#define ROWMAX '+(CATALOG_BOUNDS28.rowBytes+1));
  assert.notEqual(variant,sources['catalogReaderA28.node.c']);
  assert.throws(()=>resourceProof34(mutate('catalogReaderA28.node.c',variant)),error=>{
    assert.match(String(error),/LIMIT_CONFLICT:ROWMAX/);
    assert.ok(String(error).includes(String(CATALOG_BOUNDS28.rowBytes+1)));
    assert.ok(String(error).includes(String(CATALOG_BOUNDS28.rowBytes)));return true;
  });
});
test('Catalog payload rejects changed TypeScript limits without modifying imported authority',()=>{
  const variant=sources['inspectionLimitsA33.node.ts'].replace(/rowBytes:[^,]+/,
    'rowBytes:'+(CATALOG_BOUNDS28.rowBytes+1));
  assert.notEqual(variant,sources['inspectionLimitsA33.node.ts']);
  assert.throws(()=>resourceProof34(mutate('inspectionLimitsA33.node.ts',variant)),/LIMIT_CONFLICT:ROWMAX/);
});
for(const file of Object.keys(CATALOG_PAYLOAD_SOURCES34) as (keyof typeof CATALOG_PAYLOAD_SOURCES34)[]){
  test('Catalog payload binds '+(['inspectionProcessA24.node.ts','boundedComparator.node.ts'].includes(file)?
    'verified current and historical projection ':'unchanged current input ')+file,()=>{
    const current=sources[file],accepted=file==='inspectionProcessA24.node.ts'?historicalProcessSource34(current):
      file==='boundedComparator.node.ts'?historicalComparatorSource34(current):current;
    assert.equal(digest(accepted),CATALOG_PAYLOAD_SOURCES34[file]);
    if(file==='inspectionProcessA24.node.ts'){
      assert.notEqual(digest(current),CATALOG_PAYLOAD_SOURCES34[file]);
      assert.equal(digest(current),READINESS_PAYLOAD_SOURCES34[file]);
    }
    assert.throws(()=>resourceProof34(mutate(file,sources[file]+'\n')),/STALE_SOURCE_HASH/);
  });
}
test('Catalog payload missing source input fails closed',()=>{
  assert.throws(()=>resourceProof34({...sources,'boundedObservation.node.ts':undefined} as unknown as CatalogPayloadSources34),/SOURCE_INPUT/);
});
test('Catalog payload remains part of existing incomplete resource proof, never A22 admission',()=>{
  const p=resourceProof34(sources);
  assert.equal(resourceProof34().catalogReaderPayload,null);
  assert.equal(p.accountingComplete,false);assert.equal(p.memory.maximumBytes,null);
  assert.equal(p.maximumEngineBytes,null);assert.equal(p.nativeMaterialization,'REFUSED');
  assert.equal(p.catalogReaderPayload!.accountingComplete,false);
  assert.equal(p.catalogReaderPayload!.maximumEngineBytes,null);assert.ok(Object.isFrozen(p.catalogReaderPayload));
  assert.equal(p.U2,'OPEN');assert.equal(p.U3,'NOT_ACTIVATED');assert.equal(p.U4,'NOT_ACTIVATED');
  assert.throws(()=>requireA22MemoryAdmission(Number.MAX_SAFE_INTEGER),/MAXIMUM_LIVE_UNPROVED/);
});

// Additive Supervisor accounting: source text only, no launcher imports.
const supervisorProof=()=>proof().supervisorBuffers;
const supervisorFile='inspectionSupervisorA24.node.ts' as const;
const supervisorSource=sources[supervisorFile];
const destination=(symbol:string)=>supervisorProof().destinations.find(t=>t.sourceSymbol===symbol)!;
for(const [symbol,expression]of [['stdout','2097152'],['stderr','65536'],['control','262144']]){
  test('A24 Supervisor exact '+symbol+' allocation expression is source-bound',()=>{
    const t=destination(symbol);
    assert.equal(t.expression,expression);assert.equal(t.payloadBytes,Number(expression));
    assert.equal(t.sourceHash,digest(supervisorSource));assert.equal(t.maximumInstancesInScope,1);
    assert.equal(t.scope,'PER_SUPERVISOR_INVOCATION_KNOWN');
    assert.ok(supervisorSource.includes(symbol+'=Buffer.alloc('+t.expression+')'));
  });
}
test('A24 Supervisor derives combined destination payload without another resource authority',()=>{
  const p=supervisorProof();
  assert.equal(p.fixedDestinationPayloadBytes,p.destinations.reduce((n,t)=>n+t.payloadBytes,0));
  assert.equal(p.combinedWithCatalogReaderOrOtherActors,false);
  assert.equal(p.crossActorSimultaneousMaximum,null);assert.equal(p.accountingComplete,false);
});
test('A24 Supervisor digest scratch expression and reusable read loop are source-bound',()=>{
  const t=supervisorProof().sequentialDigestScratch;
  assert.equal(t.expression,'65536');assert.equal(t.payloadBytes,Number(t.expression));
  assert.equal(t.sourceSymbol,'digest(fd).b');assert.equal(t.scope,'PER_ACTIVE_DIGEST_KNOWN');
  assert.ok(supervisorSource.includes('readSync(fd,b,0,b.length,at)'));
});
test('A24 Supervisor post-execution digest can overlap destinations without a physical liveness claim',()=>{
  const p=supervisorProof(),e=p.lifetimeEvidence;
  assert.ok(e.destinationStart<e.waitStart&&e.waitStart<e.auditStart&&e.auditStart<e.postVerify&&
    e.postVerify<e.artifactLoop&&e.artifactLoop<e.returnStart);
  assert.equal(p.verifiedSimultaneousExplicitBufferPayloadBytes,
    p.fixedDestinationPayloadBytes+p.sequentialDigestScratch.payloadBytes);
  assert.equal(p.overlapBasis,'CONSERVATIVE_SOURCE_LEXICAL_OVERLAP_NOT_PHYSICALLY_MEASURED');
  assert.match(e.meaning,/Optimized liveness\/GC/);
});
test('A24 Supervisor sequential scratch does not prove previous buffers reclaimed',()=>{
  const s=supervisorProof().sequentialDigestScratch;
  assert.equal(s.maximumActiveCallsPerInvocation,1);assert.equal(s.totalCallCountPerInvocation,null);
  assert.equal(s.previousCallsRetainedPayloadMaximum,null);assert.equal(s.physicalReleaseProved,false);
});
test('A24 Supervisor has one direct spawn site, not a global actor maximum',()=>{
  const p=supervisorProof();
  assert.equal(p.directChildSpawnSitesPerInvocation,1);
  assert.match(p.spawnScope,/not descendants or global child count/);
  assert.equal(p.unknown.globalChildCount,null);
});
test('A24 Supervisor append guard rejects overflow before copying and publication',()=>{
  const p=supervisorProof().append;
  assert.ok(supervisorSource.includes(p.guard+p.write));
  assert.match(p.guard,/chunk.length>target.length-used/);
  assert.match(p.guard,/overflow=true/);assert.match(p.guard,/SIGTERM/);
  assert.match(p.guard,/return used;/);assert.match(p.finalRefusal,/!overflow/);
  assert.equal(p.incomingChunkAllocationMaximum,null);
});
test('A24 Supervisor conditional read occurs for both fault modes outside ordinary subtotal',()=>{
  const f=supervisorProof().conditionalFaultFixture;
  assert.equal(f.classification,'CONDITIONAL_FAULT_FIXTURE');
  assert.deepEqual(f.faultModes,['artifact-mutation','artifact-replacement']);
  assert.equal(f.readSiteBeforeFaultBranch,true);assert.equal(f.includedInOrdinarySubtotal,false);
  assert.match(f.lifetime,/restore closure retains original through finally/);
});
test('A24 Supervisor accepted artifact size ceiling is derived from identity guard',()=>{
  const f=supervisorProof().conditionalFaultFixture;
  assert.ok(supervisorSource.includes('s.size<='+f.acceptedArtifactSizeExpression));
  assert.equal(BigInt(f.acceptedArtifactSizeCeiling),BigInt(f.acceptedArtifactSizeExpression.slice(0,-1)));
  assert.equal(f.acceptedArtifactSizeExpression,'268435456n');
  assert.equal(f.sourceHash,digest(supervisorSource));
});
test('A24 Supervisor earlier artifact validation is not a later fault-read allocation bound',()=>{
  const f=supervisorProof().conditionalFaultFixture;
  assert.equal(f.actualReadAllocationMaximum,null);assert.equal(f.validationToReadSizeStabilityProved,false);
  assert.equal(f.otherFaultFixtureOverhead,null);assert.match(f.caveat,/uncapped readFileSync/);
});
test('A24 Supervisor rejects nonsemantic stale supervisor source',()=>{
  assert.throws(()=>resourceProof34(mutate(supervisorFile,supervisorSource+'\n')),/STALE_SOURCE_HASH/);
});
for(const symbol of ['stdout','stderr','control']){
  test('A24 Supervisor changed '+symbol+' payload fails closed',()=>{
    const t=destination(symbol),changed=supervisorSource.replace(
      symbol+'=Buffer.alloc('+t.expression+')',symbol+'=Buffer.alloc('+(t.payloadBytes+1)+')');
    assert.notEqual(changed,supervisorSource);
    assert.throws(()=>resourceProof34(mutate(supervisorFile,changed)),/STALE_SOURCE_HASH/);
  });
}
test('A24 Supervisor changed digest scratch payload fails closed',()=>{
  const t=supervisorProof().sequentialDigestScratch,changed=supervisorSource.replace(
    'b=Buffer.alloc('+t.expression+')','b=Buffer.alloc('+(t.payloadBytes+1)+')');
  assert.notEqual(changed,supervisorSource);
  assert.throws(()=>resourceProof34(mutate(supervisorFile,changed)),/STALE_SOURCE_HASH/);
});
test('A24 Supervisor changed artifact ceiling and removed append guard each fail closed',()=>{
  const f=supervisorProof().conditionalFaultFixture;
  for(const changed of [supervisorSource.replace('s.size<='+f.acceptedArtifactSizeExpression,
    's.size<='+(BigInt(f.acceptedArtifactSizeCeiling)+1n)+'n'),
    supervisorSource.replace('chunk.length>target.length-used','false')]){
    assert.notEqual(changed,supervisorSource);
    assert.throws(()=>resourceProof34(mutate(supervisorFile,changed)),/STALE_SOURCE_HASH/);
  }
});
test('A24 Supervisor stream, IPC, V8, JSON and allocator costs remain unknown',()=>{
  const p=supervisorProof(),u=p.unknown;
  for(const key of ['streamChunks','nodePipeBuffers','eventEmitterDataBuffers','jsonObjects',
    'V8StringsAndOverhead','spawnMetadata','nativeAndKernelIPC','allocatorOverhead'] as const)
    assert.equal(u[key],null);
  assert.ok(p.destinations.every(t=>t.allocatorOverheadBytes===null));
});
test('A24 Supervisor concurrent invocations and process maximum remain unknown',()=>{
  const u=supervisorProof().unknown;
  assert.equal(u.concurrentSupervisorInvocations,null);assert.equal(u.globalChildCount,null);
  assert.equal(u.totalInvocationPayloadMaximum,null);assert.equal(u.processRSSMaximum,null);
});
test('A24 Supervisor does not infer physical release from source scopes',()=>{
  const p=supervisorProof();
  assert.equal(p.physicalRelease,'NOT_PROVED');assert.equal(p.unknown.physicalRetentionAndRelease,null);
  assert.equal(p.unknown.pastDigestScratchRetention,null);
  assert.ok(p.destinations.every(t=>t.physicalReleaseProved===false));
});
test('A24 Supervisor additive section preserves every accepted Catalog Reader model field',()=>{
  const {supervisorBuffers,processWorker,...accepted}=proof();
  assert.ok(supervisorBuffers);
  assert.equal(digest(JSON.stringify(accepted)),
    '11cd9d9e8d709cecbf8cf57c7c9f43c46b8087c1e518940a17d758d970f6535e');
});
test('A24 Supervisor accounting cannot grant A22/R39 or close a gate',()=>{
  const p=resourceProof34(sources),s=p.catalogReaderPayload!.supervisorBuffers;
  assert.equal(s.accountingComplete,false);assert.equal(s.maximumEngineBytes,null);
  assert.equal(s.capacityStatus,'NOT_RESERVED');assert.equal(s.applicationAdmission,'CLOSED');
  assert.equal(p.memory.maximumBytes,null);assert.equal(p.U2,'OPEN');
  assert.equal(p.U3,'NOT_ACTIVATED');assert.equal(p.U4,'NOT_ACTIVATED');
  assert.throws(()=>requireA22MemoryAdmission(Number.MAX_SAFE_INTEGER),/MAXIMUM_LIVE_UNPROVED/);
});

// A24 process/worker source-only checks. No process/protocol module execution.
const processProof=()=>proof().processWorker!;
const processFile='inspectionProcessA24.node.ts' as const;
const processSource=historicalProcessSource34(sources[processFile]);
const processTerm=(symbol:string)=>processProof().terms.find(t=>t.sourceSymbol===symbol)!;
test('A24 Process boundedText expression and default are parsed without an actor',()=>{
  const t=processProof().textScratch;
  assert.equal(t.expression,'maximum+1');assert.equal(t.defaultExpression,'1048576');
  assert.equal(t.defaultMaximum,Number(t.defaultExpression));
  assert.equal(t.sourceHash,digest(processSource));assert.equal(t.scope,'PER_PROCESS_CALL_KNOWN');
});
test('A24 Process every maintained boundedText call site has its source maximum',()=>{
  const t=processProof().textScratch;
  assert.deepEqual(t.callSites.map(c=>[c.function,c.maximumExpression]),[
    ['group','16384'],['proc','2097152'],['proc','1048576'],['proc','65536'],['proc','65536'],['proc','4096'],
    ['install','4096'],['install','1048576'],['install','65536'],
  ]);
  assert.equal(t.callSites.filter(c=>c.usesDefault).length,1);
  for(const c of t.callSites)assert.equal(c.requestedPayload,c.maximum+1);
});
test('A24 Process active text scratch and function call counts are distinct from retained storage',()=>{
  const t=processProof().textScratch;
  assert.equal(t.maximumActiveCalls,1);
  assert.equal(t.maximumActivePayload,Math.max(...t.callSites.map(c=>c.requestedPayload)));
  assert.equal(t.callCounts.group,t.groupNames.length);
  assert.equal(t.callCounts.proc,5);assert.equal(t.callCounts.install,3+t.callCounts.group);
  assert.equal(t.physicalRetentionMaximum,null);assert.equal(t.V8StringsMaximum,null);
});
test('A24 Process worker bootstrap and supervisor post-readiness allocations have separate scopes',()=>{
  const t=processProof().textScratch,c=t.callCounts;
  assert.equal(c.workerInstall,12);assert.equal(c.supervisorInstall,12);
  assert.equal(c.postReadinessProcInvocations,2);assert.equal(c.postReadinessGroupInvocations,3);
  assert.equal(c.postReadinessTextCalls,2*c.proc+3*c.group);
  assert.equal(c.postReadinessTextCalls,37);assert.equal(c.supervisorReviewedPath,49);
  assert.equal(t.roles.worker.maximumActivePayload,1048577);
  assert.equal(t.roles.supervisor.maximumActivePayload,2097153);
  assert.match(t.roles.postReadinessAllocationRole,/INTERNAL_SUPERVISOR even for proc\(child.pid\)/);
});
test('A24 Process pagemap and conditional kpagecgroup entries have separate eight-byte stores',()=>{
  const a=processTerm('proc pagemap entry'),b=processTerm('proc kpagecgroup entry');
  assert.equal(a.payloadBytes,8);assert.equal(b.payloadBytes,8);
  assert.equal(a.role,'INTERNAL_SUPERVISOR');assert.match(b.scope,/CONDITIONAL/);
  assert.equal(processProof().roleSubtotals.internalSupervisor.postReadinessProcPagePairBytes,
    Number(a.payloadBytes)+Number(b.payloadBytes));
});
test('A24 Process SHM header is retained-A24-only and removed in the integrated A29 route',()=>{
  const t=processTerm('retained A24 SHM header');
  assert.equal(t.payloadBytes,96);assert.equal(t.role,'RETAINED_A24_WORKER');
  assert.equal(processProof().capture.integratedA28A29.ordinarySHMHeaderRemovedInA29,true);
});
test('A24 Process readiness prefix is four bytes, not the evidence allocation',()=>{
  assert.equal(processTerm('readiness prefix').payloadBytes,4);
  assert.equal(processTerm('Worker evidence').payloadBytes,null);
});
test('A24 Process internal supervisor stderr and readyBytes are source-derived',()=>{
  assert.equal(processTerm('stderr destination').payloadBytes,16384);
  assert.equal(processTerm('readyBytes destination').payloadBytes,65540);
  assert.equal(processProof().roleSubtotals.internalSupervisor.fixedDestinationsAndPrivateHeaderBytes,82116);
});
test('A24 Process protocol headers share a dimension but belong to distinct role allocations',()=>{
  const p=processProof(),sender=processTerm('a24Header h'),receiver=processTerm('A24FrameReceiver.#header');
  assert.equal(sender.payloadBytes,proof().transport.headerPayloadBytes);
  assert.equal(receiver.payloadBytes,sender.payloadBytes);assert.equal(sender.payloadBytes,192);
  assert.notEqual(sender.role,receiver.role);
  assert.equal(p.deduplication.senderAndPrivateReceiverHeadersAreDistinct,true);
  assert.equal(processTerm('digest hex conversion').payloadBytes,32);
  assert.equal(processTerm('identity.nonce hex conversion').payloadBytes,32);
});
test('A24 Process envelope minimum equals its source whole-BLOB limit without encoding a fixture',()=>{
  const e=processProof().envelope;
  assert.equal(e.maximumPayload,e.limits[0]);assert.equal(e.maximumPayload,262144);
  assert.equal(e.metadataFieldCount,2);
  assert.ok(e.metadataContributionLowerBound>e.maximumPayload);
  assert.equal(e.sourceHash,digest(sources['inspectionEnvelopeA24.node.ts']!));
});
test('A24 Process preflight and capture preserve before-call versus post-allocation validation',()=>{
  const c=processProof().capture.retainedA24,o=c.ordering;
  assert.ok(o.preflight<o.lengthCheck&&o.lengthCheck<o.captureCall&&o.captureCall<o.captureCheck);
  assert.equal(c.validatedPayloadMaximum,processProof().envelope.maximumPayload);
  assert.equal(c.preflightResultAllocationMaximum,null);assert.equal(c.preflightReadMinimumBytes,8);
  assert.ok(processSource.includes(c.preflightExpression));assert.ok(processSource.includes(c.captureExpression));
  assert.equal(c.nativeAndBindingBackingMaximum,null);assert.equal(c.capturedLengthCheckAfterAllocation,true);
});
test('A24 Process evidence Buffer allocation precedes its acceptance guard',()=>{
  const e=processProof().evidence;
  assert.ok(processSource.includes('const evidence='+e.allocationExpression+';'));
  assert.ok(e.allocationOffset<e.guardOffset);assert.equal(e.acceptedWireLengthMaximum,65536);
  assert.equal(e.requestedAllocationMaximum,null);assert.equal(e.serializedJSONMaximum,null);
  assert.equal(e.classification,'POST_ALLOCATION_VALIDATION_NOT_ALLOCATION_ADMISSION');
});
test('A24 Process rejects stale Process source text',()=>{
  assert.throws(()=>resourceProof34(mutate(processFile,processSource+'\n')),/STALE_SOURCE_HASH/);
});
for(const [before,after]of [
  ['maximum=1048576','maximum=1048577'],['`${base}/smaps`,2097152','`${base}/smaps`,2097153'],
  ['entry=Buffer.alloc(8)','entry=Buffer.alloc(9)'],['header=Buffer.alloc(96)','header=Buffer.alloc(97)'],
  ['prefix=Buffer.alloc(4)','prefix=Buffer.alloc(5)'],['stderr=Buffer.alloc(16384)','stderr=Buffer.alloc(16385)'],
  ['readyBytes=Buffer.alloc(65540)','readyBytes=Buffer.alloc(65541)'],['evidence.length<=65536','evidence.length<=65537'],
]){
  test('A24 Process changed source dimension refuses: '+before,()=>{
    const changed=processSource.replace(before,after);assert.notEqual(changed,processSource);
    assert.throws(()=>resourceProof34(mutate(processFile,changed)),/STALE_SOURCE_HASH/);
  });
}
test('A24 Process separates external launcher and all cross-process quantities',()=>{
  const p=processProof();
  assert.equal(p.roleSubtotals.externalLauncher.identityReference,'catalogReaderPayload.supervisorBuffers');
  assert.equal(p.roleSubtotals.externalLauncher.countedAgain,false);
  assert.equal(p.roleSubtotals.crossProcess.simultaneousMaximum,null);
  assert.equal(p.roleSubtotals.crossProcess.globalActorCount,null);
  assert.equal(p.roleSubtotals.worker.totalInvocationMaximum,null);
  assert.equal(p.roleSubtotals.internalSupervisor.totalInvocationMaximum,null);
});
test('A24 Process references the existing Reader arena and distinct transport receiver without duplication',()=>{
  const d=processProof().deduplication,c=processProof().capture.integratedA28A29;
  assert.equal(c.countedAgain,false);assert.equal(c.alternativeToRetainedA24,true);
  assert.equal(c.identityReference,d.readerArena.identityReference);
  assert.equal(d.transportReceiver.countedAgain,false);
  assert.equal(d.transportReceiver.notSameAsWorkerLocalReceiver,true);
  assert.equal(d.transportReceiver.identityReference,'catalogReaderPayload.transport.receiverPayloadMaximum');
});
test('A24 Process role subtotals do not mix bootstrap and later frame phases',()=>{
  const p=processProof(),w=p.roleSubtotals.worker,s=p.roleSubtotals.internalSupervisor;
  assert.equal(w.notSummedWithBootstrap,true);assert.equal(w.selectedHeaderPhasePayloadBytes,260);
  assert.equal(s.fixedPlusPostReadinessActiveScratchBytes,
    s.fixedDestinationsAndPrivateHeaderBytes+p.textScratch.maximumActivePayload);
  assert.equal(s.fixedPlusValidationMagicBytes,s.fixedDestinationsAndPrivateHeaderBytes+s.receiverValidationMagicBytes);
  assert.equal(s.receiverValidationMagicBytes,8);
  const magic=processTerm('receiver validation magic');
  assert.equal(magic.payloadBytes,s.receiverValidationMagicBytes);
  assert.equal(magic.sourceHash,digest(sources['boundedObservation.node.ts']));
  assert.equal(p.transport.workerWaitBeforeFrame,true);assert.equal(p.transport.readinessAckAfterAttribution,true);
  assert.equal(p.transport.newFullPayloadCopies,0);assert.equal(p.transport.writeChunkMaximum,65536);
});
test('A24 Process inventories all direct Buffer sites and byte-array message conversions',()=>{
  const p=processProof();
  assert.equal(p.allocationInventory.processSites,11);assert.equal(p.allocationInventory.protocolSites,4);
  assert.equal(p.allocationInventory.allReviewedDirectSitesAccounted,true);
  assert.equal(p.byteArrayConversions.length,3);
  assert.ok(p.byteArrayConversions.every(t=>t.payloadBytes===1&&t.physicalReleaseProved===false));
});
test('A24 Process conditional probes and module-initialization costs are not ordinary budgets',()=>{
  const p=processProof();
  assert.equal(p.conditionalProbes.executed,false);assert.equal(p.conditionalProbes.totalPayloadMaximum,null);
  assert.ok(p.conditionalProbes.sites.length>0);
  assert.ok(p.conditionalProbes.sites.some(s=>s.maximumPayload===p.envelope.maximumPayload));
  assert.equal(p.moduleInitialization.envelopeFixtureDerivationMaximum,null);
});
test('A24 Process V8, SQLite, IPC, concurrent actors and release remain unknown',()=>{
  const p=processProof();
  assert.ok(Object.values(p.unknown).every(v=>v===null));
  assert.equal(p.physicalRelease,'NOT_PROVED');
  assert.ok(p.terms.every(t=>t.allocatorOverheadBytes===null&&t.retainedPreviousInstancesMaximum===null&&
    t.physicalReleaseProved===false));
});
for(const file of Object.keys(PROCESS_PAYLOAD_SOURCES34) as (keyof typeof PROCESS_PAYLOAD_SOURCES34)[]){
  test('A24 Process new source binding refuses drift: '+file,()=>{
    assert.equal(digest(sources[file]!),PROCESS_PAYLOAD_SOURCES34[file]);
    assert.throws(()=>resourceProof34(mutate(file,sources[file]+'\n')),/STALE_SOURCE_HASH/);
  });
}
test('A24 Process legacy source callers stay unbound, partial new bindings refuse',()=>{
  const legacy=Object.fromEntries(Object.entries(sources).filter(([file])=>!(file in PROCESS_PAYLOAD_SOURCES34))) as CatalogPayloadSources34;
  delete (legacy as Record<string,unknown>)['readinessEvidenceA24.node.ts'];
  (legacy as Record<string,string>)[processFile]=processSource;
  assert.equal(resourceProof34(legacy).catalogReaderPayload!.processWorker,null);
  assert.throws(()=>resourceProof34({...legacy,'inspectionEnvelopeA24.node.ts':sources['inspectionEnvelopeA24.node.ts']}),/SOURCE_INPUT/);
});
test('A24 Process preserves the entire accepted Reader and Supervisor model',()=>{
  const {processWorker,...accepted}=proof();assert.ok(processWorker);
  assert.equal(digest(JSON.stringify(accepted)),
    'f8edf80ca29b6eaed3ff8495396675a6e2e671be52a9617d0bc0034a8485dffb');
});
test('A24 Process cannot admit A22, reserve R39 or close U2',()=>{
  const p=processProof(),whole=resourceProof34(sources);
  assert.equal(p.accountingComplete,false);assert.equal(p.maximumEngineBytes,null);
  assert.equal(p.capacityStatus,'NOT_RESERVED');assert.equal(p.nativeMaterialization,'REFUSED');
  assert.equal(p.applicationAdmission,'CLOSED');assert.equal(whole.memory.maximumBytes,null);
  assert.equal(whole.U2,'OPEN');assert.equal(whole.U3,'NOT_ACTIVATED');assert.equal(whole.U4,'NOT_ACTIVATED');
  assert.throws(()=>requireA22MemoryAdmission(Number.MAX_SAFE_INTEGER),/MAXIMUM_LIVE_UNPROVED/);
});

// Pure serializer tests. No retained Process/Envelope/SQLite module is imported.
const legacyJSON=(v:unknown)=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x);
const readiness=(v:unknown)=>boundedReadinessEvidence24(v).toString('utf8');
const ordinaryEvidence=()=>({
  workerBootstrap:{role:'worker',pid:123,membership:'0::/fixture',effective:{'memory.max':'536870912\n',
    'memory.swap.max':'0\n'},maps:'fixture maps\n',before:'fixture status\n',
    address:{baseline:123n,headroom:268435456n,ceiling:268435579n,soft:268435579n,hard:268435579n,after:123n}},
  sqliteIdentity:Object.assign(Object.create(null),{version:'3.54.0',sourceId:'fixture-source-identity'}),
  shm:{bytes:32768,device:1,inode:2,header:'00',walFrames:1},
  closedStatementsAndDatabase:true,probes:undefined,boundary:undefined,
});
const readinessProof=()=>{
  const p=processProof();assert.ok('readinessEvidence'in p);return p.readinessEvidence as ReadinessEvidenceProof34;
};
test('A24 Readiness ordinary Worker evidence matches the retained JSON contract',()=>{
  const v=ordinaryEvidence();assert.equal(readiness(v),legacyJSON(v));
  assert.deepEqual(JSON.parse(readiness(v)),JSON.parse(legacyJSON(v)));
});
test('A24 Readiness exact maximum UTF-8 message is accepted without truncation',()=>{
  const v='x'.repeat(A24_READY_BYTES-2),b=boundedReadinessEvidence24(v);
  assert.equal(b.byteLength,A24_READY_BYTES);assert.equal(b.buffer.byteLength,A24_READY_BYTES);
  assert.equal(b.toString(),legacyJSON(v));
});
test('A24 Readiness one byte beyond the maximum is refused',()=>{
  assert.throws(()=>boundedReadinessEvidence24('x'.repeat(A24_READY_BYTES-1)),/A24_READY_BOUND/);
});
test('A24 Readiness all control characters preserve JSON escapes',()=>{
  const v=Array.from({length:32},(_,i)=>String.fromCharCode(i)).join('');
  assert.equal(readiness(v),legacyJSON(v));
});
test('A24 Readiness quotes and backslashes are escaped in keys and values',()=>{
  const v={'"\\':'"\\/\b\t\n\f\r'};assert.equal(readiness(v),legacyJSON(v));
});
test('A24 Readiness multibyte UTF-8 and line separators match native JSON',()=>{
  const v='Türkçe Ελληνικά 日本語 \u2028\u2029';
  assert.equal(readiness(v),legacyJSON(v));
  assert.equal(boundedReadinessEvidence24(v).length,Buffer.byteLength(legacyJSON(v)));
});
test('A24 Readiness valid surrogate pairs use four UTF-8 bytes',()=>{
  const v='\ud83d\ude00\ud800\udc00\udbff\udfff';assert.equal(readiness(v),legacyJSON(v));
});
test('A24 Readiness lone high and low surrogates preserve well-formed JSON',()=>{
  for(const v of ['\ud800','\udfff','x\ud800y','\ud800\ud800\udc00\udfff'])
    assert.equal(readiness(v),legacyJSON(v));
});
test('A24 Readiness every UTF-16 code unit matches native escaping and UTF-8',()=>{
  for(let start=0;start<65536;start+=256){
    const v=Array.from({length:256},(_,i)=>String.fromCharCode(start+i)).join('');
    assert.equal(readiness(v),legacyJSON(v));
  }
});
test('A24 Readiness BigInt replacer produces identical decimal strings',()=>{
  for(const v of [0n,1n,-1n,2n**64n-1n,-(2n**128n),{n:123n,array:[-456n]}])
    assert.equal(readiness(v),legacyJSON(v));
});
test('A24 Readiness BigInt conversion is bounded before decimal allocation',()=>{
  const exact=10n**BigInt(A24_READY_BYTES-3);
  assert.equal(readiness(exact).length,A24_READY_BYTES);
  assert.throws(()=>boundedReadinessEvidence24(exact*10n),/A24_READY_BOUND/);
  assert.equal(readiness(-(10n**3n)),legacyJSON(-1000n));
});
test('A24 Readiness undefined object properties are omitted, not emitted as null',()=>{
  const v={a:undefined,b:null,c:{d:undefined,e:true}};assert.equal(readiness(v),legacyJSON(v));
});
test('A24 Readiness undefined and sparse array entries become null',()=>{
  const v=[undefined,,null,[undefined]];assert.equal(readiness(v),legacyJSON(v));
});
test('A24 Readiness nonfinite numbers and negative zero match JSON semantics',()=>{
  const v=[NaN,Infinity,-Infinity,-0,Number.MAX_VALUE,Number.MIN_VALUE,1e20,1e-7];
  assert.equal(readiness(v),legacyJSON(v));
});
test('A24 Readiness cyclic graphs refuse but shared noncyclic references remain valid',()=>{
  const v:Record<string,unknown>={};v.self=v;
  assert.throws(()=>boundedReadinessEvidence24(v),/A24_READY_CYCLE/);
  const shared={n:1};assert.equal(readiness([shared,shared]),legacyJSON([shared,shared]));
});
test('A24 Readiness excessive nesting refuses at the fixed ancestor-slot boundary',()=>{
  let v:unknown=1;for(let i=0;i<A24_READY_DEPTH;i++)v=[v];
  assert.equal(readiness(v),legacyJSON(v));
  assert.throws(()=>boundedReadinessEvidence24([v]),/A24_READY_DEPTH/);
});
test('A24 Readiness unexpected object and array prototypes are rejected',()=>{
  for(const v of [new Date(),new Map(),Object.create({}),Object.setPrototypeOf([],null),new Number(1)])
    assert.throws(()=>boundedReadinessEvidence24(v),/A24_READY_PROTOTYPE/);
  assert.equal(readiness(Object.assign(Object.create(null),{a:1})), '{"a":1}');
});
test('A24 Readiness functions and symbol values are rejected without callbacks',()=>{
  for(const v of [()=>1,Symbol('x'),{n:()=>1},{n:Symbol('x')},[()=>1],[Symbol('x')]])
    assert.throws(()=>boundedReadinessEvidence24(v),/A24_READY_TYPE/);
  const v={a:1,[Symbol('ignored JSON key')]:2};assert.equal(readiness(v),legacyJSON(v));
});
test('A24 Readiness proxy, getter and toJSON callbacks are never invoked',()=>{
  let calls=0;
  const proxy=new Proxy({},{getPrototypeOf(){calls++;return Object.prototype;},ownKeys(){calls++;return [];}});
  assert.throws(()=>boundedReadinessEvidence24(proxy),/A24_READY_PROXY/);
  const getter=Object.defineProperty({},'a',{enumerable:true,get(){calls++;return 1;}});
  assert.throws(()=>boundedReadinessEvidence24(getter),/A24_READY_ACCESSOR/);
  const custom={toJSON(){calls++;return 1;}};
  assert.throws(()=>boundedReadinessEvidence24(custom),/A24_READY_TO_JSON/);assert.equal(calls,0);
});
test('A24 Readiness traversal budget includes omitted undefined properties',()=>{
  const v:Record<string,undefined>={};for(let i=0;i<A24_READY_VISITS;i++)v['p'+i]=undefined;
  assert.throws(()=>boundedReadinessEvidence24(v),/A24_READY_VISITS/);
});
test('A24 Readiness oversized input never invokes whole-message JSON.stringify',()=>{
  const saved=JSON.stringify;let calls=0;
  JSON.stringify=((...args:unknown[])=>{calls++;return Reflect.apply(saved,JSON,args);}) as typeof JSON.stringify;
  try{assert.throws(()=>boundedReadinessEvidence24({data:'x'.repeat(A24_READY_BYTES)}),/A24_READY_BOUND/);}
  finally{JSON.stringify=saved;}
  assert.equal(calls,0);
});
test('A24 Readiness oversized input allocates only the fixed Buffer and no caller copy',()=>{
  const saved=Buffer.alloc,from=Buffer.from,sizes:number[]=[];let copies=0;
  Buffer.alloc=((n:number,...args:unknown[])=>{sizes.push(n);return Reflect.apply(saved,Buffer,[n,...args]);}) as typeof Buffer.alloc;
  Buffer.from=((...args:unknown[])=>{copies++;return Reflect.apply(from,Buffer,args);}) as typeof Buffer.from;
  try{assert.throws(()=>Buffer.from(boundedReadinessEvidence24('x'.repeat(A24_READY_BYTES))),/A24_READY_BOUND/);}
  finally{Buffer.alloc=saved;Buffer.from=from;}
  assert.deepEqual(sizes,[A24_READY_BYTES]);assert.equal(copies,0);
});
test('A24 Readiness escaped and multibyte overflows are refused before a write can exceed capacity',()=>{
  for(const v of ['\0'.repeat(11000),'界'.repeat(22000),'😀'.repeat(17000)])
    assert.throws(()=>boundedReadinessEvidence24(v),/A24_READY_BOUND/);
});
test('A24 Readiness conditional evidence preserves values but construction remains unknown',()=>{
  const v={...ordinaryEvidence(),probes:{protocol:[{position:0,result:'REFUSED'}],nativeCap:[{size:262144n}]},
    boundary:{attempted:123n,refused:true}};
  assert.equal(readiness(v),legacyJSON(v));const p=readinessProof();
  assert.equal(p.conditionalProbes.constructionMaximum,null);assert.equal(p.conditionalProbes.lifetimeMaximum,null);
});
test('A24 Readiness integrated admission fields survive both actual source transforms',async()=>{
  const modulePath='./workerTransformA29.node.mjs';
  const {integratedWorkerSource29}=await import(modulePath);
  const root=new URL('.',import.meta.url).pathname;
  for(const version of ['a29','a30']){
    const text=integratedWorkerSource29(root,version,'a'.repeat(64));
    assert.ok(text.includes("import { boundedReadinessEvidence24 }"));
    assert.ok(text.indexOf('const json=boundedReadinessEvidence24;')<text.indexOf('const evidence=Buffer.from(json('));
    for(const key of ['inspectionAdmission29,nativeRowReader29:',"connectionProfile:'READONLY_MAIN_ATTACH_ZERO'",'extensionSha256})'])
      assert.ok(text.includes(key));
  }
  const v={...ordinaryEvidence(),inspectionAdmission29:{capacityStatus:'NOT_RESERVED',accountingComplete:false},
    nativeRowReader29:'A29_INTEGRATED_ROW_READER',connectionProfile:'READONLY_MAIN_ATTACH_ZERO',extensionSha256:'a'.repeat(64)};
  assert.equal(readiness(v),legacyJSON(v));
});
test('A24 Readiness source pin and exact compatibility projection refuse drift',()=>{
  assert.equal(digest(processSource),CATALOG_PAYLOAD_SOURCES34[processFile]);
  for(const file of Object.keys(READINESS_PAYLOAD_SOURCES34) as (keyof typeof READINESS_PAYLOAD_SOURCES34)[]){
    assert.equal(digest(sources[file]!),READINESS_PAYLOAD_SOURCES34[file]);
    assert.throws(()=>resourceProof34(mutate(file,sources[file]+'\n')),/STALE_SOURCE_HASH/);
  }
});
test('A24 Readiness fixed destinations, primitive text and retention domains stay separate',()=>{
  const p=readinessProof();
  assert.equal(p.maximumAcceptedUTF8Bytes,A24_READY_BYTES);
  assert.equal(p.simultaneousSelectedBufferPayload,2*A24_READY_BYTES);
  assert.equal(p.maximumWholeMessageJSONStringUTF16Units,0);assert.equal(p.wholeMessageJSONStringifyCalled,false);
  assert.equal(p.scratch.ancestorReferenceSlots,A24_READY_DEPTH);
  assert.equal(p.scratch.V8EnumerationMetadataBytes,null);assert.equal(p.wholeWorkerMaximum,null);
  assert.equal(p.accountingComplete,false);assert.equal(p.capacityStatus,'NOT_RESERVED');
  assert.throws(()=>requireA22MemoryAdmission(Number.MAX_SAFE_INTEGER),/MAXIMUM_LIVE_UNPROVED/);
});
test('A24 Readiness preserves all accepted Reader Supervisor and Process model fields',()=>{
  const preserved=JSON.parse(JSON.stringify(proof()));
  delete preserved.processWorker.readinessEvidence;
  // The campaign added native provider/retainer inventory terms, not Reader
  // payload changes. Verify the CURRENT policy pins first; normalize ONLY
  // those three identity fields for comparison with the Owner-recorded live
  // descendant. The former d635d132c77b0cd28146e3757f947dbb146060aec0cb4983031ba3db93450c4a
  // pin predates that descendant; its failed receipt and before-image remain
  // historical evidence, not an instruction to revert newer Reader source.
  const policy=[...preserved.bindings,...preserved.processWorker.bindings]
    .filter((b:{file:string})=>b.file==='sourcePolicyA40.node.h');
  assert.equal(policy.length,2);
  for(const binding of policy)
    assert.equal(binding.sha256,CATALOG_PAYLOAD_SOURCES34['sourcePolicyA40.node.h']);
  assert.equal(preserved.nativePolicy.sourceHash,CATALOG_PAYLOAD_SOURCES34['sourcePolicyA40.node.h']);
  const historicalPolicy='c03f27fc75473c7c42364977386393207648ff2314edd2b863e59c437a92bc6e';
  for(const binding of policy)binding.sha256=historicalPolicy;
  preserved.nativePolicy.sourceHash=historicalPolicy;
  assert.equal(digest(JSON.stringify(preserved)),
    'e52ade4d96b6b0d8a9ca40046b0dda58156809e1b0dd91840025da0e585efbda');
});
