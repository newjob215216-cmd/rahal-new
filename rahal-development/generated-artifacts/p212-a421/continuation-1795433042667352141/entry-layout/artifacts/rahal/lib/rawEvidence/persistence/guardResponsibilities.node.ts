/** Source-grounded responsibilities, not enabling transition implementations. */
import { freezeData } from '../serialization.ts';
import { TABLE_INVARIANTS, type GuardedTable, type InvariantId } from './guardSpecification.node.ts';
import { V2_FOREIGN_KEYS, V2_INDEXES, V2_TABLE_SQL } from './sqlite.node.ts';
import { OPERATIONAL_PROPOSAL_RECONCILIATION } from './operationalGuards.node.ts';

const contract = 'generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md';
const requirements = [
  ['G1', 'Exact next event identity, contiguous position, typed evidence, reduced image and cost.',
    'model.ts reduceInvocation/journalChargeImage; namespace.ts Authority.check/Namespaces.checkWriter',
    'Load actual scoped contiguous Journal head, prior Ledger, typed event facts, custody and grants; never accept result_projection as authority.',
    'Full independently derived BEFORE INSERT validator and event-first initial allocation are missing.'],
  ['G2', 'Only the independently validated Journal result changes the Ledger atomically.',
    'repository.ts journal apply path and model.ts reduceInvocation',
    'Bind actual old and next heads and full generated images; validate initial Permit and ordered allocation facts.',
    'General Journal AFTER INSERT creation/apply schedule is missing; narrow ordinary-failure apply is not the general case.'],
  ['G3', 'Journal append-only; no unauthorized Ledger insert, update, delete or implicit replacement.',
    'namespace.ts Authority.check; private connection authorizer remains a fixture-only boundary',
    'Read-only replay never writes; prove exact original scoped head and accepted trigger bodies.',
    'Live private Core-to-SQL writer binding is absent. Persisted rows, actor labels and matching images do not authorize SQL.'],
  ['G4', 'Immutable creator and canonical Candidate owner; complete tuples; D8 P1 never owns.',
    'repository.ts D8/reduceInvocation; namespace.ts Namespaces.checkWriter',
    'Load canonical P0 creator/Record and resolving P1 plus original-byte comparison; no digest-only equality.',
    'Authorized first owner creation and exact event-first Permit/Record ordering remain unresolved.'],
  ['G5', 'Legal lifecycle; active state and phase agree; only proven restoration; terminal quarantine.',
    'recovery.ts current physical recovery prerequisites; model.ts reduceInvocation',
    'Load canonical owner and exact absence/restoration evidence with current Recovery authority; preserve uncertainty.',
    'Supported restoration proof and exact SQL transition deadlines are not established; D9A remains disabled.'],
  ['G6', 'One publication; immutable counter, ordinal, commit, receipt and source-event ancestry.',
    'repository.ts publication path; model.ts receipt and Journal validation',
    'Load original prepared owner/custody and existing Ride; exact replay is read-only, not another allocation.',
    'Exact one-time counter/receipt/application schedule is missing; no Prepare-to-Ride-to-Publish activation.'],
  ['G7', 'Fixed repository/profile identity and immutable incarnation; safe exact monotone counters.',
    'namespace.ts allocate/nextSafe; sqlite.node.ts retained identity declarations',
    'Verify header, profile, incarnation and trusted initializer/allocator; legacy header literals alone are insufficient.',
    'Trusted V2 initialization and exact admitted deltas are not integrated; CHECK domains do not prove monotonic history.'],
  ['G8', 'Immutable first Stream-local Cut, original closed Writer and ordinary high-water.',
    'lifecycle.ts Stream-local Close obligations; namespace.ts current Writer validation',
    'Load the first Cut and frozen prefix from actual history; never reconstruct OLD epoch from a changed Writer.',
    'Close alternatives and Survivor numbering are unresolved. Do not select Sequence A or B.'],
  ['G9', 'Exact authorized safe grants, conversions, charges and once-only release.',
    'model.ts accounting/reducer; repository.ts actual retained resource effects',
    'Load actual reservations, costs and established effects. Zero shape or terminal label is not release proof.',
    'Complete exact effect equations, durable authority and atomic release schedule remain unimplemented.'],
  ['G10', 'Frozen prefix, final evidence, replay and publication obligations; immutable seal.',
    'lifecycle.ts finalization; recovery.ts current barrier prerequisites',
    'Replay every applicable I/J and owner/receipt obligation under current FINALIZE authority; unresolved facts block clean finalization.',
    'Supported finalization SQL proof and whole-namespace post-seal admission boundary are missing.'],
] as const;

