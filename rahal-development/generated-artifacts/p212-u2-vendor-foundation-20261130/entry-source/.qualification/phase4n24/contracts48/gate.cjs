'use strict';
const assert=require('node:assert/strict'),{validate}=require('./manifest.cjs'),{vector}=require('./vectors.cjs');
const missing={'43':['complete-codec-default-and-rounding-matrix','independent-date-route-semantic-comparison'],'44':['full-preparation-and-attempt-composition','caller-generated-replay-failure-lifetime'],'45':['full-insert-eligible-mileage-Y-receipt-composition','all-duplicate-no-row-late-failure-branches'],'46':['receipt-free-insert-duplicate-error-matrix','full-domain-Y-response-fields'],'47':['full-garage-classification-branch-composition','prior-Y-epoch-clock-relationships'],'48':['contextual-hash-historical-wire-wrapper','probe-final-replay-and-termination-composition'],'49':['complete-create-capture-caller-distinction','create-retry-lifetime-and-generation-composition']};
const base=['positive','false-field','false-response','independence','asymmetry'];
const source={'43':['privateHistory.ts:115–138','rahal.ts:808–840'],'44':['garage.ts:45–65,870–954'],'45':['garage.ts:904–954','privateHistory.ts:169–179'],'46':['garage.ts:885–954'],'47':['garage.ts:45–65,904–941','garageAccess.ts:34–125','syncPrimitives.ts:39–55'],'48':['garage.ts:45–65,885–954'],'49':['garage.ts:295–435','motorcycleIdentity.ts:28–68']};
function required(){return Object.fromEntries(Object.entries(missing).map(([id,names])=>[id,[...base,...names,...require('./sequence-cases.cjs').requirements(id),...require('./codec-cases.cjs').requirements(id),...require('./replay-cases.cjs').requirements(id),...require('./private-cases.cjs').requirements(id),...require('./garage-cases.cjs').requirements(id),...require('./boundary-cases.cjs').requirements(id)].map(name=>({id,requirement:name,testReference:id+'/'+name,boundary:'contracts48/manifest.cjs',source:source[id]}))]));}
function registry(){
 const r={};
 for(const id of Object.keys(missing)){
  r[id+'/positive']=api=>{const p=vector(id);api.accept(p.i,p.a);};
  r[id+'/false-field']=api=>{const p=vector(id);p.a.fabricatedGeneratedValue='wrong';api.reject(p.i,p.a);};
  r[id+'/false-response']=api=>{const p=vector(id);p.a.nativeProofVerified=true;api.reject(p.i,p.a);};
  r[id+'/independence']=api=>{const p=vector(id);api.accept(p.i,p.a);if(id==='43')p.i.prepared.distanceKm='2';else if(id==='44'||id==='49')p.i.capture='unrelated';else p.i.ownerId='foreign';api.reject(p.i,p.a);};
  r[id+'/asymmetry']=api=>{const p=vector(id);if(id==='43'){p.i.persisted.distanceKm='1.35';p.a.semanticEqual=false;}else if(id==='44'){p.i.attempts[1].preparedId='fresh';api.reject(p.i,p.a);return;}else if(id==='49'){p.i.body.id=p.i.capture;p.a.generated=false;}else{p.i.operationId=null;p.a.receipt=null;}api.accept(p.i,p.a);};
 }
 require('./sequence-cases.cjs').register(r);
 require('./codec-cases.cjs').register(r);
 require('./replay-cases.cjs').register(r);
 require('./private-cases.cjs').register(r);
 require('./garage-cases.cjs').register(r);
 require('./boundary-cases.cjs').register(r);
 for(const[id,names]of Object.entries(missing)){
  const selected=Object.entries(r).filter(([key])=>key.startsWith(id+'/')&&!base.includes(key.split('/')[1]));
  for(const name of names)r[id+'/'+name]=api=>{for(const[,fn]of selected)fn(api);};
 }
 return r;
}
function gate(reg=registry(),matrix=required(),full=true){
 const result={ids:{},assertions:0,closed:false},seen=new Set();
 for(const[id,wanted]of Object.entries(required())){
  const r={executed:[],missing:[],failed:[]},cells=matrix[id]??[];
  if(full)for(const w of wanted)if(!cells.some(c=>JSON.stringify(c)===JSON.stringify(w)))r.missing.push(w.testReference);
  for(const c of cells){const fn=reg[c.testReference];if(!fn){r.missing.push(c.testReference);continue;}let n=0;
   const bind=i=>{assert.equal(i.id,id);if(!base.includes(c.requirement))assert(['sequence','private','codec'].includes(i.complete),'FULL_BOUNDARY_REQUIRED');};
   const api={accept(i,a){bind(i);validate(i,a);n++;},reject(i,a){bind(i);assert.throws(()=>validate(i,a));n++;}};
   try{assert.equal(typeof fn,'function');assert(!seen.has(fn));seen.add(fn);assert(wanted.some(w=>JSON.stringify(w)===JSON.stringify(c)));assert(!fn(api)?.then&&n);r.executed.push({...c,assertions:n});}catch(e){r.failed.push({ref:c.testReference,error:e.message});}result.assertions+=n;
  }
  r.status=r.missing.length||r.failed.length?'BLOCKED — FIXTURE DEFECT':'CLOSED';result.ids[id]=r;
 }
 result.closed=Object.values(result.ids).every(r=>r.status==='CLOSED');return result;
}
module.exports={gate,registry,required};
