/** Isolated Node reference backend. Never import from application/native entrypoints. */
import * as sqlite from 'node:sqlite';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { insist, PersistenceError, validatePolicy, inspectionResourceRequirements, inspectionOutputAccounting, INVOCATION_FIELDS, JOURNAL_FIELDS, PERMIT_FIELDS,
  type InspectionMeasurements, type Policy } from './model.ts';
import { freezeData, validateLimits } from '../serialization.ts';
import { synchronousTransaction, type Binding, type Observer, type Row, type Store, type Tx } from './store.ts';
import { V2_DESIGN_GUARD_SPECIFICATION } from './guardSpecification.node.ts';
import {openStoreConnection29,prepareGuardianRegistration413,type PrivateConnection29} from './privateConnectionA29.node.ts';
import type {CompiledOperation29} from './operationBoundaryA29.node.ts';
import { withInspectionCleanup } from './inspectionCleanup.node.ts';

interface StatementApi {
  run(...v: Binding[]): { changes: number | bigint };
  get(...v: Binding[]): Row | undefined;
  all(...v: Binding[]): Row[];
}
interface DatabaseApi {
  exec(sql: string): void; prepare(sql: string): StatementApi; close(): void;
}
const api = sqlite as unknown as {
  Database: new (path: string, options?: Record<string, unknown>) => DatabaseApi;
  Statement: Function;
};
/**
 * SOURCE PREPARATION ONLY, never an opening credential.
 * Sources: preceding bundle SB A2; archive C2/C3; Final Completion CF C3F.3–6;
 * Owner corrective continuation §2 supplies the literal U1 CHECK amendment.
 * Owner Targeted D8 Predicate Correction §§2–3 authorizes precisely the
 * t_permits_state enum member and t_permits_state_phase RESERVED branch below.
 */
export const V2_COLUMNS = freezeData({
  meta: ['id', 'version', 'schema_identity', 'incarnation', 'next_namespace', 'next_publication', 'policy'],
  scopes: ['key', 'account_key', 'ride_key', 'epoch', 'revoked'],
  sessions: ['id', 'scope_key', 'state', 'recovery_epoch', 'manifest', 'ride_key'],
  streams: ['id', 'session_id', 'epoch', 'verifier', 'claimed', 'clean_close', 'admission_state',
    'disposition', 'next_invocation', 'close_high_water', 'gate_close_kind', 'resolution_epoch', 'closed_writer_epoch'],
  rides: ['key', 'next_ordinal'],
  permits: [...PERMIT_FIELDS, 'required_creator_adapter_admission', 'row_projection'],
  records: ['id', 'session_id', 'stream_id', 'ride_key', 'sequence', 'kind', 'transport', 'bytes',
    'digest', 'length', 'preparing_epoch', 'published', 'commit_id', 'ordinal', 'recovered', 'purged',
    'owner_permit_id', 'lifecycle_state', 'confirmed_phase', 'preparing_invocation_id', 'preparation_event_id',
    'publication_invocation_id', 'publication_event_id', 'publication_counter'],
  invocations: [...INVOCATION_FIELDS, 'purged_discovery_requirement', 'publication_discovery', 'row_projection'],
  invocation_evidence: [...JOURNAL_FIELDS, 'purged_discovery_marker'],
});
export type V2Table = keyof typeof V2_COLUMNS;
export const V2_APPENDED_DECLARATIONS = freezeData({
  sessions: ['ride_key TEXT NOT NULL COLLATE BINARY'],
  streams: ['closed_writer_epoch INTEGER'],
  records: ['owner_permit_id TEXT NOT NULL COLLATE BINARY', 'lifecycle_state TEXT NOT NULL COLLATE BINARY',
    'confirmed_phase TEXT NOT NULL COLLATE BINARY', 'preparing_invocation_id TEXT NOT NULL COLLATE BINARY',
    'preparation_event_id TEXT NOT NULL COLLATE BINARY', 'publication_invocation_id TEXT COLLATE BINARY',
    'publication_event_id TEXT COLLATE BINARY', 'publication_counter INTEGER'],
});
// These are retained identities, not a newly invented edition discriminator.
export const V2_METADATA = freezeData({
  application_id: 0x52414532, user_version: 2, version: 2, schema_identity: 'RAHAL_RAW_EVIDENCE_SQLITE_V2',
});
// Retained connection settings plus the required security setting. Inert while
// opening is disabled: this is not a connection configuration or runtime probe.
export const V2_CONNECTION_PROFILE = freezeData({
  page_size: 4096, journal_mode: 'wal', synchronous: 2, foreign_keys: 1,
  read_uncommitted: 0, locking_mode: 'normal', busy_timeout: 250,
  wal_autocheckpoint: 0, journal_size_limit: 8388608, trusted_schema: 0,
});
export const V2_UNRESOLVED = Object.freeze([
  'C2_D9A_AND_TERMINAL_RESERVATION_CHECKS_REQUIRE_SEPARATE_TRANSLATION',
  'FINAL_GUARD_NAMES_BODIES_AND_RETAIN_REPLACE_DROP_DISPOSITION',
  'TRUSTED_QUIESCENCE_PROVIDER_AND_WRITABLE_HANDOFF_IMPLEMENTATION',
] as const);

type IndexDefinition = Readonly<{
  name: string; table: V2Table; columns: readonly string[]; unique: boolean; where: string | null;
  collations: readonly string[]; descending: readonly boolean[];
}>;
function index(name: string, table: V2Table, columns: string, unique: boolean, where: string | null = null): IndexDefinition {
  const keys = columns.split(',');
  return freezeData({ name, table, columns: keys, unique, where,
    collations: keys.map(() => 'BINARY'), descending: keys.map(() => false) });
}
/** Exact ordered CF C3F.3/4 definitions, not name/count-only acceptance. */
export const V2_INDEXES: readonly IndexDefinition[] = freezeData([
  index('scopes_ride_identity', 'scopes', 'key,ride_key', true),
  index('sessions_scope_identity', 'sessions', 'id,scope_key', true),
  index('sessions_ride_identity', 'sessions', 'id,ride_key', true),
  index('streams_scope_identity', 'streams', 'id,session_id', true),
  index('invocations_namespace_identity', 'invocations', 'id,scope_key,session_id,stream_id', true),
  index('invocations_scope_identity', 'invocations', 'id,scope_key,session_id,stream_id,original_writer_epoch', true),
  index('invocations_creator_identity', 'invocations', 'id,session_id,stream_id,original_writer_epoch,origin', true),
  index('invocations_adapter_admission_parent', 'invocations', 'id,adapter_capture_admitted', true),
  index('invocations_stream_number', 'invocations', 'stream_id,invocation_no', true),
  index('permits_scope_identity', 'permits', 'id,stream_id,session_id', true),
  index('permits_candidate_identity', 'permits', 'id,record_id,stream_id,session_id,sequence,kind,candidate_length,candidate_digest', true),
  index('permits_active_identity', 'permits', 'id,state,stream_id,session_id', true),
  index('permits_phase_identity', 'permits', 'id,last_confirmed_phase,stream_id,session_id', true),
  index('permits_creator', 'permits', 'creating_invocation_id', true),
  index('permits_candidate_owner', 'permits', 'stream_id,sequence', true, 'record_id IS NOT NULL'),
  index('permits_candidate_record', 'permits', 'record_id', true, 'record_id IS NOT NULL'),
  index('records_scope_identity', 'records', 'id,stream_id,session_id', true),
  index('records_owner_scope_identity', 'records', 'id,owner_permit_id,stream_id,session_id', true),
  index('records_receipt_reference', 'records', 'id,commit_id,stream_id,session_id', true),
  index('records_receipt_identity', 'records', 'id,commit_id,ordinal,length,stream_id,session_id', true),
  index('records_purged_publication_identity', 'records', 'id,owner_permit_id,commit_id,ordinal,length,publication_counter,purged,stream_id,session_id', true),
  index('records_owner', 'records', 'owner_permit_id', true),
  index('records_stream_sequence', 'records', 'stream_id,sequence', true),
  index('publication_identity', 'records', 'commit_id', true, 'commit_id IS NOT NULL'),
  index('publication_counter_identity', 'records', 'publication_counter', true, 'publication_counter IS NOT NULL'),
  index('ride_sequence', 'records', 'ride_key,ordinal', true, 'ordinal IS NOT NULL'),
  index('journal_invocation_event', 'invocation_evidence', 'invocation_id,event_no', true),
  index('journal_head_identity', 'invocation_evidence', 'invocation_id,event_no,event_id,result_projection', true),
  index('journal_scope_identity', 'invocation_evidence', 'event_id,stream_id,session_id', true),
  index('journal_invocation_scope_identity', 'invocation_evidence', 'invocation_id,event_id,stream_id,session_id', true),
  index('journal_position_scope_identity', 'invocation_evidence', 'invocation_id,event_no,stream_id,session_id', true),
  index('journal_purged_input_identity', 'invocation_evidence', 'invocation_id,event_id,stream_id,session_id,candidate_record_id,candidate_sequence,candidate_kind,candidate_length,candidate_digest,purged_discovery_marker', true),
  index('scopes_account', 'scopes', 'account_key,key', false),
  index('sessions_scope', 'sessions', 'scope_key,id', false),
  index('streams_session', 'streams', 'session_id,id', false),
  index('records_session', 'records', 'session_id,id', false),
  index('records_pending', 'records', 'session_id,stream_id,sequence', false, 'published = 0'),
  index('records_lifecycle', 'records', 'session_id,lifecycle_state,id', false),
  index('permits_stream_state', 'permits', 'stream_id,state,id', false),
  index('permits_session_state', 'permits', 'session_id,state,id', false),
  index('permits_retained_record', 'permits', 'retained_record_id', false, 'retained_record_id IS NOT NULL'),
  index('invocations_session', 'invocations', 'session_id,id', false),
  index('invocations_canonical_owner', 'invocations', 'canonical_permit_id,id', false, 'canonical_permit_id IS NOT NULL'),
  index('journal_session', 'invocation_evidence', 'session_id,invocation_id,event_no', false),
  index('journal_evidence_position', 'invocation_evidence', 'evidence_invocation_id,evidence_event_no,invocation_id,event_no', false, 'evidence_invocation_id IS NOT NULL'),
  index('journal_discovered_record', 'invocation_evidence', 'discovered_record_id,invocation_id,event_no', false, 'discovered_record_id IS NOT NULL'),
]);
export const V2_AUTOINDEXES: readonly IndexDefinition[] = freezeData(
  (Object.keys(V2_COLUMNS) as V2Table[]).filter(t => t !== 'meta')
    .map(t => index(`sqlite_autoindex_${t}_1`, t, V2_COLUMNS[t][0], true)),
);

type ForeignKeyDefinition = Readonly<{
  table: V2Table; columns: readonly string[]; parent: V2Table; parentColumns: readonly string[];
  parentKey: string; timing: 'NOT DEFERRABLE INITIALLY IMMEDIATE' | 'DEFERRABLE INITIALLY DEFERRED';
  onUpdate: 'NO ACTION'; onDelete: 'NO ACTION'; collations: readonly string[];
}>;
function fk(table: V2Table, columns: string, parent: V2Table, parentColumns: string,
  parentKey: string, deferred = false): ForeignKeyDefinition {
  return freezeData({ table, columns: columns.split(','), parent, parentColumns: parentColumns.split(','), parentKey,
    timing: deferred ? 'DEFERRABLE INITIALLY DEFERRED' : 'NOT DEFERRABLE INITIALLY IMMEDIATE',
    onUpdate: 'NO ACTION', onDelete: 'NO ACTION', collations: columns.split(',').map(() => 'BINARY') } as const);
}
/** CF C3F.6, C2/C3; U3 selects the five exceptions plus Journal→Invocation. */
export const V2_FOREIGN_KEYS: readonly ForeignKeyDefinition[] = freezeData([
  fk('sessions', 'scope_key,ride_key', 'scopes', 'key,ride_key', 'scopes_ride_identity'),
  fk('streams', 'session_id', 'sessions', 'id', 'PRIMARY KEY'),
  fk('permits', 'stream_id,session_id', 'streams', 'id,session_id', 'streams_scope_identity'),
  fk('permits', 'creating_invocation_id,session_id,stream_id,writer_epoch,origin', 'invocations', 'id,session_id,stream_id,original_writer_epoch,origin', 'invocations_creator_identity'),
  fk('permits', 'creating_invocation_id,required_creator_adapter_admission', 'invocations', 'id,adapter_capture_admitted', 'invocations_adapter_admission_parent', true),
  fk('permits', 'retained_record_id,stream_id,session_id', 'records', 'id,stream_id,session_id', 'records_scope_identity'),
  fk('permits', 'last_event_id,stream_id,session_id', 'invocation_evidence', 'event_id,stream_id,session_id', 'journal_scope_identity'),
  fk('permits', 'absence_event_id,stream_id,session_id', 'invocation_evidence', 'event_id,stream_id,session_id', 'journal_scope_identity'),
  fk('records', 'stream_id,session_id', 'streams', 'id,session_id', 'streams_scope_identity'),
  fk('records', 'session_id,ride_key', 'sessions', 'id,ride_key', 'sessions_ride_identity'),
  fk('records', 'ride_key', 'rides', 'key', 'PRIMARY KEY'),
  fk('records', 'owner_permit_id,id,stream_id,session_id,sequence,kind,length,digest', 'permits', 'id,record_id,stream_id,session_id,sequence,kind,candidate_length,candidate_digest', 'permits_candidate_identity'),
  fk('records', 'owner_permit_id,lifecycle_state,stream_id,session_id', 'permits', 'id,state,stream_id,session_id', 'permits_active_identity', true),
  fk('records', 'owner_permit_id,confirmed_phase,stream_id,session_id', 'permits', 'id,last_confirmed_phase,stream_id,session_id', 'permits_phase_identity', true),
  fk('records', 'preparing_invocation_id,preparation_event_id,stream_id,session_id', 'invocation_evidence', 'invocation_id,event_id,stream_id,session_id', 'journal_invocation_scope_identity', true),
  fk('records', 'publication_invocation_id,publication_event_id,stream_id,session_id', 'invocation_evidence', 'invocation_id,event_id,stream_id,session_id', 'journal_invocation_scope_identity', true),
  fk('invocations', 'session_id,scope_key', 'sessions', 'id,scope_key', 'sessions_scope_identity'),
  fk('invocations', 'stream_id,session_id', 'streams', 'id,session_id', 'streams_scope_identity'),
  fk('invocations', 'related_invocation_id,scope_key,session_id,stream_id', 'invocations', 'id,scope_key,session_id,stream_id', 'invocations_namespace_identity'),
  fk('invocations', 'resolution_invocation_id,scope_key,session_id,stream_id', 'invocations', 'id,scope_key,session_id,stream_id', 'invocations_namespace_identity'),
  fk('invocations', 'canonical_permit_id,candidate_record_id,stream_id,session_id,candidate_sequence,candidate_kind,candidate_length,candidate_digest', 'permits', 'id,record_id,stream_id,session_id,sequence,kind,candidate_length,candidate_digest', 'permits_candidate_identity'),
  fk('invocations', 'canonical_record_id,stream_id,session_id', 'records', 'id,stream_id,session_id', 'records_scope_identity'),
  fk('invocations', 'canonical_record_id,canonical_permit_id,stream_id,session_id', 'records', 'id,owner_permit_id,stream_id,session_id', 'records_owner_scope_identity'),
  fk('invocations', 'receipt_record_id,receipt_commit_id,receipt_ordinal,receipt_length,stream_id,session_id', 'records', 'id,commit_id,ordinal,length,stream_id,session_id', 'records_receipt_identity'),
  fk('invocations', 'id,purged_discovery_event_id,stream_id,session_id,candidate_record_id,candidate_sequence,candidate_kind,candidate_length,candidate_digest,purged_discovery_requirement', 'invocation_evidence', 'invocation_id,event_id,stream_id,session_id,candidate_record_id,candidate_sequence,candidate_kind,candidate_length,candidate_digest,purged_discovery_marker', 'journal_purged_input_identity'),
  fk('invocations', 'id,head_event_no,head_event_id,row_projection', 'invocation_evidence', 'invocation_id,event_no,event_id,result_projection', 'journal_head_identity'),
  fk('invocation_evidence', 'session_id,scope_key', 'sessions', 'id,scope_key', 'sessions_scope_identity'),
  fk('invocation_evidence', 'invocation_id,scope_key,session_id,stream_id,original_writer_epoch', 'invocations', 'id,scope_key,session_id,stream_id,original_writer_epoch', 'invocations_scope_identity', true),
  fk('invocation_evidence', 'canonical_permit_id,candidate_record_id,stream_id,session_id,candidate_sequence,candidate_kind,candidate_length,candidate_digest', 'permits', 'id,record_id,stream_id,session_id,sequence,kind,candidate_length,candidate_digest', 'permits_candidate_identity'),
  fk('invocation_evidence', 'canonical_record_id,stream_id,session_id', 'records', 'id,stream_id,session_id', 'records_scope_identity'),
  fk('invocation_evidence', 'canonical_record_id,canonical_permit_id,stream_id,session_id', 'records', 'id,owner_permit_id,stream_id,session_id', 'records_owner_scope_identity'),
  fk('invocation_evidence', 'comparison_permit_id,stream_id,session_id', 'permits', 'id,stream_id,session_id', 'permits_scope_identity'),
  fk('invocation_evidence', 'comparison_record_id,comparison_permit_id,stream_id,session_id', 'records', 'id,owner_permit_id,stream_id,session_id', 'records_owner_scope_identity'),
  fk('invocation_evidence', 'discovered_record_id,discovered_owner_permit_id,discovered_commit_id,discovered_ordinal,discovered_length,discovered_publication_counter,discovered_purged,stream_id,session_id', 'records', 'id,owner_permit_id,commit_id,ordinal,length,publication_counter,purged,stream_id,session_id', 'records_purged_publication_identity'),
  fk('invocation_evidence', 'evidence_invocation_id,evidence_event_no,stream_id,session_id', 'invocation_evidence', 'invocation_id,event_no,stream_id,session_id', 'journal_position_scope_identity'),
  fk('invocation_evidence', 'evidence_record_id,stream_id,session_id', 'records', 'id,stream_id,session_id', 'records_scope_identity'),
  fk('invocation_evidence', 'evidence_record_id,evidence_commit_id,stream_id,session_id', 'records', 'id,commit_id,stream_id,session_id', 'records_receipt_reference'),
  fk('invocation_evidence', 'observed_receipt_record_id,observed_receipt_commit_id,observed_receipt_ordinal,observed_receipt_length,stream_id,session_id', 'records', 'id,commit_id,ordinal,length,stream_id,session_id', 'records_receipt_identity'),
  fk('invocation_evidence', 'affected_permit_id,stream_id,session_id', 'permits', 'id,stream_id,session_id', 'permits_scope_identity'),
]);

