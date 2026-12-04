'use strict';
const c=require('../rows/core.cjs'),{authorityCode,hasEligibility}=require('./authority-input.cjs'),{evidence}=require('./history-route.cjs'),{bodyHash}=require('../contracts39/semantic-input.cjs');
function validate(i,a){
 c.assert.equal(i.callback,'sync-mutate');c.exact(i.fresh,['boundary','serviceRow']);
 const b=i.body,code=authorityCode(b),service=['maintenance-record','document'].includes(b.entityType);
 const row=i.fresh.serviceRow,immutable=b.entityType==='maintenance-record'&&typeof b.entityId==='string'&&typeof b.motorcycleId==='string'&&row?.ownerId===i.ownerId&&row?.motorcycleId===b.motorcycleId&&row?.id===b.entityId&&(row.maintenanceRuleKey||row.maintenanceEventKey||row.completionOperationId);
 let status=200,body,branch='REPLAY';
 const fail=(s,message,k)=>{status=s;body=k?{error:message,code:k}:{error:message};branch=k??'PARSE';};
 const valid=x=>typeof x==='string'&&x.length>0&&x.length<=256;
 if(!hasEligibility(b)&&(!valid(b.operationId)||!valid(b.entityId)))fail(400,'operationId and entityId are required');
 else if(!hasEligibility(b)&&(!Number.isInteger(b.clearEpoch)||b.clearEpoch<0))fail(400,'clearEpoch is required');
 else if(code&&immutable)fail(409,'Phase 7 maintenance records are append-only','PHASE7_MAINTENANCE_IMMUTABLE');
 else if(code&&service&&b.operation!=='delete'&&(evidence(b)||evidence(b.data)))fail(403,'Owner commands cannot assign independent evidence verification or authority','EVIDENCE_AUTHORITY_FORBIDDEN');
 else if(code)fail(403,{ODOMETER_AUTHORITY_FORBIDDEN:'Owner commands cannot assign server-owned mileage authority or verification',MEASUREMENT_ADJUDICATION_FORBIDDEN:'Owner commands cannot assign measurement authority, adjudication or conflict resolution',HEALTH_ELIGIBILITY_FORBIDDEN:'Owner commands cannot assign Health eligibility, authority or sufficient-evidence approval'}[code],code);
 else if(!service&&(evidence(b)||evidence(b.data)))fail(403,'Owner commands cannot assign independent evidence verification or authority','EVIDENCE_AUTHORITY_FORBIDDEN');
 else{
  c.assert(i.receipt);c.assert.equal(i.receipt.ownerId,i.ownerId);c.assert.equal(i.receipt.operationId,b.operationId);
  if(i.receipt.requestHash!==bodyHash(b))fail(409,'Operation ID was already used with a different request','IDEMPOTENCY_HASH_MISMATCH');
  else if(service&&b.operation!=='delete'&&(evidence(b)||evidence(b.data)))fail(403,'Owner commands cannot assign independent evidence verification or authority','EVIDENCE_AUTHORITY_FORBIDDEN');
  else body=i.receipt.response;
 }
 c.assert.deepEqual(a,{dataClass:'EXPECTED',nativeProofVerified:false,callback:'sync-mutate',ownerId:i.ownerId,operationId:b.operationId??null,branch,effects:[],response:{status,body}});
 return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validate};
