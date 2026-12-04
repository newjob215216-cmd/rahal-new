'use strict';
const assert=require('node:assert/strict');
const {validate}=require('./manifest.cjs');
const {required}=require('./requirements.cjs');
const ids=['08','09','10','11','12','13','14'];
function evaluate(matrix,registry){
 const output={};let checks=0,assertions=0;
 for(const id of ids){
  const spec=matrix[id],missing=[],invalid=[],failed=[],executed=[];
  if(!spec||!Array.isArray(spec.cells)||!spec.cells.length||!Array.isArray(spec.effects)||!spec.effects.length){
   output[id]={status:'MISSING_COVERAGE',missing:['nonempty literal cells and required-effects'],invalid,failed,executed};continue;
  }
  const seen=new Set();
  for(const key of spec.cells){
   if(typeof key!=='string'||!key.startsWith(id+'/')||key.includes('*')||seen.has(key)){invalid.push(String(key));continue;}seen.add(key);
   if(!Object.hasOwn(registry,key)){missing.push(key);continue;}
   const entry=registry[key];
   if(!entry||typeof entry.run!=='function'||!['positive','negative','authority','false-evidence','independence'].includes(entry.category)){invalid.push(key);continue;}
   let total=0,boundary=0;
   const api=Object.freeze({
    accept(i,a,branch){assertions++;assert.deepEqual(validate(i,a),{dataClass:'EXPECTED',nativeProofVerified:false,branch});total++;boundary++;},
    reject(i,a){assertions++;assert.throws(()=>validate(i,a));total++;boundary++;},
    equal(a,b){assertions++;assert.deepEqual(a,b);total++;},
    frozen(fn){assertions++;assert.throws(fn,TypeError);total++;},
   });
   try{
    const result=entry.run(api);
    if(result&&typeof result.then==='function'||boundary===0){invalid.push(key);continue;}
    checks++;executed.push({key,category:entry.category,assertions:total,manifestAssertions:boundary});
   }catch(error){failed.push({key,error:error.message});}
  }
  output[id]={status:invalid.length?'INVALID_TEST_REFERENCE':failed.length?'BLOCKED':missing.length?'MISSING_COVERAGE':'CLOSED',missing,invalid,failed,executed};
 }
 return {dataClass:'EXPECTED',nativeProofVerified:false,checks,assertions,ids:output,closed:ids.every(id=>output[id].status==='CLOSED')};
}
function gate(registry){return evaluate(required(),registry);}
module.exports={gate,evaluate};
