'use strict';
const cp=x=>JSON.parse(JSON.stringify(x));
function withWire(a){
 if(a.response.error){a.wire={status:a.response.created===false?409:503,body:{error:a.response.created===false?'Motorcycle ID is unavailable':'Storage unavailable'}};return a;}
 const row=cp(a.response.row),annotations=require('../contracts45/complete-vectors.cjs').annotations('motorcycle',false);
 annotations.odometerAuthority.scope.motorcycleId=row.id;
 a.wire={status:a.response.created?201:200,body:{...row,...annotations,configurationTruth:{basis:'catalog_selected',configurationId:'cfg',catalogAuthority:'not_established',provenance:{kind:'catalog_reference',recordedValue:null},verification:{status:'unverified',authority:null,reason:'NO_CONFIGURATION_VERIFIER_WORKFLOW'},installation:'not_applicable'}}};
 return a;
}
const bike={id:'bike',ownerId:'owner',manufacturer:'Honda',model:'CB',modelYear:2026,configurationId:'cfg',identityType:'CATALOG',engineSize:'500',currentMileage:'0.000',nickname:null,color:null,description:null,plateNumber:null,vin:null,imageUrl:null,rahalMotorcycleId:'RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',status:'ready',createdAt:'2026-10-09T09:00:00.000Z',updatedAt:'2026-10-09T09:00:00.001Z',revision:1,garageAccessType:'OWNED',deletedAt:null,purgeAt:null};
function full(id){
 const i={id,complete:'create',ownerId:'owner',operationId:'op',body:{configurationId:'cfg'},suppliedId:'bike',catalog:[{id:'cfg',supported:true,manufacturer:'Honda',model:'CB',modelYear:2026,engineSize:'500',variant:'UNKNOWN',market:'UNKNOWN',language:'UNKNOWN'}],garageAccessType:'OWNED',existingBefore:null,clearEpoch:2,ownershipTable:true,ownershipConflict:false,failure:null,termination:'NOT_ESTABLISHED',captures:{privateId:'22222222-2222-4222-8222-222222222222',ownershipId:'11111111-1111-4111-8111-111111111111',createdAt:'2026-10-09T09:00:00.000Z',updatedAt:'2026-10-09T09:00:00.001Z',ownershipStartedAt:'2026-10-09T09:00:00.002Z',ownershipCreatedAt:'2026-10-09T09:00:00.003Z',ownershipUpdatedAt:'2026-10-09T09:00:00.004Z',publicationAt:'2026-10-09T09:00:00.005Z',yUpdatedAt:'2026-10-09T09:00:00.006Z',cursor:7},attempts:[{publicId:'RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',reserved:true,inserted:true,existingAfter:null,reservationCreatedAt:'2026-10-09T08:59:59.999Z'}]};
 const responseRow={...cp(bike),variant:'UNKNOWN',market:'UNKNOWN',language:'UNKNOWN'};
 const a={id,dataClass:'EXPECTED',nativeProofVerified:false,ownerId:'owner',operationId:'op',scope:'catalog-parent-reservation-ownership-publication',reservations:[{rahalMotorcycleId:'RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',createdAt:'2026-10-09T08:59:59.999Z'}],motorcycles:[cp(bike)],ownerships:[{id:'11111111-1111-4111-8111-111111111111',motorcycleId:'bike',ownerId:'owner',status:'CURRENT',startedAt:'2026-10-09T09:00:00.002Z',endedAt:null,createdAt:'2026-10-09T09:00:00.003Z',updatedAt:'2026-10-09T09:00:00.004Z'}],Y:[{ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:1,clearEpoch:2,deletedAt:null,payload:cp(responseRow),updatedAt:'2026-10-09T09:00:00.006Z'}],publications:[{cursor:7,ownerId:'owner',entityType:'motorcycle',entityId:'bike',operation:'upsert',revision:1,payload:cp(responseRow),createdAt:'2026-10-09T09:00:00.005Z'}],response:{row:cp(responseRow),created:true,replayed:false},termination:'NOT_ESTABLISHED',committedEffects:'not established'};
 // PostgreSQL now() defaults share a transaction timestamp; application Y time is separate.
 for(const k of ['updatedAt','ownershipStartedAt','ownershipCreatedAt','ownershipUpdatedAt','publicationAt'])i.captures[k]='2026-10-09T09:00:00.000Z';
 i.attempts[0].reservationCreatedAt='2026-10-09T09:00:00.000Z';
 a.reservations[0].createdAt='2026-10-09T09:00:00.000Z';
 a.motorcycles[0].updatedAt='2026-10-09T09:00:00.000Z';
 for(const k of ['startedAt','createdAt','updatedAt'])a.ownerships[0][k]='2026-10-09T09:00:00.000Z';
 a.publications[0].createdAt='2026-10-09T09:00:00.000Z';
 a.Y[0].clearEpoch=0;
 for(const row of [a.response.row,a.Y[0].payload,a.publications[0].payload])row.updatedAt='2026-10-09T09:00:00.000Z';
 return {i,a:withWire(a)};
}
module.exports={full,bike,cp,withWire};
