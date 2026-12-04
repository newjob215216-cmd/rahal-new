const c=require('./core.cjs');
const fields=['clientRideId','ownerId','motorcycleId','state','startedAt','distanceKm','durationSeconds','stoppedAt','discardAt','deletedAt','purgeAt','updatedAt'];
function session(r){
  c.row(r,fields);for(const k of ['clientRideId','ownerId','motorcycleId'])c.text(r[k]);
  c.assert(['ACTIVE','PAUSED','STOPPING','SAVED','DISCARDED'].includes(r.state),'RIDE_STATE');
  c.number(r.distanceKm);c.integer(r.durationSeconds);
  for(const k of ['startedAt','updatedAt'])c.time(r[k]);
  for(const k of ['stoppedAt','discardAt','deletedAt','purgeAt'])if(r[k]!==null)c.time(r[k]);
}
const ms=v=>Date.parse(v), iso=v=>new Date(v).toISOString(), week=604800000;
module.exports={
  session(e){
    c.exact(e.input,['command','clientRideId','startedAt','recordedAt','distanceKm','durationSeconds']);
    const i=e.input,x=e.context;c.text(i.clientRideId);c.time(i.startedAt);c.time(i.recordedAt);
    for(const k of ['distanceKm','durationSeconds'])if(i[k]!==null)c.number(i[k]);
    if(i.durationSeconds!==null)c.integer(i.durationSeconds);
    const commands=['START','PAUSE','RESUME','STOP','SAVE','DISCARD','FINALIZE_DISCARD','RESTORE'];
    c.assert(commands.includes(i.command),'UNSUPPORTED_RAW_COMMAND');
    if(e.before!==null){session(e.before);c.identity(e,e.before);
      c.assert.equal(e.before.ownerId,x.ownerId,'OWNER_RELATION');c.assert.equal(e.before.clientRideId,i.clientRideId,'RIDE_ID');}
    if(!c.active(e))return c.unchanged(e,'ride_sessions',i.clientRideId);
    if(i.command==='START')return c.newRow(e,'ride_sessions',i.clientRideId,{
      clientRideId:i.clientRideId,ownerId:x.ownerId,motorcycleId:x.motorcycleId,state:'ACTIVE',
      startedAt:i.startedAt,distanceKm:0,durationSeconds:0,stoppedAt:null,discardAt:null,deletedAt:null,purgeAt:null,updatedAt:x.now});
    c.assert(e.before,'SESSION_REQUIRED');const b=e.before;
    if(i.command==='DISCARD'&&b.state==='DISCARDED')return c.unchanged(e,'ride_sessions',i.clientRideId);
    let after={...b,updatedAt:x.now};
    if(i.command==='FINALIZE_DISCARD'){
      c.assert(b.state==='STOPPING'&&b.discardAt!==null&&ms(b.discardAt)<=ms(x.now),'DISCARD_DUE');
      const deletedAt=b.discardAt;
      Object.assign(after,{state:'DISCARDED',discardAt:null,deletedAt,purgeAt:iso(ms(deletedAt)+week)});
    }else if(i.command==='RESTORE'){
      c.assert(b.state==='DISCARDED'&&b.deletedAt!==null&&b.purgeAt!==null,'TRASH_REQUIRED');
      c.assert(ms(i.recordedAt)>=ms(b.deletedAt)&&ms(i.recordedAt)<ms(b.purgeAt)&&ms(x.now)<=ms(b.purgeAt)+week,'RESTORE_WINDOW');
      Object.assign(after,{state:'STOPPING',discardAt:null,deletedAt:null,purgeAt:null});
    }else{
      const target={PAUSE:'PAUSED',RESUME:'ACTIVE',STOP:'STOPPING',SAVE:'SAVED',DISCARD:'STOPPING'}[i.command];
      const transitions={ACTIVE:['PAUSED','STOPPING'],PAUSED:['ACTIVE','STOPPING'],STOPPING:['SAVED','DISCARDED'],SAVED:[],DISCARDED:['STOPPING']};
      c.assert((i.command==='DISCARD'&&b.state==='STOPPING')||transitions[b.state].includes(target),'RIDE_TRANSITION');
      after.state=target;
      if(i.command==='DISCARD')after.discardAt=iso(Math.min(ms(i.recordedAt),ms(x.now))+10000);
      else if(i.command==='SAVE'){c.assert.equal(b.state,'STOPPING','SAVE_REQUIRES_STOP');after.stoppedAt=x.now;}
      else{
        if(i.command==='STOP')after.stoppedAt=x.now;
        if(i.distanceKm!==null){c.assert(i.distanceKm<=1000000,'DISTANCE_LIMIT');after.distanceKm=i.distanceKm;}
        if(i.durationSeconds!==null){c.assert(i.durationSeconds<=604800,'DURATION_LIMIT');after.durationSeconds=i.durationSeconds;}
      }
    }
    return c.update(e,'ride_sessions',i.clientRideId,after);
  },
  savedRide(e){
    c.exact(e.input,['session','endedAt']);session(e.input.session);c.identity(e,e.input.session);
    const s=e.input.session;c.assert.equal(s.ownerId,e.context.ownerId,'OWNER_RELATION');
    c.assert.equal(s.state,'STOPPING','SAVE_REQUIRES_STOP');c.time(e.input.endedAt);
    const after={id:s.clientRideId,motorcycleId:s.motorcycleId,clientRequestId:s.clientRideId,
      startedAt:s.startedAt,endedAt:e.input.endedAt,distanceKm:s.distanceKm,durationSeconds:s.durationSeconds,syncStatus:'synced'};
    if(e.before!==null)c.row(e.before,Object.keys(after));
    return c.newRow(e,'rides',s.clientRideId,after);
  },
  mileage(e){
    c.exact(e.input,['session']);session(e.input.session);c.identity(e,e.input.session);
    c.assert.equal(e.input.session.state,'STOPPING','SAVE_REQUIRES_STOP');
    c.assert.equal(e.input.session.ownerId,e.context.ownerId,'OWNER_RELATION');
    c.row(e.before,['id','ownerId','currentMileage','revision']);c.number(e.before.currentMileage);c.integer(e.before.revision);
    c.assert.equal(e.before.id,e.context.motorcycleId,'MOTORCYCLE_RELATION');c.assert.equal(e.before.ownerId,e.context.ownerId,'OWNER_RELATION');
    if(!c.active(e)||e.input.session.distanceKm===0)return c.unchanged(e,'motorcycles',e.before.id);
    return c.update(e,'motorcycles',e.before.id,{...e.before,currentMileage:e.before.currentMileage+e.input.session.distanceKm,revision:e.before.revision+1});
  },
  discardAudit(e){
    c.exact(e.input,['id','session']);c.text(e.input.id);session(e.input.session);c.identity(e,e.input.session);
    const s=e.input.session;c.assert.equal(s.ownerId,e.context.ownerId,'OWNER_RELATION');
    c.assert(['STOPPING','DISCARDED'].includes(s.state),'DISCARD_STATE');
    const after={id:e.input.id,clientRideId:s.clientRideId,ownerId:e.context.ownerId,motorcycleId:s.motorcycleId,
      event:'DISCARDED',startedAt:s.startedAt,discardedAt:e.context.now,distanceKm:s.distanceKm,durationSeconds:s.durationSeconds,reason:'rider_discarded'};
    if(e.before!==null){c.row(e.before,Object.keys(after));
      c.assert.equal(e.before.clientRideId,s.clientRideId,'AUDIT_RIDE');c.assert.equal(e.before.event,'DISCARDED','AUDIT_EVENT');
      return c.unchanged(e,'ride_attempt_audit',e.before.id);}
    return c.newRow(e,'ride_attempt_audit',e.input.id,after);
  },
};
