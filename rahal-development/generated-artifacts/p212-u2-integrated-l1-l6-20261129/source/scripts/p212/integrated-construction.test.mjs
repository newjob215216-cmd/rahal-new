/** Changed production dependencies only; no actor, provider or SQLite open. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {RuntimeObserverBudget} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
import {writeRuntimeReceipt} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptIO.node.ts';
import {inspectRuntimeReceiptQuarantine} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptCustody.node.ts';
import {receiptTestPolicy as policy} from './receipt-test-policy.mjs';
import {beginProductionInspectionSession} from '../../artifacts/rahal/lib/rawEvidence/persistence/productionInspectionSession.node.ts';

test('observer policy rejects accessors without invoking them or copying unknown fields',()=>{
 let calls=0;const limits={events:3,bytes:100,eventBytes:40};
 Object.defineProperty(limits,'events',{get(){calls++;return 3;}});
 assert.throws(()=>new RuntimeObserverBudget(limits),/LIMITS/);assert.equal(calls,0);
 assert.throws(()=>new RuntimeObserverBudget({events:3,bytes:100,eventBytes:40,other:0}),/LIMITS/);
 assert.throws(()=>new RuntimeObserverBudget(Object.create({events:3,bytes:100,eventBytes:40})),/LIMITS/);
});
test('snapshot reserves once before callbacks and refuses recursive allocation or capture',()=>{
 const b=new RuntimeObserverBudget({events:3,bytes:100,eventBytes:40});let nested=false;
 const result=b.snapshot(()=>{
  assert.throws(()=>b.snapshot(()=>{nested=true;}),/REENTRANCY/);
  assert.throws(()=>b.capture({event:'must-not-retain'}),/REENTRANCY/);
  return {v:1};
 });
 assert.equal(nested,false);assert.equal(b.accounting().events,0);
 assert.equal(b.accounting().snapshots,1);assert.equal(b.snapshot(()=>{throw Error('cache');}),result);
 assert.equal(b.accounting().maximumPhysicalBytes,null);
});
test('snapshot failure consumes its attempt and closure cannot publish a cached graph',()=>{
 const b=new RuntimeObserverBudget({events:3,bytes:100,eventBytes:40});
 assert.throws(()=>b.snapshot(()=>{throw Error('builder');}),/builder/);
 assert.equal(b.accounting().snapshots,1);
 assert.throws(()=>b.snapshot(()=>{b.close();return {v:1};}),/CLOSED_DURING_SNAPSHOT/);
 assert.throws(()=>b.snapshot(()=>({v:2})),/CLOSED/);
 assert.equal(b.accounting().physicalReleaseProved,false);
});
for(const closeAt of [1,2])test('recovery consumes both inspection FDs once despite close uncertainty '+closeAt,t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rahal-recovery-construction-'));
 try{
  const target=path.join(dir,'out');let retained;
  const write=fs.writeSync;
  t.mock.method(fs,'writeSync',()=>{throw Object.assign(Error('disk'),{code:'ENOSPC'});});
  try{writeRuntimeReceipt(target,{label:'quarantined'},policy);}catch(e){retained=e;}
  t.mock.restoreAll();assert.ok(retained?.custody);
  const close=fs.closeSync,calls=[];
  t.mock.method(fs,'closeSync',fd=>{
   calls.push(fd);close(fd);
   if(calls.length===closeAt)throw Error('ambiguous close');
  });
  const r=inspectRuntimeReceiptQuarantine(retained.custody,policy);
  assert.equal(r.state,'UNVERIFIED_QUARANTINE');assert.equal(r.closeUncertain,true);
  assert.equal(r.canDelete,false);assert.equal(r.canRelease,false);
  assert.equal(calls.length,2);assert.equal(new Set(calls).size,2);
  t.mock.restoreAll();
  assert.equal(fs.existsSync(retained.custody.stagingDirectory),true);
  assert.equal(fs.existsSync(target),false);
  assert.equal(typeof write,'function');
 }finally{t.mock.restoreAll();fs.rmSync(dir,{force:true,recursive:true});}
});
test('actual production session still refuses A22 before native image, lease or source work',()=>{
 assert.throws(()=>beginProductionInspectionSession('/not-opened',0,1024),/A22|MEMORY|SOURCE|ADMISSION/);
});
