'use strict';
const assert=require('node:assert/strict'),{bodyHash}=require('../contracts39/semantic-input.cjs'),codec=require('../contracts43/codecs.cjs'),{validateLegacyPayload}=require('../contracts37/legacy-payload.cjs');
const writable=['startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','route','startLocation','endLocation','syncStatus','clientRequestId'];
function execute(i){
 assert(['36','37','38','39','40','41','42'].includes(i.id));
 if(i.complete==='sequence')return require('./create-sequence.cjs').execute(i);
 if(i.complete==='parser')return require('./parser.cjs').execute(i);
 if(i.complete==='wrapper')return require('./wrapper.cjs').execute(i);
 if(i.id==='42'){
  const row={id:typeof i.body.id==='string'?i.body.id:i.generatedId,motorcycleId:i.motorcycleId};
  for(const k of writable)if(i.body[k]!==undefined)row[k]=structuredClone(i.body[k]);
  for(const k of ['startedAt','endedAt']){
   const x=row[k];if(x==null||x instanceof Date)continue;
   assert(['string','number'].includes(typeof x));
   const normalized=codec.date(x);
   row[k]=/\.\d{6}Z$/.test(normalized)&&!normalized.endsWith('000Z')?normalized:new Date(x);
  }
  assert(row.startedAt&&row.clientRequestId);
  // The retained payload validator consumes canonical JSON instants; parser output
  // remains Date-valued where the source preserves Date instances.
  const json=JSON.parse(JSON.stringify(row));validateLegacyPayload(json,i.motorcycleId);
  const op=typeof i.body.operationId==='string'&&i.body.operationId?i.body.operationId:null;
  assert(op===null||op.length<=256);
  return {id:i.id,dataClass:'EXPECTED',nativeProofVerified:false,prepared:row,operationId:op};
 }
 const base={id:i.id,dataClass:'EXPECTED',nativeProofVerified:false,ownerId:i.ownerId,operationId:i.operationId,effects:[],response:null,termination:'NOT_ESTABLISHED'};
 assert.equal(typeof i.ownerId,'string');assert.equal(typeof i.operationId,'string');
 if(i.id==='36'){
  assert.equal(i.row.ownerId,i.ownerId);
  if(i.created){
   assert(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(i.generatedId));
   const mileage=Number(i.body.currentMileage??0);
   assert(Number.isFinite(mileage));
   if(!i.insertReturned){base.response={error:'Initial mileage event already exists with a conflicting operation'};base.committedEffects='NOT ESTABLISHED';return base;}
   base.effects.push({table:'motorcycle_mileage_events',row:{id:i.generatedId,motorcycleId:i.row.id,ownerId:i.ownerId,mileage:mileage.toFixed(1),source:'INITIAL_OWNER_REPORTED',provenance:'OWNER_REPORTED',operationId:`motorcycle-create-mileage:${i.privateId}`,operationHash:bodyHash({motorcycleId:i.row.id,mileage,source:'INITIAL_OWNER_REPORTED'}),recordedAt:i.recordedAt}});
  }
  base.response=i.row;return base;
 }
 if(i.id==='38'){
  if(i.row.configurationId){assert(/^[a-f0-9-]{36}$/i.test(i.generatedId));if(!i.conflict)base.effects.push({table:'motorcycle_knowledge_profiles',values:{id:i.generatedId,configurationId:i.row.configurationId,status:'PENDING'}});}
  base.response=i.row;return base;
 }
 if(i.id==='40'){
  if(i.created)base.effects.push({table:'sync_entities',row:{ownerId:i.ownerId,entityType:'motorcycle',entityId:i.privateId,revision:i.row.revision,clearEpoch:0,deletedAt:null,payload:i.row,updatedAt:i.now}},{table:'sync_changes',row:{cursor:i.cursor,ownerId:i.ownerId,entityType:'motorcycle',entityId:i.privateId,operation:'upsert',revision:i.row.revision,payload:i.row,createdAt:i.sqlNow}});
  if(i.receiptId!==null){assert.equal(i.receiptId,`motorcycle-create:${i.operationId}`);base.effects.push({table:'sync_operations',key:{ownerId:i.ownerId,operationId:i.receiptId},response:i.row});}
  base.response={row:i.row,created:i.created,replayed:false};return base;
 }
 if(i.id==='41'){
  assert.equal(i.prior.ownerId,i.ownerId);assert.equal(i.prior.operationId,`motorcycle-create:${i.operationId}`);
  if(i.prior.requestHash!==bodyHash({kind:'motorcycle-create',body:i.body})){base.response={status:409,body:{error:'Operation ID was already used with a different request',code:'IDEMPOTENCY_HASH_MISMATCH'}};return base;}
  base.response={row:i.prior.response,created:false,replayed:true};return base;
 }
 if(i.id==='37'){
  assert.equal(i.created,false,'ONLY_EXISTING_DUPLICATE_BOUNDARY');
  base.response={maintenance:null};return base;
 }
 assert.equal(i.id,'39');assert.equal(i.entitlement.ownerId,i.ownerId);assert.equal(i.entitlement.grantSource,'INCLUDED');base.response={entitlement:i.entitlement};return base;
}
function validate(i,a){
 const objects=new Set();function walk(x){if(x&&typeof x==='object'&&!objects.has(x)){objects.add(x);Object.values(x).forEach(walk);}}walk(i);
 function independent(x){if(x&&typeof x==='object'){assert(!objects.has(x),'ALIASED_ORACLE');Object.values(x).forEach(independent);}}independent(a);
 assert.deepEqual(execute(i),a);
}
module.exports={execute,validate};
