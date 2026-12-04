const c=require('../rows/core.cjs');
const {validateDimensions}=require('./dimensions.cjs');
const rideFields=['id','motorcycleId','clientRequestId','startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','route','startLocation','endLocation','syncStatus'];
function ride(r){
  c.exact(r,rideFields);
  for(const key of ['id','motorcycleId','clientRequestId','syncStatus'])c.text(r[key]);
  c.time(r.startedAt);if(r.endedAt!==null)c.time(r.endedAt);
  if(r.endedAt!==null)c.assert(Date.parse(r.endedAt)>=Date.parse(r.startedAt),'RIDE_DATE_ORDER');
  c.assert(r.clientRequestId.length<=256,'CLIENT_REQUEST_ID_LENGTH');
  c.assert(Array.isArray(r.route)&&r.route.length<=21600,'ROUTE_ARRAY');
  for(const key of ['distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh'])if(r[key]!==null)c.number(r[key]);
  for(const key of ['distanceKm','averageSpeedKmh','maxSpeedKmh'])if(r[key]!==null)c.assert(r[key]<=1000000,'RIDE_NUMERIC_LIMIT');
  if(r.durationSeconds!==null){c.integer(r.durationSeconds);c.assert(r.durationSeconds<=604800,'DURATION_LIMIT');}
  c.json(r.route);c.json(r.startLocation);c.json(r.endLocation);
}
function row(dimension,identity,resource,operation,before,after){return {dimension,identity,resource,operation,before,after};}
function validateLegacyRelations(i,a){
  c.exact(i,['callback','ownerId','ownershipEpoch','operationId','requestHash','preparedRide','existingRide','motorcycle','rideY','motorcycleY','now']);
  c.assert.equal(i.callback,'legacy-ride-create');c.text(i.ownerId);c.text(i.ownershipEpoch);c.text(i.operationId);
  c.assert(/^[0-9a-f]{64}$/.test(i.requestHash));c.time(i.now);
  ride(i.preparedRide);const r=i.preparedRide;
  c.exact(i.motorcycle,['id','ownerId','currentMileage','revision']);
  c.assert.equal(i.motorcycle.id,r.motorcycleId,'MOTORCYCLE');c.assert.equal(i.motorcycle.ownerId,i.ownerId,'OWNER');
  c.number(i.motorcycle.currentMileage);c.integer(i.motorcycle.revision);
  const duplicate=i.existingRide!==null;
  if(duplicate){
    ride(i.existingRide);c.assert.equal(i.existingRide.motorcycleId,r.motorcycleId);
    for(const field of rideFields.filter(k=>k!=='id'))c.assert.deepEqual(i.existingRide[field],r[field],'DUPLICATE_PAYLOAD');
  }
  const saved=duplicate?i.existingRide:r;
  const finalized=r.endedAt!==null||!['active','pending','recording','in_progress','in-progress'].includes(r.syncStatus.toLowerCase());
  const distance=!duplicate&&finalized?(r.distanceKm??0):0;
  const bike=distance>0?{...i.motorcycle,currentMileage:i.motorcycle.currentMileage+distance,revision:i.motorcycle.revision+1}:i.motorcycle;
  const domain=[],publications=[];
  if(!duplicate){
    domain.push(row('DOMAIN_EFFECT',r.id,'rides','INSERT',null,r));
    if(distance>0)domain.push(row('DOMAIN_EFFECT',bike.id,'motorcycles','UPDATE',i.motorcycle,bike));
    for(const [type,value,revision,prior] of [['ride',r,1,i.rideY],['motorcycle',bike,bike.revision,i.motorcycleY]]){
      if(prior!==null){
        c.exact(prior,['ownerId','entityType','entityId','revision','clearEpoch','deletedAt','payload','updatedAt']);
        c.assert.equal(prior.ownerId,i.ownerId);c.assert.equal(prior.entityType,type);c.assert.equal(prior.entityId,value.id);
        c.json(prior);
      }
      const entity={ownerId:i.ownerId,entityType:type,entityId:value.id,revision,clearEpoch:0,deletedAt:null,payload:value,updatedAt:i.now};
      const change={ownerId:i.ownerId,entityType:type,entityId:value.id,operation:'upsert',revision,payload:value};
      publications.push(row('PUBLICATION_EFFECT',value.id,'sync_entities',prior===null?'INSERT':'UPDATE',prior,entity));
      publications.push(row('PUBLICATION_EFFECT',value.id,'sync_changes','INSERT',null,change));
    }
  }
  const required={callback:i.callback,operationId:i.operationId,ownerId:i.ownerId,ownershipEpoch:i.ownershipEpoch,domain,publications,
    receipt:{dimension:'RECEIPT_EFFECT',ownerId:i.ownerId,operationId:`ride-create:${i.operationId}`,requestHash:i.requestHash,
      response:{row:saved,duplicate}}};
  validateDimensions(required,a);
  return {status:'EXPECTED_LEGACY_RELATIONS_VALID',nativeProofVerified:false};
}
module.exports={validateLegacyRelations};
