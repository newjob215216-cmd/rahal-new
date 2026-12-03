'use strict';
const assert=require('node:assert/strict'),codec=require('../contracts43/codecs.cjs'),{rideSemanticText,bodyHash,validateMileageDecision}=require('../contracts39/semantic-input.cjs'),{execute:prepare}=require('../contracts47/parser.cjs');
function execute(i){
 if(i.complete==='sequence')return require('./complete.cjs').execute(i);
 if(i.complete==='private')return require('./private-composition.cjs').execute(i);
 if(i.complete==='codec'){
  const value=i.kind==='semantic'?require('./semantic.cjs').semantic(i.value):i.kind==='decimal'?codec.decimal(i.value,i.precision,i.scale):i.kind==='date'?codec.date(i.value instanceof Date?i.value.toISOString():i.value):codec.text(i.value);
  return {id:i.id,value,nativeProofVerified:false};
 }
 assert(['43','44','45','46','47','48','49'].includes(i.id));
 if(i.id==='43')return {id:i.id,semanticEqual:rideSemanticText(i.prepared)===rideSemanticText(i.persisted),distance:codec.decimal(i.prepared.distanceKm,10,3),nativeProofVerified:false};
 if(i.id==='44'){
  const p=prepare({id:'42',body:i.body,motorcycleId:i.motorcycleId,generatedId:i.capture});
  assert(i.attempts.every(a=>a.preparedId===p.prepared.id),'PREPARED_ID_LIFETIME');
  return {id:i.id,prepared:p.prepared,attemptIds:i.attempts.map(a=>a.preparedId),nativeProofVerified:false};
 }
 if(i.id==='49'){
  const fresh=i.stages.filter(s=>s.stage==='create-identity');
  assert.equal(fresh.length,i.replayed?0:1,'CREATE_BOUNDARY_COUNT');
  const privateId=typeof i.body.id==='string'?i.body.id:i.capture;
  if(fresh.length)assert.equal(fresh[0].id,privateId,'CREATE_ID_CAPTURE');
  assert(i.attemptIds.every(id=>id===privateId),'RESERVATION_ID_LIFETIME');
  return {id:i.id,privateId:i.replayed?i.historicalId:privateId,generated:!i.replayed&&typeof i.body.id!=='string',nativeProofVerified:false};
 }
 const out={id:i.id,nativeProofVerified:false,rides:[],motorcycles:[],Y:[],publications:[],receipt:null,result:null,committedEffects:'NOT ESTABLISHED'};
 const key=i.operationId===null?null:`ride-create:${i.operationId}`;
 if(i.replay){
  assert(key);assert.equal(i.prior.ownerId,i.ownerId);assert.equal(i.prior.operationId,key);
  if(i.prior.requestHash!==bodyHash({kind:'ride-create',motorcycleId:i.prepared.motorcycleId,body:i.body}))return {...out,error:'IDEMPOTENCY_HASH_MISMATCH'};
  out.result={...structuredClone(i.prior.response),__replayed:true};return out;
 }
 assert.equal(i.bike.ownerId,i.ownerId);assert.equal(i.bike.id,i.prepared.motorcycleId);assert.equal(i.bike.deletedAt,null);
 if(i.id==='47'){assert.equal(i.accessible,true,'GARAGE_LOCKED');assert.equal(i.tombstone,false,'RIDE_TOMBSTONE');}
 if(!i.inserted){
  assert(i.duplicate,'UNRESOLVED_DUPLICATE');assert.equal(rideSemanticText(i.prepared),rideSemanticText(i.duplicate),'DUPLICATE_HASH');
  out.result={row:structuredClone(i.duplicate),duplicate:true};
 }else{
  const p=i.prepared,row={id:p.id,motorcycleId:p.motorcycleId,startedAt:p.startedAt,endedAt:p.endedAt??null,distanceKm:p.distanceKm==null?null:codec.decimal(p.distanceKm,10,3),durationSeconds:p.durationSeconds==null?null:Number(p.durationSeconds),averageSpeedKmh:p.averageSpeedKmh==null?null:codec.decimal(p.averageSpeedKmh,6,1),maxSpeedKmh:p.maxSpeedKmh==null?null:codec.decimal(p.maxSpeedKmh,6,1),route:p.route??null,startLocation:p.startLocation??null,endLocation:p.endLocation??null,syncStatus:p.syncStatus??'synced',clientRequestId:p.clientRequestId??null,createdAt:i.sqlNow,deletedAt:null,purgeAt:null};
  out.rides.push(row);out.result={row:structuredClone(row),duplicate:false};
  const applies=Number.isFinite(Number(p.distanceKm))&&Number(p.distanceKm)>0&&(p.endedAt!=null||!['active','pending','recording','in_progress','in-progress'].includes(String(p.syncStatus??'synced').toLowerCase()));
  validateMileageDecision({callback:'legacy-ride-create',inserted:true,previous:null,next:p,distanceKm:p.distanceKm},applies);
  if(applies)out.motorcycles.push({...i.bike,currentMileage:codec.decimal(Number(i.bike.currentMileage)+Number(p.distanceKm),10,3),revision:i.bike.revision+1,updatedAt:i.sqlNow});
  const bike=out.motorcycles[0]??i.bike;
  for(const[entityType,entityId,payload,revision]of [['ride',p.id,row,1],...(i.returnedBike?[['motorcycle',bike.id,bike,bike.revision]]:[])]){
   out.Y.push({ownerId:i.ownerId,entityType,entityId,revision,clearEpoch:0,deletedAt:null,payload:structuredClone(payload),updatedAt:i.applicationNow});
   out.publications.push({cursor:i.cursors[out.publications.length],ownerId:i.ownerId,entityType,entityId,operation:'upsert',revision,payload:structuredClone(payload),createdAt:i.sqlNow});
  }
 }
 if(key)out.receipt={ownerId:i.ownerId,operationId:key,requestHash:bodyHash({kind:'ride-create',motorcycleId:i.prepared.motorcycleId,body:i.body}),status:'applied',response:structuredClone(out.result),createdAt:i.sqlNow};
 if(i.failure)return {id:i.id,nativeProofVerified:false,error:'Storage unavailable',committedEffects:'NOT ESTABLISHED'};
 return out;
}
function validate(i,a){assert.deepEqual(execute(i),a);}
module.exports={execute,validate};
