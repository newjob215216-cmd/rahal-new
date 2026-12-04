/** A21 design data, not a database writer or credential issuer. */
import { freezeData } from '../serialization.ts';
import { INVOCATION_EVENTS } from './model.ts';
import { V2_FOREIGN_KEYS } from './sqlite.node.ts';
import { GUARDED_TABLES, type GuardedTable } from './guardSpecification.node.ts';
import { OPERATIONAL_PROPOSAL_RECONCILIATION } from './operationalGuards.node.ts';

export type EventType = typeof INVOCATION_EVENTS[number];
export const TRANSACTION_SCHEDULE = freezeData([
  'Validate actual Access/Writer/Recovery capability, not actor text',
  'BEGIN IMMEDIATE on the trusted owner connection',
  'Read actual Scope/Session/Stream/Invocation/owner/resource rows',
  'Check deterministic event identity and exact existing-event lookup',
  'For replay: verify original event, full history/image and authority; no INSERT or projection',
  'Independently reduce typed evidence and exact admitted resource inputs',
  'Insert Journal event; apply ordered projections under private operation context',
  'Verify full resulting rows, ownership, counters and accounting',
  'COMMIT; expire private context and every statement handle',
]);
const rules = [
  ['meta', 'Exclusive trusted initialization only; exact singleton, policy, incarnation and counters',
    'Preserve identity/incarnation/policy; exact validated namespace or publication increment only'],
  ['scopes', 'Fixture-compatible immutable attribution, epoch 1, revoked 0',
    'Preserve key/Account/Ride; revocation increments epoch and sets revoked atomically; no new issuer policy'],
  ['sessions', 'WRITE; exact Scope/Ride membership, OPEN and explicit Recovery epoch',
    'Only approved close/fence/quarantine/finalization; RECOVER fences; FINALIZE closes admission; immutable final Manifest'],
  ['streams', 'WRITE; OPEN/LIVE, explicit counter/Writer; one Adapter claim',
    'First Cut freezes H/counter/closed Writer; current fencing may advance without changing Cut or proving clean close'],
  ['rides', 'Accounted first durable preparation only; next ordinal is one',
    'First publication only; OLD equals historical maximum plus one, NEW equals OLD plus one; no retry allocation'],
  ['permits', 'Actual creating Invocation, holds and authority; provisional RESERVED/BOUND only if FK-valid within same event',
    'Preserve creator/identity/binding; exact owner images, state/phase, sticky failure/custody/holds; terminal quarantine'],
  ['records', 'First canonical durable preparation; exact owner, Scope/Ride, bytes/length/digest/provenance; exact unpublished image',
    'Supported lifecycle or first publication only; immutable bytes/custody/tuple/source/history; no purge or post-seal exception'],
  ['invocations', 'Event-one INVOCATION_ADMITTED projection only; independently reconstructed allocation',
    'Next independently reduced event only; original identity/number/Writer/ACK ownership and Model B settled refinements preserved'],
  ['invocation_evidence', 'Exact deterministic position, eligible actor/private context, typed null groups, resource admission and reduction',
    'Never: append-only, including no-op UPDATE'],
] as const;
export const NINE_TABLE_MUTATIONS = freezeData(rules.map(([table, insert, update]) => ({
  table: table as GuardedTable, insert, update, delete: 'Always reject',
  after: table === 'invocation_evidence' ? 'Apply complete validated ordered plan; mismatch aborts event and transaction' : null,
  replacement: 'Reject REPLACE/UPSERT identity replacement and hidden-rowid bypass before conflict processing',
  source: 'A21 §5; retained V2 declarations; accepted Option B; no new Scope S1–S4 policy',
})));

