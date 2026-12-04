/** Pure exact-source review; no producer imports, actor launch or SQLite. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runtimeAllocationProof,RUNTIME_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
import {resourceProof34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import {CATALOG_PAYLOAD_SOURCES34,PROCESS_PAYLOAD_SOURCES34,READINESS_PAYLOAD_SOURCES34,
 COMPARATOR_PAYLOAD_SOURCES34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.ts';
import {CATALOG_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts';
import {runtimeSemanticInventory} from './runtime-semantic-inventory.mjs';
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const sources=()=>Object.fromEntries(Object.keys(RUNTIME_ALLOCATION_BINDINGS).map(n=>[n,fs.readFileSync(prefix+n,'utf8')]));
test('all 107 examined runtime/custody/native/loader sites bind to exact current scanner positions and hashes',()=>{
  const r=runtimeSemanticInventory();
  assert.equal(r.semanticCounts.examined,107);assert.equal(r.semanticCounts.examinedAdmissible,0);
  assert.equal(r.semanticCounts.fixedAllowlistMatches,2);
  assert.equal(r.semantic.sites.length,new Set(r.semantic.sites.map(s=>s.site)).size);
  assert.equal(r.errors.length,0);assert.equal(r.duplicates.length,0);assert.equal(r.missing.length,0);
  assert.equal(r.localReviewed,false);assert.equal(r.wholeEngineMaximum,null);
  for(const s of r.sites.filter(s=>s.semanticEvidence)){
    assert.equal(s.reviewed,false);assert.equal(s.reason,'UNREVIEWED_SITE');
    assert.equal(s.semanticEvidence.globalMaximumInstances,null);
    assert.equal(s.semanticEvidence.maximumLiveBytes,null);
    assert.equal(s.semanticEvidence.allocatorMetadataBytes,null);
    assert.equal(s.semanticEvidence.cleanupRetainers.complete,false);
  }
});
test('every bound source rejects even an appended comment instead of silently carrying the review forward',()=>{
  for(const file of Object.keys(RUNTIME_ALLOCATION_BINDINGS)){
    const input=sources();input[file]+='\n// changed source\n';
    assert.throws(()=>runtimeAllocationProof(input),/RUNTIME_ALLOCATION_STALE_SOURCE/);
  }
});
test('source accessors are refused before invoking supplied getter',()=>{
  const input=sources();let invoked=false;
  Object.defineProperty(input,'runtimeClosureA28.node.ts',{get(){invoked=true;throw Error('getter');}});
  assert.throws(()=>runtimeAllocationProof(input),/RUNTIME_ALLOCATION_SOURCE_INPUT/);assert.equal(invoked,false);
});
test('all six mandatory A22 categories remain incomplete and non-admissible',()=>{
  const proof=runtimeAllocationProof(sources());
  assert.equal(proof.categories.length,6);
  for(const c of proof.categories){assert.equal(c.coverageComplete,false);assert.equal(c.maximumBytes,null);assert.equal(c.admissible,false);}
  assert.equal(proof.maximumEngineBytes,null);assert.equal(proof.inventoryComplete,false);
});
test('whole-engine consumer includes post-trace/Supervisor/teardown resources, not just catalog payload',()=>{
  const p=resourceProof34(undefined,undefined,sources());
  assert.equal(p.runtimeSemanticAllocation.sites.length,107);
  for(const id of ['PostTraceReceiptGraph','ObserverFinishSnapshots','SupervisorChildAndPipes','TraceDescriptorKernelState']){
    const t=p.memory.terms.find(t=>t.id===id);assert.ok(t);assert.equal(t.maximumInstances,null);
    assert.equal(t.overheadBytes,null);
    for(const phase of p.memory.phases)assert.ok(phase.live.includes(id));
  }
  assert.equal(p.memory.maximumBytes,null);assert.equal(p.accountingComplete,false);
  assert.equal(p.wholeEngineSixCategoryGraph.categories.length,6);
  for(const c of p.wholeEngineSixCategoryGraph.categories){
    assert.ok(c.producers.length>0&&c.producers.every(Boolean));
    assert.equal(c.simultaneousLiveBytes,null);assert.equal(c.admissible,false);
  }
  assert.equal(p.nativeMaterialization,'REFUSED');assert.equal(p.applicationAdmission,'CLOSED');
});
test('wire payload ceilings do not claim a finite global maximum, graph size or allocator cost',()=>{
  const p=runtimeAllocationProof(sources()),a=p.sites.filter(s=>s.family.endsWith('_ARENA'));
  assert.deepEqual(a.map(s=>s.maximumPayloadBytes),[65536,65535]);
  assert.ok(a.every(s=>s.globalMaximumInstances===null&&s.alignmentBytes===null));
  const parser=p.sites.find(s=>s.producer.path.endsWith('runtimeClosureA28.node.ts')&&s.family==='PARSE');
  assert.equal(parser.maximumPayloadBytes,null);
});
test('dedicated supervisor fixture resources never become admitted production Worker evidence',()=>{
  const p=runtimeAllocationProof(sources()),s=p.sites.filter(s=>s.producer.path.endsWith('inspectionSupervisor.node.ts'));
  assert.equal(s.length,6);assert.ok(s.every(s=>s.reachability.includes('NOT admitted')));
  assert.ok(p.implicitObligations.some(x=>x.includes('outside the trace')));
});
test('real consumer binds every payload, catalog and runtime input group',()=>{
  const catalog=Object.fromEntries(Object.keys(CATALOG_ALLOCATION_BINDINGS).map(n=>[n,fs.readFileSync(prefix+n,'utf8')]));
  const payload=Object.fromEntries(Object.keys({...CATALOG_PAYLOAD_SOURCES34,...PROCESS_PAYLOAD_SOURCES34,
    ...READINESS_PAYLOAD_SOURCES34,...COMPARATOR_PAYLOAD_SOURCES34}).map(n=>[n,fs.readFileSync(prefix+n,'utf8')]));
  const proof=resourceProof34(payload,catalog,sources());
  assert.ok(proof.catalogSemanticAllocation);
  assert.equal(proof.runtimeSemanticAllocation.sites.length,107);
  assert.equal(proof.memory.maximumBytes,null);assert.equal(proof.accountingComplete,false);
  assert.throws(()=>resourceProof34({...payload,'catalogReaderA28.node.c':
    payload['catalogReaderA28.node.c']+'\n// stale payload binding'},catalog,sources()),
    /A34_CATALOG_STALE_SOURCE_HASH:catalogReaderA28/);
  catalog['privateConnectionA29.node.ts']+='\n// stale loader binding';
  assert.throws(()=>resourceProof34(payload,catalog,sources()),/CATALOG_ALLOCATION_STALE_SOURCE:privateConnectionA29/);
});
