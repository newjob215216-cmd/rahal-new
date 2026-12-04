'use strict';
const assert=require('node:assert/strict');
const {validate:validateChildManifest}=require('./staged-manifest.cjs');
// The gate executes code, not submitted pass records or assertion counts.
function evaluate(requirements,registry){
 const ids=['01','02','03','04','05','06','07'],output={};
 let assertionAttempts=0;
 for(const id of ids){
  const cells=requirements[id],missing=[],invalid=[],failed=[],executed=[];
  if(!Array.isArray(cells)||cells.length===0){output[id]={status:'MISSING_COVERAGE',missing:['nonempty requirement list'],invalid,failed,executed};continue;}
  const unique=new Set();
  for(const key of cells){
   if(typeof key!=='string'||!key.startsWith(id+'/')||key.includes('*')||unique.has(key)){invalid.push(String(key));continue;}
   unique.add(key);
   if(!Object.hasOwn(registry,key)){missing.push(key);continue;}
   if(typeof registry[key]!=='function'){invalid.push(key);continue;}
   let assertions=0,manifestAssertions=0;
   const api=Object.freeze({
    accept(input,candidate,expected){assertionAttempts++;assert.deepEqual(validateChildManifest(input,candidate),expected);assertions++;manifestAssertions++;},
    reject(input,candidate){assertionAttempts++;assert.throws(()=>validateChildManifest(input,candidate));assertions++;manifestAssertions++;},
    invariant(actual,expected){assertionAttempts++;assert.deepEqual(actual,expected);assertions++;},
    immutable(write){assertionAttempts++;assert.throws(write,TypeError);assertions++;},
   });
   try{
    const result=registry[key](api);
    if(result&&typeof result.then==='function'){invalid.push(key);continue;}
    if(manifestAssertions===0){invalid.push(key);continue;}
    executed.push({key,assertions,manifestAssertions});
   }catch(error){failed.push({key,error:String(error.message)});}
  }
  output[id]={status:invalid.length?'INVALID_TEST_REFERENCE':failed.length?'BLOCKED':missing.length?'MISSING_COVERAGE':'CLOSED',missing,invalid,failed,executed};
 }
 return {dataClass:'EXPECTED',nativeProofVerified:false,assertionAttempts,ids:output,closed:ids.every(id=>output[id].status==='CLOSED')};
}
function gate(registry){return evaluate(require('./requirements.cjs').required(),registry);}
module.exports={gate,evaluate};
