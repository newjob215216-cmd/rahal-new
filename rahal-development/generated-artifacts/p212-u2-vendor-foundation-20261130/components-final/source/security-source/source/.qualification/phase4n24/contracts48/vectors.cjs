'use strict';
const {independentHash}=require('../contracts40/harness.cjs');
function vector(id){
 const p={id:'ride',motorcycleId:'bike',startedAt:'2026-01-01T00:00:00.000Z',distanceKm:'1.2344',clientRequestId:'client'};
 if(id==='43')return {i:{id,prepared:p,persisted:{...p,distanceKm:'1.234'}},a:{id,semanticEqual:true,distance:'1.234',nativeProofVerified:false}};
 if(id==='44')return {i:{id,body:{startedAt:'2026-01-01',clientRequestId:'client'},motorcycleId:'bike',capture:'11111111-1111-4111-8111-111111111111',attempts:[{preparedId:'11111111-1111-4111-8111-111111111111'},{preparedId:'11111111-1111-4111-8111-111111111111'}]},a:{id,prepared:{id:'11111111-1111-4111-8111-111111111111',motorcycleId:'bike',startedAt:new Date('2026-01-01'),clientRequestId:'client'},attemptIds:['11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111'],nativeProofVerified:false}};
 if(id==='49')return {i:{id,body:{},capture:'22222222-2222-4222-8222-222222222222',replayed:false,stages:[{stage:'create-identity',id:'22222222-2222-4222-8222-222222222222'}],attemptIds:['22222222-2222-4222-8222-222222222222','22222222-2222-4222-8222-222222222222']},a:{id,privateId:'22222222-2222-4222-8222-222222222222',generated:true,nativeProofVerified:false}};
 const body={startedAt:p.startedAt,clientRequestId:'client',distanceKm:'1.2344'};
 const i={id,ownerId:'owner',operationId:id==='46'?null:'op',body,prepared:p,replay:false,inserted:false,duplicate:{...p,distanceKm:'1.234'},bike:{id:'bike',ownerId:'owner',deletedAt:null,currentMileage:'10.000',revision:1,updatedAt:'2025-01-01T00:00:00Z'},accessible:true,tombstone:false,returnedBike:true,sqlNow:'2026-01-01T01:00:00Z',applicationNow:'2026-01-01T01:00:00.001Z',cursors:[1,2],failure:false};
 const result={row:{...p,distanceKm:'1.234'},duplicate:true};
 const a={id,nativeProofVerified:false,rides:[],motorcycles:[],Y:[],publications:[],receipt:i.operationId===null?null:{ownerId:'owner',operationId:'ride-create:op',requestHash:independentHash({kind:'ride-create',motorcycleId:'bike',body}),status:'applied',response:structuredClone(result),createdAt:'2026-01-01T01:00:00Z'},result,committedEffects:'NOT ESTABLISHED'};
 return {i,a};
}
module.exports={vector};
