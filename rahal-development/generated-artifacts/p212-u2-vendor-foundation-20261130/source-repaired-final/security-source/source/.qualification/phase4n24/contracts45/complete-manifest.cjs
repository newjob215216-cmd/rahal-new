'use strict';
const c=require('../rows/core.cjs'),{execute}=require('./manifest.cjs'),{present}=require('../contracts44/presentation.cjs');
const rideFields=['id','motorcycleId','startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','route','startLocation','endLocation','syncStatus','clientRequestId','createdAt','deletedAt','purgeAt'];
const sessionFields=['clientRideId','ownerId','motorcycleId','state','startedAt','stoppedAt','discardAt','distanceKm','durationSeconds','deviceMetadata','deletedAt','purgeAt','updatedAt'];
function row(r,fields){
 c.exact(r,fields);c.json(r);
 for(const key of fields){
  const value=r[key];
  if(['route','startLocation','endLocation','deviceMetadata'].includes(key))continue;
  if(value===null){c.assert(!['id','clientRideId','ownerId','motorcycleId','state','startedAt','updatedAt','createdAt','syncStatus'].includes(key));continue;}
  if(/At$/.test(key))c.time(value);
  else if(['distanceKm','averageSpeedKmh','maxSpeedKmh'].includes(key))c.assert(typeof value==='string'&&/^-?\d+\.\d+$/.test(value));
  else if(key==='durationSeconds')c.assert(Number.isInteger(value));
  else c.assert(typeof value==='string');
 }
}
function executeComplete(frame){
 c.exact(frame,['input','requestAt','auditCreatedAt','returned','failure']);
 c.time(frame.requestAt);c.time(frame.auditCreatedAt);
 c.assert(['PRESENT','ABSENT'].includes(frame.returned));c.json(frame);
 const i=frame.input,cmd=typeof i.body.command==='string'?i.body.command.toUpperCase():null;
 if(i.ride)row(i.ride,rideFields);
 if(i.session)row(i.session,sessionFields);
 c.assert(Number.isInteger(i.bike.currentMileage));
 const recorded=new Date(String(i.body.recordedAt??frame.requestAt)).getTime();
 c.assert(Number.isFinite(recorded)&&recorded<=Date.parse(frame.requestAt)+300000);
 if(!['RESTORE','RESTORE_SAVED','DELETE_SAVED','FINALIZE'].includes(cmd))c.assert(recorded>=Date.parse(frame.requestAt)-30*86400000);
 const effects=execute(i);
 if(frame.returned==='ABSENT'){
  c.assert(['RESTORE','RESTORE_SAVED'].includes(cmd),'ABSENT_RETURN_NOT_GENERAL_SUCCESS_RULE');
  return {branch:cmd==='RESTORE'?'RESTORE':'SAVED_RESTORE',dataClass:'EXPECTED',nativeProofVerified:false,termination:'NOT_ESTABLISHED',committedEffects:'NOT_ESTABLISHED',wire:{status:410,body:{error:'Ride Trash replay window has expired',code:'RIDE_TRASH_EXPIRED'}}};
 }
 for(const audit of effects.auditWrites)audit.createdAt=frame.auditCreatedAt;
 const operations=[
  ...effects.sessionWrites.map(()=> 'session'),
  ...effects.rideWrites.map(()=> 'ride'),
  ...effects.auditWrites.map(()=> 'audit'),
  ...effects.deletionEvents.map(()=> 'deletionEvent'),
  ...effects.Y.map(()=> 'Y'),
  ...effects.publications.map(()=> 'publication'),
  ...(effects.receipt?['receiptResponse']:[]),
 ];
 if(frame.failure!==null){
  c.exact(frame.failure,['at','message']);c.text(frame.failure.message);c.assert(operations.includes(frame.failure.at));
  return {branch:effects.branch,dataClass:'EXPECTED',nativeProofVerified:false,termination:'NOT_ESTABLISHED',committedEffects:'NOT_ESTABLISHED',wire:{status:400,body:{error:frame.failure.message}}};
 }
 const claim=effects.receipt?{ownerId:i.ownerId,operationId:i.body.operationId,requestHash:effects.receipt.requestHash,status:'applied',response:{},createdAt:i.captures.sqlNow}:null;
 return {branch:effects.branch,dataClass:'EXPECTED',nativeProofVerified:false,effects,receiptTransitions:claim?[{before:null,after:claim},{before:claim,after:effects.receipt}]:[],wire:effects.receipt?present('raw-ride',i.body,effects.receipt.response):null};
}
function validateComplete(frame,expected){
 const refs=new Set();function collect(x){if(x&&typeof x==='object'){c.assert(!refs.has(x),'SHARED_SOURCE_OBJECT');refs.add(x);Object.values(x).forEach(collect);}}collect(frame);
 function independent(x){if(x&&typeof x==='object'){c.assert(!refs.has(x),'SHARED_ORACLE');Object.values(x).forEach(independent);}}independent(expected);
 const observed=executeComplete(frame);c.json(expected);c.assert.deepEqual(observed,expected);
 return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={executeComplete,validateComplete};
