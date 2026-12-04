import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CATALOG_BOUNDS28} from './inspectionLimitsA33.node.ts';
import {CATALOG_PAYLOAD_SOURCES34,resourceProof34,READER_LIFETIMES34,
  type CatalogPayloadSources34} from './resourceProofA34.node.ts';
import {requireA22MemoryAdmission} from './inspectionMemory.node.ts';

// Read source text only. No database, native module, worker, filesystem
// allocation witness or GC experiment. These tests establish source facts.
const sources=Object.fromEntries(Object.keys(CATALOG_PAYLOAD_SOURCES34).map(file=>
  [file,readFileSync(new URL('./'+file,import.meta.url),'utf8')])) as CatalogPayloadSources34;
const proof=()=>resourceProof34(sources).catalogReaderPayload!;
const mutate=(file:keyof CatalogPayloadSources34,text:string)=>({...sources,[file]:text});
const digest=(text:string)=>createHash('sha256').update(text,'utf8').digest('hex');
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
for(const file of Object.keys(CATALOG_PAYLOAD_SOURCES34) as (keyof CatalogPayloadSources34)[]){
  test('Catalog payload binds unchanged current input '+file,()=>{
    assert.equal(digest(sources[file]),CATALOG_PAYLOAD_SOURCES34[file]);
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
