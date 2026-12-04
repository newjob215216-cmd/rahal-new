'use strict';
const assert=require('node:assert/strict');
const {validateChildManifest}=require('../contracts40/child-manifest.cjs');
const cases=require('../contracts40/cases.cjs');
const {input,manifest}=require('../contracts40/harness.cjs');
let checks=0,assertions=0;
const metrics={positive:0,negative:0,authorityConflict:0,attachment:0,lateFailure:0,isolation:0};
function freeze(value){
 if(value&&typeof value==='object'){for(const item of Object.values(value))freeze(item);Object.freeze(value);}
 return value;
}
function check(id,name,kind,run){run();checks++;metrics[kind]++;console.log('PASS',id,name);}
function equal(a,b){assert.deepEqual(a,b);assertions++;}
function rejects(run){assert.throws(run);assertions++;}
const selection=[
 ['01','01-insert'],['02','02-insert'],['03','03-insert'],['04','04-insert'],
 ['05','05-insert'],['06','06-insert'],['07','06-insert'],
];
for(const [id,key]of selection){
 const fixture=cases.find(c=>c.id===key);
 check(id,'correct independent frozen dimensions','positive',()=>{
  equal(validateChildManifest(freeze(input(fixture)),freeze(manifest(fixture))),
   {dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
 });
 // Every test constructs fresh evidence. Mutation is complete BEFORE the
 // candidate is frozen; no object is reused between assertions.
 for(const dimension of ['Y','publication','receipt']){
  check(id,'correct child wrong '+dimension,'negative',()=>{
   const i=freeze(input(fixture)),a=manifest(fixture);
   if(dimension==='Y')a.Y.after.entityId='foreign';
   if(dimension==='publication')a.publication.entityId='foreign';
   if(dimension==='receipt')a.receipt.operationId='foreign';
   rejects(()=>validateChildManifest(i,freeze(a)));
  });
  check(id,'correct '+dimension+' missing child','negative',()=>{
   const i=freeze(input(fixture)),a=manifest(fixture);a.child=null;
   rejects(()=>validateChildManifest(i,freeze(a)));
  });
 }
 check(id,'valid-shaped dimensions from different operations','negative',()=>{
  const a=manifest(fixture);a.operationId='op-A';a.receipt.operationId='op-B';
  a.receiptClaim.operationId='op-C';
  rejects(()=>validateChildManifest(freeze(input(fixture)),freeze(a)));
 });
 check(id,'input mutation cannot change constructed expected state','positive',()=>{
  const i=input(fixture),a=freeze(manifest(fixture));
  const expectedJSON=JSON.stringify(a);
  i.body.data={name:'changed independently',amount:999};
  equal(JSON.stringify(a),expectedJSON);
  rejects(()=>validateChildManifest(freeze(i),a));
 });
 check(id,'nested input/candidate and payload reference independence','positive',()=>{
  const i=input(fixture),a=manifest(fixture);
  for(const [left,right]of [[a.child.after,a.Y.after.payload],[a.child.after,a.publication.payload],
   [a.publication.payload,a.receipt.response.entity],[a.Y.after.payload,a.publication.payload],
   [i.body.data,a.child.after],[i.claimSelected,a.claim?.before]]){
   if(left===null||right===undefined)continue;
   assert.notStrictEqual(left,right);assertions++;
  }
  equal(validateChildManifest(freeze(i),freeze(a)),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
 });
}
console.log('METRICS',JSON.stringify({checks,assertions,...metrics}));
console.log(`COMPLETE: ${checks} checks; ${assertions} assertions; separation only, completeness not established`);
