const c=require('./core.cjs');
const fields=['id','motorcycleId','clientRequestId','startedAt','endedAt','distanceKm','durationSeconds','syncStatus'];
function ride(r){c.row(r,fields);for(const k of ['id','motorcycleId','clientRequestId'])c.text(r[k]);c.time(r.startedAt);
  if(r.endedAt!==null)c.time(r.endedAt);c.number(r.distanceKm);c.integer(r.durationSeconds);c.text(r.syncStatus);}
function finalized(r){return r.endedAt!==null||!['active','pending','recording','in_progress','in-progress'].includes(r.syncStatus.toLowerCase());}
module.exports={
  ride(e){
    c.exact(e.input,['prepared']);ride(e.input.prepared);c.identity(e,e.input.prepared);
    const next=e.input.prepared;
    if(e.before!==null){ride(e.before);c.identity(e,e.before);}
    if(e.scenario==='DUPLICATE'){
      c.assert(e.before,'DUPLICATE_REQUIRES_ROW');
      for(const k of fields.filter(k=>k!=='id'))c.assert.deepEqual(e.before[k],next[k],'DUPLICATE_PAYLOAD');
      return c.unchanged(e,'rides',e.before.id);
    }
    return c.newRow(e,'rides',next.id,next);
  },
  mileage(e){
    c.exact(e.input,['ride','previousRide']);ride(e.input.ride);c.identity(e,e.input.ride);
    c.row(e.before,['id','ownerId','currentMileage','revision']);
    c.assert.equal(e.before.id,e.context.motorcycleId,'MOTORCYCLE_RELATION');
    c.assert.equal(e.before.ownerId,e.context.ownerId,'OWNER_RELATION');
    c.number(e.before.currentMileage);c.integer(e.before.revision);
    if(e.input.previousRide!==null)ride(e.input.previousRide);
    const eligible=finalized(e.input.ride)&&!(e.input.previousRide&&finalized(e.input.previousRide));
    const delta=c.active(e)&&eligible?e.input.ride.distanceKm:0;
    if(!delta)return c.unchanged(e,'motorcycles',e.before.id);
    return c.update(e,'motorcycles',e.before.id,{...e.before,currentMileage:e.before.currentMileage+delta,revision:e.before.revision+1});
  },
};
