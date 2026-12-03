'use strict';
const assert=require('node:assert/strict');
const {validate}=require('./manifest.cjs');
const {required,effects}=require('./requirements.cjs');
function evaluate(registry,matrix){
 const ids={};let assertions=0;
 const functions=new Set(),assertionRefs=new Set();
 for(const [id,cells]of Object.entries(matrix)){
  const missing=[],invalid=[],failed=[],executed=[],seen=new Set();
  if(!cells.length)missing.push('nonempty-required-list');
  for(const cell of cells){
   const ref=cell.testReference;
   if(!ref||ref.includes('*')||seen.has(ref)||cell.id!==id||!cell.requirement||!cell.assertionReference||cell.boundary!=='contracts44/manifest.cjs'){invalid.push(ref);continue;}
   seen.add(ref);
   if(!Object.hasOwn(registry,ref)){missing.push(ref);continue;}
   if(typeof registry[ref]!=='function'||functions.has(registry[ref])||assertionRefs.has(cell.assertionReference)){invalid.push(ref);continue;}
   functions.add(registry[ref]);assertionRefs.add(cell.assertionReference);
   let count=0,positive=0,negative=0,falseEvidence=0;
   const intended={'15':'sync-mutate','16':'sync-mutate','17':'sync-clear','18':'sync-clear','19':'sync-clear','20':'sync-clear','21':'raw-ride'}[id];
   const api=Object.freeze({accept(i,a){assert.equal(i.callback,intended);assert.deepEqual(validate(i,a),{dataClass:'EXPECTED',nativeProofVerified:false});count++;assertions++;positive++;},reject(i,a,kind='negative'){assert.equal(i.callback,intended);assert.throws(()=>validate(i,a));count++;assertions++;if(kind==='false-evidence')falseEvidence++;else negative++;}});
   try{const result=registry[ref](api);if(result?.then||!count)invalid.push(ref);else executed.push({...cell,assertions:count,positive,negative,falseEvidence});}
   catch(e){failed.push({ref,error:e.message});}
  }
  ids[id]={status:invalid.length?'INVALID_TEST_REFERENCE':failed.length?'BLOCKED':missing.length?'MISSING_COVERAGE':'CLOSED',missing,invalid,failed,executed};
 }
 return {dataClass:'EXPECTED',nativeProofVerified:false,assertions,ids,closed:Object.values(ids).every(i=>i.status==='CLOSED')};
}
function gate(registry,matrix=required(),effectLists=effects()){
 const canonical=required(),result=evaluate(registry,matrix);
 for(const [id,cells]of Object.entries(canonical)){
  const r=result.ids[id]??{missing:[],invalid:[],failed:[],executed:[]};
  const actual=matrix[id]??[];
  for(const cell of cells)if(!actual.some(x=>JSON.stringify(x)===JSON.stringify(cell)))r.missing.push(cell.testReference);
  if(!Array.isArray(effectLists[id])||!effectLists[id].length||JSON.stringify(effectLists[id])!==JSON.stringify(effects()[id]))r.missing.push('required-effects');
  r.status=r.invalid.length?'INVALID_TEST_REFERENCE':r.failed.length?'BLOCKED':r.missing.length?'MISSING_COVERAGE':'CLOSED';result.ids[id]=r;
 }
 result.closed=Object.keys(canonical).every(id=>result.ids[id].status==='CLOSED');return result;
}
module.exports={gate,evaluate};
