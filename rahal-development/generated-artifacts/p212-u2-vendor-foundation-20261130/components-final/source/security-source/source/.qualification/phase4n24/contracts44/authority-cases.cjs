'use strict';
const {independentHash}=require('../contracts40/harness.cjs');
function register(r){
 r['16/nonservice-authority-precedence']=api=>{
  const p=require('./history-cases.cjs').base();p.i.fresh={boundary:'REPLAY_ROUTE',serviceRow:null};
  p.i.receipt={ownerId:'owner',operationId:'op',requestHash:'0'.repeat(64),response:{old:true}};
  p.i.body.verified=true;p.a.branch='ODOMETER_AUTHORITY_FORBIDDEN';p.a.response={status:403,body:{error:'Owner commands cannot assign server-owned mileage authority or verification',code:'ODOMETER_AUTHORITY_FORBIDDEN'}};api.accept(p.i,p.a);
  p.a.branch='EVIDENCE_AUTHORITY_FORBIDDEN';p.a.response={status:403,body:{error:'Owner commands cannot assign independent evidence verification or authority',code:'EVIDENCE_AUTHORITY_FORBIDDEN'}};api.reject(p.i,p.a);
 };
 for(const id of ['15','16'])for(const field of ['eligibilityRequirements','eligibility_requirements','sufficientEvidenceApproved','sufficient_evidence_approved','healthAuthorityStatus','health_authority_status']){
  r[`${id}/authority-field/${field}`]=api=>{
   const p=require('./history-cases.cjs').base();
   p.i.body[field]=false;
   p.a.branch='HEALTH_ELIGIBILITY_FORBIDDEN';
   p.a.response={status:403,body:{error:'Owner commands cannot assign Health eligibility, authority or sufficient-evidence approval',code:'HEALTH_ELIGIBILITY_FORBIDDEN'}};
   if(id==='16'){p.i.fresh={boundary:'REPLAY_ROUTE',serviceRow:null};p.i.receipt={ownerId:'owner',operationId:'op',requestHash:'0'.repeat(64),response:{old:true}};}
   api.accept(p.i,p.a);
   p.a.branch='REPLAY';p.a.response={status:200,body:{old:true}};api.reject(p.i,p.a,'false-evidence');
  };
 }
 r['16/route-specific-authority-precedence']=api=>{
  const i={callback:'sync-mutate',ownerId:'owner',body:{operationId:'op',entityId:'record',motorcycleId:'bike',entityType:'maintenance-record',operation:'upsert',clearEpoch:0,verified:true},receipt:{ownerId:'owner',operationId:'op',requestHash:'0'.repeat(64),response:{old:true}},fresh:{boundary:'REPLAY_ROUTE',serviceRow:{ownerId:'owner',id:'record',motorcycleId:'bike',maintenanceRuleKey:'rule'}}};
  const a={dataClass:'EXPECTED',nativeProofVerified:false,callback:'sync-mutate',ownerId:'owner',operationId:'op',branch:'PHASE7_MAINTENANCE_IMMUTABLE',effects:[],response:{status:409,body:{error:'Phase 7 maintenance records are append-only',code:'PHASE7_MAINTENANCE_IMMUTABLE'}}};
  api.accept(i,a);
  i.fresh.serviceRow=null;a.branch='EVIDENCE_AUTHORITY_FORBIDDEN';a.response={status:403,body:{error:'Owner commands cannot assign independent evidence verification or authority',code:'EVIDENCE_AUTHORITY_FORBIDDEN'}};api.accept(i,a);
  i.body.operation='delete';a.branch='ODOMETER_AUTHORITY_FORBIDDEN';a.response={status:403,body:{error:'Owner commands cannot assign server-owned mileage authority or verification',code:'ODOMETER_AUTHORITY_FORBIDDEN'}};api.accept(i,a);
  delete i.body.verified;
  i.receipt.requestHash=independentHash({operationId:'op',entityId:'record',motorcycleId:'bike',entityType:'maintenance-record',operation:'delete',clearEpoch:0});
  a.branch='REPLAY';a.response={status:200,body:{old:true}};api.accept(i,a);
  a.effects.push({currentOwnerGate:'forged'});api.reject(i,a,'false-evidence');
 };
}
module.exports={register};
