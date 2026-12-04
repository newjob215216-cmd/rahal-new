// Pure, saved-row branch of ride.ts:276–366. Not a native observation.
const c=require('../rows/core.cjs');
const week=604800000;
const ms=Date.parse;
const iso=n=>new Date(n).toISOString();
function validateSavedTrash(input, actual) {
  c.exact(input,['callback','command','ownerId','ownershipEpoch','motorcycleId','rideId','operationId','now','recordedAt','ride','deletionEvent','parent']);
  c.assert.equal(input.callback,'raw-ride');
  c.assert(['DELETE_SAVED','RESTORE_SAVED'].includes(input.command),'TRASH_COMMAND');
  for(const k of ['ownerId','ownershipEpoch','motorcycleId','rideId','operationId'])c.text(input[k]);
  c.time(input.now);c.time(input.recordedAt);
  c.exact(input.parent,['id','ownerId','deletedAt']);
  c.assert.equal(input.parent.id,input.motorcycleId,'PARENT_ID');
  c.assert.equal(input.parent.ownerId,input.ownerId,'PARENT_OWNER');
  c.assert.equal(input.parent.deletedAt,null,'PARENT_DELETED');
  const r=input.ride;
  c.exact(r,['id','motorcycleId','startedAt','endedAt','deletedAt','purgeAt']);
  c.assert.equal(r.id,input.rideId,'RIDE_ID');c.assert.equal(r.motorcycleId,input.motorcycleId,'MOTORCYCLE_ID');
  c.time(r.startedAt);for(const k of ['endedAt','deletedAt','purgeAt'])if(r[k]!==null)c.time(r[k]);
  const event=input.deletionEvent;
  if(event!==null){
    c.exact(event,['rideId','ownerId','recordedAt']);c.time(event.recordedAt);
    c.assert.equal(event.rideId,r.id,'EVENT_RIDE');c.assert.equal(event.ownerId,input.ownerId,'EVENT_OWNER');
  }
  let deletedAt=r.deletedAt,purgeAt=r.purgeAt,eventAfter=event,domainOperation='NONE',eventOperation='NONE',publicationRequired=false;
  if(input.command==='DELETE_SAVED'){
    if(r.deletedAt!==null||r.purgeAt!==null){
      c.assert(r.deletedAt!==null&&r.purgeAt!==null&&ms(r.purgeAt)>ms(input.now),'TRASH_EXPIRED');
    }else{
      const ended=ms(r.endedAt??r.startedAt);
      c.assert(ms(input.recordedAt)>=ended,'DELETE_BEFORE_RIDE');
      deletedAt=ms(input.now)-ms(input.recordedAt)<=week?iso(Math.min(ms(input.recordedAt),ms(input.now))):input.now;
      c.assert(ms(deletedAt)>=ended,'DELETE_BEFORE_RIDE');
      purgeAt=iso(ms(deletedAt)+week);domainOperation='UPDATE';publicationRequired=true;
      if(event===null){eventAfter={rideId:r.id,ownerId:input.ownerId,recordedAt:input.recordedAt};eventOperation='INSERT';}
    }
  }else{
    c.assert(r.deletedAt!==null&&r.purgeAt!==null,'NOT_IN_TRASH');
    const local=ms(event?.recordedAt??r.deletedAt);
    c.assert(ms(input.recordedAt)>=local&&ms(input.recordedAt)<local+week&&ms(input.now)<=ms(r.purgeAt)+week,'RESTORE_WINDOW');
    deletedAt=null;purgeAt=null;domainOperation='UPDATE';publicationRequired=true;
    if(event!==null){eventAfter=null;eventOperation='DELETE';}
  }
  const expected={dataClass:'EXPECTED',observed:false,callback:'raw-ride',command:input.command,
    operationId:input.operationId,ownerId:input.ownerId,ownershipEpoch:input.ownershipEpoch,
    motorcycleId:input.motorcycleId,rideId:input.rideId,
    domain:{dimension:'DOMAIN_EFFECT',operation:domainOperation,deletedAt,purgeAt},
    deletionEvent:{dimension:'DOMAIN_EFFECT',operation:eventOperation,after:eventAfter},
    publicationRequired,receiptRequired:true,mileageDelta:0,historyWrites:0};
  c.exact(actual,Object.keys(expected));c.json(actual);c.assert.deepEqual(actual,expected,'TRASH_EFFECT_MISMATCH');
  return {status:'EXPECTED_TRASH_RELATION_VALID',nativeProofVerified:false};
}
module.exports={validateSavedTrash};
