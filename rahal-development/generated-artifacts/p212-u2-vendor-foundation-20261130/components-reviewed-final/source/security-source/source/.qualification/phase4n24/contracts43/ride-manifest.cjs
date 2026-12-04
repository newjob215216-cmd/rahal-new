'use strict';
const {c,clone,empty,garage,receipt,publish,finish,failure}=require('./common.cjs');
const {rideSemanticText,validateMileageDecision}=require('../contracts39/semantic-input.cjs');
const {validateLegacyPayload}=require('../contracts37/legacy-payload.cjs');
const codec=require('./codecs.cjs');
const writable=['startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','route','startLocation','endLocation','syncStatus','clientRequestId'];
function validate(i,a){
 c.exact(i.baseline,['child','duplicate','sessions','collision','motorcyclePrior']);
 const b=i.command,base=i.baseline,old=base.child,e=empty(),del=b.operation==='delete';
 if(!i.bike||i.bike.deletedAt!==null)return failure(i,a,'NOT_FOUND');
 const access=garage(i,'CHILD',e);if(access.error)return failure(i,a,access.error);
 const stable=typeof b.data?.clientRequestId==='string'?b.data.clientRequestId:b.entityId;
 if(!old&&!del&&base.sessions.some(s=>s.ownerId===i.ownerId&&s.clientRideId===stable))return failure(i,a,'RIDE_STATE_CONFLICT');
 if(old&&(old.id!==b.entityId||old.motorcycleId!==b.motorcycleId))return failure(i,a,'NOT_FOUND');
 if(old||i.prior||del){
  if(!Number.isInteger(b.expectedRevision)||b.expectedRevision<1)return failure(i,a,'REVISION_REQUIRED');
  if(!i.prior||i.prior.deletedAt||b.expectedRevision!==i.prior.revision)return failure(i,a,'REVISION_CONFLICT');
 }
 const data=clone(b.data??{}),normalized={};
 for(const field of writable)if(data[field]!==undefined)normalized[field]=data[field];
 for(const field of ['startedAt','endedAt'])if(normalized[field]!=null){
  const value=normalized[field];
  if(!['string','number'].includes(typeof value)||!Number.isFinite(new Date(value).getTime()))return failure(i,a,'INVALID_SYNC_ENTITY');
  const fraction=typeof value==='string'?value.match(/\.(\d{4,6})(?:Z|[+-]\d\d(?::?\d\d)?)$/):null;
  normalized[field]=new Date(value).toISOString();
  if(fraction)normalized[field]=normalized[field].replace(/\.\d{3}Z$/,'.'+fraction[1].padEnd(6,'0')+'Z');
 }
 // Pure wire/canonical-physical contract, not a driver/native observation.
 if(!del){
  try{
   const merged={...(old??{}),...normalized,id:b.entityId,motorcycleId:b.motorcycleId};
   for(const field of ['createdAt','deletedAt','purgeAt'])delete merged[field];
   validateLegacyPayload(merged,b.motorcycleId);
  }catch{return failure(i,a,'INVALID_SYNC_ENTITY');}
 }
 if(!del&&normalized.clientRequestId!==undefined&&base.duplicate&&base.duplicate.motorcycleId===b.motorcycleId&&base.duplicate.clientRequestId===normalized.clientRequestId&&base.duplicate.id!==b.entityId){
  const duplicate=base.duplicate;
  if(rideSemanticText(duplicate)!==rideSemanticText({...duplicate,...normalized}))return failure(i,a,'IDEMPOTENCY_HASH_MISMATCH');
  const response={operationId:b.operationId,entity:clone(duplicate),revision:i.prior?.revision??1,motorcycleRevision:i.bike.revision};
  receipt(i,e,response);return finish(i,a,'SEMANTIC_DUPLICATE',e,response);
 }
 let row;
 if(del)row=old??{id:b.entityId,motorcycleId:b.motorcycleId};
 else{
  row=old?clone(old):{id:b.entityId,motorcycleId:b.motorcycleId,startedAt:null,endedAt:null,distanceKm:null,durationSeconds:null,averageSpeedKmh:null,maxSpeedKmh:null,route:null,startLocation:null,endLocation:null,syncStatus:'synced',clientRequestId:null,createdAt:i.captures.sqlNow,deletedAt:null,purgeAt:null};
  for(const [field,value]of Object.entries(normalized))row[field]=value;
  if(!old&&base.collision)return failure(i,a,'ENTITY_ID_CONFLICT');
  try{
   for(const [field,scale]of [['distanceKm',3],['averageSpeedKmh',1],['maxSpeedKmh',1]])if(row[field]!==null)row[field]=codec.decimal(row[field],field==='distanceKm'?10:6,scale);
   if(row.durationSeconds!==null)row.durationSeconds=Number(row.durationSeconds);
   row.syncStatus=codec.text(row.syncStatus);if(row.syncStatus===null)throw Error('NOT_NULL');
   for(const field of ['startedAt','endedAt'])if(row[field]!==null)row[field]=codec.date(row[field]);
   if(old&&Object.keys(normalized).length===0)return failure(i,a,'EMPTY_UPDATE');
  }catch{return failure(i,a,'STORAGE_CONSTRAINT');}
 }
 const branch=del?(old?'DELETE':'NO-OP'):(old?'UPDATE':'INSERT');
 e.domain.push({table:'rides',operation:branch,before:clone(old),after:del?null:clone(row)});
 const finalized=r=>r!=null&&(r.endedAt!=null||!['active','pending','recording','in_progress','in-progress'].includes(String(r.syncStatus??'synced').toLowerCase()));
 const mileage=!del&&Number(row.distanceKm)>0&&(old?!finalized(old)&&finalized(row):finalized(row));
 if(!del)validateMileageDecision({callback:'sync-mutate',inserted:!old,previous:old,next:row,distanceKm:row.distanceKm},mileage);
 let motorcycleRevision;
 if(mileage){
  const bike={...i.bike,garageAccessType:access.after.find(r=>r.id===i.bike.id).garageAccessType,currentMileage:(Number(i.bike.currentMileage)+Number(row.distanceKm)).toFixed(3),revision:i.bike.revision+1,updatedAt:i.captures.sqlNow};
  motorcycleRevision=bike.revision;
  e.domain.push({table:'motorcycles',operation:'UPDATE',before:clone(i.bike),after:bike});
  publish(i,e,'motorcycle',bike.id,bike,bike.revision,base.motorcyclePrior);
  e.Y[e.Y.length-1].after.clearEpoch=i.clearEpoch;
 }
 const revision=(i.prior?.revision??0)+1;
 publish(i,e,'ride',b.entityId,row,revision,i.prior,del);
 const response={operationId:b.operationId,entity:clone(row),revision};
 if(motorcycleRevision!==undefined)response.motorcycleRevision=motorcycleRevision;
 receipt(i,e,response);return finish(i,a,branch,e,response);
}
module.exports={validate};
