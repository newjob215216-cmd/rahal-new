'use strict';
const c=require('../rows/core.cjs');
const {authorityCode,hasEligibility}=require('./authority-input.cjs');
const {bodyHash}=require('../contracts39/semantic-input.cjs');
const evidenceFields=new Set('evidenceAuthority evidence_authority authority authorityStatus authority_status verificationAuthority verification_authority verificationStatus verification_status verificationState verification_state verified isVerified is_verified verifiedBy verified_by verifiedAt verified_at independentlyVerified verifier verifierId verifier_id'.split(' '));
function evidence(x){
 if(!x||typeof x!=='object'||Array.isArray(x))return false;
 return Object.entries(x).some(([key,value])=>evidenceFields.has(key)||(key==='verification'&&value!=='owner_recorded')||(['provenance','evidenceType','evidenceTier','fitmentProvenance'].includes(key)&&typeof value==='string'&&['VERIFIED','DOCUMENT_VERIFIED','WORKSHOP_VERIFIED','MANUFACTURER_VERIFIED','OEM_VERIFIED'].includes(value.trim().toUpperCase()))||(key==='component'&&evidence(value)));
}
function validate(i,a){
 c.assert.equal(i.callback,'sync-mutate');c.assert.equal(i.body.entityType,'history-event');
 c.exact(i.fresh,['boundary','lockedEpoch']);c.integer(i.fresh.lockedEpoch);
 const b=i.body,authority=authorityCode(b),validId=x=>typeof x==='string'&&x.length>0&&x.length<=256;
 let status=409,body,branch;
 if(!hasEligibility(b)&&(!validId(b.operationId)||!validId(b.entityId))){status=400;branch='PARSE';body={error:'operationId and entityId are required'};}
 else if(!hasEligibility(b)&&(!Number.isInteger(b.clearEpoch)||b.clearEpoch<0)){status=400;branch='PARSE';body={error:'clearEpoch is required'};}
 else if(authority){
  status=403;branch=authority;
  body={error:{ODOMETER_AUTHORITY_FORBIDDEN:'Owner commands cannot assign server-owned mileage authority or verification',MEASUREMENT_ADJUDICATION_FORBIDDEN:'Owner commands cannot assign measurement authority, adjudication or conflict resolution',HEALTH_ELIGIBILITY_FORBIDDEN:'Owner commands cannot assign Health eligibility, authority or sufficient-evidence approval'}[authority],code:authority};
 }else if(evidence(b)||evidence(b.data)){status=403;branch='EVIDENCE_AUTHORITY_FORBIDDEN';body={error:'Owner commands cannot assign independent evidence verification or authority',code:branch};}
 else if(i.receipt){
  c.assert.equal(i.receipt.ownerId,i.ownerId);c.assert.equal(i.receipt.operationId,b.operationId);
  if(i.receipt.requestHash===bodyHash(b)){status=200;branch='REPLAY';body=i.receipt.response;}
  else {branch='IDEMPOTENCY_HASH_MISMATCH';body={error:'Operation ID was already used with a different request',code:branch};}
 }else if(b.clearEpoch!==i.fresh.lockedEpoch){branch='CLEAR_EPOCH_CONFLICT';body={error:'Operation predates garage clear',code:branch,clearEpoch:i.fresh.lockedEpoch};}
 else if(typeof b.motorcycleId!=='string'){status=400;branch='INVALID_SYNC_ENTITY';body={error:'motorcycleId is required',code:branch};}
 else {branch='HISTORY_EVENT_SYNC_REJECTED';body={error:'History events require the dedicated history endpoint',code:branch};}
 c.assert.deepEqual(a,{dataClass:'EXPECTED',nativeProofVerified:false,callback:'sync-mutate',ownerId:i.ownerId,operationId:b.operationId??null,branch,effects:[],response:{status,body}});
 return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validate,evidence};
