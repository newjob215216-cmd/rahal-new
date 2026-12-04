import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import {
  compareGuardDefinitions, compareV2GuardEvidence, compareV2ReviewedGuardSpecification, JOURNAL_DENIAL_DRAFTS,
  EVENT_FIRST_BINDING_DRAFTS, GUARD_DRAFTS, JOURNAL_CONFLICT_DRAFTS, NON_TRIGGER_DDL_EVIDENCE, RETAINED_MUTATION_DRAFTS,
  HISTORICAL_FACT_DRAFTS, V2_GUARD_SPECIFICATION, type GuardDefinition,
} from './guardCatalog.node.ts';
import { V2_COLUMNS, V2_EXPECTED_PHYSICAL_CATALOG, V2_INDEXES, V2_INDEX_SQL, V2_RETAINED_SCHEMA_SQL } from './sqlite.node.ts';
import { INVOCATION_FIELDS, JOURNAL_FIELDS, PERMIT_FIELDS, evidenceBalance, invocationProjectionImage,
  journalChargeBytes, reduceInvocation, type InvocationEvent, type InvocationProjection, type ReductionFacts } from './model.ts';
import { deriveOrdinaryFailurePlan } from './ordinaryFailurePlan.node.ts';

// Independent literal oracle for the comparator, never an approved V2 guard.
const specimen: GuardDefinition = {
  name: 'specimen', table: 'demo', event: 'INSERT', timing: 'BEFORE', when: 'NEW.id < 0',
  body: "SELECT RAISE(ABORT, 'negative');",
  sql: "CREATE TRIGGER specimen BEFORE INSERT ON demo WHEN NEW.id < 0 BEGIN SELECT RAISE(ABORT, 'negative'); END",
  sha256: '20ed2bbda37f490be7f4d5497353e2693893adc67c655947e44a9615c0b21221',
  requirement: 'G1', invariant: 'Negative rows refuse in the specimen.',
  source: 'Independent test vector', mutationSurface: 'demo INSERT', sqlReason: 'Fixture only',
  cooperation: 'None in fixture', disposition: 'new',
};

test('u2-a9r: exact definition bytes match only the supplied comparison reference', () => {
  assert.deepEqual(compareGuardDefinitions([specimen], [{ ...specimen }]), {
    status: 'EXACT', differences: [], operationallyAccepted: false,
  });
  assert.equal(compareGuardDefinitions(JOURNAL_DENIAL_DRAFTS, [...JOURNAL_DENIAL_DRAFTS].reverse()).status, 'EXACT');
  assert.equal(compareV2ReviewedGuardSpecification([specimen]).status, 'ORACLE_UNRESOLVED');
});

test('u2-a9r: missing, additional, duplicate and historical definitions refuse exact comparison', () => {
  assert.deepEqual(compareGuardDefinitions([specimen], []).differences, ['MISSING:specimen']);
  const historical = { ...specimen, name: 'permits_insert_guard' };
  const extra = compareGuardDefinitions([specimen], [specimen, historical]);
  assert.equal(extra.status, 'INCOMPATIBLE');
  assert.ok(extra.differences.includes('EXTRA:permits_insert_guard'));
  const duplicate = compareGuardDefinitions([specimen], [specimen, { ...specimen }]);
  assert.ok(duplicate.differences.includes('OBSERVED:DUPLICATE:specimen'));
  assert.equal(duplicate.operationallyAccepted, false);
});

test('u2-a9r: target, event, timing, WHEN, body, SQL, hash, invariant and disposition are bound', () => {
  const alterations = {
    table: 'other', event: 'UPDATE', timing: 'AFTER', when: 'NEW.id < 1',
    body: 'SELECT 1;', sql: 'CREATE TRIGGER specimen AFTER INSERT ON demo BEGIN SELECT 1; END',
    sha256: '0'.repeat(64), invariant: 'different invariant', requirement: 'G2',
    mutationSurface: 'different mutation', disposition: 'retain',
  };
  for (const [field, value] of Object.entries(alterations)) {
    const result = compareGuardDefinitions([specimen], [{ ...specimen, [field]: value }]);
    assert.equal(result.status, 'INCOMPATIBLE', field);
    assert.ok(result.differences.includes(`DEFINITION:specimen:${field}`), field);
    assert.equal(result.operationallyAccepted, false);
  }
  assert.ok(compareGuardDefinitions([specimen], [{ ...specimen, sha256: '0'.repeat(64) }])
    .differences.includes('OBSERVED:HASH:specimen'));
  assert.ok(compareGuardDefinitions([specimen], [{ ...specimen, event: 'DELETE' }])
    .differences.includes('OBSERVED:SQL_BINDING:specimen'));
});

test('u2-a9r: missing, malformed or accessor-backed definition fields cannot match', () => {
  let invoked = 0;
  for (const key of Object.keys(specimen)) {
    const missing = Object.fromEntries(Object.entries(specimen).filter(([name]) => name !== key));
    const accessor = Object.defineProperty({ ...specimen }, key, { get() { invoked++; return 'untrusted'; } });
    assert.equal(compareGuardDefinitions([specimen], [missing]).status, 'MALFORMED');
    assert.equal(compareGuardDefinitions([specimen], [accessor]).status, 'MALFORMED');
  }
  assert.equal(compareGuardDefinitions([specimen], new Array(1)).status, 'MALFORMED');
  assert.equal(compareGuardDefinitions([specimen], [{ ...specimen, extra: true }]).status, 'MALFORMED');
  assert.equal(invoked, 0);
});

