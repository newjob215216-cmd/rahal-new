'use strict';
const fixtures=require('../contracts40/cases.cjs'),h=require('../contracts40/harness.cjs');
// Independently enumerated physical columns, not imported from requirements
// or validator definitions. Every field/type has its own executable closure.
const columns=[
 ['01','01-insert',['id','motorcycleId','name','mileageInterval','timeIntervalDays','lastCompletedMileage','lastCompletedAt','nextMileage','nextAt','sourceId','reminderThresholds','createdAt']],
 ['02','02-insert',['id','motorcycleId','scheduleId','completedMileage','completedAt','providerName','verification','partsUsed','oilType','cost','notes','receiptUrl','evidenceTier','receiptDate','invoiceFingerprint','ocrEvidence','maintenanceRuleId','maintenanceRuleKey','maintenanceEventKey','performedWork','completionOperationId','calculationMetadata','workshopId','provenance','createdAt']],
 ['03','03-insert',['id','motorcycleId','liters','price','mileage','fuelType','recordedAt']],
 ['04','04-insert',['id','motorcycleId','category','amount','mileage','description','occurredAt']],
 ['05','05-insert',['id','motorcycleId','name','brand','partNumber','installedAt','installedMileage','price','photoUrl','notes']],
 ['06','06-insert',['id','motorcycleId','documentType','name','storageKey','mimeType','isPrivate','createdAt']],
 ['07','06-insert',['id','ownerId','motorcycleId','objectPath','mimeType','declaredName','declaredSize','status','actualSize','detectedMimeType','checksum','providerGeneration','expiresAt','completedAt','consumedAt','createdAt']],
];
function freeze(v){if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;}
function registry(){
 const tests={};
 for(const [id,fixtureId,fields]of columns){
  const f=fixtures.find(row=>row.id===fixtureId);
  for(const field of fields)for(const type of ['canonical','missing','null','undefined','empty','string','number','boolean','object','array','malformed','extra']){
   tests[`${id}/physical/${field}/${type}`]=api=>{
    const i=h.input(f),a=h.manifest(f),target=id==='07'?a.claim.after:a.child.after;
    const baseline=JSON.stringify(target[field]);
    const values={null:null,undefined:undefined,empty:'',string:'not-the-recorded-value',number:17,boolean:true,object:{unrelated:true},array:['unrelated'],malformed:'\u0000'};
    if(type==='missing')delete target[field];
    else if(type==='extra')target.unlistedEffect={field};
    else if(type!=='canonical')target[field]=values[type];
    const same=type==='canonical'||(type!=='missing'&&type!=='extra'&&Object.hasOwn(target,field)&&JSON.stringify(target[field])===baseline);
    if(same)api.accept(freeze(i),freeze(a),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'INSERT'});
    else api.reject(freeze(i),freeze(a));
   };
  }
 }
 return tests;
}
module.exports={registry};
