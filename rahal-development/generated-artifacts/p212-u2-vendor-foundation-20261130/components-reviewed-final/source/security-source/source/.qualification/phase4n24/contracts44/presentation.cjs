'use strict';
// Qualification-only response projections. Never fed back into receipts.
function measurement(r,subject){
 return {states:{reported:subject!=='document',observed:subject==='ride'&&r.distanceKm!=null,documented:r.source==='DOCUMENTED'||r.provenance==='DOCUMENT_PROVIDED'||subject==='document'||subject==='maintenance_record'&&typeof r.receiptUrl==='string'&&r.receiptUrl.length>0,measured:false,conflicted:false,correction_proposed:false,adjudication_pending:false,adjudication_not_established:true},measurementAuthority:'not_established',conflictBasis:'not_established',resolution:'not_established',verifier:null,adjudicatedAt:null};
}
function eligibility(scope){
 return {scope,decision:'undecided',states:{eligible:false,insufficient_evidence:null,missing_required_input:null,unresolved_conflict:null,unsupported_configuration:null,unsupported_component:null,stale_input:null,unauthorized_input:null,contradictory_input:null,not_applicable:null},requirementPolicy:{requiredInputs:'not_established',authority:'not_established',sufficiency:'not_established',freshness:'not_established'},blockingStates:[],undecidedReasons:['applicability_not_established','authority_not_established','calculationGeneration_not_established','configurationRevision_not_established','freshness_not_established','mileageContext_not_established','requiredInputs_not_established','sufficiency_not_established','unsupported_component_not_established','unsupported_configuration_not_established'],productionFormula:'not_established'};
}
function measured(r,subject){return {...r,measurementAdjudication:measurement(r,subject),healthEligibility:eligibility(subject==='motorcycle'?'motorcycle':'input')};}
function odometer(r,subject){
 const current=subject==='motorcycle',value=r.currentMileage??r.current_mileage;
 const usable=(typeof value==='number'||typeof value==='string'&&value.trim()!=='')&&Number.isFinite(Number(value))&&Number(value)>=0;
 return {...measured(r,subject),odometerAuthority:{semantic:current?'authoritative_current_mileage':subject==='ride'?'ride_distance':'reported_mileage',authority:current&&usable?'application_current_value':'not_established',verification:'unverified',
 provenance:{kind:subject,recordedSource:['MANUAL_ENTRY','INITIAL_OWNER_REPORTED','DOCUMENTED','UNKNOWN','CORRECTED','SYSTEM_TRACKED','MAINTENANCE_RECORD','WORKSHOP_CONFIRMED'].includes(r.source)?r.source:null,recordedProvenance:['OWNER_REPORTED','DOCUMENT_PROVIDED','SYSTEM_TRACKED','LEGACY','UNKNOWN','WORKSHOP_VERIFIED','MANUFACTURER_VERIFIED','MIXED_EVIDENCE'].includes(r.provenance)?r.provenance:null,lineage:'not_established'},
 scope:{motorcycleId:current?r.id??null:r.motorcycleId??r.motorcycle_id??null,attribution:'not_projected'}}};
}
function resource(r,type){
 if(type==='motorcycle'){
  const configurationId=r.configurationId??null;
  return {...odometer(r,'motorcycle'),configurationTruth:{basis:configurationId?'catalog_selected':'owner_claimed',configurationId,catalogAuthority:'not_established',provenance:{kind:configurationId?'catalog_reference':'legacy_owner_record',recordedValue:null},verification:{status:'unverified',authority:null,reason:'NO_CONFIGURATION_VERIFIER_WORKFLOW'},installation:'not_applicable'}};
 }
 if(type==='history-event')return measured(r,'history');
 let out=type==='ride'?odometer(r,'ride'):['part','maintenance-record','fuel-log','expense'].includes(type)?odometer(r,'reported_record'):r;
 if(['maintenance-record','document'].includes(type)){
  const subject=type==='document'?'document':'maintenance_record',text=x=>typeof x==='string'?x:null,tier=text(r.evidenceTier??r.evidence_tier);
  out={...measured(out,subject),evidenceAuthority:{source:{kind:subject,recordedValue:text(r.source)},provenance:{recordedValue:text(r.provenance??r.evidenceType??r.evidence_type)},claimedSubject:{kind:subject,id:text(r.componentInstanceId??r.id)},scope:{motorcycleId:text(r.motorcycleId??r.motorcycle_id),ownerId:text(r.ownerId??r.owner_id),ownershipEpoch:text(r.ownershipEpoch??r.ownership_epoch),configurationCoverage:'not_established'},extraction:{status:tier==='VERIFIED_OCR'?'recorded_ocr':'not_established',ownerConfirmation:'not_established'},verification:{status:'unverified'},authority:{status:'not_established',verifier:null,reason:'NO_INDEPENDENT_VERIFIER_WORKFLOW'},legacyLabels:{verification:text(r.verification),evidenceTier:tier,evidenceType:text(r.evidenceType??r.evidence_type)}}};
 }
 return out;
}
function present(callback,body,result){
 if(callback==='raw-ride')return {status:200,body:{...result,...(result.session?{session:odometer(result.session,'ride')}:{}),...(result.officialRide?{officialRide:odometer(result.officialRide,'ride')}:{}),...(result.motorcycle?{motorcycle:odometer(result.motorcycle,'motorcycle')}:{})}};
 if(callback==='sync-mutate'&&result.entity&&body.operation!=='delete')return {status:200,body:{...result,entity:resource(result.entity,body.entityType??'motorcycle')}};
 return {status:200,body:result};
}
module.exports={present};
