'use strict';
const prior=require('../contracts40/authority-input.cjs');
const extra=new Set(['eligibilityRequirements','eligibility_requirements','sufficientEvidenceApproved','sufficient_evidence_approved','healthAuthorityStatus','health_authority_status']);
const eligibility=new Set(('manifest canonicalManifest canonical_manifest healthInputManifest health_input_manifest canonicalHealthInputManifest canonical_health_input_manifest inputManifest input_manifest canonicalHash canonical_hash manifestHash manifest_hash canonicalManifestHash canonical_manifest_hash authorityState authority_state calculationGeneration calculation_generation healthEligibility health_eligibility eligibility eligibilityState eligibility_state eligibilityStatus eligibility_status eligibilityOverride eligibility_override healthAuthority health_authority healthAuthorityOverride health_authority_override sufficientEvidence sufficient_evidence sufficientEvidenceApproval sufficient_evidence_approval eligibilityApproval eligibility_approval adjudicationOutcome adjudication_outcome conflictResolution conflict_resolution isEligible is_eligible healthEligibilityState health_eligibility_state healthEligibilityOverride health_eligibility_override eligibilityDecision eligibility_decision').split(' '));
function hasEligibility(body){
 const pending=[body];
 while(pending.length){const x=pending.pop();if(!x||typeof x!=='object'||Array.isArray(x))continue;for(const [k,v]of Object.entries(x)){if(eligibility.has(k)||extra.has(k))return true;if(['data','component','initialService','ride'].includes(k))pending.push(v);}}
 return false;
}
function authorityCode(body){
 const known=prior.authorityCode(body);if(known)return known;
 const pending=[body];
 while(pending.length){
  const x=pending.pop();if(!x||typeof x!=='object'||Array.isArray(x))continue;
  for(const [k,v]of Object.entries(x)){if(extra.has(k))return 'HEALTH_ELIGIBILITY_FORBIDDEN';if(['data','component','initialService','ride'].includes(k))pending.push(v);}
 }
 return null;
}
module.exports={authorityCode,hasEligibility};
