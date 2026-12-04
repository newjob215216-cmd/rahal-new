/** Pure observers plus disposable ordinary receipt files; no SQLite/actors. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {RuntimeObserverBudget,TRACE_OBSERVER_LIMITS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
import {MappingEvidence33,DescriptorEvidence35} from '../../artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts';
import {CausalTransportEvidence39} from '../../artifacts/rahal/lib/rawEvidence/persistence/causalTransportA39.node.ts';
import {RuntimeEvidence40} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeEvidenceA40.node.ts';
import {readRuntimeReceipt,writeRuntimeReceipt,encodeRuntimeReceipt} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptIO.node.ts';
import {emitRuntimeReceipt29} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptA29.node.ts';
import {allocationReachability} from './allocation-reachability.mjs';
// Explicit TEST policy only. These values grant no production/provider authority.
const policy={
 raw:{maxDepth:32,maxNodes:10000,maxEncodedObservationBytes:100000,maxArrayLength:1000,maxObjectEntries:1000},
 parser:{maxBytes:4096,maxDepth:32,maxTokens:10000,maxContainerEntries:1000,maxStringCodeUnits:4096},
 maxActiveSessions:32,maxStreamsPerSession:16,maxStreams:256,maxCoordinatorInFlight:8,maxPendingOperations:8,maxPendingBytes:800000,
 maxPreparedRecords:256,maxPreparedBytes:8000000,maxPublishedRecords:1024,maxPublishedBytes:16000000,
 maxSessionRecords:512,maxSessionBytes:12000000,maxAccountRecords:1024,maxAccountBytes:16000000,
 maxRepositoryRecords:1024,maxRepositoryBytes:16000000,recoveryPageSize:2,maxRecoveryConcurrency:1,
 operationBudgetMs:5000,drainBudgetMs:1000,recoveryBudgetMs:10000,maxMetadataRows:2048,maxWalBytes:33554432,maxDatabaseBytes:67108864,
 maxInspectionSnapshotBytes:4194304,maxInspectionScratchBytes:8388608,maxInspectionSnapshots:1,maxInspectionProcesses:1,
 maxInspectionOutputBytes:4096,maxInspectionBufferBytes:64,inspectionCopyChunkBytes:16,inspectionScratchAllowanceBytes:65536,
 inspectionLockWaitMs:100,inspectionBudgetMs:20000,inspectionLeaseBudgetMs:30000,
};
for(const Class of [MappingEvidence33,DescriptorEvidence35,CausalTransportEvidence39,RuntimeEvidence40]){
  test(Class.name+' direct calls cannot bypass count/bytes/private mutation boundaries',()=>{
    const o=new Class({events:2,bytes:100,eventBytes:60});
    o.observe({event:'noise'});o.observe({event:'noise'});
    assert.throws(()=>o.observe({event:'noise'}),/RUNTIME_OBSERVER_EVENT_LIMIT/);
    assert.equal(o.observeOwned,undefined);assert.equal(o.finishSnapshot,undefined);
    const a=o.finish();assert.strictEqual(o.finish(),a);assert.ok(Object.isFrozen(a));
    assert.equal(a.observerAccounting.events,2);assert.equal(a.observerAccounting.physicalReleaseProved,false);
    o.close();assert.throws(()=>o.observe({event:'noise'}),/RUNTIME_OBSERVER/);
    assert.throws(()=>o.finish(),/RUNTIME_OBSERVER_CLOSED/);
  });
  test(Class.name+' getter/proxy/oversize inputs are refused before retained state growth',()=>{
    const o=new Class({events:2,bytes:100,eventBytes:60});let calls=0;
    const event={get event(){calls++;return 'noise';}};
    assert.throws(()=>o.observe(event),/ACCESSOR/);assert.equal(calls,0);
    assert.throws(()=>o.observe(new Proxy({event:'noise'},{})),/PROXY/);
    assert.throws(()=>o.observe({event:'noise',data:'x'.repeat(100)}),/BYTE_LIMIT/);
    assert.equal(o.finish().observerAccounting.events,0);
  });
}
test('observer inputs are privately copied and returned snapshots cannot mutate retained event authority',()=>{
  const o=new CausalTransportEvidence39();
  const e={event:'a39-inherited-fd-root',fd:7,generation:9};
  o.observe(e);const first=o.finish();e.generation=99;
  assert.equal(first.inheritedRoots[0].generation,9);
  assert.throws(()=>{first.inheritedRoots[0].generation=100;},TypeError);
  o.observe({event:'a39-inherited-fd-root',fd:8,generation:10});
  assert.equal(first.inheritedRoots.length,1);assert.equal(o.finish().inheritedRoots.length,2);
});
test('snapshot revisions are bounded and closed observer never reports physical release',()=>{
  const b=new RuntimeObserverBudget({events:2,bytes:100,eventBytes:60});
  b.snapshot(()=>({n:0}));b.capture({event:'noise'});b.snapshot(()=>({n:1}));b.capture({event:'noise'});
  let builds=0;assert.throws(()=>b.snapshot(()=>{builds++;return {};}),/SNAPSHOT_LIMIT/);
  assert.equal(builds,0);b.close();assert.equal(b.accounting().physicalReleaseProved,false);
  assert.throws(()=>new RuntimeObserverBudget({...TRACE_OBSERVER_LIMITS,events:100001}),/LIMITS/);
});
test('fork segment overflow refuses before copying or mutating the source ledger',()=>{
  const o=new MappingEvidence33();
  o.segments=Array.from({length:100000},()=>({mmspace:1}));
  assert.throws(()=>o.observe({event:'mmspace-lineage',parentMM:1,mmspace:2,flags:0}),/A34_LIVE_MAPPING_SEGMENT_BOUND/);
  assert.equal(o.segments.length,100000);
});
test('exec retained bindings consume generation history before a new table can exist',()=>{
  const o=new DescriptorEvidence35();
  o.generations=new Map(Array.from({length:100000},(_,i)=>['1:'+i,1]));
  o.tables.set(1,new Map([[7,{generation:1,origin:'fixture',cloexec:false}]]));
  assert.throws(()=>o.observe({event:'exec-resource-lineage',tid:1,oldTable:1,fdtable:2}),/A35_DESCRIPTOR_LEDGER_BOUND/);
  assert.equal(o.tables.has(2),false);assert.equal(o.generations.size,100000);
});
function files(body){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rahal-receipt-'));
  try{return body(dir);}finally{fs.rmSync(dir,{recursive:true,force:true});}
}
test('no approved receipt policy refuses actual caller and I/O APIs before file effects',()=>files(dir=>{
  assert.throws(()=>emitRuntimeReceipt29('/missing/trace','/missing/owner',path.join(dir,'out'),'INSPECTION'),/APPROVED_POLICY_REQUIRED/);
  assert.throws(()=>readRuntimeReceipt('/missing/file'),/APPROVED_POLICY_REQUIRED/);
  assert.throws(()=>writeRuntimeReceipt(path.join(dir,'out'),{}),/APPROVED_POLICY_REQUIRED/);
  assert.deepEqual(fs.readdirSync(dir),[]);
}));
test('receipt input is bounded before decode/parse and duplicate members never bypass existing parser',()=>files(dir=>{
  const file=path.join(dir,'owner');
  fs.writeFileSync(file,'{"ok":true}');assert.equal(readRuntimeReceipt(file,policy).ok,true);
  fs.writeFileSync(file,'{"a":1,"a":2}');assert.throws(()=>readRuntimeReceipt(file,policy),/JSON_DUPLICATE_MEMBER/);
  fs.writeFileSync(file,Buffer.alloc(65,32));assert.throws(()=>readRuntimeReceipt(file,policy),/INPUT_BOUND/);
  fs.unlinkSync(file);fs.symlinkSync('/missing',file);assert.throws(()=>readRuntimeReceipt(file,policy));
}));
test('receipt output streams fixed chunks with Unicode/escapes and accepted BigInt conversion',()=>files(dir=>{
  const value={text:'a"\\\n😀\ud800',n:123n,array:[1,null,undefined],unused:undefined};
  const chunks=[];const bytes=encodeRuntimeReceipt(value,policy,b=>chunks.push(Buffer.from(b)));
  assert.ok(chunks.length>1&&chunks.every(b=>b.length<=16));
  const expected=JSON.stringify(value,(_,v)=>typeof v==='bigint'?String(v):v)+'\n';
  assert.equal(Buffer.concat(chunks).toString(),expected);assert.equal(bytes,Buffer.byteLength(expected));
  const file=path.join(dir,'result');writeRuntimeReceipt(file,value,policy);
  assert.equal(fs.readFileSync(file,'utf8'),expected);
  assert.throws(()=>writeRuntimeReceipt(file,value,policy),/EEXIST/);
}));
test('invalid output is refused before destination creation without invoking callbacks',()=>files(dir=>{
  const out=path.join(dir,'out');let calls=0;
  for(const value of [{text:'x'.repeat(5000)},{get secret(){calls++;return 'bad';}},{toJSON(){calls++;return {};}}]){
    assert.throws(()=>writeRuntimeReceipt(out,value,policy));
    assert.equal(fs.existsSync(out),false);
  }
  const cycle={};cycle.self=cycle;assert.throws(()=>writeRuntimeReceipt(out,cycle,policy),/CYCLE/);
  assert.equal(calls,0);
}));
test('source reachability preserves roles, excludes type-only edges and never declares unrooted code dead',()=>{
  const p='artifacts/rahal/lib/rawEvidence/persistence/';
  const source={[p+'privateConnectionA29.node.ts']:"import './shared.ts';import type {X} from './type.ts';",
    [p+'inspectionGuardianA27.node.c']:'#include "shared.ts"',
    [p+'shared.ts']:'export const n=1;', [p+'type.ts']:'export type X=number;',
    [p+'orphan.ts']:'export const unproven=true;'};
  const r=allocationReachability(Object.fromEntries(Object.keys(source).map(n=>[n,'fixtureHash'])),n=>source[n]);
  assert.deepEqual(r.byFile[p+'shared.ts'].roles,['OWNER_SOURCE','GUARDIAN_NATIVE']);
  assert.equal(r.byFile[p+'type.ts'].roles.length,0);
  assert.equal(r.byFile[p+'orphan.ts'].classification,'UNRESOLVED_REACHABILITY_NOT_PROVEN_DEAD');
  assert.deepEqual(r.unreachableOrObsoleteProved,[]);
});
