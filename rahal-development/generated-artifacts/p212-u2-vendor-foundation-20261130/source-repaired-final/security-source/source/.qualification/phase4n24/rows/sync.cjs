const c=require('./core.cjs');
const profileFields=['nickname','color','description','plateNumber','vin'];
module.exports={
  profile(e){
    c.exact(e.input,['patch','requestClearEpoch']);
    c.assert.equal(e.input.requestClearEpoch,e.context.clearEpoch,'CLEAR_EPOCH');
    c.row(e.before,['id','ownerId','configurationId','currentMileage','revision',...profileFields]);
    c.assert.equal(e.before.id,e.context.motorcycleId,'MOTORCYCLE_RELATION');
    c.assert.equal(e.before.ownerId,e.context.ownerId,'OWNER_RELATION');
    c.integer(e.before.revision);c.number(e.before.currentMileage);c.text(e.before.configurationId);
    const patch=e.input.patch;c.exact(patch,Object.keys(patch));
    for(const key of Object.keys(patch)){
      c.assert(profileFields.includes(key),'PROFILE_FIELD_FORBIDDEN');
      c.assert(patch[key]===null||typeof patch[key]==='string','PROFILE_VALUE');
    }
    return c.update(e,'motorcycles',e.before.id,{...e.before,...patch,revision:e.before.revision+1});
  },
  profileAudit(e){
    c.exact(e.input,['id','field','beforeValue','afterValue','reason','revision']);
    const i=e.input;c.text(i.id);c.assert(profileFields.includes(i.field),'PROFILE_FIELD_FORBIDDEN');
    for(const k of ['beforeValue','afterValue','reason'])c.assert(i[k]===null||typeof i[k]==='string','PROFILE_VALUE');
    c.assert(String(i.beforeValue??'')!==String(i.afterValue??''),'NO_PROFILE_CHANGE');
    c.integer(i.revision);
    return c.newRow(e,'motorcycle_profile_change_events',i.id,{id:i.id,motorcycleId:e.context.motorcycleId,
      ownerId:e.context.ownerId,actorId:e.context.ownerId,fieldName:i.field,beforeValue:i.beforeValue,
      afterValue:i.afterValue,reason:i.reason===null?null:i.reason.slice(0,500),revision:i.revision});
  },
  schedule(e){
    c.exact(e.input,['operation','id','name','mileageInterval','timeIntervalDays','requestClearEpoch']);
    const i=e.input;c.text(i.id);c.text(i.name);c.number(i.mileageInterval);c.integer(i.timeIntervalDays);
    c.assert.equal(i.requestClearEpoch,e.context.clearEpoch,'CLEAR_EPOCH');
    c.assert(['INSERT','UPDATE','DELETE'].includes(i.operation),'SCHEDULE_OPERATION');
    const after={id:i.id,motorcycleId:e.context.motorcycleId,name:i.name,mileageInterval:i.mileageInterval,timeIntervalDays:i.timeIntervalDays};
    if(e.before!==null){c.row(e.before,Object.keys(after));c.identity(e,e.before);c.assert.equal(e.before.id,i.id,'SCHEDULE_ID');}
    if(!c.active(e))return c.unchanged(e,'maintenance_schedules',i.id);
    if(i.operation==='INSERT')return c.newRow(e,'maintenance_schedules',i.id,after);
    c.assert(e.before!==null,'SCHEDULE_REQUIRED');
    return c.finish(e,'maintenance_schedules',i.operation,i.id,i.operation==='DELETE'?null:after);
  },
};
