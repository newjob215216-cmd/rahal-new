'use strict';
// Independently authored input and expected literals. No manifest/projector
// import. Formatting helpers below consume expectation literals, never inputs.
const {independentHash}=require('../contracts40/harness.cjs');
const copy=v=>JSON.parse(JSON.stringify(v));
const T='2026-10-08T10:00:00.000Z',S='2026-10-08T09:59:59.000Z',O='2026-01-01T00:00:00.000Z';
const bikeJSON='{"id":"bike","ownerId":"owner","manufacturer":"Honda","model":"CB","modelYear":2024,"configurationId":"config","identityType":"CATALOG","engineSize":"500","currentMileage":"100.000","nickname":null,"color":null,"description":null,"plateNumber":null,"vin":null,"imageUrl":null,"rahalMotorcycleId":"RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA","status":"ready","createdAt":"2026-01-01T00:00:00.000Z","updatedAt":"2026-01-01T00:00:00.000Z","revision":10,"garageAccessType":"OWNED","deletedAt":null,"purgeAt":null}';
const rideJSON='{"id":"ride","motorcycleId":"bike","startedAt":"2026-10-08T08:00:00.000Z","endedAt":null,"distanceKm":"4.000","durationSeconds":60,"averageSpeedKmh":null,"maxSpeedKmh":null,"route":[],"startLocation":null,"endLocation":null,"syncStatus":"synced","clientRequestId":"stable","createdAt":"2026-10-08T09:59:59.000Z","deletedAt":null,"purgeAt":null}';
function input(type='ride'){
 return {callback:'sync-mutate',ownerId:'owner',clearEpoch:4,
  command:{operationId:'op',entityType:type,entityId:type==='ride'?'ride':'bike',motorcycleId:'bike',operation:'upsert',clearEpoch:4,data:type==='ride'?{startedAt:'2026-10-08T08:00:00.000Z',distanceKm:4,durationSeconds:60,route:[],clientRequestId:'stable'}:{nickname:'Tourer'}},
  bike:JSON.parse(bikeJSON),prior:null,
  garage:{bikes:[{id:'bike',ownerId:'owner',deletedAt:null,createdAt:O,updatedAt:O,garageAccessType:'OWNED'}],entitlements:[],subscriptions:[],includedExists:true},
  captures:{dataClass:'EXPECTED',observed:false,origin:'EXPECTED_SERVER_CAPTURE',operationId:'op',now:T,sqlNow:S,cursors:[41,42],ids:{}},
  baseline:type==='ride'?{child:null,duplicate:null,sessions:[],collision:false,motorcyclePrior:null}:{configuration:{variant:'standard',market:'EU'},catalog:[],privacy:{passport:[],sale:[],transfer:[],evidence:[]},profileExists:false,attempts:[],existingPrivate:null}};
}
function command(type='ride'){
 // Authored a second time instead of hashing the mutable input command.
 return type==='ride'?{operationId:'op',entityType:'ride',entityId:'ride',motorcycleId:'bike',operation:'upsert',clearEpoch:4,data:{startedAt:'2026-10-08T08:00:00.000Z',distanceKm:4,durationSeconds:60,route:[],clientRequestId:'stable'}}:
  {operationId:'op',entityType:'motorcycle',entityId:'bike',motorcycleId:'bike',operation:'upsert',clearEpoch:4,data:{nickname:'Tourer'}};
}
function candidate(branch){
 return {dataClass:'EXPECTED',nativeProofVerified:false,callback:'sync-mutate',ownerId:'owner',operationId:'op',clearEpoch:4,branch,
  effects:{classification:[],entitlement:[],domain:[],Y:[],publication:[],receipt:[],audit:[],privacy:[],generated:[]},response:null,error:null};
}
function prior(type='ride',revision=2){
 return {ownerId:'owner',entityType:type,entityId:type==='ride'?'ride':'bike',revision,clearEpoch:2,deletedAt:null,payload:{old:true},updatedAt:O};
}
function publication(a,type,row,revision,old=null,del=false,cursor=41){
 a.effects.Y.push({before:copy(old),after:{ownerId:'owner',entityType:type,entityId:type==='ride'?'ride':'bike',revision,clearEpoch:old?2:4,deletedAt:del?T:null,payload:copy(row),updatedAt:T}});
 a.effects.publication.push({ownerId:'owner',entityType:type,entityId:type==='ride'?'ride':'bike',operation:del?'delete':'upsert',revision,payload:copy(row),cursor,createdAt:S});
}
function receipt(a,cmd,response){
 a.response=copy(response);
 a.effects.receipt=[{ownerId:'owner',operationId:'op',requestHash:independentHash(cmd),response:copy(response)}];
}
function reject(code){const a=candidate('REJECTED');a.error=code;return a;}
function rideCase(kind){
 const i=input(),cmd=command(),a=candidate('INSERT');
 let old=null,row=JSON.parse(rideJSON),revision=1,mileage=true;
 if(['update-finalize','update-finalized','delete','absent-delete'].includes(kind)){
  i.command.expectedRevision=2;cmd.expectedRevision=2;i.prior=prior();
  revision=3;
  if(kind!=='absent-delete'){
   i.baseline.child=JSON.parse(rideJSON);old=JSON.parse(rideJSON);
   if(kind==='update-finalize'){i.baseline.child.syncStatus='active';old.syncStatus='active';i.command.data.syncStatus='synced';cmd.data.syncStatus='synced';}
  }
  if(kind.includes('delete')){i.command.operation='delete';cmd.operation='delete';a.branch=kind==='delete'?'DELETE':'NO-OP';mileage=false;if(!old)row={id:'ride',motorcycleId:'bike'};}
  else {a.branch='UPDATE';mileage=kind==='update-finalize';}
 }
 if(kind==='active'){i.command.data.syncStatus='active';cmd.data.syncStatus='active';row.syncStatus='active';mileage=false;}
 if(kind==='zero'){i.command.data.distanceKm=0;cmd.data.distanceKm=0;row.distanceKm='0.000';mileage=false;}
 a.effects.domain.push({table:'rides',operation:a.branch,before:copy(old),after:a.branch==='DELETE'||a.branch==='NO-OP'?null:copy(row)});
 if(mileage){
  const before=JSON.parse(bikeJSON),after=JSON.parse(bikeJSON);
  after.currentMileage='104.000';after.revision=11;after.updatedAt=S;
  a.effects.domain.push({table:'motorcycles',operation:'UPDATE',before,after:copy(after)});
  publication(a,'motorcycle',after,11);
 }
 publication(a,'ride',row,revision,revision===3?prior():null,kind.includes('delete'),mileage?42:41);
 const response={operationId:'op',entity:copy(row),revision};if(mileage)response.motorcycleRevision=11;
 receipt(a,cmd,response);
 return {i,a,category:'positive'};
}
function stateCase(kind){
 const pair=rideCase(kind==='delete'?'delete':kind==='existing'?'update-finalized':'active');
 const {i}=pair;
 if(kind==='fallback'){delete i.command.data.clientRequestId;i.baseline.sessions=[{ownerId:'owner',clientRideId:'ride'}];}
 else i.baseline.sessions=[{ownerId:kind==='foreign-owner'?'other':'owner',clientRideId:kind==='different-key'?'else':'stable'}];
 if(['claimed','fallback'].includes(kind))pair.a=reject('RIDE_STATE_CONFLICT');
 return pair;
}
function duplicateCase(kind){
 const i=input(),cmd=command(),a=candidate('SEMANTIC_DUPLICATE');
 i.baseline.duplicate=JSON.parse(rideJSON);i.baseline.duplicate.id='existing';
 const row=JSON.parse(rideJSON);row.id='existing';
 if(kind==='numeric'){i.command.data.distanceKm='4.04';cmd.data.distanceKm='4.04';}
 if(kind==='date'){i.command.data.startedAt='2026-10-08T10:00:00+02:00';cmd.data.startedAt='2026-10-08T10:00:00+02:00';}
 if(kind==='prior'){i.prior=prior();i.command.expectedRevision=2;cmd.expectedRevision=2;}
 if(kind==='mismatch'){i.command.data.distanceKm=5;return {i,a:reject('IDEMPOTENCY_HASH_MISMATCH'),category:'negative'};}
 receipt(a,cmd,{operationId:'op',entity:row,revision:kind==='prior'?2:1,motorcycleRevision:10});
 return {i,a,category:'positive'};
}
function profileCase(kind){
 const i=input('motorcycle'),cmd=command('motorcycle'),a=candidate('PROFILE');
 i.command.expectedRevision=10;cmd.expectedRevision=10;
 const row=JSON.parse(bikeJSON);row.nickname='Tourer';row.revision=11;row.updatedAt=T;
 let changes=[['nickname',null,'Tourer']];
 if(kind==='null-empty'){i.command.data={nickname:''};cmd.data={nickname:''};row.nickname='';changes=[];}
 if(kind==='same'){i.command.data={nickname:null};cmd.data={nickname:null};row.nickname=null;changes=[];}
 if(kind==='multi'){i.command.data={nickname:'Tourer',color:'blue'};cmd.data={nickname:'Tourer',color:'blue'};row.color='blue';changes.push(['color',null,'blue']);}
 if(kind==='equal-mileage'){i.command.data.currentMileage='100';cmd.data.currentMileage='100';}
 if(kind==='reason'){i.command.data.reason='x'.repeat(510);cmd.data.reason='x'.repeat(510);}
 for(const [index,[field,before,after]]of changes.entries()){
  const id=index===0?'11111111-1111-4111-8111-111111111111':'22222222-2222-4222-8222-222222222222';
  i.captures.ids[field]={value:id,operationId:'op',origin:'EXPECTED_SERVER_GENERATION'};
  a.effects.generated.push({key:field,value:id});
  a.effects.audit.push({id,motorcycleId:'bike',ownerId:'owner',actorId:'owner',fieldName:field,beforeValue:before,afterValue:after,reason:kind==='reason'?'x'.repeat(500):null,revision:11,createdAt:S});
 }
 a.effects.domain=[{table:'motorcycles',operation:'UPDATE',before:JSON.parse(bikeJSON),after:copy(row)}];
 publication(a,'motorcycle',row,11);receipt(a,cmd,{operationId:'op',entity:copy(row),revision:11});
 return {i,a,category:'positive'};
}
function deleteCase(kind){
 const i=input('motorcycle'),cmd=command('motorcycle'),a=candidate(kind==='absent'?'ABSENT_DELETE':'DELETE');
 i.command.operation='delete';i.command.expectedRevision=10;cmd.operation='delete';cmd.expectedRevision=10;
 let row=JSON.parse(bikeJSON),revision=11;
 row.deletedAt=T;row.purgeAt='2026-11-07T10:00:00.000Z';row.updatedAt=T;row.revision=11;
 if(kind==='absent'){i.bike=null;i.prior=prior('motorcycle',10);row={id:'bike',deletedAt:T,revision:11};}
 else a.effects.domain=[{table:'motorcycles',operation:'UPDATE',before:JSON.parse(bikeJSON),after:copy(row)}];
 if(kind==='prior-high'){i.prior=prior('motorcycle',20);i.command.expectedRevision=20;cmd.expectedRevision=20;revision=21;}
 if(kind==='privacy'){
  i.baseline.privacy={passport:[{id:'p',motorcycleId:'bike',revokedAt:null,updatedAt:O},{id:'p-old',motorcycleId:'bike',revokedAt:O,updatedAt:O}],sale:[{id:'s',motorcycleId:'bike',status:'ACTIVE',updatedAt:O},{id:'s-old',motorcycleId:'bike',status:'ARCHIVED',updatedAt:O}],transfer:[{id:'t',motorcycleId:'bike',status:'ACTIVE',revokedAt:null,updatedAt:O}],evidence:[{id:'e',motorcycleId:'bike'}]};
  a.effects.privacy=[
   {table:'passport',before:{id:'p',motorcycleId:'bike',revokedAt:null,updatedAt:O},after:{id:'p',motorcycleId:'bike',revokedAt:S,updatedAt:S}},
   {table:'passport',before:{id:'p-old',motorcycleId:'bike',revokedAt:O,updatedAt:O},after:{id:'p-old',motorcycleId:'bike',revokedAt:O,updatedAt:S}},
   {table:'sale',before:{id:'s',motorcycleId:'bike',status:'ACTIVE',updatedAt:O},after:{id:'s',motorcycleId:'bike',status:'ARCHIVED',updatedAt:S}},
   {table:'transfer',before:{id:'t',motorcycleId:'bike',status:'ACTIVE',revokedAt:null,updatedAt:O},after:{id:'t',motorcycleId:'bike',status:'REVOKED',revokedAt:S,updatedAt:S}}];
 }
 publication(a,'motorcycle',row,revision,kind==='absent'?prior('motorcycle',10):kind==='prior-high'?prior('motorcycle',20):null,true);
 receipt(a,cmd,{operationId:'op',entity:copy(row),revision});return {i,a,category:'positive'};
}
module.exports={input,command,candidate,publication,receipt,reject,rideCase,stateCase,duplicateCase,profileCase,deleteCase,bikeJSON,rideJSON,T,S,O,copy};