/**
 * Inert structural observations for comparison, never authority or proof of a
 * coherent DB snapshot. A future trusted scratch loader must extract these from
 * sqlite_schema, table_xinfo, index_xinfo and parsed full SQL (FK timing is NOT
 * exposed by foreign_key_list). No loader or live inspection is activated here.
 */
/** Owner corrective continuation §2.2: literal predicates, including IS TRUE. */
export const V2_U1_CHECKS = freezeData({
  sessions: [`CHECK ((length(ride_key) > 0) IS TRUE)`],
  streams: [`CHECK ((
  (admission_state = 'OPEN' AND closed_writer_epoch IS NULL)
  OR
  (admission_state = 'CLOSED'
   AND closed_writer_epoch IS NOT NULL
   AND closed_writer_epoch BETWEEN 1 AND 9007199254740991)
) IS TRUE)`],
  records: [
    `CHECK ((
  length(owner_permit_id) > 0
  AND length(preparing_invocation_id) > 0
  AND length(preparation_event_id) > 0
) IS TRUE)`,
    `CHECK ((
  lifecycle_state IN
    ('PREPARED','PUBLISHED','UNRESOLVED','QUARANTINED')
) IS TRUE)`,
    `CHECK ((
  confirmed_phase IN ('PREPARED','PUBLISHED')
) IS TRUE)`,
    `CHECK ((
  (confirmed_phase = 'PREPARED' AND published = 0)
  OR
  (confirmed_phase = 'PUBLISHED' AND published = 1)
) IS TRUE)`,
    `CHECK ((
  (lifecycle_state = 'PREPARED'
   AND confirmed_phase = 'PREPARED' AND published = 0)
  OR
  (lifecycle_state = 'PUBLISHED'
   AND confirmed_phase = 'PUBLISHED' AND published = 1)
  OR
  lifecycle_state IN ('UNRESOLVED','QUARANTINED')
) IS TRUE)`,
    `CHECK ((
  (published = 0
   AND publication_invocation_id IS NULL
   AND publication_event_id IS NULL
   AND publication_counter IS NULL)
  OR
  (published = 1
   AND publication_invocation_id IS NOT NULL
   AND length(publication_invocation_id) > 0
   AND publication_event_id IS NOT NULL
   AND length(publication_event_id) > 0
   AND publication_counter IS NOT NULL
   AND publication_counter BETWEEN 1 AND 9007199254740991)
) IS TRUE)`,
  ],
});
/** §2.3 transition obligations, not implemented Unit 3 enforcement triggers. */
export const V2_TRANSITION_REQUIREMENTS = Object.freeze([
  'Session: obtain actual nonempty Scope Ride identity and retain it immutably',
  'First Cut: atomically freeze actual OLD Writer epoch, ordinary high-water and actual close kind',
  'Repeated Cut/Recovery: preserve the original boundary and frozen Writer epoch',
  'Prepare: establish real Ride parent first; PREPARED owner/preparation ancestry; publication group NULL',
  'Publish: establish actual receipt, ordinal, counter and publication ancestry once; never during Prepare',
  'Uncertainty: preserve confirmed phase and historical publication facts',
  'Restoration: only the established valid phase with existing Recovery prerequisites and evidence',
  'Quarantine: terminal, preserving historical facts',
  'Purge: retain owner, ancestry, receipt, counters and lifecycle; no post-seal exception',
  'Replay/finalization: actual retained evidence, never historical mutable facts reconstructed from current rows',
]);

/**
 * Inherited SQL predicates; whitespace is compacted, never string contents.
 * SB A2:54–302; C2:228–732,1058–1864; C3:255–1639.
 * Only t_permits_state (C2:250–274) and t_permits_state_phase (C2:410–502)
 * have the bounded Owner Targeted D8 Predicate Correction §§2–3 amendment.
 * These are table CHECKs, evaluated on INSERT/UPDATE, not catalog triggers or
 * deferred transaction guards. They do not implement the Unit 3 transitions.
 * D8 proof: new state -> RESERVED phase -> record_id/retained_record_id NULL
 * (t_permits_phase_fields); t_permits_candidate_group then forces sequence,
 * kind, candidate_length and candidate_digest NULL, with IS TRUE rejecting
 * SQL UNKNOWN. No extra invariant or ownership/index mechanism is necessary.
 * D9A remains unrepresented; D8 state alone supplies no reservation release.
 */
