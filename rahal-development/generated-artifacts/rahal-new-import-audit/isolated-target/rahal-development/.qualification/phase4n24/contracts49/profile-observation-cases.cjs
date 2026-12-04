'use strict';
const assert=require('node:assert/strict'),{execute}=require('./source-profile.cjs');
const {profileCase,T}=require('../contracts43/vectors.cjs');
function vector(kind){
 const p=profileCase(kind),e=p.a.effects,row=e.domain[0].after,cmd=p.i.command,identity=cmd.data;
 const data=Object.fromEntries(Object.entries(identity).filter(([k])=>['nickname','color','description','plateNumber','vin'].includes(k)));
 const i={context:{data,exactIdentity:{},body:cmd,ownerId:'owner',garageAccessType:'OWNED',now:T,current:p.i.bike,initialMileage:undefined,operationId:'op',bodyHash:'unused-in-profile',identity,state:null,ownerState:{clearEpoch:4}},uuids:e.audit.map(r=>r.id),returnedRows:[structuredClone(row)],failure:null};
 const y={ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:11,clearEpoch:4,deletedAt:null,payload:structuredClone(row),updatedAt:T};
 const response={operationId:'op',entity:structuredClone(row),revision:11};
 const audit=e.audit.map(({createdAt,...r})=>r);
 const a={generated:audit.map(r=>r.id),statements:[
  {method:'update',table:'motorcyclesTable',values:{...data,id:'bike',ownerId:'owner',garageAccessType:'OWNED',updatedAt:T,revision:11},where:{and:[{eq:['motorcyclesTable.id','bike']},{eq:['motorcyclesTable.ownerId','owner']}]},conflict:null},
  ...(audit.length?[{method:'insert',table:'motorcycleProfileChangeEventsTable',values:audit,where:null,conflict:null}]:[]),
  {method:'insert',table:'syncEntitiesTable',values:y,where:null,conflict:{target:['syncEntitiesTable.ownerId','syncEntitiesTable.entityType','syncEntitiesTable.entityId'],set:{revision:11,deletedAt:null,payload:structuredClone(row),updatedAt:T}}},
  {method:'insert',table:'syncChangesTable',values:{ownerId:'owner',entityType:'motorcycle',entityId:'bike',operation:'upsert',revision:11,payload:structuredClone(row)},where:null,conflict:null},
  {method:'update',table:'syncOperationsTable',values:{response:structuredClone(response)},where:{and:[{eq:['syncOperationsTable.ownerId','owner']},{eq:['syncOperationsTable.operationId','op']}]},conflict:null},
 ],result:response,error:null,committedEffects:'NOT ESTABLISHED',remainingUUIDs:0};
 return {i,a};
}
async function run(){
 const trace=[];let assertions=0;
 for(const kind of ['single','multi','null-empty','same','reason'])for(const failure of [null,'motorcycleProfileChangeEventsTable','syncEntitiesTable','syncChangesTable','syncOperationsTable']){
  const {i,a}=vector(kind);if(failure&&!a.statements.some(s=>s.table===failure))continue;i.failure=failure;
  if(failure){const n=a.statements.findIndex(s=>s.table===failure);a.statements=a.statements.slice(0,n+1);a.result=null;a.error='captured statement failure';}
  const observed=await execute(i);assert.deepEqual(observed,a);assertions++;
  for(const key of ['generated','statements','result','remainingUUIDs','committedEffects']){const bad=structuredClone(a);bad[key]='fabricated';assert.notDeepEqual(observed,bad);assertions++;}
  trace.push({cell:kind+'/'+(failure??'success'),id:'55',source:'sync.ts:458–522',input:i,independentExpected:a,observed});
 }
 return {newCells:trace.length,assertions,trace,nativeProofVerified:false,closure:false};
}
module.exports={run,vector};
if(require.main===module)run().then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
