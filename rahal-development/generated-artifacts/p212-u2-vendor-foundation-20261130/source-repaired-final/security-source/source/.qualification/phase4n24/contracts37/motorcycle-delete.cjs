const c=require('../rows/core.cjs');
const {privacy}=require('./privacy.cjs');
function validateMotorcycleDelete(i,a){
  c.exact(i,['callback','operationId','ownerId','ownershipEpoch','requestHash','entityId','clearEpoch','now','sqlNow','before','prior','privacy']);
  c.assert.equal(i.callback,'sync-mutate');for(const k of ['operationId','ownerId','ownershipEpoch','entityId'])c.text(i[k]);
  c.time(i.now);c.time(i.sqlNow);c.integer(i.clearEpoch);c.assert(/^[a-f0-9]{64}$/.test(i.requestHash));
  if(i.before!==null){
    c.exact(i.before,['id','ownerId','revision','deletedAt','purgeAt','updatedAt']);
    c.assert.equal(i.before.id,i.entityId);c.assert.equal(i.before.ownerId,i.ownerId);c.integer(i.before.revision);
  }
  if(i.prior!==null){
    c.exact(i.prior,['ownerId','entityType','entityId','revision','clearEpoch','deletedAt','payload','updatedAt']);
    c.assert.equal(i.prior.ownerId,i.ownerId);c.assert.equal(i.prior.entityType,'motorcycle');c.assert.equal(i.prior.entityId,i.entityId);
    c.integer(i.prior.revision);c.integer(i.prior.clearEpoch);
  }
  const revision=i.before?i.before.revision+1:(i.prior?.revision??0)+1;
  const payload=i.before?{...i.before,revision,deletedAt:i.now,purgeAt:new Date(Date.parse(i.now)+2592000000).toISOString(),updatedAt:i.now}:
    {id:i.entityId,deletedAt:i.now,revision};
  const p=privacy(i.privacy,new Set(i.before?[i.entityId]:[]),i.sqlNow,false);
  const expected={dataClass:'EXPECTED',observed:false,callback:'sync-mutate',operationId:i.operationId,ownerId:i.ownerId,ownershipEpoch:i.ownershipEpoch,
    motorcycle:i.before?{before:i.before,after:payload}:null,privacy:p,
    syncEntity:{before:i.prior,after:{ownerId:i.ownerId,entityType:'motorcycle',entityId:i.entityId,revision,clearEpoch:i.prior?.clearEpoch??i.clearEpoch,deletedAt:i.now,payload,updatedAt:i.now}},
    syncChange:{ownerId:i.ownerId,entityType:'motorcycle',entityId:i.entityId,operation:'delete',revision,payload},
    receipt:{ownerId:i.ownerId,operationId:i.operationId,requestHash:i.requestHash,response:{operationId:i.operationId,entity:payload,revision}}};
  c.exact(a,Object.keys(expected));c.json(a);c.assert.deepEqual(a,expected,'DELETE_MANIFEST');
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validateMotorcycleDelete};