const events: readonly (readonly [EventType, readonly string[], readonly GuardedTable[], string, string])[] = [
  ['INVOCATION_ADMITTED', ['DURABLE_ADMISSION'], ['invocation_evidence', 'invocations', 'permits', 'streams', 'meta'],
    'P0; actual AllocationFacts and initial Permit; event one; ordinary or separately proved Survivor admission',
    'INITIAL_PERMIT_IMMEDIATE_FK_CYCLE'],
  ['ADAPTER_ADMISSION_REFUSED', ['ADAPTER_COMPLETION'], ['invocation_evidence', 'invocations'],
    'Coordinator admission, actual refused Adapter observation; no Candidate', 'SQL_REFUSAL_REDUCTION_AND_PERMIT_EFFECT'],
  ['CONSTRUCTION_FAILURE_OBSERVED', ['ADAPTER_COMPLETION'], ['invocation_evidence', 'invocations', 'permits'],
    'Actual construction failure with no Candidate; historical failure is sticky', 'SQL_CONSTRUCTION_OWNER_PLAN'],
  ['CANDIDATE_BOUND', ['ORIGINAL_CANONICAL_INPUT', 'ORIGINAL_SURVIVOR'], ['invocation_evidence', 'invocations', 'permits'],
    'Actual canonical bytes/custody and current original owner; no sequence/digest inference', 'SQL_INITIAL_BINDING_PLAN'],
  ['CANDIDATE_PREPARED', ['RETAINED_CANONICAL_CUSTODY'], ['invocation_evidence', 'invocations', 'permits', 'records', 'rides'],
    'Exact canonical owner and prepared bytes; first preparation or approved capacity-reacquired restoration', 'SQL_PREPARE_RESTORATION_ORDER'],
  ['EXISTING_CANDIDATE_MATCHED', ['ORIGINAL_CANONICAL_INPUT', 'ORIGINAL_SURVIVOR', 'RETAINED_CANONICAL_CUSTODY'],
    ['invocation_evidence', 'invocations', 'permits'], 'Full comparison with canonical P0; D8 resolving P1 stays non-owning', 'SQL_D8_RESOLUTION_AND_ONCE_ONLY_RELEASE'],
  ['EXISTING_PUBLICATION_MATCHED', ['EXISTING_PUBLICATION', 'ORIGINAL_CANONICAL_INPUT', 'RETAINED_CANONICAL_CUSTODY'],
    ['invocation_evidence', 'invocations', 'permits'], 'Verified original publication/bytes/custody; no new receipt or ordinal', 'SQL_EXISTING_PUBLICATION_OWNER_PLAN'],
  ['PUBLICATION_COMMITTED', ['PUBLICATION_TRANSACTION'], ['invocation_evidence', 'invocations', 'permits', 'records', 'rides', 'meta'],
    'Canonical PREPARED owner, exact next counters/receipt; one atomic publication', 'SQL_FIRST_PUBLICATION_EFFECT_SCHEDULE'],
  ['INVOCATION_FAILURE_OBSERVED', ['INVOCATION_FAILURE'], ['invocation_evidence', 'invocations'],
    'Reference-free zero-grant ordinary Writer lane only; OPEN unsealed context; non-D9A; unsettled, non-quarantined',
    'NATIVE_AUTHORITY_ABI_NOT_IMPLEMENTED'],
  ['OUTCOME_UNKNOWN_RECORDED', ['ADAPTER_COMPLETION', 'ORIGINAL_CANONICAL_INPUT', 'RETAINED_CANONICAL_CUSTODY',
    'ORIGINAL_SURVIVOR', 'AUTHORITATIVE_ABSENCE', 'PUBLICATION_TRANSACTION', 'EXISTING_PUBLICATION', 'INVOCATION_FAILURE', 'PROTOCOL_FAILURE'],
    ['invocation_evidence', 'invocations', 'permits'], 'Actual uncertainty; preserve unresolved holds/custody/history', 'SQL_UNKNOWN_OWNER_EFFECT_PLAN'],
  ['CANDIDATE_CONFLICT_RECORDED', ['PROTOCOL_FAILURE'], ['invocation_evidence', 'invocations', 'permits'],
    'Actual byte inequality only; Sequence A/B unresolved; no inferred Candidate', 'SQL_CONFLICT_PLAN_AND_SEQUENCE_POLICY'],
  ['INVOCATION_QUARANTINED', ['PROTOCOL_FAILURE', 'INVOCATION_FAILURE'], ['invocation_evidence', 'invocations', 'permits', 'records'],
    'Typed actual quarantine evidence; no reopening or terminal-label resource release', 'SQL_QUARANTINE_OWNER_PLAN'],
  ['RECOVERY_RESOLUTION_RECORDED', ['ADAPTER_COMPLETION', 'ORIGINAL_CANONICAL_INPUT', 'RETAINED_CANONICAL_CUSTODY',
    'ORIGINAL_SURVIVOR', 'AUTHORITATIVE_ABSENCE', 'PUBLICATION_TRANSACTION', 'EXISTING_PUBLICATION', 'INVOCATION_FAILURE', 'PROTOCOL_FAILURE'],
    ['invocation_evidence', 'invocations', 'permits', 'records'],
    'Current RECOVER/barrier/exclusion; original identities; Model B permits only supported settled refinement', 'SQL_RECOVERY_EFFECT_PLAN'],
  ['ACK_OBSERVED', ['CORE_ACK_OBSERVATION'], ['invocation_evidence', 'invocations'],
    'Actual original Invocation completion and own exact published receipt; not another Invocation ACK', 'SQL_EXACT_ACK_AUTHORITY'],
  ['INVOCATION_SETTLED', ['ACCOUNTED_SETTLEMENT'], ['invocation_evidence', 'invocations', 'permits'],
    'Actual once-only grants/conversion/release; all remaining obligations accounted; no default or zero-shape authority', 'SQL_SETTLEMENT_RESOURCE_PROOF'],
];

