'use strict';
const assert=require('node:assert/strict'),{execute:prepare}=require('../contracts47/parser.cjs'),{bodyHash}=require('./context-hash.cjs'),{semantic:rideSemanticText}=require('./semantic.cjs'),codec=require('../contracts43/codecs.cjs');
const cp=structuredClone;
function execute(i){
 const o={id:i.id,complete:true,nativeProofVerified:false,prepared:null,stages:[],preflightClassifications:[],classifications:[],rides:[],motorcycles:[],Y:cp(i.priorY),publications:[],claims:[],receipt:null,result:null,wire:null,committedEffects:'NOT ESTABLISHED'};
 function stage(s){o.stages.push(s);if(i.failure===s)throw Error('Storage unavailable');}
 function fail(status,error,code){o.wire={status,body:code?{error,code}:{error}};return o;}
 try{
  const {classify,accessible}=require('./garage.cjs');
  stage('preflight-lock');stage('preflight-classify');
  const pre=classify(i,i.bikes,i.preflightAt);o.preflightClassifications=pre.writes;
  if(!pre.rows.some(b=>b.id===i.motorcycleId))return fail(404,'Not found');
  if(!accessible(pre,i.motorcycleId))return fail(423,'This motorcycle is locked by current garage entitlements','GARAGE_MOTORCYCLE_LOCKED');
  stage('prepare');
  const b=i.body??{};
  const normalizationInvalid=['startedAt','endedAt'].some(k=>b[k]!=null&&!(b[k] instanceof Date)&&(!['string','number'].includes(typeof b[k])||!Number.isFinite(new Date(b[k]).getTime())));
  const authority=require('../contracts44/authority-input.cjs').authorityCode(b);
  if(!normalizationInvalid&&authority)return fail(403,authority==='ODOMETER_AUTHORITY_FORBIDDEN'?'Owner commands cannot assign server-owned mileage authority or verification':authority==='MEASUREMENT_ADJUDICATION_FORBIDDEN'?'Owner commands cannot assign measurement authority, adjudication or conflict resolution':'Owner commands cannot assign Health eligibility, authority or sufficient-evidence approval',authority);
  let p;
  try{p=prepare({id:'42',body:i.body,motorcycleId:i.motorcycleId,generatedId:i.generatedId});}
  catch(e){
   if(normalizationInvalid||/[Mm]anifest/.test(e.message))return fail(e.message.startsWith('Invalid ')?400:503,e.message.startsWith('Invalid ')?e.message:'Storage unavailable');
   if(!b.startedAt||!b.clientRequestId)return fail(400,'startedAt and clientRequestId are required');
   const large=e.message.includes('at most')||e.message.includes('points');return fail(large?413:400,e.message,large?'ROUTE_TOO_LARGE':'INVALID_RIDE');
  }
  o.prepared=p.prepared;const v=p.prepared,key=p.operationId?`ride-create:${p.operationId}`:null;
  const hash=key?bodyHash({kind:'ride-create',motorcycleId:v.motorcycleId,body:i.body}):null;
  function replay(r){
   if(!r||r.ownerId!==i.ownerId||r.operationId!==key)throw Error('Storage unavailable');
   if(r.requestHash!==hash)return fail(409,'hash','IDEMPOTENCY_HASH_MISMATCH');
   o.result={...cp(r.response??{})};delete o.result.__replayed;return wire(200);
  }
  function wire(status){const row=require('../contracts44/presentation.cjs').present('sync-mutate',{entityType:'ride',operation:'create'},{entity:o.result.row}).body.entity;o.wire={status,body:{...o.result,row}};return o;}
  if(key){stage('probe-claim');if(!i.probeClaimed)return replay(i.probePrior);o.claims.push({phase:'probe',row:{ownerId:i.ownerId,operationId:key,requestHash:hash,response:{},status:'applied',createdAt:i.probeSqlNow}});stage('planned-probe-abort');}
  stage('owner-lock');
  if(key){stage('final-claim');if(!i.finalClaimed)return replay(i.finalPrior);o.claims.push({phase:'final',row:{ownerId:i.ownerId,operationId:key,requestHash:hash,response:{},status:'applied',createdAt:i.sqlNow}});}
  stage('bike');
  const currentRows=i.finalBikes??pre.rows;
  const bike=cp(currentRows.find(b=>b.id===v.motorcycleId&&b.ownerId===i.ownerId&&b.deletedAt===null));
  if(!bike)throw Error('Storage unavailable');
  stage('classify');
  const classification=classify(i,currentRows,i.accessAt);o.classifications=classification.writes;
  const current=classification.rows.find(b=>b.id===bike.id);
  if(!accessible(classification,bike.id))return fail(423,'This motorcycle is locked by current garage entitlements','GARAGE_MOTORCYCLE_LOCKED');
  stage('tombstone');if(i.tombstone)return fail(400,'Ride ID has an owner-scoped deletion tombstone');
  stage('insert');
  if(!i.inserted){
   stage('duplicate');
   if(!i.duplicate)return fail(400,'Ride retry could not be resolved');
   if(rideSemanticText(i.duplicate)!==rideSemanticText(v))return fail(409,'Ride clientRequestId was reused with a different payload','IDEMPOTENCY_HASH_MISMATCH');
   o.result={row:cp(i.duplicate),duplicate:true};
  }else{
   const row={id:v.id,motorcycleId:v.motorcycleId,startedAt:codec.date(v.startedAt instanceof Date?v.startedAt.toISOString():v.startedAt),endedAt:v.endedAt==null?null:codec.date(v.endedAt instanceof Date?v.endedAt.toISOString():v.endedAt),distanceKm:v.distanceKm==null?null:codec.decimal(v.distanceKm,10,3),durationSeconds:v.durationSeconds==null?null:Number(v.durationSeconds),averageSpeedKmh:v.averageSpeedKmh==null?null:codec.decimal(v.averageSpeedKmh,6,1),maxSpeedKmh:v.maxSpeedKmh==null?null:codec.decimal(v.maxSpeedKmh,6,1),route:cp(v.route??null),startLocation:cp(v.startLocation??null),endLocation:cp(v.endLocation??null),syncStatus:v.syncStatus===undefined?'synced':codec.text(v.syncStatus),clientRequestId:v.clientRequestId,createdAt:i.sqlNow,deletedAt:null,purgeAt:null};
   for(const k of ['route','startLocation','endLocation'])row[k]=JSON.parse(JSON.stringify(row[k]));
   if(row.syncStatus===null)throw Error('Storage unavailable');
   o.rides.push(row);stage('mileage');
   const finalized=v.endedAt!=null||!['active','pending','recording','in_progress','in-progress'].includes(String(v.syncStatus??'synced').toLowerCase());
   if(Number(v.distanceKm)>0&&finalized){current.currentMileage=require('./decimal-add.cjs').add(current.currentMileage,String(v.distanceKm));current.revision++;current.updatedAt=i.sqlNow;o.motorcycles.push(cp(current));}
   o.result={row:cp(row),duplicate:false};
  }
  if(key){stage('receipt');o.receipt={ownerId:i.ownerId,operationId:key,requestHash:hash,response:cp(o.result),status:'applied',createdAt:i.sqlNow};}
  if(!o.result.duplicate){
   for(const[type,row,revision,at]of [['ride',o.result.row,1,i.rideYAt],...(i.returnedBike?[['motorcycle',current,current.revision,i.bikeYAt]]:[])]){
    stage(type+'-Y');
    const y={ownerId:i.ownerId,entityType:type,entityId:row.id,revision,clearEpoch:0,deletedAt:null,payload:cp(row),updatedAt:at};
    const k=o.Y.findIndex(p=>p.ownerId===i.ownerId&&p.entityType===type&&p.entityId===row.id);if(k<0)o.Y.push(y);else o.Y[k]=y;
    stage(type+'-publication');o.publications.push({cursor:i.cursors[o.publications.length],ownerId:i.ownerId,entityType:type,entityId:row.id,revision,operation:'upsert',payload:cp(row),createdAt:i.sqlNow});
   }
  }
  return wire(o.result.duplicate?200:201);
 }catch(e){o.result=null;return fail(503,'Storage unavailable');}
}
module.exports={execute};
