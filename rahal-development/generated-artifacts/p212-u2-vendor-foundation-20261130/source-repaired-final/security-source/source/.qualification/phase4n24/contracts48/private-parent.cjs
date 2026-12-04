'use strict';
const assert=require('node:assert/strict'),codec=require('../contracts43/codecs.cjs'),{present}=require('../contracts44/presentation.cjs');
// Source-specific parent projection. Unlike the retained candidate, an empty
// caller string is not rejected: garage.ts uses a nullish private-ID choice.
function execute(i){
 const b=i.body,g=i.captures,config=i.catalog.find(c=>c.id===String(b.configurationId)&&c.supported),id=i.suppliedId??g.privateId;
 assert.equal(typeof id,'string');if(i.suppliedId===null)assert.match(id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
 const out={id:i.id,dataClass:'EXPECTED',nativeProofVerified:false,ownerId:i.ownerId,operationId:i.operationId,scope:'catalog-parent-reservation-ownership-publication',reservations:[],motorcycles:[],ownerships:[],Y:[],publications:[],response:null,termination:'NOT_ESTABLISHED',committedEffects:'not established'};
 let row=i.existingBefore,created=false;
 if(!row){
  assert(i.attempts.length<=5);
  for(const a of i.attempts){
   assert(!row,'ATTEMPT_AFTER_TERMINAL_RESULT');assert.match(a.publicId,/^RAHAL-MC-[A-F0-9]{32}$/);
   if(!a.reserved)continue;
   out.reservations.push({rahalMotorcycleId:a.publicId,createdAt:a.reservationCreatedAt});
   if(a.inserted){
    row={id,ownerId:i.ownerId,manufacturer:config.manufacturer,model:config.model,modelYear:config.modelYear,configurationId:config.id,identityType:'CATALOG',engineSize:config.engineSize,currentMileage:codec.decimal(Number(b.currentMileage??0),10,3),nickname:b.nickname?String(b.nickname):null,color:b.color==null?null:String(b.color),description:null,plateNumber:b.plateNumber==null?null:String(b.plateNumber),vin:b.vin==null?null:String(b.vin),imageUrl:b.imageUrl?String(b.imageUrl):null,rahalMotorcycleId:a.publicId,status:'ready',createdAt:g.createdAt,updatedAt:g.updatedAt,revision:1,garageAccessType:i.garageAccessType,deletedAt:null,purgeAt:null};
    created=true;out.motorcycles.push(row);
    if(i.ownershipTable&&!i.ownershipConflict)out.ownerships.push({id:g.ownershipId,motorcycleId:id,ownerId:i.ownerId,status:'CURRENT',startedAt:g.ownershipStartedAt,endedAt:null,createdAt:g.ownershipCreatedAt,updatedAt:g.ownershipUpdatedAt});
   }else if(a.existingAfter)row=a.existingAfter;
  }
 }
 if(!row){assert.equal(i.attempts.length,5);out.response={error:'Unable to assign a permanent motorcycle identity',created:false};out.wire={status:409,body:{error:'Motorcycle ID is unavailable'}};return out;}
 assert.equal(row.id,id);assert.equal(row.ownerId,i.ownerId,'MOTORCYCLE_ID_UNAVAILABLE');
 const responseRow={...row,engineSize:config.engineSize,variant:config.variant,market:config.market,language:config.language};
 if(created){out.Y.push({ownerId:i.ownerId,entityType:'motorcycle',entityId:id,revision:row.revision,clearEpoch:0,deletedAt:null,payload:responseRow,updatedAt:g.yUpdatedAt});out.publications.push({cursor:g.cursor,ownerId:i.ownerId,entityType:'motorcycle',entityId:id,operation:'upsert',revision:row.revision,payload:responseRow,createdAt:g.publicationAt});}
 out.response={row:responseRow,created,replayed:false};out.wire={status:created?201:200,body:present('sync-mutate',{entityType:'motorcycle',operation:'create'},{entity:responseRow}).body.entity};return out;
}
module.exports={execute};
