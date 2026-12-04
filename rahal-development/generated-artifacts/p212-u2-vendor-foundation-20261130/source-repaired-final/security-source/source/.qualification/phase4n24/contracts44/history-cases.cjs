'use strict';
function base(){
 return {i:{callback:'sync-mutate',ownerId:'owner',body:{operationId:'op',entityId:'history',entityType:'history-event',motorcycleId:'bike',clearEpoch:4},receipt:null,fresh:{boundary:'HISTORY_ROUTE',lockedEpoch:4}},
 a:{dataClass:'EXPECTED',nativeProofVerified:false,callback:'sync-mutate',ownerId:'owner',operationId:'op',branch:'HISTORY_EVENT_SYNC_REJECTED',effects:[],response:{status:409,body:{error:'History events require the dedicated history endpoint',code:'HISTORY_EVENT_SYNC_REJECTED'}}}};
}
function register(r){
 r['15/complete-error-wrapper']=api=>{const p=base();api.accept(p.i,p.a);p.a.response.status=400;api.reject(p.i,p.a);};
 r['15/preceding-authority-guard-order']=api=>{
  const p=base();p.i.body.clearEpoch=2;p.a.branch='CLEAR_EPOCH_CONFLICT';p.a.response={status:409,body:{error:'Operation predates garage clear',code:'CLEAR_EPOCH_CONFLICT',clearEpoch:4}};api.accept(p.i,p.a);
  p.i.body.verified=true;p.a.branch='ODOMETER_AUTHORITY_FORBIDDEN';p.a.response={status:403,body:{error:'Owner commands cannot assign server-owned mileage authority or verification',code:'ODOMETER_AUTHORITY_FORBIDDEN'}};api.accept(p.i,p.a);
  p.i.body.operationId='';p.a.operationId='';p.a.branch='PARSE';p.a.response={status:400,body:{error:'operationId and entityId are required'}};api.accept(p.i,p.a);
  p.a.effects.push({history:{id:'history'}});api.reject(p.i,p.a,'false-evidence');
  p.a.effects=[];p.i.body.healthEligibility=false;p.a.branch='ODOMETER_AUTHORITY_FORBIDDEN';p.a.response={status:403,body:{error:'Owner commands cannot assign server-owned mileage authority or verification',code:'ODOMETER_AUTHORITY_FORBIDDEN'}};api.accept(p.i,p.a);
 };
 r['21/session-compatible-boundary']=api=>{
  for(const state of ['SAVED','DISCARDED']){
   const p=require('./vectors.cjs').tombstone();
   p.i.fresh.session={ownerId:'owner',clientRideId:'ride',motorcycleId:'bike',state};
   p.a.response.session={ownerId:'owner',clientRideId:'ride',motorcycleId:'bike',state};
   p.a.effects[2].response.session={ownerId:'owner',clientRideId:'ride',motorcycleId:'bike',state};
   api.accept(p.i,p.a);p.i.fresh.session.motorcycleId='other';api.reject(p.i,p.a);
  }
 };
}
module.exports={register,base};
