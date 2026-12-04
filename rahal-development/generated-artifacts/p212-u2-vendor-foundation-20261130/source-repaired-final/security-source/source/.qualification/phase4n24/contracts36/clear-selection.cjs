const c=require('../rows/core.cjs');
function validateClearSelection(input,actual){
  c.exact(input,['callback','ownerId','motorcycles','entities']);
  c.assert.equal(input.callback,'sync-clear');c.text(input.ownerId);
  c.assert(Array.isArray(input.motorcycles)&&Array.isArray(input.entities),'ARRAY_REQUIRED');
  const bikeIds=new Set(),locked=new Set(),selected=[];
  for(const b of input.motorcycles){
    c.exact(b,['id','ownerId','deletedAt','garageAccessType']);c.text(b.id);c.text(b.ownerId);
    c.assert(!bikeIds.has(b.id),'DUPLICATE_BIKE');bikeIds.add(b.id);
    if(b.deletedAt!==null)c.time(b.deletedAt);
    c.assert(b.garageAccessType===null||typeof b.garageAccessType==='string','ACCESS_TYPE');
    if(b.ownerId!==input.ownerId||b.deletedAt!==null)continue;
    if(b.garageAccessType==='SUBSCRIPTION_ONLY')locked.add(b.id);
    else if(b.garageAccessType!==null)selected.push(b.id); // SQL <> excludes NULL.
  }
  const ids=new Set(),entities=[];
  for(const e of input.entities){
    c.exact(e,['ownerId','entityType','entityId','deletedAt','payloadMotorcycleId']);
    for(const k of ['ownerId','entityType','entityId'])c.text(e[k]);
    if(e.deletedAt!==null)c.time(e.deletedAt);
    c.assert(e.payloadMotorcycleId===null||typeof e.payloadMotorcycleId==='string','PAYLOAD_SCOPE');
    const id=JSON.stringify([e.ownerId,e.entityType,e.entityId]);
    c.assert(!ids.has(id),'DUPLICATE_ENTITY');ids.add(id);
    if(e.ownerId!==input.ownerId||e.deletedAt!==null)continue;
    if(e.entityType==='motorcycle'&&locked.has(e.entityId))continue;
    if(e.payloadMotorcycleId!==null&&locked.has(e.payloadMotorcycleId))continue;
    entities.push({entityType:e.entityType,entityId:e.entityId});
  }
  c.exact(actual,['motorcycleIds','entities']);c.json(actual);
  c.assert.deepEqual(actual,{motorcycleIds:selected,entities},'CLEAR_SELECTION_MISMATCH');
  return {status:'EXPECTED_CLEAR_SELECTION_VALID',nativeProofVerified:false};
}
module.exports={validateClearSelection};
