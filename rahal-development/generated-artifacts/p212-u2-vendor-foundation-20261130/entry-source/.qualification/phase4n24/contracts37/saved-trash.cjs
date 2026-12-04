const c=require('../rows/core.cjs');
const {validateSavedTrash}=require('../contracts36/saved-trash.cjs');
function validateTrashManifest(i,a){
  c.exact(i,['trash','rideData','session','motorcycle','prior','requestHash','publicationTime','relation']);
  validateSavedTrash(i.trash,i.relation);
  c.exact(i.rideData,['distanceKm','durationSeconds']);c.json(i.rideData);
  c.exact(i.motorcycle,['id','currentMileage']);c.assert.equal(i.motorcycle.id,i.trash.motorcycleId);
  if(i.session!==null){c.exact(i.session,['clientRideId','motorcycleId','ownerId','state']);c.assert.equal(i.session.clientRideId,i.trash.rideId);
    c.assert.equal(i.session.motorcycleId,i.trash.motorcycleId);c.assert.equal(i.session.ownerId,i.trash.ownerId);c.assert.equal(i.session.state,'SAVED');}
  if(i.prior!==null){c.exact(i.prior,['ownerId','entityType','entityId','revision','clearEpoch','deletedAt','payload','updatedAt']);
    c.assert.equal(i.prior.ownerId,i.trash.ownerId);c.assert.equal(i.prior.entityType,'ride');c.assert.equal(i.prior.entityId,i.trash.rideId);
    c.integer(i.prior.revision);c.integer(i.prior.clearEpoch);}
  c.assert(/^[a-f0-9]{64}$/.test(i.requestHash));c.time(i.publicationTime);
  const t=i.trash,ride={...t.ride,...i.rideData},after={...ride,deletedAt:i.relation.domain.deletedAt,purgeAt:i.relation.domain.purgeAt};
  const deleting=t.command==='DELETE_SAVED',published=i.relation.publicationRequired;
  const payload=deleting?{id:ride.id,motorcycleId:ride.motorcycleId,startedAt:ride.startedAt,endedAt:ride.endedAt,...i.rideData}:after;
  const scope={ownerId:t.ownerId,entityType:'ride',entityId:t.rideId},revision=(i.prior?.revision??0)+1;
  const expected={dataClass:'EXPECTED',observed:false,callback:'raw-ride',operationId:t.operationId,ownerId:t.ownerId,ownershipEpoch:t.ownershipEpoch,
    ride:i.relation.domain.operation==='NONE'?null:{before:ride,after},
    deletionEvent:i.relation.deletionEvent.operation==='NONE'?null:{before:t.deletionEvent,after:i.relation.deletionEvent.after},
    syncEntity:published?{before:i.prior,after:{...scope,revision,clearEpoch:i.prior?.clearEpoch??0,deletedAt:deleting?t.now:null,payload,updatedAt:i.publicationTime}}:null,
    syncChange:published?{...scope,operation:deleting?'delete':'upsert',revision,payload}:null,
    receipt:{ownerId:t.ownerId,operationId:t.operationId,requestHash:i.requestHash,response:{operationId:t.operationId,session:i.session,officialRide:after,motorcycle:i.motorcycle}}};
  c.exact(a,Object.keys(expected));c.json(a);c.assert.deepEqual(a,expected,'TRASH_MANIFEST');
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validateTrashManifest};
