'use strict';
const {independentHash}=require('../contracts40/harness.cjs');
const cp=v=>JSON.parse(JSON.stringify(v));
function shell(callback){return {dataClass:'EXPECTED',nativeProofVerified:false,callback,ownerId:'owner',operationId:'op',branch:'REPLAY',effects:[],response:null};}
function replay(callback,mismatch=false){
 const body={operationId:'op',operation:'delete',entityType:'history-event',clearEpoch:1};
 const i={callback,ownerId:'owner',body,receipt:{ownerId:'owner',operationId:'op',requestHash:mismatch?'0'.repeat(64):independentHash({operationId:'op',operation:'delete',entityType:'history-event',clearEpoch:1}),response:{operationId:'op',historical:{oldEpoch:1}}},fresh:null};
 const a=shell(callback);a.branch=mismatch?'HASH_MISMATCH':'REPLAY';
 a.response=mismatch?null:{operationId:'op',historical:{oldEpoch:1}};
 return {i,a};
}
function history(){
 const i={callback:'sync-mutate',ownerId:'owner',body:{operationId:'op',entityType:'history-event',motorcycleId:'bike',clearEpoch:4},receipt:null,fresh:{boundary:'AFTER_AUTHORITY_AND_RECEIPT_GUARDS',lockedEpoch:4}};
 const a=shell('sync-mutate');a.branch='HISTORY_EVENT_SYNC_REJECTED';return {i,a};
}
function clear(){
 const i={callback:'sync-clear',ownerId:'owner',body:{operationId:'op'},receipt:null,fresh:{
  callback:'sync-clear',operationId:'op',ownerId:'owner',ownershipEpoch:'ownership',requestHash:independentHash({operationId:'op'}),clearEpoch:4,
  now:'2026-10-08T10:00:00.000Z',sqlNow:'2026-10-08T09:59:59.000Z',publicationTimes:{},bikes:[],entities:[],privacy:{passport:[],sale:[],transfer:[],evidence:[]}}};
 const a=shell('sync-clear');a.branch='FRESH';
 a.effects=[{dataClass:'EXPECTED',observed:false,callback:'sync-clear',operationId:'op',ownerId:'owner',ownershipEpoch:'ownership',motorcycles:[],
  privacy:{passport:[],sale:[],transfer:[],evidence:[]},syncEntities:[],syncChanges:[],receipt:{ownerId:'owner',operationId:'op',requestHash:independentHash({operationId:'op'}),response:{operationId:'op',deleted:0,clearEpoch:5}},
  ownerState:{before:{ownerId:'owner',clearEpoch:4},after:{ownerId:'owner',clearEpoch:5,updatedAt:'2026-10-08T10:00:00.000Z'}}}];
 a.response={operationId:'op',deleted:0,clearEpoch:5};return {i,a};
}
function tombstone(duplicate=false){
 const i={callback:'raw-ride',ownerId:'owner',body:{operationId:'op',command:'DELETE_SAVED',clientRideId:'ride',motorcycleId:'bike',recordedAt:'2026-10-01T00:00:00.000Z'},receipt:null,
  fresh:{ride:null,session:null,bike:{id:'bike',ownerId:'owner',deletedAt:null,currentMileage:'100.000'},prior:null,now:'2026-10-08T10:00:00.000Z',requestAt:'2026-10-08T09:59:59.900Z',publicationAt:'2026-10-08T10:00:00.001Z',cursor:41}};
 const a=shell('raw-ride');a.branch=duplicate?'DUPLICATE_TOMBSTONE':'TOMBSTONE';
 const responseJSON='{"operationId":"op","session":null,"officialRide":{"id":"ride","motorcycleId":"bike","deletedAt":"2026-10-08T10:00:00.000Z","purgeAt":"2026-10-15T10:00:00.000Z","tombstone":true},"motorcycle":{"id":"bike","currentMileage":"100.000"}}';
 if(duplicate)i.fresh.prior={ownerId:'owner',entityType:'ride',entityId:'ride',revision:3,clearEpoch:2,deletedAt:'2026-10-07T00:00:00.000Z'};
 else a.effects=[
  {kind:'Y',before:null,after:{ownerId:'owner',entityType:'ride',entityId:'ride',revision:1,clearEpoch:0,deletedAt:'2026-10-08T10:00:00.000Z',payload:{id:'ride',motorcycleId:'bike'},updatedAt:'2026-10-08T10:00:00.001Z'}},
  {kind:'publication',ownerId:'owner',entityType:'ride',entityId:'ride',revision:1,operation:'delete',payload:{id:'ride',motorcycleId:'bike'},cursor:41}];
 a.effects.push({kind:'receipt',ownerId:'owner',operationId:'op',requestHash:independentHash({operationId:'op',command:'DELETE_SAVED',clientRideId:'ride',motorcycleId:'bike',recordedAt:'2026-10-01T00:00:00.000Z'}),response:JSON.parse(responseJSON)});
 a.response=JSON.parse(responseJSON);return {i,a};
}
module.exports={replay,history,clear,tombstone,cp};
