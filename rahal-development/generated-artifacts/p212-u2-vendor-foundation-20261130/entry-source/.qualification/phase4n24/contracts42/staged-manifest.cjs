'use strict';
const c=require('../rows/core.cjs');
const {validateChildManifest}=require('../contracts40/child-manifest.cjs');
const {definition,parameterText}=require('../contracts40/child-rows.cjs');
const {validate:validateClaim}=require('./claim-row.cjs');
function nulEncodingFailure(i){
 if(i.body.operation==='delete')return false;
 const d=definition(i.body.entityType),data=i.body.data;
 if(!data||typeof data!=='object'||Array.isArray(data))return false;
 const writable=d.writable??Object.keys(d.fields).filter(k=>k!=='createdAt');
 return writable.some(k=>d.fields[k]==='text'&&data[k]!=null&&parameterText(data[k]).includes('\0'));
}
function ordinary(input,actual){
 validateClaim(input.claimSelected);
 validateClaim(input.claimAtConsume);
 let result;
 try{result=validateChildManifest(input,actual);}
 catch(error){
  // BRANCH is reached only after the retained scope, authority, attachment,
  // projection and reference checks. Do not supersede an earlier denial.
  if(!error.message.startsWith('BRANCH\n')||error.actual!=='ROLLBACK'||!['INSERT','UPDATE'].includes(error.expected)||!nulEncodingFailure(input))throw error;
  c.assert.equal(actual.error,'STORAGE_CONSTRAINT');c.assert.equal(actual.claimOutcome,'ROLLED_BACK');
  for(const key of ['classification','child','claim','Y','publication','receipt','ownerStateEffect','receiptClaim'])c.assert.equal(actual[key],null);
  return {dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'STORAGE_CONSTRAINT'};
 }
 if(result.outcome!=='ROLLBACK')c.assert(!nulEncodingFailure(input),'PERSISTED_TEXT_NUL_FORBIDDEN');
 return result;
}
// Minimal qualification extension: the retained manifest has no input slot
// for a failure after a successful child write. It remains the single row,
// Y, publication and receipt validator; no parallel row calculator is added.
function validate(input,actual){
 if(!Object.hasOwn(input,'execution'))return ordinary(input,actual);
 c.exact(input,['command','execution']);
 c.exact(input.execution,['dataClass','observed','failureAt','termination']);
 c.assert.equal(input.execution.dataClass,'EXPECTED');c.assert.equal(input.execution.observed,false);
 c.exact(actual,['plan','events','final','dataClass','observed']);
 c.assert.equal(actual.dataClass,'EXPECTED');c.assert.equal(actual.observed,false);
 const result=ordinary(input.command,actual.plan);
 c.assert.notEqual(result.outcome,'ROLLBACK','STAGED_PLAN_MUST_BE_VALID');
 const {failureAt,termination}=input.execution;
 c.assert([null,'before-consume','domain','Y','publication','receipt'].includes(failureAt),'FAILURE_SITE');
 c.assert(['COMMIT_CONFIRMED','ROLLBACK_CONFIRMED','TERMINATION_UNPROVEN'].includes(termination),'TERMINATION');
 const events=['CLAIM_AVAILABLE','CLAIMED'];
 if(failureAt!=='before-consume'){
  c.assert(['CONSUMED','NO_MATCH_AT_UPDATE'].includes(actual.plan.claimOutcome),'ATTACHMENT_PLAN');
  events.push(actual.plan.claimOutcome==='CONSUMED'?'CONSUMED':'CONSUMPTION_NOT_ESTABLISHED');
 }
 if(failureAt===null||['Y','publication','receipt'].includes(failureAt))events.push('DOMAIN_WRITTEN');
 if(failureAt===null||['publication','receipt'].includes(failureAt))events.push('Y_WRITTEN');
 if(failureAt===null||failureAt==='receipt')events.push('PUBLICATION_WRITTEN');
 if(failureAt===null)events.push('RECEIPT_WRITTEN');
 if(failureAt!==null){
  events.push(actual.plan.claimOutcome==='CONSUMED'&&failureAt!=='before-consume'?'FAILED_AFTER_CONSUMPTION':'FAILED_BEFORE_CONSUMPTION');
  c.assert.notEqual(termination,'COMMIT_CONFIRMED','FAILED_CALLBACK_CANNOT_PROVE_COMMIT');
  if(termination==='ROLLBACK_CONFIRMED')events.push('ROLLED_BACK');
 }else{
  c.assert.notEqual(termination,'ROLLBACK_CONFIRMED','RETURNED_CALLBACK_DOES_NOT_SELECT_ROLLBACK');
  if(termination==='COMMIT_CONFIRMED')events.push('APPLIED');
 }
 c.assert.deepEqual(actual.events,events,'LIFECYCLE_SEQUENCE');
 const expected=termination==='ROLLBACK_CONFIRMED'?{status:'ROLLED_BACK',effects:[]}:
  termination==='TERMINATION_UNPROVEN'?{status:'UNPROVEN',effects:null}:
   {status:'APPLIED',effects:actual.plan};
 c.assert.deepEqual(actual.final,expected,'FINAL_OBSERVABLE_STATE');
 return {dataClass:'EXPECTED',nativeProofVerified:false,outcome:expected.status};
}
module.exports={validate};