test('u2-a9r: retained named non-trigger predicates exist, without claiming complete transition enforcement', () => {
  const report = V2_GUARD_SPECIFICATION;
  for (const coverage of report.nonTriggerCoverage) {
    for (const name of coverage.constraints) {
      assert.ok(V2_RETAINED_SCHEMA_SQL.includes(`CONSTRAINT ${name} `) ||
        V2_RETAINED_SCHEMA_SQL.includes(`CREATE UNIQUE INDEX ${name} ON `), name);
    }
    assert.ok(report.gaps.some(gap => gap.id === coverage.requirement));
  }
  assert.ok(V2_RETAINED_SCHEMA_SQL.includes('CONSTRAINT m_id CHECK (id = 1)'));
  assert.ok(V2_RETAINED_SCHEMA_SQL.includes('CREATE UNIQUE INDEX journal_invocation_event ON invocation_evidence (invocation_id, event_no)'));
});

test('u2-a9r: historical exclusion, draft definitions and physical stages do not complete R3', () => {
  const report = V2_GUARD_SPECIFICATION;
  assert.deepEqual(report.gaps.map(g => g.id), ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9', 'G10']);
  assert.deepEqual(report.historicalDispositions.map(x => [x.name, x.retainedV2, x.final, x.replacement]), [
    ['permits_insert_guard', 'excluded', 'drop', 'unresolved'], ['permits_update_guard', 'excluded', 'drop', 'unresolved'],
  ]);
  assert.deepEqual(report.preEnforcementPhysical, []);
  assert.deepEqual(report.enforcementPhysical, report.operational.definitions);
  assert.ok(report.selectedDenialDefinitions.length > 0);
  assert.equal(report.design.complete, false);
  assert.equal(V2_EXPECTED_PHYSICAL_CATALOG.guards.complete, false);
  assert.equal(compareV2ReviewedGuardSpecification(JOURNAL_DENIAL_DRAFTS).status, 'ORACLE_UNRESOLVED');
  assert.equal(compareV2ReviewedGuardSpecification([]).status, 'ORACLE_UNRESOLVED');
  assert.equal(report.operationallyAccepted, false);
});

const journalKeys = [
  ['journal_invocation_event', ['invocation_id', 'event_no']],
  ['journal_head_identity', ['invocation_id', 'event_no', 'event_id', 'result_projection']],
  ['journal_scope_identity', ['event_id', 'stream_id', 'session_id']],
  ['journal_invocation_scope_identity', ['invocation_id', 'event_id', 'stream_id', 'session_id']],
  ['journal_position_scope_identity', ['invocation_id', 'event_no', 'stream_id', 'session_id']],
  ['journal_purged_input_identity', ['invocation_id', 'event_id', 'stream_id', 'session_id',
    'candidate_record_id', 'candidate_sequence', 'candidate_kind', 'candidate_length',
    'candidate_digest', 'purged_discovery_marker']],
] as const;

test('u2-a10: each retained Journal unique index implies a guarded identity collision', () => {
  const nativeKeys = V2_INDEXES.filter(i => i.table === 'invocation_evidence' && i.unique);
  assert.deepEqual(nativeKeys.map(i => [i.name, i.columns]), journalKeys.map(([name, columns]) => [name, [...columns]]));
  assert.ok(nativeKeys.every(i => i.collations.every(c => c === 'BINARY') && i.where === null));
  for (const [, columns] of journalKeys) {
    const set = new Set<string>(columns);
    assert.ok(set.has('event_id') || (set.has('invocation_id') && set.has('event_no')));
  }
  assert.deepEqual(JOURNAL_CONFLICT_DRAFTS.map(g => g.sha256), [
    '6ba15260981fa9b5258519a0aa2a007bd1bb577ade07385779d3b91ce6b7f087',
    '4dd281336b363fcf2504ce9c2923b5d4e6182f4f95dbead893e1b869f04d9123',
  ]);
});

type JournalFixture = Record<string, string | number>;
const original: JournalFixture = {
  event_id: 'event-1', invocation_id: 'inv-1', event_no: 1, result_projection: '{}',
  stream_id: 'stream-1', session_id: 'session-1', candidate_record_id: 'record-1',
  candidate_sequence: 1, candidate_kind: 'CAPTURE_EVENT', candidate_length: 5,
  candidate_digest: 'digest-1', purged_discovery_marker: 1,
};
function journalFixture(db: DatabaseSync, recursive: 0 | 1, primary: boolean, indexes: readonly string[]) {
  db.exec(`PRAGMA recursive_triggers=${recursive}`);
  assert.equal(db.prepare('PRAGMA recursive_triggers').get()?.recursive_triggers, recursive);
  // BINARY, NOT NULL key projection, not the retained DDL as a whole. Disable
  // overlapping unique constraints in single-index controls to isolate them.
  const decl = Object.keys(original).map(key => `${key} ${typeof original[key] === 'number' ? 'INTEGER' : 'TEXT'}
    NOT NULL${key === 'event_id' && primary ? ' PRIMARY KEY' : ''}`);
  db.exec(`CREATE TABLE invocation_evidence (${decl.join(',')}) STRICT;`);
  for (const name of indexes) db.exec(V2_INDEX_SQL[V2_INDEXES.findIndex(i => i.name === name)]);
}
function writeJournal(db: DatabaseSync, verb: string, row: JournalFixture) {
  const columns = Object.keys(row);
  db.prepare(`${verb} invocation_evidence (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`)
    .run(...Object.values(row));
}

for (const recursive of [0, 1] as const) {
  test(`u2-a10: Journal conflict protection with recursive_triggers=${recursive}`, () => {
    const db = new DatabaseSync(':memory:');
    try {
      journalFixture(db, recursive, true, journalKeys.map(([name]) => name));
      for (const draft of [...JOURNAL_DENIAL_DRAFTS, ...JOURNAL_CONFLICT_DRAFTS]) db.exec(draft.sql);
      writeJournal(db, 'INSERT INTO', { ...original, rowid: 9 });
      const append = { ...original, event_id: 'event-2', event_no: 2 };
      const rows = () => db.prepare('SELECT rowid, event_id, event_no, result_projection FROM invocation_evidence ORDER BY rowid').all();
      const before = rows();
      const variations = [
        { ...append, event_id: original.event_id }, { ...append, event_no: original.event_no },
        { ...append, rowid: 9 }, { ...append, _rowid_: 9 }, { ...append, oid: 9 },
      ];
      for (const verb of ['INSERT OR REPLACE INTO', 'REPLACE INTO', 'INSERT OR IGNORE INTO',
        'INSERT OR FAIL INTO', 'INSERT OR ROLLBACK INTO', 'INSERT OR ABORT INTO']) {
        for (const row of variations) {
          assert.throws(() => writeJournal(db, verb, row), /V2_JOURNAL_INSERT_COLLISION/, verb);
          assert.deepEqual(rows(), before);
        }
      }
      assert.throws(() => db.exec("INSERT INTO invocation_evidence SELECT * FROM invocation_evidence WHERE event_no = 1 ON CONFLICT(event_id) DO UPDATE SET result_projection = 'x'"), /V2_JOURNAL_INSERT_COLLISION/);
      for (const verb of ['UPDATE', 'UPDATE OR REPLACE']) {
        assert.throws(() => db.exec(`${verb} invocation_evidence SET event_id = 'changed'`), /V2_JOURNAL_UPDATE_FORBIDDEN/);
      }
      assert.throws(() => db.exec('DELETE FROM invocation_evidence'), /V2_JOURNAL_DELETE_FORBIDDEN/);
      for (const rowid of [-2, -1, 0]) {
        assert.throws(() => writeJournal(db, 'INSERT OR REPLACE INTO', { ...append, rowid }), /V2_JOURNAL_ROWID_NONPOSITIVE/);
        assert.deepEqual(rows(), before);
      }
      writeJournal(db, 'INSERT INTO', append); // no explicit rowid
      assert.equal(rows().length, 2);
      assert.ok(Number(rows()[1].rowid) > 0);
      assert.deepEqual(rows()[0], before[0]);
      const afterAppend = rows();
      for (const update of [
        "UPDATE OR REPLACE invocation_evidence SET event_id='event-1' WHERE event_no=2",
        'UPDATE OR REPLACE invocation_evidence SET event_no=1 WHERE event_no=2',
        'UPDATE OR REPLACE invocation_evidence SET rowid=9 WHERE event_no=2',
      ]) assert.throws(() => db.exec(update), /V2_JOURNAL_UPDATE_FORBIDDEN/);
      assert.deepEqual(rows(), afterAppend);
      for (const [, keys] of journalKeys) {
        const fields = (keys as readonly string[]).join(',');
        assert.throws(() => db.exec(`UPDATE OR REPLACE invocation_evidence SET (${fields}) =
          (SELECT ${fields} FROM invocation_evidence WHERE rowid=9) WHERE rowid<>9`), /V2_JOURNAL_UPDATE_FORBIDDEN/);
      }
    } finally { db.close(); }
  });

  test(`u2-a10: each isolated Journal unique-key replacement refuses with recursive_triggers=${recursive}`, () => {
    for (const [name, keys] of journalKeys) {
      const db = new DatabaseSync(':memory:');
      try {
        journalFixture(db, recursive, false, [name]);
        const collision = Object.fromEntries(Object.entries(original).map(([k, v]) =>
          [k, (keys as readonly string[]).includes(k) ? v : typeof v === 'number' ? v + 1 : `${v}-different`]));
        writeJournal(db, 'INSERT INTO', { ...original, rowid: 1 });
        // Positive control: without the guard, this unique index alone rejects
        // ordinary INSERT and would select the original row for REPLACE.
        assert.throws(() => writeJournal(db, 'INSERT INTO', collision), /UNIQUE constraint failed/, name);
        for (const draft of JOURNAL_CONFLICT_DRAFTS) db.exec(draft.sql);
        for (const verb of ['INSERT OR REPLACE INTO', 'REPLACE INTO']) {
          assert.throws(() => writeJournal(db, verb, collision), /V2_JOURNAL_INSERT_COLLISION/, name);
        }
        assert.equal(db.prepare('SELECT rowid FROM invocation_evidence').get()?.rowid, 1);
      } finally { db.close(); }
    }
  });
}

test('u2-a10: each determinate OLD/NEW denial draft compiles and rejects only its fixture mutation', () => {
  const cases = [
    ['invocations', 'id TEXT', "'i'", 'DELETE FROM invocations', 'UPDATE invocations SET id=id', 'V2_LEDGER_DELETE_FORBIDDEN'],
    ['permits', 'creating_invocation_id TEXT', "'creator'", "UPDATE permits SET creating_invocation_id='different'", 'UPDATE permits SET creating_invocation_id=creating_invocation_id', 'V2_PERMIT_CREATOR_IMMUTABLE'],
    ['records', 'lifecycle_state TEXT', "'QUARANTINED'", "UPDATE records SET lifecycle_state='PREPARED'", 'UPDATE records SET lifecycle_state=lifecycle_state', 'V2_RECORD_QUARANTINE_TERMINAL'],
    ['records', 'published INTEGER,commit_id TEXT,ordinal INTEGER,publication_counter INTEGER,bytes BLOB',
      "1,'commit',1,2,X'12'", "UPDATE records SET commit_id='different'", 'UPDATE records SET bytes=NULL', 'V2_PUBLISHED_RECEIPT_IMMUTABLE'],
    ['meta', 'incarnation TEXT,next_namespace INTEGER,next_publication INTEGER', "'i',2,3",
      'UPDATE meta SET next_namespace=1', 'UPDATE meta SET next_namespace=3', 'V2_META_MONOTONIC_IDENTITY'],
    ['streams', 'admission_state TEXT,close_high_water INTEGER,closed_writer_epoch INTEGER,gate_close_kind TEXT,next_invocation INTEGER,resolution_epoch INTEGER',
      "'CLOSED',2,4,'STREAM_CLOSE',3,NULL", 'UPDATE streams SET close_high_water=1', 'UPDATE streams SET resolution_epoch=5', 'V2_STREAM_FIRST_CUT_IMMUTABLE'],
    ['sessions', 'state TEXT,manifest TEXT', "'FINALIZED_COMPLETE','manifest'",
      "UPDATE sessions SET manifest='different'", 'UPDATE sessions SET manifest=manifest', 'V2_SESSION_FINAL_EVIDENCE_IMMUTABLE'],
  ] as const;
  for (const [i, [table, columns, values, forbidden, outsideDraft, error]] of cases.entries()) {
    const db = new DatabaseSync(':memory:'), draft = RETAINED_MUTATION_DRAFTS[i];
    try {
      assert.equal(draft.table, table);
      const declared = columns.split(',').map(c => c.split(' ')[0]);
      assert.ok(declared.every(field => (V2_COLUMNS[table] as readonly string[]).includes(field)));
      db.exec(`CREATE TABLE ${table} (${columns}); INSERT INTO ${table} VALUES (${values});`);
      db.exec(draft.sql);
      const before = db.prepare(`SELECT * FROM ${table}`).all();
      assert.throws(() => db.exec(forbidden), { message: error });
      assert.deepEqual(db.prepare(`SELECT * FROM ${table}`).all(), before);
      // A mutation outside the narrow denial is not proof of Ledger or Core authorization.
      db.exec(outsideDraft);
    } finally { db.close(); }
  }
});

test('u2-a10: exact supporting DDL bytes are hashed but cannot complete an unresolved specification', () => {
  for (const group of NON_TRIGGER_DDL_EVIDENCE) for (const d of group.definitions) {
    assert.ok(V2_RETAINED_SCHEMA_SQL.includes(d.ddl));
    assert.equal(createHash('sha256').update(d.ddl, 'utf8').digest('hex'), d.sha256);
  }
  assert.equal(compareGuardDefinitions(GUARD_DRAFTS, [...GUARD_DRAFTS].reverse()).status, 'EXACT');
  assert.equal(compareV2ReviewedGuardSpecification(GUARD_DRAFTS).status, 'ORACLE_UNRESOLVED');
  assert.equal(V2_GUARD_SPECIFICATION.ledgerAuthority.status, 'UNRESOLVED');
  assert.equal(V2_GUARD_SPECIFICATION.enforcementPhysical, null);
});

test('u2-a9r: independent fixture SQL and direct Journal denial drafts execute only in memory', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA recursive_triggers=ON; CREATE TABLE demo(id INTEGER PRIMARY KEY); CREATE TABLE invocation_evidence(id INTEGER PRIMARY KEY, payload TEXT);');
    assert.equal(db.prepare('PRAGMA recursive_triggers').get()?.recursive_triggers, 1);
    db.exec(specimen.sql);
    assert.throws(() => db.exec('INSERT INTO demo VALUES(-1)'), /negative/);
    db.exec('INSERT INTO demo VALUES(1)');
    for (const draft of JOURNAL_DENIAL_DRAFTS) db.exec(draft.sql);
    db.exec("INSERT INTO invocation_evidence VALUES(1, 'retained')");
    assert.throws(() => db.exec('UPDATE invocation_evidence SET payload=payload WHERE id=1'), /V2_JOURNAL_UPDATE_FORBIDDEN/);
    assert.throws(() => db.exec('DELETE FROM invocation_evidence WHERE id=1'), /V2_JOURNAL_DELETE_FORBIDDEN/);
    assert.throws(() => db.exec("INSERT OR REPLACE INTO invocation_evidence VALUES(1, 'replacement')"), /V2_JOURNAL_DELETE_FORBIDDEN/);
    assert.equal(db.prepare('SELECT payload FROM invocation_evidence WHERE id=1').get()?.payload, 'retained');
  } finally {
    db.close();
  }
});

