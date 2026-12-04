const c=require('../rows/core.cjs');
const {privacy}=require('./privacy.cjs');
function validateClear(i,a){
  c.exact(i,['callback','operationId','ownerId','ownershipEpoch','requestHash','clearEpoch','now','sqlNow','publicationTimes','bikes','entities','privacy']);
  c.assert.equal(i.callback,'sync-clear');for(const k of ['operationId','ownerId','ownershipEpoch'])c.text(i[k]);
  c.integer(i.clearEpoch);c.time(i.now);c.time(i.sqlNow);c.assert(/^[a-f0-9]{64}$/.test(i.requestHash));
  c.json(i.bikes);c.json(i.entities);c.assert(Array.isArray(i.bikes)&&Array.isArray(i.entities));
  const locked=new Set(),selected=[],ids=new Set();
  for(const b of i.bikes){
    c.exact(b,['id','ownerId','garageAccessType','revision','deletedAt','purgeAt','updatedAt']);
    c.text(b.id);c.text(b.ownerId);c.integer(b.revision);
    c.assert([null,'OWNED','SUBSCRIPTION_ONLY'].includes(b.garageAccessType));c.assert(!ids.has(b.id),'DUPLICATE_BIKE');ids.add(b.id);
    if(b.ownerId!==i.ownerId||b.deletedAt!==null)continue;
    if(b.garageAccessType==='SUBSCRIPTION_ONLY')locked.add(b.id);
    else if(b.garageAccessType!==null)selected.push(b);
  }
  const key=e=>JSON.stringify([e.ownerId,e.entityType,e.entityId]),states=new Map(),entities=[];
  for(const e of i.entities){
    c.exact(e,['ownerId','entityType','entityId','revision','clearEpoch','deletedAt','payload','updatedAt']);
    c.text(e.ownerId);c.text(e.entityId);c.integer(e.revision);c.integer(e.clearEpoch);
    c.assert(['motorcycle','ride','maintenance-record','maintenance-schedule','fuel-log','expense','part','document','history-event'].includes(e.entityType));
    c.assert(!states.has(key(e)),'DUPLICATE_Y');states.set(key(e),e);
    if(e.ownerId===i.ownerId&&e.deletedAt===null&&!(e.entityType==='motorcycle'&&locked.has(e.entityId))&&
      !(typeof e.payload?.motorcycleId==='string'&&locked.has(e.payload.motorcycleId)))entities.push(e);
  }
  c.exact(i.publicationTimes,selected.map(b=>b.id));for(const time of Object.values(i.publicationTimes))c.time(time);
  const epoch=i.clearEpoch+1,purge=new Date(Date.parse(i.now)+2592000000).toISOString();
  const motorcycleWrites=[],entityWrites=[],changes=[];
  for(const b of selected){
    const revision=b.revision+1,payload={...b,revision,deletedAt:i.now,purgeAt:purge};
    motorcycleWrites.push({before:b,after:{...payload,updatedAt:i.now}});
    const scope={ownerId:i.ownerId,entityType:'motorcycle',entityId:b.id};
    const k=key(scope),before=states.get(k)??null;
    const after={...scope,revision,clearEpoch:epoch,deletedAt:i.now,payload,updatedAt:i.publicationTimes[b.id]};
    entityWrites.push({before,after});states.set(k,after);
    changes.push({...scope,operation:'delete',revision,payload});
  }
  // Entity selection is the earlier snapshot. Overlap revisits the row written
  // above but appends the earlier payload to changes, as the source does.
  for(const e of entities){
    const before=states.get(key(e)),revision=e.revision+1;
    const after={...before,revision,deletedAt:i.now,clearEpoch:epoch,updatedAt:i.now};
    entityWrites.push({before,after});states.set(key(e),after);
    changes.push({ownerId:i.ownerId,entityType:e.entityType,entityId:e.entityId,operation:'delete',revision,payload:e.payload});
  }
  const result={operationId:i.operationId,deleted:selected.length+entities.length,clearEpoch:epoch};
  const expected={dataClass:'EXPECTED',observed:false,callback:'sync-clear',operationId:i.operationId,ownerId:i.ownerId,ownershipEpoch:i.ownershipEpoch,
    motorcycles:motorcycleWrites,privacy:privacy(i.privacy,new Set(selected.map(b=>b.id)),i.sqlNow,true),
    syncEntities:entityWrites,syncChanges:changes,
    receipt:{ownerId:i.ownerId,operationId:i.operationId,requestHash:i.requestHash,response:result},
    ownerState:{before:{ownerId:i.ownerId,clearEpoch:i.clearEpoch},after:{ownerId:i.ownerId,clearEpoch:epoch,updatedAt:i.now}}};
  c.exact(a,Object.keys(expected));c.json(a);c.assert.deepEqual(a,expected,'CLEAR_MANIFEST');
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validateClear};
