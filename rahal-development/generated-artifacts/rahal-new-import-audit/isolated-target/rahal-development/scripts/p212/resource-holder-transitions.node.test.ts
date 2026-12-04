import assert from 'node:assert/strict';
import {test} from 'node:test';
import {RuntimeObserverBudget} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
import {MappingEvidence33,DescriptorEvidence35} from '../../artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts';
import {CausalTransportEvidence39} from '../../artifacts/rahal/lib/rawEvidence/persistence/causalTransportA39.node.ts';
import {RuntimeEvidence40} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeEvidenceA40.node.ts';
import {collectCurrentRuntime28} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeClosureA28.node.ts';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const limits=(events=20,bytes=4096)=>({events,bytes,eventBytes:Math.min(1024,bytes)});
test('shared resource scopes charge all four actual consumers before their mutations',()=>{
 const root=new RuntimeObserverBudget(limits(4)),m=new MappingEvidence33(undefined,root),
  d=new DescriptorEvidence35(undefined,root),c=new CausalTransportEvidence39(undefined,root),
  r=new RuntimeEvidence40(undefined,root);
 const e={event:'initial-resource-lineage',tid:1,fdtable:10,mmspace:20};
 for(const consumer of [m,d,c,r])consumer.observe(e);
 assert.equal(m.finish().observerAccounting.aggregateEvents,4);
 assert.throws(()=>d.observe(e),/EVENT_LIMIT/);
 assert.equal(d.finish().actorOwnership.length,1);
 assert.equal(root.accounting().physicalReleaseProved,false);
 root.close();assert.throws(()=>m.observe(e),/CLOSED/);
});
test('one shared byte ceiling covers overlapping encoded projections',()=>{
 const root=new RuntimeObserverBudget(limits(10,80)),a=root.fork(),b=root.fork();
 a.capture({event:'first',payload:'a'.repeat(20)});
 assert.throws(()=>b.capture({event:'second',payload:'b'.repeat(20)}),/BYTE_LIMIT/);
 assert.equal(root.accounting().events,1);
 assert.equal(root.accounting().attempts,2);
});
test('failed codec attempts cannot repeatedly allocate uncharged arenas',()=>{
 const root=new RuntimeObserverBudget(limits(2,60));
 for(let i=0;i<2;i++)assert.throws(()=>root.capture({payload:'x'.repeat(100)}),/BYTE_LIMIT/);
 assert.throws(()=>root.capture({}),/EVENT_LIMIT/);
 assert.equal(root.accounting().events,0);assert.equal(root.accounting().attempts,2);
});
test('partial real consumer mutation poisons sibling snapshots without refund',()=>{
 const root=new RuntimeObserverBudget(limits()),a=new MappingEvidence33(undefined,root),
  b=new DescriptorEvidence35(undefined,root);
 assert.throws(()=>a.observe({event:'memory-entry',id:1}),/A33_MAPPING_ENTRY/);
 assert.throws(()=>b.finish(),/PARTIAL_TRANSITION/);
 assert.equal(root.accounting().events,1);assert(root.accounting().partialTransition);
});
test('child snapshots have separate caches and share retained snapshot charges',()=>{
 const root=new RuntimeObserverBudget(limits()),a=root.fork(),b=root.fork();
 const x=a.snapshot(()=>({kind:'mapping'})),y=b.snapshot(()=>({kind:'descriptor'}));
 assert.equal(a.snapshot(()=>{throw Error('REBUILT');}),x);
 assert.notEqual(x,y);assert.equal(root.accounting().aggregateSnapshots,2);
 assert.throws(()=>a.fork(),/CHILD_LIMIT/);
});
test('consumer construction checks the authentic parent before Map allocation',()=>{
 const root=new RuntimeObserverBudget(limits());root.close();
 const OriginalMap=globalThis.Map;let allocations=0;
 try{
  globalThis.Map=class extends OriginalMap {constructor(...args:[]){super(...args);allocations++;}} as MapConstructor;
  assert.throws(()=>new MappingEvidence33(undefined,root),/CLOSED/);
  assert.equal(allocations,0);
 }finally{globalThis.Map=OriginalMap;}
 let callbacks=0;
 const fake=Object.defineProperty({},'fork',{get(){callbacks++;throw Error('CALLBACK');}});
 assert.throws(()=>new DescriptorEvidence35(undefined,fake as RuntimeObserverBudget),/PARENT/);
 assert.equal(callbacks,0);
});
test('cross-consumer callback reentrancy is refused before growth',()=>{
 const root=new RuntimeObserverBudget(limits()),a=root.fork(),b=root.fork();
 assert.throws(()=>a.apply({event:'x'},()=>b.capture({event:'y'})),/REENTRANCY/);
 assert.equal(root.accounting().events,1);assert(root.accounting().partialTransition);
});
const entry=(id:number,nr:number,args:number[],tid=1,fdtable=10)=>
 ({event:'syscall-entry',operation35:id,nr,args,tid,fdtable,epoch:1});
