'use strict';
// Unimplemented obligations intentionally remain required and cannot close.
const requirements={
 '15':['history-rejection','preceding-authority-guard-order','complete-error-wrapper'],
 '16':['historical-replay','hash-mismatch','route-specific-authority-precedence','nonservice-authority-precedence','response-decorators','confirmed-versus-unproven-termination'],
 '17':['empty-clear','owner-null-subscription-selection','full-physical-clear-integration','selection-asymmetries'],
 '18':['two-loop-overlap','independent-generated-publication-fields','cross-write-substitution'],
 '19':['empty-clear','privacy-status-time-matrix','evidence-unlink','full-owner-state-receipt'],
 '20':['historical-replay','hash-mismatch','contextual-error-wrapper','confirmed-versus-unproven-termination'],
 '21':['tombstone','duplicate-tombstone','historical-replay','hash-mismatch','session-compatible-boundary','wire-authority-wrapper','prior-live-Y','generated-fields-and-request-time'],
};
function required(){
 const {fields,types}=require('./field-spec.cjs');
 return Object.fromEntries(Object.entries(requirements).map(([id,names])=>{
  const all=[...names,'complete-field-and-identifier-matrix'];
  if(id==='15'||id==='16')for(const name of ['eligibilityRequirements','eligibility_requirements','sufficientEvidenceApproved','sufficient_evidence_approved','healthAuthorityStatus','health_authority_status'])all.push('authority-field/'+name);
  for(const field of fields[id])for(const type of types)all.push(`field/${field}/${type}`);
  for(const name of ['owner','callback','operation','epoch','motorcycle','extra-physical','extra-receipt','extra-publication','extra-Y','extra-tombstone','missing','duplicate','substitution'])all.push('attack/'+name);
  all.push('independence/input','independence/nested','independence/shared-mutation');
  return [id,all.map(name=>({id,requirement:name,testReference:`${id}/${name}`,assertionReference:`${id}/${name}/manifest`,boundary:'contracts44/manifest.cjs'}))];
 }));
}
function effects(){return {
 '15':['ordered-command-rejection','no-committed-domain-publication-Y-receipt'],
 '16':['derived-body-hash','historical-receipt-only','route-specific-wrapper','termination-qualified-effects'],
 '17':['selected-motorcycle-writes','selected-Y-writes','change-publications','owner-epoch','receipt'],
 '18':['first-loop-Y-and-payload','second-loop-Y-and-earlier-payload','two-publications','generated-captures','count-receipt'],
 '19':['selected-privacy-writes','selected-evidence-unlink','owner-epoch','exact-result-receipt'],
 '20':['historical-receipt-only','hash-error-wrapper','termination-qualified-effects'],
 '21':['no-official-Ride-insert','conditional-tombstone-Y','conditional-publication','acknowledgement-receipt'],
};}
module.exports={required,effects};
