'use strict';
const assert=require('node:assert/strict'),{execute:parent}=require('./private-parent.cjs'),{bodyHash}=require('./context-hash.cjs');
// New empty-caller branch composes full source rows. All other paths continue
// through the retained, independently checked full writer.
function execute(i){
 if(i.wrapper.sequence.parent.body.id!=='')return require('../contracts47/wrapper.cjs').execute(i.wrapper);
 const w=i.wrapper,s=w.sequence,b=s.parent.body;
 if(!w.authenticated||!w.probeClaimed||!w.finalClaimed||w.ownerFailure||!b.operationId)return require('../contracts47/wrapper.cjs').execute(w);
 assert.equal(s.parent.suppliedId,'');
 const out={id:w.id,dataClass:'EXPECTED',nativeProofVerified:false,stages:['probe-claim','planned-probe-abort','owner-lock','final-claim','create-sequence'],sequence:null,result:null,wire:null,committedEffects:'NOT ESTABLISHED'};
 // This fixture's empty-caller vector has a fresh receipt and free capacity.
 // Other empty-caller branches must not silently use this projection.
 assert(w.authenticated&&w.probeClaimed&&w.finalClaimed&&!w.ownerFailure);
 assert(b.operationId&&!s.bikes.length&&!s.history.length&&!s.entitlements.length&&!s.subscriptions.length&&!s.failure&&!b.initialService);
 const p=parent({...s.parent,garageAccessType:'OWNED'}),row=p.response.row;assert(p.response.created);
 const a={id:s.id,dataClass:'EXPECTED',nativeProofVerified:false,stages:['access','parent','mileage','profile','publication','receipt'],entitlements:[{id:`billing-entitlement:${s.ownerId}:included_garage`,userId:s.ownerId,kind:'included_garage',sourceType:'SYSTEM',sourceId:s.ownerId,quantity:1,status:'ACTIVE',validUntil:null,createdAt:s.sqlNow,updatedAt:s.accessAt}],classifications:[],access:{includedGarage:1,purchasedGarageSlots:0,plusSubscription:false,premiumAi:false,capacity:1,used:0,available:1,ownedMotorcycles:0,subscriptionOnlyMotorcycles:0,lockedMotorcycles:0},parent:p,mileage:[{id:s.mileageId,motorcycleId:'',ownerId:s.ownerId,mileage:Number(b.currentMileage??0).toFixed(1),source:'INITIAL_OWNER_REPORTED',provenance:'OWNER_REPORTED',evidenceId:null,originEventId:null,operationId:'motorcycle-create-mileage:',operationHash:bodyHash({motorcycleId:'',mileage:Number(b.currentMileage??0),source:'INITIAL_OWNER_REPORTED'}),recordedAt:s.mileageAt,createdAt:s.sqlNow}],profiles:[{id:s.profileId,configurationId:row.configurationId,status:'PENDING',profileVersion:1,verifiedAt:null,facts:{},createdAt:s.sqlNow,updatedAt:s.sqlNow}],maintenance:[],history:[],receipts:[{ownerId:s.ownerId,operationId:`motorcycle-create:${b.operationId}`,requestHash:bodyHash({kind:'motorcycle-create',body:b}),status:'applied',response:structuredClone(row),createdAt:s.sqlNow}],result:structuredClone(p.response),wire:structuredClone(p.wire),committedEffects:'NOT ESTABLISHED'};
 out.sequence=a;out.result=structuredClone(a.result);out.wire=structuredClone(a.wire);return out;
}
module.exports={execute};
