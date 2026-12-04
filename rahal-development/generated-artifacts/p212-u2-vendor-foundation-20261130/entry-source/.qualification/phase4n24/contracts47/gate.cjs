'use strict';
const assert=require('node:assert/strict'),{validate}=require('./manifest.cjs'),{vector}=require('./vectors.cjs');
const missing={
 '36':['full-create-mileage-event-defaults-and-generation','conflict-termination-composition'],
 '37':['present-absent-service-parser-coercions','full-create-monotonic-history-maintenance-generation-and-receipt'],
 '38':['full-profile-defaults','existing-conflict-generation','profile-transaction-composition'],
 '39':['subscription-entitlement-capacity-baselines','classification-and-creation-composition'],
 '40':['full-created-row-Y-publication-generated-coupling','optional-receipt-full-result-and-wire-matrix'],
 '41':['complete-contextual-hash-and-guard-order','failure-and-replay-wrapper-composition'],
 '42':['complete-source-parser-input-field-matrix'],
};
const base=['positive','false-field','false-response','independence','asymmetry'];
function required(){return Object.fromEntries(Object.entries(missing).map(([id,names])=>[id,[...base,...names,...require('./sequence-cases.cjs').requirements(id),...require('./parser-cases.cjs').requirements(id),...require('./wrapper-cases.cjs').requirements(id),...require('./state-cases.cjs').requirements(id)].map(name=>({id,requirement:name,testReference:id+'/'+name,boundary:'contracts47/manifest.cjs'}))]));}
function registry(){
 const r={};
 for(const id of Object.keys(missing)){
  r[id+'/positive']=api=>{const p=vector(id);api.accept(p.i,p.a);};
  r[id+'/false-field']=api=>{const p=vector(id);p.a.fabricatedPersistedField=true;api.reject(p.i,p.a);};
  r[id+'/false-response']=api=>{const p=vector(id);if(id==='42')p.a.prepared.clientRequestId='wrong';else p.a.response={invented:true};api.reject(p.i,p.a);};
  r[id+'/independence']=api=>{const p=vector(id);api.accept(p.i,p.a);if(id==='42')p.i.motorcycleId='changed';else p.i.ownerId='changed';api.reject(p.i,p.a);};
  r[id+'/asymmetry']=api=>{
   const p=vector(id);
   if(id==='36'){p.i.insertReturned=false;p.a.effects=[];p.a.response={error:'Initial mileage event already exists with a conflicting operation'};p.a.committedEffects='NOT ESTABLISHED';}
   if(id==='37'){p.i.created=true;api.reject(p.i,p.a);return;}
   if(id==='38'){p.i.conflict=true;p.a.effects=[];}
   if(id==='39'){p.i.entitlement.ownerId='foreign';api.reject(p.i,p.a);return;}
   if(id==='40'){p.i.receiptId=null;p.a.effects=[];}
   if(id==='41'){p.i.body.extra='changed';p.a.response={status:409,body:{error:'Operation ID was already used with a different request',code:'IDEMPOTENCY_HASH_MISMATCH'}};}
   if(id==='42'){p.i.body.route=null;api.reject(p.i,p.a);return;}
   api.accept(p.i,p.a);
  };
 }
 require('./sequence-cases.cjs').register(r);require('./parser-cases.cjs').register(r);
 require('./wrapper-cases.cjs').register(r);
 require('./state-cases.cjs').register(r);
 for(const [id,obligations]of Object.entries(missing)){
  const prefix=id==='42'?'parser/':id==='41'?'wrapper/':'sequence/';
  const selected=Object.entries(r).filter(([key])=>key.startsWith(id+'/'+prefix)||(id!=='41'&&key.startsWith(id+'/state/')));
  for(const obligation of obligations)r[id+'/'+obligation]=api=>{for(const[,fn]of selected)fn(api);};
 }
 return r;
}
function gate(reg=registry(),matrix=required(),complete=true){
 const result={ids:{},assertions:0,closed:false},seen=new Set();
 for(const[id,wanted]of Object.entries(required())){
  const r={executed:[],missing:[],failed:[]},cells=matrix[id]??[];
  if(complete)for(const x of wanted)if(!cells.some(c=>JSON.stringify(c)===JSON.stringify(x)))r.missing.push(x.testReference);
  for(const cell of cells){const fn=reg[cell.testReference];if(!fn){r.missing.push(cell.testReference);continue;}
   let assertions=0;
   const bind=i=>{assert.equal(i.id,id);if(!base.includes(cell.requirement)){const kind=cell.requirement.startsWith('parser/')||id==='42'?'parser':cell.requirement.startsWith('wrapper/')||id==='41'&&missing[id].includes(cell.requirement)?'wrapper':'sequence';assert.equal(i.complete,kind);}};
   const api={accept(i,a){bind(i);validate(i,a);assertions++;},reject(i,a){bind(i);assert.throws(()=>validate(i,a));assertions++;}};
   try{assert.equal(typeof fn,'function');assert(!seen.has(fn));seen.add(fn);assert(wanted.some(w=>JSON.stringify(w)===JSON.stringify(cell)));assert.equal(cell.id,id);assert.equal(cell.boundary,'contracts47/manifest.cjs');const value=fn(api);assert(!value?.then&&assertions>0);r.executed.push({...cell,assertions});}catch(e){r.failed.push({ref:cell.testReference,error:e.message});}
   result.assertions+=assertions;
  }
  r.status=r.missing.length||r.failed.length?'BLOCKED — FIXTURE DEFECT':'CLOSED';result.ids[id]=r;
 }
 result.closed=Object.values(result.ids).every(r=>r.status==='CLOSED');return result;
}
module.exports={gate,registry,required};
