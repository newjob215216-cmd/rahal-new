'use strict';
const assert=require('node:assert/strict'),{validate}=require('./manifest.cjs'),{required,effects}=require('./requirements.cjs');
const {bind}=require('./branch-binding.cjs');
const {validateComplete}=require('./complete-manifest.cjs');
function evaluate(registry,matrix=required(),effectLists=effects(),complete=true){
 const result={ids:{},assertions:0,closed:false},seenFunctions=new Set();
 for(const id of Object.keys(complete?required():matrix)){
  const cells=Array.isArray(matrix[id])?matrix[id]:[],r={missing:[],invalid:[],failed:[],executed:[]};
  if(!cells?.length||!effectLists[id]?.length)r.missing.push('nonempty-cells-and-effects');
  if(JSON.stringify(effectLists[id])!==JSON.stringify(effects()[id]))r.missing.push('exact-required-effects');
  if(complete)for(const c of required()[id])if(!cells?.some(x=>JSON.stringify(x)===JSON.stringify(c)))r.missing.push(c.testReference);
  const refs=new Set();
  for(const cell of cells??[]){
   const ref=cell?.testReference,fn=registry[ref];
   if(!cell||cell.id!==id||cell.boundary!=='contracts45/manifest.cjs'||typeof cell.assertionReference!=='string'||!cell.assertionReference||typeof ref!=='string'||ref.includes('*')||refs.has(ref)){r.invalid.push(ref??null);continue;}refs.add(ref);
   if(!Object.hasOwn(registry,ref)){r.missing.push(ref);continue;}
   if(typeof fn!=='function'||seenFunctions.has(fn)){r.invalid.push(ref);continue;}seenFunctions.add(fn);
   let positive=0,negative=0,falseEvidence=0;
   const api={accept(i,a){bind(id,i,a);assert.deepEqual(validate(i,a),{dataClass:'EXPECTED',nativeProofVerified:false});positive++;result.assertions++;},reject(i,a,falseProof=false){bind(id,i,a,true);assert.throws(()=>validate(i,a));if(falseProof)falseEvidence++;else negative++;result.assertions++;}};
   api.fullAccept=(frame,a)=>{bind(id,frame.input,a);assert.deepEqual(validateComplete(frame,a),{dataClass:'EXPECTED',nativeProofVerified:false});positive++;result.assertions++;};
   api.fullReject=(frame,a,falseProof=false)=>{bind(id,frame.input,a,true);assert.throws(()=>validateComplete(frame,a));if(falseProof)falseEvidence++;else negative++;result.assertions++;};
   try{const returned=fn(api);if(returned?.then||!positive&&!negative&&!falseEvidence)r.invalid.push(ref);else r.executed.push({...cell,positive,negative,falseEvidence,assertions:positive+negative+falseEvidence});}catch(e){r.failed.push({ref,error:e.message});}
  }
  r.status=r.invalid.length?'INVALID_TEST_REFERENCE':r.failed.length?'BLOCKED':r.missing.length?'MISSING_COVERAGE':'CLOSED';result.ids[id]=r;
 }
 result.closed=Object.values(result.ids).every(r=>r.status==='CLOSED');return result;
}
module.exports={gate:evaluate};