export const RESOURCE_DIMENSIONS = freezeData([
  'future_record_slots', 'future_ride_slots', 'future_permit_metadata', 'canonical_payload_bytes',
  'journal_events', 'journal_body_bytes', 'evidence_capacity', 'materialized_usage',
  'index_metadata', 'generated_image_metadata',
] as const);
export type ResourceDimension = typeof RESOURCE_DIMENSIONS[number];
export type SymbolicEffect = Readonly<{ dimension: ResourceDimension; expression: string; proof: string }>;
export const EVENT_MUTATION_SCHEDULES = freezeData(events.map(([event, evidence, possibleTables, prior, blocker]) => ({
  event, actors: event === 'RECOVERY_RESOLUTION_RECORDED' ? ['CORE_RECOVERY'] :
    event === 'INVOCATION_FAILURE_OBSERVED' || event === 'ADAPTER_ADMISSION_REFUSED' ||
      event === 'CONSTRUCTION_FAILURE_OBSERVED' || event === 'ACK_OBSERVED'
      ? ['CORE_WRITER'] : ['CORE_WRITER', 'CORE_RECOVERY'],
  capability: event === 'RECOVERY_RESOLUTION_RECORDED' ? 'RECOVER' :
    ['INVOCATION_FAILURE_OBSERVED', 'ADAPTER_ADMISSION_REFUSED', 'CONSTRUCTION_FAILURE_OBSERVED', 'ACK_OBSERVED'].includes(event)
      ? 'WRITE; ACK additionally requires original exact-I observation'
      : 'WRITE for ordinary Writer; applicable RECOVER proof for eligible Recovery branch only',
  context: 'Current Access + Writer or genuine Recovery/barrier context; actor labels confer no authority',
  evidence, prior,
  scopeChecks: ['actual Scope epoch/revoked', 'Session unsealed and exact Scope/Ride', 'Stream context', 'Invocation immutable original identity'],
  identity: 'invocationEventId(originalInvocationId, prior.head_event_no + 1); admission is event one',
  // Potential relational surfaces are not an executable UPDATE allowlist.
  possibleTables,
  oldImages: event === 'INVOCATION_ADMITTED' ? 'Proved absence of I/J; actual allocation rows; no fabricated Permit before image' :
    'Actual complete loaded rows and exact committed head, not caller result_projection',
  newImages: event === 'INVOCATION_FAILURE_OBSERVED' ? 'deriveOrdinaryFailurePlan computes all 42 Ledger fields; unchanged owner rows' :
    'model.ts reduceInvocation defines logical 42-field result; relational plan unresolved and must reject',
  unchanged: 'Every field not independently changed by the event is preserved; original ownership and numbering never transferred',
  permitImages: 'All-or-none affected_permit_id/permit_before/permit_after; exact 22-field actual before/derived after; absent for the supported failure lane',
  recordEffects: 'Canonical identity/custody/history unchanged unless separately specified and proven; no purge',
  counterEffects: event === 'PUBLICATION_COMMITTED' ? 'Exact once-only Ride/meta publication allocation; safe OLD+1 with historical maximum' : 'No publication allocation',
  resourceEffects: RESOURCE_DIMENSIONS.map(dimension => ({
    dimension,
    expression: dimension === 'journal_events' ? 'one newly appended event; replay zero' :
      dimension === 'journal_body_bytes' ? 'journalChargeBytes(event, independentlyDerivedProjection); replay zero' :
      event === 'INVOCATION_FAILURE_OBSERVED' && ['index_metadata', 'generated_image_metadata', 'materialized_usage'].includes(dimension)
        ? 'Exact new Journal/index/generated-image retained usage must be admitted; physical cost unresolved NOT_RESERVED, never zero by default' :
      event === 'INVOCATION_FAILURE_OBSERVED' && dimension === 'evidence_capacity'
        ? 'Convert one admitted Invocation event hold plus exact body bytes to usage; Permit holds unchanged; no duplicate charge' :
      event === 'INVOCATION_FAILURE_OBSERVED' ? 'zero new Record/Ride/Permit/payload allocation or release; existing holds preserved' :
        'requires exact separately verified event-specific effect; missing is NOT zero',
    proof: 'Dual Invocation/Permit owners; no quota/default price; actual usage, holds, index/generated images cannot be double charged',
  } satisfies SymbolicEffect)),
  foreignKeys: V2_FOREIGN_KEYS.filter(f => possibleTables.includes(f.table)).map(f => f.parentKey),
  transaction: TRANSACTION_SCHEDULE,
  replay: 'Verified read-only lookup; no second event, projection, ordinal, grant or release',
  ambiguousCommit: 'Invalidate context/connection; fresh authorized inspection of original identities; never redispatch or invent another event',
  directSql: 'Independent SQL guards plus private native row authority; no standalone actor/image authorization',
  sqlLane: event === 'INVOCATION_FAILURE_OBSERVED' ? 'ORDINARY_FAILURE_REFERENCE_FREE_ZERO_GRANT' : null,
  activation: 'REFUSED', blocker,
})));

