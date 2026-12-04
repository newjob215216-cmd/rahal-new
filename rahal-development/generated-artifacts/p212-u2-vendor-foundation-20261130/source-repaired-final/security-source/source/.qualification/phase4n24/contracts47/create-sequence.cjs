'use strict';
const assert=require('node:assert/strict'),{execute:parent}=require('../contracts46/create-complete.cjs'),{bodyHash}=require('../contracts39/semantic-input.cjs');
const copy=structuredClone;
function access(i,out){
 const {ownerId,accessAt:now,sqlNow}=i;
 const active=i.entitlements.filter(e=>e.userId===ownerId&&e.status==='ACTIVE');
 const purchased=active.filter(e=>e.kind==='purchased_garage_slots').reduce((n,e)=>n+Number(e.quantity),0);
 const plus=i.subscriptions.some(s=>s.userId===ownerId&&['ACTIVE','GRACE_PERIOD','PAST_DUE','CANCELED'].includes(s.status)&&s.currentPeriodEndsAt&&new Date(s.currentPeriodEndsAt)>new Date(now));
 const limit=1+purchased,capacity=Math.max(limit,plus?5:limit);
 if(!i.includedConflict)out.entitlements.push({id:`billing-entitlement:${ownerId}:included_garage`,userId:ownerId,kind:'included_garage',sourceType:'SYSTEM',sourceId:ownerId,quantity:1,status:'ACTIVE',validUntil:null,createdAt:sqlNow,updatedAt:now});
 const bikes=copy(i.bikes.filter(b=>b.ownerId===ownerId&&b.deletedAt===null)).sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)||a.id.localeCompare(b.id));
 let owned=0,subscriptionOnly=0;
 function assign(b,type){out.classifications.push({id:b.id,garageAccessType:type,updatedAt:now});b.garageAccessType=type;}
 for(const b of bikes){if(!b.garageAccessType)assign(b,owned<limit?'OWNED':'SUBSCRIPTION_ONLY');if(b.garageAccessType==='OWNED')owned++;else subscriptionOnly++;}
 for(const b of bikes)if(owned<limit&&b.garageAccessType==='SUBSCRIPTION_ONLY'){assign(b,'OWNED');owned++;subscriptionOnly--;}
 out.access={includedGarage:1,purchasedGarageSlots:purchased,plusSubscription:plus,premiumAi:plus||active.filter(e=>e.kind==='premium_ai'&&(!e.validUntil||new Date(e.validUntil)>new Date(now))).reduce((n,e)=>n+Number(e.quantity),0)>0,capacity,used:bikes.length,available:Math.max(0,capacity-bikes.length),ownedMotorcycles:owned,subscriptionOnlyMotorcycles:subscriptionOnly,lockedMotorcycles:plus?Math.max(0,bikes.length-capacity):subscriptionOnly+Math.max(0,owned-limit)};
 return {permitted:bikes.length<capacity,type:owned<limit?'OWNED':'SUBSCRIPTION_ONLY'};
}
function execute(i){
 assert(['36','37','38','39','40','41'].includes(i.id));assert.equal(i.complete,'sequence');
 assert.equal(i.parent.ownerId,i.ownerId);assert.equal(i.parent.captures.createdAt,i.sqlNow);
 const out={id:i.id,dataClass:'EXPECTED',nativeProofVerified:false,stages:[],entitlements:[],classifications:[],access:null,parent:null,mileage:[],profiles:[],maintenance:[],history:copy(i.history),receipts:[],result:null,wire:null,committedEffects:'NOT ESTABLISHED'};
 const b=i.parent.body,op=typeof b.operationId==='string'&&b.operationId?b.operationId:null,key=op?`motorcycle-create:${op}`:null;
 const fail=(status,error,code)=>{out.wire={status,body:code?{error,code}:{error}};return out;};
 function stage(name){out.stages.push(name);if(i.failure===name)throw Error('CAPTURED_STATEMENT_FAILURE');}
 try{
  stage('access');const state=access(i,out);
  if(!state.permitted)return fail(409,`Garage capacity is ${out.access.capacity}; delete a motorcycle or obtain verified entitlement`,'GARAGE_CAPACITY_EXCEEDED');
  stage('parent');
  if(b.configurationId==null)return fail(409,'Motorcycle ID is unavailable');
  const config=i.parent.catalog.find(c=>c.id===String(b.configurationId)&&c.supported);
  if(!config)return fail(409,'Not yet supported','NOT_YET_SUPPORTED');
  if(['manufacturer','model','modelYear','variant','market','language'].some(k=>b[k]!=null&&String(b[k]).trim().toLocaleLowerCase()!==String(config[k]??'').trim().toLocaleLowerCase()))return fail(400,'Configuration identity does not match catalog','CONFIGURATION_IDENTITY_MISMATCH');
  const p={...i.parent,garageAccessType:state.type};out.parent=parent(p);const {row,created}=out.parent.response;
  if(!row)return fail(409,'Motorcycle ID is unavailable');
  // Parent helper supplies the coupled final projections; defer publication until
  // later source stages succeed rather than treating it as an early effect.
  const Y=out.parent.Y,publications=out.parent.publications;out.parent.Y=[];out.parent.publications=[];
  if(created){
   stage('mileage');assert.match(i.mileageId,/^[a-f0-9-]{36}$/i);
   if(!i.mileageReturned)throw Error('MILEAGE_CONFLICT');
   const m=Number(b.currentMileage??0);
   out.mileage.push({id:i.mileageId,motorcycleId:row.id,ownerId:i.ownerId,mileage:m.toFixed(1),source:'INITIAL_OWNER_REPORTED',provenance:'OWNER_REPORTED',evidenceId:null,originEventId:null,operationId:`motorcycle-create-mileage:${row.id}`,operationHash:bodyHash({motorcycleId:row.id,mileage:m,source:'INITIAL_OWNER_REPORTED'}),recordedAt:i.mileageAt,createdAt:i.sqlNow});
  }
  if(row.configurationId){
   stage('profile');assert.match(i.profileId,/^[a-f0-9-]{36}$/i);
   if(!i.profileConflict)out.profiles.push({id:i.profileId,configurationId:row.configurationId,status:'PENDING',profileVersion:1,verifiedAt:null,facts:{},createdAt:i.sqlNow,updatedAt:i.sqlNow});
  }
  const service=b.initialService&&typeof b.initialService==='object'?b.initialService:null;
  if(created&&service){
   stage('service-parse');const date=new Date(String(service.completedAt??'')),m=Number(service.completedMileage??b.currentMileage??0),work=typeof service.performedWork==='string'?service.performedWork.trim():'';
   if(!Number.isFinite(m)||m<0||!Number.isFinite(date.getTime())||!work)return fail(409,'Motorcycle ID is unavailable');
   const rounded=Math.round(m);stage('history');
   if(rounded>Number(row.currentMileage??b.currentMileage??0)||rounded<Math.max(0,...i.history.filter(h=>h.motorcycleId===row.id).map(h=>Number(h.completedMileage))))throw Error('MILEAGE_HISTORY');
   stage('maintenance');assert.match(i.maintenanceId,/^[a-f0-9-]{36}$/i);
   const record={id:i.maintenanceId,motorcycleId:row.id,scheduleId:null,completedMileage:rounded,completedAt:date.toISOString(),providerName:service.providerName==null?null:String(service.providerName),verification:'owner_recorded',partsUsed:null,oilType:null,cost:null,notes:service.notes==null?null:String(service.notes),receiptUrl:null,evidenceTier:'SELF_REPORTED',receiptDate:null,invoiceFingerprint:null,ocrEvidence:null,maintenanceRuleId:null,maintenanceRuleKey:null,maintenanceEventKey:null,performedWork:work,completionOperationId:key?`${key}:initial-service`:null,calculationMetadata:null,workshopId:null,provenance:'SELF_REPORTED',createdAt:i.sqlNow};
   out.maintenance.push(record);out.history.push(copy(record));
  }
  if(created){stage('publication');out.parent.Y=Y;out.parent.publications=publications;}
  if(key){stage('receipt');out.receipts.push({ownerId:i.ownerId,operationId:key,requestHash:bodyHash({kind:'motorcycle-create',body:b}),status:'applied',response:copy(row),createdAt:i.sqlNow});}
  out.result=copy(out.parent.response);out.wire=copy(out.parent.wire);return out;
 }catch(e){
  if(e.message.includes('MOTORCYCLE_ID_UNAVAILABLE'))return fail(409,'Motorcycle ID is unavailable');
  // These are attempted fixture stages, NOT a committed-effects ledger.
  if(!['CAPTURED_STATEMENT_FAILURE','MILEAGE_CONFLICT','MILEAGE_HISTORY'].includes(e.message))throw e;
  out.result=null;return fail(503,'Storage unavailable');
 }
}
module.exports={execute};
