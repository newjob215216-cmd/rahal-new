'use strict';
const c=require('../rows/core.cjs');
const {bodyHash}=require('../contracts39/semantic-input.cjs');
const {validate:validateClear}=require('./clear-manifest.cjs');
function validate(i,a){
 const inputs=new Set();
 function collect(v){if(!v||typeof v!=='object'||inputs.has(v))return;inputs.add(v);for(const x of Object.values(v))collect(x);}
 collect(i);
 function independent(v){if(!v||typeof v!=='object')return;c.assert(!inputs.has(v),'SHARED_INPUT_EXPECTATION');for(const x of Object.values(v))independent(x);}
 independent(a);
 c.exact(i,['callback','ownerId','body','receipt','fresh']);
 c.assert(['sync-mutate','sync-clear','raw-ride'].includes(i.callback));c.text(i.ownerId);
 c.json(i.body);
 if(i.fresh?.boundary==='HISTORY_ROUTE')return require('./history-route.cjs').validate(i,a);
 if(i.fresh?.boundary==='REPLAY_ROUTE')return require('./replay-route.cjs').validate(i,a);
 c.text(i.body.operationId);c.assert(i.body.operationId.length<=256);
 c.exact(a,['dataClass','nativeProofVerified','callback','ownerId','operationId','branch','effects','response']);
 c.assert.equal(a.dataClass,'EXPECTED');c.assert.equal(a.nativeProofVerified,false);
 for(const [k,v]of Object.entries({callback:i.callback,ownerId:i.ownerId,operationId:i.body.operationId}))c.assert.equal(a[k],v);
 c.json(a);const hash=bodyHash(i.body);
 if(i.fresh?.boundary==='TRANSACTION_FAILURE'){
  c.exact(i.fresh,['boundary','termination','error']);
  c.assert(['ROLLBACK_CONFIRMED','TERMINATION_UNPROVEN','COMMIT_UNKNOWN'].includes(i.fresh.termination));
  c.assert(['STORAGE','HASH','HISTORY'].includes(i.fresh.error));
  c.assert.equal(a.branch,i.fresh.termination);
  c.assert.deepEqual(a.effects,i.fresh.termination==='ROLLBACK_CONFIRMED'?[]:null);
  let response;
  if(i.fresh.error==='STORAGE')response={status:i.callback==='raw-ride'?400:503,body:{error:i.callback==='raw-ride'?'Ride operation failed':'Storage unavailable'}};
  else if(i.fresh.error==='HASH')response={status:409,body:{error:i.callback==='sync-clear'?'Operation ID hash mismatch':'Operation ID was already used with a different request',code:'IDEMPOTENCY_HASH_MISMATCH'}};
  else {c.assert.equal(i.callback,'sync-mutate');response={status:409,body:{error:'History events require the dedicated history endpoint',code:'HISTORY_EVENT_SYNC_REJECTED'}};}
  c.assert.deepEqual(a.response,response);
  return {dataClass:'EXPECTED',nativeProofVerified:false};
 }
 if(i.receipt!==null){
  if(i.callback==='sync-mutate'){
   c.assert.equal(require('./authority-input.cjs').authorityCode(i.body),null,'AUTHORITY_BEFORE_RECEIPT');
   const {evidence}=require('./history-route.cjs'),service=['maintenance-record','document'].includes(i.body.entityType);
   if(!service||i.receipt.requestHash===hash&&i.body.operation!=='delete')c.assert(!evidence(i.body)&&!evidence(i.body.data),'EVIDENCE_REPLAY_GUARD');
  }
  c.exact(i.receipt,['ownerId','operationId','requestHash','response']);
  c.assert.equal(i.receipt.ownerId,i.ownerId);c.assert.equal(i.receipt.operationId,i.body.operationId);
  c.assert.equal(a.branch,i.receipt.requestHash===hash?'REPLAY':'HASH_MISMATCH');
  c.assert.deepEqual(a.effects,[]);
  c.assert.deepEqual(a.response,i.receipt.requestHash===hash?i.receipt.response:null);
  return {dataClass:'EXPECTED',nativeProofVerified:false};
 }
 if(i.callback==='sync-clear'){
  c.assert.equal(a.branch,'FRESH');
  c.assert.equal(i.fresh.callback,i.callback);c.assert.equal(i.fresh.ownerId,i.ownerId);
  c.assert.equal(i.fresh.operationId,i.body.operationId);c.assert.equal(i.fresh.requestHash,hash);
  c.assert.equal(a.effects.length,1);validateClear(i.fresh,a.effects[0]);
  c.assert.deepEqual(a.response,a.effects[0].receipt.response);
 }else if(i.callback==='sync-mutate'){
  // This boundary is after preceding authority/receipt/epoch guards, not an
  // assertion that arbitrary history input bypasses those guards.
  c.exact(i.fresh,['boundary','lockedEpoch']);
  c.assert.equal(i.fresh.boundary,'AFTER_AUTHORITY_AND_RECEIPT_GUARDS');
  c.assert.equal(i.body.entityType,'history-event');
  c.assert.equal(typeof i.body.motorcycleId,'string');
  c.assert.equal(i.body.clearEpoch,i.fresh.lockedEpoch);
  c.assert.equal(a.branch,'HISTORY_EVENT_SYNC_REJECTED');
  c.assert.deepEqual(a.effects,[]);c.assert.equal(a.response,null);
 }else{
  c.exact(i.fresh,['ride','session','bike','prior','now','requestAt','publicationAt','cursor',...(Object.hasOwn(i.fresh,'captures')?['captures']:[])]);
  const f=i.fresh;
  c.assert.equal(f.ride,null,'LIVE_RIDE_ABSENCE');
  if(f.session){c.assert.equal(f.session.ownerId,i.ownerId);c.assert.equal(f.session.clientRideId,i.body.clientRideId);c.assert.equal(f.session.motorcycleId,f.bike.id);c.assert(['SAVED','DISCARDED'].includes(f.session.state),'STOPPING_BELONGS_TO_ID22');}
  c.assert.equal(typeof i.body.command,'string');c.assert.equal(i.body.command.toUpperCase(),'DELETE_SAVED');c.text(i.body.clientRideId);c.assert(i.body.clientRideId.length<=256);
  c.text(i.body.recordedAt);c.time(f.requestAt);
  c.assert(Number.isFinite(Date.parse(i.body.recordedAt))&&Date.parse(i.body.recordedAt)<=Date.parse(f.requestAt)+300000);
  c.assert.equal(f.bike.ownerId,i.ownerId);c.assert.equal(f.bike.id,i.body.motorcycleId);c.assert.equal(f.bike.deletedAt,null);
  c.time(f.now);c.time(f.publicationAt);c.integer(f.cursor);
  if(f.prior){c.assert.equal(f.prior.ownerId,i.ownerId);c.assert.equal(f.prior.entityType,'ride');c.assert.equal(f.prior.entityId,i.body.clientRideId);}
  const tombstone={id:i.body.clientRideId,motorcycleId:f.bike.id,deletedAt:f.now,purgeAt:new Date(Date.parse(f.now)+604800000).toISOString(),tombstone:true};
  const response={operationId:i.body.operationId,session:f.session,officialRide:tombstone,motorcycle:{id:f.bike.id,currentMileage:f.bike.currentMileage}};
  const effects=[];
  if(!f.prior?.deletedAt){
   const row={ownerId:i.ownerId,entityType:'ride',entityId:i.body.clientRideId,revision:(f.prior?.revision??0)+1,clearEpoch:f.prior?.clearEpoch??0,deletedAt:f.now,payload:{id:i.body.clientRideId,motorcycleId:f.bike.id},updatedAt:f.publicationAt};
   effects.push({kind:'Y',before:f.prior,after:row},{kind:'publication',ownerId:i.ownerId,entityType:'ride',entityId:i.body.clientRideId,revision:row.revision,operation:'delete',payload:{id:i.body.clientRideId,motorcycleId:f.bike.id},cursor:f.cursor});
  }
  effects.push({kind:'receipt',ownerId:i.ownerId,operationId:i.body.operationId,requestHash:hash,response});
  if(f.captures){
   c.exact(f.captures,['changeCreatedAt','receiptCreatedAt']);c.time(f.captures.receiptCreatedAt);
   if(!f.prior?.deletedAt){c.time(f.captures.changeCreatedAt);effects[1].createdAt=f.captures.changeCreatedAt;}
   else c.assert.equal(f.captures.changeCreatedAt,null);
   effects.at(-1).status='applied';effects.at(-1).createdAt=f.captures.receiptCreatedAt;
  }
  c.assert.equal(a.branch,f.prior?.deletedAt?'DUPLICATE_TOMBSTONE':'TOMBSTONE');
  c.assert.deepEqual(a.effects,effects);c.assert.deepEqual(a.response,response);
 }
 return {dataClass:'EXPECTED',nativeProofVerified:false};
}
function boundary(i,a){
 if(!Object.hasOwn(i,'wire'))return validate(i,a);
 c.assert.equal(i.wire,true);
 c.json(a);
 const {wire:requested,...input}=i,{wire,...actual}=a;
 const result=validate(input,actual);
 const expected=i.fresh?.boundary==='TRANSACTION_FAILURE'||i.fresh?.boundary==='HISTORY_ROUTE'?actual.response:require('./presentation.cjs').present(i.callback,i.body,actual.response);
 c.assert.deepEqual(wire,expected);
 return result;
}
module.exports={validate:boundary};
