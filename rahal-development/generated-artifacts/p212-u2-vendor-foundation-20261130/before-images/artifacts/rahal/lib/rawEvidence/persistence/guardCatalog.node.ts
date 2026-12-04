import { createHash } from 'node:crypto';
import { freezeData } from '../serialization.ts';
import { V2_CATALOG_STAGES } from './catalogStage.node.ts';
import { V2_INDEXES, V2_INDEX_SQL, V2_TABLE_SQL } from './sqlite.node.ts';
import { INVOCATION_BALANCES, INVOCATION_FIELDS, JOURNAL_FIELDS } from './model.ts';
import { V2_DESIGN_GUARD_SPECIFICATION, requireV2OperationalGuardSpecification } from './guardSpecification.node.ts';
import { G1_G10_RESPONSIBILITIES, HISTORICAL_CANDIDATE_REGISTER,
  HISTORICAL_GUARD_BODY_EVIDENCE } from './guardResponsibilities.node.ts';
import { U3_OPERATIONAL_GUARD_SPECIFICATION, OPERATIONAL_PROPOSAL_RECONCILIATION } from './operationalGuards.node.ts';
import { EVENT_MUTATION_SCHEDULES, FK_STATEMENT_ORDER, INITIAL_ADMISSION_ORDER, NINE_TABLE_MUTATIONS,
  OPERATIONAL_ENFORCEMENT_CROSSWALK } from './operationalMutationContract.node.ts';

export type GuardRequirement = `G${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}`;
export type GuardDefinition = Readonly<{
  name: string;
  table: string;
  event: 'INSERT' | 'UPDATE' | 'DELETE';
  timing: 'BEFORE' | 'AFTER';
  when: string | null;
  body: string;
  sql: string;
  sha256: string;
  requirement: GuardRequirement;
  invariant: string;
  source: string;
  mutationSurface: string;
  sqlReason: string;
  cooperation: string;
  disposition: 'new' | 'retain' | 'replace';
}>;

const journalSource = 'V2 Schema and Authoritative Loader Contract §4.3 (G3); WP05 M-26/M-27';
const writerBoundary = 'This is a direct-mutation denial. Pair with the Journal INSERT collision and rowid-domain drafts; protect schema/connection authority. Ledger authorization is separate.';

// Determinate statement-local drafts, not the approved inventory. No production
// path imports these into DDL. Exact canonical bytes are UTF-8(sql), no newline
// or outer semicolon, matching the storage form for this proposed DDL.
export const JOURNAL_DENIAL_DRAFTS = freezeData([
  {
    name: 'v2_invocation_evidence_update_guard', table: 'invocation_evidence', event: 'UPDATE',
    timing: 'BEFORE', when: null, body: "SELECT RAISE(ABORT, 'V2_JOURNAL_UPDATE_FORBIDDEN');",
    sql: "CREATE TRIGGER v2_invocation_evidence_update_guard BEFORE UPDATE ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_UPDATE_FORBIDDEN'); END",
    sha256: '61f0e5606331b73d065a90ba71c31dbd7715ac6dcbd0d3043e5c49475c57cefb',
    requirement: 'G3', invariant: 'Reject every matched Journal row UPDATE, including a no-op.',
    source: journalSource, mutationSurface: 'Direct or trigger-issued UPDATE of invocation_evidence.',
    sqlReason: 'Row CHECKs cannot distinguish an old event from a legal-looking replacement image.',
    cooperation: writerBoundary, disposition: 'new',
  },
  {
    name: 'v2_invocation_evidence_delete_guard', table: 'invocation_evidence', event: 'DELETE',
    timing: 'BEFORE', when: null, body: "SELECT RAISE(ABORT, 'V2_JOURNAL_DELETE_FORBIDDEN');",
    sql: "CREATE TRIGGER v2_invocation_evidence_delete_guard BEFORE DELETE ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_DELETE_FORBIDDEN'); END",
    sha256: '6b87a991087595c664e03db3236eb539d71117c7a3ce6a8e9ffe9b406df91aea',
    requirement: 'G3', invariant: 'Reject every matched Journal row DELETE.',
    source: journalSource, mutationSurface: 'Direct or trigger-issued DELETE of invocation_evidence.',
    sqlReason: 'FKs can protect referenced rows, not every historical event.',
    cooperation: writerBoundary, disposition: 'new',
  },
] as const satisfies readonly GuardDefinition[]);

function deny(definition: Omit<GuardDefinition, 'body' | 'sql' | 'sha256' | 'disposition'>, message: string): GuardDefinition {
  const body = `SELECT RAISE(ABORT, '${message}');`;
  const { name, timing, event, table, when } = definition;
  const sql = `CREATE TRIGGER ${name} ${timing} ${event} ON ${table}${when === null ? '' : ` WHEN ${when}`} BEGIN ${body} END`;
  return { ...definition, body, sql, sha256: createHash('sha256').update(sql, 'utf8').digest('hex'), disposition: 'new' };
}

export const JOURNAL_CONFLICT_DRAFTS = freezeData([
  deny({
    name: 'v2_invocation_evidence_insert_collision_guard', table: 'invocation_evidence', event: 'INSERT', timing: 'BEFORE',
    when: 'EXISTS (SELECT 1 FROM invocation_evidence AS prior WHERE prior.rowid = NEW.rowid OR prior.event_id = NEW.event_id OR (prior.invocation_id = NEW.invocation_id AND prior.event_no = NEW.event_no))',
    requirement: 'G3', invariant: 'Reject an INSERT colliding with rowid, event identity, or Invocation event position before conflict processing.',
    source: `${journalSource}; retained Journal primary key and unique index inventory`,
    mutationSurface: 'Journal INSERT, including conflict algorithms and explicitly supplied hidden rowid.',
    sqlReason: 'Implicit replacement can remove a row without running its DELETE trigger.',
    cooperation: 'Require a fresh or independently verified positive-rowid base and the companion rowid-domain guard. Qualify omitted NEW.rowid behavior under the exact runtime. Core still authorizes genuinely new events; replay is read-only.',
  }, 'V2_JOURNAL_INSERT_COLLISION'),
  deny({
    name: 'v2_invocation_evidence_rowid_domain_guard', table: 'invocation_evidence', event: 'INSERT', timing: 'AFTER',
    when: 'NEW.rowid <= 0', requirement: 'G3', invariant: 'Persist only positive hidden Journal rowids in this draft design.',
    source: `${journalSource}; draft protection for the retained rowid-table layout`,
    mutationSurface: 'Resulting stored Journal rowid after an INSERT.',
    sqlReason: 'Exclude the omitted-rowid sentinel from existing rows; AFTER sees the assigned rowid.',
    cooperation: 'New internal restriction requires review; do not repair or reinterpret old rows. No rowid is added to the persisted projection.',
  }, 'V2_JOURNAL_ROWID_NONPOSITIVE'),
]);

