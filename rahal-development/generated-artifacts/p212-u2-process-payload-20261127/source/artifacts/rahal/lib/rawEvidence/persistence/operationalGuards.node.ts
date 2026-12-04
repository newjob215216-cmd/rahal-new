/** Literal SQL design only. No install/open/execute API. The only enabling lane
 * is reference-free ordinary failure on an existing admitted Invocation.
 * Other writes remain individually unresolved, not advertised as a final set. */
import { createHash } from 'node:crypto';
import { freezeData } from '../serialization.ts';
import { INVOCATION_FIELDS, INVOCATION_BALANCES, JOURNAL_FIELDS } from './model.ts';
import { CORE_SQL_AUTHORITY_ABI } from './guardAuthority.node.ts';

const hash = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');
const image = (fields: readonly string[], value: (field: string) => string) =>
  `json_object(${fields.map(f => `'${f}', ${value(f)}`).join(', ')})`;
const changed: Record<string, string> = {
  head_event_no: 'NEW.event_no', head_event_id: 'NEW.event_id',
  disposition: "CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END",
  failure_observed: '1',
  failure_kind: "CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END",
  failure_stage: 'CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END',
  failure_code: 'CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END',
  reserved_evidence_events: 'i.reserved_evidence_events - 1',
};
const masked = image(INVOCATION_FIELDS, f => (INVOCATION_BALANCES as readonly string[]).includes(f)
  ? '9007199254740991' : changed[f] ?? `i.${f}`);
const cost = `length(CAST(${image(JOURNAL_FIELDS, f => f === 'result_projection' ? `(${masked} || '')` : `NEW.${f}`)} AS BLOB))`;
changed.reserved_evidence_bytes = `i.reserved_evidence_bytes - ${cost}`;
const reduced = image(INVOCATION_FIELDS, f => changed[f] ?? `i.${f}`);
const typed = new Set(['event_id', 'invocation_id', 'event_no', 'event_type', 'actor_category', 'scope_key',
  'session_id', 'stream_id', 'original_writer_epoch', 'evidence_kind', 'comparison_result',
  'failure_stage', 'failure_code', 'granted_evidence_events', 'granted_evidence_bytes', 'result_projection']);
