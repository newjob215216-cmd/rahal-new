'use strict';
const assert=require('node:assert/strict'),{execute}=require('./garage-source.cjs'),{service}=require('../contracts47/sequence-vectors.cjs'),{independentHash}=require('../contracts40/harness.cjs');
const cp=structuredClone;
function vector(name){
 const p=service('37'),sql='2026-10-09T09:00:00.000Z',now='2026-10-09T09:00:00.005Z';
 const i={ownerId:'owner',body:cp(p.i.parent.body),sqlNow:sql,applicationNow:now,baseline:{motorcycleConfigurationsTable:cp(p.i.parent.catalog),syncOwnerStateTable:[{ownerId:'owner',clearEpoch:2}]},bytes:['aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'],uuids:['11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333','44444444-4444-4444-8444-444444444444','55555555-5555-4555-8555-555555555555']};
 const expected={
  motorcycleConfigurationsTable:cp(p.i.parent.catalog),syncOwnerStateTable:[{ownerId:'owner',clearEpoch:2}],
  motorcycleIdentityReservationsTable:cp(p.a.parent.reservations),motorcyclesTable:cp(p.a.parent.motorcycles),motorcycleOwnershipsTable:cp(p.a.parent.ownerships),
  motorcycleMileageEventsTable:cp(p.a.mileage),motorcycleKnowledgeProfilesTable:cp(p.a.profiles),maintenanceRecordsTable:cp(p.a.maintenance),
  motorcycleProfileChangeEventsTable:[],
  syncEntitiesTable:cp(p.a.parent.Y),syncChangesTable:cp(p.a.parent.publications),syncOperationsTable:cp(p.a.receipts),
 };
 expected.motorcycleMileageEventsTable[0].recordedAt=now;expected.syncEntitiesTable[0].updatedAt=now;
 delete expected.syncChangesTable[0].cursor;
 const result=cp(p.a.result),wire=cp(p.a.wire);
 if(name==='caller-public'||name==='empty-public')i.body.rahalMotorcycleId=name==='empty-public'?'':'RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB';
 if(name==='absent-maintenance'){delete i.body.initialService;expected.maintenanceRecordsTable=[];i.uuids.pop();}
 if(name==='ownership-table-absent'){i.ownershipTableAbsent=true;i.uuids.shift();expected.motorcycleOwnershipsTable=[];}
 if(name==='receipt-free'){delete i.body.operationId;expected.maintenanceRecordsTable[0].completionOperationId=null;}
 if(name==='configuration-conflict'){
  const existing={...cp(expected.motorcycleKnowledgeProfilesTable[0]),id:'66666666-6666-4666-8666-666666666666',status:'VERIFIED',profileVersion:8,facts:{manual:'existing'}};
  i.baseline.motorcycleKnowledgeProfilesTable=[cp(existing)];expected.motorcycleKnowledgeProfilesTable=[existing];
 }
 if(name==='ownership-conflict'){
  // A UUID primary-key collision is reachable without an orphan ownership row.
  const other={...cp(expected.motorcyclesTable[0]),id:'other-bike',ownerId:'other-owner',rahalMotorcycleId:'RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'};
  i.baseline.motorcyclesTable=[cp(other)];expected.motorcyclesTable.unshift(other);
  const existing={...cp(expected.motorcycleOwnershipsTable[0]),motorcycleId:'other-bike',ownerId:'other-owner'};
  i.baseline.motorcycleOwnershipsTable=[cp(existing)];expected.motorcycleOwnershipsTable=[existing];
 }
 if(name==='reservation-collision'||name==='public-collision'){
  const existing={rahalMotorcycleId:'RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',createdAt:'2020-01-01T00:00:00.000Z'};
  i.bytes.unshift('bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb');
  if(name==='reservation-collision')i.baseline.motorcycleIdentityReservationsTable=[cp(existing)];
  else{
   existing.createdAt=sql;
   const other={...cp(expected.motorcyclesTable[0]),id:'other-bike',ownerId:'other-owner',rahalMotorcycleId:existing.rahalMotorcycleId};
   i.baseline.motorcyclesTable=[cp(other)];expected.motorcyclesTable.unshift(other);
  }
  expected.motorcycleIdentityReservationsTable.unshift(existing);
 }
 if(name==='duplicate-parent'){
  i.baseline.motorcyclesTable=cp(expected.motorcyclesTable);i.baseline.motorcycleOwnershipsTable=cp(expected.motorcycleOwnershipsTable);
  expected.motorcycleIdentityReservationsTable=[];expected.motorcycleMileageEventsTable=[];expected.maintenanceRecordsTable=[];expected.syncEntitiesTable=[];expected.syncChangesTable=[];
  const oldMaintenance={...cp(p.a.maintenance[0]),id:'77777777-7777-4777-8777-777777777777',completionOperationId:'old-operation'};
  i.baseline.maintenanceRecordsTable=[cp(oldMaintenance)];expected.maintenanceRecordsTable=[oldMaintenance];
  i.uuids=['44444444-4444-4444-8444-444444444444'];result.created=false;wire.status=200;
 }
 expected.syncOperationsTable[0].requestHash=independentHash({kind:'motorcycle-create',body:i.body});
 if(name==='receipt-free')expected.syncOperationsTable=[];
 if(name==='other-configuration'){
  i.body.configurationId='cfg-other';
  i.baseline.motorcycleConfigurationsTable.push({...cp(i.baseline.motorcycleConfigurationsTable[0]),id:'cfg-other'});
  expected.motorcycleConfigurationsTable=cp(i.baseline.motorcycleConfigurationsTable);
  function config(v){if(v&&typeof v==='object')for(const[k,x]of Object.entries(v)){if(k==='configurationId'&&x==='cfg')v[k]='cfg-other';else config(x);}}
  for(const x of [expected,result,wire])config(x);
  const old={...cp(expected.motorcycleKnowledgeProfilesTable[0]),configurationId:'cfg',id:'66666666-6666-4666-8666-666666666666'};
  i.baseline.motorcycleKnowledgeProfilesTable=[cp(old)];expected.motorcycleKnowledgeProfilesTable.unshift(old);
  expected.syncOperationsTable[0].requestHash=independentHash({kind:'motorcycle-create',body:i.body});
 }
 if(name==='reported-mileage'){
  i.body.currentMileage=12;
  function mileage(v){if(v&&typeof v==='object')for(const[k,x]of Object.entries(v)){if(k==='currentMileage')v[k]='12.000';else mileage(x);}}
  for(const x of [expected,result,wire])mileage(x);
  Object.assign(expected.motorcycleMileageEventsTable[0],{mileage:'12.0',source:'INITIAL_OWNER_REPORTED',operationHash:independentHash({motorcycleId:'bike',mileage:12,source:'INITIAL_OWNER_REPORTED'})});
  expected.maintenanceRecordsTable[0].completedMileage=12;
  expected.syncOperationsTable[0].requestHash=independentHash({kind:'motorcycle-create',body:i.body});
 }
 if(name==='generated-private'||name==='empty-private'){
  const id=name==='empty-private'?'':'22222222-2222-4222-8222-222222222222';
  if(name==='empty-private')i.body.id='';else{delete i.body.id;i.uuids.unshift(id);}
  function replace(v){if(v&&typeof v==='object')for(const[k,x]of Object.entries(v)){if(x==='bike')v[k]=id;else if(x==='motorcycle-create-mileage:bike')v[k]='motorcycle-create-mileage:'+id;else replace(x);}}
  for(const x of [expected,result,wire])replace(x);
  expected.motorcycleMileageEventsTable[0].operationHash=independentHash({motorcycleId:id,mileage:0,source:'INITIAL_OWNER_REPORTED'});
  expected.syncOperationsTable[0].requestHash=independentHash({kind:'motorcycle-create',body:i.body});
 }
 i.garageCapacity={ownedMotorcycles:(i.baseline.motorcyclesTable??[]).filter(r=>r.ownerId==='owner').length,purchasedGarageSlots:1};
 return {i,expected,result,wire};
}
async function run(){
 let assertions=0;const trace=[];
 for(const name of ['fresh','reported-mileage','caller-public','empty-public','generated-private','empty-private','absent-maintenance','ownership-table-absent','receipt-free','other-configuration','configuration-conflict','ownership-conflict','reservation-collision','public-collision','duplicate-parent']){
  const p=vector(name),observed=await execute(p.i);
  assert.equal(observed.error,null);assertions++;
  assert.deepEqual(observed.state,p.expected);assertions++;
  assert.deepEqual(observed.result,p.result);assertions++;
  assert.deepEqual(observed.wire,p.wire);assertions++;
  const expectedGenerated=name==='duplicate-parent'?[{kind:'uuid',value:'44444444-4444-4444-8444-444444444444'}]:[
   ...(name==='generated-private'?[{kind:'uuid',value:'22222222-2222-4222-8222-222222222222'}]:[]),
   ...(['reservation-collision','public-collision'].includes(name)?[{kind:'public-bytes',value:'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'}]:[]),
   {kind:'public-bytes',value:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'},
   ...['11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333','44444444-4444-4444-8444-444444444444',...(name==='absent-maintenance'?[]:['55555555-5555-4555-8555-555555555555'])].map(value=>({kind:'uuid',value}))];
  if(name==='ownership-table-absent')expectedGenerated.splice(1,1);
  assert.deepEqual(observed.generated,expectedGenerated);assertions++;
  for(const [table,rows]of Object.entries(p.expected))for(let index=0;index<rows.length;index++)for(const field of Object.keys(rows[index])){
   const bad=cp(p.expected);delete bad[table][index][field];assert.notDeepEqual(observed.state,bad);assertions++;
  }
  trace.push({cell:name,input:p.i,independentExpected:p.expected,expectedResult:p.result,expectedWire:p.wire,expectedError:null,expectedGenerated,observed});
 }
 for(const name of ['early-replay','late-replay','hash-conflict','mileage-conflict','late-publication-failure','exhaustion']){
  const p=vector('fresh');let expectedResult=null,expectedWire=null,error=null;
  if(name.includes('replay')||name==='hash-conflict'){
   const receipt=cp(p.expected.syncOperationsTable[0]);receipt.response.id='historical-bike';
   if(name==='hash-conflict')receipt.requestHash='different';
   p.i.baseline.syncOperationsTable=[cp(receipt)];p.i.isProbe=name==='early-replay';
   for(const key of Object.keys(p.expected))p.expected[key]=cp(p.i.baseline[key]??[]);
   if(name==='hash-conflict'){error='hash';expectedWire={status:409,body:{error:'Operation ID was already used with a different request',code:'IDEMPOTENCY_HASH_MISMATCH'}};}
   else{expectedResult={row:cp(receipt.response),created:false,replayed:true};expectedWire=cp(p.wire);expectedWire.status=200;expectedWire.body.id='historical-bike';expectedWire.body.odometerAuthority.scope.motorcycleId='historical-bike';}
  }else{
   if(name==='exhaustion'){
    p.i.bytes=Array(5).fill('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');p.i.baseline.motorcycleIdentityReservationsTable=cp(p.expected.motorcycleIdentityReservationsTable);
    for(const k of ['motorcyclesTable','motorcycleOwnershipsTable','motorcycleMileageEventsTable','motorcycleKnowledgeProfilesTable','maintenanceRecordsTable','syncEntitiesTable','syncChangesTable'])p.expected[k]=[];
    error='Unable to assign a permanent motorcycle identity';
   }else if(name==='mileage-conflict'){
    const other={...cp(p.expected.motorcyclesTable[0]),id:'other-bike',ownerId:'other-owner',rahalMotorcycleId:'RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'};
    p.i.baseline.motorcyclesTable=[cp(other)];p.expected.motorcyclesTable.unshift(other);
    const prior={...cp(p.expected.motorcycleMileageEventsTable[0]),motorcycleId:'other-bike',operationHash:'existing-conflicting-hash'};
    p.i.baseline.motorcycleMileageEventsTable=[cp(prior)];p.expected.motorcycleMileageEventsTable=[prior];error='Initial mileage event already exists with a conflicting operation';
    p.expected.motorcycleKnowledgeProfilesTable=[];p.expected.maintenanceRecordsTable=[];p.expected.syncEntitiesTable=[];p.expected.syncChangesTable=[];
   }else{p.i.failAt='syncChangesTable';error='CAPTURED_STATEMENT_FAILURE';p.expected.syncChangesTable=[];}
   p.expected.syncOperationsTable[0].response={};expectedWire={status:503,body:{error:'Storage unavailable'}};
   if(name==='exhaustion')expectedWire={status:409,body:{error:'Motorcycle ID is unavailable'}};
  }
  const observed=await execute(p.i);assert.deepEqual(observed.state,p.expected);assertions++;assert.deepEqual(observed.result,expectedResult);assertions++;assert.deepEqual(observed.wire,expectedWire);assertions++;assert.equal(observed.error,error);assertions++;
  const expectedGenerated=name.includes('replay')||name==='hash-conflict'?[]:name==='exhaustion'?Array.from({length:5},()=>({kind:'public-bytes',value:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'})):[
   {kind:'public-bytes',value:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'},
   ...(name==='mileage-conflict'?['11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333']:['11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333','44444444-4444-4444-8444-444444444444','55555555-5555-4555-8555-555555555555']).map(value=>({kind:'uuid',value}))];
  assert.deepEqual(observed.generated,expectedGenerated);assertions++;
  if(name.includes('replay')||name==='hash-conflict'){assert.deepEqual(observed.generated,[]);assertions++;}
  trace.push({cell:name,input:p.i,independentExpected:p.expected,expectedResult,expectedWire,expectedGenerated,expectedError:error,observed});
 }
 return {sourceCases:trace.length,assertions,trace,nativeProofVerified:false};
}
module.exports={run,vector};
if(require.main===module)run().then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
