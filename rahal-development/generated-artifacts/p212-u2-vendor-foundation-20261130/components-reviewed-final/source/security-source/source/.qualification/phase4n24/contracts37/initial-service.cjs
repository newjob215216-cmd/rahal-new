const c=require('../rows/core.cjs');
const {validateGenerated}=require('./generated.cjs');
function validateInitialService(i,a){
  c.exact(i,['callback','operationId','motorcycleId','created','service','currentMileage','greatestMileage','generation','capture']);
  c.assert.equal(i.callback,'motorcycle-create');c.text(i.motorcycleId);c.assert(typeof i.created==='boolean');
  if(i.operationId!==null)c.text(i.operationId);
  c.number(i.currentMileage);c.number(i.greatestMileage);
  if(!i.created||i.service===null){
    c.assert.equal(i.capture,null);c.exact(a,['maintenance']);c.assert.equal(a.maintenance,null,'FORBIDDEN_SERVICE');return {dataClass:'EXPECTED',nativeProofVerified:false};
  }
  c.exact(i.service,['completedAt','completedMileage','performedWork','providerName','notes']);c.time(i.service.completedAt);
  c.number(i.service.completedMileage);c.text(i.service.performedWork.trim());
  for(const k of ['providerName','notes'])c.assert(i.service[k]===null||typeof i.service[k]==='string');
  const mileage=Math.round(i.service.completedMileage);
  c.assert(mileage<=i.currentMileage&&mileage>=i.greatestMileage,'SERVICE_MILEAGE');
  c.exact(i.capture,['capture','id']);
  validateGenerated(i.generation,[{capture:i.capture.capture,operation:i.operationId??i.motorcycleId,kind:'maintenance-id',value:i.capture.id}]);
  const expected={id:i.capture.id,motorcycleId:i.motorcycleId,completedMileage:mileage,completedAt:i.service.completedAt,
    verification:'owner_recorded',provenance:'SELF_REPORTED',workshopId:null,providerName:i.service.providerName,partsUsed:null,notes:i.service.notes,
    maintenanceRuleId:null,maintenanceRuleKey:null,maintenanceEventKey:null,performedWork:i.service.performedWork.trim(),
    completionOperationId:i.operationId===null?null:`motorcycle-create:${i.operationId}:initial-service`,
    calculationMetadata:null,evidenceTier:'SELF_REPORTED',receiptDate:null,invoiceFingerprint:null,ocrEvidence:null};
  c.exact(a,['maintenance']);c.json(a);c.assert.deepEqual(a.maintenance,expected,'SERVICE_PHYSICAL');
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validateInitialService};
