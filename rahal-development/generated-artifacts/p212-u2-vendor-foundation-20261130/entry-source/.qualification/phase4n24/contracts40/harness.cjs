'use strict';
// Test-only formatting. Never imported by either validator. D/P/R payloads
// come from separate authored literals; no expected row calls projection().
const {createHash}=require('node:crypto');
function independentHash(body){
 const tokens=[];
 function emit(v){
  if(v===null||typeof v!=='object'){tokens.push(JSON.stringify(v));return;}
  const array=Array.isArray(v),keys=array?v.map((_,n)=>n):Object.keys(v).sort();
  tokens.push(array?'[':'{');
  keys.forEach((key,n)=>{if(n)tokens.push(',');if(!array)tokens.push(JSON.stringify(key),':');emit(v[key]);});
  tokens.push(array?']':'}');
 }
 emit(body);return createHash('sha256').update(tokens.join('')).digest('hex');
}
const parse=v=>v===null?null:JSON.parse(v);
function input(f){
 const body={operationId:'op',entityType:f.type,entityId:'row',motorcycleId:'bike',operation:f.operation,clearEpoch:4,data:parse(f.request)};
 if(f.revision===3)body.expectedRevision=2;
 return {dataClass:'EXPECTED',observed:false,callback:'sync-mutate',ownerId:'owner',ownershipEpoch:'ownership-A',body,
  bike:{id:'bike',ownerId:'owner',deletedAt:null,revision:10},
  ownerState:{ownerId:'owner',clearEpoch:4,updatedAt:'2026-01-01T00:00:00.000Z'},operationHashColumn:false,child:parse(f.before),
  prior:f.revision===3?{ownerId:'owner',entityType:f.type,entityId:'row',revision:2,clearEpoch:2,deletedAt:null,payload:{old:true},updatedAt:'2026-01-01T00:00:00.000Z'}:null,
  collisionRow:null,claimSelected:f.attachment?claim():null,claimAtConsume:f.attachment?claim():null,
  classification:{callback:'sync-mutate',ownerId:'owner',purchasedSlots:0,now:'2026-10-08T10:00:01.000Z',bikes:[
   {id:'bike',ownerId:'owner',garageAccessType:'OWNED',createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z'}]},
  classificationResult:{callback:'sync-mutate',ownerId:'owner',writes:[],after:[
   {id:'bike',ownerId:'owner',garageAccessType:'OWNED',createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z'}]},
  entitlements:[],subscriptions:[],references:{schedules:['schedule'],sources:['source'],usedSchedules:[],referencedMaintenanceRecords:[]},
  captures:{dataClass:'EXPECTED',observed:false,operationId:'op',origin:'EXPECTED_SERVER_CAPTURE',
   sqlNow:'2026-10-08T10:00:00.000Z',claimSelectAt:'2026-10-08T10:00:02.000Z',claimConsumeAt:'2026-10-08T10:00:03.000Z',
   entityDeletedAt:'2026-10-08T10:00:04.000Z',entityUpdatedAt:'2026-10-08T10:00:05.000Z',changeCursor:41}};
}
function claim(){return {id:'claim',ownerId:'owner',motorcycleId:'bike',objectPath:'/objects/proof',status:'COMPLETED',consumedAt:null,
 mimeType:'image/png',declaredName:'proof.png',declaredSize:100,actualSize:100,detectedMimeType:'image/png',checksum:null,
 providerGeneration:'generation',expiresAt:'2026-10-09T00:00:00.000Z',completedAt:'2026-10-08T09:00:00.000Z',createdAt:'2026-10-08T08:00:00.000Z'};}
function manifest(f){
 const names={'maintenance-schedule':'maintenance_schedules','maintenance-record':'maintenance_records','fuel-log':'fuel_logs',expense:'expenses',part:'parts',document:'motorcycle_documents'};
 // Independent request construction; does not read the validator's input.
 const command=JSON.parse('{"operationId":"op","entityId":"row","motorcycleId":"bike","clearEpoch":4}');
 command.entityType=f.type;command.operation=f.operation;command.data=JSON.parse(f.request);
 if(f.revision===3)command.expectedRevision=2;
 return {dataClass:'EXPECTED',observed:false,callback:'sync-mutate',operationId:'op',ownerId:'owner',ownershipEpoch:'ownership-A',
  entityType:f.type,entityId:'row',branch:f.branch,classification:[],ownerStateEffect:null,claimOutcome:f.attachment?'CONSUMED':'NOT_REQUESTED',
  receiptClaim:{ownerId:'owner',operationId:'op',requestHash:independentHash(command),status:'applied',createdAt:'2026-10-08T10:00:00.000Z',response:{}},
  child:{table:names[f.type],operation:f.branch,before:parse(f.before),after:parse(f.D)},
  claim:f.attachment?{table:'private_upload_claims',operation:'UPDATE',
   before:{id:'claim',ownerId:'owner',motorcycleId:'bike',objectPath:'/objects/proof',status:'COMPLETED',consumedAt:null,mimeType:'image/png',expiresAt:'2026-10-09T00:00:00.000Z',
    declaredName:'proof.png',declaredSize:100,actualSize:100,detectedMimeType:'image/png',checksum:null,providerGeneration:'generation',completedAt:'2026-10-08T09:00:00.000Z',createdAt:'2026-10-08T08:00:00.000Z'},
   after:{id:'claim',ownerId:'owner',motorcycleId:'bike',objectPath:'/objects/proof',status:'CONSUMED',consumedAt:'2026-10-08T10:00:03.000Z',mimeType:'image/png',expiresAt:'2026-10-09T00:00:00.000Z',
    declaredName:'proof.png',declaredSize:100,actualSize:100,detectedMimeType:'image/png',checksum:null,providerGeneration:'generation',completedAt:'2026-10-08T09:00:00.000Z',createdAt:'2026-10-08T08:00:00.000Z'}}:null,
  Y:{before:f.revision===3?{ownerId:'owner',entityType:f.type,entityId:'row',revision:2,clearEpoch:2,deletedAt:null,payload:{old:true},updatedAt:'2026-01-01T00:00:00.000Z'}:null,
   after:{ownerId:'owner',entityType:f.type,entityId:'row',revision:f.revision,clearEpoch:f.revision===1?4:2,
    deletedAt:f.operation==='delete'?'2026-10-08T10:00:04.000Z':null,payload:parse(f.P),updatedAt:'2026-10-08T10:00:05.000Z'}},
  publication:{cursor:41,ownerId:'owner',entityType:f.type,entityId:'row',operation:f.operation,revision:f.revision,payload:parse(f.P),createdAt:'2026-10-08T10:00:00.000Z'},
  receipt:{ownerId:'owner',operationId:'op',requestHash:independentHash(command),status:'applied',createdAt:'2026-10-08T10:00:00.000Z',
   response:{operationId:'op',entity:parse(f.R),revision:f.revision}},
  mileage:{kind:'NOT_APPLICABLE',reason:'NON_RIDE_CHILD',motorcycleWrite:null},error:null};
}
function rollback(f,code){return {dataClass:'EXPECTED',observed:false,callback:'sync-mutate',operationId:'op',ownerId:'owner',ownershipEpoch:'ownership-A',
 entityType:f.type,entityId:'row',branch:'ROLLBACK',classification:null,child:null,claim:null,Y:null,publication:null,receipt:null,ownerStateEffect:null,receiptClaim:null,claimOutcome:'ROLLED_BACK',
 mileage:{kind:'NOT_APPLICABLE',reason:'NON_RIDE_CHILD',motorcycleWrite:null},error:code};}
module.exports={input,manifest,rollback,claim,independentHash};
