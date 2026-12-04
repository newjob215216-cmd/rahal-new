'use strict';
// Literal obligation vocabulary, independent of the validator and registry.
const fields={
 '01':['name','mileageInterval','timeIntervalDays','lastCompletedMileage','lastCompletedAt','nextMileage','nextAt','sourceId','reminderThresholds','createdAt'],
 '02':['scheduleId','completedMileage','completedAt','providerName','verification','partsUsed','oilType','cost','notes','receiptUrl','evidenceTier','receiptDate','invoiceFingerprint','ocrEvidence','maintenanceRuleId','maintenanceRuleKey','maintenanceEventKey','performedWork','completionOperationId','calculationMetadata','workshopId','provenance','createdAt'],
 '03':['liters','price','mileage','fuelType','recordedAt'],
 '04':['category','amount','mileage','description','occurredAt'],
 '05':['name','brand','partNumber','installedAt','installedMileage','price','photoUrl','notes'],
 '06':['documentType','name','storageKey','mimeType','isPrivate','createdAt'],
 '07':['id','ownerId','motorcycleId','objectPath','mimeType','declaredName','declaredSize','status','actualSize','detectedMimeType','checksum','providerGeneration','expiresAt','completedAt','consumedAt','createdAt'],
};
const types=['canonical','missing','null','undefined','empty','string','number','boolean','object','array','malformed','extra'];
const authority=['trusted','lower','equal','conflict','missing','override','malformed-trusted','malformed-lower','owner','epoch','identity'];
const lifecycle=['available','claimed','consumed','applied','failed-before','failed-after','missing','wrong-claim','owner','motorcycle','operation','epoch','duplicate','already-consumed','mismatch','malformed','type','metadata-missing','metadata-invalid'];
const late=['not-consumed-failure','consumed-failure','domain-success-later-failure','domain-failure','success','termination-unproven'];
const ids=['01','02','03','04','05','06','07'];
const numeric={
 '01':['mileageInterval','timeIntervalDays','lastCompletedMileage','nextMileage'],
 '02':['completedMileage','cost'],'03':['liters','price','mileage'],'04':['amount','mileage'],
 '05':['installedMileage','price'],'06':[],'07':['declaredSize','actualSize'],
};
function required(){
 const result={};
 for(const id of ids){
  const list=[];
  for(const branch of ['INSERT','UPDATE','DELETE','NO-OP'])for(const dimension of ['valid','child','Y','publication','receipt'])list.push(`${id}/branch/${branch}/${dimension}`);
  for(const field of (id==='07'?fields[id]:['id','motorcycleId',...fields[id]]))for(const type of types)for(const layer of ['physical','request'])list.push(`${id}/${layer}/${field}/${type}`);
  if(id!=='07')for(const field of fields[id].filter(f=>!['receiptUrl','photoUrl','storageKey'].includes(f)))for(const type of types)list.push(`${id}/update-request/${field}/${type}`);
  for(const field of numeric[id])for(const variant of ['integer','fractional','zero','negative','minimum','maximum','numeric-string','nan','infinity'])list.push(`${id}/numeric/${field}/${variant}`);
  for(const field of ['owner','epoch','identity','verification'])for(const scenario of authority)list.push(`${id}/authority/${field}/${scenario}`);
  for(const dimension of ['child','Y','publication','receipt'])for(const scenario of ['valid','wrong','missing','foreign-operation'])list.push(`${id}/separation/${dimension}/${scenario}`);
  for(const target of ['input','payload','claim','authority'])list.push(`${id}/independence/${target}`);
  for(const field of ['id','motorcycleId'])for(const type of ['canonical','empty','whitespace','number','boolean','object','array','boxed','coercible','inherited'])list.push(`${id}/identifier/${field}/${type}`);
  if(['02','05','06','07'].includes(id)){
   const paths=id==='07'?['receiptUrl','photoUrl','storageKey']:[{'02':'receiptUrl','05':'photoUrl','06':'storageKey'}[id]];
   for(const path of paths){
    for(const scenario of lifecycle)list.push(`${id}/attachment/${path}/${scenario}`);
    for(const scenario of late)list.push(`${id}/late/${path}/${scenario}`);
   }
  }
  result[id]=list;
 }
 return result;
}
module.exports={required};
