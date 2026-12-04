// Canonical expected projections of sync.ts:205–343; no DB or application imports.
const c=require('../rows/core.cjs');
const {validateDimensions}=require('./dimensions.cjs');
const fields={
  'maintenance-schedule':['name','mileageInterval','timeIntervalDays','lastCompletedMileage','lastCompletedAt','nextMileage','nextAt','sourceId','reminderThresholds'],
  'maintenance-record':['scheduleId','completedMileage','completedAt','providerName','verification','partsUsed','oilType','cost','notes','receiptUrl'],
  'fuel-log':['liters','price','mileage','fuelType','recordedAt'],
  expense:['category','amount','mileage','description','occurredAt'],
  part:['name','brand','partNumber','installedAt','installedMileage','price','photoUrl','notes'],
  document:['documentType','name','storageKey','mimeType','isPrivate'],
};
const tables={'maintenance-schedule':'maintenance_schedules','maintenance-record':'maintenance_records','fuel-log':'fuel_logs',
  expense:'expenses',part:'parts',document:'documents'};
const numbers=new Set(['mileageInterval','timeIntervalDays','lastCompletedMileage','nextMileage','completedMileage','cost','liters','price','mileage','amount','installedMileage']);
const dates=new Set(['lastCompletedAt','nextAt','completedAt','recordedAt','occurredAt','installedAt']);
function values(type,row){
  c.exact(row,Object.keys(row));
  for(const [key,value] of Object.entries(row)){
    c.assert(fields[type].includes(key),'UNKNOWN_CHILD_FIELD');
    if(value===null)continue;
    if(numbers.has(key))c.number(value);
    else if(dates.has(key))c.time(value);
    else if(key==='isPrivate')c.assert(typeof value==='boolean','CHILD_BOOLEAN');
    else if(key==='partsUsed'){c.assert(Array.isArray(value));for(const p of value)c.text(p);}
    else if(key==='reminderThresholds')c.json(value);
    else c.assert(typeof value==='string','CHILD_TEXT');
  }
}
function effect(dimension,identity,resource,operation,before,after){return {dimension,identity,resource,operation,before,after};}
function validateSyncChild(i,actual){
  c.exact(i,['callback','operationId','requestHash','ownerId','ownershipEpoch','motorcycleId','entityType','entityId',
    'operation','clearEpoch','requestClearEpoch','expectedRevision','now','parent','before','patch','prior','attachmentClaim']);
  c.assert.equal(i.callback,'sync-mutate','CHILD_CALLBACK');
  for(const k of ['operationId','ownerId','ownershipEpoch','motorcycleId','entityId'])c.text(i[k]);
  c.assert(Object.hasOwn(fields,i.entityType),'UNKNOWN_CHILD_TYPE');
  c.assert(['upsert','delete'].includes(i.operation),'CHILD_OPERATION');
  c.assert(/^[0-9a-f]{64}$/.test(i.requestHash),'REQUEST_HASH');
  c.integer(i.clearEpoch);c.assert.equal(i.requestClearEpoch,i.clearEpoch,'CLEAR_EPOCH');c.time(i.now);
  c.exact(i.parent,['id','ownerId','deletedAt']);
  c.assert.equal(i.parent.id,i.motorcycleId,'PARENT_ID');c.assert.equal(i.parent.ownerId,i.ownerId,'PARENT_OWNER');
  c.assert.equal(i.parent.deletedAt,null,'PARENT_DELETED');
  values(i.entityType,i.patch);
  if(i.before!==null){
    c.exact(i.before,['id','motorcycleId','values','maintenanceMarkers']);
    c.assert.equal(i.before.id,i.entityId,'CHILD_ID');c.assert.equal(i.before.motorcycleId,i.motorcycleId,'CHILD_MOTORCYCLE');
    if(i.entityType==='maintenance-record'){
      c.exact(i.before.maintenanceMarkers,['maintenanceRuleKey','maintenanceEventKey','completionOperationId']);
      for(const value of Object.values(i.before.maintenanceMarkers)){
        c.assert(value===null||typeof value==='string','MAINTENANCE_MARKER');
        c.assert(!value,'IMMUTABLE_CHILD');
      }
    }else c.assert.equal(i.before.maintenanceMarkers,null,'UNRELATED_MAINTENANCE_MARKER');
    values(i.entityType,i.before.values);
  }
  if(i.prior!==null){
    c.exact(i.prior,['ownerId','entityType','entityId','revision','clearEpoch','deletedAt','payload','updatedAt']);
    c.assert.equal(i.prior.ownerId,i.ownerId,'Y_OWNER');c.assert.equal(i.prior.entityType,i.entityType,'Y_TYPE');c.assert.equal(i.prior.entityId,i.entityId,'Y_ID');
    c.integer(i.prior.revision);c.integer(i.prior.clearEpoch);c.assert.equal(i.prior.deletedAt,null,'Y_DELETED');
    c.json(i.prior.payload);c.time(i.prior.updatedAt);
  }
  if(i.prior!==null||i.before!==null||i.operation==='delete'){
    c.assert(i.prior!==null,'REVISION_REQUIRED');c.assert.equal(i.expectedRevision,i.prior.revision,'REVISION_CONFLICT');
  }else c.assert.equal(i.expectedRevision,null,'UNEXPECTED_REVISION');
  if(i.entityType==='maintenance-record'&&i.operation!=='delete'&&Object.hasOwn(i.patch,'verification'))
    c.assert.equal(i.patch.verification,'owner_recorded','EVIDENCE_AUTHORITY');
  const domain=[];
  const attachment=i.entityType==='document'?i.patch.storageKey:i.entityType==='part'?i.patch.photoUrl:i.entityType==='maintenance-record'?i.patch.receiptUrl:null;
  if(attachment!==null&&attachment!==undefined){
    const a=i.attachmentClaim;c.exact(a,['id','ownerId','motorcycleId','objectPath','status','consumedAt','expiresAt','mimeType']);
    c.text(a.id);c.assert.equal(a.ownerId,i.ownerId,'CLAIM_OWNER');c.assert.equal(a.motorcycleId,i.motorcycleId,'CLAIM_MOTORCYCLE');
    c.assert.equal(a.objectPath,attachment,'CLAIM_PATH');c.assert.equal(a.status,'COMPLETED','CLAIM_STATUS');
    c.assert.equal(a.consumedAt,null,'CLAIM_CONSUMED');c.time(a.expiresAt);c.assert(Date.parse(a.expiresAt)>Date.parse(i.now),'CLAIM_EXPIRED');
    c.text(a.mimeType.trim());
    domain.push(effect('DOMAIN_EFFECT',a.id,'upload_claims','UPDATE',a,{...a,status:'CONSUMED',consumedAt:i.now}));
  }else c.assert.equal(i.attachmentClaim,null,'UNRELATED_CLAIM');
  const before=i.before===null?null:{id:i.before.id,motorcycleId:i.before.motorcycleId,...i.before.values};
  const after=i.operation==='delete'?null:{...before,...i.patch,id:i.entityId,motorcycleId:i.motorcycleId};
  const payload=i.operation==='delete'?(before??{id:i.entityId,motorcycleId:i.motorcycleId}):after;
  domain.push(effect('DOMAIN_EFFECT',i.entityId,tables[i.entityType],
    i.operation==='delete'?(before===null?'NONE':'DELETE'):(before===null?'INSERT':'UPDATE'),before,after));
  const revision=(i.prior?.revision??0)+1;
  const entity={ownerId:i.ownerId,entityType:i.entityType,entityId:i.entityId,revision,
    clearEpoch:i.prior?.clearEpoch??i.clearEpoch,deletedAt:i.operation==='delete'?i.now:null,payload,updatedAt:i.now};
  const change={ownerId:i.ownerId,entityType:i.entityType,entityId:i.entityId,operation:i.operation==='delete'?'delete':'upsert',revision,payload};
  const required={callback:'sync-mutate',operationId:i.operationId,ownerId:i.ownerId,ownershipEpoch:i.ownershipEpoch,domain,
    publications:[effect('PUBLICATION_EFFECT',i.entityId,'sync_entities',i.prior===null?'INSERT':'UPDATE',i.prior,entity),
      effect('PUBLICATION_EFFECT',i.entityId,'sync_changes','INSERT',null,change)],
    receipt:{dimension:'RECEIPT_EFFECT',ownerId:i.ownerId,operationId:i.operationId,requestHash:i.requestHash,
      response:{operationId:i.operationId,entity:payload,revision}}};
  validateDimensions(required,actual);
  return {status:'EXPECTED_SYNC_CHILD_RELATION_VALID',nativeProofVerified:false};
}
module.exports={validateSyncChild};