export const RETAINED_MUTATION_DRAFTS = freezeData([
  deny({
    name: 'v2_invocations_delete_guard', table: 'invocations', event: 'DELETE', timing: 'BEFORE', when: null,
    requirement: 'G3', invariant: 'Reject direct deletion of an existing Ledger row in the admitted workflow.',
    source: 'V2 Schema and Authoritative Loader Contract §4.3 (G3); WP05 M-24; dependency continuation §8.2 #24',
    mutationSurface: 'Matched DELETE against invocations; not an INSERT conflict guard.',
    sqlReason: 'Referenced-row checks do not authorize or deny every direct Ledger deletion.',
    cooperation: 'No supported live Ledger erasure. A general cleanup contract is unresolved. Ledger INSERT/UPDATE and implicit replacement remain gated on the authorized event binding.',
  }, 'V2_LEDGER_DELETE_FORBIDDEN'),
  deny({
    name: 'v2_permits_creator_immutable_guard', table: 'permits', event: 'UPDATE', timing: 'BEFORE',
    when: 'NEW.creating_invocation_id IS NOT OLD.creating_invocation_id',
    requirement: 'G4', invariant: 'An existing Permit cannot change its creator through UPDATE.',
    source: 'V2 Schema and Authoritative Loader Contract §4.3 (G4); P1 §2.1',
    mutationSurface: 'Permit UPDATE including UPDATE OR REPLACE.',
    sqlReason: 'A valid FK to a different creator is not proof that a creator change is lawful.',
    cooperation: 'Core must prove authorized creation, Candidate ownership, other immutable facts, and reject delete/reinsert or replacement. Historical bodies are not reused.',
  }, 'V2_PERMIT_CREATOR_IMMUTABLE'),
  deny({
    name: 'v2_records_quarantine_terminal_guard', table: 'records', event: 'UPDATE', timing: 'BEFORE',
    when: "OLD.lifecycle_state = 'QUARANTINED' AND NEW.lifecycle_state IS NOT OLD.lifecycle_state",
    requirement: 'G5', invariant: 'An existing quarantined Record cannot transition out of quarantine through UPDATE.',
    source: 'V2 Schema and Authoritative Loader Contract §3.7 and §4.3 (G5); RL',
    mutationSurface: 'Record UPDATE after quarantine.',
    sqlReason: 'Single-row state/phase checks do not compare OLD lifecycle state.',
    cooperation: 'Core proves lawful quarantine/restoration, retains other historical fields, and blocks unsupported replacement/removal.',
  }, 'V2_RECORD_QUARANTINE_TERMINAL'),
  deny({
    name: 'v2_records_published_receipt_immutable_guard', table: 'records', event: 'UPDATE', timing: 'BEFORE',
    when: 'OLD.published = 1 AND (NEW.published IS NOT OLD.published OR NEW.commit_id IS NOT OLD.commit_id OR NEW.ordinal IS NOT OLD.ordinal OR NEW.publication_counter IS NOT OLD.publication_counter)',
    requirement: 'G6', invariant: 'Do not unpublish or reassign an established commit, ordinal or publication counter through UPDATE.',
    source: 'V2 Schema and Authoritative Loader Contract §3.7 and §4.3 (G6); CA §§1/5; A §6.4',
    mutationSurface: 'Record UPDATE after publication; does not deny changing retained bytes during separately authorized purge.',
    sqlReason: 'Current uniqueness does not protect an earlier receipt.',
    cooperation: 'Core binds source events and first publication, enforces the full immutable receipt and ownership, and blocks delete/replacement.',
  }, 'V2_PUBLISHED_RECEIPT_IMMUTABLE'),
  deny({
    name: 'v2_meta_monotonic_identity_guard', table: 'meta', event: 'UPDATE', timing: 'BEFORE',
    when: 'NEW.incarnation IS NOT OLD.incarnation OR NEW.next_namespace < OLD.next_namespace OR NEW.next_publication < OLD.next_publication',
    requirement: 'G7', invariant: 'No incarnation change or counter rollback through UPDATE.',
    source: 'V2 Schema and Authoritative Loader Contract §3.1 and §4.3 (G7); P1 §1.2',
    mutationSurface: 'Singleton metadata UPDATE.',
    sqlReason: 'Range and nonempty checks cannot compare prior stored values.',
    cooperation: 'Core authorizes exact positive allocator deltas and initial identity; enforce no deletion/replacement/reset. Retained CHECK provides the upper bounds.',
  }, 'V2_META_MONOTONIC_IDENTITY'),
  deny({
    name: 'v2_streams_first_cut_immutable_guard', table: 'streams', event: 'UPDATE', timing: 'BEFORE',
    when: "OLD.admission_state = 'CLOSED' AND (NEW.admission_state IS NOT OLD.admission_state OR NEW.close_high_water IS NOT OLD.close_high_water OR NEW.closed_writer_epoch IS NOT OLD.closed_writer_epoch OR NEW.gate_close_kind IS NOT OLD.gate_close_kind OR NEW.next_invocation IS NOT OLD.next_invocation)",
    requirement: 'G8', invariant: 'A closed Stream cannot reopen or rewrite its first Cut, closed Writer, close kind or ordinary counter through UPDATE.',
    source: 'V2 Schema and Authoritative Loader Contract §3.4 and §4.3 (G8); P1 §2; A §6.3/6.7',
    mutationSurface: 'Stream UPDATE after first Cut.',
    sqlReason: 'A valid closed row can still encode a different Cut.',
    cooperation: 'Core proves the first Cut snapshot and eligible admission/Survivor numbering. This does not choose Sequence A/B or a Close alternative, or guard DELETE/REPLACE.',
  }, 'V2_STREAM_FIRST_CUT_IMMUTABLE'),
  deny({
    name: 'v2_sessions_final_evidence_immutable_guard', table: 'sessions', event: 'UPDATE', timing: 'BEFORE',
    when: "OLD.state IN ('FINALIZED_COMPLETE', 'FINALIZED_WITH_DECLARED_LOSS', 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN') AND (NEW.state IS NOT OLD.state OR NEW.manifest IS NOT OLD.manifest)",
    requirement: 'G10', invariant: 'An established terminal Session state and Manifest cannot change through UPDATE.',
    source: 'V2 Schema and Authoritative Loader Contract §3.3 and §4.3 (G10); P1 §4',
    mutationSurface: 'Session UPDATE after finalization.',
    sqlReason: 'A nonempty different Manifest can satisfy existing row checks.',
    cooperation: 'Core proves replay and obligations before finalization. Additional enforcement must reject post-seal events and replacement/deletion.',
  }, 'V2_SESSION_FINAL_EVIDENCE_IMMUTABLE'),
]);

