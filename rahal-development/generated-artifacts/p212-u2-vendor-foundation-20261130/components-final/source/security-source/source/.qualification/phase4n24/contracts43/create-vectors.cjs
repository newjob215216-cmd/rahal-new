'use strict';
const v=require('./vectors.cjs');
const {independentHash}=require('../contracts40/harness.cjs');
const {T,S,copy}=v;
const publicId='RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB';
const ids={ownership:'33333333-3333-4333-8333-333333333333',mileage:'44444444-4444-4444-8444-444444444444',profile:'55555555-5555-4555-8555-555555555555'};
function pair(kind='absent-mileage'){
 const i=v.input('motorcycle'),a=v.candidate('CREATE'),cmd=v.command('motorcycle');
 i.bike=null;i.garage.bikes=[];i.garage.includedExists=false;
 i.command.data={configurationId:'config',manufacturer:'Honda',model:'CB',modelYear:2024,variant:'standard',market:'EU'};
 cmd.data={configurationId:'config',manufacturer:'Honda',model:'CB',modelYear:2024,variant:'standard',market:'EU'};
 if(kind==='present-mileage'){i.command.data.currentMileage=12.25;cmd.data.currentMileage=12.25;}
 if(kind==='zero-mileage'){i.command.data.currentMileage=0;cmd.data.currentMileage=0;}
 if(kind==='engine-language'){i.command.data.engineSize='aftermarket';i.command.data.language='ar';cmd.data.engineSize='aftermarket';cmd.data.language='ar';}
 i.baseline.catalog=[{id:'config',supported:true,manufacturer:'Honda',model:'CB',modelYear:2024,variant:'standard',market:'EU',language:'en',engineSize:'500'}];
 i.baseline.attempts=[{publicId,origin:'EXPECTED_SERVER_GENERATION',operationId:'op',reservation:'INSERTED',insert:'INSERTED',existing:null,ownershipInserted:true}];
 for(const [key,value]of Object.entries(ids))i.captures.ids[key]={value,operationId:'op',origin:'EXPECTED_SERVER_GENERATION'};
 const row=JSON.parse('{"id":"bike","ownerId":"owner","manufacturer":"Honda","model":"CB","modelYear":2024,"configurationId":"config","identityType":"CATALOG","engineSize":null,"currentMileage":"0.000","nickname":null,"color":null,"description":null,"plateNumber":null,"vin":null,"imageUrl":null,"status":"ready","createdAt":"2026-10-08T09:59:59.000Z","updatedAt":"2026-10-08T10:00:00.000Z","revision":1,"garageAccessType":"OWNED","deletedAt":null,"purgeAt":null,"rahalMotorcycleId":"RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB"}');
 if(kind==='present-mileage')row.currentMileage='12.250';
 if(kind==='engine-language')row.engineSize='aftermarket';
 a.effects.entitlement=[{id:'billing-entitlement:owner:included_garage',userId:'owner',kind:'included_garage',sourceType:'SYSTEM',sourceId:'owner',quantity:1,status:'ACTIVE',validUntil:null,updatedAt:T}];
 a.effects.generated=[{key:'public:0',value:publicId},{key:'ownership',value:ids.ownership},{key:'mileage',value:ids.mileage},{key:'profile',value:ids.profile}];
 a.effects.domain=[
  {table:'motorcycle_identity_reservations',operation:'INSERT',before:null,after:{rahalMotorcycleId:publicId,createdAt:S}},
  {table:'motorcycles',operation:'INSERT',before:null,after:copy(row)},
  {table:'motorcycle_ownerships',operation:'INSERT',before:null,after:{id:ids.ownership,motorcycleId:'bike',ownerId:'owner',status:'CURRENT',startedAt:S,endedAt:null,createdAt:S,updatedAt:S}},
  {table:'motorcycle_mileage_events',operation:'INSERT',before:null,after:{id:ids.mileage,motorcycleId:'bike',ownerId:'owner',mileage:kind==='present-mileage'?'12.3':'0.0',source:['present-mileage','zero-mileage'].includes(kind)?'INITIAL_OWNER_REPORTED':'UNKNOWN',provenance:'OWNER_REPORTED',evidenceId:null,originEventId:null,operationId:'op',operationHash:independentHash(cmd),recordedAt:T,createdAt:S}},
  {table:'motorcycle_knowledge_profiles',operation:'INSERT',before:null,after:{id:ids.profile,configurationId:'config',status:'PENDING',profileVersion:1,verifiedAt:null,facts:{},createdAt:S,updatedAt:S}}];
 v.publication(a,'motorcycle',row,1);v.receipt(a,cmd,{operationId:'op',entity:copy(row),revision:1});
 if(kind==='profile-exists'){i.baseline.profileExists=true;a.effects.domain.pop();}
 if(kind==='entitlement-exists'){i.garage.includedExists=true;a.effects.entitlement=[];}
 if(kind==='ownership-conflict'){i.baseline.attempts[0].ownershipInserted=false;a.effects.domain.splice(2,1);}
 if(kind==='retry'){
  i.baseline.attempts.unshift({publicId:'RAHAL-MC-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',origin:'EXPECTED_SERVER_GENERATION',operationId:'op',reservation:'CONFLICT',insert:null,existing:null,ownershipInserted:false});
  a.effects.generated[0].key='public:1';a.effects.generated.unshift({key:'public:0',value:'RAHAL-MC-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC'});
 }
 if(kind==='exhaustion'){
  i.baseline.attempts=Array.from({length:5},(_,n)=>({publicId:'RAHAL-MC-'+String(n).repeat(32),origin:'EXPECTED_SERVER_GENERATION',operationId:'op',reservation:'CONFLICT',insert:null,existing:null,ownershipInserted:false}));
  return {i,a:v.reject('IDENTITY_EXHAUSTED'),category:'negative'};
 }
 return {i,a,category:'positive'};
}
module.exports={pair};
