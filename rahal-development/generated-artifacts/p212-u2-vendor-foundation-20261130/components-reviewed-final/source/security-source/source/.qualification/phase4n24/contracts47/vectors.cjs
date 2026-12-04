'use strict';
const {independentHash}=require('../contracts40/harness.cjs');
function vector(id){
 const i={id,ownerId:'owner',operationId:'op'},a={id,dataClass:'EXPECTED',nativeProofVerified:false,ownerId:'owner',operationId:'op',effects:[],response:null,termination:'NOT_ESTABLISHED'};
 if(id==='36'){
  Object.assign(i,{row:{id:'bike',ownerId:'owner'},privateId:'bike',body:{currentMileage:12.34},created:true,insertReturned:true,generatedId:'11111111-1111-4111-8111-111111111111',recordedAt:'2026-10-09T10:00:00.000Z'});
  a.effects=[{table:'motorcycle_mileage_events',row:{id:'11111111-1111-4111-8111-111111111111',motorcycleId:'bike',ownerId:'owner',mileage:'12.3',source:'INITIAL_OWNER_REPORTED',provenance:'OWNER_REPORTED',operationId:'motorcycle-create-mileage:bike',operationHash:independentHash({motorcycleId:'bike',mileage:12.34,source:'INITIAL_OWNER_REPORTED'}),recordedAt:'2026-10-09T10:00:00.000Z'}}];a.response={id:'bike',ownerId:'owner'};
 }
 if(id==='37'){i.created=false;i.body={initialService:{performedWork:'ignored duplicate'}};a.response={maintenance:null};}
 if(id==='38'){Object.assign(i,{row:{id:'bike',configurationId:'cfg'},generatedId:'22222222-2222-4222-8222-222222222222',conflict:false});a.effects=[{table:'motorcycle_knowledge_profiles',values:{id:'22222222-2222-4222-8222-222222222222',configurationId:'cfg',status:'PENDING'}}];a.response={id:'bike',configurationId:'cfg'};}
 if(id==='39'){i.entitlement={ownerId:'owner',grantSource:'INCLUDED',id:'entitlement'};a.response={entitlement:{ownerId:'owner',grantSource:'INCLUDED',id:'entitlement'}};}
 if(id==='40'){Object.assign(i,{row:{id:'bike',revision:1},privateId:'bike',created:false,receiptId:'motorcycle-create:op'});a.effects=[{table:'sync_operations',key:{ownerId:'owner',operationId:'motorcycle-create:op'},response:{id:'bike',revision:1}}];a.response={row:{id:'bike',revision:1},created:false,replayed:false};}
 if(id==='41'){i.body={operationId:'op',configurationId:'cfg'};i.prior={ownerId:'owner',operationId:'motorcycle-create:op',requestHash:independentHash({kind:'motorcycle-create',body:{operationId:'op',configurationId:'cfg'}}),response:{id:'bike',ownerId:'historical'}};a.response={row:{id:'bike',ownerId:'historical'},created:false,replayed:true};}
 if(id==='42'){
  Object.assign(i,{body:{id:'ride',startedAt:new Date('2026-10-09T08:00:00Z'),endedAt:'2026-10-09T09:00:00.123456Z',clientRequestId:'client',route:[null,{latitude:1,longitude:2,extraTelemetry:{sensor:4}}]},motorcycleId:'bike',generatedId:'unused'});
  return {i,a:{id,dataClass:'EXPECTED',nativeProofVerified:false,prepared:{id:'ride',motorcycleId:'bike',startedAt:new Date('2026-10-09T08:00:00Z'),endedAt:'2026-10-09T09:00:00.123456Z',clientRequestId:'client',route:[null,{latitude:1,longitude:2,extraTelemetry:{sensor:4}}]},operationId:null}};
 }
 return {i,a};
}
module.exports={vector};
