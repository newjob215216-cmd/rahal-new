'use strict';
const {vector}=require('./sequence-vectors.cjs'),{independentHash}=require('../contracts40/harness.cjs');
function full(){
 const p=vector('41');
 return {i:{id:'41',complete:'wrapper',authenticated:true,sequence:p.i,probeClaimed:true,probePrior:null,finalClaimed:true,finalPrior:null,ownerFailure:false},a:{id:'41',dataClass:'EXPECTED',nativeProofVerified:false,stages:['probe-claim','planned-probe-abort','owner-lock','final-claim','create-sequence'],sequence:p.a,result:structuredClone(p.a.result),wire:structuredClone(p.a.wire),committedEffects:'NOT ESTABLISHED'}};
}
const guards=[
 ['truth',{verified:true,manufacturer:null},403,'Owner commands cannot assign configuration truth or verification authority','CONFIGURATION_TRUTH_FORBIDDEN'],
 ['evidence',{initialService:{independentlyVerified:true},manufacturer:null},403,'Owner commands cannot assign evidence authority','EVIDENCE_AUTHORITY_FORBIDDEN'],
 ['odometer',{odometer_truth:true,manufacturer:null},403,'Owner commands cannot assign server-owned mileage authority or verification','ODOMETER_AUTHORITY_FORBIDDEN'],
 ['measurement',{measurementAuthority:true,manufacturer:null},403,'Owner commands cannot assign measurement authority, adjudication or conflict resolution','MEASUREMENT_ADJUDICATION_FORBIDDEN'],
 ['eligibility',{healthEligibility:true,manufacturer:null},403,'Owner commands cannot assign Health eligibility, authority or sufficient-evidence approval','HEALTH_ELIGIBILITY_FORBIDDEN'],
 ['identity',{manufacturer:null,currentMileage:-1},400,'manufacturer, model and modelYear are required'],
 ['mileage',{currentMileage:-1,imageUrl:'x'},400,'currentMileage must be a finite nonnegative number'],
 ['image',{imageUrl:'x',id:null,operationId:null},400,'Create the motorcycle before attaching its private image'],
 ['retry-id',{id:null,operationId:null},400,'id or operationId is required for retry-safe creation'],
];
function empty(p){p.a.sequence=null;p.a.result=null;p.a.stages=[];}
function requirements(id){return id==='41'?[...guards.map(g=>'wrapper/guard/'+g[0]),...['fresh','unauthenticated','early-replay','late-replay','owner-before-late-replay','mismatch','missing-prior','no-receipt'].map(s=>'wrapper/'+s)]:[];}
function register(r){
 for(const[name,patch,status,error,code]of guards)r['41/wrapper/guard/'+name]=api=>{const p=full();Object.assign(p.i.sequence.parent.body,patch);p.i.probeClaimed=false;empty(p);p.a.wire={status,body:code?{error,code}:{error}};api.accept(p.i,p.a);p.a.wire={status:200,body:{}};api.reject(p.i,p.a);};
 for(const name of ['fresh','unauthenticated','early-replay','late-replay','owner-before-late-replay','mismatch','missing-prior','no-receipt'])r['41/wrapper/'+name]=api=>{
  const p=full();
  if(name==='unauthenticated'){p.i.authenticated=false;p.i.sequence.parent.body.verified=true;empty(p);p.a.wire={status:401,body:{error:'Authentication required'}};}
  if(['early-replay','late-replay','owner-before-late-replay','mismatch','missing-prior'].includes(name)){
   const prior={ownerId:'owner',operationId:'motorcycle-create:op',requestHash:independentHash({kind:'motorcycle-create',body:p.i.sequence.parent.body}),response:{...structuredClone(p.a.result.row),ownerId:'historical-owner'}};
   p.i.probeClaimed=name==='late-replay'||name==='owner-before-late-replay';p.i.probePrior=prior;p.i.finalClaimed=false;p.i.finalPrior=structuredClone(prior);
   p.a.sequence=null;p.a.result={row:structuredClone(prior.response),created:false,replayed:true};p.a.wire.status=200;p.a.wire.body.ownerId='historical-owner';
   p.a.stages=p.i.probeClaimed?['probe-claim','planned-probe-abort','owner-lock','final-claim']:['probe-claim'];
   // Competing bad current catalog must never intercept historical replay.
   p.i.sequence.parent.catalog=[];p.i.sequence.bikes=[{id:'unusable',ownerId:'owner'}];
   if(name==='owner-before-late-replay'){p.i.ownerFailure=true;p.a.stages.pop();p.a.result=null;p.a.wire={status:503,body:{error:'Storage unavailable'}};}
   if(name==='mismatch'){p.i.probePrior.requestHash='wrong';p.a.result=null;p.a.wire={status:409,body:{error:'Operation ID was already used with a different request',code:'IDEMPOTENCY_HASH_MISMATCH'}};}
   if(name==='missing-prior'){p.i.probePrior=null;p.a.result=null;p.a.wire={status:503,body:{error:'Storage unavailable'}};}
  }
  if(name==='no-receipt'){delete p.i.sequence.parent.body.operationId;p.a.stages=['owner-lock','create-sequence'];p.a.sequence.receipts=[];p.a.sequence.stages.pop();}
  api.accept(p.i,p.a);p.a.committedEffects=[];api.reject(p.i,p.a);
 };
}
module.exports={register,requirements};
