import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {executeOwnedRead29} from '../../artifacts/rahal/lib/rawEvidence/persistence/ownedReadStatement.node.ts';
import {MappingEvidence33,DescriptorEvidence35} from '../../artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts';
import {RuntimeObserverBudget} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
import {V2_RETAINED_SCHEMA_SQL} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
const out=path.resolve('generated-artifacts/p212-u2-local-boundaries-20261130');
test('actual read step authorization precedes evaluation and its refusal still finalizes first',()=>{
 const events=[],native={
  readPrepare(){events.push('prepare-admit');},readBind(){events.push('bind');},
  step(){events.push('step-admit');throw Error('NO_NATIVE_HOLD');},
  readDone(h,s,ok){events.push('done:'+ok);},
  readClosed(h,s,ok){events.push('closed:'+ok);},quarantine(){events.push('quarantine');},
 };
 assert.throws(()=>executeOwnedRead29(native,{},1,'SELECT 1',[],false,()=>({
  get(){events.push('EFFECT');},all(){events.push('EFFECT');},close(){events.push('finalize');},
 })),/NO_NATIVE_HOLD/);
 assert.deepEqual(events,['prepare-admit','bind','step-admit','done:false','finalize','closed:true']);
});
test('native close observation failure quarantines after actual statement finalization',()=>{
 const events=[],failure=Error('NATIVE_CLOSE_RETURN'),native={
  readPrepare(){},readBind(){},step(){},readDone(){},
  readClosed(){events.push('native-close');throw failure;},quarantine(){events.push('quarantine');},
 };
 assert.throws(()=>executeOwnedRead29(native,{},1,'SELECT 1',[],false,()=>({
  get(){return {v:1};},all(){return [];},close(){events.push('sqlite-finalize');},
 })),e=>e===failure);
 assert.deepEqual(events,['sqlite-finalize','native-close','quarantine']);
});
test('actual same-engine prepare/step denial retains native resource uncertainty on an owned file',()=>{
 const dir=fs.mkdtempSync(path.join(out,'sqlite-boundary-'));
 const file=path.join(dir,'retained.sqlite'),db=new DatabaseSync(file,{allowExtension:true});
 try{
  db.exec(V2_RETAINED_SCHEMA_SQL);
  db.loadExtension(process.env.RAHAL_LOCAL_BOUNDARY_EXTENSION||path.join(out,'resource-fixture.so'),
   'sqlite3_localboundary442_init');
  const first=JSON.parse(db.prepare('SELECT fixture_boundary442(0) AS j').get().j);
  assert.equal(first.prepare,23);assert.equal(first.prepared,0);assert.equal(first.owned,0);
  const second=JSON.parse(db.prepare('SELECT fixture_boundary442(1) AS j').get().j);
  assert.equal(second.prepare,0);assert.equal(second.step,23);assert.equal(second.prepared,1);
  assert.equal(second.finalized,1);assert.equal(second.owned,0);assert.equal(second.unknown,1);
  const shape=JSON.parse(db.prepare('SELECT fixture_boundary442(2) AS j').get().j);
  assert.deepEqual(shape,{shapeOnly:1,rejected:8,nativeIssuerInstalled:false,install:23});
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 }finally{db.close();fs.rmSync(dir,{recursive:true});}
});
test('actor exit retains the descriptor table association instead of inventing close',()=>{
 const b=new RuntimeObserverBudget({events:100,bytes:100000,eventBytes:10000}),d=new DescriptorEvidence35(undefined,b);
 d.observe({event:'initial-resource-lineage',tid:1,fdtable:2});
 d.observe({event:'syscall-entry',tid:1,fdtable:2,epoch:1,operation35:1,nr:257,args:[0,0,0,0,0,0]});
 d.observe({event:'syscall-exit',tid:1,fdtable:2,epoch:1,operation35:1,nr:257,result:5});
 d.observe({event:'task-exit',tid:1});
 const r=d.finish();
 assert.ok(r.uncertainOperations.some(e=>e.retiredDescriptorTable===2&&e.physicalDescriptorReleaseProved===false));
 assert.equal(r.physicalResourcesReleased,false);
});
test('mapping exit retains actor MM custody',()=>{
 const b=new RuntimeObserverBudget({events:100,bytes:200000,eventBytes:20000}),m=new MappingEvidence33(undefined,b);
 m.observe({event:'initial-resource-lineage',tid:1,mmspace:10});
 m.observe({event:'task-exit',tid:1});
 const r=m.finish();
 assert.ok(r.mappingLifetimes.events.some(e=>e.operation==='actor-exit-custody-retained'&&e.mmspace===10));
 assert.equal(r.mappingLifetimes.actorExitProvesPhysicalRelease,false);
});
test('actual fork consumer inherits uncertain parent ranges without manufacturing a trusted COW mapping',()=>{
 const b=new RuntimeObserverBudget(),m=new MappingEvidence33(undefined,b),d=new DescriptorEvidence35(undefined,b);
 const base={tid:1,tgid:1,scope:1,epoch:0,fdtable:2,mmspace:10};
 const feed=e=>{e={...base,...e};d.observe(e);m.observe(e,d.mappingBinding(Number(e.id)));};
 feed({event:'initial-resource-lineage'});
 feed({event:'syscall-entry',operation35:1,nr:257,args:[0,0,0,0,0,0]});
 feed({event:'syscall-exit',operation35:1,nr:257,result:4});
 feed({event:'kernel-pin',id:1,fd:4,dev:'00:01',inode:17,sha256:'1'.repeat(64)});
 feed({event:'memory-entry',id:1,syscall:9,args:[0,4096,3,2,4,0]});
 feed({event:'memory-exit',id:1,result:4096,failed:false});
 feed({event:'causal-vma',id:1,address:4096,start:4096,end:8192,offset:0,permissions:'rw-p',dev:'00:01',inode:17});
 feed({event:'memory-entry',id:2,syscall:28,args:[4096,4096,4,0,0,0]});
 feed({event:'memory-exit',id:2,result:0,failed:false});
 feed({event:'mmspace-lineage',child:3,mmspace:20,parentMM:10,fdtable:4,parentTable:2,flags:0});
 const r=m.finish(),inherited=r.mappingLifetimes.invalidations.find(e=>e.mmspace===20);
 assert.ok(inherited);assert.equal(inherited.retainedSegments[0].backingInode,17);
 assert.equal(inherited.retainedSegments[0].inheritedFromMM,10);
 assert.equal(inherited.retainedSegments[0].descriptorLineage.generation,1);
 assert.equal(r.mappingLifetimes.live.length,0);assert.equal(r.mappingLifetimes.retainedUncertainSegments,2);
});
