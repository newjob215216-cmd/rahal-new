'use strict';
const {c,clone,empty,garage,receipt,publish,finish,failure}=require('./common.cjs');
const {privacy}=require('../contracts37/privacy.cjs');
const {bodyHash}=require('../contracts39/semantic-input.cjs');
const codec=require('./codecs.cjs');
const identity=require('./identity.cjs');
const profiles=['nickname','color','description','plateNumber','vin'];
const identities=['manufacturer','model','modelYear','variant','market','configurationId','identityType','engineSize','rahalMotorcycleId'];
function generated(i,key,e){
 const entry=i.captures.ids[key];
 c.exact(entry,['value','operationId','origin']);
 c.assert.equal(entry.origin,'EXPECTED_SERVER_GENERATION');c.assert.equal(entry.operationId,i.command.operationId);
 c.assert(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(entry.value),'GENERATED_UUID');
 c.assert(!e.generated.some(g=>g.value===entry.value),'REUSED_GENERATION');
 e.generated.push({key,value:entry.value});return entry.value;
}
function validate(i,a){
 c.exact(i.baseline,['configuration','catalog','privacy','profileExists','attempts','existingPrivate']);
 const b=i.command,old=i.bike,e=empty(),del=b.operation==='delete';
 if(old||i.prior||del){
  if(!Number.isInteger(b.expectedRevision)||b.expectedRevision<1)return failure(i,a,'REVISION_REQUIRED');
 }
 if(b.expectedRevision!==undefined&&b.expectedRevision!==(i.prior?.revision??old?.revision))return failure(i,a,'REVISION_CONFLICT');
 const branch=del?'DELETE':old?'PROFILE':'CREATE';
 let access=garage(i,branch==='CREATE'?'PRECREATE':branch,e);if(access.error)return failure(i,a,access.error);
 let row;
 if(del){
  row=old?{...old,garageAccessType:access.after.find(r=>r.id===old.id)?.garageAccessType??old.garageAccessType,deletedAt:i.captures.now,purgeAt:new Date(Date.parse(i.captures.now)+2592000000).toISOString(),updatedAt:i.captures.now,revision:old.revision+1}:
   {id:b.entityId,deletedAt:i.captures.now,revision:(i.prior?.revision??0)+1};
  if(old)e.domain.push({table:'motorcycles',operation:'UPDATE',before:clone(old),after:clone(row)});
  const changes=privacy(i.baseline.privacy,new Set(old?[old.id]:[]),i.captures.sqlNow,false);
  for(const [table,items] of Object.entries(changes))for(const item of items)e.privacy.push({table,...item});
 }else{
  if(i.prior?.deletedAt||old?.deletedAt)return failure(i,a,'TOMBSTONE_CONFLICT');
  const data=clone(b.data??{});
  if(old){
   if(Object.hasOwn(data,'currentMileage')){
    if(Number(data.currentMileage)!==Number(old.currentMileage))return failure(i,a,'PROFILE_FIELD_IMMUTABLE');
    delete data.currentMileage;
   }
   if(['imageUrl','status'].some(k=>Object.hasOwn(data,k)))return failure(i,a,'PROFILE_FIELD_IMMUTABLE');
   for(const key of identities){
    if(data[key]===undefined)continue;
    const authoritative=['variant','market'].includes(key)?i.baseline.configuration?.[key]:old[key];
    if(String(data[key])!==String(authoritative??''))return failure(i,a,'CATALOG_IDENTITY_IMMUTABLE');
    delete data[key];
   }
   if(Object.keys(data).some(k=>![...profiles,'reason'].includes(k)))return failure(i,a,'INVALID_SYNC_ENTITY');
   for(const field of profiles){
    const value=data[field];
    if(value!==undefined&&value!==null&&(typeof value!=='string'||value.length>(field==='description'?2000:200)))return failure(i,a,'INVALID_SYNC_ENTITY');
   }
   if(typeof data.vin==='string'&&data.vin.trim()&&!/^[A-HJ-NPR-Z0-9]{11,17}$/i.test(data.vin.trim()))return failure(i,a,'INVALID_SYNC_ENTITY');
   if(typeof data.plateNumber==='string'&&data.plateNumber.trim()&&!/^[\p{L}\p{N}\s-]{1,32}$/u.test(data.plateNumber.trim()))return failure(i,a,'INVALID_SYNC_ENTITY');
   row={...old,updatedAt:i.captures.now,revision:old.revision+1,garageAccessType:access.after.find(r=>r.id===old.id).garageAccessType};
   try{for(const field of profiles)if(data[field]!==undefined)row[field]=codec.text(data[field]);}
   catch{return failure(i,a,'STORAGE_CONSTRAINT');}
   e.domain.push({table:'motorcycles',operation:'UPDATE',before:clone(old),after:clone(row)});
   for(const field of profiles){
    if(data[field]===undefined||String(data[field]??'')===String(old[field]??''))continue;
    e.audit.push({id:generated(i,field,e),motorcycleId:old.id,ownerId:i.ownerId,actorId:i.ownerId,fieldName:field,beforeValue:old[field]??null,afterValue:data[field]??null,reason:typeof data.reason==='string'?data.reason.slice(0,500):null,revision:row.revision,createdAt:i.captures.sqlNow});
   }
  }else{
   if(data.currentMileage!==undefined&&(typeof data.currentMileage!=='number'||!Number.isFinite(data.currentMileage)||data.currentMileage<0))return failure(i,a,'INVALID_SYNC_ENTITY');
   access=garage(i,'CREATE',e);if(access.error)return failure(i,a,access.error);
   if(data.configurationId==null)return failure(i,a,'INVALID_SYNC_ENTITY');
   const catalog=i.baseline.catalog.find(r=>r.id===String(data.configurationId)&&r.supported);
   if(!catalog)return failure(i,a,'NOT_YET_SUPPORTED');
   if(String(data.manufacturer??'')!==catalog.manufacturer||String(data.model??'')!==catalog.model||Number(data.modelYear)!==catalog.modelYear||
     typeof data.variant!=='string'||data.variant!==catalog.variant||typeof data.market!=='string'||data.market!==catalog.market)return failure(i,a,'INVALID_SYNC_ENTITY');
   row={id:b.entityId,ownerId:i.ownerId,manufacturer:data.manufacturer,model:data.model,modelYear:Number(data.modelYear),configurationId:catalog.id,identityType:'CATALOG',
    engineSize:data.engineSize??null,currentMileage:null,nickname:data.nickname??null,color:data.color??null,description:data.description??null,plateNumber:data.plateNumber??null,vin:data.vin??null,
    imageUrl:null,status:'ready',createdAt:i.captures.sqlNow,updatedAt:i.captures.now,revision:1,garageAccessType:access.owned<1+access.purchased?'OWNED':'SUBSCRIPTION_ONLY',deletedAt:null,purgeAt:null};
   try{
    row.currentMileage=codec.decimal(data.currentMileage??0,10,3);
    for(const field of ['manufacturer','model','engineSize',...profiles])row[field]=codec.text(row[field]);
   }catch{return failure(i,a,'STORAGE_CONSTRAINT');}
   row=identity.insert(i,e,row,()=>generated(i,'ownership',e));
   if(row===null)return failure(i,a,'IDENTITY_EXHAUSTED');
   e.domain.push({table:'motorcycle_mileage_events',operation:'INSERT',before:null,after:{id:generated(i,'mileage',e),motorcycleId:row.id,ownerId:i.ownerId,mileage:codec.decimal(data.currentMileage??0,12,1),source:data.currentMileage===undefined?'UNKNOWN':'INITIAL_OWNER_REPORTED',provenance:'OWNER_REPORTED',evidenceId:null,originEventId:null,operationId:b.operationId,operationHash:bodyHash(b),recordedAt:i.captures.now,createdAt:i.captures.sqlNow}});
   if(row.configurationId){
    const profileId=generated(i,'profile',e);
    if(!i.baseline.profileExists)e.domain.push({table:'motorcycle_knowledge_profiles',operation:'INSERT',before:null,after:{id:profileId,configurationId:row.configurationId,status:'PENDING',profileVersion:1,verifiedAt:null,facts:{},createdAt:i.captures.sqlNow,updatedAt:i.captures.sqlNow}});
   }
   if(row.ownerId!==i.ownerId)return failure(i,a,'NOT_FOUND');
  }
 }
 const revision=Math.max(row.revision,(i.prior?.revision??0)+1);
 publish(i,e,'motorcycle',b.entityId,row,revision,i.prior,del);
 const response={operationId:b.operationId,entity:clone(row),revision};receipt(i,e,response);
 return finish(i,a,del?(old?'DELETE':'ABSENT_DELETE'):branch,e,response);
}
module.exports={validate};
