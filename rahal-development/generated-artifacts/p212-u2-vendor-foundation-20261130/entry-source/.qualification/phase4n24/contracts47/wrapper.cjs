'use strict';
const assert=require('node:assert/strict');
const {execute:sequence}=require('./create-sequence.cjs'),{bodyHash}=require('../contracts39/semantic-input.cjs'),{present}=require('../contracts44/presentation.cjs'),{authorityCode}=require('../contracts44/authority-input.cjs');
const truth=new Set('configurationTruth configurationState truthState verificationStatus verificationAuthority verified verifiedBy verifiedAt authority catalogAuthority verificationState configurationVerification verification_status verification_authority verified_by verified_at'.split(' '));
const evidence=new Set('evidenceAuthority evidence_authority authority authorityStatus authority_status verificationAuthority verification_authority verificationStatus verification_status verificationState verification_state verified isVerified is_verified verifiedBy verified_by verifiedAt verified_at independentlyVerified verifier verifierId verifier_id'.split(' '));
const labels=new Set(['VERIFIED','DOCUMENT_VERIFIED','WORKSHOP_VERIFIED','MANUFACTURER_VERIFIED','OEM_VERIFIED']);
function forbidden(x,kind){
 if(!x||typeof x!=='object'||Array.isArray(x))return false;
 return Object.entries(x).some(([k,v])=>(kind==='truth'?truth:evidence).has(k)||(k==='verification'&&v!=='owner_recorded')||((kind==='truth'?['verification','provenance','fitmentProvenance','evidenceTier']:['provenance','evidenceType','evidenceTier','fitmentProvenance']).includes(k)&&typeof v==='string'&&(labels.has(v.trim().toUpperCase())||(kind==='truth'&&v.trim().toUpperCase()==='OEM_AUTHENTICATED_CONFIGURATION')))||((kind==='truth'?['component','initialService','data']:['component']).includes(k)&&forbidden(v,kind)));
}
function execute(i){
 const b=i.sequence.parent.body,out={id:i.id,dataClass:'EXPECTED',nativeProofVerified:false,stages:[],sequence:null,result:null,wire:null,committedEffects:'NOT ESTABLISHED'};
 const error=(status,error,code)=>{out.wire={status,body:code?{error,code}:{error}};return out;};
 if(i.authenticated&&forbidden(b,'truth'))return error(403,'Owner commands cannot assign configuration truth or verification authority',labels.has(b.component?.fitmentProvenance)||b.component?.fitmentProvenance==='OEM_AUTHENTICATED_CONFIGURATION'?'COMPONENT_VERIFICATION_FORBIDDEN':'CONFIGURATION_TRUTH_FORBIDDEN');
 if(!i.authenticated)return error(401,'Authentication required');
 if(forbidden(b.initialService,'evidence'))return error(403,'Owner commands cannot assign evidence authority','EVIDENCE_AUTHORITY_FORBIDDEN');
 const authority=authorityCode(b);
 if(authority)return error(403,authority==='ODOMETER_AUTHORITY_FORBIDDEN'?'Owner commands cannot assign server-owned mileage authority or verification':authority==='MEASUREMENT_ADJUDICATION_FORBIDDEN'?'Owner commands cannot assign measurement authority, adjudication or conflict resolution':'Owner commands cannot assign Health eligibility, authority or sufficient-evidence approval',authority);
 if(!b.manufacturer||!b.model||!Number.isInteger(Number(b.modelYear)))return error(400,'manufacturer, model and modelYear are required');
 if(b.currentMileage!==undefined&&(!Number.isFinite(Number(b.currentMileage))||Number(b.currentMileage)<0))return error(400,'currentMileage must be a finite nonnegative number');
 if(b.imageUrl!=null)return error(400,'Create the motorcycle before attaching its private image');
 const supplied=typeof b.id==='string'?b.id:undefined,op=typeof b.operationId==='string'&&b.operationId?b.operationId:undefined;
 if(!supplied&&!op)return error(400,'id or operationId is required for retry-safe creation');
 function replay(prior){
  if(!prior||prior.ownerId!==i.sequence.ownerId||prior.operationId!==`motorcycle-create:${op}`)return error(503,'Storage unavailable');
  if(prior.requestHash!==bodyHash({kind:'motorcycle-create',body:b}))return error(409,'Operation ID was already used with a different request','IDEMPOTENCY_HASH_MISMATCH');
  out.result={row:structuredClone(prior.response),created:false,replayed:true};
  out.wire={status:200,body:present('sync-mutate',{entityType:'motorcycle',operation:'create'},{entity:prior.response}).body.entity};return out;
 }
 if(op){out.stages.push('probe-claim');if(!i.probeClaimed)return replay(i.probePrior);out.stages.push('planned-probe-abort');}
 out.stages.push('owner-lock');
 if(i.ownerFailure)return error(503,'Storage unavailable');
 if(op){out.stages.push('final-claim');if(!i.finalClaimed)return replay(i.finalPrior);}
 out.stages.push('create-sequence');assert.equal(i.sequence.parent.suppliedId,supplied??null,'PREPARED_PRIVATE_ID_BINDING');out.sequence=sequence(i.sequence);out.result=out.sequence.result;out.wire=out.sequence.wire;return out;
}
module.exports={execute};