export const V2_INHERITED_CHECKS = freezeData({
  meta: [
    `CONSTRAINT m_id CHECK (id = 1)`,
    `CONSTRAINT m_version CHECK (version = 2)`,
    `CONSTRAINT m_identity CHECK (schema_identity = 'RAHAL_RAW_EVIDENCE_SQLITE_V2')`,
    `CONSTRAINT m_incarnation CHECK (length(incarnation) > 0)`,
    `CONSTRAINT m_counters CHECK (next_namespace BETWEEN 1 AND 9007199254740991 AND next_publication BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT m_policy CHECK (length(policy) > 0)`,
  ],
  scopes: [
    `CONSTRAINT sc_keys CHECK (length(key) > 0 AND length(account_key) > 0 AND length(ride_key) > 0)`,
    `CONSTRAINT sc_epoch CHECK (epoch BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT sc_revoked CHECK (revoked IN (0, 1))`,
  ],
  sessions: [
    `CONSTRAINT se_id CHECK (length(id) > 0)`,
    `CONSTRAINT se_state CHECK (state IN ('OPEN', 'CLOSING', 'RECOVERING', 'QUARANTINED', 'FINALIZED_COMPLETE', 'FINALIZED_WITH_DECLARED_LOSS', 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN'))`,
    `CONSTRAINT se_epoch CHECK (recovery_epoch BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT se_manifest CHECK ((state IN ('FINALIZED_COMPLETE', 'FINALIZED_WITH_DECLARED_LOSS', 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN') AND manifest IS NOT NULL AND length(manifest) > 0) OR (state IN ('OPEN', 'CLOSING', 'RECOVERING', 'QUARANTINED') AND manifest IS NULL))`,
  ],
  streams: [
    `CONSTRAINT st_id CHECK (length(id) > 0)`,
    `CONSTRAINT st_epoch CHECK (epoch BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT st_verifier CHECK (length(verifier) > 0)`,
    `CONSTRAINT st_claimed CHECK (claimed IN (0, 1))`,
    `CONSTRAINT st_admission CHECK (admission_state IN ('OPEN', 'CLOSED'))`,
    `CONSTRAINT st_disposition CHECK (disposition IN ('LIVE', 'DRAINING', 'CLEAN', 'INTERRUPTED_KNOWN', 'INTERRUPTED_UNKNOWN', 'UNRESOLVED', 'QUARANTINED'))`,
    `CONSTRAINT st_invocation CHECK (next_invocation BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT st_gate CHECK ((admission_state = 'OPEN' AND disposition = 'LIVE' AND close_high_water IS NULL AND gate_close_kind IS NULL AND resolution_epoch IS NULL) OR (admission_state = 'CLOSED' AND disposition <> 'LIVE' AND close_high_water IS NOT NULL AND close_high_water BETWEEN 0 AND 9007199254740990 AND next_invocation = close_high_water + 1 AND gate_close_kind IS NOT NULL AND gate_close_kind IN ('STREAM_CLOSE', 'SESSION_CLOSE', 'RECOVERY_FENCE')))`,
    `CONSTRAINT st_resolution_epoch CHECK (resolution_epoch IS NULL OR resolution_epoch BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT st_close_proof CHECK (disposition NOT IN ('CLEAN', 'INTERRUPTED_KNOWN') OR (clean_close IS NOT NULL AND length(clean_close) > 0))`,
  ],
  rides: [
    `CONSTRAINT ri_key CHECK (length(key) > 0)`,
    `CONSTRAINT ri_counter CHECK (next_ordinal BETWEEN 1 AND 9007199254740991)`,
  ],
  records: [
    `CONSTRAINT r_keys CHECK (length(id) > 0 AND length(ride_key) > 0 AND length(digest) > 0)`,
    `CONSTRAINT r_sequence CHECK (sequence BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT r_kind CHECK (kind IN ('GPS_POSITION_CALLBACK', 'CAPTURE_EVENT'))`,
    `CONSTRAINT r_transport CHECK (transport = 'RAHAL_RAW_ENVELOPE_JSON_V1')`,
    `CONSTRAINT r_length CHECK (length BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT r_epoch CHECK (preparing_epoch BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT r_flags CHECK (published IN (0, 1) AND recovered IN (0, 1) AND purged IN (0, 1))`,
    `CONSTRAINT r_publication CHECK ((published = 0 AND commit_id IS NULL AND ordinal IS NULL) OR (published = 1 AND commit_id IS NOT NULL AND length(commit_id) > 0 AND ordinal IS NOT NULL AND ordinal BETWEEN 1 AND 9007199254740991))`,
    `CONSTRAINT r_payload CHECK ((purged = 0 AND bytes IS NOT NULL AND length(bytes) = length) OR (purged = 1 AND published = 1 AND bytes IS NULL))`,
  ],
  permits: [
    `CONSTRAINT t_permits_id CHECK (length(id) > 0)`,
    `CONSTRAINT t_permits_writer CHECK (writer_epoch BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT t_permits_origin CHECK (origin IN ('COORDINATOR', 'DIRECT_APPEND', 'RECOVERY_SURVIVOR'))`,
    `CONSTRAINT t_permits_state CHECK (state IN ('RESERVED', 'BOUND', 'PREPARED', 'PUBLISHED', 'REFUSED', 'KNOWN_FAILURE', 'INTERRUPTED_UNKNOWN', 'UNRESOLVED', 'QUARANTINED', 'RESOLVED_EXISTING'))`,
    `CONSTRAINT t_permits_phase CHECK (last_confirmed_phase IN ('RESERVED', 'BOUND', 'PREPARED', 'PUBLISHED'))`,
    `CONSTRAINT t_permits_candidate_group CHECK (((record_id IS NULL AND sequence IS NULL AND kind IS NULL AND candidate_length IS NULL AND candidate_digest IS NULL) OR (record_id IS NOT NULL AND sequence IS NOT NULL AND kind IS NOT NULL AND candidate_length IS NOT NULL AND candidate_digest IS NOT NULL)) IS TRUE)`,
    `CONSTRAINT t_permits_candidate_domain CHECK ((record_id IS NULL OR (length(record_id) > 0 AND sequence BETWEEN 1 AND 9007199254740991 AND kind IN ('GPS_POSITION_CALLBACK', 'CAPTURE_EVENT') AND candidate_length BETWEEN 1 AND 9007199254740991 AND length(candidate_digest) = 64 AND candidate_digest NOT GLOB '*[^0-9a-f]*')) IS TRUE)`,
    `CONSTRAINT t_permits_retained_id CHECK ((retained_record_id IS NULL OR (record_id IS NOT NULL AND retained_record_id = record_id)) IS TRUE)`,
    `CONSTRAINT t_permits_phase_fields CHECK (((last_confirmed_phase = 'RESERVED' AND record_id IS NULL AND retained_record_id IS NULL) OR (last_confirmed_phase = 'BOUND' AND record_id IS NOT NULL AND retained_record_id IS NULL) OR (last_confirmed_phase IN ('PREPARED', 'PUBLISHED') AND record_id IS NOT NULL AND retained_record_id IS NOT NULL)) IS TRUE)`,
    `CONSTRAINT t_permits_state_phase CHECK (((state = 'RESERVED' AND last_confirmed_phase = 'RESERVED' AND failure_kind IS NULL) OR (state = 'BOUND' AND last_confirmed_phase = 'BOUND' AND failure_kind IS NULL) OR (state = 'PREPARED' AND last_confirmed_phase = 'PREPARED') OR (state = 'PUBLISHED' AND last_confirmed_phase = 'PUBLISHED') OR (state = 'REFUSED' AND last_confirmed_phase = 'RESERVED' AND failure_kind IS NULL) OR (state = 'KNOWN_FAILURE' AND ((failure_kind = 'CONSTRUCTION_NO_CANDIDATE' AND last_confirmed_phase = 'RESERVED' AND origin = 'COORDINATOR') OR (failure_kind = 'CANDIDATE_NOT_RETAINED' AND last_confirmed_phase = 'BOUND'))) OR (state = 'INTERRUPTED_UNKNOWN' AND last_confirmed_phase IN ('RESERVED', 'BOUND') AND failure_kind IS NULL) OR state IN ('UNRESOLVED', 'QUARANTINED') OR (state = 'RESOLVED_EXISTING' AND last_confirmed_phase = 'RESERVED' AND failure_kind IS NULL)) IS TRUE)`,
    `CONSTRAINT t_permits_failure CHECK ((failure_kind IS NULL OR (failure_kind = 'CONSTRUCTION_NO_CANDIDATE' AND origin = 'COORDINATOR' AND state IN ('KNOWN_FAILURE', 'QUARANTINED') AND last_confirmed_phase = 'RESERVED' AND record_id IS NULL AND retained_record_id IS NULL) OR (failure_kind = 'CANDIDATE_NOT_RETAINED' AND last_confirmed_phase IN ('BOUND', 'PREPARED', 'PUBLISHED') AND state IN ('KNOWN_FAILURE', 'PREPARED', 'PUBLISHED', 'UNRESOLVED', 'QUARANTINED') AND absence_event_id IS NOT NULL)) IS TRUE)`,
    `CONSTRAINT t_permits_block CHECK (((state = 'UNRESOLVED' AND block_reason IS NOT NULL AND block_reason IN ('STORAGE_UNKNOWN', 'EXACT_BYTES_UNAVAILABLE')) OR (state = 'QUARANTINED' AND block_reason IS NOT NULL AND block_reason IN ('CANDIDATE_CONFLICT', 'RECORD_INTEGRITY', 'PROTOCOL_VIOLATION')) OR (state NOT IN ('UNRESOLVED', 'QUARANTINED') AND block_reason IS NULL)) IS TRUE)`,
    `CONSTRAINT t_permits_resolution CHECK (((resolution_epoch IS NULL OR resolution_epoch BETWEEN 1 AND 9007199254740991) AND ((origin <> 'RECOVERY_SURVIVOR' AND state <> 'INTERRUPTED_UNKNOWN' AND NOT (state = 'KNOWN_FAILURE' AND failure_kind = 'CANDIDATE_NOT_RETAINED')) OR resolution_epoch IS NOT NULL)) IS TRUE)`,
    `CONSTRAINT t_permits_reservation_group CHECK ((reserve_record IN (0, 1) AND reserve_ride = reserve_record AND reserved_payload_bytes BETWEEN 0 AND 9007199254740991 AND ((reserve_record = 0 AND reserved_payload_bytes = 0) OR (reserve_record = 1 AND reserved_payload_bytes > 0))) IS TRUE)`,
    `CONSTRAINT t_permits_terminal_reservation CHECK (state NOT IN ('REFUSED', 'KNOWN_FAILURE', 'INTERRUPTED_UNKNOWN') OR reserve_record = 0)`,
    `CONSTRAINT t_permits_active_reservation CHECK (state NOT IN ('RESERVED', 'BOUND') OR reserve_record = 1)`,
    `CONSTRAINT t_permits_retained_reservation CHECK (((last_confirmed_phase NOT IN ('PREPARED', 'PUBLISHED') OR reserve_record = 0) AND (reserve_record = 0 OR last_confirmed_phase <> 'BOUND' OR reserved_payload_bytes = candidate_length)) IS TRUE)`,
  ],
  invocations: [
    `CONSTRAINT t_invocations_id CHECK (length(id) > 0)`,
    `CONSTRAINT t_invocations_origin CHECK (origin IN ('COORDINATOR', 'DIRECT_APPEND', 'RECOVERY_SURVIVOR'))`,
    `CONSTRAINT t_invocations_writer CHECK (original_writer_epoch BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT t_invocations_number CHECK (invocation_no BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT t_invocations_creation CHECK (creation_counter BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT t_invocations_related CHECK (related_invocation_id IS NULL OR related_invocation_id <> id)`,
    `CONSTRAINT t_invocations_core CHECK (core_admitted = 1)`,
    `CONSTRAINT t_invocations_adapter CHECK (adapter_capture_admitted IS NULL OR adapter_capture_admitted IN (0, 1))`,
    `CONSTRAINT t_invocations_noncoordinator_adapter CHECK (origin = 'COORDINATOR' OR adapter_capture_admitted IS NULL)`,
    `CONSTRAINT t_invocations_observed_group CHECK (((candidate_record_id IS NULL AND candidate_sequence IS NULL AND candidate_kind IS NULL AND candidate_length IS NULL AND candidate_digest IS NULL) OR (candidate_record_id IS NOT NULL AND candidate_sequence IS NOT NULL AND candidate_kind IS NOT NULL AND candidate_length IS NOT NULL AND candidate_digest IS NOT NULL)) IS TRUE)`,
    `CONSTRAINT t_invocations_observed_domain CHECK ((candidate_record_id IS NULL OR (length(candidate_record_id) > 0 AND candidate_sequence BETWEEN 1 AND 9007199254740991 AND candidate_kind IN ('GPS_POSITION_CALLBACK', 'CAPTURE_EVENT') AND candidate_length BETWEEN 1 AND 9007199254740991 AND length(candidate_digest) = 64 AND candidate_digest NOT GLOB '*[^0-9a-f]*')) IS TRUE)`,
    `CONSTRAINT t_invocations_owner_requires_observation CHECK (canonical_permit_id IS NULL OR candidate_record_id IS NOT NULL)`,
    `CONSTRAINT t_invocations_record_requires_owner CHECK (canonical_record_id IS NULL OR canonical_permit_id IS NOT NULL)`,
    `CONSTRAINT t_invocations_canonical_record_identity CHECK ((canonical_record_id IS NULL OR (candidate_record_id IS NOT NULL AND canonical_record_id = candidate_record_id)) IS TRUE)`,
    `CONSTRAINT t_invocations_relationship CHECK (resolution_relationship IN ('NONE', 'CREATED_OWNER', 'EXISTING_OWNER', 'EXISTING_PUBLICATION'))`,
    `CONSTRAINT t_invocations_relationship_shape CHECK (((canonical_permit_id IS NULL AND canonical_record_id IS NULL AND resolution_relationship = 'NONE') OR (canonical_permit_id IS NOT NULL AND resolution_relationship IN ('CREATED_OWNER', 'EXISTING_OWNER', 'EXISTING_PUBLICATION'))) IS TRUE)`,
    `CONSTRAINT t_invocations_existing_publication_relationship CHECK ((resolution_relationship <> 'EXISTING_PUBLICATION' OR (canonical_record_id IS NOT NULL AND receipt_record_id IS NOT NULL)) IS TRUE)`,
    `CONSTRAINT t_invocations_disposition CHECK (disposition IN ('AWAITING_CANDIDATE', 'ADMISSION_REFUSED', 'CANDIDATE_RESOLVED', 'EXISTING_CANDIDATE_MATCH', 'EXISTING_PUBLICATION_MATCH', 'KNOWN_INVOCATION_FAILURE', 'UNKNOWN_INVOCATION_OUTCOME', 'CONFLICTING_CANDIDATE', 'QUARANTINED_INVOCATION'))`,
    `CONSTRAINT t_invocations_unowned_observation_disposition CHECK ((candidate_record_id IS NULL OR canonical_permit_id IS NOT NULL OR disposition IN ('UNKNOWN_INVOCATION_OUTCOME', 'CONFLICTING_CANDIDATE', 'QUARANTINED_INVOCATION', 'KNOWN_INVOCATION_FAILURE')) IS TRUE)`,
    `CONSTRAINT t_invocations_awaiting_shape CHECK ((disposition <> 'AWAITING_CANDIDATE' OR (candidate_record_id IS NULL AND canonical_permit_id IS NULL AND canonical_record_id IS NULL AND adapter_capture_admitted IS NULL AND capture_fact = 'PENDING' AND storage_status = 'PENDING' AND failure_observed = 0 AND settled = 0 AND ack_observed IS NULL AND receipt_record_id IS NULL AND purged_discovery_event_id IS NULL)) IS TRUE)`,
    `CONSTRAINT t_invocations_refusal_shape CHECK ((disposition <> 'ADMISSION_REFUSED' OR (origin = 'COORDINATOR' AND adapter_capture_admitted IS 0 AND capture_fact = 'NOT_ADMITTED' AND candidate_record_id IS NULL AND canonical_permit_id IS NULL AND canonical_record_id IS NULL AND receipt_record_id IS NULL AND purged_discovery_event_id IS NULL)) IS TRUE)`,
    `CONSTRAINT t_invocations_resolved_shape CHECK (disposition NOT IN ('CANDIDATE_RESOLVED', 'EXISTING_CANDIDATE_MATCH', 'EXISTING_PUBLICATION_MATCH') OR canonical_permit_id IS NOT NULL)`,
    `CONSTRAINT t_invocations_publication_match_shape CHECK ((disposition <> 'EXISTING_PUBLICATION_MATCH' OR (canonical_record_id IS NOT NULL AND receipt_record_id IS NOT NULL AND resolution_relationship = 'EXISTING_PUBLICATION' AND storage_status = 'PUBLISHED')) IS TRUE)`,
    `CONSTRAINT t_invocations_conflict_shape CHECK (disposition <> 'CONFLICTING_CANDIDATE' OR candidate_record_id IS NOT NULL)`,
    `CONSTRAINT t_invocations_known_failure_shape CHECK (disposition <> 'KNOWN_INVOCATION_FAILURE' OR failure_observed = 1)`,
    `CONSTRAINT t_invocations_settled CHECK (settled IN (0, 1))`,
    `CONSTRAINT t_invocations_capture CHECK (capture_fact IN ('PENDING', 'NOT_ADMITTED', 'CONSTRUCTION_FAILED', 'CANDIDATE_KNOWN', 'UNKNOWN'))`,
    `CONSTRAINT t_invocations_capture_shape CHECK (((capture_fact = 'PENDING' AND candidate_record_id IS NULL) OR (capture_fact = 'NOT_ADMITTED' AND origin = 'COORDINATOR' AND adapter_capture_admitted IS 0 AND candidate_record_id IS NULL) OR (capture_fact = 'CONSTRUCTION_FAILED' AND origin = 'COORDINATOR' AND adapter_capture_admitted IS 1 AND candidate_record_id IS NULL AND failure_observed = 1 AND failure_kind = 'CONSTRUCTION_NO_CANDIDATE') OR (capture_fact = 'CANDIDATE_KNOWN' AND candidate_record_id IS NOT NULL AND (origin <> 'COORDINATOR' OR adapter_capture_admitted IS 1)) OR (capture_fact = 'UNKNOWN' AND candidate_record_id IS NULL)) IS TRUE)`,
    `CONSTRAINT t_invocations_observation_is_capture_knowledge CHECK (candidate_record_id IS NULL OR capture_fact = 'CANDIDATE_KNOWN')`,
    `CONSTRAINT t_invocations_storage CHECK (storage_status IN ('PENDING', 'NONE', 'PREPARED', 'PUBLISHED', 'ABSENT', 'UNKNOWN', 'PURGED'))`,
    `CONSTRAINT t_invocations_retained_storage CHECK (storage_status NOT IN ('PREPARED', 'PUBLISHED') OR canonical_record_id IS NOT NULL)`,
    `CONSTRAINT t_invocations_published_storage_receipt CHECK (storage_status <> 'PUBLISHED' OR receipt_record_id IS NOT NULL)`,
    `CONSTRAINT t_invocations_absent_storage CHECK (storage_status <> 'ABSENT' OR canonical_record_id IS NULL)`,
    `CONSTRAINT t_invocations_none_storage CHECK (storage_status <> 'NONE' OR canonical_permit_id IS NULL)`,
    `CONSTRAINT t_invocations_purged_storage CHECK ((storage_status <> 'PURGED' OR (candidate_record_id IS NOT NULL AND purged_discovery_event_id IS NOT NULL AND disposition <> 'EXISTING_PUBLICATION_MATCH')) IS TRUE)`,
    `CONSTRAINT t_invocations_purged_reference_observation CHECK (purged_discovery_event_id IS NULL OR candidate_record_id IS NOT NULL)`,
    `CONSTRAINT t_invocations_failure_observed CHECK (failure_observed IN (0, 1))`,
    `CONSTRAINT t_invocations_failure_group CHECK (((failure_observed = 0 AND failure_kind IS NULL AND failure_stage IS NULL AND failure_code IS NULL) OR (failure_observed = 1 AND failure_kind IN ('CONSTRUCTION_NO_CANDIDATE', 'INVOCATION_FAILURE') AND failure_stage IS NOT NULL AND length(failure_stage) > 0 AND failure_code IS NOT NULL AND length(failure_code) > 0)) IS TRUE)`,
    `CONSTRAINT t_invocations_construction_shape CHECK ((failure_kind IS NOT 'CONSTRUCTION_NO_CANDIDATE' OR (origin = 'COORDINATOR' AND adapter_capture_admitted IS 1 AND capture_fact = 'CONSTRUCTION_FAILED' AND candidate_record_id IS NULL AND canonical_permit_id IS NULL AND canonical_record_id IS NULL AND purged_discovery_event_id IS NULL)) IS TRUE)`,
    `CONSTRAINT t_invocations_ack CHECK (ack_observed IS NULL OR ack_observed IS 1)`,
    `CONSTRAINT t_invocations_resolution_epoch CHECK (resolution_epoch IS NULL OR resolution_epoch BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT t_invocations_recovery_epoch CHECK (origin <> 'RECOVERY_SURVIVOR' OR resolution_epoch IS NOT NULL)`,
    `CONSTRAINT t_invocations_payload_reservation CHECK ((reserve_record IN (0, 1) AND reserve_ride = reserve_record AND reserved_payload_bytes BETWEEN 0 AND 9007199254740991 AND ((reserve_record = 0 AND reserved_payload_bytes = 0) OR (reserve_record = 1 AND reserved_payload_bytes > 0))) IS TRUE)`,
    `CONSTRAINT t_invocations_evidence_events CHECK (reserved_evidence_events BETWEEN 0 AND 9007199254740991)`,
    `CONSTRAINT t_invocations_evidence_bytes CHECK (reserved_evidence_bytes BETWEEN 0 AND 9007199254740991)`,
    `CONSTRAINT t_invocations_settled_reservations CHECK (settled = 0 OR (reserve_record = 0 AND reserve_ride = 0 AND reserved_payload_bytes = 0 AND reserved_evidence_events = 0 AND reserved_evidence_bytes = 0))`,
    `CONSTRAINT t_invocations_receipt_group CHECK (((receipt_record_id IS NULL AND receipt_commit_id IS NULL AND receipt_ordinal IS NULL AND receipt_length IS NULL) OR (receipt_record_id IS NOT NULL AND receipt_commit_id IS NOT NULL AND receipt_ordinal BETWEEN 1 AND 9007199254740991 AND receipt_length BETWEEN 1 AND 9007199254740991 AND canonical_record_id IS NOT NULL AND receipt_record_id = canonical_record_id)) IS TRUE)`,
    `CONSTRAINT t_invocations_head CHECK (head_event_no BETWEEN 1 AND 9007199254740991 AND length(head_event_id) > 0)`,
  ],
  invocation_evidence: [
    `CONSTRAINT t_events_id CHECK (event_id = 'raw-invocation-event:v1:' || json_array(invocation_id, event_no))`,
    `CONSTRAINT t_events_number CHECK (event_no BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT t_events_type CHECK (event_type IN ('INVOCATION_ADMITTED', 'ADAPTER_ADMISSION_REFUSED', 'CONSTRUCTION_FAILURE_OBSERVED', 'CANDIDATE_BOUND', 'CANDIDATE_PREPARED', 'EXISTING_CANDIDATE_MATCHED', 'EXISTING_PUBLICATION_MATCHED', 'PUBLICATION_COMMITTED', 'INVOCATION_FAILURE_OBSERVED', 'OUTCOME_UNKNOWN_RECORDED', 'CANDIDATE_CONFLICT_RECORDED', 'INVOCATION_QUARANTINED', 'RECOVERY_RESOLUTION_RECORDED', 'ACK_OBSERVED', 'INVOCATION_SETTLED'))`,
    `CONSTRAINT t_events_actor CHECK (actor_category IN ('CORE_WRITER', 'CORE_RECOVERY'))`,
    `CONSTRAINT t_events_writer CHECK (original_writer_epoch BETWEEN 1 AND 9007199254740991)`,
    `CONSTRAINT t_events_resolution CHECK (((actor_category = 'CORE_WRITER' AND resolution_epoch IS NULL) OR (actor_category = 'CORE_RECOVERY' AND resolution_epoch BETWEEN 1 AND 9007199254740991)) IS TRUE)`,
    `CONSTRAINT t_events_evidence_kind CHECK (evidence_kind IN ('DURABLE_ADMISSION', 'ADAPTER_COMPLETION', 'ORIGINAL_CANONICAL_INPUT', 'RETAINED_CANONICAL_CUSTODY', 'ORIGINAL_SURVIVOR', 'AUTHORITATIVE_ABSENCE', 'PUBLICATION_TRANSACTION', 'EXISTING_PUBLICATION', 'CORE_ACK_OBSERVATION', 'INVOCATION_FAILURE', 'PROTOCOL_FAILURE', 'ACCOUNTED_SETTLEMENT'))`,
    `CONSTRAINT t_events_secondary_kind CHECK (secondary_evidence_kind IS NULL OR secondary_evidence_kind IN ('DURABLE_ADMISSION', 'ADAPTER_COMPLETION', 'ORIGINAL_CANONICAL_INPUT', 'RETAINED_CANONICAL_CUSTODY', 'ORIGINAL_SURVIVOR', 'AUTHORITATIVE_ABSENCE', 'PUBLICATION_TRANSACTION', 'EXISTING_PUBLICATION', 'CORE_ACK_OBSERVATION', 'INVOCATION_FAILURE', 'PROTOCOL_FAILURE', 'ACCOUNTED_SETTLEMENT'))`,
    `CONSTRAINT t_events_comparison CHECK (comparison_result IN ('NOT_PERFORMED', 'EXACT', 'DIFFERENT', 'UNAVAILABLE', 'PURGED'))`,
    `CONSTRAINT t_events_candidate_group CHECK (((candidate_record_id IS NULL AND candidate_sequence IS NULL AND candidate_kind IS NULL AND candidate_length IS NULL AND candidate_digest IS NULL) OR (candidate_record_id IS NOT NULL AND length(candidate_record_id) > 0 AND candidate_sequence BETWEEN 1 AND 9007199254740991 AND candidate_kind IN ('GPS_POSITION_CALLBACK', 'CAPTURE_EVENT') AND candidate_length BETWEEN 1 AND 9007199254740991 AND candidate_digest IS NOT NULL AND length(candidate_digest) = 64 AND candidate_digest NOT GLOB '*[^0-9a-f]*')) IS TRUE)`,
    `CONSTRAINT t_events_canonical_owner_shape CHECK (canonical_permit_id IS NULL OR candidate_record_id IS NOT NULL)`,
    `CONSTRAINT t_events_canonical_record_shape CHECK ((canonical_record_id IS NULL OR (canonical_permit_id IS NOT NULL AND canonical_record_id = candidate_record_id)) IS TRUE)`,
    `CONSTRAINT t_events_comparison_record_shape CHECK (comparison_record_id IS NULL OR comparison_permit_id IS NOT NULL)`,
    `CONSTRAINT t_events_discovery_group CHECK (((discovered_record_id IS NULL AND discovered_owner_permit_id IS NULL AND discovered_commit_id IS NULL AND discovered_ordinal IS NULL AND discovered_length IS NULL AND discovered_publication_counter IS NULL AND discovered_purged IS NULL) OR (discovered_record_id IS NOT NULL AND length(discovered_record_id) > 0 AND discovered_owner_permit_id IS NOT NULL AND discovered_commit_id IS NOT NULL AND length(discovered_commit_id) > 0 AND discovered_ordinal BETWEEN 1 AND 9007199254740991 AND discovered_length BETWEEN 1 AND 9007199254740991 AND discovered_publication_counter BETWEEN 1 AND 9007199254740991 AND discovered_purged = 1 AND comparison_record_id = discovered_record_id AND comparison_permit_id = discovered_owner_permit_id)) IS TRUE)`,
    `CONSTRAINT t_events_purged_comparison CHECK ((comparison_result <> 'PURGED' OR (purged_discovery_marker = 1 AND candidate_record_id = discovered_record_id)) IS TRUE)`,
    `CONSTRAINT t_events_purged_discovery_fields CHECK ((purged_discovery_marker = 0 OR (event_type IN ('OUTCOME_UNKNOWN_RECORDED', 'RECOVERY_RESOLUTION_RECORDED') AND canonical_permit_id IS NULL AND canonical_record_id IS NULL AND affected_permit_id IS NULL AND (evidence_kind = 'EXISTING_PUBLICATION' OR secondary_evidence_kind = 'EXISTING_PUBLICATION') AND json_extract(result_projection, '$.storage_status') = 'PURGED' AND json_extract(result_projection, '$.purged_discovery_event_id') = event_id AND json_extract(result_projection, '$.disposition') <> 'EXISTING_PUBLICATION_MATCH')) IS TRUE)`,
    `CONSTRAINT t_events_evidence_position CHECK (((evidence_invocation_id IS NULL AND evidence_event_no IS NULL) OR (evidence_invocation_id IS NOT NULL AND evidence_event_no BETWEEN 1 AND 9007199254740991 AND NOT (evidence_invocation_id = invocation_id AND evidence_event_no >= event_no))) IS TRUE)`,
    `CONSTRAINT t_events_evidence_commit CHECK (evidence_commit_id IS NULL OR evidence_record_id IS NOT NULL)`,
    `CONSTRAINT t_events_failure_group CHECK (((failure_stage IS NULL AND failure_code IS NULL) OR (failure_stage IS NOT NULL AND length(failure_stage) > 0 AND failure_code IS NOT NULL AND length(failure_code) > 0)) IS TRUE)`,
    `CONSTRAINT t_events_conflict_kind CHECK (comparison_result <> 'DIFFERENT' OR (conflict_kind IS NOT NULL AND length(conflict_kind) > 0))`,
    `CONSTRAINT t_events_block_reason CHECK (block_reason IS NULL OR block_reason IN ('STORAGE_UNKNOWN', 'EXACT_BYTES_UNAVAILABLE', 'CANDIDATE_CONFLICT', 'RECORD_INTEGRITY', 'PROTOCOL_VIOLATION'))`,
    `CONSTRAINT t_events_receipt_group CHECK (((observed_receipt_record_id IS NULL AND observed_receipt_commit_id IS NULL AND observed_receipt_ordinal IS NULL AND observed_receipt_length IS NULL) OR (observed_receipt_record_id IS NOT NULL AND observed_receipt_commit_id IS NOT NULL AND observed_receipt_ordinal BETWEEN 1 AND 9007199254740991 AND observed_receipt_length BETWEEN 1 AND 9007199254740991 AND (observed_receipt_record_id = canonical_record_id OR observed_receipt_record_id = comparison_record_id OR observed_receipt_record_id = evidence_record_id))) IS TRUE)`,
    `CONSTRAINT t_events_permit_images CHECK (((affected_permit_id IS NULL AND permit_before IS NULL AND permit_after IS NULL) OR (affected_permit_id IS NOT NULL AND permit_before IS NOT NULL AND permit_after IS NOT NULL AND json_valid(permit_before) AND json_type(permit_before) = 'object' AND json_valid(permit_after) AND json_type(permit_after) = 'object')) IS TRUE)`,
    `CONSTRAINT t_events_granted_events CHECK (granted_evidence_events BETWEEN 0 AND 9007199254740991)`,
    `CONSTRAINT t_events_granted_bytes CHECK (granted_evidence_bytes BETWEEN 0 AND 9007199254740991)`,
    `CONSTRAINT t_events_result CHECK ((json_valid(result_projection) AND json_type(result_projection) = 'object') IS TRUE)`,
    `CONSTRAINT t_events_admission_fields CHECK ((event_type <> 'INVOCATION_ADMITTED' OR (event_no = 1 AND evidence_kind = 'DURABLE_ADMISSION' AND comparison_result = 'NOT_PERFORMED' AND candidate_record_id IS NULL AND canonical_permit_id IS NULL AND canonical_record_id IS NULL AND comparison_permit_id IS NULL AND comparison_record_id IS NULL AND discovered_record_id IS NULL AND affected_permit_id IS NULL AND observed_receipt_record_id IS NULL AND failure_stage IS NULL AND failure_code IS NULL AND block_reason IS NULL AND json_extract(result_projection, '$.disposition') = 'AWAITING_CANDIDATE' AND json_extract(result_projection, '$.core_admitted') = 1 AND json_extract(result_projection, '$.settled') = 0 AND json_extract(result_projection, '$.purged_discovery_event_id') IS NULL)) IS TRUE)`,
    `CONSTRAINT t_events_refusal_fields CHECK ((event_type <> 'ADAPTER_ADMISSION_REFUSED' OR (evidence_kind = 'ADAPTER_COMPLETION' AND comparison_result = 'NOT_PERFORMED' AND candidate_record_id IS NULL AND canonical_permit_id IS NULL AND canonical_record_id IS NULL AND observed_receipt_record_id IS NULL AND discovered_record_id IS NULL AND json_extract(result_projection, '$.adapter_capture_admitted') = 0 AND json_extract(result_projection, '$.disposition') = 'ADMISSION_REFUSED')) IS TRUE)`,
    `CONSTRAINT t_events_construction_fields CHECK ((event_type <> 'CONSTRUCTION_FAILURE_OBSERVED' OR (evidence_kind = 'ADAPTER_COMPLETION' AND comparison_result = 'NOT_PERFORMED' AND candidate_record_id IS NULL AND canonical_permit_id IS NULL AND canonical_record_id IS NULL AND observed_receipt_record_id IS NULL AND discovered_record_id IS NULL AND failure_stage IS NOT NULL AND failure_code IS NOT NULL AND json_extract(result_projection, '$.failure_observed') = 1 AND json_extract(result_projection, '$.failure_kind') = 'CONSTRUCTION_NO_CANDIDATE' AND json_extract(result_projection, '$.capture_fact') = 'CONSTRUCTION_FAILED' AND json_extract(result_projection, '$.adapter_capture_admitted') = 1)) IS TRUE)`,
    `CONSTRAINT t_events_binding_fields CHECK ((event_type <> 'CANDIDATE_BOUND' OR (candidate_record_id IS NOT NULL AND canonical_permit_id IS NOT NULL AND canonical_record_id IS NULL AND affected_permit_id = canonical_permit_id AND evidence_kind IN ('ORIGINAL_CANONICAL_INPUT', 'ORIGINAL_SURVIVOR') AND comparison_result = 'NOT_PERFORMED' AND json_extract(result_projection, '$.candidate_record_id') = candidate_record_id AND json_extract(result_projection, '$.canonical_permit_id') = canonical_permit_id AND json_extract(result_projection, '$.capture_fact') = 'CANDIDATE_KNOWN')) IS TRUE)`,
    `CONSTRAINT t_events_preparation_fields CHECK ((event_type <> 'CANDIDATE_PREPARED' OR (candidate_record_id IS NOT NULL AND canonical_permit_id IS NOT NULL AND canonical_record_id = candidate_record_id AND affected_permit_id = canonical_permit_id AND evidence_kind = 'RETAINED_CANONICAL_CUSTODY' AND comparison_result = 'NOT_PERFORMED' AND observed_receipt_record_id IS NULL AND json_extract(result_projection, '$.canonical_record_id') = canonical_record_id AND json_extract(result_projection, '$.storage_status') = 'PREPARED')) IS TRUE)`,
    `CONSTRAINT t_events_existing_candidate_fields CHECK ((event_type <> 'EXISTING_CANDIDATE_MATCHED' OR (candidate_record_id IS NOT NULL AND canonical_permit_id IS NOT NULL AND affected_permit_id IS NULL AND comparison_result IN ('EXACT', 'NOT_PERFORMED') AND evidence_kind IN ('ORIGINAL_CANONICAL_INPUT', 'ORIGINAL_SURVIVOR', 'RETAINED_CANONICAL_CUSTODY') AND (comparison_result = 'EXACT' OR (evidence_invocation_id IS NOT NULL AND evidence_event_no IS NOT NULL AND (evidence_kind = 'RETAINED_CANONICAL_CUSTODY' OR secondary_evidence_kind = 'RETAINED_CANONICAL_CUSTODY'))) AND json_extract(result_projection, '$.disposition') = 'EXISTING_CANDIDATE_MATCH')) IS TRUE)`,
    `CONSTRAINT t_events_existing_publication_fields CHECK ((event_type <> 'EXISTING_PUBLICATION_MATCHED' OR (candidate_record_id IS NOT NULL AND canonical_permit_id IS NOT NULL AND canonical_record_id = candidate_record_id AND observed_receipt_record_id = canonical_record_id AND affected_permit_id IS NULL AND comparison_result IN ('EXACT', 'NOT_PERFORMED') AND (evidence_kind = 'EXISTING_PUBLICATION' OR secondary_evidence_kind = 'EXISTING_PUBLICATION') AND (comparison_result = 'EXACT' OR (evidence_invocation_id IS NOT NULL AND evidence_event_no IS NOT NULL AND (evidence_kind = 'RETAINED_CANONICAL_CUSTODY' OR secondary_evidence_kind = 'RETAINED_CANONICAL_CUSTODY'))) AND json_extract(result_projection, '$.disposition') = 'EXISTING_PUBLICATION_MATCH' AND json_extract(result_projection, '$.storage_status') = 'PUBLISHED')) IS TRUE)`,
    `CONSTRAINT t_events_publication_fields CHECK ((event_type <> 'PUBLICATION_COMMITTED' OR (evidence_kind = 'PUBLICATION_TRANSACTION' AND comparison_result = 'NOT_PERFORMED' AND candidate_record_id IS NOT NULL AND canonical_permit_id IS NOT NULL AND canonical_record_id = candidate_record_id AND affected_permit_id = canonical_permit_id AND observed_receipt_record_id = canonical_record_id AND json_extract(result_projection, '$.storage_status') = 'PUBLISHED' AND json_extract(result_projection, '$.receipt_record_id') = observed_receipt_record_id AND json_extract(result_projection, '$.receipt_commit_id') = observed_receipt_commit_id AND json_extract(result_projection, '$.receipt_ordinal') = observed_receipt_ordinal AND json_extract(result_projection, '$.receipt_length') = observed_receipt_length)) IS TRUE)`,
    `CONSTRAINT t_events_failure_fields CHECK ((event_type <> 'INVOCATION_FAILURE_OBSERVED' OR (evidence_kind = 'INVOCATION_FAILURE' AND failure_stage IS NOT NULL AND failure_code IS NOT NULL AND json_extract(result_projection, '$.failure_observed') = 1)) IS TRUE)`,
    `CONSTRAINT t_events_unknown_fields CHECK ((event_type <> 'OUTCOME_UNKNOWN_RECORDED' OR (comparison_result <> 'DIFFERENT' AND json_extract(result_projection, '$.disposition') = 'UNKNOWN_INVOCATION_OUTCOME')) IS TRUE)`,
    `CONSTRAINT t_events_conflict_fields CHECK ((event_type <> 'CANDIDATE_CONFLICT_RECORDED' OR (candidate_record_id IS NOT NULL AND canonical_permit_id IS NULL AND canonical_record_id IS NULL AND affected_permit_id IS NULL AND comparison_result = 'DIFFERENT' AND conflict_kind IS NOT NULL AND (evidence_kind = 'PROTOCOL_FAILURE' OR secondary_evidence_kind = 'PROTOCOL_FAILURE') AND json_extract(result_projection, '$.disposition') = 'CONFLICTING_CANDIDATE')) IS TRUE)`,
    `CONSTRAINT t_events_quarantine_fields CHECK ((event_type <> 'INVOCATION_QUARANTINED' OR (block_reason IN ('CANDIDATE_CONFLICT', 'RECORD_INTEGRITY', 'PROTOCOL_VIOLATION') AND json_extract(result_projection, '$.disposition') = 'QUARANTINED_INVOCATION')) IS TRUE)`,
    `CONSTRAINT t_events_recovery_fields CHECK (event_type <> 'RECOVERY_RESOLUTION_RECORDED' OR actor_category = 'CORE_RECOVERY')`,
    `CONSTRAINT t_events_ack_fields CHECK ((event_type <> 'ACK_OBSERVED' OR (evidence_kind = 'CORE_ACK_OBSERVATION' AND affected_permit_id IS NULL AND json_extract(result_projection, '$.ack_observed') = 1)) IS TRUE)`,
    `CONSTRAINT t_events_settlement_fields CHECK ((event_type <> 'INVOCATION_SETTLED' OR (evidence_kind = 'ACCOUNTED_SETTLEMENT' AND affected_permit_id IS NULL AND json_extract(result_projection, '$.settled') = 1 AND json_extract(result_projection, '$.reserve_record') = 0 AND json_extract(result_projection, '$.reserve_ride') = 0 AND json_extract(result_projection, '$.reserved_payload_bytes') = 0 AND json_extract(result_projection, '$.reserved_evidence_events') = 0 AND json_extract(result_projection, '$.reserved_evidence_bytes') = 0)) IS TRUE)`,
  ],
});

