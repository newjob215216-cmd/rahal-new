'use strict';
const assert=require('node:assert/strict'),{execute}=require('./garage-source.cjs'),{vector}=require('../contracts49/profile-observation-cases.cjs'),{independentHash}=require('../contracts40/harness.cjs'),{present}=require('../contracts44/presentation.cjs');
async function run(){
 const trace=[];let assertions=0;
 for(const kind of ['single','multi','same','null-empty','reason','description','plateNumber','vin','all-fields','prior-high','legacy-receipt']){
  const p=vector(['description','plateNumber','vin','all-fields'].includes(kind)?'same':kind);
  if(['description','plateNumber','vin','all-fields'].includes(kind)){
   const names=kind==='all-fields'?['nickname','color','description','plateNumber','vin']:[kind];
   const values={nickname:'new name',color:'blue',description:'new description',plateNumber:'PLATE',vin:'VIN'};
   p.i.context.data={};p.i.context.identity={};p.i.uuids=[];
   const rows=[];
   names.forEach((field,index)=>{
    const id=`${index+1}1111111-1111-4111-8111-111111111111`;p.i.uuids.push(id);
    p.i.context.data[field]=values[field];p.i.context.identity[field]=values[field];p.i.returnedRows[0][field]=values[field];
    rows.push({id,motorcycleId:'bike',ownerId:'owner',actorId:'owner',fieldName:field,beforeValue:p.i.context.current[field]??null,afterValue:values[field],reason:null,revision:11});
   });
   p.i.context.body.data=structuredClone(p.i.context.data);
   p.a.statements.splice(1,0,{table:'motorcycleProfileChangeEventsTable',values:rows});
   p.a.result.entity=structuredClone(p.i.returnedRows[0]);
  }
  p.i.context.bodyHash=independentHash(p.i.context.body);
  const i={ownerId:'owner',body:p.i.context.body,sqlNow:'2026-10-09T00:00:00.000Z',applicationNow:p.i.context.now,profile:p.i.context,uuids:p.i.uuids,bytes:[],baseline:{motorcyclesTable:[p.i.context.current]}};
  const row=p.i.returnedRows[0],response={operationId:'op',entity:structuredClone(row),revision:11};
  const audit=(p.a.statements.find(s=>s.table==='motorcycleProfileChangeEventsTable')?.values??[]).map(r=>({...r,createdAt:i.sqlNow}));
  const expected={motorcyclesTable:[row],motorcycleProfileChangeEventsTable:audit,syncEntitiesTable:[{ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:11,clearEpoch:4,deletedAt:null,payload:row,updatedAt:i.applicationNow}],syncChangesTable:[{ownerId:'owner',entityType:'motorcycle',entityId:'bike',operation:'upsert',revision:11,payload:row,createdAt:i.sqlNow}],syncOperationsTable:[{ownerId:'owner',operationId:'op',requestHash:p.i.context.bodyHash,response,status:'applied',createdAt:i.sqlNow}]};
  if(kind==='prior-high'){
   i.profile.body.expectedRevision=20;i.profile.bodyHash=independentHash(i.profile.body);
   expected.syncOperationsTable[0].requestHash=i.profile.bodyHash;
   i.profile.state={revision:20,clearEpoch:2};
   i.baseline.syncEntitiesTable=[{...structuredClone(expected.syncEntitiesTable[0]),revision:20,clearEpoch:2,payload:structuredClone(i.profile.current)}];
   expected.syncEntitiesTable[0].revision=21;expected.syncEntitiesTable[0].clearEpoch=2;
   expected.syncChangesTable[0].revision=21;response.revision=21;
  }
  if(kind==='legacy-receipt'){i.operationHashColumn=true;expected.syncOperationsTable[0].operationHash=i.profile.bodyHash;}
  for(const failure of [null,'syncOperationsTable']){
   // Fault is injected at the query-builder update; the raw-SQL claim is distinct.
   i.failAt=failure;
   const observed=await execute(i);
   const expectedState=structuredClone(expected);if(failure)expectedState.syncOperationsTable[0].response={};
   assert.equal(observed.error,failure?'CAPTURED_STATEMENT_FAILURE':null);assertions++;
   for(const [table,rows]of Object.entries(expectedState)){assert.deepEqual(observed.state[table],rows);assertions++;}
   assert.deepEqual(observed.result,failure?null:response);assertions++;
   const expectedWire=failure?{status:503,body:{error:'Storage unavailable'}}:present('sync-mutate',i.body,response);assert.deepEqual(observed.wire,expectedWire);assertions++;
   assert.deepEqual(observed.generated,p.i.uuids.map(value=>({kind:'uuid',value})));assertions++;
   trace.push({cell:kind+'/'+(failure?'late-failure':'success'),input:structuredClone(i),independentExpected:expectedState,expectedResult:failure?null:response,expectedWire,expectedError:failure?'CAPTURED_STATEMENT_FAILURE':null,expectedGenerated:p.i.uuids.map(value=>({kind:'uuid',value})),observed});
   if(failure)continue;
   const replayInput=structuredClone(i);replayInput.baseline.syncOperationsTable=structuredClone(expected.syncOperationsTable);replayInput.uuids=[];
   const replay=await execute(replayInput);
   assert.deepEqual(replay.result,response);assertions++;assert.deepEqual(replay.wire,expectedWire);assertions++;assert.deepEqual(replay.generated,[]);assertions++;
   assert.deepEqual(replay.state.motorcycleProfileChangeEventsTable,[]);assertions++;assert.deepEqual(replay.state.motorcyclesTable,i.baseline.motorcyclesTable);assertions++;
   trace.push({cell:kind+'/replay',input:replayInput,independentExpected:{motorcyclesTable:i.baseline.motorcyclesTable,motorcycleProfileChangeEventsTable:[],syncOperationsTable:expected.syncOperationsTable,syncEntitiesTable:i.baseline.syncEntitiesTable??[],syncChangesTable:[]},expectedResult:response,expectedWire,expectedError:null,expectedGenerated:[],observed:replay});
  }
 }
 return {sourceCases:trace.length,assertions,trace,nativeProofVerified:false};
}
module.exports={run};if(require.main===module)run().then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
