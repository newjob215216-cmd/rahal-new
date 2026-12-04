'use strict';
const {independentHash}=require('../contracts40/harness.cjs');
const cp=x=>JSON.parse(JSON.stringify(x));
function input(command){
 return {callback:'raw-ride',boundary:command==='FINALIZE'?'finalizeDiscard':'post-preflight-command',ownerId:'owner',epoch:'epoch',body:{operationId:'op',clientRideId:'ride',motorcycleId:'bike',command,recordedAt:'2026-10-09T09:00:00.000Z'},now:'2026-10-09T10:00:00.000Z',bike:{id:'bike',ownerId:'owner',deletedAt:null,currentMileage:'100.000'},
 session:JSON.parse('{"clientRideId":"ride","ownerId":"owner","motorcycleId":"bike","state":"STOPPING","startedAt":"2026-10-09T08:00:00.000Z","stoppedAt":"2026-10-09T08:30:00.000Z","discardAt":null,"distanceKm":"12.000","durationSeconds":1800,"deviceMetadata":{"device":"phone"},"deletedAt":null,"purgeAt":null,"updatedAt":"2026-10-09T08:30:00.000Z"}'),
 ride:null,prior:null,event:null,auditPrior:null,captures:{sqlNow:'2026-10-09T09:59:59.999Z',publicationAt:'2026-10-09T10:00:00.001Z',cursor:41,auditId:'11111111-1111-4111-8111-111111111111'}};
}
function session(){
 return JSON.parse('{"clientRideId":"ride","ownerId":"owner","motorcycleId":"bike","state":"STOPPING","startedAt":"2026-10-09T08:00:00.000Z","stoppedAt":"2026-10-09T08:30:00.000Z","discardAt":null,"distanceKm":"12.000","durationSeconds":1800,"deviceMetadata":{"device":"phone"},"deletedAt":null,"purgeAt":null,"updatedAt":"2026-10-09T08:30:00.000Z"}');
}
function expected(command,branch){
 return {dataClass:'EXPECTED',nativeProofVerified:false,callback:'raw-ride',ownerId:'owner',epoch:'epoch',operationId:'op',branch,sessionWrites:[],rideWrites:[],auditWrites:[],deletionEvents:[],Y:[],publications:[],
 receipt:{ownerId:'owner',operationId:'op',requestHash:independentHash({operationId:'op',clientRideId:'ride',motorcycleId:'bike',command,recordedAt:'2026-10-09T09:00:00.000Z'}),status:'applied',createdAt:'2026-10-09T09:59:59.999Z',response:{operationId:'op',session:session(),officialRide:null,motorcycle:{id:'bike',currentMileage:'100.000'}}}};
}
function audit(){return {id:'11111111-1111-4111-8111-111111111111',clientRideId:'ride',ownerId:'owner',motorcycleId:'bike',event:'DISCARDED',startedAt:'2026-10-09T08:00:00.000Z',discardedAt:'2026-10-09T10:00:00.000Z',distanceKm:'12.000',durationSeconds:1800,reason:'rider_discarded',deviceMetadata:{device:'phone'}};}
function publication(a,payload,deletedAt,prior=null,revision=1,clearEpoch=0){
 a.Y=[{before:cp(prior),after:{ownerId:'owner',entityType:'ride',entityId:'ride',revision,clearEpoch,deletedAt,payload:cp(payload),updatedAt:'2026-10-09T10:00:00.001Z'}}];
 a.publications=[{cursor:41,ownerId:'owner',entityType:'ride',entityId:'ride',operation:deletedAt?'delete':'upsert',revision,payload:cp(payload),createdAt:'2026-10-09T09:59:59.999Z'}];
}
function noRow(stopping=true){
 const i=input('DELETE_SAVED'),a=expected('DELETE_SAVED',stopping?'NO_ROW_STOPPING':'NO_ROW_DUPLICATE');
 if(stopping){
  a.sessionWrites=[{before:session(),after:{...session(),state:'DISCARDED',deletedAt:'2026-10-09T10:00:00.000Z',purgeAt:'2026-10-16T10:00:00.000Z',updatedAt:'2026-10-09T10:00:00.000Z'}}];
  a.receipt.response.session={...session(),state:'DISCARDED',deletedAt:'2026-10-09T10:00:00.000Z',purgeAt:'2026-10-16T10:00:00.000Z',updatedAt:'2026-10-09T10:00:00.000Z'};
  a.auditWrites=[audit()];publication(a,{id:'ride',motorcycleId:'bike'},'2026-10-09T10:00:00.000Z');
 }else{
  i.session=null;a.receipt.response.session=null;
  i.prior={ownerId:'owner',entityType:'ride',entityId:'ride',revision:5,clearEpoch:3,deletedAt:'2026-10-08T10:00:00.000Z'};
 }
 a.receipt.response.officialRide={id:'ride',motorcycleId:'bike',deletedAt:'2026-10-09T10:00:00.000Z',purgeAt:'2026-10-16T10:00:00.000Z',tombstone:true};return {i,a};
}
function rideInput(){return JSON.parse('{"id":"ride","motorcycleId":"bike","startedAt":"2026-10-09T08:00:00.000Z","endedAt":"2026-10-09T08:30:00.000Z","distanceKm":"12.000","durationSeconds":1800,"averageSpeedKmh":24,"maxSpeedKmh":50,"route":[{"lat":1,"lng":2}],"startLocation":"A","endLocation":"B","syncStatus":"synced","clientRequestId":"ride","createdAt":"2026-10-09T08:30:00.000Z","deletedAt":null,"purgeAt":null}');}
function rideExpected(){return {id:'ride',motorcycleId:'bike',startedAt:'2026-10-09T08:00:00.000Z',endedAt:'2026-10-09T08:30:00.000Z',distanceKm:'12.000',durationSeconds:1800,averageSpeedKmh:24,maxSpeedKmh:50,route:[{lat:1,lng:2}],startLocation:'A',endLocation:'B',syncStatus:'synced',clientRequestId:'ride',createdAt:'2026-10-09T08:30:00.000Z',deletedAt:null,purgeAt:null};}
function saved(kind){
 const command=kind==='restore'?'RESTORE_SAVED':'DELETE_SAVED',i=input(command),a=expected(command,{fresh:'SAVED_DELETE',duplicate:'SAVED_DUPLICATE',restore:'SAVED_RESTORE'}[kind]);
 i.session=null;i.ride=rideInput();a.receipt.response.session=null;
 const deleted={...rideExpected(),deletedAt:'2026-10-09T09:00:00.000Z',purgeAt:'2026-10-16T09:00:00.000Z'};
 if(kind!=='fresh'){i.ride.deletedAt='2026-10-09T09:00:00.000Z';i.ride.purgeAt='2026-10-16T09:00:00.000Z';}
 if(kind==='fresh'){
  a.rideWrites=[{before:rideExpected(),after:cp(deleted)}];a.deletionEvents=[{before:null,after:{rideId:'ride',ownerId:'owner',recordedAt:'2026-10-09T09:00:00.000Z'}}];
  publication(a,{id:'ride',motorcycleId:'bike',startedAt:'2026-10-09T08:00:00.000Z',endedAt:'2026-10-09T08:30:00.000Z',distanceKm:'12.000',durationSeconds:1800},'2026-10-09T10:00:00.000Z');
 }else if(kind==='restore'){
  i.event={rideId:'ride',ownerId:'owner',recordedAt:'2026-10-09T09:00:00.000Z'};
  a.rideWrites=[{before:cp(deleted),after:rideExpected()}];a.deletionEvents=[{before:{rideId:'ride',ownerId:'owner',recordedAt:'2026-10-09T09:00:00.000Z'},after:null}];publication(a,rideExpected(),null);
 }
 a.receipt.response.officialRide=kind==='restore'?rideExpected():cp(deleted);return {i,a};
}
function command(name){
 const i=input(name),a=expected(name,name),before=session();let after;
 if(name==='PAUSE'){i.session.state='ACTIVE';before.state='ACTIVE';after={...session(),state:'PAUSED',updatedAt:'2026-10-09T10:00:00.000Z'};}
 if(name==='RESUME'){i.session.state='PAUSED';before.state='PAUSED';after={...session(),state:'ACTIVE',updatedAt:'2026-10-09T10:00:00.000Z'};}
 if(name==='STOP'){i.session.state='ACTIVE';before.state='ACTIVE';after={...session(),stoppedAt:'2026-10-09T10:00:00.000Z',updatedAt:'2026-10-09T10:00:00.000Z'};}
 if(name==='DISCARD')after={...session(),discardAt:'2026-10-09T09:00:10.000Z',updatedAt:'2026-10-09T10:00:00.000Z'};
 if(name==='UNDO'){i.session.discardAt='2026-10-09T10:00:05.000Z';before.discardAt='2026-10-09T10:00:05.000Z';after={...session(),updatedAt:'2026-10-09T10:00:00.000Z'};}
 if(name==='RESTORE'){
  Object.assign(i.session,{state:'DISCARDED',deletedAt:'2026-10-09T08:30:00.000Z',purgeAt:'2026-10-16T08:30:00.000Z'});
  Object.assign(before,{state:'DISCARDED',deletedAt:'2026-10-09T08:30:00.000Z',purgeAt:'2026-10-16T08:30:00.000Z'});after={...session(),updatedAt:'2026-10-09T10:00:00.000Z'};
 }
 if(name==='FINALIZE'){a.branch='FINALIZE_BOUNDARY';a.auditWrites=[audit()];a.receipt=null;after={...session(),state:'DISCARDED',deletedAt:'2026-10-09T10:00:00.000Z',purgeAt:'2026-10-16T10:00:00.000Z',updatedAt:'2026-10-09T10:00:00.000Z'};}
 a.sessionWrites=[{before,after}];if(a.receipt)a.receipt.response.session=cp(after);return {i,a};
}
function start(){
 const i=input('START'),a=expected('START','START');i.session=null;
 const row={clientRideId:'ride',ownerId:'owner',motorcycleId:'bike',state:'ACTIVE',startedAt:'2026-10-09T10:00:00.000Z',stoppedAt:null,discardAt:null,distanceKm:'0.000',durationSeconds:0,deviceMetadata:null,deletedAt:null,purgeAt:null,updatedAt:'2026-10-09T10:00:00.000Z'};
 a.sessionWrites=[{before:null,after:cp(row)}];a.receipt.response.session=cp(row);return {i,a};
}
module.exports={noRow,saved,command,start,cp};