// SB:54–302 inherited declarations; C2:104–226,848–1056; C3:137–253.
// Each declaration is independent; no inferred type/default from an FK tuple.
const projectionExpression = (fields: readonly string[]) =>
  `json_object(${fields.map(f => `'${f}', ${f}`).join(', ')})`;
export const V2_DECLARATIONS = freezeData({
  meta: ['id INTEGER PRIMARY KEY', 'version INTEGER NOT NULL', 'schema_identity TEXT NOT NULL',
    'incarnation TEXT NOT NULL COLLATE BINARY', 'next_namespace INTEGER NOT NULL',
    'next_publication INTEGER NOT NULL', 'policy TEXT NOT NULL'],
  scopes: ['key TEXT PRIMARY KEY COLLATE BINARY', 'account_key TEXT NOT NULL COLLATE BINARY',
    'ride_key TEXT NOT NULL COLLATE BINARY', 'epoch INTEGER NOT NULL', 'revoked INTEGER NOT NULL'],
  sessions: ['id TEXT PRIMARY KEY COLLATE BINARY', 'scope_key TEXT NOT NULL COLLATE BINARY',
    'state TEXT NOT NULL', 'recovery_epoch INTEGER NOT NULL', 'manifest TEXT', ...V2_APPENDED_DECLARATIONS.sessions],
  streams: ['id TEXT PRIMARY KEY COLLATE BINARY', 'session_id TEXT NOT NULL COLLATE BINARY',
    'epoch INTEGER NOT NULL', 'verifier TEXT NOT NULL', 'claimed INTEGER NOT NULL', 'clean_close TEXT',
    'admission_state TEXT NOT NULL', 'disposition TEXT NOT NULL', 'next_invocation INTEGER NOT NULL',
    'close_high_water INTEGER', 'gate_close_kind TEXT', 'resolution_epoch INTEGER', ...V2_APPENDED_DECLARATIONS.streams],
  rides: ['key TEXT PRIMARY KEY COLLATE BINARY', 'next_ordinal INTEGER NOT NULL'],
  records: ['id TEXT PRIMARY KEY COLLATE BINARY', 'session_id TEXT NOT NULL COLLATE BINARY',
    'stream_id TEXT NOT NULL COLLATE BINARY', 'ride_key TEXT NOT NULL COLLATE BINARY', 'sequence INTEGER NOT NULL',
    'kind TEXT NOT NULL', 'transport TEXT NOT NULL', 'bytes BLOB', 'digest TEXT NOT NULL', 'length INTEGER NOT NULL',
    'preparing_epoch INTEGER NOT NULL', 'published INTEGER NOT NULL', 'commit_id TEXT COLLATE BINARY',
    'ordinal INTEGER', 'recovered INTEGER NOT NULL', 'purged INTEGER NOT NULL', ...V2_APPENDED_DECLARATIONS.records],
  permits: ['id TEXT PRIMARY KEY NOT NULL COLLATE BINARY', 'session_id TEXT NOT NULL COLLATE BINARY',
    'stream_id TEXT NOT NULL COLLATE BINARY', 'creating_invocation_id TEXT NOT NULL COLLATE BINARY',
    'writer_epoch INTEGER NOT NULL', 'origin TEXT NOT NULL COLLATE BINARY', 'state TEXT NOT NULL COLLATE BINARY',
    'last_confirmed_phase TEXT NOT NULL COLLATE BINARY', 'record_id TEXT COLLATE BINARY', 'sequence INTEGER',
    'kind TEXT COLLATE BINARY', 'candidate_length INTEGER', 'candidate_digest TEXT COLLATE BINARY',
    'retained_record_id TEXT COLLATE BINARY', 'failure_kind TEXT COLLATE BINARY', 'block_reason TEXT COLLATE BINARY',
    'resolution_epoch INTEGER', 'reserve_record INTEGER NOT NULL', 'reserve_ride INTEGER NOT NULL',
    'reserved_payload_bytes INTEGER NOT NULL', 'last_event_id TEXT NOT NULL COLLATE BINARY', 'absence_event_id TEXT COLLATE BINARY',
    `required_creator_adapter_admission INTEGER GENERATED ALWAYS AS (CASE WHEN origin <> 'COORDINATOR' THEN NULL WHEN state = 'REFUSED' THEN 0 WHEN failure_kind = 'CONSTRUCTION_NO_CANDIDATE' THEN 1 WHEN last_confirmed_phase IN ('BOUND', 'PREPARED', 'PUBLISHED') THEN 1 ELSE NULL END) STORED`,
    `row_projection TEXT COLLATE BINARY GENERATED ALWAYS AS (${projectionExpression(PERMIT_FIELDS)}) STORED`],
  invocations: ['id TEXT PRIMARY KEY NOT NULL COLLATE BINARY', 'scope_key TEXT NOT NULL COLLATE BINARY',
    'session_id TEXT NOT NULL COLLATE BINARY', 'stream_id TEXT NOT NULL COLLATE BINARY', 'origin TEXT NOT NULL COLLATE BINARY',
    'original_writer_epoch INTEGER NOT NULL', 'invocation_no INTEGER NOT NULL', 'creation_counter INTEGER NOT NULL',
    'related_invocation_id TEXT COLLATE BINARY', 'core_admitted INTEGER NOT NULL', 'adapter_capture_admitted INTEGER',
    'candidate_record_id TEXT COLLATE BINARY', 'candidate_sequence INTEGER', 'candidate_kind TEXT COLLATE BINARY',
    'candidate_length INTEGER', 'candidate_digest TEXT COLLATE BINARY', 'canonical_permit_id TEXT COLLATE BINARY',
    'canonical_record_id TEXT COLLATE BINARY', 'resolution_relationship TEXT NOT NULL COLLATE BINARY',
    'resolution_invocation_id TEXT COLLATE BINARY', 'disposition TEXT NOT NULL COLLATE BINARY', 'settled INTEGER NOT NULL',
    'capture_fact TEXT NOT NULL COLLATE BINARY', 'storage_status TEXT NOT NULL COLLATE BINARY', 'failure_observed INTEGER NOT NULL',
    'failure_kind TEXT COLLATE BINARY', 'failure_stage TEXT COLLATE BINARY', 'failure_code TEXT COLLATE BINARY',
    'ack_observed INTEGER', 'resolution_epoch INTEGER', 'reserve_record INTEGER NOT NULL', 'reserve_ride INTEGER NOT NULL',
    'reserved_payload_bytes INTEGER NOT NULL', 'reserved_evidence_events INTEGER NOT NULL', 'reserved_evidence_bytes INTEGER NOT NULL',
    'receipt_record_id TEXT COLLATE BINARY', 'receipt_commit_id TEXT COLLATE BINARY', 'receipt_ordinal INTEGER', 'receipt_length INTEGER',
    'purged_discovery_event_id TEXT COLLATE BINARY', 'head_event_no INTEGER NOT NULL', 'head_event_id TEXT NOT NULL COLLATE BINARY',
    `purged_discovery_requirement INTEGER GENERATED ALWAYS AS (CASE WHEN purged_discovery_event_id IS NULL THEN NULL ELSE 1 END) STORED`,
    `publication_discovery TEXT COLLATE BINARY GENERATED ALWAYS AS (CASE WHEN storage_status = 'PURGED' THEN 'PUBLISHED_IDENTITY_PURGED' ELSE 'NONE' END) STORED`,
    `row_projection TEXT COLLATE BINARY GENERATED ALWAYS AS (${projectionExpression(INVOCATION_FIELDS)}) STORED`],
  invocation_evidence: ['event_id TEXT PRIMARY KEY NOT NULL COLLATE BINARY', 'invocation_id TEXT NOT NULL COLLATE BINARY',
    'event_no INTEGER NOT NULL', 'event_type TEXT NOT NULL COLLATE BINARY', 'actor_category TEXT NOT NULL COLLATE BINARY',
    'scope_key TEXT NOT NULL COLLATE BINARY', 'session_id TEXT NOT NULL COLLATE BINARY', 'stream_id TEXT NOT NULL COLLATE BINARY',
    'original_writer_epoch INTEGER NOT NULL', 'resolution_epoch INTEGER', 'evidence_kind TEXT NOT NULL COLLATE BINARY',
    'secondary_evidence_kind TEXT COLLATE BINARY', 'candidate_record_id TEXT COLLATE BINARY', 'candidate_sequence INTEGER',
    'candidate_kind TEXT COLLATE BINARY', 'candidate_length INTEGER', 'candidate_digest TEXT COLLATE BINARY',
    'canonical_permit_id TEXT COLLATE BINARY', 'canonical_record_id TEXT COLLATE BINARY', 'comparison_permit_id TEXT COLLATE BINARY',
    'comparison_record_id TEXT COLLATE BINARY', 'discovered_record_id TEXT COLLATE BINARY',
    'discovered_owner_permit_id TEXT COLLATE BINARY', 'discovered_commit_id TEXT COLLATE BINARY',
    'discovered_ordinal INTEGER', 'discovered_length INTEGER', 'discovered_publication_counter INTEGER', 'discovered_purged INTEGER',
    'evidence_invocation_id TEXT COLLATE BINARY', 'evidence_event_no INTEGER', 'evidence_record_id TEXT COLLATE BINARY',
    'evidence_commit_id TEXT COLLATE BINARY', 'comparison_result TEXT NOT NULL COLLATE BINARY', 'conflict_kind TEXT COLLATE BINARY',
    'block_reason TEXT COLLATE BINARY', 'failure_stage TEXT COLLATE BINARY', 'failure_code TEXT COLLATE BINARY',
    'observed_receipt_record_id TEXT COLLATE BINARY', 'observed_receipt_commit_id TEXT COLLATE BINARY',
    'observed_receipt_ordinal INTEGER', 'observed_receipt_length INTEGER', 'affected_permit_id TEXT COLLATE BINARY',
    'permit_before TEXT COLLATE BINARY', 'permit_after TEXT COLLATE BINARY', 'granted_evidence_events INTEGER NOT NULL',
    'granted_evidence_bytes INTEGER NOT NULL', 'result_projection TEXT NOT NULL COLLATE BINARY',
    `purged_discovery_marker INTEGER GENERATED ALWAYS AS (CASE WHEN discovered_record_id IS NOT NULL AND discovered_purged = 1 AND candidate_record_id IS NOT NULL AND comparison_result = 'PURGED' THEN 1 ELSE 0 END) STORED`],
});
// Names follow the same ordered 39-edge registry. Base names retained from SB;
// their composite tuples are the CF superseding relationships, not extra FKs.
const foreignKeyNames = [
  'fk_sessions_scope', 'fk_streams_session',
  't_fk_permits_stream', 't_fk_permits_creator', 't_fk_permits_creator_adapter_requirement',
  't_fk_permits_retained', 't_fk_permits_last_event', 't_fk_permits_absence_event',
  't_fk_records_stream', 't_fk_records_session_ride', 't_fk_records_ride', 't_fk_records_owner_candidate',
  't_fk_records_owner_active_state', 't_fk_records_owner_confirmed_phase', 't_fk_records_preparation_event',
  't_fk_records_publication_event', 't_fk_invocations_session_scope', 't_fk_invocations_stream',
  't_fk_invocations_related', 't_fk_invocations_resolution', 't_fk_invocations_candidate_owner',
  't_fk_invocations_record', 't_fk_invocations_record_owner', 't_fk_invocations_receipt',
  't_fk_invocations_purged_discovery', 't_fk_invocations_head_projection', 't_fk_events_session_scope',
  't_fk_events_invocation', 't_fk_events_canonical_permit', 't_fk_events_canonical_record',
  't_fk_events_canonical_record_owner', 't_fk_events_comparison_permit', 't_fk_events_comparison_record',
  't_fk_events_discovered_publication', 't_fk_events_evidence_position', 't_fk_events_evidence_record',
  't_fk_events_evidence_receipt', 't_fk_events_observed_receipt', 't_fk_events_affected_permit',
];
export const V2_TABLE_SQL: Readonly<Record<V2Table, string>> = freezeData(Object.fromEntries(
  (Object.keys(V2_COLUMNS) as V2Table[]).map(table => [table, `CREATE TABLE ${table} (\n  ${[
    ...V2_DECLARATIONS[table],
    ...V2_INHERITED_CHECKS[table],
    ...(table === 'sessions' ? V2_U1_CHECKS.sessions : table === 'streams' ? V2_U1_CHECKS.streams
      : table === 'records' ? V2_U1_CHECKS.records : []),
    ...V2_FOREIGN_KEYS.flatMap((f, n) => f.table === table ? [
      `CONSTRAINT ${foreignKeyNames[n]} FOREIGN KEY (${f.columns.join(', ')}) REFERENCES ${f.parent} (${f.parentColumns.join(', ')}) ON UPDATE ${f.onUpdate} ON DELETE ${f.onDelete} ${f.timing}`,
    ] : []),
  ].join(',\n  ')}\n) STRICT;`]),
) as Record<V2Table, string>);
export const V2_INDEX_SQL = freezeData(V2_INDEXES.map(i =>
  `CREATE ${i.unique ? 'UNIQUE ' : ''}INDEX ${i.name} ON ${i.table} (${i.columns.join(', ')})${i.where ? ` WHERE ${i.where}` : ''};`));