/** Each exact edge remains independently addressable; FK timing is not changed.
 * No claim that all parents can actually be ordered in a creating transaction. */
export const FK_STATEMENT_ORDER = freezeData(V2_FOREIGN_KEYS.map((edge, position) => ({
  id: `retained-fk-${position + 1}`, edge,
  immediate: edge.timing === 'NOT DEFERRABLE INITIALLY IMMEDIATE',
  parentAvailability: edge.timing === 'NOT DEFERRABLE INITIALLY IMMEDIATE'
    ? 'Parent exact key must exist at completion of the modifying statement; MATCH SIMPLE NULL exemption only where actual schema permits'
    : 'Exact parent must exist by COMMIT; not permission to omit BEFORE trigger evidence',
  changedEvents: EVENT_MUTATION_SCHEDULES.filter(e => e.possibleTables.includes(edge.table)).map(e => e.event),
  beforeDependency: 'Validate actual OLD/current parent and independent intended NEW, not a fabricated future image',
  afterDependency: 'Project only when every immediate parent is already valid; abort on disagreement',
  commitCheck: edge.timing === 'DEFERRABLE INITIALLY DEFERRED' ? 'Required exact FK check at COMMIT' : 'Already statement-valid, still valid at COMMIT',
})));
export const INITIAL_ADMISSION_ORDER = freezeData({
  status: 'REFUSED',
  edges: V2_FOREIGN_KEYS.filter(f => ['permits', 'invocations', 'invocation_evidence'].includes(f.table)),
  investigation: [
    'P-first: immediate Permit.creator requires Invocation that does not yet exist',
    'I-first: retained immediate Ledger→Journal head FK requires event one first; initial canonical owner is NULL, not an invented Permit reference',
    'J-first: admission has no affected Permit; nullable owner/reference groups may be NULL, while J→I alone is deferred',
    'Provisional RESERVED Permit: creator FK still immediate; cannot invent permit_before or bypass creator',
    'AFTER trigger projection is not a general exemption from immediate statement constraints or BEFORE evidence requirements',
  ],
  candidateStatementOrder: [
    'J INSERT admission with no affected Permit and NULL owner references; requires independently bound allocation and planned initial Permit',
    'I INSERT exact reduced admission image, canonical owner NULL; J head now exists; no fake Permit before image',
    'P INSERT RESERVED from independently established initial facts; creating I and last J now exist; adapter requirement NULL where schema generates NULL',
    'Validate actual stream/meta allocation effects, all complete images and deferred J→I/Permit edges before COMMIT',
  ],
  candidateVerdict: 'Schema-derived candidate only, not proven executable: independent SQL validation/binding of initial allocation and exact admitted resource effects remain missing',
  missing: 'Approved exact event-first creation schedule and independently bound initial allocation/Permit facts satisfying every immediate edge',
  prohibited: ['FK retiming', 'foreign_keys=OFF', 'defer-all', 'fake before image', 'sixteenth event'],
});

