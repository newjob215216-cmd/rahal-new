'use strict';
const c=require('../rows/core.cjs');
const {privacy}=require('../contracts37/privacy.cjs');
function validate(i,a){
 c.exact(i,['callback','operationId','ownerId','ownershipEpoch','requestHash','clearEpoch','now','sqlNow','publicationTimes','bikes','entities','privacy',...(Object.hasOwn(i,'captures')?['captures']:[])]);
 c.assert.equal(i.callback,'sync-clear');for(const key of ['operationId','ownerId','ownershipEpoch'])c.text(i[key]);
 c.integer(i.clearEpoch);c.time(i.now);c.time(i.sqlNow);c.json(i.bikes);c.json(i.entities);
 const selected=[],locked=new Set(),bikeIds=new Set();
 for(const b of i.bikes){
  c.text(b.id);c.text(b.ownerId);c.integer(b.revision);c.time(b.updatedAt);
  c.assert(Object.hasOwn(b,'garageAccessType')&&(b.garageAccessType===null||typeof b.garageAccessType==='string'));
  c.assert(Object.hasOwn(b,'deletedAt'));if(b.deletedAt!==null)c.time(b.deletedAt);
  c.assert(!bikeIds.has(b.id));bikeIds.add(b.id);
  if(b.ownerId!==i.ownerId||b.deletedAt!==null)continue;
  if(b.garageAccessType==='SUBSCRIPTION_ONLY')locked.add(b.id);
  else if(b.garageAccessType!==null)selected.push(b);
 }
 const key=r=>JSON.stringify([r.ownerId,r.entityType,r.entityId]),states=new Map(),entities=[];
 for(const r of i.entities){
  c.exact(r,['ownerId','entityType','entityId','revision','clearEpoch','deletedAt','payload','updatedAt']);
  for(const k of ['ownerId','entityType','entityId'])c.text(r[k]);c.integer(r.revision);c.integer(r.clearEpoch);c.time(r.updatedAt);
  c.assert(!states.has(key(r)));states.set(key(r),r);
  if(r.ownerId===i.ownerId&&r.deletedAt===null&&!(r.entityType==='motorcycle'&&locked.has(r.entityId))&&!(typeof r.payload?.motorcycleId==='string'&&locked.has(r.payload.motorcycleId)))entities.push(r);
 }
 c.exact(i.publicationTimes,selected.map(b=>b.id));for(const time of Object.values(i.publicationTimes))c.time(time);
 const motorcycleWrites=[],Y=[],publications=[],epoch=i.clearEpoch+1;
 for(const b of selected){
  const payload={...b,revision:b.revision+1,deletedAt:i.now,purgeAt:new Date(Date.parse(i.now)+2592000000).toISOString()};
  motorcycleWrites.push({before:b,after:{...payload,updatedAt:i.now}});
  const scope={ownerId:i.ownerId,entityType:'motorcycle',entityId:b.id};
  const before=states.get(key(scope))??null,after={...scope,revision:b.revision+1,clearEpoch:epoch,deletedAt:i.now,payload,updatedAt:i.publicationTimes[b.id]};
  Y.push({before,after});states.set(key(scope),after);
  publications.push({...scope,operation:'delete',revision:b.revision+1,payload});
 }
 for(const r of entities){
  const before=states.get(key(r)),after={...before,revision:r.revision+1,clearEpoch:epoch,deletedAt:i.now,updatedAt:i.now};
  Y.push({before,after});states.set(key(r),after);
  publications.push({ownerId:i.ownerId,entityType:r.entityType,entityId:r.entityId,operation:'delete',revision:r.revision+1,payload:r.payload});
 }
 const expected={dataClass:'EXPECTED',observed:false,callback:'sync-clear',operationId:i.operationId,ownerId:i.ownerId,ownershipEpoch:i.ownershipEpoch,
  motorcycles:motorcycleWrites,privacy:privacy(i.privacy,new Set(selected.map(b=>b.id)),i.sqlNow,true),syncEntities:Y,syncChanges:publications,
  receipt:{ownerId:i.ownerId,operationId:i.operationId,requestHash:i.requestHash,response:{operationId:i.operationId,deleted:selected.length+entities.length,clearEpoch:epoch}},
  ownerState:{before:{ownerId:i.ownerId,clearEpoch:i.clearEpoch},after:{ownerId:i.ownerId,clearEpoch:epoch,updatedAt:i.now}}};
 if(i.captures){
  c.exact(i.captures,['changes','receiptCreatedAt','ownerUpdatedAt']);
  c.time(i.captures.receiptCreatedAt);c.time(i.captures.ownerUpdatedAt);
  c.assert.equal(i.captures.changes.length,publications.length);
  const cursors=new Set();
  expected.syncChanges=publications.map((p,n)=>{
   const capture=i.captures.changes[n];c.exact(capture,['cursor','createdAt']);
   c.integer(capture.cursor);c.assert(capture.cursor>0);c.time(capture.createdAt);c.assert(!cursors.has(capture.cursor));cursors.add(capture.cursor);
   return {...p,cursor:capture.cursor,createdAt:capture.createdAt};
  });
  expected.receipt={...expected.receipt,status:'applied',createdAt:i.captures.receiptCreatedAt};
  expected.ownerState.before.updatedAt=i.captures.ownerUpdatedAt;
 }
 c.exact(a,Object.keys(expected));c.json(a);c.assert.deepEqual(a,expected);
 return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validate};
