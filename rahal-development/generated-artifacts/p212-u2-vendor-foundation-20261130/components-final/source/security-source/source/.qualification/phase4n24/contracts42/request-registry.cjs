'use strict';
const cases=require('../contracts40/cases.cjs'),h=require('../contracts40/harness.cjs');
// Literal source-contract groups and literal coercion outcomes. No validator
// schema, projection, normalization or hashing helper is imported.
const specs=[
 ['01','01-insert',{text:['name'],int:['mileageInterval','timeIntervalDays','lastCompletedMileage','nextMileage'],date:['lastCompletedAt','nextAt'],foreign:['sourceId'],json:['reminderThresholds'],readonly:['createdAt']},['name','reminderThresholds'],{reminderThresholds:[500,250,125,50]}],
 ['02','02-insert',{foreign:['scheduleId'],int:['completedMileage'],date:['completedAt'],text:['providerName','oilType','notes','receiptUrl'],verification:['verification'],json:['partsUsed'],money:['cost'],readonly:['evidenceTier','receiptDate','invoiceFingerprint','ocrEvidence','maintenanceRuleId','maintenanceRuleKey','maintenanceEventKey','performedWork','completionOperationId','calculationMetadata','workshopId','provenance','createdAt']},['completedMileage','completedAt','verification'],{verification:'owner_recorded'}],
 ['03','03-insert',{liters:['liters'],money:['price'],int:['mileage'],text:['fuelType'],date:['recordedAt']},['liters','price','mileage','fuelType','recordedAt'],{}],
 ['04','04-insert',{text:['category','description'],money:['amount'],int:['mileage'],date:['occurredAt']},['category','amount','occurredAt'],{}],
 ['05','05-insert',{text:['name','brand','partNumber','photoUrl','notes'],date:['installedAt'],int:['installedMileage'],money:['price']},['name'],{}],
 ['06','06-insert',{text:['documentType','name','storageKey','mimeType'],bool:['isPrivate'],readonly:['createdAt']},['documentType','name','storageKey','isPrivate'],{isPrivate:true}],
];
const values={null:null,undefined:undefined,empty:'',string:'not-the-recorded-value',number:17,boolean:true,object:{unrelated:true},array:['unrelated'],malformed:'\u0000'};
const textResults={empty:'',string:'not-the-recorded-value',number:'17',boolean:'true',object:'{"unrelated":true}',array:'{"unrelated"}',malformed:'\u0000'};
function registry(branch='insert'){
 const tests={};
 for(const [id,key,groups,required,defaults]of specs){
  const f=cases.find(c=>c.id===key.replace('insert',branch));
  for(const [kind,fields]of Object.entries(groups))for(const field of fields){
   // Attachment parameters are deliberately left to the source-specific claim
   // matrix, not silently qualified using a non-attachment coercion oracle.
   if(['receiptUrl','photoUrl','storageKey'].includes(field))continue;
   for(const variant of ['canonical','missing','null','undefined','empty','string','number','boolean','object','array','malformed','extra']){
    tests[`${id}/${branch==='insert'?'request':'update-request'}/${field}/${variant}`]=api=>{
     const i=h.input(f),a=h.manifest(f);
     if(variant==='missing')delete i.body.data[field];
     else if(variant==='extra')i.body.data.unlistedPresentation='extra';
     else if(variant!=='canonical')i.body.data[field]=values[variant];
     if(variant==='undefined'){api.reject(i,a);return;}
     let value=a.child.after[field],error=null;
     if(!['canonical','extra'].includes(variant)&&kind!=='readonly'){
      if(variant==='missing')value=branch==='update'?JSON.parse(f.before)[field]:Object.hasOwn(defaults,field)?defaults[field]:null;
      else if(variant==='null')value=null;
      else if(kind==='text'){value=textResults[variant];if(variant==='malformed')error='STORAGE_CONSTRAINT';}
      else if(kind==='json')value=values[variant];
      else if(kind==='date'){
       if(variant==='number')value='1970-01-01T00:00:00.017Z';else error='INVALID_SYNC_ENTITY';
      }else if(kind==='int'){if(variant==='number')value=17;else error='STORAGE_CONSTRAINT';}
      else if(['money','liters'].includes(kind)){if(variant==='number')value='17.00';else error='STORAGE_CONSTRAINT';}
      else if(kind==='bool'){if(variant==='boolean')value=true;else error='STORAGE_CONSTRAINT';}
      else if(kind==='foreign')error='STORAGE_CONSTRAINT';
      else if(kind==='verification')error='EVIDENCE_AUTHORITY_FORBIDDEN';
      if(value===null&&required.includes(field))error=kind==='verification'?'EVIDENCE_AUTHORITY_FORBIDDEN':'STORAGE_CONSTRAINT';
     }
     // The qualification extension rejects NUL text after the retained
     // pre-domain checks; it does not override an earlier authority denial.
     if(error){
      api.accept(i,h.rollback(f,error),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:error});
     }else{
      for(const row of [a.child.after,a.Y.after.payload,a.publication.payload,a.receipt.response.entity])row[field]=structuredClone(value);
      a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);
      api.accept(i,a,{dataClass:'EXPECTED',nativeProofVerified:false,outcome:branch==='update'?'UPDATE':'INSERT'});
     }
    };
   }
  }
 }
 return tests;
}
module.exports={registry};