type Cell = string | number | null;
function orderedFixture(fields: readonly string[], row: Record<string, Cell>) {
  return Object.fromEntries(fields.map(k => [k, row[k] ?? null]));
}
const eventId = (id: string, n: number) => `raw-invocation-event:v1:${JSON.stringify([id, n])}`;
function admissionVector(n: number) {
  const id = `raw-invocation:v1:${JSON.stringify(['a11', n])}`;
  const scope = { scope_key: 'scope', session_id: 'session', stream_id: 'stream', original_writer_epoch: 1 };
  const common = { origin: 'COORDINATOR' as const, reserve_record: 1, reserve_ride: 1, reserved_payload_bytes: 8 };
  const facts: ReductionFacts = {
    incarnation: 'a11', grants: { events: 10, bytes: 90000 },
    allocation: { ...scope, ...common, incarnation: 'a11', invocation_no: n, creation_counter: n,
      related_invocation_id: null, close_high_water: null, resolution_epoch: null },
    permit: orderedFixture(PERMIT_FIELDS, { ...common, id: `permit-${n}`, session_id: 'session', stream_id: 'stream',
      writer_epoch: 1, creating_invocation_id: id, state: 'RESERVED', last_confirmed_phase: 'RESERVED',
      last_event_id: eventId(id, 1) }) as NonNullable<ReductionFacts['permit']>,
  };
  const projected = orderedFixture(INVOCATION_FIELDS, {
    ...scope, ...common, id, invocation_no: n, creation_counter: n, core_admitted: 1,
    disposition: 'AWAITING_CANDIDATE', resolution_relationship: 'NONE', settled: 0,
    capture_fact: 'PENDING', storage_status: 'PENDING', failure_observed: 0,
    reserved_evidence_events: 0, reserved_evidence_bytes: 0, head_event_no: 1, head_event_id: eventId(id, 1),
  }) as InvocationProjection;
  const event = orderedFixture(JOURNAL_FIELDS, { ...scope, event_id: eventId(id, 1), invocation_id: id, event_no: 1,
    event_type: 'INVOCATION_ADMITTED', actor_category: 'CORE_WRITER', evidence_kind: 'DURABLE_ADMISSION',
    comparison_result: 'NOT_PERFORMED', granted_evidence_events: facts.grants.events, granted_evidence_bytes: facts.grants.bytes,
    result_projection: invocationProjectionImage(projected),
  }) as InvocationEvent;
  const image = { ...projected, reserved_evidence_events: evidenceBalance(0, facts.grants.events, 1),
    reserved_evidence_bytes: evidenceBalance(0, facts.grants.bytes, journalChargeBytes(event, projected)) };
  return { facts, event: { ...event, result_projection: invocationProjectionImage(image) }, image };
}
function fixtureInsert(db: DatabaseSync, verb: string, table: string, row: Record<string, Cell>) {
  const fields = Object.keys(row);
  db.prepare(`${verb} ${table} (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`).run(...Object.values(row));
}
function retainedFixture(recursive: 0 | 1) {
  const db = new DatabaseSync(':memory:');
  try {
    assert.deepEqual([process.version, process.versions.sqlite], ['v26.13.0', '3.54.0']);
    db.exec(`PRAGMA encoding='UTF-8'; PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF; PRAGMA recursive_triggers=${recursive};`);
    assert.equal(db.prepare('PRAGMA recursive_triggers').get()?.recursive_triggers, recursive);
    assert.equal(db.prepare('PRAGMA foreign_keys').get()?.foreign_keys, 1);
    assert.equal(db.prepare('PRAGMA defer_foreign_keys').get()?.defer_foreign_keys, 0);
    db.exec(V2_RETAINED_SCHEMA_SQL);
    db.exec(`INSERT INTO meta VALUES(1,2,'RAHAL_RAW_EVIDENCE_SQLITE_V2','a11',1,1,'{}');
      INSERT INTO scopes VALUES('scope','account','ride',1,0);
      INSERT INTO sessions VALUES('session','scope','OPEN',1,NULL,'ride');
      INSERT INTO streams VALUES('stream','session',1,'verifier',1,NULL,'OPEN','LIVE',1,NULL,NULL,NULL,NULL);`);
    for (const draft of GUARD_DRAFTS) {
      db.exec(draft.sql);
      assert.equal(db.prepare('SELECT sql FROM sqlite_schema WHERE name=?').get(draft.name)?.sql, draft.sql);
    }
    return db;
  } catch (err) { db.close(); throw err; }
}

