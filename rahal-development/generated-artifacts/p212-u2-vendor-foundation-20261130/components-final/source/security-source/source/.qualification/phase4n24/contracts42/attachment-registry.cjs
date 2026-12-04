'use strict';
const h=require('../contracts40/harness.cjs'),cases=require('../contracts40/cases.cjs');
const {setup}=require('./late-registry.cjs');
function registry(){
 const tests={};
 for(const [id,key,path]of [['02','02-insert','receiptUrl'],['05','05-insert','photoUrl'],['06','06-insert','storageKey'],
  ['07','02-insert','receiptUrl'],['07','05-insert','photoUrl'],['07','06-insert','storageKey']]){
  const fixture=cases.find(c=>c.id===key);
  for(const [name,edit,code]of [
   ['missing',i=>i.claimSelected=null,'INVALID_SYNC_ENTITY'],
   ['owner',i=>i.claimSelected.ownerId='foreign','INVALID_SYNC_ENTITY'],
   ['motorcycle',i=>i.claimSelected.motorcycleId='foreign','INVALID_SYNC_ENTITY'],
   ['mismatch',i=>i.claimSelected.objectPath='/foreign','INVALID_SYNC_ENTITY'],
   ['already-consumed',i=>i.claimSelected.status='CONSUMED','INVALID_SYNC_ENTITY'],
   ['metadata-invalid',i=>i.claimSelected.mimeType=' \t','INVALID_SYNC_ENTITY'],
   ['type',i=>i.body.data[path]=17,'INVALID_SYNC_ENTITY'],
   ['epoch',i=>i.body.clearEpoch=99,'CLEAR_EPOCH_CONFLICT'],
  ]){
   tests[`${id}/attachment/${path}/${name}`]=api=>{
    const [i,a]=setup(key,path);edit(i);
    api.accept(i,h.rollback(fixture,code),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code});
    api.reject(i,a);
   };
  }
  for(const [name,edit]of [
   ['wrong-claim',i=>i.claimAtConsume.id='foreign'],
   ['malformed',i=>i.claimSelected.expiresAt={bad:true}],
   ['metadata-missing',i=>delete i.claimSelected.mimeType],
   ['operation',i=>i.captures.operationId='foreign'],
  ])tests[`${id}/attachment/${path}/${name}`]=api=>{const [i,a]=setup(key,path);edit(i);api.reject(i,a);};
  tests[`${id}/attachment/${path}/duplicate`]=api=>{
   const [i,a]=setup(key,path);
   i.claimAtConsume.status='CONSUMED';i.claimAtConsume.consumedAt='2026-10-08T10:00:02.500Z';
   const forged=structuredClone(a);a.claim=null;a.claimOutcome='NO_MATCH_AT_UPDATE';
   api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});api.reject(i,forged);
  };
  // Missing lifecycle-stage cells remain missing until their state-specific
  // assertions exist. Successful final consumption cannot prove prior stages.
  tests[`${id}/attachment/${path}/applied`]=api=>{
   const [i,a]=setup(key,path);api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
   const fake=structuredClone(a);fake.claim=null;api.reject(i,fake);
  };
  for(const [name,failureAt,termination,events,status,forbidden]of [
   ['available',null,'COMMIT_CONFIRMED',['CLAIM_AVAILABLE','CLAIMED','CONSUMED','DOMAIN_WRITTEN','Y_WRITTEN','PUBLICATION_WRITTEN','RECEIPT_WRITTEN','APPLIED'],'APPLIED','CLAIM_AVAILABLE'],
   ['claimed',null,'COMMIT_CONFIRMED',['CLAIM_AVAILABLE','CLAIMED','CONSUMED','DOMAIN_WRITTEN','Y_WRITTEN','PUBLICATION_WRITTEN','RECEIPT_WRITTEN','APPLIED'],'APPLIED','CLAIMED'],
   ['consumed',null,'COMMIT_CONFIRMED',['CLAIM_AVAILABLE','CLAIMED','CONSUMED','DOMAIN_WRITTEN','Y_WRITTEN','PUBLICATION_WRITTEN','RECEIPT_WRITTEN','APPLIED'],'APPLIED','CONSUMED'],
   ['failed-before','before-consume','ROLLBACK_CONFIRMED',['CLAIM_AVAILABLE','CLAIMED','FAILED_BEFORE_CONSUMPTION','ROLLED_BACK'],'ROLLED_BACK','FAILED_BEFORE_CONSUMPTION'],
   ['failed-after','domain','ROLLBACK_CONFIRMED',['CLAIM_AVAILABLE','CLAIMED','CONSUMED','FAILED_AFTER_CONSUMPTION','ROLLED_BACK'],'ROLLED_BACK','FAILED_AFTER_CONSUMPTION'],
  ])tests[`${id}/attachment/${path}/${name}`]=api=>{
   const [command,plan]=setup(key,path);
   const i={command,execution:{dataClass:'EXPECTED',observed:false,failureAt,termination}};
   const a={dataClass:'EXPECTED',observed:false,plan,events:[...events],final:{status,effects:status==='APPLIED'?structuredClone(plan):[]}};
   api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:status});
   const fake=structuredClone(a);fake.events=fake.events.filter(state=>state!==forbidden);api.reject(i,fake);
  };
  if(id!=='07')for(const variant of ['canonical','missing','null','undefined','empty','string','number','boolean','object','array','malformed','extra']){
   tests[`${id}/request/${path}/${variant}`]=api=>{
    const [i,a]=setup(key,path);
    const values={null:null,undefined:undefined,empty:'',string:'not-the-recorded-value',number:17,boolean:true,object:{unrelated:true},array:['unrelated'],malformed:'\0'};
    if(variant==='missing')delete i.body.data[path];
    else if(variant==='extra')i.body.data.presentation='ignored';
    else if(variant!=='canonical')i.body.data[path]=values[variant];
    if(variant==='undefined'){api.reject(i,a);return;}
    if(['missing','null'].includes(variant)){
     if(path==='storageKey'){api.accept(i,h.rollback(fixture,'STORAGE_CONSTRAINT'),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'STORAGE_CONSTRAINT'});return;}
     a.claim=null;a.claimOutcome='NOT_REQUESTED';
     for(const row of [a.child.after,a.Y.after.payload,a.publication.payload,a.receipt.response.entity])row[path]=null;
    }else if(!['canonical','extra'].includes(variant)){
     api.accept(i,h.rollback(fixture,'INVALID_SYNC_ENTITY'),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'INVALID_SYNC_ENTITY'});api.reject(i,a);return;
    }
    a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);
    api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
   };
  }
 }
 return tests;
}
module.exports={registry};
