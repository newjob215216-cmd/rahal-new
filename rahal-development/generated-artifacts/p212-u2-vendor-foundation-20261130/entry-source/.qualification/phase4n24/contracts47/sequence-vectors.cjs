'use strict';
const {full}=require('../contracts46/create-vectors.cjs'),{independentHash}=require('../contracts40/harness.cjs');
function vector(id){
 const p=full('33'),now='2026-10-09T09:00:00.006Z',sqlNow='2026-10-09T09:00:00.000Z';
 Object.assign(p.i.body,{id:'bike',operationId:'op',manufacturer:'Honda',model:'CB',modelYear:2026});
 const i={id,complete:'sequence',ownerId:'owner',now,accessAt:now,mileageAt:now,sqlNow,parent:p.i,history:[],entitlements:[],subscriptions:[],bikes:[],includedConflict:false,profileConflict:false,mileageReturned:true,mileageId:'33333333-3333-4333-8333-333333333333',profileId:'44444444-4444-4444-8444-444444444444',maintenanceId:'55555555-5555-4555-8555-555555555555',failure:null};
 const a={id,dataClass:'EXPECTED',nativeProofVerified:false,stages:['access','parent','mileage','profile','publication','receipt'],entitlements:[{id:'billing-entitlement:owner:included_garage',userId:'owner',kind:'included_garage',sourceType:'SYSTEM',sourceId:'owner',quantity:1,status:'ACTIVE',validUntil:null,createdAt:sqlNow,updatedAt:now}],classifications:[],access:{includedGarage:1,purchasedGarageSlots:0,plusSubscription:false,premiumAi:false,capacity:1,used:0,available:1,ownedMotorcycles:0,subscriptionOnlyMotorcycles:0,lockedMotorcycles:0},parent:p.a,mileage:[{id:'33333333-3333-4333-8333-333333333333',motorcycleId:'bike',ownerId:'owner',mileage:'0.0',source:'INITIAL_OWNER_REPORTED',provenance:'OWNER_REPORTED',evidenceId:null,originEventId:null,operationId:'motorcycle-create-mileage:bike',operationHash:independentHash({motorcycleId:'bike',mileage:0,source:'INITIAL_OWNER_REPORTED'}),recordedAt:now,createdAt:sqlNow}],profiles:[{id:'44444444-4444-4444-8444-444444444444',configurationId:'cfg',status:'PENDING',profileVersion:1,verifiedAt:null,facts:{},createdAt:sqlNow,updatedAt:sqlNow}],maintenance:[],history:[],receipts:[{ownerId:'owner',operationId:'motorcycle-create:op',requestHash:independentHash({kind:'motorcycle-create',body:p.i.body}),status:'applied',response:structuredClone(p.a.response.row),createdAt:sqlNow}],result:structuredClone(p.a.response),wire:structuredClone(p.a.wire),committedEffects:'NOT ESTABLISHED'};
 return {i,a};
}
function service(id){
 const p=vector(id);p.i.parent.body.initialService={completedAt:'2026-01-01',performedWork:'  inspection  ',providerName:3,notes:false};
 p.a.receipts[0].requestHash=independentHash({kind:'motorcycle-create',body:p.i.parent.body});
 p.a.stages.splice(4,0,'service-parse','history','maintenance');
 const record={id:'55555555-5555-4555-8555-555555555555',motorcycleId:'bike',scheduleId:null,completedMileage:0,completedAt:'2026-01-01T00:00:00.000Z',providerName:'3',verification:'owner_recorded',partsUsed:null,oilType:null,cost:null,notes:'false',receiptUrl:null,evidenceTier:'SELF_REPORTED',receiptDate:null,invoiceFingerprint:null,ocrEvidence:null,maintenanceRuleId:null,maintenanceRuleKey:null,maintenanceEventKey:null,performedWork:'inspection',completionOperationId:'motorcycle-create:op:initial-service',calculationMetadata:null,workshopId:null,provenance:'SELF_REPORTED',createdAt:'2026-10-09T09:00:00.000Z'};
 p.a.maintenance=[record];p.a.history=[structuredClone(record)];return p;
}
module.exports={vector,service};
