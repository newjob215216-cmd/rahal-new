'use strict';
const c=require('../rows/core.cjs');
const {bodyHash}=require('../contracts39/semantic-input.cjs');
const {definition,validateRow,projection,parameterText}=require('./child-rows.cjs');
const {validateClassification}=require('../contracts36/garage-classification.cjs');
const {authorityCode}=require('./authority-input.cjs');
const authorityKeys=new Set(('evidenceAuthority evidence_authority authority authorityStatus authority_status verificationAuthority verification_authority verificationStatus verification_status verificationState verification_state verified isVerified is_verified verifiedBy verified_by verifiedAt verified_at independentlyVerified verifier verifierId verifier_id').split(' '));
function deniesAuthority(data){
 if(!data||typeof data!=='object'||Array.isArray(data))return false;
 return Object.entries(data).some(([key,value])=>authorityKeys.has(key)||
  (key==='verification'&&value!=='owner_recorded')||
  (['provenance','evidenceType','evidenceTier','fitmentProvenance'].includes(key)&&typeof value==='string'&&
   ['VERIFIED','DOCUMENT_VERIFIED','WORKSHOP_VERIFIED','MANUFACTURER_VERIFIED','OEM_VERIFIED'].includes(value.trim().toUpperCase()))||
  (key==='component'&&deniesAuthority(value)));
}
function validateChildManifest(i,a){
 c.exact(i,['dataClass','observed','callback','ownerId','ownershipEpoch','body','bike','ownerState','child','prior',
  'collisionRow','claimSelected','claimAtConsume','classification','classificationResult','entitlements','subscriptions','references','captures','operationHashColumn']);
 c.assert.equal(i.dataClass,'EXPECTED');c.assert.equal(i.observed,false);c.assert.equal(i.callback,'sync-mutate');
 c.text(i.ownerId);c.text(i.ownershipEpoch);c.json(i.body);
 const b=i.body,type=b.entityType,d=definition(type),deleting=b.operation==='delete';
 for(const k of ['operationId','entityId']){c.text(b[k]);c.assert(b[k].length<=256,'COMMAND_ID_LENGTH');}
 c.assert.equal(typeof b.motorcycleId,'string');c.assert(Number.isInteger(b.clearEpoch)&&b.clearEpoch>=0,'COMMAND_EPOCH');
 c.exact(i.captures,['dataClass','observed','operationId','origin','sqlNow','claimSelectAt','claimConsumeAt','entityDeletedAt','entityUpdatedAt','changeCursor']);
 c.assert.equal(i.captures.dataClass,'EXPECTED');c.assert.equal(i.captures.observed,false);
 c.assert.equal(i.captures.operationId,b.operationId);c.assert.equal(i.captures.origin,'EXPECTED_SERVER_CAPTURE');
 for(const k of ['sqlNow','claimSelectAt','claimConsumeAt','entityDeletedAt','entityUpdatedAt'])c.time(i.captures[k]);
 c.assert(Number.isSafeInteger(i.captures.changeCursor)&&i.captures.changeCursor>0,'CURSOR_CAPTURE');
 c.assert.equal(typeof i.operationHashColumn,'boolean');
 const lockedOwner=i.ownerState??{ownerId:i.ownerId,clearEpoch:0,updatedAt:i.captures.sqlNow};
 c.exact(lockedOwner,['ownerId','clearEpoch','updatedAt']);c.assert.equal(lockedOwner.ownerId,i.ownerId);c.time(lockedOwner.updatedAt);
 c.exact(a,['dataClass','observed','callback','operationId','ownerId','ownershipEpoch','entityType','entityId','branch',
  'classification','child','claim','Y','publication','receipt','mileage','error','ownerStateEffect','receiptClaim','claimOutcome']);
 c.json(a);
 c.assert.equal(a.dataClass,'EXPECTED');c.assert.equal(a.observed,false);
 for(const [k,v]of Object.entries({callback:'sync-mutate',operationId:b.operationId,ownerId:i.ownerId,ownershipEpoch:i.ownershipEpoch,entityType:type,entityId:b.entityId}))c.assert.equal(a[k],v,'MANIFEST_SCOPE:'+k);
 c.assert.deepEqual(a.mileage,{kind:'NOT_APPLICABLE',reason:'NON_RIDE_CHILD',motorcycleWrite:null},'NO_VEHICLE_MILEAGE');
 const fail=(code)=>{
  c.assert.equal(a.branch,'ROLLBACK');c.assert.equal(a.error,code);
  c.assert.equal(a.claimOutcome,'ROLLED_BACK');
  for(const k of ['classification','child','claim','Y','publication','receipt','ownerStateEffect','receiptClaim'])c.assert.equal(a[k],null,'ROLLBACK_EFFECT:'+k);
  return {dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code};
 };
 const immutable=i.child&&['maintenanceRuleKey','maintenanceEventKey','completionOperationId'].some(k=>i.child[k]);
 const authority=authorityCode(b);
 if(authority){
  if(type==='maintenance-record'&&i.bike?.ownerId===i.ownerId&&i.bike.id===b.motorcycleId&&i.child?.motorcycleId===b.motorcycleId&&immutable)return fail('PHASE7_MAINTENANCE_IMMUTABLE');
  if(['maintenance-record','document'].includes(type)&&!deleting&&(deniesAuthority(b)||deniesAuthority(b.data)))return fail('EVIDENCE_AUTHORITY_FORBIDDEN');
  return fail(authority);
 }
 if(!['maintenance-record','document'].includes(type)&&(deniesAuthority(b)||deniesAuthority(b.data)))return fail('EVIDENCE_AUTHORITY_FORBIDDEN');
 if(b.clearEpoch!==lockedOwner.clearEpoch)return fail('CLEAR_EPOCH_CONFLICT');
 if(!i.bike||i.bike.id!==b.motorcycleId||i.bike.ownerId!==i.ownerId||i.bike.deletedAt!==null)return fail('NOT_FOUND');
 c.assert.equal(i.classification.callback,'sync-mutate');c.assert.equal(i.classification.ownerId,i.ownerId);
 c.json(i.entitlements);c.json(i.subscriptions);
 const purchased=i.entitlements.filter(r=>r.userId===i.ownerId&&r.kind==='purchased_garage_slots'&&r.status==='ACTIVE').reduce((n,r)=>n+r.quantity,0);
 c.assert.equal(i.classification.purchasedSlots,purchased,'ENTITLEMENT_BASELINE');
 const plus=i.subscriptions.some(r=>r.userId===i.ownerId&&['ACTIVE','GRACE_PERIOD','PAST_DUE','CANCELED'].includes(r.status)&&
  r.currentPeriodEndsAt!==null&&Date.parse(r.currentPeriodEndsAt)>Date.parse(i.classification.now));
 validateClassification(i.classification,i.classificationResult);
 const bikes=i.classificationResult.after;
 const current=bikes.find(row=>row.id===b.motorcycleId);
 if(!current||!(current.garageAccessType==='OWNED'||plus)||bikes.indexOf(current)>=Math.max(1+purchased,plus?5:1+purchased))return fail('GARAGE_MOTORCYCLE_LOCKED');
 if(i.child!==null){
  validateRow(type,i.child);
  if(i.child.id!==b.entityId||i.child.motorcycleId!==b.motorcycleId)return fail('NOT_FOUND');
 }
 if(type==='maintenance-record'&&i.child&&['maintenanceRuleKey','maintenanceEventKey','completionOperationId'].some(k=>i.child[k]))return fail('PHASE7_MAINTENANCE_IMMUTABLE');
 if((!['maintenance-record','document'].includes(type)||!deleting)&&(deniesAuthority(b)||deniesAuthority(b.data)))return fail('EVIDENCE_AUTHORITY_FORBIDDEN');
 if(i.prior!==null){
  c.exact(i.prior,['ownerId','entityType','entityId','revision','clearEpoch','deletedAt','payload','updatedAt']);
  c.assert.equal(i.prior.ownerId,i.ownerId,'PRIOR_OWNER');c.assert.equal(i.prior.entityType,type,'PRIOR_TYPE');c.assert.equal(i.prior.entityId,b.entityId,'PRIOR_ID');
 }
 if(i.child!==null||i.prior!==null||deleting){
  if(!Number.isInteger(b.expectedRevision)||b.expectedRevision<1)return fail('REVISION_REQUIRED');
  if(!i.prior||i.prior.deletedAt!==null||b.expectedRevision!==i.prior.revision)return fail('REVISION_CONFLICT');
 }
 const data=b.data!==null&&typeof b.data==='object'&&!Array.isArray(b.data)?b.data:{};
 for(const [key,kind]of Object.entries(d.fields)){
  if(kind!=='date'||key==='createdAt'||(d.writable&&!d.writable.includes(key))||data[key]===undefined||data[key]===null)continue;
  if(!['string','number'].includes(typeof data[key])||!Number.isFinite(new Date(data[key]).getTime()))return fail('INVALID_SYNC_ENTITY');
 }
 const attachment=type==='document'?data.storageKey:type==='part'?data.photoUrl:type==='maintenance-record'?data.receiptUrl:undefined;
 let claimWrite=null;
 if(attachment!==null&&attachment!==undefined){
  const selected=i.claimSelected;
  const claimFields=['id','ownerId','motorcycleId','objectPath','mimeType','declaredName','declaredSize','status','actualSize','detectedMimeType','checksum','providerGeneration','expiresAt','completedAt','consumedAt','createdAt'];
  if(selected!==null){c.exact(selected,claimFields);c.time(selected.expiresAt);}
  if(i.claimAtConsume!==null){c.exact(i.claimAtConsume,claimFields);c.time(i.claimAtConsume.expiresAt);}
  if(!selected||selected.ownerId!==i.ownerId||selected.motorcycleId!==b.motorcycleId||selected.objectPath!==parameterText(attachment)||
    selected.status!=='COMPLETED'||selected.consumedAt!==null||Date.parse(selected.expiresAt)<=Date.parse(i.captures.claimSelectAt)||
    typeof selected.mimeType!=='string'||!selected.mimeType.trim())return fail('INVALID_SYNC_ENTITY');
  c.json(selected);c.text(selected.id);
  if(i.claimAtConsume!==null){
   c.json(i.claimAtConsume);c.assert.equal(i.claimAtConsume.id,selected.id,'CLAIM_ID');
   if(i.claimAtConsume.status==='COMPLETED'&&i.claimAtConsume.consumedAt===null){
    claimWrite={table:'private_upload_claims',operation:'UPDATE',before:i.claimAtConsume,
     after:{...i.claimAtConsume,status:'CONSUMED',consumedAt:i.captures.claimConsumeAt}};
   }
  }
  // Source performs no affected-row assertion. Zero-row consume is NOT
  // silently converted into a source rollback or a successful claim write.
 }
 let row;
 if(deleting)row=i.child??{id:b.entityId,motorcycleId:b.motorcycleId};
 else{
  const writable=d.writable??Object.keys(d.fields).filter(key=>key!=='createdAt');
  if(i.child!==null&&!writable.some(key=>Object.hasOwn(data,key)))return fail('EMPTY_UPDATE');
  try{row=projection(type,i.child,data,b.entityId,b.motorcycleId,i.captures.sqlNow);}
  catch(error){
   if(/DATE_/.test(error.message))return fail('INVALID_SYNC_ENTITY');
   return fail('STORAGE_CONSTRAINT');
  }
  if(i.child===null&&i.collisionRow!==null&&i.collisionRow.id===b.entityId)return fail('ENTITY_ID_CONFLICT');
  c.exact(i.references,['schedules','sources','usedSchedules','referencedMaintenanceRecords']);
  if(type==='maintenance-record'&&row.scheduleId!==null&&!i.references.schedules.includes(row.scheduleId))return fail('STORAGE_CONSTRAINT');
  if(type==='maintenance-schedule'&&row.sourceId!==null&&!i.references.sources.includes(row.sourceId))return fail('STORAGE_CONSTRAINT');
 }
 if(deleting&&i.child!==null&&((type==='maintenance-schedule'&&i.references.usedSchedules.includes(b.entityId))||
  (type==='maintenance-record'&&i.references.referencedMaintenanceRecords.includes(b.entityId))))return fail('STORAGE_CONSTRAINT');
 const operation=deleting?(i.child===null?'NO-OP':'DELETE'):(i.child===null?'INSERT':'UPDATE');
 c.assert.equal(a.branch,operation,'BRANCH');
 c.assert.equal(a.error,null);
 c.assert.equal(a.claimOutcome,attachment===undefined||attachment===null?'NOT_REQUESTED':claimWrite===null?'NO_MATCH_AT_UPDATE':'CONSUMED','CLAIM_OUTCOME');
 c.assert.deepEqual(a.ownerStateEffect,i.ownerState===null?{table:'sync_owner_state',operation:'INSERT',before:null,after:lockedOwner}:null,'OWNER_STATE_EFFECT');
 c.assert.deepEqual(a.classification,i.classificationResult.writes,'CLASSIFICATION_EFFECT');
 c.assert.deepEqual(a.child,{table:d.table,operation,before:i.child,after:deleting?null:row},'CHILD_EFFECT');
 c.assert.deepEqual(a.claim,claimWrite,'CLAIM_EFFECT');
 const revision=(i.prior?.revision??0)+1,deletedAt=deleting?i.captures.entityDeletedAt:null;
 c.assert.deepEqual(a.Y,{before:i.prior,after:{ownerId:i.ownerId,entityType:type,entityId:b.entityId,revision,
  clearEpoch:i.prior?.clearEpoch??lockedOwner.clearEpoch,deletedAt,payload:row,updatedAt:i.captures.entityUpdatedAt}},'Y_EFFECT');
 c.assert.deepEqual(a.publication,{cursor:i.captures.changeCursor,ownerId:i.ownerId,entityType:type,entityId:b.entityId,
  operation:deleting?'delete':'upsert',revision,payload:row,createdAt:i.captures.sqlNow},'PUBLICATION_EFFECT');
 const hash=bodyHash(b),compatibility=i.operationHashColumn?{operationHash:hash}:{};
 c.assert.deepEqual(a.receiptClaim,{ownerId:i.ownerId,operationId:b.operationId,requestHash:hash,...compatibility,
  status:'applied',createdAt:i.captures.sqlNow,response:{}},'RECEIPT_CLAIM');
 c.assert.deepEqual(a.receipt,{ownerId:i.ownerId,operationId:b.operationId,requestHash:hash,...compatibility,
  status:'applied',createdAt:i.captures.sqlNow,response:{operationId:b.operationId,entity:row,revision}},'RECEIPT_EFFECT');
 return {dataClass:'EXPECTED',nativeProofVerified:false,outcome:operation};
}
module.exports={validateChildManifest};
