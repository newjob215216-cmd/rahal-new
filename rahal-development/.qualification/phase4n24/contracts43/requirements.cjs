'use strict';
// Literal obligation inventory, independent of manifests and test registry.
const rows={
 '08':['insert','active','zero','update-finalize','update-finalized','delete','absent-delete','collision','revision','negative-distance','fractional-duration','route-invalid','microseconds','numeric-rounding','nonconsecutive-cursors','bike-epoch-replacement'],
 '09':['claimed','fallback','foreign-owner','different-key','existing','delete','same-owner-other-bike','no-competing-write'],
 '10':['equal','numeric','date','prior','mismatch','nested-order','same-id-not-duplicate','duration-difference'],
 '11':['absent-mileage','present-mileage','zero-mileage','engine-language','profile-exists','entitlement-exists','ownership-conflict','retry','exhaustion','private-existing','private-foreign','post-reservation-private','public-insert-collision','unsupported','catalog-case','catalog-variant','catalog-market','catalog-year','missing-configuration','invalid-mileage','numeric-string-mileage'],
 '12':['change','null-empty','same','multi','equal-mileage','reason','vin-invalid','plate-invalid','operational','identity','unknown-field','revision-divergence','null-change'],
 '13':['present','absent','prior-high','privacy','no-cascade','no-unlink','foreign-privacy','inactive-transfer','absent-privacy','clock-separation'],
 '14':['child','profile','delete','create','existing-entitlement','classify-null','promote','retain-owned','foreign-entitlement','inactive-entitlement','expired-subscription','canceled-valid','capacity-full','locked','create-only-entitlement'],
};
const attacks=['callback','operation','motorcycle','owner','epoch','identity','branch','missing-effect','extra-effect','duplicate-effect','child','Y','publication','receipt','generated','substitution'];
const rideFields=['id','motorcycleId','startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','route','startLocation','endLocation','syncStatus','clientRequestId','createdAt','deletedAt','purgeAt'];
const bikeFields=['id','ownerId','manufacturer','model','modelYear','configurationId','identityType','engineSize','currentMileage','nickname','color','description','plateNumber','vin','imageUrl','rahalMotorcycleId','status','createdAt','updatedAt','revision','garageAccessType','deletedAt','purgeAt'];
const effectRequirements={
 '08':['ride','conditional-mileage','conditional-motorcycle-Y','child-Y','publication','receipt'],
 '09':['state-api-conflict','no-committed-competing-write'],
 '10':['existing-response','revision','receipt-only-domain-noop'],
 '11':['reservation','ownership','motorcycle','initial-mileage','knowledge-profile','Y','receipt'],
 '12':['physical-profile','per-field-audit','Y','receipt','no-history'],
 '13':['tombstone','privacy','Y','receipt','no-child-cascade','no-evidence-unlink'],
 '14':['conditional-classification','create-only-entitlement','access','capacity','callback-coupling'],
};
function required(){
 const result={};
 for(const id of Object.keys(rows)){
  const keys=rows[id].map(name=>`${id}/branch/${name}`);
  for(const attack of attacks)keys.push(`${id}/attack/${attack}`);
  for(const target of ['input','nested','authority','generated','frozen'])keys.push(`${id}/independence/${target}`);
  if(id==='08')for(const field of rideFields)for(const branch of ['insert','update-finalize','delete'])keys.push(`${id}/physical/${branch}/${field}`);
  if(id==='11')for(const field of bikeFields)keys.push(`${id}/physical/create/${field}`);
  if(id==='12')for(const field of ['nickname','color','description','plateNumber','vin'])keys.push(`${id}/audit/${field}`);
  result[id]={effects:effectRequirements[id].slice(),cells:keys};
 }
 return result;
}
module.exports={required};