/**
 * Executable retained physical candidate for PRIVATE FIXTURE construction only.
 * NOT an initialization API or a complete operational V2 edition. The two
 * Owner-authorized D8 predicate amendments are known; they do not implement
 * D8 operations, accounting, replay, authority or writable handoff.
 * G1–G10 guard SQL is deliberately absent AND explicitly unresolved.
 */
export const V2_RETAINED_SCHEMA_SQL = Object.values(V2_TABLE_SQL).join('\n') + '\n' + V2_INDEX_SQL.join('\n');

export interface V2CatalogObservation {
  metadata: typeof V2_METADATA;
  tables: readonly { name: string; columns: readonly { name: string; hidden: number }[] }[];
  indexes: readonly IndexDefinition[];
  foreignKeys: readonly ForeignKeyDefinition[];
  otherObjects: readonly { type: string; name: string; sql: string | null }[];
}
/** Structural data boundary only, not byte-bounded comparison or native evidence.
 * Missing/altered manifest members remain comparison inputs (including partial
 * initialization). No FK identifier exists here; do not invent one for its
 * multiset. Ordinary data only; arbitrary Proxy traps cannot be ruled out.
 */
function validatePreparedV2CatalogObservation(value: unknown): void {
  const code = 'MALFORMED_PREPARED_CATALOG';
  const record = (input: unknown, fields: readonly string[]): Row => {
    insist(input !== null && typeof input === 'object' && !Array.isArray(input)
      && [Object.prototype, null].includes(Object.getPrototypeOf(input)), code);
    const keys = Reflect.ownKeys(input as object);
    insist(keys.length === fields.length && keys.every(k => typeof k === 'string' && fields.includes(k)), code);
    for (const field of fields) {
      const d = Object.getOwnPropertyDescriptor(input, field);
      insist(d && 'value' in d && d.enumerable && d.value !== undefined, code);
    }
    return input as Row;
  };
  const list = (input: unknown, visit: (entry: unknown) => void): void => {
    insist(Array.isArray(input) && Object.getPrototypeOf(input) === Array.prototype, code);
    const values = input as unknown[];
    insist(Reflect.ownKeys(values).length === values.length + 1, code);
    for (let n = 0; n < values.length; n++) {
      const d = Object.getOwnPropertyDescriptor(values, String(n));
      insist(d && 'value' in d && d.enumerable && d.value !== undefined, code);
      visit(d!.value);
    }
  };
  const text = (input: unknown) => insist(typeof input === 'string', code);
  const texts = (input: unknown) => list(input, text);
  const tableName = (input: unknown) =>
    insist(typeof input === 'string' && Object.hasOwn(V2_COLUMNS, input), code);
  const unique = (names: Set<string>, name: string): void => {
    insist(!names.has(name), 'DUPLICATE_PREPARED_CATALOG_IDENTITY'); names.add(name);
  };
  const actual = record(value, ['metadata', 'tables', 'indexes', 'foreignKeys', 'otherObjects']);
  const metadata = record(actual.metadata, Object.keys(V2_METADATA));
  for (const key of Object.keys(V2_METADATA) as (keyof typeof V2_METADATA)[]) {
    // Wrong but well-typed edition values remain METADATA differences, not a
    // structural refusal. No new numeric range or literal edition is selected.
    insist(typeof V2_METADATA[key] === 'number' ? Number.isSafeInteger(metadata[key])
      : typeof metadata[key] === 'string', code);
  }
  const tables = new Set<string>(), indexes = new Set<string>();
  list(actual.tables, entry => {
    const table = record(entry, ['name', 'columns']); text(table.name); unique(tables, table.name);
    const columns = new Set<string>();
    list(table.columns, entry => {
      const column = record(entry, ['name', 'hidden']); text(column.name); unique(columns, column.name);
      insist(Number.isSafeInteger(column.hidden), code);
    });
  });
  list(actual.indexes, entry => {
    const index = record(entry, ['name', 'table', 'columns', 'unique', 'where', 'collations', 'descending']);
    text(index.name); unique(indexes, index.name); tableName(index.table);
    texts(index.columns); texts(index.collations);
    list(index.descending, entry => insist(typeof entry === 'boolean', code));
    insist(typeof index.unique === 'boolean' && (index.where === null || typeof index.where === 'string'), code);
  });
  list(actual.foreignKeys, entry => {
    const fk = record(entry, ['table', 'columns', 'parent', 'parentColumns', 'parentKey',
      'timing', 'onUpdate', 'onDelete', 'collations']);
    tableName(fk.table); tableName(fk.parent); texts(fk.columns); texts(fk.parentColumns);
    text(fk.parentKey); texts(fk.collations);
    for (const key of ['timing', 'onUpdate', 'onDelete'] as const) {
      insist(V2_FOREIGN_KEYS.some(expected => expected[key] === fk[key]), code);
    }
  });
  list(actual.otherObjects, entry => {
    const object = record(entry, ['type', 'name', 'sql']); text(object.type); text(object.name);
    insist(object.sql === null || typeof object.sql === 'string', code);
  });
}
export function comparePreparedV2Catalog(actual: V2CatalogObservation): Readonly<{
  accepted: false; status: 'INCOMPATIBLE' | 'INCOMPLETE_INITIALIZATION' | 'UNRESOLVED';
  differences: readonly string[]; unresolved: typeof V2_UNRESOLVED;
}> {
  validatePreparedV2CatalogObservation(actual);
  const differences: string[] = [];
  for (const key of Object.keys(V2_METADATA) as (keyof typeof V2_METADATA)[]) {
    if (actual.metadata[key] !== V2_METADATA[key]) differences.push(`METADATA:${key}`);
  }
  // Explicit property order makes comparison independent of JS object key order.
  const indexImage = (i: IndexDefinition) => JSON.stringify([
    i.name, i.table, i.columns, i.unique, i.where, i.collations, i.descending,
  ]);
  const fkImage = (f: ForeignKeyDefinition) => JSON.stringify([
    f.table, f.columns, f.parent, f.parentColumns, f.parentKey, f.timing, f.onUpdate, f.onDelete, f.collations,
  ]);
  const multiset = (label: string, expected: readonly string[], observed: readonly string[]) => {
    const remaining = [...observed];
    for (const item of expected) {
      const at = remaining.indexOf(item);
      if (at < 0) differences.push(`MISSING_OR_ALTERED_${label}:${item}`);
      else remaining.splice(at, 1);
    }
    for (const item of remaining) differences.push(`UNEXPECTED_${label}:${item}`);
  };
  multiset('TABLE', Object.keys(V2_COLUMNS), actual.tables.map(t => t.name));
  for (const [name, columns] of Object.entries(V2_COLUMNS)) {
    const table = actual.tables.find(t => t.name === name);
    if (!table) continue;
    const generated = name === 'permits' ? 2 : name === 'invocations' ? 3 : name === 'invocation_evidence' ? 1 : 0;
    const expected = columns.map((column, n) => [column, n >= columns.length - generated ? 3 : 0]);
    if (JSON.stringify(table.columns.map(c => [c.name, c.hidden])) !== JSON.stringify(expected)) {
      differences.push(`ORDERED_COLUMNS_OR_GENERATION:${name}`);
    }
  }
  multiset('INDEX', [...V2_INDEXES, ...V2_AUTOINDEXES].map(indexImage), actual.indexes.map(indexImage));
  multiset('FOREIGN_KEY', V2_FOREIGN_KEYS.map(fkImage), actual.foreignKeys.map(fkImage));
  for (const object of actual.otherObjects) {
    // Unknown guard disposition is never interpreted as "no guards required".
    differences.push(`${object.type === 'trigger' ? 'UNRESOLVED_GUARD' : 'UNEXPECTED_OBJECT'}:${object.name}`);
  }
  const missingTables = actual.tables.length < Object.keys(V2_COLUMNS).length
    && actual.tables.every(t => Object.hasOwn(V2_COLUMNS, t.name))
    && !differences.some(d => d.startsWith('METADATA:'));
  return freezeData({ accepted: false, status: missingTables ? 'INCOMPLETE_INITIALIZATION'
    : differences.length ? 'INCOMPATIBLE' : 'UNRESOLVED', differences, unresolved: V2_UNRESOLVED } as const);
}

