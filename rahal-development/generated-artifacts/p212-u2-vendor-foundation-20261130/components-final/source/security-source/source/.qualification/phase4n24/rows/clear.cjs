const c=require('./core.cjs');
module.exports={
  epoch(e){
    c.exact(e.input,[]);c.row(e.before,['ownerId','clearEpoch']);c.integer(e.before.clearEpoch);
    c.assert.equal(e.before.ownerId,e.context.ownerId,'OWNER_RELATION');
    c.assert.equal(e.before.clearEpoch,e.context.clearEpoch,'CLEAR_EPOCH');
    return c.update(e,'sync_owner_state',e.context.ownerId,{ownerId:e.context.ownerId,clearEpoch:e.context.clearEpoch+1});
  },
  motorcycleTombstone(e){
    c.exact(e.input,['eligible']);c.assert(typeof e.input.eligible==='boolean','ELIGIBILITY');
    c.row(e.before,['id','ownerId','revision','deletedAt','purgeAt','updatedAt']);c.integer(e.before.revision);
    c.assert.equal(e.before.id,e.context.motorcycleId,'MOTORCYCLE_RELATION');c.assert.equal(e.before.ownerId,e.context.ownerId,'OWNER_RELATION');
    if(!e.input.eligible||e.before.deletedAt!==null)return c.unchanged(e,'motorcycles',e.before.id);
    return c.update(e,'motorcycles',e.before.id,{...e.before,revision:e.before.revision+1,deletedAt:e.context.now,
      purgeAt:new Date(Date.parse(e.context.now)+2592000000).toISOString(),updatedAt:e.context.now});
  },
  entityTombstone(e){
    c.exact(e.input,['eligible']);c.assert(typeof e.input.eligible==='boolean','ELIGIBILITY');
    c.row(e.before,['ownerId','entityType','entityId','revision','clearEpoch','deletedAt','updatedAt']);
    c.assert.equal(e.before.ownerId,e.context.ownerId,'OWNER_RELATION');
    c.text(e.before.entityId);c.integer(e.before.revision);c.integer(e.before.clearEpoch);
    c.assert(['motorcycle','ride','maintenance-schedule','maintenance-record','fuel-log','expense','part','document','history-event'].includes(e.before.entityType),'CLEAR_ENTITY');
    if(!e.input.eligible||e.before.deletedAt!==null)return c.unchanged(e,'sync_entities',e.before.entityId);
    return c.update(e,'sync_entities',e.before.entityId,{...e.before,revision:e.before.revision+1,clearEpoch:e.context.clearEpoch+1,
      deletedAt:e.context.now,updatedAt:e.context.now});
  },
};
