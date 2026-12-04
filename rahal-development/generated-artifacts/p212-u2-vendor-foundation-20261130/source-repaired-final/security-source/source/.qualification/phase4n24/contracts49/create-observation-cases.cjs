'use strict';
const assert=require('node:assert/strict'),{execute}=require('./source-profile.cjs'),{independentHash}=require('../contracts40/harness.cjs');
function vector(known,configuration){
 const p=require('./identity-observation-cases.cjs').vector('ownership-insert');
 const id1='33333333-3333-4333-8333-333333333333',id2='44444444-4444-4444-8444-444444444444',now='2026-01-01T00:00:00.000Z';
 const data={manufacturer:'Honda',model:'CB',modelYear:2024,...(known?{currentMileage:123}:{})},exactIdentity={configurationId:configuration,identityType:'CATALOG'};
 const body={entityId:'private-bike',entityType:'motorcycle',operationId:'op',data:{...structuredClone(data),configurationId:configuration,variant:'standard',market:'EU'}},hash=independentHash(body);
 const value={...data,...exactIdentity,id:'private-bike',ownerId:'owner',garageAccessType:'OWNED',updatedAt:now,revision:1};
 const row={...value,rahalMotorcycleId:'RAHAL-MC-0123456789ABCDEF0123456789ABCDEF',currentMileage:known?'123.000':'0.000'};
 p.i.statements[2].result=[structuredClone(row)];p.a.statements[2].values={...value,rahalMotorcycleId:row.rahalMotorcycleId};p.a.result.row=structuredClone(row);
 const i={context:{data,exactIdentity,body,ownerId:'owner',garageAccessType:'OWNED',now,current:null,initialMileage:known?123:undefined,operationId:'op',bodyHash:hash,identity:structuredClone(body.data),state:null,ownerState:{clearEpoch:4}},uuids:configuration?[id1,id2]:[id1],returnedRows:[],failure:null,parent:p.i};
 const response={operationId:'op',entity:structuredClone(row),revision:1};
 const a={generated:configuration?[id1,id2]:[id1],parent:p.a,statements:[
  {method:'insert',table:'motorcycleMileageEventsTable',values:{id:id1,motorcycleId:'private-bike',ownerId:'owner',mileage:known?123:0,source:known?'INITIAL_OWNER_REPORTED':'UNKNOWN',provenance:'OWNER_REPORTED',operationId:'op',operationHash:hash,recordedAt:now},where:null,conflict:null},
  ...(configuration?[{method:'insert',table:'motorcycleKnowledgeProfilesTable',values:{id:id2,configurationId:configuration,status:'PENDING'},where:null,conflict:{nothing:{target:'motorcycleKnowledgeProfilesTable.configurationId'}}}]:[]),
  {method:'insert',table:'syncEntitiesTable',values:{ownerId:'owner',entityType:'motorcycle',entityId:'private-bike',revision:1,clearEpoch:4,deletedAt:null,payload:structuredClone(row),updatedAt:now},where:null,conflict:{target:['syncEntitiesTable.ownerId','syncEntitiesTable.entityType','syncEntitiesTable.entityId'],set:{revision:1,deletedAt:null,payload:structuredClone(row),updatedAt:now}}},
  {method:'insert',table:'syncChangesTable',values:{ownerId:'owner',entityType:'motorcycle',entityId:'private-bike',operation:'upsert',revision:1,payload:structuredClone(row)},where:null,conflict:null},
  {method:'update',table:'syncOperationsTable',values:{response:structuredClone(response)},where:{and:[{eq:['syncOperationsTable.ownerId','owner']},{eq:['syncOperationsTable.operationId','op']}]},conflict:null},
 ],result:response,error:null,committedEffects:'NOT ESTABLISHED',remainingUUIDs:0};
 return {i,a};
}
async function run(){
 let assertions=0;const trace=[];
 for(const known of [false,true])for(const configuration of ['configuration-a','configuration-b'])for(const failure of [null,'motorcycleMileageEventsTable','syncChangesTable']){
  const {i,a}=vector(known,configuration);i.failure=failure;
  if(failure){const n=a.statements.findIndex(s=>s.table===failure);a.statements=a.statements.slice(0,n+1);if(failure==='motorcycleMileageEventsTable'&&configuration){a.generated.pop();a.remainingUUIDs=1;}a.result=null;a.error='captured statement failure';}
  const observed=await execute(i);assert.deepEqual(observed,a);assertions++;
  for(const key of ['generated','parent','statements','result','remainingUUIDs']){const bad=structuredClone(a);bad[key]='fabricated';assert.notDeepEqual(observed,bad);assertions++;}
  trace.push({cell:`${known}/${configuration}/${failure}`,ids:['52','53'],source:'sync.ts:458–522 + motorcycleIdentity.ts:29–68',input:i,independentExpected:a,observed});
 }
 return {newCells:trace.length,assertions,trace,nativeProofVerified:false,closure:false};
}
module.exports={run};
if(require.main===module)run().then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
