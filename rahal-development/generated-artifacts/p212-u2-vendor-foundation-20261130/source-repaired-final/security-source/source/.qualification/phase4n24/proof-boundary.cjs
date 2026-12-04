// Pure admission boundary. No native resolver is wired or simulated here.
const assert = require('node:assert/strict');
const caseIds = Object.freeze(Array.from({ length: 10 }, (_, i) => `PI-${String(i + 1).padStart(2, '0')}`));
function own(r, keys) {
  assert(r && Object.getPrototypeOf(r) === Object.prototype, 'PLAIN_RECORD_REQUIRED');
  if ('caseId' in r) {
    const d = Object.getOwnPropertyDescriptor(r, 'caseId');
    assert(d && typeof d.value === 'string' && caseIds.includes(d.value), 'CANONICAL_CASE_ID_REQUIRED');
  }
  for (const k of keys) {
    assert(Object.hasOwn(r, k), `OWN_FIELD_REQUIRED:${k}`);
    assert(Object.hasOwn(Object.getOwnPropertyDescriptor(r, k), 'value'), `DATA_FIELD_REQUIRED:${k}`);
  }
}
function caseIdentity(r) {
  own(r, ['caseId']);
  assert(typeof r.caseId === 'string' && caseIds.includes(r.caseId), 'CANONICAL_CASE_ID_REQUIRED');
}
function preparation(r) {
  own(r, ['dataClass', 'observed']);
  assert(['EXPECTED', 'SYNTHETIC'].includes(r.dataClass), 'NATIVE_EVIDENCE_RESOLVER_UNAVAILABLE');
  assert.equal(r.observed, false, 'PREPARATION_IS_NOT_OBSERVED');
  assert(!Object.hasOwn(r, 'evidenceSource'), 'CALLER_PROVENANCE_FORBIDDEN');
  assert(r.nativeProofVerified !== true, 'PREPARATION_IS_NOT_PROVEN');
}
function resolveNativeEvidence(reference) {
  // Never turn an arbitrary path, string, digest or supplied resolver into authority.
  // A separately reviewed observer/retained-source ingestion path is required.
  return Object.freeze({ status: 'UNPROVEN', nativeProofVerified: false,
    reason: 'NATIVE_EVIDENCE_RESOLVER_UNAVAILABLE' });
}
module.exports = { own, caseIdentity, preparation, resolveNativeEvidence };
