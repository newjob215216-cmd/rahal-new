import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {executeOwnedStatement} from '../../artifacts/rahal/lib/rawEvidence/persistence/ownedStatementLifecycle.node.ts';
import {V2_RETAINED_SCHEMA_SQL} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
import {MappingEvidence33,DescriptorEvidence35} from '../../artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts';
import {RuntimeObserverBudget as Budget} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
import {writeRuntimeReceipt} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptIO.node.ts';
import {publishRuntimeReceipt} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptCustody.node.ts';
import {receiptTestPolicy as policy} from './receipt-test-policy.mjs';
const out=path.resolve('generated-artifacts/p212-u2-local-construction-20261129');
function fixture(work){const dir=fs.mkdtempSync(path.join(out,'case-'));
 try{return work(dir);}finally{fs.rmSync(dir,{recursive:true});}}
test('new statement scope closes before native completion and preserves simultaneous failures',()=>{
 const order=[];executeOwnedStatement(()=>{order.push('prepare');return{close(){order.push('close');}}},
 ()=>order.push('execute'),()=>order.push('consume'));
 assert.deepEqual(order,['prepare','execute','close','consume']);
 let completed=0;const run=Error('run'),close=Error('close');
 assert.throws(()=>executeOwnedStatement(()=>({close(){throw close;}}),()=>{throw run;},()=>completed++),
  e=>e instanceof AggregateError&&e.errors.includes(run)&&e.errors.includes(close));
 assert.equal(completed,0);
 assert.throws(()=>executeOwnedStatement(()=>{throw run;},()=>{},()=>completed++),e=>e===run);
 assert.equal(completed,0);
});
test('new actual retained schema, native statements, deferred commit failure, rollback/retry and WAL readers',()=>fixture(dir=>{
 const file=path.join(dir,'retained.sqlite'),db=new DatabaseSync(file,{allowExtension:true});
 db.loadExtension(path.join(out,'owned-sqlite-scope.so'));
 db.exec('PRAGMA foreign_keys=ON;PRAGMA journal_mode=WAL;PRAGMA temp_store=FILE;');
 db.exec(V2_RETAINED_SCHEMA_SQL);
 const scalar=sql=>Object.values(db.prepare(sql).get())[0];
 let consumed=0;
 const execute=sql=>executeOwnedStatement(()=>{
  assert.equal(db.prepare('SELECT scope_prepare(?) AS n').get(sql).n,1);
  return{close(){db.prepare('SELECT scope_close()').get();}};
 },()=>{assert.equal(scalar('SELECT scope_step()'),101);},
 ()=>{assert.equal(scalar('SELECT scope_live()'),0);consumed++;});
 try{
  execute("INSERT INTO rides(key,next_ordinal) VALUES('ride',1)");
  // Test-only transaction pragma defers the REAL retained FK, not a changed
  // schema or disabled check. COMMIT must still reject missing ownership.
  db.exec('BEGIN;PRAGMA defer_foreign_keys=ON');
  execute("INSERT INTO sessions VALUES('session','scope','OPEN',1,NULL,'ride')");
  assert.throws(()=>db.exec('COMMIT'),/FOREIGN KEY constraint failed/);
  assert.equal(db.isTransaction,true);db.exec('ROLLBACK');
  assert.equal(scalar('SELECT count(*) FROM sessions'),0);
  db.exec("BEGIN;INSERT INTO scopes VALUES('scope','account','ride',1,0)");
  execute("INSERT INTO sessions VALUES('session','scope','OPEN',1,NULL,'ride')");
  db.exec('COMMIT');
  const before=consumed;
  assert.throws(()=>execute("INSERT INTO rides(key,next_ordinal) VALUES('ride',1)"));
  assert.equal(consumed,before);assert.equal(scalar('SELECT scope_live()'),0);
  const reader=new DatabaseSync(file,{readOnly:true});
  try{
   reader.exec('BEGIN');assert.equal(reader.prepare('SELECT count(*) AS n FROM rides').get().n,1);
   execute("INSERT INTO rides(key,next_ordinal) VALUES('ride2',2)");
   assert.equal(reader.prepare('SELECT count(*) AS n FROM rides').get().n,1);
   const checkpoint=db.prepare('PRAGMA wal_checkpoint(PASSIVE)').get();
   assert(checkpoint.log>checkpoint.checkpointed);
   reader.exec('ROLLBACK');
  }finally{reader.close();}
  const checkpoint=db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();assert.equal(checkpoint.busy,0);
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
  assert.equal(scalar('PRAGMA integrity_check'),'ok');
  fs.writeFileSync(path.join(out,'retained-schema-new-paths.json'),JSON.stringify({
   schemaSource:'sqlite.node.ts:V2_RETAINED_SCHEMA_SQL',consumed,checkpoint,
   foreignKeysUnchanged:true,testOnlyDeferredPragma:true,productionAuthority:false,
   physicalOrProviderReleaseProved:false},null,2),{flag:'wx'});
 }finally{db.close();}
}));
test('new receipt publication refuses exhausted/closed family before directory effects',()=>fixture(dir=>{
 const root=new Budget();root.close();
 assert.throws(()=>publishRuntimeReceipt(path.join(dir,'closed'),2,()=>2,policy,root),/CLOSED/);
 assert.deepEqual(fs.readdirSync(dir),[]);
 const limited=new Budget({events:1,bytes:64,eventBytes:64});
 assert.throws(()=>publishRuntimeReceipt(path.join(dir,'limited'),2,()=>2,policy,limited));
 assert.deepEqual(fs.readdirSync(dir),[]);assert(limited.accounting().partialTransition);
}));
test('new actual receipt publisher and encoder share one parent without nested byte charging',()=>fixture(dir=>{
 const root=new Budget(),file=path.join(dir,'receipt.json');
 const n=writeRuntimeReceipt(file,{owner:'trace',value:1},policy,root);
 assert.equal(fs.statSync(file).size,n);assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).value,1);
 assert(root.accounting().aggregateEvents>10);assert.equal(root.accounting().physicalReleaseProved,false);
}));
function mapping(work){
 const d=new DescriptorEvidence35(),m=new MappingEvidence33();
 const base={tid:41,tgid:41,scope:1,epoch:0,mmspace:2,fdtable:3};
 const feed=e=>{e={...base,...e};d.observe(e);m.observe(e,d.mappingBinding(Number(e.id)));};
 try{
  feed({event:'initial-resource-lineage'});
  feed({event:'syscall-entry',nr:257,args:[-100,0,0,0,0,0],operation35:1});
  feed({event:'syscall-exit',nr:257,result:4,operation35:1});
  feed({event:'kernel-pin',id:1,fd:4,dev:'00:01',inode:17,sha256:'1'.repeat(64)});
  feed({event:'memory-entry',id:1,syscall:9,args:[0,4096,3,2,4,0]});
  feed({event:'memory-exit',id:1,result:4096,failed:false});
  feed({event:'causal-vma',id:1,address:4096,start:4096,end:8192,offset:0,permissions:'rw-p',dev:'00:01',inode:17});
  return work({feed,m});
 }finally{d.close();m.close();}
}
test('new exec and invalidation retain exact old mapping origin instead of dropping its ownership',()=>mapping(({feed,m})=>{
 feed({event:'exec-resource-lineage',oldTable:3,fdtable:4,mmspace:5});
 const p=m.finish();assert.equal(p.mappingLifetimes.live.length,0);
 assert.equal(p.mappingLifetimes.retainedUncertainSegments,1);
 const r=p.mappingLifetimes.invalidations[0].retainedSegments[0];
 assert.equal(r.mmspace,2);assert.equal(r.descriptorLineage.generation,1);assert.equal(r.backingInode,17);
 assert.equal(r.start,'4096');assert.equal(p.runtimeClosureComplete,false);
}));
test('new failed unmap retains backing and parent/child mappings with no release claim',()=>mapping(({feed,m})=>{
 feed({event:'mmspace-lineage',child:42,parentMM:2,mmspace:4,parentTable:3,fdtable:5,flags:0});
 feed({event:'memory-entry',id:2,syscall:11,args:[4096,4096,0,0,0,0]});
 feed({event:'memory-exit',id:2,result:-22,failed:true});
 const p=m.finish();assert.equal(p.mappingLifetimes.live.length,2);
 assert(p.mappingLifetimes.events.some(e=>e.operation==='failed-unmap-or-remap-retained'&&!e.physicalBackingReleased));
}));
