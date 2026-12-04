'use strict';
const assert=require('node:assert/strict');
const obligations={
 '50':['public-identity-capture-through-every-reservation-attempt'],
 '51':['ownership-generation-insert-conflict-absent-table-lifetime'],
 '52':['mileage-generation-contextual-hash-source-operation-lifetime'],
 '53':['profile-generation-configuration-conflict-lifetime'],
 '54':['maintenance-generation-complete-create-absence-duplicate-lifetime'],
 '55':['changed-field-audit-captures-full-profile-Y-receipt-sequence'],
 '56':['sequence-identity-complete-publication-manifests-all-five-callbacks'],
};
function registry(){
 const r={},parent={},sequence={},state={};
 require('../contracts46/create-cases.cjs').register(parent);
 require('../contracts47/sequence-cases.cjs').register(sequence);
 require('../contracts47/state-cases.cjs').register(state);
 for(const[id,old,kind,source]of [['50','34','parent',parent],['51','35','parent',parent],['52','36','sequence',{...sequence,...state}],['53','38','sequence',{...sequence,...state}],['54','37','sequence',{...sequence,...state}]]){
  for(const[key,fn]of Object.entries(source).filter(([k])=>k.startsWith(old+'/')))r[id+'/retained/'+key]={id,kind,fn};
 }
 return r;
}
function validate(kind,i,a){assert.deepEqual(kind==='parent'?require('../contracts46/create-complete.cjs').execute(i):require('../contracts47/create-sequence.cjs').execute(i),a);}
function gate(reg=registry(),collect=false){
 const result={nativeProofVerified:false,ids:{},cells:0,assertions:0,trace:[]};
 for(const[id,missing]of Object.entries(obligations)){
  const row={executed:[],failed:[],missing:missing.map(x=>id+'/'+x),status:'BLOCKED — FIXTURE DEFECT'};
  for(const[key,cell]of Object.entries(reg).filter(([,v])=>v.id===id)){
   let n=0;
   const run=(accepted,i,a)=>{if(accepted)validate(cell.kind,i,a);else assert.throws(()=>validate(cell.kind,i,a));n++;if(collect)result.trace.push({cell:key,accepted,input:structuredClone(i),independentExpected:structuredClone(a)});};
   try{cell.fn({accept:(i,a)=>run(true,i,a),reject:(i,a)=>run(false,i,a)});assert(n);row.executed.push({reference:key,assertions:n});result.cells++;}catch(e){row.failed.push({reference:key,error:e.message});}
   result.assertions+=n;
  }
  result.ids[id]=row;
 }
 result.closed=false;return result;
}
module.exports={gate,registry,obligations};
