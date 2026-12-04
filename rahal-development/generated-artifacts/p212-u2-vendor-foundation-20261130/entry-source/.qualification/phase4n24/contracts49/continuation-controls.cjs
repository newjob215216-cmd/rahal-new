'use strict';
const assert=require('node:assert/strict');
function validateRecord(r){
 assert(r.source&&r.input&&r.independentExpected&&r.observed);
 assert.notEqual(r.input,r.independentExpected);
 assert.deepEqual(r.observed,r.independentExpected);
}
async function run(){
 const result=await require('./continuation-run.cjs').run();let assertions=0;
 for(const g of Object.values(result.groups))for(const record of g.trace){
  validateRecord(record);assertions++;
  for(const key of ['source','input','independentExpected','observed']){
   const bad=structuredClone(record);delete bad[key];assert.throws(()=>validateRecord(bad));assertions++;
  }
  const bad=structuredClone(record);bad.observed.generated=['fabricated'];assert.throws(()=>validateRecord(bad));assertions++;
 }
 assert.equal(result.groups.cursor.remainingCallbacks.length,4);assertions++;
 assert(Object.values(result.perId).every(v=>v.status==='BLOCKED — FIXTURE DEFECT'&&v.missing.length));assertions++;
 console.log(JSON.stringify({assertions,status:'PASS',scope:'trace-record controls; full closure gate not implemented',nativeProofVerified:false}));
}
run().catch(e=>{console.error(e);process.exitCode=1;});
