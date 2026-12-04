const c=require('./core.cjs');
module.exports={
  motorcycle(e){
    c.exact(e.input,['id','suppliedId','rahalMotorcycleId','configurationId','initialMileage','revision']);
    const i=e.input;c.text(i.id);c.text(i.configurationId);c.integer(i.revision);c.number(i.initialMileage);
    c.assert.equal(i.id,e.context.motorcycleId,'MOTORCYCLE_RELATION');
    if(i.suppliedId!==null)c.assert.equal(i.id,i.suppliedId,'SUPPLIED_ID_RELATION');
    c.assert(/^RAHAL-MC-[A-F0-9]{32}$/.test(i.rahalMotorcycleId),'PERMANENT_ID');
    const after={id:i.id,ownerId:e.context.ownerId,rahalMotorcycleId:i.rahalMotorcycleId,
      configurationId:i.configurationId,identityType:'CATALOG',currentMileage:i.initialMileage,revision:i.revision};
    if(e.before!==null){
      c.row(e.before,Object.keys(after));
      c.assert.equal(e.before.id,i.id,'MOTORCYCLE_RELATION');
      if(e.scenario==='DUPLICATE')c.assert.equal(e.before.ownerId,e.context.ownerId,'OWNER_RELATION');
    }
    if(e.scenario==='DUPLICATE')c.assert(e.before!==null,'DUPLICATE_REQUIRES_ROW');
    return c.newRow(e,'motorcycles',i.id,after);
  },
  ownership(e){
    c.exact(e.input,[]);
    const after={id:e.context.ownershipEpoch,motorcycleId:e.context.motorcycleId,ownerId:e.context.ownerId,status:'CURRENT'};
    if(e.before!==null)c.row(e.before,Object.keys(after));
    return c.newRow(e,'motorcycle_ownerships',after.id,after);
  },
  initialMileage(e){
    c.exact(e.input,['id','mileage','recordedAt','operationHash']);
    const i=e.input;c.text(i.id);c.number(i.mileage);c.time(i.recordedAt);
    c.assert(/^[0-9a-f]{64}$/.test(i.operationHash),'MILEAGE_HASH');
    const after={id:i.id,motorcycleId:e.context.motorcycleId,ownerId:e.context.ownerId,
      mileage:i.mileage.toFixed(1),source:'INITIAL_OWNER_REPORTED',provenance:'OWNER_REPORTED',
      operationId:`motorcycle-create-mileage:${e.context.motorcycleId}`,operationHash:i.operationHash,recordedAt:i.recordedAt};
    if(e.before!==null)c.row(e.before,Object.keys(after));
    return c.newRow(e,'motorcycle_mileage_events',i.id,after);
  },
  profile(e){
    c.exact(e.input,['id','configurationId']);c.text(e.input.id);c.text(e.input.configurationId);
    const after={id:e.input.id,configurationId:e.input.configurationId,status:'PENDING'};
    if(e.before!==null){
      c.row(e.before,Object.keys(after));
      c.assert.equal(e.before.configurationId,e.input.configurationId,'PROFILE_CONFIGURATION');
      return c.unchanged(e,'motorcycle_knowledge_profiles',e.before.id);
    }
    // Profile insert is attempted even for an existing motorcycle fresh command.
    if(e.scenario==='REPLAY'||e.scenario==='ROLLBACK')return c.unchanged(e,'motorcycle_knowledge_profiles',e.input.id);
    return c.finish(e,'motorcycle_knowledge_profiles','INSERT',e.input.id,after);
  },
  initialService(e){
    c.exact(e.input,['id','completedMileage','completedAt','performedWork','providerName','notes']);
    const i=e.input;c.text(i.id);c.number(i.completedMileage);c.time(i.completedAt);c.text(i.performedWork);
    for(const k of ['providerName','notes'])c.assert(i[k]===null||typeof i[k]==='string','NULLABLE_TEXT');
    const after={id:i.id,motorcycleId:e.context.motorcycleId,completedMileage:Math.round(i.completedMileage),
      completedAt:i.completedAt,performedWork:i.performedWork.trim(),providerName:i.providerName,notes:i.notes,
      evidenceTier:'SELF_REPORTED',verification:'owner_recorded',provenance:'SELF_REPORTED',
      completionOperationId:e.context.operationId===null?null:`motorcycle-create:${e.context.operationId}:initial-service`};
    if(e.before!==null)c.row(e.before,Object.keys(after));
    return c.newRow(e,'maintenance_records',i.id,after);
  },
};