const applySource = 'Mutation Guard Design §§4–5/7; V2 Schema and Authoritative Loader Contract §§4.2–4.3/12, T05; retained t_fk_invocations_head_projection';
const sameScopedHead = (ledger: 'OLD' | 'NEW', journal: string) =>
  `${journal}.invocation_id = ${ledger}.id AND ${journal}.scope_key = ${ledger}.scope_key AND ${journal}.session_id = ${ledger}.session_id AND ${journal}.stream_id = ${ledger}.stream_id AND ${journal}.original_writer_epoch = ${ledger}.original_writer_epoch AND ${journal}.event_no = ${ledger}.head_event_no AND ${journal}.event_id = ${ledger}.head_event_id AND ${journal}.result_projection = ${ledger}.row_projection COLLATE BINARY`;

export const EVENT_FIRST_BINDING_DRAFTS = freezeData([
  deny({
    name: 'v2_journal_contiguous_head_guard', table: 'invocation_evidence', event: 'INSERT', timing: 'BEFORE',
    when: `NEW.event_id IS NOT ('raw-invocation-event:v1:' || json_array(NEW.invocation_id, NEW.event_no)) OR CASE WHEN NEW.event_type = 'INVOCATION_ADMITTED' THEN NEW.event_no IS NOT 1 OR EXISTS (SELECT 1 FROM invocations AS i WHERE i.id = NEW.invocation_id) ELSE NOT EXISTS (SELECT 1 FROM invocations AS i JOIN invocation_evidence AS j ON j.invocation_id = i.id AND j.event_no = i.head_event_no AND j.event_id = i.head_event_id AND j.result_projection = i.row_projection COLLATE BINARY WHERE i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND j.scope_key = i.scope_key AND j.session_id = i.session_id AND j.stream_id = i.stream_id AND j.original_writer_epoch = i.original_writer_epoch AND NEW.event_no = i.head_event_no + 1 AND NOT EXISTS (SELECT 1 FROM invocation_evidence AS ahead WHERE ahead.invocation_id = i.id AND ahead.event_no > i.head_event_no)) END`,
    requirement: 'G1', invariant: 'Admission alone starts at one; continuation requires the exact current scoped head, BINARY image and next position.',
    source: applySource, mutationSurface: 'Journal INSERT, without admitting a database write based on this predicate alone.',
    sqlReason: 'Uniqueness and a head FK cannot require a contiguous append against the actual current head.',
    cooperation: 'Compose with independent typed transition, current authority, full image and charge checks before any apply. Replay looks up the committed event without INSERT.',
  }, 'V2_JOURNAL_HEAD_MISMATCH'),
  deny({
    name: 'v2_ledger_insert_collision_guard', table: 'invocations', event: 'INSERT', timing: 'BEFORE',
    when: 'EXISTS (SELECT 1 FROM invocations AS prior WHERE prior.rowid = NEW.rowid OR prior.id = NEW.id OR (prior.stream_id = NEW.stream_id AND prior.invocation_no = NEW.invocation_no))',
    requirement: 'G3', invariant: 'No insert can replace an existing Ledger row at a retained unique key or hidden rowid.',
    source: `${applySource}; retained Invocation primary key and unique indexes`, mutationSurface: 'INSERT with any conflict algorithm, including implicit Ledger deletion.',
    sqlReason: 'Every retained explicit unique index includes id or the entire Stream-number pair; rowid is independent.',
    cooperation: 'Preserve a fresh or verified positive-rowid base; pair with the after-insert guard and qualify omitted rowid on the pinned runtime. Collision-free is not authorized.',
  }, 'V2_LEDGER_INSERT_COLLISION'),
  deny({
    name: 'v2_ledger_initial_head_guard', table: 'invocations', event: 'INSERT', timing: 'AFTER',
    when: `NEW.rowid <= 0 OR NEW.head_event_no IS NOT 1 OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE ${sameScopedHead('NEW', 'j')} AND j.event_type = 'INVOCATION_ADMITTED')`,
    requirement: 'G2', invariant: 'An inserted Ledger row has a positive rowid and binds its full generated image to scoped admission at position one.',
    source: applySource, mutationSurface: 'Ledger INSERT after generated image materialization.',
    sqlReason: 'A reference to any later Journal head cannot stand in for first admission.',
    cooperation: 'An exact event/image pair is a necessary postcondition, never proof that the Journal validated or originated the write. The independent BEFORE validator and AFTER apply are not supplied by this definition.',
  }, 'V2_LEDGER_INITIAL_HEAD_MISMATCH'),
  deny({
    name: 'v2_ledger_advance_guard', table: 'invocations', event: 'UPDATE', timing: 'BEFORE',
    when: `NEW.rowid IS NOT OLD.rowid OR NEW.id IS NOT OLD.id OR NEW.scope_key IS NOT OLD.scope_key OR NEW.session_id IS NOT OLD.session_id OR NEW.stream_id IS NOT OLD.stream_id OR NEW.original_writer_epoch IS NOT OLD.original_writer_epoch OR NEW.invocation_no IS NOT OLD.invocation_no OR NEW.origin IS NOT OLD.origin OR NEW.creation_counter IS NOT OLD.creation_counter OR NEW.related_invocation_id IS NOT OLD.related_invocation_id OR NEW.head_event_no IS NOT (OLD.head_event_no + 1) OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE ${sameScopedHead('OLD', 'j')})`,
    requirement: 'G3', invariant: 'Advance only from a bound old head and never change original identity, stream position or hidden rowid.',
    source: applySource, mutationSurface: 'Ledger UPDATE, including UPDATE OR REPLACE and key collisions.',
    sqlReason: 'An identity rewrite to a conflicting unique key must fail before conflict processing.',
    cooperation: 'Pair with exact new-head consistency and independent event-first authorization; a syntactically eligible UPDATE is not permission.',
  }, 'V2_LEDGER_ADVANCE_MISMATCH'),
  deny({
    name: 'v2_ledger_result_head_guard', table: 'invocations', event: 'UPDATE', timing: 'AFTER',
    when: `NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE ${sameScopedHead('NEW', 'j')} AND j.event_type <> 'INVOCATION_ADMITTED')`,
    requirement: 'G2', invariant: 'A new Ledger head binds the full post-update generated image to a scoped non-admission event.',
    source: applySource, mutationSurface: 'Ledger UPDATE after generated image materialization.',
    sqlReason: 'An advancing number alone does not bind the new head or full row image.',
    cooperation: 'No supplied image establishes authority. Requires the independent transition validator and the event-triggered apply; do not install as a standalone policy.',
  }, 'V2_LEDGER_RESULT_HEAD_MISMATCH'),
]);

