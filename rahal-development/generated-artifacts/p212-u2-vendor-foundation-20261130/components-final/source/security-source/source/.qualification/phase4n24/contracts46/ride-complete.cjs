'use strict';
const c=require('../rows/core.cjs'),codec=require('../contracts43/codecs.cjs'),{bodyHash}=require('../contracts39/semantic-input.cjs'),{validateLegacyPayload}=require('../contracts37/legacy-payload.cjs');
const {present}=require('../contracts44/presentation.cjs');
const sessionFields=['clientRideId','ownerId','motorcycleId','state','startedAt','stoppedAt','discardAt','distanceKm','durationSeconds','deviceMetadata','deletedAt','purgeAt','updatedAt'];
const rideFields=['id','motorcycleId','startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','route','startLocation','endLocation','syncStatus','clientRequestId','createdAt','deletedAt','purgeAt'];
const instant=x=>codec.date(x).replace(/\.(\d{3})Z$/,'.$1000Z');
function execute(i){
 c.assert(['29','31','32'].includes(i.id));c.json(i);c.text(i.ownerId);
 const b=i.body,g=i.captures;
 c.time(g.now);c.time(g.sqlNow);
 const out={id:i.id,dataClass:'EXPECTED',nativeProofVerified:false,ownerId:i.ownerId,operationId:b.operationId,rides:[],sessions:[],motorcycles:[],Y:[],publications:[],receipts:[],wire:null,termination:'NOT_ESTABLISHED',committedEffects:'not established'};
 const error=(status,error,code)=>({...out,wire:{status,body:code?{error,code}:{error}}});
 const authority=require('../contracts44/authority-input.cjs').authorityCode(b);
 if(authority)return error(403,authority==='ODOMETER_AUTHORITY_FORBIDDEN'?'Owner commands cannot assign server-owned mileage authority or verification':authority==='MEASUREMENT_ADJUDICATION_FORBIDDEN'?'Owner commands cannot assign measurement authority, adjudication or conflict resolution':'Owner commands cannot assign Health eligibility, authority or sufficient-evidence approval',authority);
 if(typeof b.clientRideId!=='string'||!b.clientRideId||b.clientRideId.length>256||typeof b.operationId!=='string'||!b.operationId||b.operationId.length>256||typeof b.command!=='string')return error(400,'clientRideId, operationId, and command are required');
 const cmd=b.command.toUpperCase(),recorded=b.recordedAt??g.now;
 if(['DELETE_SAVED','RESTORE','RESTORE_SAVED'].includes(cmd)&&(typeof b.recordedAt!=='string'||!b.recordedAt))return error(400,`recordedAt is required for ${cmd}`);
 if(!Number.isFinite(new Date(String(recorded)).getTime())||Date.parse(recorded)>Date.parse(g.now)+300000||(!['DELETE_SAVED','RESTORE','RESTORE_SAVED'].includes(cmd)&&Date.parse(recorded)<Date.parse(g.now)-30*86400000))return error(400,'recordedAt is outside the permitted offline replay window');
 const hash=bodyHash(b);
 if(!i.claimed){
  if(!i.prior||i.prior.ownerId!==i.ownerId||i.prior.operationId!==b.operationId||i.prior.requestHash!==hash)return error(409,'Operation ID was already used with a different request','IDEMPOTENCY_HASH_MISMATCH');
  out.wire=present('raw-ride',b,i.prior.response);return out;
 }
 c.assert.equal(i.prior,null);
 c.assert.equal(cmd,'SAVE','FRESH_SAVE_BOUNDARY');
 const s=i.session;c.exact(s,sessionFields);
 if(!i.bike||i.bike.ownerId!==i.ownerId||i.bike.id!==s.motorcycleId||i.bike.deletedAt!==null)return error(404,'Motorcycle not found','NOT_FOUND');
 c.assert.equal(s.ownerId,i.ownerId);c.assert.equal(s.clientRideId,b.clientRideId);
 if(i.tombstone)return error(409,'Ride ID has an owner-scoped deletion tombstone','RIDE_DELETED');
 if(s.state!=='STOPPING')return error(409,`Invalid ride transition ${s.state} -> SAVED`);
 c.assert(!s.discardAt||Date.parse(s.discardAt)>Date.parse(g.now),'AUTO_FINALIZATION_REQUIRED');
 const raw={...(b.ride??{}),id:b.clientRideId,motorcycleId:s.motorcycleId,startedAt:s.startedAt,endedAt:b.ride?.endedAt??g.now,distanceKm:s.distanceKm,durationSeconds:s.durationSeconds,syncStatus:'synced',clientRequestId:b.clientRideId};
 if(Object.hasOwn(raw,'createdAt'))c.assert(raw.createdAt!==null,'CREATED_AT_NOT_NULL');
 const payload={};for(const k of rideFields)if(Object.hasOwn(raw,k)&&!['createdAt','deletedAt','purgeAt'].includes(k))payload[k]=raw[k];
 validateLegacyPayload(payload,s.motorcycleId);
 c.assert(instant(raw.endedAt)>=instant(raw.startedAt),'PRECISE_END_ORDER');
 const row={id:raw.id,motorcycleId:raw.motorcycleId,startedAt:codec.date(raw.startedAt),endedAt:codec.date(raw.endedAt),distanceKm:codec.decimal(raw.distanceKm,10,3),durationSeconds:Number(raw.durationSeconds),averageSpeedKmh:raw.averageSpeedKmh==null?null:codec.decimal(raw.averageSpeedKmh,6,1),maxSpeedKmh:raw.maxSpeedKmh==null?null:codec.decimal(raw.maxSpeedKmh,6,1),route:raw.route??null,startLocation:raw.startLocation??null,endLocation:raw.endLocation??null,syncStatus:'synced',clientRequestId:b.clientRideId,createdAt:raw.createdAt??g.sqlNow,deletedAt:raw.deletedAt??null,purgeAt:raw.purgeAt??null};
 for(const key of ['createdAt','deletedAt','purgeAt'])if(row[key]!==null)row[key]=new Date(row[key]).toISOString();
 if(!i.insertReturned){
  const result=error(409,'Ride save conflicts with existing clientRideId','RIDE_CONFLICT');
  if(i.termination==='ROLLBACK_CONFIRMED'){result.termination=i.termination;result.committedEffects=[];}else c.assert.equal(i.termination,'NOT_ESTABLISHED');
  return result;
 }
 out.rides.push({before:null,after:row});
 let bike={...i.bike};
 if(Number(s.distanceKm)>0){bike={...bike,currentMileage:codec.decimal(Number(bike.currentMileage)+Number(s.distanceKm),10,3),revision:bike.revision+1,updatedAt:g.sqlNow};out.motorcycles.push({before:i.bike,after:bike});}
 const session={...s,state:'SAVED',stoppedAt:g.now,updatedAt:g.now};out.sessions.push({before:s,after:session});
 const response={operationId:b.operationId,session,officialRide:row,motorcycle:i.responseMotorcycleAbsent?null:{id:bike.id,currentMileage:bike.currentMileage}};
 const claim={ownerId:i.ownerId,operationId:b.operationId,requestHash:hash,status:'applied',response:{},createdAt:g.sqlNow};
 out.receipts.push({before:null,after:claim},{before:claim,after:{...claim,response}});
 out.wire=present('raw-ride',b,response);
 if(i.failure!==null){
  c.assert(['ride','mileage','session','receiptResponse'].includes(i.failure));if(i.failure==='mileage')c.assert(out.motorcycles.length);
  return {id:i.id,dataClass:'EXPECTED',nativeProofVerified:false,ownerId:i.ownerId,operationId:b.operationId,wire:{status:400,body:{error:'Synthetic statement failure'}},termination:'NOT_ESTABLISHED',committedEffects:'not established'};
 }
 return out;
}
module.exports={execute,rideFields,sessionFields,instant};