function failureVector(prior: InvocationProjection) {
  const n = Number(prior.head_event_no) + 1;
  const id = eventId(prior.id as string, n);
  const image = { ...prior, head_event_no: n, head_event_id: id, failure_observed: 1,
    disposition: prior.disposition === 'UNKNOWN_INVOCATION_OUTCOME' ? prior.disposition : 'KNOWN_INVOCATION_FAILURE',
    failure_kind: prior.failure_kind ?? 'INVOCATION_FAILURE',
    failure_stage: prior.failure_stage ?? 'ADAPTER', failure_code: prior.failure_code ?? 'é "失敗"\n',
    reserved_evidence_events: Number(prior.reserved_evidence_events) - 1 };
  const event = orderedFixture(JOURNAL_FIELDS, {
    event_id: id, invocation_id: prior.id, event_no: n, event_type: 'INVOCATION_FAILURE_OBSERVED',
    actor_category: 'CORE_WRITER', scope_key: prior.scope_key, session_id: prior.session_id, stream_id: prior.stream_id,
    original_writer_epoch: prior.original_writer_epoch, evidence_kind: 'INVOCATION_FAILURE',
    comparison_result: 'NOT_PERFORMED', failure_stage: 'ADAPTER', failure_code: 'é "失敗"\n',
    granted_evidence_events: 0, granted_evidence_bytes: 0, result_projection: invocationProjectionImage(image),
  }) as InvocationEvent;
  image.reserved_evidence_bytes = Number(prior.reserved_evidence_bytes) - journalChargeBytes(event, image);
  const facts: ReductionFacts = { incarnation: 'a11', grants: { events: 0, bytes: 0 },
    observation: { event_id: id, invocation_id: prior.id as string, scope_key: prior.scope_key as string,
      session_id: prior.session_id as string, stream_id: prior.stream_id as string, kind: 'INVOCATION_FAILURE', outcome: 'FAILED' } };
  return { event: { ...event, result_projection: invocationProjectionImage(image) }, image, facts };
}

