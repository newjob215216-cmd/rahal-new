'use strict';
const {independentHash}=require('../contracts40/harness.cjs');
const {full}=require('../contracts45/complete-vectors.cjs');
function base(id){return {dataClass:'EXPECTED',nativeProofVerified:false,id,ownerId:'owner',operationId:'op',effects:[],response:null,termination:'NOT_ESTABLISHED'};}
function vector(id){
 const a=base(id);let i={id,ownerId:'owner',operationId:'op'};
 if(id==='29'){
  Object.assign(i,{command:'SAVE',session:{state:'STOPPING',ownerId:'owner',motorcycleId:'bike',clientRideId:'ride',startedAt:'2026-10-09T08:00:00.000Z',distanceKm:'0.000',durationSeconds:0},bike:{id:'bike',ownerId:'owner',deletedAt:null},tombstone:false,insertReturned:true,termination:'NOT_ESTABLISHED',persistedRide:{createdAt:'2026-10-09T09:00:00.000Z',route:null},endedAt:null,now:'2026-10-09T10:00:00.000Z',sqlNow:'2026-10-09T09:00:00.000Z',responseMotorcycle:{id:'bike',currentMileage:'100.0'}});
  const before={state:'STOPPING',ownerId:'owner',motorcycleId:'bike',clientRideId:'ride',startedAt:'2026-10-09T08:00:00.000Z',distanceKm:'0.000',durationSeconds:0};
  const after={...before,state:'SAVED',stoppedAt:'2026-10-09T10:00:00.000Z',updatedAt:'2026-10-09T10:00:00.000Z'};
  const row={createdAt:'2026-10-09T09:00:00.000Z',route:null,id:'ride',motorcycleId:'bike',startedAt:'2026-10-09T08:00:00.000Z',endedAt:'2026-10-09T10:00:00.000Z',distanceKm:'0.000',durationSeconds:0,syncStatus:'synced',clientRequestId:'ride'};
  a.response={operationId:'op',session:after,officialRide:row,motorcycle:{id:'bike',currentMileage:'100.0'}};
  a.effects=[{dimension:'RIDE',after:row},{dimension:'SESSION',before,after},{dimension:'RECEIPT_RESPONSE',ownerId:'owner',operationId:'op',response:a.response}];
 }
 if(id==='30'){
  const f=full('28','FINALIZE');f.frame.input.session.discardAt='2026-10-09T09:00:10.000Z';
  const next=full('28','DISCARD');
  Object.assign(next.frame.input.session,{state:'DISCARDED',deletedAt:'2026-10-09T09:00:10.000Z',purgeAt:'2026-10-16T09:00:10.000Z',updatedAt:'2026-10-09T10:00:00.000Z'});
  Object.assign(i,{command:'AUTOMATIC_FINALIZATION',session:{...f.frame.input.session},now:'2026-10-09T10:00:00.000Z',finalizer:f.frame.input,next:next.frame.input});
  const first=f.expected.effects;delete first.auditWrites[0].createdAt;
  first.sessionWrites[0].before.discardAt='2026-10-09T09:00:10.000Z';
  first.sessionWrites[0].after.deletedAt='2026-10-09T09:00:10.000Z';first.sessionWrites[0].after.purgeAt='2026-10-16T09:00:10.000Z';
  const second=next.expected.effects;second.branch='DISCARD_DUPLICATE';second.sessionWrites=[];
  Object.assign(second.receipt.response.session,{state:'DISCARDED',discardAt:null,deletedAt:'2026-10-09T09:00:10.000Z',purgeAt:'2026-10-16T09:00:10.000Z',updatedAt:'2026-10-09T10:00:00.000Z'});
  a.effects=[{dimension:'PRE_COMMAND_FINALIZATION',manifest:first},{dimension:'SUBSEQUENT_COMMAND',manifest:second}];a.response=second.receipt.response;
 }
 if(id==='31'){Object.assign(i,{command:'CODEC_BOUNDARY',instant:'2026-10-09T08:00:00.123456Z',lowerInstant:'2026-10-09T08:00:00.123455Z',distanceKm:'3.0045',speed:'24.05'});a.response={instant:'2026-10-09T08:00:00.123456Z',distanceKm:'3.005',speed:'24.1'};}
 if(id==='32'){
  Object.assign(i,{command:'HISTORICAL_RECEIPT',body:{operationId:'op',command:'SAVE',clientRideId:'ride'},receipt:{ownerId:'owner',operationId:'op',requestHash:independentHash({operationId:'op',command:'SAVE',clientRideId:'ride'}),response:{operationId:'op',session:null,officialRide:null,motorcycle:null}}});
  a.response={operationId:'op',session:null,officialRide:null,motorcycle:null};
 }
 if(id==='33'){
  Object.assign(i,{command:'CATALOG_CREATE',request:{configurationId:'cfg',manufacturer:' Honda ',model:null,modelYear:null,variant:null,market:null,language:null},catalog:[{id:'cfg',supported:true,manufacturer:'Honda',model:'CB',modelYear:2026,engineSize:'500',variant:null,market:null,language:null}],canonical:{configurationId:'cfg',identityType:'CATALOG',manufacturer:'Honda',model:'CB',modelYear:2026,engineSize:'500'},privateId:'bike',suppliedId:'bike',existing:true});
  const canonical={configurationId:'cfg',identityType:'CATALOG',manufacturer:'Honda',model:'CB',modelYear:2026,engineSize:'500'};a.effects=[{dimension:'CATALOG_VALIDATION',canonical}];a.response={privateId:'bike',existing:true,canonical};
 }
 if(id==='34'){Object.assign(i,{command:'RESERVE_IDENTITY',privateId:'bike',existingBefore:{id:'bike',ownerId:'owner'},attempts:[],termination:'NOT_ESTABLISHED'});a.response={row:{id:'bike',ownerId:'owner'},created:false};}
 if(id==='35'){Object.assign(i,{command:'OWNERSHIP_INSERT',createdRow:{id:'bike',ownerId:'owner'},tableAvailable:true,conflict:false,generatedId:'11111111-1111-4111-8111-111111111111',createdAt:'2026-10-09T09:00:00.000Z'});a.effects=[{dimension:'OWNERSHIP',after:{id:'11111111-1111-4111-8111-111111111111',motorcycleId:'bike',ownerId:'owner',status:'CURRENT',createdAt:'2026-10-09T09:00:00.000Z'}}];a.response={row:{id:'bike',ownerId:'owner'},created:true};}
 return {i,a};
}
module.exports={vector};