export const G1_G10_RESPONSIBILITIES = freezeData(requirements.map(([id, invariant, core, loader, missing]) => {
  const tables = (Object.keys(TABLE_INVARIANTS) as GuardedTable[])
    .filter(t => TABLE_INVARIANTS[t].includes(id as InvariantId));
  return {
    id, invariant, tables,
    mutations: tables.map(table => ({ table, events: ['INSERT', 'UPDATE', 'DELETE'],
      aliases: ['REPLACE', 'INSERT OR REPLACE', 'UPDATE OR REPLACE', 'UPSERT', 'explicit rowid'],
      rejection: `v2_blocked_${table}_<insert|update|delete>` })),
    // Full retained source evidence for affected tables, including every CHECK,
    // generated expression and FK timing, not a name-only completeness claim.
    declarativeEvidence: tables.map(table => ({ table, ddl: V2_TABLE_SQL[table],
      foreignKeys: V2_FOREIGN_KEYS.filter(f => f.table === table),
      indexes: V2_INDEXES.filter(i => i.table === table) })),
    sql: 'Unconditional BEFORE mutation denial only. Not the successful transition algorithm.',
    core, loader,
    transaction: 'BEGIN IMMEDIATE with one atomic Journal/Projection/owner/resource effect; rollback all on failure. No ordering invented where contract is unresolved.',
    bypass: 'Matched row INSERT/UPDATE/DELETE paths must abort, including REPLACE/UPSERT inputs. DDL, writable_schema, disabled guards and untrusted connections require U3 schema/connection ownership; row triggers cannot protect those capabilities.',
    u3: 'Do not install/enable operational writes until trusted bootstrap, exact body verification, recursion/conflict qualification and full event semantics are proved.',
    evidence: [`${contract} §4.3 ${id}; §11 loader matrix`, 'docs/p212-mutation-guard-design.md §§4–7'],
    missing,
    completion: 'DENIAL_ONLY_INCOMPLETE',
  };
}));

export const HISTORICAL_GUARD_BODY_EVIDENCE = freezeData({
  source: 'attached_assets/0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md',
  sourceSha256: '9d5bf9466dc4c408075203d7b03f83fe1ddd41b8499f30e6e38202007af75fd9',
  encoding: 'Exact UTF-8 source line range including final LF; Markdown backticks retained, not executable SQL normalization.',
  editions: [
    { id: 'SB:605', name: 'permits_update_guard', first: 605, last: 788, bytes: 6895,
      sha256: '55479b1a6c97b6aec7c04244ffbf915bb2c42cdc3edbd6b4aa991e7798af1374',
      reason: 'References obsolete Permit invocation_no, admitted and ack_observed; cannot enforce retained Ledger authority.' },
    { id: 'SB:1086', name: 'permits_insert_guard', first: 1086, last: 1183, bytes: 3533,
      sha256: '0e3d6ca0753888e70b25d2542204a9020ccb820fb71f0d28574b87857c4b08f8',
      reason: 'Initial admission/reservation references obsolete Permit image and invocation number.' },
    { id: 'SB:2343', name: 'permits_update_guard', first: 2343, last: 2959, bytes: 10064,
      sha256: '295ef01f90783ea312eb5823e4e5756249434f71edb75bed90866e2bdfb5b71b',
      reason: 'Backtick-form replacement proposal targets the obsolete Permit image, not retained Invocation/Journal ownership.' },
  ].map(e => ({ ...e, disposition: 'drop' as const, recovered: true, installed: false })),
});

// A21 restates all original proposal names. Name recovery is not approval of
// successful operational SQL and must not be conflated with the 21 drafts.
export const HISTORICAL_CANDIDATE_REGISTER = freezeData({
  declaredCount: 28, recoveredNames: OPERATIONAL_PROPOSAL_RECONCILIATION.map(g => g.name),
  recovery: 'OWNER_RESTATED_A21_SECTION_4',
  evidence: 'A21 §4 restates all 27 table/event proposals plus the AFTER INSERT projector; original approval is not inferred.',
  decision: 'All names individually reconciled in OPERATIONAL_PROPOSAL_RECONCILIATION; R3 remains incomplete.',
  missing: 'Successful operational rules for unresolved surfaces, not the proposal names.',
});
