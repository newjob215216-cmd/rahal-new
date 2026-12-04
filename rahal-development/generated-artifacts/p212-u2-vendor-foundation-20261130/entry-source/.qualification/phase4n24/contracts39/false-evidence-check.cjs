'use strict';
const assert=require('node:assert/strict');
const {preparation}=require('../proof-boundary.cjs');
const {validateMileageDecision}=require('./semantic-input.cjs');
let count=0;
function check(name,run){run();count++;console.log('PASS',name);}
check('synthetic boundary positive has no native promotion',()=>{
  const candidate={dataClass:'SYNTHETIC',observed:false};
  preparation(candidate);
  assert.deepEqual(candidate,{dataClass:'SYNTHETIC',observed:false});
});
for(const candidate of [
  {dataClass:'NATIVE',observed:true},
  {dataClass:'EXPECTED',observed:true},
  {dataClass:'EXPECTED',observed:false,nativeProofVerified:true},
  {dataClass:'EXPECTED',observed:false,evidenceSource:'retained'},
])check('native/retained promotion rejects '+JSON.stringify(candidate),()=>assert.throws(()=>preparation(candidate)));
const base={callback:'sync-mutate',inserted:true,previous:null,next:{syncStatus:'synced'},distanceKm:5};
for(const [key,value] of [
  ['pid',23456],['transactionId','123:456'],['nativeProofVerified',true],['generatedValue','fake'],
  ['publication',{id:'fake'}],['receipt',{operationId:'fake'}],['Y',{entityId:'fake'}],
  ['child',{id:'fake'}],['ownerId','other'],['operationId','other'],['epoch',99],
  ['motorcycleId','other'],['branch','invented'],['effects',[]],
])check('unlisted proof dimension rejected: '+key,()=>assert.throws(()=>validateMileageDecision({...base,[key]:value},true),/ROW_SCHEMA/));
for(const dimension of ['DOMAIN','PUBLICATION','RECEIPT','Y','CHILD ROW','IDENTITY/RESERVATION']){
  check('effect object cannot substitute for mileage decision: '+dimension,()=>assert.throws(()=>validateMileageDecision(base,{dimension,valid:true}),/MILEAGE_DECISION/));
}
check('wrong callback rejects',()=>assert.throws(()=>validateMileageDecision({...base,callback:'sync-clear'},true),/MILEAGE_CALLBACK/));
check('missing decision input rejects',()=>{const {inserted,...missing}=base;assert.throws(()=>validateMileageDecision(missing,true),/OWN_FIELD_REQUIRED/);});
check('duplicate dimension carrier rejects',()=>assert.throws(()=>validateMileageDecision({...base,effects:[{},{}]},true),/ROW_SCHEMA/));
console.log(`COMPLETE: ${count} local false-evidence controls; not the complete five-callback attack suite`);
