'use strict';
const v=require('./vectors.cjs');
// These are oracle constants, not imports of response/receipt constructors.
function annotations(kind,observed){
 return {
  measurementAdjudication:{states:{reported:true,observed,documented:false,measured:false,conflicted:false,correction_proposed:false,adjudication_pending:false,adjudication_not_established:true},measurementAuthority:'not_established',conflictBasis:'not_established',resolution:'not_established',verifier:null,adjudicatedAt:null},
  healthEligibility:{scope:kind==='motorcycle'?'motorcycle':'input',decision:'undecided',states:{eligible:false,insufficient_evidence:null,missing_required_input:null,unresolved_conflict:null,unsupported_configuration:null,unsupported_component:null,stale_input:null,unauthorized_input:null,contradictory_input:null,not_applicable:null},requirementPolicy:{requiredInputs:'not_established',authority:'not_established',sufficiency:'not_established',freshness:'not_established'},blockingStates:[],undecidedReasons:['applicability_not_established','authority_not_established','calculationGeneration_not_established','configurationRevision_not_established','freshness_not_established','mileageContext_not_established','requiredInputs_not_established','sufficiency_not_established','unsupported_component_not_established','unsupported_configuration_not_established'],productionFormula:'not_established'},
  odometerAuthority:{semantic:kind==='motorcycle'?'authoritative_current_mileage':'ride_distance',authority:kind==='motorcycle'?'application_current_value':'not_established',verification:'unverified',provenance:{kind,recordedSource:null,recordedProvenance:null,lineage:'not_established'},scope:{motorcycleId:'bike',attribution:'not_projected'}},
 };
}
const bases={'22':()=>v.noRow(),'23':()=>v.noRow(false),'24':()=>v.saved('fresh'),'25':()=>v.saved('duplicate'),'26':()=>v.saved('restore'),'27':v.start,'28':()=>v.command('DISCARD')};
function full(id,command=null){
 const p=command?v.command(command):bases[id]();
 p.i.bike.currentMileage=100;
 if(p.i.ride){p.i.ride.averageSpeedKmh='24.0';p.i.ride.maxSpeedKmh='50.0';}
 // Correct independently declared persisted decimal literals in the oracle.
 function decimals(x){if(!x||typeof x!=='object')return;if(Object.hasOwn(x,'averageSpeedKmh')){x.averageSpeedKmh='24.0';x.maxSpeedKmh='50.0';}Object.values(x).forEach(decimals);}
 decimals(p.a);
 if(p.a.receipt)p.a.receipt.response.motorcycle.currentMileage=100;
 for(const row of p.a.auditWrites)row.createdAt='2026-10-09T09:59:59.998Z';
 const frame={input:p.i,requestAt:'2026-10-09T10:00:00.000Z',auditCreatedAt:'2026-10-09T09:59:59.998Z',returned:'PRESENT',failure:null};
 let wire=null,receiptTransitions=[];
 if(p.a.receipt){
  const r=p.a.receipt;
  const claim={ownerId:'owner',operationId:'op',requestHash:r.requestHash,status:'applied',response:{},createdAt:'2026-10-09T09:59:59.999Z'};
  receiptTransitions=[{before:null,after:v.cp(claim)},{before:v.cp(claim),after:v.cp(r)}];
  // Oracle rows were authored in vectors.cjs, independently of the input rows.
  const body=v.cp(r.response);
  if(body.session)Object.assign(body.session,annotations('ride',true));
  if(body.officialRide)Object.assign(body.officialRide,annotations('ride',!['22','23'].includes(id)));
  Object.assign(body.motorcycle,annotations('motorcycle',false));wire={status:200,body};
 }
 return {frame,expected:{branch:p.a.branch,dataClass:'EXPECTED',nativeProofVerified:false,effects:p.a,receiptTransitions,wire}};
}
module.exports={full,bases,annotations};