// One relationally derivable lane, not a general authorization interface.
// Nonzero grants, reference-bearing events, recovery and D9A are not in it.
const ordinaryFailureAbsent = [
  'secondary_evidence_kind', 'affected_permit_id', 'evidence_invocation_id', 'evidence_event_no',
  'evidence_record_id', 'evidence_commit_id',
];
const ordinaryFailureLane = [
  "NEW.event_type = 'INVOCATION_FAILURE_OBSERVED'", "NEW.actor_category = 'CORE_WRITER'",
  "NOT (NEW.failure_stage IS 'CORE_PRE_DISPATCH' AND NEW.failure_code IS 'DISPATCH_PREVENTED')",
  'NEW.granted_evidence_events = 0', 'NEW.granted_evidence_bytes = 0',
  ...ordinaryFailureAbsent.map(f => `NEW.${f} IS NULL`),
].join(' AND ');
const ordinaryFailureTyped = new Set([
  'event_id', 'invocation_id', 'event_no', 'event_type', 'actor_category', 'scope_key', 'session_id',
  'stream_id', 'original_writer_epoch', 'evidence_kind', 'comparison_result', 'failure_stage', 'failure_code',
  'granted_evidence_events', 'granted_evidence_bytes', 'result_projection',
]);
const failureChanges: Partial<Record<typeof INVOCATION_FIELDS[number], string>> = {
  head_event_no: 'NEW.event_no', head_event_id: 'NEW.event_id',
  disposition: "CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END",
  failure_observed: '1',
  failure_kind: "CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END",
  failure_stage: 'CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END',
  failure_code: 'CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END',
  reserved_evidence_events: 'i.reserved_evidence_events - 1',
};
const sqlImage = (fields: readonly string[], value: (field: string) => string) =>
  `json_object(${fields.map(f => `'${f}', ${value(f)}`).join(', ')})`;
const maskedFailureImage = sqlImage(INVOCATION_FIELDS, f =>
  (INVOCATION_BALANCES as readonly string[]).includes(f) ? '9007199254740991' :
    failureChanges[f as keyof typeof failureChanges] ?? `i.${f}`);
const ordinaryFailureCharge = `length(CAST(${sqlImage(JOURNAL_FIELDS, f =>
  // Concatenation strips the SQLite JSON subtype: result_projection is
  // charged as escaped TEXT, not as an embedded JSON object.
  f === 'result_projection' ? `(${maskedFailureImage} || '')` : `NEW.${f}`)} AS BLOB))`;
failureChanges.reserved_evidence_bytes = `i.reserved_evidence_bytes - ${ordinaryFailureCharge}`;
const ordinaryFailureImage = sqlImage(INVOCATION_FIELDS, f => failureChanges[f as keyof typeof failureChanges] ?? `i.${f}`);
const ordinaryFailureBase = `i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND i.head_event_no + 1 = NEW.event_no`;
const ordinaryFailureWriter = `EXISTS (SELECT 1 FROM streams AS st JOIN sessions AS se ON se.id = st.session_id JOIN scopes AS s ON s.key = se.scope_key WHERE st.id = i.stream_id AND se.id = i.session_id AND s.key = i.scope_key AND s.revoked = 0 AND st.epoch = NEW.original_writer_epoch AND st.claimed = 1 AND st.admission_state = 'OPEN' AND se.state = 'OPEN')`;

export const ORDINARY_FAILURE_DRAFTS = freezeData([
  deny({
    name: 'v2_journal_ordinary_failure_image_guard', table: 'invocation_evidence', event: 'INSERT', timing: 'BEFORE',
    when: `${ordinaryFailureLane} AND (NEW.evidence_kind IS NOT 'INVOCATION_FAILURE' OR NEW.comparison_result IS NOT 'NOT_PERFORMED' OR coalesce(length(CAST(NEW.failure_stage AS BLOB)), 0) = 0 OR coalesce(length(CAST(NEW.failure_code AS BLOB)), 0) = 0 OR ${JOURNAL_FIELDS.filter(f => !ordinaryFailureTyped.has(f)).map(f => `NEW.${f} IS NOT NULL`).join(' OR ')} OR NOT EXISTS (SELECT 1 FROM invocations AS i WHERE ${ordinaryFailureBase} AND ${ordinaryFailureWriter} AND i.origin <> 'RECOVERY_SURVIVOR' AND i.settled = 0 AND i.disposition <> 'QUARANTINED_INVOCATION' AND i.failure_kind IS NOT 'CORE_DISPATCH_PREVENTED' AND i.reserved_evidence_events >= 1 AND i.reserved_evidence_bytes >= ${ordinaryFailureCharge} AND ${ordinaryFailureImage} = NEW.result_projection COLLATE BINARY))`,
    requirement: 'G1', invariant: 'For a reference-free zero-grant ordinary Writer failure, independently derive the full logical image, preserve sticky failure and charge the canonical UTF-8 bytes.',
    source: `${applySource}; Mutation Guard Design §6; model.ts reduceInvocation ordinary INVOCATION_FAILURE_OBSERVED and journalChargeImage`,
    mutationSurface: 'Narrow non-D9A ordinary failure lane only, with UTF-8 storage and an open, claimed Writer in an open Session. No post-Cut policy is selected.',
    sqlReason: 'A JSON CHECK for failure_observed cannot prove the full independently reduced image.',
    cooperation: 'Requires Core to prove current Writer authority and the actual observation; does not authorize other lanes or prove physical allocation. Pair with contiguous-head and applicable durable authority checks.',
  }, 'V2_ORDINARY_FAILURE_IMAGE_MISMATCH'),
  (() => {
    const name = 'v2_journal_apply_ordinary_failure';
    // SQLite trigger UPDATE syntax does not accept an alias on its target.
    const update = `${Object.entries(failureChanges).map(([field, value]) => `${field} = ${value}`).join(', ')} WHERE ${ordinaryFailureBase}`
      .replace(/\bi\./g, 'invocations.');
    const body = `UPDATE invocations SET ${update}; SELECT CASE WHEN changes() <> 1 THEN RAISE(ABORT, 'V2_ORDINARY_FAILURE_APPLY_MISMATCH') END;`;
    const sql = `CREATE TRIGGER ${name} AFTER INSERT ON invocation_evidence WHEN ${ordinaryFailureLane} BEGIN ${body} END`;
    return {
      name, table: 'invocation_evidence', event: 'INSERT', timing: 'AFTER', when: ordinaryFailureLane, body, sql,
      sha256: createHash('sha256').update(sql, 'utf8').digest('hex'), requirement: 'G2',
      invariant: 'Apply exactly one independently reduced ordinary-failure projection against the previous head, leaving unrelated fields untouched.',
      source: applySource, mutationSurface: 'Journal AFTER INSERT, narrow ordinary-failure lane only.',
      sqlReason: 'An FK cannot perform the atomic scoped head and logical-reservation update.',
      cooperation: 'Requires the corresponding BEFORE checks, the Ledger guards and an authorized write boundary. This draft is not a complete or standalone installation.',
      disposition: 'new',
    } as const satisfies GuardDefinition;
  })(),
]);