/** SQL token comparison preserves literals, expressions, identifiers and order.
 * Only SQL whitespace/comments and the terminal semicolon are immaterial.
 * It is intentionally conservative, not a general SQL equivalence prover.
 */
export function catalogSqlTokens(sql: string): readonly string[] {
  insist(typeof sql === 'string', 'MALFORMED_CATALOG_SQL_INPUT');
  const pattern = /\s+|--[^\r\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|`(?:``|[^`])*`|\[[^\]]*\]|[A-Za-z_][A-Za-z_0-9]*|[0-9]+|<>|!=|<=|>=|\|\||[^\s]/gy;
  const tokens: string[] = [];
  let position = 0;
  while (position < sql.length) {
    pattern.lastIndex = position;
    const match = pattern.exec(sql);
    insist(match && match.index === position, 'UNSUPPORTED_CATALOG_SQL');
    const token = match[0]; position = pattern.lastIndex;
    if (/^\s|^--|^\/\*/.test(token)) continue;
    // A lone delimiter means a malformed/unclosed token, not missing SQL.
    insist(!["'", '"', '`', '['].includes(token), 'UNSUPPORTED_CATALOG_SQL');
    tokens.push(token);
  }
  if (tokens.at(-1) === ';') tokens.pop();
  return tokens;
}
export const V2_EXPECTED_PHYSICAL_CATALOG = freezeData({
  tables: V2_TABLE_SQL,
  indexes: V2_INDEX_SQL,
  autoindexes: V2_AUTOINDEXES,
  metadata: V2_METADATA,
  // Non-null design data, explicitly incomplete and deny-only. Never an
  // enabling oracle and never part of V2_RETAINED_SCHEMA_SQL.
  guards: V2_DESIGN_GUARD_SPECIFICATION,
  unresolved: V2_UNRESOLVED,
});
export const V2_SOURCE_CONFLICTS = freezeData([
  { constraints: ['t_permits_failure', 't_permits_state_phase', 't_invocations_capture', 't_invocations_failure_group'],
    source: 'C2:410–556,1470–1486,1652–1692 versus retained D9A',
    detail: 'CORE_DISPATCH_PREVENTED/CORE_NOT_DISPATCHED are not represented by these retained checks. Persistent D9A remains disabled, not encoded in an arbitrary field.' },
  { constraints: ['t_permits_terminal_reservation', 't_invocations_settled_reservations'],
    source: 'C2:684–694,1798–1816 versus approved accounting release prerequisites',
    detail: 'Zero-reservation shapes are not authority to release resources; Unit 3 accounting translation and completeness remain required.' },
]);
export type PrivateCatalogReader = Pick<DatabaseApi, 'prepare'>;
export interface V2PhysicalObservation {
  schema: readonly Row[];
  tables: readonly { name: V2Table; columns: readonly Row[]; foreignKeys: readonly Row[]; indexes: readonly Row[] }[];
  indexes: readonly { name: string; keys: readonly Row[] }[];
  metadata: readonly Row[];
  applicationId: unknown;
  userVersion: unknown;
}

/**
 * Source-derived cardinalities for a matching observation, not SQLite limits or
 * proof that inspecting an input with these result shapes is safe. The schema
 * query's total remains unknown until the exact guard inventory is accepted.
 */
export const V2_CATALOG_QUERY_SHAPES = (() => {
  const indexes = [...V2_INDEXES, ...V2_AUTOINDEXES];
  return freezeData({
    schema: { columns: 4, knownRows: Object.keys(V2_COLUMNS).length + indexes.length, expectedRows: null },
    tables: (Object.keys(V2_COLUMNS) as V2Table[]).map(name => ({
      name,
      table_xinfo: { columns: 7, expectedRows: V2_COLUMNS[name].length },
      foreign_key_list: { columns: 8, expectedRows: V2_FOREIGN_KEYS
        .filter(fk => fk.table === name).reduce((n, fk) => n + fk.columns.length, 0) },
      index_list: { columns: 5, expectedRows: indexes.filter(i => i.table === name).length },
    })),
    indexes: indexes.map(i => ({
      name: i.name,
      index_xinfo: { columns: 6, expectedRows: i.columns.length + 1 }, // includes the auxiliary rowid
    })),
    metadata: { columns: V2_COLUMNS.meta.length, expectedRows: 1 },
    applicationId: { columns: 1, expectedRows: 1 },
    userVersion: { columns: 1, expectedRows: 1 },
    trustedSchema: { columns: 1, expectedRows: 1 }, // control, not retained in the observation
  });
})();

// Data only. No caller-supplied identifier reaches SQL; no statement is prepared here.
export const V2_CATALOG_SQL_PLAN = (() => {
  const q = V2_CATALOG_QUERY_SHAPES;
  return freezeData([
    { ...q.trustedSchema, sql: 'PRAGMA trusted_schema' },
    { ...q.schema, sql: 'SELECT type,name,tbl_name,sql FROM main.sqlite_schema' },
    ...q.tables.flatMap(t => [
      { ...t.table_xinfo, sql: `SELECT cid,name,type,"notnull",dflt_value,pk,hidden FROM pragma_table_xinfo('${t.name}','main') ORDER BY cid` },
      { ...t.foreign_key_list, sql: `SELECT id,seq,"table","from","to",on_update,on_delete,match FROM pragma_foreign_key_list('${t.name}','main')` },
      { ...t.index_list, sql: `SELECT seq,name,"unique",origin,partial FROM pragma_index_list('${t.name}','main')` },
    ]),
    ...q.indexes.map(i => ({ ...i.index_xinfo,
      sql: `SELECT seqno,cid,name,"desc",coll,"key" FROM pragma_index_xinfo('${i.name}','main') ORDER BY seqno` })),
    { ...q.metadata, sql: `SELECT ${V2_COLUMNS.meta.join(',')} FROM main.meta ORDER BY id` },
    { ...q.applicationId, sql: 'PRAGMA main.application_id' },
    { ...q.userVersion, sql: 'PRAGMA main.user_version' },
  ]);
})();

const u2ExpectedRows = (q: (typeof V2_CATALOG_SQL_PLAN)[number]) =>
  q.expectedRows ?? V2_CATALOG_QUERY_SHAPES.schema.knownRows;

export const V2_U2_CATALOG_CARDINALITY = (() => {
  const shape = V2_CATALOG_QUERY_SHAPES;
  const rowTotals = {
    schema: shape.schema.knownRows,
    tableXinfo: shape.tables.reduce((n, t) => n + t.table_xinfo.expectedRows, 0),
    foreignKeyList: shape.tables.reduce((n, t) => n + t.foreign_key_list.expectedRows, 0),
    indexList: shape.tables.reduce((n, t) => n + t.index_list.expectedRows, 0),
    indexXinfo: shape.indexes.reduce((n, i) => n + i.index_xinfo.expectedRows, 0),
    metadataAndIdentity: shape.metadata.expectedRows + shape.applicationId.expectedRows + shape.userVersion.expectedRows,
  };
  const observation = V2_CATALOG_SQL_PLAN.slice(1); // trusted_schema is not retained
  return freezeData({ ...rowTotals, observationRows: observation.reduce((n, q) => n + u2ExpectedRows(q), 0),
    observationCells: observation.reduce((n, q) => n + u2ExpectedRows(q) * q.columns, 0),
    controlRows: shape.trustedSchema.expectedRows, controlCells: shape.trustedSchema.columns * shape.trustedSchema.expectedRows });
})();

export const V2_CATALOG_SOURCE_FLOORS = (() => {
  const tables = Object.entries(V2_COLUMNS).map(([name, columns]) => ({ name, count: columns.length }));
  const indexKeyColumns = Math.max(...V2_INDEXES.map(i => i.columns.length));
  const resultColumns = Math.max(...V2_CATALOG_SQL_PLAN.map(q => q.columns));
  const sqliteSchemaColumns = 5;
  const sqlBytes = (sql: string) => Buffer.byteLength(sql, 'utf8');
  return freezeData({
    tables, indexKeyColumns, indexRecordColumns: indexKeyColumns + 1, resultColumns, sqliteSchemaColumns,
    column: Math.max(...tables.map(t => t.count), indexKeyColumns + 1, resultColumns, sqliteSchemaColumns),
    catalogStatementBytes: Math.max(...V2_CATALOG_SQL_PLAN.map(q => sqlBytes(q.sql))),
    retainedDdlStatementBytes: Math.max(...[...Object.values(V2_TABLE_SQL), ...V2_INDEX_SQL].map(sqlBytes)),
    generatedFunctionArguments: 2 * Math.max(PERMIT_FIELDS.length, INVOCATION_FIELDS.length),
    catalogBindParameters: 0,
  });
})();

export const V2_SQLITE_LIMIT_NAMES = freezeData(['length', 'sqlLength', 'column', 'exprDepth', 'compoundSelect',
  'vdbeOp', 'functionArg', 'attach', 'likePatternLength', 'variableNumber', 'triggerDepth'] as const);
export type V2SqliteLimits = Readonly<Record<typeof V2_SQLITE_LIMIT_NAMES[number], number>>;

/** Checks explicit values and effective readback; neither supplies defaults nor proves native allocation bounds. */
export function verifyV2SqliteLimits(requested: V2SqliteLimits, effective: object): void {
  insist(Reflect.ownKeys(requested).length === V2_SQLITE_LIMIT_NAMES.length, 'INVALID_CATALOG_LIMIT_CONFIGURATION');
  for (const key of V2_SQLITE_LIMIT_NAMES) {
    const field = Object.getOwnPropertyDescriptor(requested, key);
    insist(field && 'value' in field && Number.isSafeInteger(field.value) && field.value >= 0,
      'INVALID_CATALOG_LIMIT_CONFIGURATION');
    insist(Object.hasOwn(effective, key) && Reflect.get(effective, key) === field.value,
      'CATALOG_LIMIT_READBACK_MISMATCH');
  }
  insist(requested.column >= V2_CATALOG_SOURCE_FLOORS.column
    && requested.sqlLength >= V2_CATALOG_SOURCE_FLOORS.catalogStatementBytes
    && requested.functionArg >= V2_CATALOG_SOURCE_FLOORS.generatedFunctionArguments,
  'CATALOG_LIMIT_BELOW_SOURCE_FLOOR');
}

/** Conditional storage envelope for a coherent, structurally validated schema b-tree.
 * Caller-supplied page count is not a lease, header proof, or parser-memory bound.
 */
export function v2SchemaStorageEnvelope(pageCount: number) {
  insist(Number.isSafeInteger(pageCount) && pageCount > 0, 'CATALOG_PAGE_COUNT_UNPROVED');
  const pageSize = V2_CONNECTION_PROFILE.page_size;
  return Object.freeze({
    schemaObjectCeiling: BigInt(pageCount) * BigInt((pageSize - 8) / 2),
    schemaSqlStorageByteCeiling: BigInt(pageCount) * BigInt(pageSize),
  });
}

type V2RowStep = Readonly<{
  expectedRows: number | null; columns: number; retainedRows: number; retainedBytes: number;
  peakNextRowBytes: number; availablePeakBytes: number;
}>;
const natural = (n: number) => Number.isSafeInteger(n) && n >= 0;

/** Pure reservation check to run BEFORE every next(), including the overflow probe.
 * Byte inputs require independent proof. This helper does not acquire a row or reserve real capacity.
 */
export function planV2CatalogRowStep(state: V2RowStep) {
  const { expectedRows, columns, retainedRows, retainedBytes, peakNextRowBytes, availablePeakBytes } = state;
  insist(expectedRows !== null, 'CATALOG_SCHEMA_OBJECT_BOUND_UNRESOLVED');
  insist(natural(expectedRows) && natural(retainedRows) && retainedRows <= expectedRows
    && natural(columns) && columns > 0 && columns <= V2_CATALOG_SOURCE_FLOORS.resultColumns
    && natural(retainedBytes) && natural(peakNextRowBytes) && peakNextRowBytes > 0
    && natural(availablePeakBytes), 'INVALID_CATALOG_ROW_BUDGET');
  const required = BigInt(retainedBytes) + BigInt(peakNextRowBytes);
  insist(required <= BigInt(availablePeakBytes), 'CATALOG_PROBE_BUDGET_EXCEEDED');
  return Object.freeze({
    requiredPeakBytes: Number(required),
    // A single step computes the next counters only; it never keeps a reference to a row.
    accept(result: null | Readonly<{ row: readonly unknown[]; retainedRowBytes: number }>) {
      if (result === null) {
        insist(retainedRows === expectedRows, 'CATALOG_QUERY_INCOMPLETE');
        return Object.freeze({ retainedRows, retainedBytes, complete: true });
      }
      insist(retainedRows < expectedRows, 'CATALOG_QUERY_ROW_OVERFLOW');
      const { row, retainedRowBytes } = result;
      insist(Array.isArray(row) && row.length === columns, 'INVALID_CATALOG_ROW_SHAPE');
      for (let i = 0; i < columns; i++) {
        const field = Object.getOwnPropertyDescriptor(row, String(i));
        insist(field && 'value' in field, 'INVALID_CATALOG_ROW_SHAPE');
        const v: unknown = field.value;
        insist(v === null || typeof v === 'string' || v instanceof Uint8Array
          || (typeof v === 'number' && Number.isSafeInteger(v))
          || (typeof v === 'bigint' && v >= -(1n << 63n) && v < (1n << 63n)), 'INVALID_CATALOG_ROW_VALUE');
      }
      insist(natural(retainedRowBytes) && retainedRowBytes > 0 && retainedRowBytes <= peakNextRowBytes,
        'CATALOG_ROW_BOUND_VIOLATED');
      return Object.freeze({ retainedRows: retainedRows + 1, retainedBytes: retainedBytes + retainedRowBytes,
        complete: false });
    },
  });
}

// SQLite folds ASCII identifier case, not Unicode case.
const catalogIdentity = (name: string) => name.replace(/[A-Z]/g, c => c.toLowerCase());

/** Ordinary data only. Descriptor inspection does not defend against arbitrary
 * Proxy traps. A trusted acquisition provider must build its own observations.
 */