test('a21: independent successful failure-plan derivation matches the retained reducer without executing SQL', () => {
  const admitted = admissionVector(1);
  const prior = reduceInvocation(null, admitted.event, admitted.facts);
  const failure = failureVector(prior);
  const plan = deriveOrdinaryFailurePlan(prior, failure.event, failure.facts);
  assert.equal(plan.before, invocationProjectionImage(prior));
  assert.equal(plan.after, invocationProjectionImage(failure.image));
  assert.equal(plan.resources.journalEvents, 1);
  assert.equal(plan.resources.release, 0);
  assert.equal(plan.executable, false);
  assert.equal(plan.accounting.complete, false);
  assert.throws(() => deriveOrdinaryFailurePlan(prior,
    { ...failure.event, result_projection: invocationProjectionImage(prior) }, failure.facts), /PROJECTION_DIVERGENCE/);
  assert.throws(() => deriveOrdinaryFailurePlan(prior,
    { ...failure.event, granted_evidence_events: 1 }, failure.facts), /UNSUPPORTED_ORDINARY_FAILURE_LANE/);
  assert.throws(() => deriveOrdinaryFailurePlan(prior, failure.event,
    { ...failure.facts, observation: { ...failure.facts.observation!, invocation_id: 'other' } }));
});

test('u2-a12: every draft is byte-bound; no incomplete evidence can masquerade as an approved catalog', () => {
  const snapshot = () => JSON.parse(JSON.stringify(V2_GUARD_SPECIFICATION));
  const catalog = snapshot();
  catalog.drafts.reverse();
  assert.deepEqual(compareV2GuardEvidence(catalog),
    { status: 'EXACT_EVIDENCE', differences: [], operationallyAccepted: false });
  assert.equal(compareV2ReviewedGuardSpecification(catalog.drafts).status, 'ORACLE_UNRESOLVED');
  for (const draft of GUARD_DRAFTS) {
    assert.ok(compareGuardDefinitions(GUARD_DRAFTS, GUARD_DRAFTS.filter(d => d !== draft))
      .differences.includes(`MISSING:${draft.name}`));
    assert.ok(compareGuardDefinitions(GUARD_DRAFTS, [...GUARD_DRAFTS, draft])
      .differences.includes(`OBSERVED:DUPLICATE:${draft.name}`));
    assert.equal(createHash('sha256').update(draft.sql, 'utf8').digest('hex'), draft.sha256);
  }
  const missing = snapshot();
  delete missing.nonTriggerCoverage[0].definitions[0].ddl;
  assert.ok(compareV2GuardEvidence(missing).differences
    .includes('MISSING:catalog.nonTriggerCoverage.0.definitions.0.ddl'));
  const hash = snapshot();
  hash.nonTriggerCoverage[0].definitions[0].sha256 = '0'.repeat(64);
  assert.equal(compareV2GuardEvidence(hash).status, 'INCOMPATIBLE');
  const history = snapshot();
  history.historicalDispositions[1].final = 'replace';
  history.historicalDispositions[1].editions.pop();
  assert.deepEqual([...compareV2GuardEvidence(history).differences].sort(), [
    'MISSING:catalog.historicalDispositions.1.editions.1',
    'VALUE:catalog.historicalDispositions.1.editions.length',
    'VALUE:catalog.historicalDispositions.1.final',
  ]);
  const forged = snapshot();
  forged.approvedDefinitions = forged.drafts;
  forged.preEnforcementPhysical = forged.drafts;
  forged.enforcementPhysical = [];
  assert.equal(compareV2GuardEvidence(forged).status, 'INCOMPATIBLE');
  assert.equal(compareV2ReviewedGuardSpecification(forged.approvedDefinitions).status, 'ORACLE_UNRESOLVED');
  const unreadable = new Proxy([], { getPrototypeOf() { throw new Error('unreviewed input must not be read'); } });
  assert.equal(compareV2ReviewedGuardSpecification(unreadable).status, 'ORACLE_UNRESOLVED');
  const malformed = snapshot();
  Object.defineProperty(malformed.nonTriggerCoverage[0], 'enforced', {
    get() { throw new Error('must not invoke getter'); },
  });
  assert.equal(compareV2GuardEvidence(malformed).status, 'MALFORMED');
  assert.equal(compareGuardDefinitions([specimen], [{ ...specimen, source: '\ud800' }]).status, 'MALFORMED');
});