const changedFields = (fields: readonly string[]) => fields.map(field => `NEW.${field} IS NOT OLD.${field}`).join(' OR ');

export const HISTORICAL_FACT_DRAFTS = freezeData([
  deny({
    name: 'v2_permits_bound_candidate_immutable_guard', table: 'permits', event: 'UPDATE', timing: 'BEFORE',
    when: `OLD.record_id IS NOT NULL AND (${changedFields(['record_id', 'sequence', 'kind', 'candidate_length', 'candidate_digest'])})`,
    requirement: 'G4', invariant: 'A Permit with a bound Candidate cannot change or clear that Candidate tuple through UPDATE.',
    source: 'V2 Schema and Authoritative Loader Contract §§3.6, 4.3 (G4); Mutation Guard Design §5: once bound, Candidate/owner identity cannot change.',
    mutationSurface: 'Permit UPDATE of established Candidate identity, including UPDATE OR REPLACE.',
    sqlReason: 'A new complete unique Candidate group can satisfy retained shape and uniqueness checks while rewriting history. A new independent denial is required; neither historical Permit body targets the retained edition.',
    cooperation: 'First binding requires separately authorized typed evidence and loader checks. D8 P1 remains non-owning. This draft does not authorize creation, replacement, or deletion.',
  }, 'V2_PERMIT_CANDIDATE_IMMUTABLE'),
  deny({
    name: 'v2_records_source_events_immutable_guard', table: 'records', event: 'UPDATE', timing: 'BEFORE',
    when: `(OLD.preparation_event_id IS NOT NULL AND (${changedFields(['preparing_invocation_id', 'preparation_event_id'])})) OR (OLD.published = 1 AND (${changedFields(['publication_invocation_id', 'publication_event_id'])}))`,
    requirement: 'G6', invariant: 'An established preparation source and published event source cannot be reassigned through UPDATE.',
    source: 'V2 Schema and Authoritative Loader Contract §§3.7, 4.3 (G6); CA §§1/5; A §6.4.',
    mutationSurface: 'Record UPDATE of preparation or publication source identity; does not block independent authorized purge of bytes.',
    sqlReason: 'FK consistency can still allow redirection to another existing scoped event. A separate OLD/NEW denial preserves established source identity.',
    cooperation: 'Core proves first preparation/publication, verifies exact scoped evidence, and guards deletion and replacement. Pair with existing receipt protection; does not allocate a counter or a Ride.',
  }, 'V2_RECORD_SOURCE_EVENTS_IMMUTABLE'),
  deny({
    name: 'v2_invocations_settlement_sticky_guard', table: 'invocations', event: 'UPDATE', timing: 'BEFORE',
    when: 'OLD.settled = 1 AND NEW.settled IS NOT OLD.settled',
    requirement: 'G9', invariant: 'An established settlement flag cannot be cleared through UPDATE.',
    source: 'V2 Schema and Authoritative Loader Contract §§3.8, 4.3 (G9); Mutation Guard Design §5; model.ts reduceInvocation (settled transition).',
    mutationSurface: 'Ledger UPDATE after settlement, including UPDATE OR REPLACE.',
    sqlReason: 'The retained settled-zero-balance CHECK says nothing about reopening an already-settled obligation.',
    cooperation: 'A supported refinement may preserve settlement. Core and the SQL event path must independently prove initial settlement, grants and exactly-once resource effects. This draft does not deny replacement or authorize any release.',
  }, 'V2_LEDGER_SETTLEMENT_STICKY'),
]);

export const GUARD_DRAFTS = freezeData([
  ...JOURNAL_DENIAL_DRAFTS, ...JOURNAL_CONFLICT_DRAFTS, ...RETAINED_MUTATION_DRAFTS, ...EVENT_FIRST_BINDING_DRAFTS,
  ...ORDINARY_FAILURE_DRAFTS, ...HISTORICAL_FACT_DRAFTS,
]);

// These decisions cover only the named predicates. None is a disposition that
// the entire associated G requirement can safely omit transition enforcement.
export const RETAINED_NON_TRIGGER_COVERAGE = freezeData([
  { requirement: 'G1', constraints: ['t_events_id', 'journal_invocation_event'],
    enforced: 'Canonical event ID and at most one existing row per Invocation and event position.',
    boundary: 'CHECK/unique index on admitted connections; does not establish next position or authority.' },
  { requirement: 'G2', constraints: ['t_fk_invocations_head_projection'],
    enforced: 'The stored Projection binds to the referenced Journal head identity and image.',
    boundary: 'Requires effective FK enforcement; does not establish legal reduction or write authority.' },
  { requirement: 'G4', constraints: ['t_permits_candidate_group', 't_permits_candidate_domain', 'permits_candidate_owner', 'permits_candidate_record'],
    enforced: 'Candidate fields are all present or all absent; retained non-null Candidate keys are unique.',
    boundary: 'CHECK and partial unique indexes cover stored shape only, not immutable ownership.' },
  { requirement: 'G5', constraints: ['t_permits_state_phase', 't_fk_records_owner_active_state', 't_fk_records_owner_confirmed_phase'],
    enforced: 'Checks the retained Permit state/phase pairs and requires a populated Record owner reference to agree with the Permit active state and confirmed phase.',
    boundary: 'Requires effective FK enforcement; does not establish legal restoration or terminal quarantine.' },
  { requirement: 'G6', constraints: ['r_publication', 'publication_identity', 'publication_counter_identity', 'ride_sequence'],
    enforced: 'Publication shape and simultaneous uniqueness of non-null publication identity, counter and ride ordinal.',
    boundary: 'CHECK and partial unique indexes, not atomic allocation or immutable history.' },
  { requirement: 'G7', constraints: ['m_id', 'm_version', 'm_identity', 'm_counters'],
    enforced: 'Fixed singleton ID, version, schema identity and positive safe-integer counter bounds.',
    boundary: 'CHECK predicates on retained STRICT rows; not an authorization, monotonicity, or header/profile proof.' },
  { requirement: 'G8', constraints: ['st_gate'],
    enforced: 'A closed Stream has a bounded high-water mark and ordinary next number equal to H + 1.',
    boundary: 'Shape only; cannot prove which cut was first or authorize a Survivor.' },
  { requirement: 'G9', constraints: ['t_invocations_settled_reservations'],
    enforced: 'A settled Invocation has zero values in all five reservation fields.',
    boundary: 'Shape only; does not establish sufficient capacity, an authorized release, or exactly-once effects.' },
  { requirement: 'G10', constraints: ['se_manifest'],
    enforced: 'Finalized states require a nonempty Manifest; the listed nonfinal states require NULL.',
    boundary: 'Shape only; cannot replay history or establish that finalization obligations were discharged.' },
] as const);

