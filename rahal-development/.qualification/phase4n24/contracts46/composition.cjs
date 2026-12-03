'use strict';
const c=require('../rows/core.cjs'),{execute:ride}=require('../contracts45/manifest.cjs'),{bodyHash}=require('../contracts39/semantic-input.cjs');
function execute(i){
 c.assert.equal(i.id,'30');const n=i.next,cmd=n.body.command;
 c.assert.equal(i.finalizer.ownerId,i.ownerId);c.assert.equal(n.ownerId,i.ownerId);c.assert.equal(i.finalizer.epoch,n.epoch);c.assert.equal(i.finalizer.body.operationId,n.body.operationId);
 c.assert.equal(i.finalizer.now,n.now);c.assert.deepEqual(i.finalizer.session,i.session);
 c.assert.equal(i.finalizer.captures.sqlNow,n.captures.sqlNow);
 const out={id:'30',dataClass:'EXPECTED',nativeProofVerified:false,ownerId:i.ownerId,operationId:i.operationId,prelude:null,next:null,response:null,termination:'NOT_ESTABLISHED',committedEffects:'not established'};
 if(cmd==='UNDO'){out.response={status:409,body:{error:'Undo window expired',code:'UNDO_EXPIRED'}};return out;}
 c.assert.equal(i.session.state,'STOPPING');c.assert(Date.parse(i.session.discardAt)<=Date.parse(n.now));
 out.prelude=ride(i.finalizer);
 for(const a of out.prelude.auditWrites)a.createdAt=i.finalizer.captures.sqlNow;
 c.assert.deepEqual(n.session,out.prelude.sessionWrites[0].after);
 const failure=(status,error,code)=>{out.response={status,body:code?{error,code}:{error}};return out;};
 if(cmd==='START')return failure(409,'Ride already exists','RIDE_EXISTS');
 if(['PAUSE','RESUME','STOP','SAVE'].includes(cmd))return failure(409,`Invalid ride transition DISCARDED -> ${{PAUSE:'PAUSED',RESUME:'ACTIVE',STOP:'STOPPING',SAVE:'SAVED'}[cmd]}`);
 if(cmd==='RESTORE_SAVED')return failure(404,'Ride not found','NOT_FOUND');
 if(cmd==='DELETE_SAVED'&&n.ride)return failure(409,'Ride is not saved','RIDE_NOT_SAVED');
 if(cmd==='UNKNOWN')return failure(409,'Unknown ride command','INVALID_COMMAND');
 if(cmd==='DELETE_SAVED'&&!n.prior){
  const payload={id:n.body.clientRideId,motorcycleId:n.bike.id};
  const second={dataClass:'EXPECTED',nativeProofVerified:false,callback:'raw-ride',ownerId:n.ownerId,epoch:n.epoch,operationId:n.body.operationId,branch:'FINALIZED_NO_ROW_DELETE',sessionWrites:[],rideWrites:[],auditWrites:[],deletionEvents:[],Y:[{before:null,after:{ownerId:n.ownerId,entityType:'ride',entityId:n.body.clientRideId,revision:1,clearEpoch:0,deletedAt:n.now,payload,updatedAt:n.captures.publicationAt}}],publications:[{cursor:n.captures.cursor,ownerId:n.ownerId,entityType:'ride',entityId:n.body.clientRideId,operation:'delete',revision:1,payload,createdAt:n.captures.sqlNow}],receipt:{ownerId:n.ownerId,operationId:n.body.operationId,requestHash:bodyHash(n.body),status:'applied',createdAt:n.captures.sqlNow,response:{operationId:n.body.operationId,session:n.session,officialRide:{...payload,deletedAt:n.now,purgeAt:new Date(Date.parse(n.now)+604800000).toISOString(),tombstone:true},motorcycle:{id:n.bike.id,currentMileage:n.bike.currentMileage}}}};
  out.next=second;
 }else out.next=ride(n);
 out.response=out.next.receipt.response;
 if(i.failure!==null){
  c.assert(['audit','session','receiptResponse'].includes(i.failure));
  if(i.failure==='audit')c.assert(out.prelude.auditWrites.length);
  return {id:'30',dataClass:'EXPECTED',nativeProofVerified:false,ownerId:i.ownerId,operationId:i.operationId,termination:'NOT_ESTABLISHED',committedEffects:'not established',response:{status:400,body:{error:'Synthetic statement failure'}}};
 }
 return out;
}
module.exports={execute};
