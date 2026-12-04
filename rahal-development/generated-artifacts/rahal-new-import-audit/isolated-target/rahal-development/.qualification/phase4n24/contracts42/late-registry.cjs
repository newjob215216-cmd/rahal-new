'use strict';
const cases=require('../contracts40/cases.cjs'),h=require('../contracts40/harness.cjs');
// Independent literal sequences; not imported from the staged validator.
const vectors=[
 ['not-consumed-failure','before-consume','ROLLBACK_CONFIRMED',['CLAIM_AVAILABLE','CLAIMED','FAILED_BEFORE_CONSUMPTION','ROLLED_BACK'],'ROLLED_BACK'],
 ['consumed-failure','Y','ROLLBACK_CONFIRMED',['CLAIM_AVAILABLE','CLAIMED','CONSUMED','DOMAIN_WRITTEN','FAILED_AFTER_CONSUMPTION','ROLLED_BACK'],'ROLLED_BACK'],
 ['domain-success-later-failure','receipt','ROLLBACK_CONFIRMED',['CLAIM_AVAILABLE','CLAIMED','CONSUMED','DOMAIN_WRITTEN','Y_WRITTEN','PUBLICATION_WRITTEN','FAILED_AFTER_CONSUMPTION','ROLLED_BACK'],'ROLLED_BACK'],
 ['domain-failure','domain','ROLLBACK_CONFIRMED',['CLAIM_AVAILABLE','CLAIMED','CONSUMED','FAILED_AFTER_CONSUMPTION','ROLLED_BACK'],'ROLLED_BACK'],
 ['success',null,'COMMIT_CONFIRMED',['CLAIM_AVAILABLE','CLAIMED','CONSUMED','DOMAIN_WRITTEN','Y_WRITTEN','PUBLICATION_WRITTEN','RECEIPT_WRITTEN','APPLIED'],'APPLIED'],
 ['termination-unproven','publication','TERMINATION_UNPROVEN',['CLAIM_AVAILABLE','CLAIMED','CONSUMED','DOMAIN_WRITTEN','Y_WRITTEN','FAILED_AFTER_CONSUMPTION'],'UNPROVEN'],
];
function setup(fixtureId,field){
 const fixture=cases.find(c=>c.id===fixtureId),i=h.input(fixture),a=h.manifest(fixture);
 i.body.data[field]='/objects/proof';i.claimSelected=h.claim();i.claimAtConsume=h.claim();
 a.child.after[field]='/objects/proof';a.Y.after.payload[field]='/objects/proof';
 a.publication.payload[field]='/objects/proof';a.receipt.response.entity[field]='/objects/proof';
 a.claim=h.manifest(cases.find(c=>c.id==='06-insert')).claim;a.claimOutcome='CONSUMED';
 a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);
 return [i,a];
}
function registry(){
 const tests={};
 for(const [id,fixture,field]of [['02','02-insert','receiptUrl'],['05','05-insert','photoUrl'],['06','06-insert','storageKey'],
  ['07','02-insert','receiptUrl'],['07','05-insert','photoUrl'],['07','06-insert','storageKey']]){
  for(const [name,failureAt,termination,events,status]of vectors){
   tests[`${id}/late/${field}/${name}`]=api=>{
    const [command,plan]=setup(fixture,field);
    const input={command,execution:{dataClass:'EXPECTED',observed:false,failureAt,termination}};
    const actual={dataClass:'EXPECTED',observed:false,plan,events:[...events],
     final:{status,effects:status==='ROLLED_BACK'?[]:status==='UNPROVEN'?null:structuredClone(plan)}};
    api.accept(input,actual,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:status});
    const forged=structuredClone(actual);
    forged.final={status:status==='APPLIED'?'ROLLED_BACK':'APPLIED',effects:status==='APPLIED'?[]:structuredClone(plan)};
    api.reject(input,forged);
   };
  }
 }
 return tests;
}
module.exports={registry,setup};