const exit=(id:number,nr:number,result:number,tid=1)=>
 ({event:'syscall-exit',operation35:id,nr,result,tid,epoch:1});
function open(d:DescriptorEvidence35){
 d.observe({event:'initial-resource-lineage',tid:1,fdtable:10,mmspace:20});
 d.observe(entry(1,2,[0,0,0,0,0,0]));d.observe(exit(1,2,4));
}
test('actual descriptor consumer retains fork/dup aliases with distinct generations',()=>{
 const d=new DescriptorEvidence35();open(d);
 d.observe(entry(2,32,[4,0,0,0,0,0]));d.observe(exit(2,32,5));
 d.observe({event:'mmspace-lineage',flags:0,child:2,fdtable:11,parentTable:10,mmspace:21,parentMM:20});
 const s=d.finish();assert.equal(s.receiptDerivedAliases.length,1);
 assert.equal(s.receiptDerivedAliases[0].bindings.length,4);
 assert.equal(s.actorOwnership.length,2);assert.equal(s.kernelOFDIdentityProved,false);
});
test('uncertain Linux close cannot become a trusted dup donor',()=>{
 const d=new DescriptorEvidence35();open(d);
 d.observe(entry(2,3,[4,0,0,0,0,0]));d.observe(exit(2,3,-4));
 d.observe(entry(3,32,[4,0,0,0,0,0]));d.observe(exit(3,32,5));
 const s=d.finish();assert(s.unresolved.some(x=>x.includes('CLOSE_EFFECT_UNCERTAIN')));
 assert.equal(s.receiptDerivedAliases.length,2);
 assert(s.receiptDerivedAliases.every(g=>g.uncertain));assert.equal(s.physicalResourcesReleased,false);
});
test('exec TID transition moves the actual table holder; actor exit is not OFD release',()=>{
 const d=new DescriptorEvidence35();open(d);
 d.observe({event:'exec-tid-transition',formerTid:1,tid:2});
 assert.deepEqual(d.finish().actorOwnership,[{actor:2,table:10}]);
 d.observe({event:'task-exit',tid:2});
 const s=d.finish();assert.equal(s.actorOwnership.length,0);assert.equal(s.tables[0].bindings.length,1);
 assert.equal(s.descriptorClosureComplete,false);
});
test('shared/private address-space actor lineage survives exec and exit as retained evidence',()=>{
 const m=new MappingEvidence33();
 m.observe({event:'initial-resource-lineage',tid:1,mmspace:20});
 m.observe({event:'mmspace-lineage',flags:256,child:2,mmspace:20,parentMM:20});
 m.observe({event:'exec-tid-transition',formerTid:2,tid:3});
 assert.deepEqual(m.finish().mappingLifetimes.actorOwnership,[{actor:1,mmspace:20},{actor:3,mmspace:20}]);
 m.observe({event:'task-exit',tid:1});
 assert.deepEqual(m.finish().mappingLifetimes.actorOwnership,[{actor:3,mmspace:20}]);
 assert.equal(m.finish().mappingLifetimes.actorExitProvesPhysicalRelease,false);
});
test('owner death with an in-flight actual mapping invalidates trusted mm state',()=>{
 const m=new MappingEvidence33();
 m.observe({event:'memory-entry',id:1,tid:1,tgid:1,scope:1,mmspace:20,fdtable:10,epoch:1,
  syscall:9,args:[0,4096,1,34,-1,0]});
 m.observe({event:'task-exit',tid:1});
 const s=m.finish();assert(s.unresolved.includes('ACTOR_EXIT_WITH_MAPPING_OPERATION:1'));
 assert.equal(s.runtimeClosureComplete,false);
});
function fileMapping(m:MappingEvidence33,device='1:2'){
 m.observe({event:'initial-resource-lineage',tid:1,fdtable:10,mmspace:20});
 m.observe({event:'kernel-pin',id:1,tid:1,tgid:1,scope:1,fd:4,dev:'1:2',inode:3,sha256:'a'.repeat(64)});
 m.observe({event:'memory-entry',id:1,tid:1,tgid:1,scope:1,mmspace:20,fdtable:10,epoch:1,
  syscall:9,args:[0,4096,1,2,4,0]});
 m.observe({event:'memory-exit',id:1,tid:1,failed:false,result:4096});
 m.observe({event:'causal-vma',id:1,address:4096,start:4096,end:8192,offset:0,
  permissions:'r--p',dev:device,inode:3});
}
test('private fork retains parent/child COW backing across exit and actual unmap receipt',()=>{
 const m=new MappingEvidence33();fileMapping(m);
 m.observe({event:'mmspace-lineage',flags:0,child:2,mmspace:21,parentMM:20});
 assert.equal(m.finish().mappingLifetimes.live.length,2);
 m.observe({event:'task-exit',tid:1});
 assert.equal(m.finish().mappingLifetimes.live.length,2,'EXIT_IS_NOT_PHYSICAL_RELEASE');
 m.observe({event:'memory-entry',id:2,tid:2,tgid:2,scope:2,mmspace:21,fdtable:11,epoch:1,
  syscall:11,args:[4096,4096,0,0,0,0]});
 m.observe({event:'memory-exit',id:2,tid:2,failed:false,result:0});
 const s=m.finish();
 assert.equal(s.mappingLifetimes.live.length,1);assert.equal(s.mappingLifetimes.live[0].mmspace,20);
 assert.equal(s.mappingLifetimes.live[0].cowPages,'UNKNOWN');assert.equal(s.runtimeClosureComplete,false);
});
test('raw mapping device mismatch cannot enter or propagate trusted backing lineage',()=>{
 const m=new MappingEvidence33();fileMapping(m,'9:9');
 m.observe({event:'mmspace-lineage',flags:0,child:2,mmspace:21,parentMM:20});
 const s=m.finish();assert.equal(s.mappingLifetimes.live.length,0);
 assert(s.unresolved.some(v=>v.includes('DESCRIPTOR_VMA_IDENTITY_TRANSLATION_UNPROVED')));
 assert.equal(s.runtimeClosureComplete,false);
});
test('actual trace collector carries shared accounting and actor/alias graphs through all consumers',()=>{
 const dir=mkdtempSync(join(tmpdir(),'rahal437-trace-')),file=join(dir,'trace.jsonl');
 try{
  const events=[{event:'initial-resource-lineage',tid:1,fdtable:10,mmspace:20},
   entry(1,2,[0,0,0,0,0,0]),exit(1,2,4),
   {event:'exec-tid-transition',formerTid:1,tid:2},{event:'trace-ended',rootExit:0}];
  writeFileSync(file,events.map(e=>JSON.stringify(e)+'\n').join(''));
  const r=collectCurrentRuntime28(file);
  assert.deepEqual(r.descriptorLifetimes.actorOwnership,[{actor:2,table:10}]);
  assert.equal(r.descriptorLifetimes.receiptDerivedAliases.length,1);
  assert.equal(r.nativeSupplemental40.observerAccounting.aggregateEvents,events.length*6+2);
  assert.equal(r.nativeSupplemental40.observerAccounting.aggregateSnapshots,4);
  assert.equal(r.descriptorLifetimes.physicalResourcesReleased,false);
 }finally{rmSync(dir,{recursive:true});}
});
