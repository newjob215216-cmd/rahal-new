/** New connected consumer cases; development policy is NEVER production authority. */
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {RuntimeObserverBudget as Budget} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
import {readRuntimeReceipt,writeRuntimeReceipt,encodeRuntimeReceipt} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptIO.node.ts';
import {collectCurrentRuntime28} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeClosureA28.node.ts';
import {DescriptorEvidence35} from '../../artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts';
import {emitRuntimeReceipt29} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptA29.node.ts';
import {receiptTestPolicy as policy} from './receipt-test-policy.mjs';
const out=resolve(process.env.RAHAL_P212_EVIDENCE_DIR||'generated-artifacts/p212-u2-producer-effects-20261129/');
assert.ok(out.startsWith(resolve('generated-artifacts')+'/'));mkdirSync(out,{recursive:true});
function fixture(work){const dir=mkdtempSync(join(out,'io-'));try{return work(dir);}finally{rmSync(dir,{recursive:true});}}
test('new shared binary workspace charges before callback, caches invalidate, no refund on failure',()=>{
 const root=new Budget({events:8,bytes:64,eventBytes:32}),a=Budget.scope(root),b=Budget.scope(root);
 let called=0;a.perform(32,()=>called++);assert.equal(root.accounting().aggregateEncodedBytes,32);
 assert.throws(()=>b.perform(33,()=>called++),/BYTE_LIMIT/);assert.equal(called,1);
 assert.throws(()=>b.perform(32,()=>{called++;throw Error('partial');}),/partial/);
 assert.equal(root.accounting().aggregateEncodedBytes,64);assert.equal(called,2);
 assert.throws(()=>a.perform(0,()=>called++),/PARTIAL_TRANSITION/);
 assert.equal(root.accounting().physicalReleaseProved,false);
});
test('new actual receipt decoder shares parent and refuses byte exhaustion before decode',()=>fixture(dir=>{
 const path=join(dir,'input.json');writeFileSync(path,'{"x":1}');
 const root=new Budget({events:20,bytes:16,eventBytes:16}),s=Budget.scope(root);
 s.perform(12,()=>{});assert.throws(()=>readRuntimeReceipt(path,policy,root),/BYTE_LIMIT/);
 assert.equal(root.accounting().partialTransition,true);assert.equal(root.accounting().aggregateEncodedBytes,12);
}));
test('new closed shared family refuses actual reader before a missing input open',()=>{
 const root=new Budget();root.close();
 assert.throws(()=>readRuntimeReceipt('/missing-not-opened-rahal438',policy,root),/CLOSED/);
});
test('new collector startup exhaustion poisons the shared family before any file open',()=>{
 const root=new Budget({events:8,bytes:1,eventBytes:1});
 assert.throws(()=>collectCurrentRuntime28('/missing-not-opened438',root),/BYTE_LIMIT/);
 assert.equal(root.accounting().partialTransition,true);
 assert.throws(()=>Budget.scope(root),/PARTIAL_TRANSITION/);
});
test('new collector file acquisition failure poisons already charged family workspace',()=>{
 const root=new Budget();
 assert.throws(()=>collectCurrentRuntime28('/missing-not-opened438',root),/ENOENT/);
 assert(root.accounting().aggregateEncodedBytes>=65535+65536);
 assert.equal(root.accounting().partialTransition,true);
});
test('new actual encoder blocks sibling reentrancy and retains partial output allowance',()=>{
 const root=new Budget();let attempts=0;
 assert.throws(()=>encodeRuntimeReceipt({x:'value'},policy,()=>{
  attempts++;encodeRuntimeReceipt({},policy,undefined,root);
 },root),/REENTRANCY/);
 assert(attempts>0);assert.equal(root.accounting().partialTransition,true);
 assert(root.accounting().aggregateEncodedBytes>0);
});
test('new last sink callback cannot close its family and return a successful encoding',()=>{
 const root=new Budget();
 assert.throws(()=>encodeRuntimeReceipt({},policy,()=>root.close(),root),/CLOSED_DURING_WORK/);
 assert.equal(root.accounting().closed,true);assert.equal(root.accounting().partialTransition,true);
});
test('new actual two-pass publisher shares one family with decoder and retains cumulative charges',()=>fixture(dir=>{
 const root=new Budget(),input=join(dir,'in.json'),output=join(dir,'out.json');
 writeFileSync(input,'{"source":"component-only"}');
 const value=readRuntimeReceipt(input,policy,root),afterRead=root.accounting().aggregateEncodedBytes;
 writeRuntimeReceipt(output,value,policy,root);
 assert.equal(readFileSync(output,'utf8'),JSON.stringify(value)+'\n');
 assert(root.accounting().aggregateEncodedBytes>afterRead);
 assert.equal(root.accounting().closed,false);root.close();
 assert.equal(root.accounting().physicalReleaseProved,false);
}));
test('new collector owns its maps, raw decode and workspace within the retained shared family',()=>fixture(dir=>{
 const root=new Budget(),file=join(dir,'trace');
 const events=[{event:'initial-resource-lineage',tid:1,fdtable:10,mmspace:20},{event:'trace-ended',rootExit:0}];
 writeFileSync(file,events.map(e=>JSON.stringify(e)+'\n').join(''));
 const result=collectCurrentRuntime28(file,root);
 assert.equal(result.collectorAccounting.aggregateEvents,events.length*6+2);
 assert.equal(result.collectorAccounting.aggregateSnapshots,5);
 assert.equal(root.accounting().closed,false);assert.equal(root.accounting().childScopes,5);
 assert.equal(result.applicationAdmission,undefined);assert.equal(result.runtimeClosureComplete,false);
 assert(root.accounting().aggregateEncodedBytes>=65535+65536);
}));
test('new retained launcher caller connects trace, actual read and publish without admission',()=>fixture(dir=>{
 const trace=join(dir,'trace'),owner=join(dir,'owner'),output=join(dir,'result');
 writeFileSync(trace,JSON.stringify({event:'trace-ended',rootExit:0})+'\n');
 writeFileSync(owner,'{"inspection":false}');
 // This is a post-trace adapter, not a positive production session.
 assert.throws(()=>emitRuntimeReceipt29(trace,owner,output,'INSPECTION'),/POLICY_REQUIRED/);
 assert.equal(existsSync(output),false);
 const wide={...policy,maxInspectionOutputBytes:65536,maxInspectionBufferBytes:4096,
  parser:{...policy.parser,maxBytes:65536,maxStringCodeUnits:65536}};
 emitRuntimeReceipt29(trace,owner,output,'INSPECTION',wide);
 const value=JSON.parse(readFileSync(output,'utf8'));
 assert.equal(value.runtimeClosureComplete,false);assert.equal(value.inspectionAccepted,false);
 assert.equal(value.applicationAdmission,'CLOSED');assert.equal(value.accounting.complete,false);
}));
test('new descriptor binding is captured at mmap time, not silently rebound after FD reuse',()=>{
 const d=new DescriptorEvidence35();
 d.observe({event:'initial-resource-lineage',tid:1,fdtable:10});
 const entry=(id,nr,args)=>({event:'syscall-entry',operation35:id,tid:1,nr,args,fdtable:10,epoch:1});
 const exit=(id,nr,result)=>({event:'syscall-exit',operation35:id,tid:1,nr,result,fdtable:10,epoch:1});
 d.observe(entry(1,2,[0,0,0,0,0,0]));d.observe(exit(1,2,4));
 d.observe({event:'memory-entry',id:10,tid:1,fdtable:10,syscall:9,args:[0,4096,1,2,4,0]});
 d.observe(entry(2,3,[4,0,0,0,0,0]));d.observe(exit(2,3,0));
 d.observe(entry(3,2,[0,0,0,0,0,0]));d.observe(exit(3,2,4));
 d.observe({event:'memory-entry',id:11,tid:1,fdtable:10,syscall:9,args:[0,4096,1,2,4,0]});
 const s=d.finish(),[a,b]=s.mappingDescriptorBindings;
 assert.equal(a.uncertain,false);assert.equal(b.uncertain,false);
 assert.notEqual(a.origin,b.origin);assert.notEqual(a.generation,b.generation);
 assert.equal(s.kernelOFDIdentityProved,false);
});
test('new unknown mmap donor remains an explicit retained lineage obligation',()=>{
 const d=new DescriptorEvidence35();
 d.observe({event:'memory-entry',id:10,tid:1,fdtable:10,syscall:9,args:[0,4096,1,2,4,0]});
 const s=d.finish();assert.equal(s.mappingDescriptorBindings[0].uncertain,true);
 assert(s.unresolved.some(v=>v.includes('MAPPING_DESCRIPTOR_LINEAGE_UNPROVED')));
 assert.equal(s.physicalResourcesReleased,false);
});