/** The source is authoritative; hash the exact retained bytes, not a restated
 * predicate. A table constraint is the retained fragment without indentation
 * or list separator; an explicit index is its exact retained statement. */
export const NON_TRIGGER_DDL_EVIDENCE = freezeData(RETAINED_NON_TRIGGER_COVERAGE.map(entry => ({
  ...entry,
  mutationSurface: 'INSERT and UPDATE stored images for the named predicates only; not historical OLD/NEW legality or DELETE authorization.',
  mechanism: 'Exact retained CHECK, generated-image relationship, FK or unique-index declaration below.',
  evidence: 'sqlite.node.ts V2_TABLE_SQL/V2_INDEX_SQL; authoritative loader contract §3 and §4.3.',
  reasonNoSeparateTrigger: 'The declarative predicate itself needs no duplicate trigger. Its associated G requirement still needs the missing transition/authority enforcement.',
  directSqlBypass: 'Admitted connections must enforce FKs and CHECKs, protect schema and prohibit writable_schema/ignore_check_constraints bypass. Uniqueness and row validity do not prove current authority, immutable history, or release.',
  u3Responsibility: 'Verify exact schema and connection settings before write admission; compose with independent event reduction and trusted Core authority. Deny all unsupported paths.',
  definitions: entry.constraints.map(name => {
    const index = V2_INDEXES.findIndex(i => i.name === name);
    const checks = Object.entries(V2_TABLE_SQL).flatMap(([table, sql]) =>
      sql.split('\n').map(line => line.trim()).filter(line => line.startsWith(`CONSTRAINT ${name} `))
        .map(line => ({ table, ddl: line.replace(/,$/, '') })));
    if (checks.length + Number(index !== -1) !== 1) throw new Error(`UNRESOLVED_CONSTRAINT_SOURCE:${name}`);
    const { table, ddl } = index === -1 ? checks[0] : { table: V2_INDEXES[index].table, ddl: V2_INDEX_SQL[index] };
    return { name, table, kind: index === -1 ? 'table-constraint' : 'index',
      ddl, sha256: createHash('sha256').update(ddl, 'utf8').digest('hex') };
  }),
})));

export const LEDGER_AUTHORITY_SPECIFICATION = freezeData({
  delete: { phase: 'No admitted live erasure path', draft: 'v2_invocations_delete_guard',
    missing: 'Approved cleanup contract and preservation against implicit replacement/authority bypass.' },
  insert: {
    phase: 'Event-first initial admission; no existing Ledger head for that Invocation.',
    relationship: 'First event at position 1; exact independently derived initial row with matching Invocation/scope/Session/Stream/original Writer and evidence-bound result.',
    retained: 'Deferred Journal-to-Ledger identity plus exact Ledger-to-Journal projection reference.',
    forbidden: 'Direct or conflict-replacement creation based on a caller image, matching FK alone or actor label.',
    missing: 'The pure initial reducer takes AllocationFacts, an initial Permit and grants as separate inputs. The Journal fields do not independently bind the complete allocation/reservation plan. The required validated Journal AFTER INSERT creation is not implemented.',
  },
  update: {
    phase: 'An authorized next event after the actual current Journal head; read-only replay makes no mutation.',
    relationship: 'Preserve original identity and ownership; advance exactly one position and apply only the independently reduced full Projection and ordered side effects.',
    retained: 'Generated STORED row_projection and retained Journal head, scope and owner FKs.',
    forbidden: 'Direct update, head rewind/jump, supplied-image authorization, hidden release or UPDATE OR REPLACE bypass.',
    missing: 'The pure reducer exists. A narrow ordinary-failure SQL validator/apply is drafted; remaining fact loader, SQL transitions/charges and apply paths are not implemented. Relational head/image drafts alone are not authorization.',
  },
  source: 'V2 Schema and Authoritative Loader Contract §4.2–4.3 (G1–G3), T05; WP05 M-22–M-24; dependency continuation §8.2 #22–24',
  coreBoundary: {
    invariant: 'Live Access, Writer or Recovery proof, trusted Frame and original observation/custody are Core-owned facts, not SQL credentials.',
    source: 'Mutation Guard Design §§4, 7; V2 Schema and Authoritative Loader Contract §7 (Access and original association); persistence/namespace.ts Authority.check and Namespaces.checkWriter.',
    missing: 'No approved protected writer/connection binding lets the definitions distinguish the exact current Core operation from independent SQL with matching persisted facts. No supported trigger-call ABI/flags are established; dependency continuation lines 1178–1187 leaves them open.',
    refusal: 'Do not expose the draft definitions as an approved executable catalog or use A11 fixture application as production authorization.',
  },
  status: 'UNRESOLVED',
} as const);

export const GUARD_REQUIREMENT_GAPS = freezeData([
  { id: 'G1', invariant: 'Independently validate and reduce the next Journal event.',
    missing: 'Trusted typed event/reducer binding, exact result and charge verification at INSERT.' },
  { id: 'G2', invariant: 'Apply only the exact Journal-authorized Ledger result atomically.',
    missing: 'Approved Ledger mutation binding and ordered intermediate SQL effects.' },
  { id: 'G3', invariant: 'Journal append only; Ledger changes require authority.',
    missing: 'Review of Journal collision/rowid drafts and durable authority boundary; exact authorized Ledger INSERT/UPDATE and replacement denial.' },
  { id: 'G4', invariant: 'Immutable creation and Candidate ownership; non-owning D8 P1.',
    missing: 'Approved OLD/NEW owner transition and initial owner-creation statement order.' },
  { id: 'G5', invariant: 'Legal Permit/Record lifecycle, proven restoration, terminal quarantine.',
    missing: 'Exact restoration evidence binding and transition deadline, including unresolved D9A exclusions.' },
  { id: 'G6', invariant: 'Atomic one-time publication and immutable receipt/history.',
    missing: 'Exact first-publication/replay mutation and dependent counter/receipt order.' },
  { id: 'G7', invariant: 'Immutable incarnation and authorized, non-reusable monotone counters.',
    missing: 'Binding to trusted initializer/allocators and exact admitted counter deltas.' },
  { id: 'G8', invariant: 'Immutable first Stream cut and Writer close; distinct survivor numbering.',
    missing: 'Supported Close transition/authority and survivor-number binding without selecting Sequence A/B.' },
  { id: 'G9', invariant: 'Authorized exact grants, conversion and release once.',
    missing: 'Complete charge/release equations and independently bound resource effects.' },
  { id: 'G10', invariant: 'Finalization only after authoritative frozen-prefix and obligation proof; immutable seal.',
    missing: 'Supported Close/finalization admission and exact post-seal rejection binding.' },
] as const);

