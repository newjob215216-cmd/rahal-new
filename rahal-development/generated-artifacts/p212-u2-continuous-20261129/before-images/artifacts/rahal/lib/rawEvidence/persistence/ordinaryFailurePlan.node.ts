/** Pure design-plan derivation. Does not validate credentials, load a DB,
 * execute SQL, provide a token or permit application writes. */
import { freezeData } from '../serialization.ts';
import {
  insist, invocationEventId, invocationProjectionImage, journalChargeBytes,
  reduceInvocation, validateInvocationState, type InvocationEvent,
  type InvocationProjection, type ReductionFacts,
} from './model.ts';

export function exactSafeDelta(old: number, delta: number): number {
  insist(Number.isSafeInteger(old) && old >= 0 && Number.isSafeInteger(delta), 'UNSAFE_RESOURCE_INPUT');
  const next = BigInt(old) + BigInt(delta);
  insist(next >= 0n && next <= BigInt(Number.MAX_SAFE_INTEGER), 'RESOURCE_ARITHMETIC_OVERFLOW');
  return Number(next);
}
export function deriveOrdinaryFailurePlan(prior: InvocationProjection, event: InvocationEvent, facts: ReductionFacts) {
  validateInvocationState(prior);
  insist(event.event_type === 'INVOCATION_FAILURE_OBSERVED' && event.actor_category === 'CORE_WRITER'
    && event.granted_evidence_events === 0 && event.granted_evidence_bytes === 0
    && facts.grants.events === 0 && facts.grants.bytes === 0
    && event.secondary_evidence_kind === null && event.affected_permit_id === null
    && event.evidence_invocation_id === null && event.evidence_event_no === null
    && event.evidence_record_id === null && event.evidence_commit_id === null
    && !(event.failure_stage === 'CORE_PRE_DISPATCH' && event.failure_code === 'DISPATCH_PREVENTED'),
  'UNSUPPORTED_ORDINARY_FAILURE_LANE');
  insist(prior.origin !== 'RECOVERY_SURVIVOR' && prior.settled === 0
    && prior.disposition !== 'QUARANTINED_INVOCATION' && prior.failure_kind !== 'CORE_DISPATCH_PREVENTED',
  'UNSUPPORTED_ORDINARY_FAILURE_PRIOR');
  insist(event.event_id === invocationEventId(String(prior.id), exactSafeDelta(Number(prior.head_event_no), 1)),
    'NONCONTIGUOUS_EVENT');
  // Derive changes without reading event.result_projection. That supplied image
  // is compared only after all state changes and resource charges are computed.
  const next = { ...prior,
    head_event_no: event.event_no, head_event_id: event.event_id,
    disposition: prior.disposition === 'UNKNOWN_INVOCATION_OUTCOME' ? prior.disposition : 'KNOWN_INVOCATION_FAILURE',
    failure_observed: 1,
    failure_kind: prior.failure_observed === 0 ? 'INVOCATION_FAILURE' : prior.failure_kind,
    failure_stage: prior.failure_observed === 0 ? event.failure_stage : prior.failure_stage,
    failure_code: prior.failure_observed === 0 ? event.failure_code : prior.failure_code,
  };
  const cost = journalChargeBytes(event, next);
  next.reserved_evidence_events = exactSafeDelta(Number(prior.reserved_evidence_events), -1);
  next.reserved_evidence_bytes = exactSafeDelta(Number(prior.reserved_evidence_bytes), -cost);
  validateInvocationState(next);
  const expected = invocationProjectionImage(next);
  insist(expected === event.result_projection, 'PROJECTION_DIVERGENCE');
  // Existing logical reducer verifies typed null groups, scope, actual
  // observation and all unchanged fields independently of this SQL-lane plan.
  const verified = reduceInvocation(prior, event, facts);
  insist(invocationProjectionImage(verified) === expected, 'INDEPENDENT_REDUCER_DISAGREEMENT');
  return freezeData({
    kind: 'ORDINARY_FAILURE_REFERENCE_FREE_ZERO_GRANT', executable: false,
    evidenceValidation: 'Existing reduceInvocation validates typed evidence and exact observation; caller facts are not credentials',
    before: invocationProjectionImage(prior), after: expected,
    rowIdentities: { invocation: String(prior.id), event: String(event.event_id) },
    statements: ['INSERT invocation_evidence', 'AFTER INSERT UPDATE invocations exactly once'],
    resources: { journalEvents: 1, journalBodyBytes: cost, invocationEventHoldDelta: -1,
      invocationByteHoldDelta: -cost, permitHoldDelta: 0, payloadDelta: 0, release: 0,
      metadata: 'Journal indexes and stored/generated images remain an explicit unreserved physical obligation' },
    postconditions: ['Exact current Journal head and full generated Ledger image agree',
      'Other tables, identity, Candidate, receipt, ACK, settlement and holds remain unchanged'],
    rollback: 'Any statement/guard/postcondition failure rolls back the entire event transaction',
    commitUnknown: 'Expire owner context; fresh authorized inspection of original I/event; no redispatch',
    capacityStatus: 'NOT_RESERVED', accounting: { complete: false },
  } as const);
}
