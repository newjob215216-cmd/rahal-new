// Qualification-local boundary. NO trusted producer is wired in this phase.
const assert = require('node:assert/strict');
const { own } = require('./proof-boundary.cjs');
const { validateDescriptor } = require('./pi-schema.cjs');
const concepts = Object.freeze({
  EXPECTED: 'planned requirements, never observations',
  SYNTHETIC: 'in-memory test data, never observations',
  OBSERVED_NATIVE: 'requires independently authenticated native producer',
  RETAINED_NATIVE_EVIDENCE: 'requires independently validated retained source',
  ADJUDICATED: 'requires verified observations plus case-specific reconciliation',
});
function blocked() {
  return Object.freeze({ status: 'BLOCKED', reason: 'TRUSTED_INGESTION_SOURCE_UNAVAILABLE',
    proofState: 'UNPROVEN', nativeProofVerified: false, runtimeAuthorized: false });
}
function ingestObservationInput(input) {
  own(input, []);
  // No caller-provided source, identity or credential is accepted as a substitute.
  // This portion explicitly stops: it does not allocate an "authoritative" token.
  return blocked();
}
function reconcileNativePI(plan, observations) {
  validateDescriptor(plan);
  assert(Array.isArray(observations), 'OBSERVATION_LIST_REQUIRED');
  // Even a complete-looking array of declarations must never satisfy observation.
  return blocked();
}
function refineNativeTransaction(context, ingestionRecord) {
  own(context, ['transactionId', 'actorId', 'leaseId', 'invocationId']);
  // Do not mutate context or treat a supplied ingestionRecord as authenticated.
  return blocked();
}
module.exports = { concepts, ingestObservationInput, reconcileNativePI, refineNativeTransaction };