test('u2-a12: a rehashed same-name replacement or altered metadata is not the expected definition', () => {
  const alteredBody = 'SELECT 1;';
  const sql = `CREATE TRIGGER specimen BEFORE INSERT ON demo WHEN NEW.id < 0 BEGIN ${alteredBody} END`;
  const changed = { ...specimen, body: alteredBody, sql, sha256: createHash('sha256').update(sql).digest('hex') };
  assert.equal(compareGuardDefinitions([changed], [changed]).status, 'EXACT');
  assert.ok(compareGuardDefinitions([specimen], [changed]).differences.includes('DEFINITION:specimen:body'));
  for (const field of ['source', 'sqlReason', 'cooperation'] as const)
    assert.ok(compareGuardDefinitions([specimen], [{ ...specimen, [field]: 'changed' }]).differences
      .includes(`DEFINITION:specimen:${field}`));
  for (const disposition of ['replace', 'retain'] as const)
    assert.equal(compareGuardDefinitions([specimen], [{ ...specimen, disposition }]).status, 'INCOMPATIBLE');
  assert.equal(compareGuardDefinitions([specimen], [{ ...specimen, disposition: 'drop' }]).status, 'MALFORMED');
});

for (const recursive of [0, 1]) {
  test(`u2-a12: bound Candidate, Record source and settlement denials with recursive_triggers=${recursive}`, () => {
    const db = new DatabaseSync(':memory:');
    try {
      db.exec(`PRAGMA recursive_triggers=${recursive};
        CREATE TABLE permits(record_id TEXT, sequence INTEGER, kind TEXT, candidate_length INTEGER, candidate_digest TEXT);
        INSERT INTO permits DEFAULT VALUES;
        CREATE TABLE records(preparing_invocation_id TEXT, preparation_event_id TEXT,
          publication_invocation_id TEXT, publication_event_id TEXT, published INTEGER, bytes BLOB);
        INSERT INTO records VALUES('i1','prepare',NULL,NULL,0,X'01');
        CREATE TABLE invocations(settled INTEGER, disposition TEXT);
        INSERT INTO invocations VALUES(0,'UNKNOWN_INVOCATION_OUTCOME');`);
      assert.equal(db.prepare('PRAGMA recursive_triggers').get()?.recursive_triggers, recursive);
      for (const draft of HISTORICAL_FACT_DRAFTS) db.exec(draft.sql);
      db.exec(`UPDATE permits SET record_id='r',sequence=1,kind='CAPTURE_EVENT',candidate_length=2,candidate_digest='d';
        UPDATE records SET published=1,publication_invocation_id='i1',publication_event_id='publish';
        UPDATE invocations SET settled=1;`);
      for (const field of ['record_id', 'sequence', 'kind', 'candidate_length', 'candidate_digest'])
        assert.throws(() => db.exec(`UPDATE OR REPLACE permits SET ${field}=NULL`), /V2_PERMIT_CANDIDATE_IMMUTABLE/);
      for (const field of ['preparing_invocation_id', 'preparation_event_id', 'publication_invocation_id', 'publication_event_id'])
        assert.throws(() => db.exec(`UPDATE OR REPLACE records SET ${field}='different'`), /V2_RECORD_SOURCE_EVENTS_IMMUTABLE/);
      assert.throws(() => db.exec('UPDATE OR REPLACE invocations SET settled=0'), /V2_LEDGER_SETTLEMENT_STICKY/);
      // Not authorization: those effects are outside the narrow denials.
      db.exec(`UPDATE permits SET sequence=sequence;
        UPDATE records SET bytes=NULL;
        UPDATE invocations SET disposition='KNOWN_INVOCATION_FAILURE'`);
      assert.equal(db.prepare('SELECT record_id FROM permits').get()?.record_id, 'r');
      assert.equal(db.prepare('SELECT publication_event_id FROM records').get()?.publication_event_id, 'publish');
      assert.equal(db.prepare('SELECT settled FROM invocations').get()?.settled, 1);
    } finally { db.close(); }
  });
}

