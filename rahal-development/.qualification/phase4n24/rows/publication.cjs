const c=require('./core.cjs');
module.exports=function publication(e){
  c.exact(e.input,['entityType','entityId','revision','clearEpoch','deletedAt']);
  const i=e.input;
  c.assert(['motorcycle','ride','maintenance-schedule','maintenance-record','fuel-log','expense','part','document'].includes(i.entityType),'Y_ENTITY');
  if(['raw-ride','legacy-ride-create'].includes(e.callback))c.assert(['ride','motorcycle'].includes(i.entityType),'Y_CALLBACK');
  if(e.callback==='motorcycle-create')c.assert.equal(i.entityType,'motorcycle','Y_CALLBACK');
  c.text(i.entityId);c.integer(i.revision);c.integer(i.clearEpoch);if(i.deletedAt!==null)c.time(i.deletedAt);
  if(i.entityType==='motorcycle')c.assert.equal(i.entityId,e.context.motorcycleId,'Y_MOTORCYCLE');
  const after={ownerId:e.context.ownerId,entityType:i.entityType,entityId:i.entityId,revision:i.revision,
    clearEpoch:i.clearEpoch,deletedAt:i.deletedAt,operation:i.deletedAt===null?'upsert':'delete'};
  if(e.before!==null)c.row(e.before,Object.keys(after));
  // A projection of one sync entity publication and its append-only change.
  // Payload content is deliberately not a free-form row contract.
  if(!c.active(e))return c.unchanged(e,'sync_publication',i.entityId);
  return c.finish(e,'sync_publication',e.before===null?'INSERT':'UPDATE',i.entityId,after);
};
