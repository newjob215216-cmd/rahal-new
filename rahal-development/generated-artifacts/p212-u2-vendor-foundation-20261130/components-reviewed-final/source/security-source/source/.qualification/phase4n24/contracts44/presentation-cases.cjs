'use strict';
const v=require('./vectors.cjs');
// Independently authored expected JSON; separate from the projection module.
function annotations(subject){
 const x=JSON.parse('{"measurementAdjudication":{"states":{"reported":true,"observed":false,"documented":false,"measured":false,"conflicted":false,"correction_proposed":false,"adjudication_pending":false,"adjudication_not_established":true},"measurementAuthority":"not_established","conflictBasis":"not_established","resolution":"not_established","verifier":null,"adjudicatedAt":null},"healthEligibility":{"scope":"input","decision":"undecided","states":{"eligible":false,"insufficient_evidence":null,"missing_required_input":null,"unresolved_conflict":null,"unsupported_configuration":null,"unsupported_component":null,"stale_input":null,"unauthorized_input":null,"contradictory_input":null,"not_applicable":null},"requirementPolicy":{"requiredInputs":"not_established","authority":"not_established","sufficiency":"not_established","freshness":"not_established"},"blockingStates":[],"undecidedReasons":["applicability_not_established","authority_not_established","calculationGeneration_not_established","configurationRevision_not_established","freshness_not_established","mileageContext_not_established","requiredInputs_not_established","sufficiency_not_established","unsupported_component_not_established","unsupported_configuration_not_established"],"productionFormula":"not_established"},"odometerAuthority":{"semantic":"ride_distance","authority":"not_established","verification":"unverified","provenance":{"kind":"ride","recordedSource":null,"recordedProvenance":null,"lineage":"not_established"},"scope":{"motorcycleId":"bike","attribution":"not_projected"}}}');
 if(subject==='motorcycle'){x.healthEligibility.scope='motorcycle';x.odometerAuthority.semantic='authoritative_current_mileage';x.odometerAuthority.authority='application_current_value';x.odometerAuthority.provenance.kind='motorcycle';}
 return x;
}
function tombstone(){
 const p=v.tombstone();p.i.wire=true;
 p.a.wire={status:200,body:{operationId:'op',session:null,officialRide:{id:'ride',motorcycleId:'bike',deletedAt:'2026-10-08T10:00:00.000Z',purgeAt:'2026-10-15T10:00:00.000Z',tombstone:true,...annotations('ride')},motorcycle:{id:'bike',currentMileage:'100.000',...annotations('motorcycle')}}};
 return p;
}
function register(r){
 r['21/wire-authority-wrapper']=api=>{const p=tombstone();api.accept(p.i,p.a);p.a.effects[2].response.officialRide.odometerAuthority={authority:'verified'};api.reject(p.i,p.a,'false-evidence');};
 r['16/response-decorators']=api=>{
  const p=v.replay('sync-mutate');p.i.body.operation='upsert';
  const {independentHash}=require('../contracts40/harness.cjs');
  p.i.receipt.requestHash=independentHash({operationId:'op',operation:'upsert',entityType:'history-event',clearEpoch:1});
  p.i.receipt.response={operationId:'op',entity:{id:'history',motorcycleId:'bike'}};
  p.a.response={operationId:'op',entity:{id:'history',motorcycleId:'bike'}};
  p.i.wire=true;const notes=annotations('ride');delete notes.odometerAuthority;
  p.a.wire={status:200,body:{operationId:'op',entity:{id:'history',motorcycleId:'bike',...notes}}};
  api.accept(p.i,p.a);p.a.wire.body.entity.measurementAdjudication.states.measured=true;api.reject(p.i,p.a,'false-evidence');
 };
}
module.exports={register,tombstone};
