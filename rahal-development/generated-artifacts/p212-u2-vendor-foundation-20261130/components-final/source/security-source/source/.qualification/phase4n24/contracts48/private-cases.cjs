'use strict';
// Reuse retained independent expectations, never candidate execution.
const cp=structuredClone;
const {independentHash}=require('../contracts40/harness.cjs');
function fresh(){const p=require('../contracts47/sequence-vectors.cjs').vector('41');return {i:{id:'49',complete:'private',wrapper:{id:'49',complete:'wrapper',authenticated:true,sequence:p.i,probeClaimed:true,finalClaimed:true,probePrior:null,finalPrior:null,ownerFailure:false}},a:{id:'49',dataClass:'EXPECTED',nativeProofVerified:false,stages:['probe-claim','planned-probe-abort','owner-lock','final-claim','create-sequence'],sequence:p.a,result:cp(p.a.result),wire:cp(p.a.wire),committedEffects:'NOT ESTABLISHED'}};}
const extras=['empty-caller','caller-ignores-capture','generated-capture-substitution','reservation-retry','insertion-retry','exhaustion'];
function extra(name){
 const p=fresh(),s=p.i.wrapper.sequence,a=p.a.sequence;
 if(name==='empty-caller'){
  s.parent.body.id='';s.parent.suppliedId='';
  function replace(x){if(x&&typeof x==='object')for(const[k,v]of Object.entries(x)){if(v==='bike')x[k]='';else if(v==='motorcycle-create-mileage:bike')x[k]='motorcycle-create-mileage:';else replace(v);}}replace(p.a);
  a.mileage[0].operationHash=independentHash({motorcycleId:'',mileage:0,source:'INITIAL_OWNER_REPORTED'});a.receipts[0].requestHash=independentHash({kind:'motorcycle-create',body:s.parent.body});
 }
 if(name==='caller-ignores-capture')s.parent.captures.privateId='unused-invalid-capture';
 if(name==='generated-capture-substitution'){delete s.parent.body.id;s.parent.suppliedId=null;p.reject=true;}
 if(name==='reservation-retry'||name==='insertion-retry'){
  const attempt=cp(s.parent.attempts[0]);attempt.publicId='RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB';attempt.inserted=false;attempt.reserved=name==='insertion-retry';s.parent.attempts.unshift(attempt);
  if(attempt.reserved)a.parent.reservations.unshift({rahalMotorcycleId:attempt.publicId,createdAt:attempt.reservationCreatedAt});
 }
 if(name==='exhaustion'){
  s.parent.attempts=Array.from({length:5},()=>({...cp(s.parent.attempts[0]),reserved:false,inserted:false}));
  const parent=a.parent;parent.reservations=[];parent.motorcycles=[];parent.ownerships=[];parent.Y=[];parent.publications=[];parent.response={error:'Unable to assign a permanent motorcycle identity',created:false};parent.wire={status:409,body:{error:'Motorcycle ID is unavailable'}};
  a.stages=['access','parent'];a.mileage=[];a.profiles=[];a.receipts=[];a.result=null;a.wire=cp(parent.wire);p.a.result=null;p.a.wire=cp(parent.wire);
 }
 return p;
}
function selected(){const r={};require('../contracts47/wrapper-cases.cjs').register(r);return r;}
function sequences(){const r={};require('../contracts47/state-cases.cjs').register(r);return Object.fromEntries(Object.entries(r).filter(([key])=>key.startsWith('36/state/')));}
function requirements(id){return id==='49'?[...Object.keys(selected()).map(k=>'private/'+k),...Object.keys(sequences()).map(k=>'private-sequence/'+k),...extras.map(k=>'private-extra/'+k)]:[];}
function register(r){for(const[key,fn]of Object.entries(selected()))r['49/private/'+key]=api=>{
 const forward=(method,i,a)=>{const wrapper=cp(i),expected=cp(a);wrapper.id='49';expected.id='49';api[method]({id:'49',complete:'private',wrapper},expected);};
 fn({accept(i,a){forward('accept',i,a);},reject(i,a){forward('reject',i,a);}});
};
 for(const[key,fn]of Object.entries(sequences()))r['49/private-sequence/'+key]=api=>{
  function forward(method,sequence,a){
   const receipt=typeof sequence.parent.body.operationId==='string'&&sequence.parent.body.operationId;
   const wrapper={id:'49',complete:'wrapper',authenticated:true,sequence,probeClaimed:true,finalClaimed:true,probePrior:null,finalPrior:null,ownerFailure:false};
   const expected={id:'49',dataClass:'EXPECTED',nativeProofVerified:false,stages:[...(receipt?['probe-claim','planned-probe-abort']:[]),'owner-lock',...(receipt?['final-claim']:[]),'create-sequence'],sequence:cp(a),result:cp(a.result),wire:cp(a.wire),committedEffects:'NOT ESTABLISHED'};
   api[method]({id:'49',complete:'private',wrapper},expected);
  }
  fn({accept(i,a){forward('accept',i,a);},reject(i,a){forward('reject',i,a);}});
 };
 for(const name of extras)r['49/private-extra/'+name]=api=>{const p=extra(name);if(p.reject)api.reject(p.i,p.a);else{api.accept(p.i,p.a);p.a.result={fabricated:true};api.reject(p.i,p.a);}};
}
module.exports={requirements,register};