function snapshotV2PhysicalObservation(value: unknown) {
  const code = 'MALFORMED_PHYSICAL_CATALOG';
  const scalarChecks: (() => void)[] = [];
  const closed = (input: unknown, fields: readonly string[]): Row => {
    insist(input !== null && typeof input === 'object' && !Array.isArray(input)
      && [Object.prototype, null].includes(Object.getPrototypeOf(input)), code);
    const keys = Reflect.ownKeys(input);
    insist(keys.length === fields.length && keys.every(k => typeof k === 'string' && fields.includes(k)), code);
    const data: Row = Object.create(null);
    for (const field of fields) {
      const d = Object.getOwnPropertyDescriptor(input, field);
      insist(d && 'value' in d && d.enumerable, code);
      data[field] = d.value;
    }
    return data;
  };
  const list = <T>(input: unknown, visit: (entry: unknown) => T): T[] => {
    insist(Array.isArray(input) && Object.getPrototypeOf(input) === Array.prototype, code);
    const length = Object.getOwnPropertyDescriptor(input, 'length')!.value;
    insist(Reflect.ownKeys(input).length === length + 1, code);
    const entries = [];
    for (let n = 0; n < length; n++) {
      const d = Object.getOwnPropertyDescriptor(input, String(n));
      insist(d && 'value' in d && d.enumerable, code);
      entries.push(visit(d.value));
    }
    return entries;
  };
  const row = (input: unknown, fields: readonly string[], check: (r: Row) => boolean) => {
    const r = closed(input, fields);
    scalarChecks.push(() => insist(check(r), code));
    return r;
  };
  const integer = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): boolean =>
    typeof v === 'number' && Number.isSafeInteger(v) && !Object.is(v, -0) && v >= min && v <= max;
  const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && !v.includes('\0');
  const bit = (v: unknown) => integer(v, 0, 1);
  const actions = ['NO ACTION', 'RESTRICT', 'SET NULL', 'SET DEFAULT', 'CASCADE'];
  const root = closed(value, ['schema', 'tables', 'indexes', 'metadata', 'applicationId', 'userVersion']);
  const schema = list(root.schema, input => row(input, ['type', 'name', 'tbl_name', 'sql'], r =>
    ['table', 'index', 'view', 'trigger'].includes(r.type) && text(r.name) && text(r.tbl_name) &&
    ((text(r.sql) && r.sql.trim().length > 0) ||
      (r.sql === null && r.type === 'index' && r.name.startsWith('sqlite_autoindex_')))));
  const tables = list(root.tables, input => {
    const t = row(input, ['name', 'columns', 'foreignKeys', 'indexes'], r =>
      text(r.name) && Object.hasOwn(V2_COLUMNS, r.name));
    return {
      name: t.name as V2Table,
      columns: list(t.columns, input => row(input, ['cid', 'name', 'type', 'notnull', 'dflt_value', 'pk', 'hidden'], r =>
        integer(r.cid, 0, columnsFor(t.name) - 1) && text(r.name) && text(r.type) && bit(r.notnull) &&
        (r.dflt_value === null || text(r.dflt_value)) && integer(r.pk, 0, columnsFor(t.name)) && integer(r.hidden, 0, 3))),
      foreignKeys: list(t.foreignKeys, input => row(input, ['id', 'seq', 'table', 'from', 'to', 'on_update', 'on_delete', 'match'],
        r => integer(r.id) && integer(r.seq) && text(r.table) && text(r.from) && text(r.to) &&
          actions.includes(r.on_update) && actions.includes(r.on_delete) && r.match === 'NONE')),
      indexes: list(t.indexes, input => row(input, ['seq', 'name', 'unique', 'origin', 'partial'],
        r => integer(r.seq) && text(r.name) && bit(r.unique) && ['c', 'u', 'pk'].includes(r.origin) && bit(r.partial))),
    };
  });
  const indexes = list(root.indexes, input => {
    const i = row(input, ['name', 'keys'], r => text(r.name));
    return {
      name: i.name as string,
      keys: list(i.keys, input => row(input, ['seqno', 'cid', 'name', 'desc', 'coll', 'key'], r =>
        integer(r.seqno) && integer(r.cid, -2) && (r.cid < 0 ? r.name === null : text(r.name)) &&
        bit(r.desc) && text(r.coll) && bit(r.key))),
    };
  });
  const metadata = list(root.metadata, input => row(input, V2_COLUMNS.meta, r =>
    integer(r.id) && integer(r.version) && text(r.schema_identity) && text(r.incarnation) && text(r.policy) &&
    integer(r.next_namespace, 1) && integer(r.next_publication, 1)));
  function columnsFor(name: V2Table) { return V2_COLUMNS[name].length; }
  for (const check of scalarChecks) check();
  const header = (v: unknown) => integer(v, -(2 ** 31), 2 ** 31 - 1);
  insist(header(root.applicationId) && header(root.userVersion), code);

  const distinct = (values: readonly unknown[]) => insist(new Set(values).size === values.length, code);
  const dense = (values: readonly number[]) => {
    distinct(values);
    insist(values.every(n => n < values.length), code);
  };
  // A trigger can share a name with a table/index in an observation, but it
  // cannot satisfy that object's identity. The comparator reports the collision.
  distinct(schema.map(r => `${r.type}:${catalogIdentity(r.name)}`));
  distinct(tables.map(t => t.name));
  distinct(indexes.map(i => i.name));
  distinct(metadata.map(r => r.id));
  const owners = new Map<string, V2Table>();
  for (const t of tables) {
    insist(t.columns.every((r, n) => r.cid === n), code);
    distinct(t.columns.map(r => r.name));
    const pk = t.columns.flatMap(r => r.pk ? [r.pk - 1] : []);
    dense(pk);
    dense(t.indexes.map(r => r.seq));
    for (const i of t.indexes) {
      insist(!owners.has(i.name), code);
      owners.set(i.name, t.name);
    }
  }
  const groupsFor = (rows: readonly Row[]) => {
    const groups = new Map<number, Row[]>();
    for (const r of rows) {
      let group = groups.get(r.id);
      if (!group) groups.set(r.id, group = []);
      group.push(r);
    }
    dense([...groups.keys()]);
    for (const group of groups.values()) {
      dense(group.map(r => r.seq));
      insist(group.every(r => ['table', 'on_update', 'on_delete', 'match']
        .every(field => r[field] === group[0][field])), code);
    }
    return [...groups.values()];
  };
  const foreignKeyGroups = tables.map(t => groupsFor(t.foreignKeys));
  const keyInspections = new Map(indexes.map(i => [i.name, i]));
  for (const i of indexes) {
    const owner = owners.get(i.name);
    insist(i.keys.every((r, n) => r.seqno === n && (owner === undefined || r.cid < columnsFor(owner))), code);
  }
  // Coverage failures are incompatibilities, not malformed scalar data.
  // Establish them before normalization, even if both sides later disagree
  // with the manifest independently.
  const indexCoverage: string[] = [];
  for (const name of owners.keys()) {
    if (!keyInspections.has(name)) indexCoverage.push(`INDEX_XINFO:${name}`);
  }
  for (const i of indexes) {
    if (!owners.has(i.name)) indexCoverage.push('UNEXPECTED_INDEX_INSPECTION');
  }
  // Missing expected members/arity and extra well-formed objects remain
  // incompatible observations, not fabricated rows. No comparer reads input.
  return freezeData({ schema, tables, indexes, metadata, applicationId: root.applicationId,
    userVersion: root.userVersion, foreignKeyGroups, indexCoverage });
}
/**
 * READ-ONLY helper for an ALREADY-OPEN private scratch/fixture connection.
 * Does not open/copy/rebuild/close originals, prove privacy, grant authority or
 * establish quiescence/handoff. No boolean flag substitutes for a trusted
 * provider. Only fixed manifest identifiers are interpolated into PRAGMAs.
 */
export function inspectPrivateV2Catalog(_db: PrivateCatalogReader): V2PhysicalObservation {
  // iterate() still materializes each row. Refuse without touching the reader
  // until native and JS peak allocations are bounded before prepare/iteration.
  throw new PersistenceError('V2_CATALOG_OUTPUT_MEASUREMENT_UNRESOLVED');
}

