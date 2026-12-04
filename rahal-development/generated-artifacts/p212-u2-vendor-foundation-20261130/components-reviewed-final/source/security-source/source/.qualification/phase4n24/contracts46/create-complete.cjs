'use strict';
const c=require('../rows/core.cjs'),codec=require('../contracts43/codecs.cjs');
const {present}=require('../contracts44/presentation.cjs');
const uuid=x=>c.assert(typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x));
const bikeFields=['id','ownerId','manufacturer','model','modelYear','configurationId','identityType','engineSize','currentMileage','nickname','color','description','plateNumber','vin','imageUrl','rahalMotorcycleId','status','createdAt','updatedAt','revision','garageAccessType','deletedAt','purgeAt'];
function execute(i){
 c.assert(['33','34','35'].includes(i.id));c.text(i.ownerId);c.text(i.operationId);c.json(i);
 const {body:b,captures:g}=i;
 for(const k of ['createdAt','updatedAt','ownershipStartedAt','ownershipCreatedAt','ownershipUpdatedAt','publicationAt','yUpdatedAt'])c.time(g[k]);
 for(const k of ['updatedAt','ownershipStartedAt','ownershipCreatedAt','ownershipUpdatedAt','publicationAt'])c.assert.equal(g[k],g.createdAt,'TRANSACTION_DEFAULT_NOW');
 c.assert(Number.isSafeInteger(g.cursor)&&g.cursor>=0);
 const config=i.catalog.find(r=>r.id===String(b.configurationId)&&r.supported);
 c.assert(b.configurationId!=null&&config,'SUPPORTED_EXACT_CONFIGURATION');
 for(const k of ['manufacturer','model','modelYear','variant','market','language'])
  if(b[k]!=null)c.assert.equal(String(b[k]).trim().toLocaleLowerCase(),String(config[k]??'').trim().toLocaleLowerCase(),'CATALOG_MISMATCH');
 const privateId=i.suppliedId??g.privateId;c.text(privateId);if(i.suppliedId===null)uuid(privateId);
 const out={id:i.id,dataClass:'EXPECTED',nativeProofVerified:false,ownerId:i.ownerId,operationId:i.operationId,scope:'catalog-parent-reservation-ownership-publication',reservations:[],motorcycles:[],ownerships:[],Y:[],publications:[],response:null,termination:'NOT_ESTABLISHED',committedEffects:'not established'};
 let row=i.existingBefore,created=false;
 if(row){c.exact(row,bikeFields);c.assert.equal(row.id,privateId);c.assert.equal(i.attempts.length,0);}
 else{
  c.assert(Array.isArray(i.attempts)&&i.attempts.length<=5);
  for(const a of i.attempts){
   c.assert(!row,'ATTEMPT_AFTER_TERMINAL_RESULT');
   c.assert(/^RAHAL-MC-[A-F0-9]{32}$/.test(a.publicId));c.assert(typeof a.reserved==='boolean');c.assert(typeof a.inserted==='boolean');
   if(!a.reserved){c.assert(!a.inserted&&a.existingAfter===null);continue;}
   c.time(a.reservationCreatedAt);c.assert.equal(a.reservationCreatedAt,g.createdAt);out.reservations.push({rahalMotorcycleId:a.publicId,createdAt:a.reservationCreatedAt});
   if(a.inserted){
    c.assert.equal(a.existingAfter,null);
    row={id:privateId,ownerId:i.ownerId,manufacturer:config.manufacturer,model:config.model,modelYear:config.modelYear,configurationId:config.id,identityType:'CATALOG',engineSize:config.engineSize,currentMileage:codec.decimal(Number(b.currentMileage??0),10,3),nickname:b.nickname?String(b.nickname):null,color:b.color==null?null:String(b.color),description:null,plateNumber:b.plateNumber==null?null:String(b.plateNumber),vin:b.vin==null?null:String(b.vin),imageUrl:b.imageUrl?String(b.imageUrl):null,rahalMotorcycleId:a.publicId,status:'ready',createdAt:g.createdAt,updatedAt:g.updatedAt,revision:1,garageAccessType:i.garageAccessType,deletedAt:null,purgeAt:null};
    c.assert(['OWNED','SUBSCRIPTION_ONLY'].includes(i.garageAccessType));
    out.motorcycles.push(row);created=true;
    if(i.ownershipTable){uuid(g.ownershipId);if(!i.ownershipConflict)out.ownerships.push({id:g.ownershipId,motorcycleId:row.id,ownerId:row.ownerId,status:'CURRENT',startedAt:g.ownershipStartedAt,endedAt:null,createdAt:g.ownershipCreatedAt,updatedAt:g.ownershipUpdatedAt});}
   }else if(a.existingAfter){c.exact(a.existingAfter,bikeFields);c.assert.equal(a.existingAfter.id,privateId);row=a.existingAfter;}
  }
  if(!row){
   c.assert.equal(i.attempts.length,5);out.response={error:'Unable to assign a permanent motorcycle identity',created:false};
   if(i.termination==='ROLLBACK_CONFIRMED'){out.reservations=[];out.termination='ROLLBACK_CONFIRMED';out.committedEffects=[];}
   else c.assert.equal(i.termination,'NOT_ESTABLISHED');
   out.wire={status:409,body:{error:'Motorcycle ID is unavailable'}};
   return out;
  }
 }
 c.assert.equal(row.ownerId,i.ownerId,'MOTORCYCLE_ID_UNAVAILABLE');
 const responseRow={...row,engineSize:config.engineSize,variant:config.variant,market:config.market,language:config.language};
 if(created){
  out.Y.push({ownerId:i.ownerId,entityType:'motorcycle',entityId:privateId,revision:row.revision,clearEpoch:0,deletedAt:null,payload:responseRow,updatedAt:g.yUpdatedAt});
  out.publications.push({cursor:g.cursor,ownerId:i.ownerId,entityType:'motorcycle',entityId:privateId,operation:'upsert',revision:row.revision,payload:responseRow,createdAt:g.publicationAt});
 }
 out.response={row:responseRow,created,replayed:false};
 out.wire={status:created?201:200,body:present('sync-mutate',{entityType:'motorcycle',operation:'create'},{entity:responseRow}).body.entity};
 if(i.failure!==null){
  c.assert(['reservation','motorcycle','ownership','publication'].includes(i.failure));
  c.assert(i.failure==='ownership'?created&&i.ownershipTable:({reservation:out.reservations,motorcycle:out.motorcycles,publication:out.publications})[i.failure].length);
  return {id:i.id,dataClass:'EXPECTED',nativeProofVerified:false,ownerId:i.ownerId,operationId:i.operationId,scope:out.scope,termination:'NOT_ESTABLISHED',committedEffects:'not established',response:{error:'Synthetic statement failure'},wire:{status:503,body:{error:'Storage unavailable'}}};
 }
 return out;
}
module.exports={execute,bikeFields};
