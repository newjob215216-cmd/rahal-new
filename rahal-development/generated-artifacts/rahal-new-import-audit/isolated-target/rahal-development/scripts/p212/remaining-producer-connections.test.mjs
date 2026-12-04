/** Changed production consumers only. No role issuer or positive Store open. */
import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {RuntimeObserverBudget as Budget} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
import {DescriptorEvidence35} from '../../artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts';
import {executeOwnedRead29} from '../../artifacts/rahal/lib/rawEvidence/persistence/ownedReadStatement.node.ts';
import {publishRuntimeReceipt,inspectRuntimeReceiptQuarantine} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptCustody.node.ts';
import {V2_RETAINED_SCHEMA_SQL} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
import {receiptTestPolicy as policy} from './receipt-test-policy.mjs';
const out=path.resolve('generated-artifacts/p212-u2-producer-completion-20261130');
function fixture(work){
 const dir=fs.mkdtempSync(path.join(out,'case-'));
 try{return work(dir);}finally{fs.rmSync(dir,{recursive:true});}
}
for(const operation of ['perform','apply','snapshot'])for(const change of ['poison','close']){
 test(`actual budget ${operation} cannot publish after callback ${change}`,()=>{
  const root=new Budget(),child=Budget.scope(root);let calls=0;
  const work=()=>{calls++;root[change]();return {invalid:true};};
  assert.throws(()=>operation==='perform'?child.perform(3,work):
   operation==='apply'?child.apply({event:'controlled'},work):child.snapshot(work),
   change==='close'?/CLOSED_DURING/:/PARTIAL_TRANSITION/);
  assert.equal(calls,1);assert.equal(root.accounting().partialTransition,true);
  assert.equal(root.accounting().physicalReleaseProved,false);
 });
}
const enter=(operation35,nr,args=[])=>({event:'syscall-entry',tid:1,fdtable:10,epoch:1,operation35,nr,args});
const exit=(operation35,nr,result)=>({event:'syscall-exit',tid:1,epoch:1,operation35,nr,result});
test('missing descriptor exit preserves exact prior bindings and no trusted donor',()=>{
 const d=new DescriptorEvidence35();
 d.observe({event:'initial-resource-lineage',tid:1,fdtable:10});
 d.observe(enter(1,2,[0,0,0]));d.observe(exit(1,2,7));
 d.observe(enter(2,3,[7]));d.observe(enter(3,32,[7]));d.observe(exit(3,32,8));
 const s=d.finish(),table=s.tables.find(t=>t.id===10);
 assert.equal(table.bindings.length,2);assert(table.bindings.every(b=>b.uncertain));
 assert.equal(s.uncertainOperations[0].operation35,2);
 assert.equal(s.uncertainOperations[0].fdtable,10);
 assert.equal(s.physicalResourcesReleased,false);
 // Publishing a snapshot must not freeze the private mutable history.
 d.observe(enter(4,3,[8]));d.observe(enter(5,3,[7]));
 assert.equal(d.finish().uncertainOperations.length,2);
});
test('exec preserves superseded pending operation without declaring it completed',()=>{
 const d=new DescriptorEvidence35();
 d.observe({event:'initial-resource-lineage',tid:1,fdtable:10});
 d.observe(enter(1,2,[0,0,0]));d.observe(exit(1,2,7));
 d.observe(enter(2,3,[7]));
 d.observe({event:'exec-resource-lineage',tid:1,fdtable:11,oldTable:10});
 const s=d.finish();assert.equal(s.uncertainOperations[0].operation35,2);
 assert(s.unresolved.includes('EXEC_WITH_PENDING_DESCRIPTOR_OPERATION:2'));
 assert(s.tables.some(t=>t.id===10&&t.bindings.some(b=>b.fd===7)));
});
test('native readPrepare return failure reaches actual adapter quarantine before any SQL prepare',()=>{
 const failure=Error('native acquired phase, return failed'),quarantine=Error('quarantine uncertain');
 let prepared=0,quarantined=0;
 const native={readPrepare(){throw failure;},quarantine(){quarantined++;throw quarantine;}};
 assert.throws(()=>executeOwnedRead29(native,{},1,'SELECT 1',[],false,()=>{prepared++;}),
  e=>e instanceof AggregateError&&e.errors.includes(failure)&&e.errors.includes(quarantine));
 assert.equal(prepared,0);assert.equal(quarantined,1);
});
test('real file-backed retained schema uses owned read success, interruption and uncertain close',()=>fixture(dir=>{
 const db=new DatabaseSync(path.join(dir,'retained.sqlite'),{allowExtension:true});
 db.loadExtension(path.resolve('generated-artifacts/p212-u2-local-construction-20261129/owned-sqlite-scope.so'));
 db.exec('PRAGMA foreign_keys=ON;PRAGMA journal_mode=WAL;PRAGMA temp_store=FILE;');
 db.exec(V2_RETAINED_SCHEMA_SQL);
 const order=[],native={
  readPrepare(){order.push('admit');},readBind(){order.push('bind');},step(){},
  readDone(h,s,ok){order.push(ok?'done':'failed');},
  readClosed(h,s,ok){order.push(ok?'closed':'uncertain');},quarantine(){order.push('quarantine');},
 };
 try{
  const rows=executeOwnedRead29(native,{},1,'SELECT count(*) AS n FROM rides',[],false,sql=>{
   assert.equal(db.prepare('SELECT scope_prepare(?) AS n').get(sql).n,1);
   return {get:()=>db.prepare('SELECT scope_step() AS code').get(),all(){throw Error('unused');},
    close(){order.push('finalize');db.prepare('SELECT scope_close()').get();}};
  });
  assert.equal(rows.code,100);assert.deepEqual(order,['admit','bind','done','finalize','closed']);
  assert.equal(db.prepare('SELECT scope_live() AS n').get().n,0);
  // Explicit error adapters below are negative ordering controls, not a
  // production role or a claim that Node's wrapper observes hidden memory.
  order.length=0;const interrupted=Error('controlled interruption'),close=Error('close uncertainty');
  assert.throws(()=>executeOwnedRead29(native,{},1,'SELECT 1',[],false,()=>({
   get(){throw interrupted;},all(){throw interrupted;},close(){order.push('finalize');throw close;},
  })),e=>e instanceof AggregateError&&e.errors.includes(interrupted)&&e.errors.includes(close));
  assert.deepEqual(order,['admit','bind','failed','finalize','uncertain']);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 }finally{db.close();}
}));
test('actual quarantine recovery shares family and retains objects when exhausted',()=>fixture(dir=>{
 const target=path.join(dir,'receipt.json');let receipt;
 assert.throws(()=>publishRuntimeReceipt(target,2,()=>{throw Error('stop encoding');},policy),
  e=>{receipt=e.custody;return !!receipt;});
 const root=new Budget({events:1,bytes:32,eventBytes:32});root.perform(0,()=>{});
 const before=fs.readdirSync(dir);
 const observed=inspectRuntimeReceiptQuarantine(receipt,policy,root);
 assert.equal(observed.state,'UNVERIFIED_QUARANTINE');
 assert.equal(root.accounting().partialTransition,true);
 assert.deepEqual(fs.readdirSync(dir),before);
 assert.equal(observed.canRelease,false);
 const recovered=inspectRuntimeReceiptQuarantine(receipt,policy,new Budget());
 assert.equal(recovered.state,'IDENTIFIED_RETAINED_QUARANTINE');
 assert.equal(recovered.canDelete,false);
 const closed=new Budget();closed.close();
 assert.throws(()=>inspectRuntimeReceiptQuarantine(receipt,policy,closed),/CLOSED/);
}));
test('real same-engine Backup retirement keeps borrowed source and BUSY destination retained',()=>fixture(dir=>{
 const source=path.join(dir,'main.sqlite'),db=new DatabaseSync(source);
 db.exec(V2_RETAINED_SCHEMA_SQL);db.exec("INSERT INTO rides VALUES('r',1)");
 db.close();
 const controller=new DatabaseSync(path.join(dir,'controller.sqlite'),{allowExtension:true});
 controller.loadExtension(path.join(out,'remaining-backup.so'));
 try{
  const normal=JSON.parse(controller.prepare('SELECT local_retire_copy(?,?,?) AS r')
   .get(source,path.join(dir,'scratch.sqlite'),0).r);
  assert.equal(normal.copy,101);assert.equal(normal.destinationRetained,false);
  assert.equal(normal.sourceRetained,true);assert.equal(normal.phase,'RETAINED');
  const busy=JSON.parse(controller.prepare('SELECT local_retire_copy(?,?,?) AS r')
   .get(source,path.join(dir,'scratch-busy.sqlite'),1).r);
  assert.equal(busy.copy,101);assert.equal(busy.close,5);
  assert.equal(busy.destinationRetained,true);assert.equal(busy.phase,'RETAINED');
  const retry=new DatabaseSync(path.join(dir,'scratch.sqlite'));
  try{assert.equal(retry.prepare('SELECT count(*) AS n FROM rides').get().n,1);
   assert.equal(retry.prepare('PRAGMA integrity_check').get().integrity_check,'ok');}
  finally{retry.close();}
 }finally{controller.close();}
}));
