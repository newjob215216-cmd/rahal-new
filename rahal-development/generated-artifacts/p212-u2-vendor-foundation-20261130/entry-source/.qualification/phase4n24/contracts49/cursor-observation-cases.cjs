'use strict';
const assert=require('node:assert/strict'),{execute}=require('./source-profile.cjs');
async function run(){
 const trace=[];let assertions=0;
 for(const cursor of [41,10007]){
  const {i,a}=require('./profile-observation-cases.cjs').vector('multi');
  i.cursorCapture=cursor;i.publicationCreatedAt='2026-10-08T09:59:59.000Z';
  const row=a.statements.find(s=>s.table==='syncChangesTable').values;
  a.publicationRows=[{...structuredClone(row),cursor,createdAt:'2026-10-08T09:59:59.000Z'}];
  const observed=await execute(i);assert.deepEqual(observed,a);assertions++;
  for(const wrong of ['bike','op','11111111-1111-4111-8111-111111111111',cursor+1,null]){
   const bad=structuredClone(a);bad.publicationRows[0].cursor=wrong;assert.notDeepEqual(observed,bad);assertions++;
  }
  const bad=structuredClone(a);bad.result.cursor=cursor;assert.notDeepEqual(observed,bad);assertions++;
  trace.push({cell:'sync-mutate/cursor/'+cursor,id:'56',source:'sync.ts:458–522; rahal.ts:274–283',input:i,independentExpected:a,observed});
 }
 return {newCells:trace.length,assertions,trace,nativeProofVerified:false,closure:false,remainingCallbacks:['sync-clear','raw-ride','motorcycle-create','legacy-ride-create'],cursorOrigin:'SCRIPTED_DATABASE_DEFAULT_NOT_NATIVE_ISSUANCE'};
}
module.exports={run};