/** Filesystem facts only. They do not pin SQLite's pathname open or establish quiescence. */
export function readV2InspectionFileIdentities(mainPath: string) {
  const main = resolve(mainPath);
  insist(realpathSync(dirname(main)) === dirname(main), 'V2_INSPECTION_PATH_ALIAS');
  const identity = (path: string, required: boolean) => {
    let s;
    try { s = lstatSync(path, { bigint: true }); }
    catch (error) {
      if (!required && (error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
    insist(s.isFile() && s.nlink === 1n, 'V2_INSPECTION_FILE_NOT_PRIVATE_REGULAR');
    return Object.freeze({ dev: s.dev, ino: s.ino, bytes: s.size, mode: s.mode, mtime: s.mtimeNs, ctime: s.ctimeNs });
  };
  const journal = identity(`${main}-journal`, false);
  insist(journal === null, 'V2_INSPECTION_ROLLBACK_JOURNAL_PRESENT');
  return Object.freeze({ main: identity(main, true)!, wal: identity(`${main}-wal`, false),
    shm: identity(`${main}-shm`, false), journal });
}
export type V2InspectionFileIdentities = ReturnType<typeof readV2InspectionFileIdentities>;

export function verifyV2InspectionFileContinuity(before: V2InspectionFileIdentities, after: V2InspectionFileIdentities) {
  for (const key of ['main', 'wal', 'shm', 'journal'] as const) {
    const a = before[key], b = after[key];
    insist(a === null ? b === null : b !== null && a.dev === b.dev && a.ino === b.ino &&
      a.bytes === b.bytes && a.mode === b.mode && a.mtime === b.mtime && a.ctime === b.ctime,
    'V2_INSPECTION_FILE_CHANGED');
  }
}

/** Own only a new private scratch directory. This component never opens a
 * source, acquires a lease, or treats callback data as proof of source control. */
export async function withV2ScratchDirectory<T>(use: (destination: string) => Promise<T>, parent = tmpdir()): Promise<T> {
  const dir = mkdtempSync(join(realpathSync(parent), 'rahal-v2-inspect-'), { encoding: 'utf8' });
  const original = lstatSync(dir, { bigint: true });
  const clean = () => {
    const now = lstatSync(dir, { bigint: true });
    insist(now.isDirectory() && now.dev === original.dev && now.ino === original.ino, 'V2_SCRATCH_DIRECTORY_CHANGED');
    rmSync(dir, { recursive: true });
  };
  let result: T;
  try {
    insist(original.isDirectory() && (original.mode & 0o777n) === 0o700n, 'V2_SCRATCH_DIRECTORY_PERMISSIONS');
    result = await use(join(dir, 'catalog.sqlite'));
  } catch (error) {
    try { clean(); } catch (cleanup) { throw new AggregateError([error, cleanup], 'V2_SCRATCH_CLEANUP_FAILED'); }
    throw error;
  }
  clean();
  return result;
}

export function verifyV2ScratchPageEnvelope(policy: Policy, file: V2InspectionFileIdentities, pageCount: number, pageSize: number) {
  validatePolicy(policy);
  insist(pageSize === V2_CONNECTION_PROFILE.page_size && Number.isSafeInteger(pageCount) && pageCount > 0,
    'V2_SCRATCH_PAGE_ENVELOPE');
  const bytes = BigInt(pageCount) * BigInt(pageSize);
  insist(bytes <= BigInt(policy.maxInspectionScratchBytes), 'INSPECTION_SCRATCH_LIMIT');
  insist(file.main.bytes === bytes && (file.main.mode & 0o077n) === 0n && !file.wal && !file.shm && !file.journal,
    'V2_SCRATCH_FILE_ENVELOPE');
  return Object.freeze({ pageCount, pageSize, logicalFileBytes: Number(bytes) });
}

export function v2ScratchConnectionOptions(policy: Policy) {
  validatePolicy(policy);
  return Object.freeze({ readOnly: true, allowExtension: false, enableForeignKeyConstraints: true,
    enableDoubleQuotedStringLiterals: false, defensive: true, readBigInts: true, timeout: policy.inspectionLockWaitMs } as const);
}

type V2ScratchConnection = {
  exec(sql: string): void;
  prepare(sql: string): { get(): Row | undefined; close(): void };
  limits: Record<string, number>;
};
const scratchPragmaNumber = (value: unknown) => typeof value === 'bigint' &&
  value >= 0n && value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : value;

/** Setup for an already-owned scratch connection, never an opener or lease.
 * File settings are verified, never converted to fit inspection. */
export function configureV2ScratchPragmas(db: V2ScratchConnection, policy: Policy) {
  const options = v2ScratchConnectionOptions(policy);
  const expected = { ...V2_CONNECTION_PROFILE, busy_timeout: options.timeout, mmap_size:0 };
  for (const key of ['synchronous', 'foreign_keys', 'read_uncommitted', 'locking_mode', 'busy_timeout',
    'wal_autocheckpoint', 'journal_size_limit', 'trusted_schema', 'mmap_size'] as const) {
    db.exec(`PRAGMA ${key}=${expected[key]}`);
  }
  for (const [key, value] of Object.entries(expected)) {
    const stmt = db.prepare(`PRAGMA ${key}`);
    withInspectionCleanup(() => {
      const row = stmt.get();
      const field = key === 'busy_timeout' ? 'timeout' : key;
      insist(row && Object.hasOwn(row, field) && scratchPragmaNumber(row[field]) === value, `V2_SCRATCH_PROFILE_MISMATCH:${key}`);
    }, () => stmt.close());
  }
  return Object.freeze(expected);
}

/** Validate first; a partial apply or clamped readback is a refusal and the
 * disposable connection must be closed, never reused for catalog queries. */
export function applyV2ScratchLimits(db: Pick<V2ScratchConnection, 'limits'>, requested: V2SqliteLimits) {
  const snapshot = Object.create(null) as Record<string, number>;
  for (const key of V2_SQLITE_LIMIT_NAMES) {
    const d = Object.getOwnPropertyDescriptor(requested, key);
    insist(d && 'value' in d && Number.isSafeInteger(d.value) && d.value >= 0, 'INVALID_CATALOG_LIMIT_CONFIGURATION');
    snapshot[key] = d.value;
  }
  insist(Reflect.ownKeys(requested).length === V2_SQLITE_LIMIT_NAMES.length, 'INVALID_CATALOG_LIMIT_CONFIGURATION');
  const limits = snapshot as V2SqliteLimits;
  verifyV2SqliteLimits(limits, snapshot);
  for (const key of V2_SQLITE_LIMIT_NAMES) db.limits[key] = limits[key];
  verifyV2SqliteLimits(limits, db.limits);
  return Object.freeze(limits);
}

type LogicalCatalogMeasure = Readonly<{ rows: number; columns: number; maxFieldBytes: number; logicalBytes: number }>;
/** Fixed scalar queries on an independently owned, already-open scratch.
 * This bounds the JS result shape, NOT native preparation/schema loading or
 * SQLite working memory. The caller needs a stable scratch snapshot across
 * both passes. No original path or full-result API is accepted. */
export function measureV2ScratchCatalogLogical(db: Pick<V2ScratchConnection, 'prepare' | 'limits'>, requested: V2SqliteLimits) {
  verifyV2SqliteLimits(requested, db.limits);
  const scalar = (sql: string) => {
    insist(Buffer.byteLength(sql, 'utf8') <= requested.sqlLength, 'V2_CATALOG_SCALAR_SQL_LENGTH');
    const stmt = db.prepare(sql);
    return withInspectionCleanup(() => stmt.get(), () => stmt.close());
  };
  insist(scalar('PRAGMA encoding')?.encoding === 'UTF-8', 'V2_CATALOG_LOGICAL_ENCODING_UNSUPPORTED');
  const plan = V2_CATALOG_SQL_PLAN.map(q => {
    const pragma = q.sql.startsWith('PRAGMA ') ? q.sql.replace(/^PRAGMA (main\.)?/, '') : null;
    const projection = pragma === null ? q.sql.replace(/ ORDER BY (cid|seqno|id)$/, '') : `SELECT ${pragma} FROM pragma_${pragma}`;
    const cols = Array.from({ length: q.columns }, (_, i) => `c${i}`);
    const expected = u2ExpectedRows(q);
    // Bound the SQL-level input to the aggregate, including one overflow
    // sentinel. This is NOT a cap on the VM's internal allocations.
    return { cols, expected, bounded: `${projection} LIMIT ${expected + 1}` };
  });
  for (const { expected, bounded } of plan) {
    const count = scratchPragmaNumber(scalar(`SELECT count(*) AS rows FROM (${bounded})`)?.rows);
    insist(typeof count === 'number' && natural(count), 'V2_CATALOG_MEASUREMENT_INVALID');
    insist(count <= expected, 'V2_CATALOG_QUERY_ROW_OVERFLOW');
    insist(count === expected, 'V2_CATALOG_QUERY_INCOMPLETE');
  }
  return freezeData(plan.map(({ cols, expected, bounded }) => {
    const fields = cols.map(c => `CASE typeof(${c}) WHEN 'text' THEN length(CAST(${c} AS BLOB)) ELSE 0 END`);
    const bytes = cols.map((c, i) => `(${fields[i]} + CASE typeof(${c}) WHEN 'integer' THEN 8 ELSE 0 END)`);
    const invalid = cols.map(c => `(typeof(${c}) NOT IN ('text', 'integer', 'null')
      OR (typeof(${c}) = 'integer' AND ${c} NOT BETWEEN -9007199254740991 AND 9007199254740991))`);
    const widest = fields.length === 1 ? fields[0] : `max(${fields.join(', ')})`;
    const row = scalar(`WITH projected(${cols.join(', ')}) AS (${bounded})
      SELECT count(*) AS rows, coalesce(max(${widest}),0) AS widest,
             coalesce(sum(${bytes.join(' + ')}),0) AS bytes,
             coalesce(max(${invalid.join(' OR ')}),0) AS invalid FROM projected`);
    const values = [row?.rows, row?.widest, row?.bytes, row?.invalid].map(scratchPragmaNumber);
    insist(values.every(value => typeof value === 'number' && natural(value)), 'V2_CATALOG_MEASUREMENT_INVALID');
    const [rows, maxFieldBytes, logicalBytes, invalidCell] = values as number[];
    insist(rows === expected, 'V2_CATALOG_MEASURED_SHAPE_MISMATCH');
    insist(invalidCell === 0, 'V2_CATALOG_UNSUPPORTED_CELL');
    insist(maxFieldBytes <= requested.length, 'V2_CATALOG_FIELD_LIMIT');
    return { rows, columns: cols.length, maxFieldBytes, logicalBytes };
  }));
}

/** A necessary logical preflight for the fixed U2 zero-trigger projection.
 * Measurements alone prove neither a stable database nor native/JS allocation
 * bounds. Passing this check never enables inspectPrivateV2Catalog(). */
export function checkV2U2CatalogLogicalPreflight(policy: Policy, measured: readonly LogicalCatalogMeasure[],
  limits: V2SqliteLimits) {
  const accounting = inspectionOutputAccounting(policy);
  verifyV2SqliteLimits(limits, limits);
  insist(measured.length === V2_CATALOG_SQL_PLAN.length, 'V2_CATALOG_MEASUREMENTS_INCOMPLETE');
  let total = 0n;
  for (const [i, q] of V2_CATALOG_SQL_PLAN.entries()) {
    const item = measured[i];
    insist(item && natural(item.rows) && natural(item.columns) && natural(item.maxFieldBytes) &&
      natural(item.logicalBytes), 'V2_CATALOG_MEASUREMENT_INVALID');
    insist(item.rows === u2ExpectedRows(q) && item.columns === q.columns, 'V2_CATALOG_MEASURED_SHAPE_MISMATCH');
    insist((item.rows > 0 || item.logicalBytes === 0) && item.maxFieldBytes <= item.logicalBytes,
      'V2_CATALOG_MEASUREMENT_INVALID');
    insist(item.maxFieldBytes <= limits.length, 'V2_CATALOG_FIELD_LIMIT');
    total += BigInt(item.logicalBytes);
  }
  insist(total <= BigInt(Number.MAX_SAFE_INTEGER), 'INSPECTION_OUTPUT_SIZE_OVERFLOW');
  accounting.retain({}, Number(total));
  return freezeData({ outputLogicalBytes: Number(total), nativeMaterialization: 'REFUSED' as const,
    capacityStatus: 'NOT_RESERVED' as const });
}
/** Full retained physical edition, including CHECK/generated SQL and FK timing.
 * A match cannot accept an operational V2 edition with unresolved guards/handoff.
 */
export function compareV2PhysicalCatalog(value: unknown) {
  const actual = snapshotV2PhysicalObservation(value);
  const differences = new Set(actual.indexCoverage);
  const same = (a: unknown, b: unknown): boolean => Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((entry, n) => same(entry, b[n]))
    : a === b;
  const sameMultiset = (observed: readonly unknown[], expected: readonly unknown[]) => {
    if (observed.length !== expected.length) return false;
    const unmatched = [...expected];
    for (const item of observed) {
      const n = unmatched.findIndex(candidate => same(item, candidate));
      if (n < 0) return false;
      unmatched.splice(n, 1);
    }
    return true;
  };
  const sqlSame = (a: unknown, b: string) => typeof a === 'string'
    && same(catalogSqlTokens(a), catalogSqlTokens(b));
  const expectedObjects = [
    ...(Object.keys(V2_COLUMNS) as V2Table[]).map(name => ({
      type: 'table', name, tbl_name: name, sql: V2_TABLE_SQL[name],
    })),
    ...V2_INDEXES.map((i, n) => ({ type: 'index', name: i.name, tbl_name: i.table, sql: V2_INDEX_SQL[n] })),
    ...V2_AUTOINDEXES.map(i => ({ type: 'index', name: i.name, tbl_name: i.table, sql: null })),
  ];
  for (const expected of expectedObjects) {
    const matches = actual.schema.filter(r => catalogIdentity(r.name) === catalogIdentity(expected.name));
    if (matches.length !== 1 || matches[0].name !== expected.name
      || matches[0].type !== expected.type || matches[0].tbl_name !== expected.tbl_name
      || (expected.sql === null ? matches[0].sql !== null : !sqlSame(matches[0].sql, expected.sql))) {
      differences.add(`SCHEMA_SQL:${expected.name}`);
    }
  }
  for (const row of actual.schema) {
    if (row.type !== 'trigger' && !expectedObjects.some(e => e.name === row.name)) {
      differences.add(`UNEXPECTED_OBJECT:${row.name}`);
    }
  }
  for (const name of Object.keys(V2_COLUMNS) as V2Table[]) {
    const tables = actual.tables.filter(t => t.name === name);
    if (tables.length !== 1) { differences.add(`TABLE_INSPECTION:${name}`); continue; }
    const table = tables[0];
    const columns = V2_DECLARATIONS[name].map((d, cid) => {
      const [column, type] = d.split(' ');
      const pk = d.includes('PRIMARY KEY') ? 1 : 0;
      // STRICT text PKs are implicitly NOT NULL; INTEGER PRIMARY KEY aliases rowid.
      return [cid, column, type, d.includes('NOT NULL') || (pk === 1 && type !== 'INTEGER') ? 1 : 0,
        null, pk, d.includes('GENERATED ALWAYS') ? 3 : 0];
    });
    if (!same(table.columns.map(c => [c.cid, c.name, c.type, c.notnull, c.dflt_value, c.pk, c.hidden]), columns)) {
      differences.add(`COLUMN_ATTRIBUTES:${name}`);
    }
    // foreign_key_list omits timing. Full table SQL above verifies timing;
    // grouped PRAGMA rows independently verify complete ordered tuples/actions.
    const observedFks = actual.foreignKeyGroups[actual.tables.indexOf(table)].map(rows => {
      const sorted = [...rows].sort((a, b) => a.seq - b.seq);
      return sorted.map(r => [r.table, r.from, r.to, r.on_update, r.on_delete, r.match]);
    });
    const expectedFks = V2_FOREIGN_KEYS.filter(f => f.table === name).map(f =>
      f.columns.map((c, n) => [f.parent, c, f.parentColumns[n], f.onUpdate, f.onDelete, 'NONE']));
    if (!sameMultiset(observedFks, expectedFks)) {
      differences.add(`FOREIGN_KEY_ATTRIBUTES:${name}`);
    }
    const indexes = [...V2_INDEXES, ...V2_AUTOINDEXES].filter(i => i.table === name);
    const indexList = indexes.map(i => [i.name, i.unique ? 1 : 0,
      i.name.startsWith('sqlite_autoindex_') ? 'pk' : 'c', i.where === null ? 0 : 1]);
    if (!sameMultiset(table.indexes.map(i => [i.name, i.unique, i.origin, i.partial]),
      indexList)) differences.add(`INDEX_LIST:${name}`);
    for (const i of indexes) {
      const entries = actual.indexes.filter(k => k.name === i.name);
      const keys = entries[0]?.keys;
      const expectedKeys: unknown[][] = i.columns.map((c, n) =>
        [n, (V2_COLUMNS[name] as readonly string[]).indexOf(c), c, 0, 'BINARY', 1]);
      // All retained tables have rowids, including eight text-PK tables.
      expectedKeys.push([i.columns.length, -1, null, 0, 'BINARY', 0]);
      if (entries.length !== 1 || !keys || !same(keys.map(k => [k.seqno, k.cid, k.name, k.desc, k.coll, k.key]), expectedKeys)) {
        differences.add(`INDEX_XINFO:${i.name}`);
      }
    }
  }
  if (actual.indexes.some(i => ![...V2_INDEXES, ...V2_AUTOINDEXES].some(e => e.name === i.name))) {
    differences.add('UNEXPECTED_INDEX_INSPECTION');
  }
  const meta = actual.metadata[0];
  if (actual.applicationId !== V2_METADATA.application_id || actual.userVersion !== V2_METADATA.user_version
    || actual.metadata.length !== 1 || meta?.id !== 1 || meta.version !== V2_METADATA.version
    || meta.schema_identity !== V2_METADATA.schema_identity || typeof meta.incarnation !== 'string' || !meta.incarnation
    || typeof meta.policy !== 'string' || !meta.policy
    || !Number.isSafeInteger(meta.next_namespace) || meta.next_namespace < 1
    || !Number.isSafeInteger(meta.next_publication) || meta.next_publication < 1) differences.add('METADATA');
  const triggers = actual.schema.filter(r => r.type === 'trigger')
    .map(r => ({ type: 'trigger', name: r.name as string, tbl_name: r.tbl_name as string, sql: r.sql as string } as const));
  return freezeData({ accepted: false, operationallyAccepted: false,
    status: differences.size ? 'INCOMPATIBLE' : 'UNRESOLVED', differences: [...differences], triggers,
    unresolved: V2_UNRESOLVED } as const);
}

export const V2_SCRATCH_PROTOCOL = freezeData({
  specification: 'SOURCE-RESOLVED',
  stages: ['TRUSTED_QUIESCENCE_WRITES_CHECKPOINTS_CLOSE_PATH_REPLACEMENT',
    'COHERENT_BOUNDED_PRIVATE_MAIN_WAL_SHM_COPY', 'MISSING_SHM_RECONSTRUCTION_IN_SCRATCH_ONLY',
    'PRIVATE_COPY_INSPECTION', 'INSPECTION_CONNECTION_CLOSED', 'ORIGINAL_FILES_UNCHANGED_VERIFIED',
    'OWNERSHIP_AND_CONTINUITY_BEFORE_WRITABLE_HANDOFF', 'REFUSE_UNCERTAINTY'],
  provider: 'ENGINEERING-TRANSLATION-OPEN', handoffQualification: 'NATIVE-QUALIFICATION-PENDING',
});
export function v2OpeningDisposition() {
  return freezeData({ state: 'REFUSED_BEFORE_OPEN', writable: false, trustedSchema: 'OFF',
    unresolved: V2_UNRESOLVED } as const);
}
/** Data-only preflight. Inputs are measured logical sizes, not filesystem authority.
 * No capture, reservation, private copy, SQLite call or original-path access occurs.
 */
export function prepareV2Inspection(policy: Policy, measured: InspectionMeasurements) {
  return freezeData({
    requirements: inspectionResourceRequirements(policy, measured),
    opening: v2OpeningDisposition(),
  });
}
export function requireV2OpeningPrerequisites(policy?: Policy, measured?: InspectionMeasurements): never {
  // A future caller can supply measurements for validation, never as an opening
  // credential. The constructor still has no trusted measurement provider.
  if (policy !== undefined || measured !== undefined) {
    prepareV2Inspection(policy as Policy, measured as InspectionMeasurements);
  }
  // No provider exists in this allowlist for trusted quiescence, coherent
  // DB/WAL/SHM scratch copying, close-effects coverage, unchanged-original
  // verification or continuity/ownership of writable handoff. Do not invent one.
  // No original path is opened, no missing SHM is rebuilt, no initialization runs.
  throw new Error('V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED');
}
export class SqliteStore implements Store {
  readonly policy: Policy;
  readonly incarnation!: string;
  readonly path: string;
  #connection!: PrivateConnection29;
  #nativeTransaction=0;
  private usable = false;
  private inTransaction = false;
  private observer?: Observer;
  constructor(path: string, policy: Policy, observer?: Observer) {
    validatePolicy(policy);
    // Final retained runtime decision supersedes the older Node 22 / Sync API proposal.
    // Reject before opening or reconfiguring any existing file; never alias native APIs.
    insist(process.version === 'v26.13.0' && process.platform === 'linux' && process.arch === 'x64',
      'REFERENCE_RUNTIME_MISMATCH');
    insist(createHash('sha256').update(readFileSync('/proc/self/exe')).digest('hex')
      === 'adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0',
    'REFERENCE_EXECUTABLE_MISMATCH');
    insist(typeof api.Database === 'function' && typeof api.Statement === 'function', 'REQUIRED_SQLITE_API_UNAVAILABLE');
    insist(path !== ':memory:', 'FILE_BACKED_STORE_REQUIRED');
    validateLimits(policy.raw);
    this.policy = freezeData(structuredClone(policy)); this.path = path; this.observer = observer;
    // Fresh-only V2: remove the legacy V1 initializer/reopener, not its data.
    // Neither matching header literals nor existsSync followed by writable open
    // proves a safe handoff. Refuse BOTH fresh and existing paths before native
    // construction. trusted_schema stays OFF; there is no replacement function
    // registration or connection-profile change hidden behind this preparation.
    prepareGuardianRegistration413();
    requireV2OpeningPrerequisites();
    // The same closed admission gate remains above this sole Store factory.
    // Raw Database/Statement objects no longer escape through Store internals.
    this.#connection=openStoreConnection29(path);
  }
  get healthy(): boolean { return this.usable; }
  digest(bytes: Uint8Array): string { return createHash('sha256').update(bytes).digest('hex'); }
  secret(): string { return randomUUID(); }
  pressure(): { databaseBytes: number; walBytes: number } {
    return { databaseBytes: statSync(this.path).size,
      walBytes: existsSync(this.path + '-wal') ? statSync(this.path + '-wal').size : 0 };
  }
  private transact<T>(begin: string, body: (tx: Tx) => T, observe: boolean): T {
    insist(this.usable && !this.inTransaction, 'STORAGE_UNAVAILABLE');
    let active = true;
    const check = () => insist(active && this.inTransaction && this.usable, 'TRANSACTION_HANDLE_EXPIRED');
    const tx: Tx = {
      run: (sql, ...v) => { check(); return this.#connection.run(sql,...v); },
      get: (sql, ...v) => { check(); return this.#connection.get(sql,...v); },
      all: (sql, ...v) => { check(); return this.#connection.all(sql,...v); },
    };
    try {
      return synchronousTransaction({
        begin: () => { this.#nativeTransaction=this.#connection.begin(begin as 'BEGIN'|'BEGIN IMMEDIATE'); this.inTransaction = true; },
        commit: () => this.#connection.commit(),
        rollback: () => this.#connection.rollback(),
        quarantine: () => { this.usable = false; },
        dispose: () => this.#connection.close(),
      }, () => body(tx), observe ? this.observer : undefined);
    } finally { active = false; this.inTransaction = false; }
  }
  transaction<T>(body: (tx: Tx) => T): T { return this.transact('BEGIN IMMEDIATE', body, true); }
  read<T>(body: (tx: Tx) => T): T { return this.transact('BEGIN', body, false); }
  fingerprints(): Row {
    return this.read(tx => ({
      ...tx.get('SELECT sqlite_version() AS version,sqlite_source_id() AS sourceId'),
      compileOptions: tx.all('PRAGMA compile_options').map(r => r.compile_options).sort(),
    }));
  }
  checkpoint(truncate = false): Row | undefined {
    insist(this.usable && !this.inTransaction, 'STORAGE_UNAVAILABLE');
    // Explicit caller-controlled maintenance; TRUNCATE is for quiescent qualification only.
    void truncate;throw new Error('A29_CHECKPOINT_REQUIRES_PRIVATE_MAINTENANCE_PLAN');
  }
  executeCompiled29(plan:CompiledOperation29):never{return this.#connection.execute(plan);}
  currentNativeTransaction29():number{insist(this.inTransaction,'A29_NO_NATIVE_TRANSACTION');return this.#nativeTransaction;}
  close(): void { if (this.usable) { this.#connection.close(); this.usable = false; } }
}