export const OPERATIONAL_ENFORCEMENT_CROSSWALK = freezeData(Array.from({ length: 10 }, (_, n) => {
  const id = `G${n + 1}`;
  return {
    id,
    sqlGuards: OPERATIONAL_PROPOSAL_RECONCILIATION.filter(g => g.invariants.includes(id)).map(g => ({
      name: g.name, sha256: g.sha256, coverage: g.coverage,
    })),
    declarative: 'Exact retained V2 CHECK/FK/index inventory in G1_G10_RESPONSIBILITIES; stored shape is not authority',
    coreReducer: 'Existing reduceInvocation plus independent ordinary-failure derivation; no caller-image oracle',
    privateAuthority: 'RAHAL_V2_PRIVATE_OPERATION_V1; native implementation/qualification absent',
    loader: 'Actual consistent scoped rows, original observation/custody, complete history and admitted resource inputs; no public input becomes a credential',
    transaction: TRANSACTION_SCHEDULE,
    recoveryReplay: 'Original identity inspection after ambiguity; verified lookup only; no retry INSERT or release',
    complete: false,
    nonTriggerCompletenessClaim: 'NONE: no partial Core or declarative predicate substitutes for the complete invariant',
  };
}));

export function requireSupportedOperationalPath(event: EventType): void {
  // This check permits pure planning of the one SQL-described lane only. It is
  // not permission to open a DB, install guards or execute a plan.
  if (event !== 'INVOCATION_FAILURE_OBSERVED') {
    throw new Error(`UNRESOLVED_OPERATION:${event}:${EVENT_MUTATION_SCHEDULES.find(e => e.event === event)?.blocker ?? 'UNKNOWN_EVENT'}`);
  }
}
if (NINE_TABLE_MUTATIONS.length !== GUARDED_TABLES.length || EVENT_MUTATION_SCHEDULES.length !== INVOCATION_EVENTS.length) {
  throw new Error('INCOMPLETE_OPERATIONAL_CONTRACT');
}