const nulls = JOURNAL_FIELDS.filter(f => !typed.has(f)).map(f => `NEW.${f} IS NULL`).join(' AND ');
const scope = `i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch`;
const lane = `NEW.event_type = 'INVOCATION_FAILURE_OBSERVED' AND NEW.actor_category = 'CORE_WRITER' AND NEW.evidence_kind = 'INVOCATION_FAILURE' AND NEW.comparison_result = 'NOT_PERFORMED' AND NEW.granted_evidence_events = 0 AND NEW.granted_evidence_bytes = 0 AND ${nulls} AND length(CAST(NEW.failure_stage AS BLOB)) > 0 AND length(CAST(NEW.failure_code AS BLOB)) > 0 AND NOT (NEW.failure_stage = 'CORE_PRE_DISPATCH' AND NEW.failure_code = 'DISPATCH_PREVENTED')`;
const head = `EXISTS (SELECT 1 FROM invocation_evidence AS h WHERE h.invocation_id = i.id AND h.event_id = i.head_event_id AND h.event_no = i.head_event_no AND h.result_projection = i.row_projection COLLATE BINARY) AND NOT EXISTS (SELECT 1 FROM invocation_evidence AS ahead WHERE ahead.invocation_id = i.id AND ahead.event_no > i.head_event_no)`;
const live = `EXISTS (SELECT 1 FROM streams AS st JOIN sessions AS se ON se.id = st.session_id JOIN scopes AS s ON s.key = se.scope_key WHERE st.id = i.stream_id AND se.id = i.session_id AND s.key = i.scope_key AND s.revoked = 0 AND st.claimed = 1 AND st.epoch = NEW.original_writer_epoch AND st.admission_state = 'OPEN' AND se.state = 'OPEN')`;
const journalBody = `SELECT CASE WHEN NOT coalesce((${lane} AND NEW.event_id = ('raw-invocation-event:v1:' || json_array(NEW.invocation_id, NEW.event_no)) AND NOT EXISTS (SELECT 1 FROM invocation_evidence AS old WHERE old.rowid = NEW.rowid OR old.event_id = NEW.event_id OR (old.invocation_id = NEW.invocation_id AND old.event_no = NEW.event_no)) AND EXISTS (SELECT 1 FROM invocations AS i WHERE ${scope} AND ${head} AND ${live} AND i.head_event_no < 9007199254740991 AND NEW.event_no = i.head_event_no + 1 AND i.origin <> 'RECOVERY_SURVIVOR' AND i.settled = 0 AND i.disposition <> 'QUARANTINED_INVOCATION' AND i.failure_kind IS NOT 'CORE_DISPATCH_PREVENTED' AND i.reserved_evidence_events >= 1 AND i.reserved_evidence_bytes >= ${cost} AND ${reduced} = NEW.result_projection COLLATE BINARY)), 0) THEN RAISE(ABORT, 'V2_UNSUPPORTED_OR_INVALID_EVENT') END; SELECT CASE WHEN rahal_v2_authorize_row('v2_invocation_evidence_insert_guard', NULL, ${image(JOURNAL_FIELDS, f => `NEW.${f}`)}) IS NOT 1 THEN RAISE(ABORT, 'V2_PRIVATE_OPERATION_REQUIRED') END;`;
const ledgerBefore = image(INVOCATION_FIELDS, f => `OLD.${f}`);
const ledgerAfter = image(INVOCATION_FIELDS, f => `NEW.${f}`);
const ledgerBody = `SELECT CASE WHEN NEW.rowid IS NOT OLD.rowid OR NEW.id IS NOT OLD.id OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = OLD.id AND j.event_type = 'INVOCATION_FAILURE_OBSERVED' AND j.actor_category = 'CORE_WRITER' AND j.event_no = OLD.head_event_no + 1 AND NEW.head_event_no = j.event_no AND NEW.head_event_id = j.event_id AND j.result_projection = ${ledgerAfter} COLLATE BINARY) OR rahal_v2_authorize_row('v2_invocations_update_guard', ${ledgerBefore}, ${ledgerAfter}) IS NOT 1 THEN RAISE(ABORT, 'V2_UNAUTHORIZED_LEDGER_PROJECTION') END;`;
const update = Object.entries(changed).map(([field, expr]) => `${field} = ${expr}`).join(', ').replace(/\bi\./g, 'invocations.');
const applyBody = `UPDATE invocations SET ${update} WHERE id = NEW.invocation_id AND scope_key = NEW.scope_key AND session_id = NEW.session_id AND stream_id = NEW.stream_id AND original_writer_epoch = NEW.original_writer_epoch AND head_event_no + 1 = NEW.event_no; SELECT CASE WHEN changes() <> 1 THEN RAISE(ABORT, 'V2_PROJECTION_ROW_COUNT') END; SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM invocations WHERE id = NEW.invocation_id AND row_projection = NEW.result_projection COLLATE BINARY AND head_event_id = NEW.event_id AND head_event_no = NEW.event_no) THEN RAISE(ABORT, 'V2_PROJECTION_POSTCONDITION') END;`;
const proposalRows = [
  ['meta', 'v2_meta'], ['scopes', 'v2_scopes'], ['sessions', 'v2_sessions'], ['streams', 'v2_streams'],
  ['rides', 'v2_rides'], ['permits', 'permits'], ['records', 'v2_records'],
  ['invocations', 'v2_invocations'], ['invocation_evidence', 'v2_invocation_evidence'],
] as const;
const invariants: Record<string, readonly string[]> = {
  meta: ['G7', 'G9'], scopes: ['G3', 'G7', 'G10'], sessions: ['G1', 'G7', 'G10'],
  streams: ['G1', 'G7', 'G8', 'G10'], rides: ['G6', 'G9'], permits: ['G4', 'G5', 'G9'],
  records: ['G4', 'G5', 'G6', 'G9', 'G10'], invocations: ['G1', 'G2', 'G3', 'G4', 'G9'],
  invocation_evidence: ['G1', 'G2', 'G3', 'G9', 'G10'],
};
function definition(name: string, table: string, event: 'INSERT' | 'UPDATE' | 'DELETE', timing: 'BEFORE' | 'AFTER', body: string,
  coverage: 'OPERATION_SPECIFIC_CONDITIONAL' | 'PERMANENT_DENIAL' | 'UNRESOLVED_SURFACE_DENIAL') {
  const sql = `CREATE TRIGGER ${name} ${timing} ${event} ON ${table} BEGIN ${body} END`;
  return { id: `U3_OPERATIONAL.${name}`, name, table, event, timing, when: null, body, sql,
    normalizedDefinition: sql, sha256: hash(sql), invariants: invariants[table],
    disposition: name === 'permits_insert_guard' || name === 'permits_update_guard' ? 'replace' : 'retain',
    reason: name.startsWith('permits_') ? 'Replace obsolete historical Permit body; initial creation and owner transitions remain refused' :
      coverage === 'UNRESOLVED_SURFACE_DENIAL' ? 'Keep fallback for this unresolved mutation; not an enabling operational definition' :
        coverage === 'PERMANENT_DENIAL' ? 'Retained contract rejects DELETE or Journal UPDATE' :
          'Narrow ordinary-failure operation has independent SQL image/cost validation; requires unimplemented private native authority',
    coverage, acceptedFinalDefinition: false, installed: false, enforcementStage: 'U3_OPERATIONAL_GUARD_SPECIFICATION',
    oldNew: table === 'invocations' && event === 'UPDATE' ? 'Exact old/new complete 42-field canonical images' :
      table === 'invocation_evidence' && event === 'INSERT' ? 'No previous event; exact 47-field NEW plus complete actual prior Ledger' :
        'No successful transition permitted',
    coreAuthority: coverage === 'OPERATION_SPECIFIC_CONDITIONAL' ? CORE_SQL_AUTHORITY_ABI.id : 'No capability may bypass this denial',
    transactionDependencies: ['BEGIN IMMEDIATE', 'Exact private operation/statement/row context', 'Whole-event rollback; ambiguity quarantines connection'],
    foreignKeyDependencies: 'Exact retained 39-edge FK_STATEMENT_ORDER; no FK disabled or retimed',
    directSqlBypass: 'SQL predicate and native row context both required for conditional writes; authorizer is per-connection; schema/unowned-writer access blocks activation',
    sources: ['A21 §§4–10', 'model.ts reduceInvocation/journalChargeImage', 'retained V2 DDL and accepted Option B'],
  };
}
export const OPERATIONAL_PROPOSAL_RECONCILIATION = freezeData([
  ...proposalRows.flatMap(([table, prefix]) => (['INSERT', 'UPDATE', 'DELETE'] as const).map(event => {
    const name = `${prefix}_${event.toLowerCase()}_guard`;
    if (table === 'invocation_evidence' && event === 'INSERT') return definition(name, table, event, 'BEFORE', journalBody, 'OPERATION_SPECIFIC_CONDITIONAL');
    if (table === 'invocations' && event === 'UPDATE') return definition(name, table, event, 'BEFORE', ledgerBody, 'OPERATION_SPECIFIC_CONDITIONAL');
    const permanent = event === 'DELETE' || (table === 'invocation_evidence' && event === 'UPDATE');
    return definition(name, table, event, 'BEFORE',
      `SELECT RAISE(ABORT, '${permanent ? 'V2_MUTATION_FORBIDDEN' : `V2_UNRESOLVED_${table.toUpperCase()}_${event}`}');`,
      permanent ? 'PERMANENT_DENIAL' : 'UNRESOLVED_SURFACE_DENIAL');
  })),
  definition('v2_invocation_evidence_apply_projection', 'invocation_evidence', 'INSERT', 'AFTER', applyBody, 'OPERATION_SPECIFIC_CONDITIONAL'),
]);
export const U3_OPERATIONAL_GUARD_SPECIFICATION = freezeData({
  id: 'U3_OPERATIONAL_GUARD_SPECIFICATION', complete: false, operationallyAccepted: false, installable: false,
  definitions: OPERATIONAL_PROPOSAL_RECONCILIATION,
  supportedSqlLane: 'Existing admitted Invocation, reference-free zero-grant ordinary Writer failure only',
  requiredAuthority: CORE_SQL_AUTHORITY_ABI,
  missing: ['Initial admission/Permit FK-valid allocation schedule', 'Remaining typed event SQL and relational resource effects',
    'Native innocuous authority helper and trusted connection factory', 'R4 admission bound', 'R5 native qualification'],
  capacityStatus: 'NOT_RESERVED', accounting: { complete: false }, nativeMaterialization: 'REFUSED',
} as const);

