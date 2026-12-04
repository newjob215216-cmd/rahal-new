/** Actual writer + ordinary disposable files. No actors, SQLite or providers.
 * Injected faults wrap the real fs operations; no test-supplied success token. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {receiptTestPolicy as policy} from './receipt-test-policy.mjs';
import {writeRuntimeReceipt,readRuntimeReceipt} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptIO.node.ts';
import {publishRuntimeReceipt,inspectRuntimeReceiptQuarantine,RuntimeReceiptCustodyError} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptCustody.node.ts';
import {RuntimeObserverBudget} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts';
let faultRecords=[];
function run(t,body){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rahal-custody-'));
 faultRecords=[];
 try{return body(dir);}finally{
  t.mock.restoreAll();
  try{for(const error of faultRecords)recordFault(error);}
  finally{fs.rmSync(dir,{force:true,recursive:true});}
 }
}
const value=()=>({text:'hello \n " 😀 \ud800',n:123n,list:[1,null,undefined]});
const expected=v=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x)+'\n';
function quarantined(body){
 let error;
 try{body();}catch(e){error=e;}
 assert.ok(error instanceof RuntimeReceiptCustodyError);
 assert.equal(error.custody.disposition,'RETAINED_QUARANTINE');
 assert.equal(error.custody.physicalReleaseProved,false);
 assert.equal(error.custody.guardianAuthorized,false);
 faultRecords.push(error);
 return error;
}
function recordFault(error){
 const evidence=process.env.RAHAL_RECEIPT_FAULT_EVIDENCE;
 if(evidence){
  assert.ok(evidence.startsWith('generated-artifacts/'));
  const stage=path.join(error.custody.stagingDirectory,'payload');
  const st=fs.lstatSync(stage,{bigint:true});
  const bytes=fs.readFileSync(stage);
  fs.appendFileSync(evidence,JSON.stringify({
   cause:{message:error.cause?.message,code:error.cause?.code??null},
   custody:error.custody,
   observedStage:{dev:st.dev,ino:st.ino,bytes:st.size,nlink:st.nlink,
    sha256:createHash('sha256').update(bytes).digest('hex'),
    exactCreatedObject:st.dev===error.custody.file?.dev&&st.ino===error.custody.file?.ino},
   destinationExists:fs.existsSync(error.custody.destination),
  },(_,v)=>typeof v==='bigint'?v.toString():v)+'\n',{mode:0o600});
 }
}
function retained(error){
 const c=error.custody;
 assert.ok(fs.existsSync(c.stagingDirectory));
 assert.equal(inspectRuntimeReceiptQuarantine(c,policy).canDelete,false);
 assert.equal(inspectRuntimeReceiptQuarantine(c,policy).canRelease,false);
}
test('direct custody and recovery entries require policy before any filesystem call',t=>run(t,dir=>{
 let calls=0;t.mock.method(fs,'openSync',()=>{calls++;throw Error('UNEXPECTED');});
 assert.throws(()=>publishRuntimeReceipt(path.join(dir,'out'),1,()=>1),/APPROVED_POLICY_REQUIRED/);
 assert.throws(()=>inspectRuntimeReceiptQuarantine({}),/APPROVED_POLICY_REQUIRED/);
 assert.equal(calls,0);
}));
test('real short writes are drained without changing a single output byte',t=>run(t,dir=>{
 const write=fs.writeSync;t.mock.method(fs,'writeSync',(fd,b,at,n)=>write(fd,b,at,Math.min(3,n)));
 const out=path.join(dir,'out'),v=value();
 assert.equal(writeRuntimeReceipt(out,v,policy),Buffer.byteLength(expected(v)));
 assert.equal(fs.readFileSync(out,'utf8'),expected(v));
 assert.equal(fs.statSync(out).nlink,2); // retained, explicitly NOT freed
}));
for(const fault of ['ZERO_WRITE','ENOSPC','FSYNC','CLOSE']){
 test(fault+' quarantines the actual partial object without publishing or deleting',t=>run(t,dir=>{
  const write=fs.writeSync,sync=fs.fsyncSync,close=fs.closeSync;let tripped=false,closedFDs=[];
  if(fault==='ZERO_WRITE'||fault==='ENOSPC')t.mock.method(fs,'writeSync',(...args)=>{
   if(tripped)return write(...args);tripped=true;
   if(fault==='ZERO_WRITE')return 0;throw Object.assign(Error('disk full'),{code:'ENOSPC'});
  });
  if(fault==='FSYNC')t.mock.method(fs,'fsyncSync',fd=>{
   if(fs.fstatSync(fd).isFile()&&!tripped){tripped=true;throw Object.assign(Error('sync failed'),{code:'EIO'});}
   return sync(fd);
  });
  if(fault==='CLOSE')t.mock.method(fs,'closeSync',fd=>{
   closedFDs.push(fd);
   if(fs.fstatSync(fd).isFile()&&!tripped){tripped=true;close(fd);throw Object.assign(Error('ambiguous close'),{code:'EIO'});}
   return close(fd);
  });
  const out=path.join(dir,'out'),error=quarantined(()=>writeRuntimeReceipt(out,value(),policy));
  assert.equal(tripped,true);assert.equal(fs.existsSync(out),false);
  t.mock.restoreAll();retained(error);
  assert.equal(error.custody.publication,'NOT_ATTEMPTED');
  if(fault==='CLOSE'){
   assert.equal(error.custody.payloadClosed,false);
   assert.equal(new Set(closedFDs).size,closedFDs.length); // never close-retry
  }
  const first=error.custody.stagingDirectory;
  writeRuntimeReceipt(out,value(),policy);
  assert.equal(fs.readFileSync(out,'utf8'),expected(value()));
  assert.equal(fs.existsSync(first),true); // retry never erases old evidence
 }));
}
test('equal-length mutation in the second pass is detected by byte digest, not just size',t=>run(t,dir=>{
 const v={text:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'},open=fs.openSync;
 t.mock.method(fs,'openSync',(name,...args)=>{
  const fd=open(name,...args);if(String(name).endsWith('/payload'))v.text='bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
  return fd;
 });
 const out=path.join(dir,'out'),e=quarantined(()=>writeRuntimeReceipt(out,v,policy));
 assert.match(e.cause.message,/OUTPUT_CHANGED/);
 assert.equal(fs.existsSync(out),false);retained(e);
}));
test('ENOSPC after a successful chunk preserves the exact partial inode for recovery',t=>run(t,dir=>{
 const write=fs.writeSync;let calls=0;
 t.mock.method(fs,'writeSync',(...args)=>{
  if(++calls>1)throw Object.assign(Error('disk full after partial output'),{code:'ENOSPC'});
  return write(...args);
 });
 const out=path.join(dir,'out'),e=quarantined(()=>writeRuntimeReceipt(out,{text:'x'.repeat(100)},policy));
 assert.equal(e.cause.code,'ENOSPC');assert.equal(e.custody.writtenBytes,16);
 assert.equal(fs.existsSync(out),false);t.mock.restoreAll();retained(e);
 const stage=fs.statSync(path.join(e.custody.stagingDirectory,'payload'),{bigint:true});
 assert.equal(stage.ino,e.custody.file.ino);assert.equal(stage.size,16n);
}));
test('validation failure after a first output chunk retains quarantine and no destination',t=>run(t,dir=>{
 const v={text:'x'.repeat(100),last:1},write=fs.writeSync;let changed=false;
 t.mock.method(fs,'writeSync',(...args)=>{
  const n=write(...args);
  if(!changed){changed=true;Object.defineProperty(v,'last',{enumerable:true,get(){throw Error('getter must not run');}});}
  return n;
 });
 const out=path.join(dir,'out'),e=quarantined(()=>writeRuntimeReceipt(out,v,policy));
 assert.match(e.cause.message,/ACCESSOR/);assert.equal(fs.existsSync(out),false);retained(e);
}));
test('exclusive publication never overwrites a destination replacement',t=>run(t,dir=>{
 const out=path.join(dir,'out'),link=fs.linkSync;let replacement;
 t.mock.method(fs,'linkSync',(source,dest)=>{
  fs.writeFileSync(dest,'replacement',{flag:'wx'});replacement=fs.statSync(dest,{bigint:true});return link(source,dest);
 });
 const e=quarantined(()=>writeRuntimeReceipt(out,value(),policy));
 assert.equal(e.cause.code,'EEXIST');assert.equal(fs.readFileSync(out,'utf8'),'replacement');
 assert.equal(fs.statSync(out,{bigint:true}).ino,replacement.ino);retained(e);
 assert.equal(inspectRuntimeReceiptQuarantine(e.custody,policy).destinationIdentity,'DIFFERENT_OBJECT');
 assert.throws(()=>writeRuntimeReceipt(out,value(),policy),/EEXIST/);
 assert.equal(fs.readFileSync(out,'utf8'),'replacement');
}));
test('a replaced staging name cannot pass created-inode verification or trigger unlink',t=>run(t,dir=>{
 const open=fs.openSync,close=fs.closeSync;let payload=-1,payloadPath,changed=false;
 t.mock.method(fs,'openSync',(name,...args)=>{
  const fd=open(name,...args);
  if(String(name).endsWith('/payload')){payload=fd;payloadPath=String(name);}
  return fd;
 });
 t.mock.method(fs,'closeSync',fd=>{
  const result=close(fd);
  if(fd===payload&&!changed){
   changed=true;fs.renameSync(payloadPath,payloadPath+'.original');fs.writeFileSync(payloadPath,'replacement',{flag:'wx'});
  }
  return result;
 });
 const out=path.join(dir,'out'),e=quarantined(()=>writeRuntimeReceipt(out,value(),policy));
 assert.match(e.cause.message,/STAGING_CHANGED/);assert.equal(fs.existsSync(out),false);
 t.mock.restoreAll();
 assert.equal(fs.readFileSync(path.join(e.custody.stagingDirectory,'payload'),'utf8'),'replacement');
 assert.equal(fs.readFileSync(path.join(e.custody.stagingDirectory,'payload.original'),'utf8'),expected(value()));
 assert.equal(inspectRuntimeReceiptQuarantine(e.custody,policy).state,'UNVERIFIED_QUARANTINE');
}));
test('post-publication durability failure never deletes an existing or replaced destination',t=>run(t,dir=>{
 const link=fs.linkSync,sync=fs.fsyncSync;let linked=false;
 t.mock.method(fs,'linkSync',(...args)=>{const r=link(...args);linked=true;return r;});
 t.mock.method(fs,'fsyncSync',fd=>{if(linked)throw Object.assign(Error('directory sync'),{code:'EIO'});return sync(fd);});
 const out=path.join(dir,'out'),e=quarantined(()=>writeRuntimeReceipt(out,value(),policy));
 assert.equal(e.custody.publication,'LINKED');assert.equal(e.custody.directoryDurable,false);
 assert.equal(fs.readFileSync(out,'utf8'),expected(value()));t.mock.restoreAll();retained(e);
 assert.equal(inspectRuntimeReceiptQuarantine(e.custody,policy).destinationIdentity,'SAME_OBJECT');
 assert.throws(()=>writeRuntimeReceipt(out,value(),policy),/EEXIST/);
}));
test('directory close failure after publication retains custody and never retries its FD',t=>run(t,dir=>{
 const close=fs.closeSync,link=fs.linkSync;let linked=false,tripped=false,failedFD;
 t.mock.method(fs,'linkSync',(...args)=>{const r=link(...args);linked=true;return r;});
 t.mock.method(fs,'closeSync',fd=>{
  if(linked&&!tripped&&fs.fstatSync(fd).isDirectory()){
   failedFD=fd;tripped=true;close(fd);throw Object.assign(Error('uncertain directory close'),{code:'EIO'});
  }
  assert.notEqual(fd,failedFD);return close(fd);
 });
 const out=path.join(dir,'out'),e=quarantined(()=>writeRuntimeReceipt(out,value(),policy));
 assert.equal(tripped,true);assert.equal(e.custody.publication,'LINKED');
 assert.equal(fs.readFileSync(out,'utf8'),expected(value()));t.mock.restoreAll();retained(e);
}));
test('quarantine recovery identity does not authorize payload read or storage reuse',t=>run(t,dir=>{
 const write=fs.writeSync;t.mock.method(fs,'writeSync',()=>{throw Object.assign(Error('full'),{code:'ENOSPC'});});
 const out=path.join(dir,'out'),e=quarantined(()=>writeRuntimeReceipt(out,value(),policy));
 t.mock.restoreAll();const result=inspectRuntimeReceiptQuarantine(e.custody,policy);
 assert.equal(result.state,'IDENTIFIED_RETAINED_QUARANTINE');assert.equal(result.destinationIdentity,'ABSENT');
 assert.equal(result.canOverwrite,false);assert.equal(result.canRelease,false);
 assert.throws(()=>readRuntimeReceipt(out,policy),/ENOENT/);
 fs.writeFileSync(out,'replacement');const bytes=fs.readFileSync(out);
 assert.equal(inspectRuntimeReceiptQuarantine(e.custody,policy).destinationIdentity,'DIFFERENT_OBJECT');
 assert.deepEqual(fs.readFileSync(out),bytes);
 assert.equal(write,fs.writeSync);
}));
test('public JavaScript fields cannot reset private observer admission counters or closure',()=>{
 const budget=new RuntimeObserverBudget({events:1,bytes:100,eventBytes:60});
 budget.capture({event:'noise'});budget.events=0;budget.bytes=0;budget.closed=false;
 budget.limits={events:Number.MAX_SAFE_INTEGER,bytes:Number.MAX_SAFE_INTEGER,eventBytes:65535};
 assert.throws(()=>budget.capture({event:'noise'}),/EVENT_LIMIT/);
 assert.equal(budget.accounting().events,1);
 budget.close();budget.closed=false;
 assert.throws(()=>budget.snapshot(()=>({})),/CLOSED/);
});
