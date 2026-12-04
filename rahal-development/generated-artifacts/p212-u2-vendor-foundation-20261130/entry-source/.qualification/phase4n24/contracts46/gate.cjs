'use strict';
const assert=require('node:assert/strict'),{validate}=require('./manifest.cjs'),{vector}=require('./vectors.cjs');
const missing={
 '29':['full-ride-validation-defaults','positive-mileage-returned-row-and-receipt','save-state-and-late-failure-matrix'],
 '30':['all-subsequent-command-compositions','audit-conflict-and-late-failure-composition'],
 '31':['full-ride-session-codec-fields','independent-instant-boundary-matrix'],
 '32':['terminal-guard-error-order','receipt-physical-and-wire-wrappers','termination-qualified-rollback-matrix'],
 '33':['full-persisted-motorcycle-defaults','generated-public-private-identity-integration'],
 '34':['full-reservation-persisted-fields','publication-result-and-exhaustion-integration'],
 '35':['full-ownership-defaults','ownership-reservation-branch-integration'],
};
const base=['positive','owner','operation','false-effect','false-response','independence','branch-asymmetry'];
function required(){return Object.fromEntries(Object.keys(missing).map(id=>[id,[...base,...missing[id],...require('./create-cases.cjs').requirements(id),...require('./ride-cases.cjs').requirements(id),...require('./composition-cases.cjs').requirements(id),...require('./input-cases.cjs').requirements(id)].map(name=>({id,requirement:name,testReference:id+'/'+name,assertionReference:id+'/'+name+'/assert',boundary:'contracts46/manifest.cjs'}))]));}
function registry(){
 const r={};
 for(const id of Object.keys(missing)){
  r[id+'/positive']=api=>{const p=vector(id);api.accept(p.i,p.a);};
  for(const [name,edit]of Object.entries({owner:a=>a.ownerId='wrong',operation:a=>a.operationId='wrong','false-effect':a=>a.effects.push({dimension:'FABRICATED'}),'false-response':a=>a.response={fabricated:true}})){
   r[id+'/'+name]=api=>{const p=vector(id);edit(p.a);api.reject(p.i,p.a,true);};
  }
  r[id+'/independence']=api=>{const p=vector(id);api.accept(p.i,p.a);p.i.operationId='mutated';api.reject(p.i,p.a);};
  r[id+'/branch-asymmetry']=api=>{
   const p=vector(id);
   if(id==='29'){p.i.insertReturned=false;p.i.termination='ROLLBACK_CONFIRMED';p.a.effects=[];p.a.termination='ROLLBACK_CONFIRMED';p.a.response={error:'Ride save conflicts with existing clientRideId',code:'RIDE_CONFLICT'};}
   if(id==='30'){p.i.next.body.command='UNDO';api.reject(p.i,p.a);return;}
   if(id==='31'){p.i.lowerInstant='2026-10-09T08:00:00.123457Z';api.reject(p.i,p.a);return;}
   if(id==='32'){p.i.body.altered=true;p.a.response={error:'Operation ID was already used with a different request',code:'IDEMPOTENCY_HASH_MISMATCH'};}
   if(id==='33'){p.i.catalog[0].supported=false;api.reject(p.i,p.a);return;}
   if(id==='34'){p.i.existingBefore=null;p.i.attempts=Array.from({length:5},()=>({publicId:'RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',reserved:false,created:null,existingAfter:null}));p.i.termination='ROLLBACK_CONFIRMED';p.a.termination='ROLLBACK_CONFIRMED';p.a.response={error:'Unable to assign a permanent motorcycle identity'};}
   if(id==='35'){p.i.conflict=true;p.a.effects=[];}
   api.accept(p.i,p.a);
  };
 }
 require('./create-cases.cjs').register(r);
 require('./ride-cases.cjs').register(r);
 require('./composition-cases.cjs').register(r);
 require('./input-cases.cjs').register(r);
 return r;
}
function gate(r=registry(),matrix=required(),full=true){
 const result={ids:{},assertions:0,closed:false};const used=new Set();
 for(const [id,wanted]of Object.entries(required())){
  const cells=matrix[id]??[],entry={executed:[],missing:[],invalid:[],failed:[]};
  if(full)for(const cell of wanted)if(!cells.some(x=>JSON.stringify(x)===JSON.stringify(cell)))entry.missing.push(cell.testReference);
  for(const cell of cells){
   const fn=r[cell.testReference];
   if(!fn){entry.missing.push(cell.testReference);continue;}
   if(typeof fn!=='function'||used.has(fn)||cell.id!==id||cell.boundary!=='contracts46/manifest.cjs'||typeof cell.testReference!=='string'||cell.testReference.includes('*')){entry.invalid.push(cell.testReference);continue;}used.add(fn);
   let positive=0,negative=0,falseEvidence=0;
   const bind=i=>{assert.equal(i.id,id);if(!base.includes(cell.requirement))assert.equal(i.complete,id==='30'?'composition':['33','34','35'].includes(id)?'create':'ride');};
   const api={accept(i,a){bind(i);assert.deepEqual(validate(i,a),{nativeProofVerified:false});positive++;result.assertions++;},reject(i,a,attack=false){bind(i);assert.throws(()=>validate(i,a));if(attack)falseEvidence++;else negative++;result.assertions++;}};
   try{const value=fn(api);assert(!value?.then);assert(positive+negative+falseEvidence);entry.executed.push({...cell,positive,negative,falseEvidence,assertions:positive+negative+falseEvidence});}catch(e){entry.failed.push({ref:cell.testReference,error:e.message});}
  }
  entry.status=entry.missing.length||entry.invalid.length||entry.failed.length?'BLOCKED — FIXTURE DEFECT':'CLOSED';result.ids[id]=entry;
 }
 result.closed=Object.values(result.ids).every(e=>e.status==='CLOSED');return result;
}
module.exports={gate,registry,required};