for (const recursive of [0, 1] as const) {
  test(`u2-a11: retained schema binding and conflict cases with recursive_triggers=${recursive}`, () => {
    const db = retainedFixture(recursive);
    const journal = (event: InvocationEvent) => fixtureInsert(db, 'INSERT INTO', 'invocation_evidence', event);
    const ledger = (image: Record<string, Cell>, verb = 'INSERT INTO') => fixtureInsert(db, verb, 'invocations', image);
    const one = admissionVector(1), two = admissionVector(2);
    try {
      assert.deepEqual(reduceInvocation(null, one.event, one.facts), one.image);
      const skipped = { ...one.event, event_no: 2, event_id: eventId(one.image.id as string, 2) };
      const wrong = { ...one.event, event_id: 'not-deterministic' };
      for (const invalid of [skipped, wrong]) {
        assert.throws(() => reduceInvocation(null, invalid, one.facts));
        assert.throws(() => journal(invalid), /V2_JOURNAL_HEAD_MISMATCH/);
      }
      assert.throws(() => ledger(one.image), /V2_LEDGER_INITIAL_HEAD_MISMATCH|FOREIGN KEY/);

      // Actual retained deferred edge: an orphan admission can be staged but
      // cannot commit. The caller deliberately performs rollback after COMMIT fails.
      db.exec('BEGIN IMMEDIATE');
      journal(one.event);
      assert.throws(() => db.exec('COMMIT'), /FOREIGN KEY/);
      db.exec('ROLLBACK');
      assert.equal(db.prepare('SELECT count(*) AS n FROM invocation_evidence').get()?.n, 0);
      db.exec('BEGIN IMMEDIATE');
      journal(one.event);
      assert.throws(() => ledger({ ...one.image, reserved_evidence_bytes: 99 }), /V2_LEDGER_INITIAL_HEAD_MISMATCH|FOREIGN KEY/);
      db.exec('ROLLBACK');
      assert.equal(db.prepare('SELECT count(*) AS n FROM invocation_evidence').get()?.n, 0);

      // Necessary-condition control only. These manual writes simulate the
      // schedule, not the still-missing independently authorized AFTER apply.
      for (const v of [one, two]) {
        db.exec('BEGIN IMMEDIATE');
        journal(v.event);
        ledger(v.image);
        db.exec('COMMIT');
        assert.equal(db.prepare('SELECT row_projection FROM invocations WHERE id=?').get(v.image.id)?.row_projection,
          v.event.result_projection);
      }
      const rows = () => db.prepare('SELECT rowid, row_projection FROM invocations ORDER BY rowid').all();
      const before = rows();
      assert.ok(Number(before[0].rowid) > 0 && Number(before[1].rowid) > 0);
      const indexes = V2_INDEXES.filter(i => i.table === 'invocations' && i.unique);
      assert.deepEqual(indexes.map(i => i.name), ['invocations_namespace_identity', 'invocations_scope_identity',
        'invocations_creator_identity', 'invocations_adapter_admission_parent', 'invocations_stream_number']);
      assert.ok(indexes.every(i => i.where === null && i.collations.every(c => c === 'BINARY') &&
        (i.columns.includes('id') || (i.columns.includes('stream_id') && i.columns.includes('invocation_no')))));
      for (const verb of ['INSERT OR REPLACE INTO', 'REPLACE INTO']) {
        for (const image of [one.image, { ...one.image, adapter_capture_admitted: 1 },
          { ...two.image, id: 'third', invocation_no: one.image.invocation_no },
          { ...two.image, id: 'third', invocation_no: 3, rowid: before[0].rowid as number }]) {
          assert.throws(() => ledger(image, verb), /V2_LEDGER_INSERT_COLLISION/);
        }
      }
      assert.throws(() => db.exec(`INSERT INTO invocations (${INVOCATION_FIELDS.join(',')})
        SELECT ${INVOCATION_FIELDS.join(',')} FROM invocations WHERE invocation_no=1
        ON CONFLICT(id) DO UPDATE SET settled=1`), /V2_LEDGER_INSERT_COLLISION/);
      for (const changes of ["id=(SELECT id FROM invocations WHERE invocation_no=1)", 'invocation_no=1',
        'rowid=(SELECT rowid FROM invocations WHERE invocation_no=1)', 'settled=0']) {
        assert.throws(() => db.exec(`UPDATE OR REPLACE invocations SET ${changes} WHERE invocation_no=2`),
          /V2_LEDGER_ADVANCE_MISMATCH/);
      }
      assert.throws(() => db.exec('UPDATE invocations SET head_event_no=2'), /V2_LEDGER_RESULT_HEAD_MISMATCH|FOREIGN KEY/);
      assert.throws(() => db.exec('DELETE FROM invocations'), /V2_LEDGER_DELETE_FORBIDDEN/);
      assert.throws(() => journal(one.event), /V2_JOURNAL_HEAD_MISMATCH|V2_JOURNAL_INSERT_COLLISION/);
      assert.deepEqual(rows(), before);
      assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    } finally { db.close(); }
  });

  test(`u2-a11: ordinary-failure Core/SQL vector and atomic event apply with recursive_triggers=${recursive}`, () => {
    const db = retainedFixture(recursive);
    const one = admissionVector(1);
    const insert = (event: InvocationEvent) => fixtureInsert(db, 'INSERT INTO', 'invocation_evidence', event);
    try {
      db.exec('BEGIN IMMEDIATE');
      insert(one.event);
      fixtureInsert(db, 'INSERT INTO', 'invocations', one.image);
      db.exec('COMMIT');
      const v = failureVector(one.image);
      const before = one.event.result_projection;
      const ledger = () => db.prepare('SELECT row_projection FROM invocations').get()?.row_projection;
      const count = () => db.prepare('SELECT count(*) AS n FROM invocation_evidence').get()?.n;
      assert.deepEqual(reduceInvocation(one.image, v.event, v.facts), v.image);
      const badVectors = [
        { ...v.event, scope_key: 'other' }, { ...v.event, original_writer_epoch: 2 },
        { ...v.event, event_no: 3, event_id: eventId(one.image.id as string, 3) },
        { ...v.event, evidence_kind: 'PROTOCOL_FAILURE' },
        { ...v.event, result_projection: invocationProjectionImage({ ...v.image, ack_observed: 1 }) },
        { ...v.event, result_projection: `${v.event.result_projection} ` },
        { ...v.event, candidate_record_id: 'unrelated' },
      ];
      for (const event of badVectors) {
        assert.throws(() => reduceInvocation(one.image, event, v.facts));
        assert.throws(() => insert(event), /V2_JOURNAL_HEAD_MISMATCH|V2_ORDINARY_FAILURE_IMAGE_MISMATCH/);
        assert.equal(ledger(), before);
        assert.equal(count(), 1);
      }
      db.exec("UPDATE streams SET epoch=2 WHERE id='stream'");
      assert.throws(() => insert(v.event), /V2_ORDINARY_FAILURE_IMAGE_MISMATCH/);
      db.exec("UPDATE streams SET epoch=1 WHERE id='stream'; UPDATE scopes SET revoked=1 WHERE key='scope'");
      assert.throws(() => insert(v.event), /V2_ORDINARY_FAILURE_IMAGE_MISMATCH/);
      db.exec("UPDATE scopes SET revoked=0 WHERE key='scope'");
      db.exec(`CREATE TRIGGER fixture_refuse_apply BEFORE UPDATE ON invocations BEGIN
        SELECT RAISE(ABORT, 'FIXTURE_APPLY_FAILURE'); END;`);
      assert.throws(() => insert(v.event), /FIXTURE_APPLY_FAILURE/);
      assert.equal(ledger(), before);
      assert.equal(count(), 1);
      db.exec('DROP TRIGGER fixture_refuse_apply');
      insert(v.event);
      assert.equal(ledger(), v.event.result_projection);
      assert.equal(count(), 2);
      assert.deepEqual(reduceInvocation(v.image, v.event, v.facts, v.event), v.image);
      assert.throws(() => insert(v.event), /V2_JOURNAL_HEAD_MISMATCH|V2_JOURNAL_INSERT_COLLISION|V2_ORDINARY_FAILURE_IMAGE_MISMATCH/);
      const next = failureVector(v.image);
      assert.deepEqual(reduceInvocation(v.image, next.event, next.facts), next.image);
      assert.throws(() => db.exec('UPDATE invocations SET head_event_no=3'), /V2_LEDGER_RESULT_HEAD_MISMATCH|FOREIGN KEY/);
      insert(next.event);
      assert.equal(ledger(), next.event.result_projection);
      assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    } finally { db.close(); }
  });
}