/** Exact definition comparison against the independent trusted design.
 * Evidence is ordinary data, never a caller-selected oracle or credential. */
export function compareOperationalGuards(observed: unknown) {
  const differences: string[] = [];
  if (!Array.isArray(observed) || Object.getPrototypeOf(observed) !== Array.prototype ||
    Reflect.ownKeys(observed).length !== observed.length + 1) return { status: 'MALFORMED', differences, operationallyAccepted: false };
  const seen = new Set<string>();
  for (let i = 0; i < observed.length; i++) {
    const entry = Object.getOwnPropertyDescriptor(observed, String(i));
    if (!entry || !('value' in entry)) return { status: 'MALFORMED', differences, operationallyAccepted: false };
    const item: unknown = entry.value;
    const expected = OPERATIONAL_PROPOSAL_RECONCILIATION[i];
    if (!item || typeof item !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(item))) {
      differences.push(`SHAPE:${i}`); continue;
    }
    const name = Object.getOwnPropertyDescriptor(item, 'name');
    if (!name || !('value' in name) || typeof name.value !== 'string') { differences.push(`NAME:${i}`); continue; }
    const key = name.value.toLowerCase();
    if (seen.has(key)) differences.push(`COLLISION:${key}`);
    seen.add(key);
    if (!expected) { differences.push(`EXTRA:${name.value}`); continue; }
    // Compare the entire metadata record without invoking accessors/toJSON.
    const compare = (a: unknown, b: unknown, path: string): void => {
      if (a === null || typeof a !== 'object') { if (a !== b) differences.push(`VALUE:${path}`); return; }
      if (!b || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) { differences.push(`SHAPE:${path}`); return; }
      const ak = Reflect.ownKeys(a), bk = Reflect.ownKeys(b);
      if (bk.some(k => !ak.includes(k))) differences.push(`EXTRA:${path}`);
      for (const k of ak) {
        const d = Object.getOwnPropertyDescriptor(b, k), e = Object.getOwnPropertyDescriptor(a, k)!;
        if (!d || !('value' in d) || d.enumerable !== e.enumerable) differences.push(`FIELD:${path}.${String(k)}`);
        else compare(e.value, d.value, `${path}.${String(k)}`);
      }
    };
    compare(expected, item, String(i));
  }
  if (observed.length < OPERATIONAL_PROPOSAL_RECONCILIATION.length) differences.push('MISSING_DEFINITIONS');
  return freezeData({ status: differences.length ? 'INCOMPATIBLE' : 'EXACT_INCOMPLETE_OPERATIONAL_SPECIFICATION',
    differences, operationallyAccepted: false });
}

export function compareOperationalInventory(rows: readonly { name: string; tbl_name: string; sql: string }[]) {
  const differences: string[] = [], seen = new Set<string>();
  for (const row of rows) {
    const key = row.name.toLowerCase();
    if (seen.has(key)) differences.push(`GUARD_NAME_COLLISION:${row.name}`);
    seen.add(key);
    const expected = OPERATIONAL_PROPOSAL_RECONCILIATION.find(g => g.name === row.name);
    if (!expected) differences.push(`EXTRA_GUARD:${row.name}`);
    else if (row.tbl_name !== expected.table || row.sql !== expected.sql || hash(row.sql) !== expected.sha256) {
      differences.push(`GUARD_DEFINITION:${row.name}`);
    }
  }
  for (const g of OPERATIONAL_PROPOSAL_RECONCILIATION) {
    if (!rows.some(r => r.name === g.name)) differences.push(`MISSING_GUARD:${g.name}`);
  }
  return freezeData({ differences, operationallyAccepted: false });
}