export const HISTORICAL_PERMIT_GUARD_DISPOSITIONS = freezeData([
  // The update name has two distinct historical declarations; neither is retained.
  { name: 'permits_insert_guard', source: 'SB:1086; A10 §6', retainedV2: 'excluded', final: 'drop', replacement: 'unresolved',
    editions: ['SB:1086'],
    reason: 'The literal body requires admitted and ack_observed, absent from retained V2 Permit; G4/G5 still require authorized creation and transition bindings.' },
  { name: 'permits_update_guard', source: 'SB:605; replacement proposal SB:2343; A10 §6', retainedV2: 'excluded', final: 'drop', replacement: 'unresolved',
    editions: ['SB:605', 'SB:2343'],
    reason: 'Both literal UPDATE bodies require older invocation_no identity and transitions; do not reuse either body or hash.' },
] as const);

/** Exact draft bytes remain preserved, but none authorize an operation. */
export const RECONCILED_GUARD_DRAFTS = freezeData(GUARD_DRAFTS.map(draft => {
  const reason: Record<string, string> = {
    v2_invocation_evidence_update_guard: 'Retain matched-row UPDATE denial as append-only invariant, not a complete G3 policy.',
    v2_invocation_evidence_delete_guard: 'Retain explicit DELETE denial; implicit replacement still requires INSERT protection.',
    v2_invocation_evidence_insert_collision_guard: 'Partial collision coverage, not typed reduction or authority.',
    v2_invocation_evidence_rowid_domain_guard: 'Unapproved additional positive-rowid domain restriction; do not promote.',
    v2_invocations_delete_guard: 'Retain deletion denial; implicit replacement requires insertion protection.',
    v2_permits_creator_immutable_guard: 'UPDATE-only creator preservation; first ownership and replacement remain unresolved.',
    v2_records_quarantine_terminal_guard: 'UPDATE-only terminal quarantine, not exact restoration proof.',
    v2_records_published_receipt_immutable_guard: 'UPDATE-only preservation, not atomic first allocation or all history rewrites.',
    v2_meta_monotonic_identity_guard: 'Does not prove authorized positive deltas, initialization or replacement safety.',
    v2_streams_first_cut_immutable_guard: 'Preserves an existing Cut on UPDATE; no first-Cut or Survivor authority.',
    v2_sessions_final_evidence_immutable_guard: 'Protects Session fields on UPDATE, not whole-namespace post-seal writes.',
    v2_journal_contiguous_head_guard: 'Head/position necessary but not independently reduced typed result or authority.',
    v2_ledger_insert_collision_guard: 'Collision-free insertion is not independent initial image authorization.',
    v2_ledger_initial_head_guard: 'Image consistency is not admission/allocation proof.',
    v2_ledger_advance_guard: 'Prior head and immutable identity do not authorize head advancement.',
    v2_ledger_result_head_guard: 'Exact image is a postcondition, not validated transition permission.',
    v2_journal_ordinary_failure_image_guard: 'Narrow zero-grant reference-free failure only; unsupported lanes cannot fall through.',
    v2_journal_apply_ordinary_failure: 'Narrow AFTER apply depends on missing live authority and general effect schedule.',
    v2_permits_bound_candidate_immutable_guard: 'UPDATE-only bound Candidate preservation; first binding and D8 ownership still need proof.',
    v2_records_source_events_immutable_guard: 'UPDATE-only ancestry preservation, not original publication or coordinated rewrite protection.',
    v2_invocations_settlement_sticky_guard: 'Sticky settlement does not prove a charge, conversion, or release.',
  };
  if (!reason[draft.name]) throw new Error(`UNRECONCILED_GUARD_DRAFT:${draft.name}`);
  return { draft, sourceSha256: draft.sha256,
    decision: draft.name === 'v2_invocation_evidence_rowid_domain_guard' ? 'drop' :
      ['v2_invocation_evidence_update_guard', 'v2_invocation_evidence_delete_guard', 'v2_invocations_delete_guard']
        .includes(draft.name) ? 'retain' : 'replace',
    reason: reason[draft.name], acceptedForOperationalUse: false,
    replacement: V2_DESIGN_GUARD_SPECIFICATION.definitions.filter(g => g.table === draft.table),
    dependencies: [draft.cooperation, 'Complete independent SQL transitions and private Core/connection authority'] };
}));

export const V2_GUARD_SPECIFICATION = freezeData({
  // Non-null denial-only design; no successful transition oracle is implied.
  selectedDenialDefinitions: V2_DESIGN_GUARD_SPECIFICATION.definitions,
  design: V2_DESIGN_GUARD_SPECIFICATION,
  operational: U3_OPERATIONAL_GUARD_SPECIFICATION,
  proposalReconciliation: OPERATIONAL_PROPOSAL_RECONCILIATION,
  operationSchedules: EVENT_MUTATION_SCHEDULES,
  foreignKeyOrder: FK_STATEMENT_ORDER,
  initialAdmissionOrder: INITIAL_ADMISSION_ORDER,
  tableMutations: NINE_TABLE_MUTATIONS,
  operationalCrosswalk: OPERATIONAL_ENFORCEMENT_CROSSWALK,
  responsibilities: G1_G10_RESPONSIBILITIES,
  reconciledDrafts: RECONCILED_GUARD_DRAFTS,
  historicalBodies: HISTORICAL_GUARD_BODY_EVIDENCE,
  candidateRegister: HISTORICAL_CANDIDATE_REGISTER,
  drafts: GUARD_DRAFTS,
  gaps: GUARD_REQUIREMENT_GAPS,
  nonTriggerCoverage: NON_TRIGGER_DDL_EVIDENCE,
  ledgerAuthority: LEDGER_AUTHORITY_SPECIFICATION,
  historicalDispositions: HISTORICAL_PERMIT_GUARD_DISPOSITIONS,
  preEnforcementPhysical: V2_CATALOG_STAGES.U2_PRE_ENFORCEMENT.guards,
  enforcementPhysical: V2_CATALOG_STAGES.U3_ENFORCED.guards,
  status: 'UNRESOLVED',
  operationallyAccepted: false,
} as const);

