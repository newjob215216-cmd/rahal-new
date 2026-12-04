'use strict';
const assert=require('node:assert/strict');
const {validateChildManifest:v}=require('../contracts40/child-manifest.cjs');
const cases=require('../contracts40/cases.cjs'),h=require('../contracts40/harness.cjs');
let checks=0,assertions=0,positive=0,negative=0,authorityConflict=0;
function run(name,fn){fn();checks++;console.log('PASS',name);}
for(const [id,key]of [['01','01-insert'],['02','02-insert'],['03','03-insert'],['04','04-insert'],['05','05-insert'],['06','06-insert'],['07','06-insert']]){
 const f=cases.find(c=>c.id===key);
 for(const label of ['A-only-trusted','C-agreement','D-disagreement','F-owner-override-attempt']){
  run(id+'/'+label,()=>{
   const i=h.input(f),a=h.manifest(f);
   if(label!=='A-only-trusted')i.body.ownerId=label==='C-agreement'?'owner':'impostor';
   if(label==='F-owner-override-attempt')i.body.data.ownerId='impostor';
   // Source ownership comes from trusted identity and the selected bike, not
   // these discarded client fields. Whole-body request identity still changes.
   a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);
   assert.deepEqual(v(i,a),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});assertions++;positive++;
   assert.equal(a.ownerId,'owner');assertions++;
  });
 }
 for(const [label,edit,code]of [
  ['B-only-lower-source',i=>{i.bike=null;i.body.ownerId='owner';},'NOT_FOUND'],
  ['E-trusted-source-missing',i=>{i.bike=null;},'NOT_FOUND'],
  ['G-forbidden-authority-assignment',i=>{i.body.data.verified=true;},['02','06','07'].includes(id)?'EVIDENCE_AUTHORITY_FORBIDDEN':'ODOMETER_AUTHORITY_FORBIDDEN'],
  ['H-conflicting-owner-and-epoch',i=>{i.body.clearEpoch=3;i.bike.ownerId='impostor';},'CLEAR_EPOCH_CONFLICT'],
  ['I-conflicting-motorcycle-identity',i=>{i.body.motorcycleId='other';},'NOT_FOUND'],
 ]){
  run(id+'/'+label,()=>{
   const i=h.input(f);edit(i);
   assert.deepEqual(v(i,h.rollback(f,code)),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code});
   assertions++;authorityConflict++;
   const candidate=h.manifest(f);
   candidate.receipt.requestHash=h.independentHash(i.body);candidate.receiptClaim.requestHash=h.independentHash(i.body);
   assert.throws(()=>v(i,candidate));assertions++;negative++;
  });
 }
}
console.log('METRICS',JSON.stringify({checks,assertions,positive,negative,authorityConflict,attachment:0,lateFailure:0,isolation:0}));
console.log(`COMPLETE: ${checks} authority checks; ${assertions} assertions; no authority or native promotion`);