const fields = [
  'name', 'table', 'event', 'timing', 'when', 'body', 'sql', 'sha256',
  'requirement', 'invariant', 'source', 'mutationSurface', 'sqlReason', 'cooperation', 'disposition',
] as const satisfies readonly (keyof GuardDefinition)[];

function readDefinitions(input: unknown): GuardDefinition[] | null {
  if (!Array.isArray(input) || Object.getPrototypeOf(input) !== Array.prototype ||
      Reflect.ownKeys(input).length !== input.length + 1) return null;
  const result: GuardDefinition[] = [];
  for (let n = 0; n < input.length; n++) {
    const entry = Object.getOwnPropertyDescriptor(input, String(n));
    if (!entry || !entry.enumerable || !('value' in entry)) return null;
    const row: unknown = entry.value;
    if (!row || typeof row !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(row)) ||
        Reflect.ownKeys(row).length !== fields.length) return null;
    const values: Record<string, string | null> = Object.create(null);
    for (const field of fields) {
      const d = Object.getOwnPropertyDescriptor(row, field);
      if (!d || !d.enumerable || !('value' in d)) return null;
      const v: unknown = d.value;
      if (field === 'when' && v === null) values[field] = null;
      else if (typeof v === 'string' && v.trim().length && !/[\0\uD800-\uDFFF]/u.test(v)) values[field] = v;
      else return null;
    }
    const g = values as GuardDefinition;
    if (!/^[a-z_][a-z_0-9]*$/.test(g.name) || !/^[a-z_][a-z_0-9]*$/.test(g.table) ||
        !['INSERT', 'UPDATE', 'DELETE'].includes(g.event) || !['BEFORE', 'AFTER'].includes(g.timing) ||
        !/^G(?:[1-9]|10)$/.test(g.requirement) || !['new', 'retain', 'replace'].includes(g.disposition) ||
        !/^[0-9a-f]{64}$/.test(g.sha256)) return null;
    result.push(g);
  }
  return result;
}

/** Definition comparison only. A caller-supplied oracle is never approval.
 * Future production comparison must use the independently reviewed inventory.
 * Ordinary data contract; descriptors do not prevent arbitrary Proxy traps.
 */
export function compareGuardDefinitions(reference: unknown, observed: unknown) {
  const result = (status: 'EXACT' | 'INCOMPATIBLE' | 'MALFORMED' | 'ORACLE_UNRESOLVED', differences: string[]) =>
    freezeData({ status, differences, operationallyAccepted: false } as const);
  if (reference === null) return result('ORACLE_UNRESOLVED', []);
  const expected = readDefinitions(reference), actual = readDefinitions(observed);
  if (!expected || !actual) return result('MALFORMED', []);
  const verify = (items: GuardDefinition[], label: string) => {
    const seen = new Set<string>(), errors: string[] = [];
    for (const g of items) {
      if (seen.has(g.name)) errors.push(`${label}:DUPLICATE:${g.name}`);
      seen.add(g.name);
      if (createHash('sha256').update(g.sql, 'utf8').digest('hex') !== g.sha256) errors.push(`${label}:HASH:${g.name}`);
      const declared = `CREATE TRIGGER ${g.name} ${g.timing} ${g.event} ON ${g.table}${g.when === null ? '' : ` WHEN ${g.when}`} BEGIN ${g.body} END`;
      if (g.sql !== declared) errors.push(`${label}:SQL_BINDING:${g.name}`);
    }
    return errors;
  };
  const differences = [...verify(expected, 'REFERENCE'), ...verify(actual, 'OBSERVED')];
  const byName = new Map(actual.map(g => [g.name, g]));
  for (const g of expected) {
    const candidate = byName.get(g.name);
    if (!candidate) differences.push(`MISSING:${g.name}`);
    else for (const field of fields) {
      if (candidate[field] !== g[field]) differences.push(`DEFINITION:${g.name}:${field}`);
    }
  }
  for (const g of actual) if (!expected.some(e => e.name === g.name)) differences.push(`EXTRA:${g.name}`);
  return result(differences.length ? 'INCOMPATIBLE' : 'EXACT', differences);
}

/** No supplied evidence can complete R3 without its reviewed definition oracle. */
export function compareV2ReviewedGuardSpecification(observed: unknown) {
  void observed;
  // Denial-only exactness must never turn into operational approval.
  return freezeData({ status: 'ORACLE_UNRESOLVED', differences: [] as string[], operationallyAccepted: false });
}

export { requireV2OperationalGuardSpecification };

/** Validate an exported R3 evidence snapshot against this source revision.
 * A matching snapshot is evidence integrity, never specification approval.
 * The expected tree is trusted and bounds recursion; getters are not read.
 */
export function compareV2GuardEvidence(observed: unknown) {
  const differences: string[] = [];
  const malformed: string[] = [];
  const compare = (expected: unknown, actual: unknown, path: string) => {
    if (expected === null || typeof expected !== 'object') {
      if (actual !== expected) differences.push(`VALUE:${path}`);
      return;
    }
    const array = Array.isArray(expected);
    if (actual === null || typeof actual !== 'object' || Array.isArray(actual) !== array ||
        !(array ? Object.getPrototypeOf(actual) === Array.prototype :
          [Object.prototype, null].includes(Object.getPrototypeOf(actual)))) {
      malformed.push(`SHAPE:${path}`);
      return;
    }
    for (const key of Reflect.ownKeys(actual)) {
      if (!Object.hasOwn(expected, key)) differences.push(`EXTRA:${path}.${String(key)}`);
    }
    for (const key of Reflect.ownKeys(expected)) {
      const field = `${path}.${String(key)}`;
      const expectedValue = Object.getOwnPropertyDescriptor(expected, key)!.value;
      const d = Object.getOwnPropertyDescriptor(actual, key);
      if (!d) differences.push(`MISSING:${field}`);
      else if (!('value' in d) || d.enumerable !== !(array && key === 'length')) malformed.push(`DESCRIPTOR:${field}`);
      else if (field === 'catalog.drafts') {
        const result = compareGuardDefinitions(expectedValue, d.value);
        if (result.status === 'MALFORMED') malformed.push(`SHAPE:${field}`);
        else differences.push(...result.differences);
      } else compare(expectedValue, d.value, field);
    }
  };
  compare(V2_GUARD_SPECIFICATION, observed, 'catalog');
  const status = malformed.length ? 'MALFORMED' : differences.length ? 'INCOMPATIBLE' : 'EXACT_EVIDENCE';
  return freezeData({ status, differences: [...malformed, ...differences], operationallyAccepted: false } as const);
}
