/**
 * Maintained, file-backed U2 fixture suite. NOT trusted Inspector acceptance.
 * Run only after independent approved executable/support identity verification,
 * with scripts/p212/sqlite-isolation.mjs and a unique private fixture root.
 * Never use this suite as a runtime pin verifier or a qualification issuer.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, constants, existsSync, lstatSync, mkdtempSync, readFileSync,
  readdirSync, realpathSync, rmdirSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { withInspectionCleanup } from './inspectionCleanup.node.ts';

assert.equal(process.versions.node, '26.13.0', 'APPROVED_RUNTIME_REQUIRED_NOT_TOOLING_NODE');
assert.ok(!('DATABASE_URL' in process.env) && !('MIGRATION_DATABASE_URL' in process.env));
const root = process.env.RAHAL_P212_TEST_ROOT;
assert.ok(root && root.startsWith('/tmp/rahal-p212-') && realpathSync(root) === root);
const { assertFixturePath } = await import('../../../../../scripts/p212/sqlite-isolation.mjs');
const sqlite = await import('node:sqlite') as unknown as {
  Database: new (path: string, options?: object) => Db;
};
const { V2_RETAINED_SCHEMA_SQL, V2_METADATA, V2_CATALOG_SQL_PLAN, V2_CATALOG_QUERY_SHAPES,
  V2_CONNECTION_PROFILE, V2_FOREIGN_KEYS, V2_SQLITE_LIMIT_NAMES, applyV2ScratchLimits,
  compareV2PhysicalCatalog } = await import('./sqlite.node.ts');
const { A24_SQL_LIMITS } = await import('./inspectionEnvelopeA24.node.ts');
const { BoundedV2PhysicalObservation } = await import('./boundedObservation.node.ts');
const { compareBoundedV2, A23_DIFFERENCE } = await import('./boundedComparator.node.ts');
const { INVOCATION_FIELDS, JOURNAL_FIELDS } = await import('./model.ts');
import type { V2PhysicalObservation } from './sqlite.node.ts';
type Cell = string | number | null;
type Stmt = { iterate(): IterableIterator<Record<string, Cell>>; run(...args: Cell[]): unknown; close(): void };
type Db = { exec(sql: string): void; prepare(sql: string): Stmt; close(): void; limits: Record<string, number> };
const limits = Object.fromEntries(V2_SQLITE_LIMIT_NAMES.map((name, n) => [name, A24_SQL_LIMITS[n]])) as
  import('./sqlite.node.ts').V2SqliteLimits;
const digest = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
const rows = (db: Db, sql: string, maximum: number): Record<string, Cell>[] => {
  const statement = db.prepare(sql);
  return withInspectionCleanup(() => {
    const out: Record<string, Cell>[] = [];
    for (const row of statement.iterate()) {
      assert.ok(out.length < maximum, 'FIXTURE_QUERY_ROW_BOUND');
      out.push(row);
    }
    return out;
  }, () => statement.close());
};
function profile(db: Db) {
  applyV2ScratchLimits(db, limits); // existing source-derived values plus effective readback
  for (const [key, value] of Object.entries(V2_CONNECTION_PROFILE)) {
    db.exec(`PRAGMA ${key}=${typeof value === 'string' ? `'${value}'` : value}`);
    const read = Object.values(rows(db, `PRAGMA ${key}`, 1)[0])[0];
    assert.equal(read, value, `effective ${key}`);
  }
  db.exec('PRAGMA mmap_size=0');
  assert.equal(Object.values(rows(db, 'PRAGMA mmap_size', 1)[0])[0], 0);
}
function capture(db: Db) {
  const projections = V2_CATALOG_SQL_PLAN.map(q =>
    rows(db, q.sql, (q.expectedRows ?? V2_CATALOG_QUERY_SHAPES.schema.knownRows) + 1));
  const t = V2_CATALOG_QUERY_SHAPES.tables;
  const observation: V2PhysicalObservation = {
    schema: projections[1],
    tables: t.map((table, n) => ({ name: table.name, columns: projections[2 + 3 * n],
      foreignKeys: projections[3 + 3 * n], indexes: projections[4 + 3 * n] })),
    indexes: V2_CATALOG_QUERY_SHAPES.indexes.map((index, n) => ({ name: index.name, keys: projections[29 + n] })),
    metadata: projections[83], applicationId: projections[84][0].application_id,
    userVersion: projections[85][0].user_version,
  };
  return { projections, observation };
}
/** Encode ACTUAL stepped rows, never the synthetic-baseline encoder. Fixture
 * allocations here are not claimed as the production bounded acquisition path. */
function binary(projections: Record<string, Cell>[][]) {
  const parts: Buffer[] = [], header = Buffer.alloc(32);
  header.write('RAHAL22\0'); header.writeUInt32BE(1, 8); header.writeUInt32BE(86, 12);
  let totalRows = 0;
  for (let p = 0; p < projections.length; p++) {
    const h = Buffer.alloc(12);
    h.writeUInt32BE(p); h.writeUInt16BE(V2_CATALOG_SQL_PLAN[p].columns, 4);
    h.writeUInt32BE(projections[p].length, 8); parts.push(h); totalRows += projections[p].length;
    for (const row of projections[p]) for (const value of Object.values(row)) {
      const data = value === null ? Buffer.alloc(0) : typeof value === 'number' ? Buffer.alloc(8) : Buffer.from(value);
      if (typeof value === 'number') { assert.ok(Number.isSafeInteger(value)); data.writeBigInt64BE(BigInt(value)); }
      const cell = Buffer.alloc(5); cell[0] = value === null ? 0 : typeof value === 'number' ? 1 : 2;
      cell.writeUInt32BE(data.length, 1); parts.push(cell, data);
    }
  }
  const length = 32 + parts.reduce((n, p) => n + p.length, 0);
  assert.ok(length <= 262144, 'ACTUAL_CATALOG_FRAME_BOUND');
  header.writeBigUInt64BE(BigInt(length), 16); header.writeBigUInt64BE(BigInt(totalRows), 24);
  return Buffer.concat([header, ...parts], length);
}
function fixture<T>(use: (db: Db, source: string) => T, schema = V2_RETAINED_SCHEMA_SQL,
  observeConnection?: (db: Db, path: string) => void): T {
  const directory = mkdtempSync(join(root!, 'physical-catalog-'));
  assert.ok(directory.startsWith(root! + sep) && realpathSync(directory) === directory);
  const source = join(directory, 'original.sqlite'), scratch = join(directory, 'scratch.sqlite');
  let checkpointBytes = 0;
  const allowed = new Set(['original.sqlite', 'original.sqlite-wal', 'original.sqlite-shm',
    'scratch.sqlite', 'scratch.sqlite-wal', 'scratch.sqlite-shm']);
  return withInspectionCleanup(() => {
    const db = new sqlite.Database(assertFixturePath(source));
    observeConnection?.(db, source);
    withInspectionCleanup(() => {
      applyV2ScratchLimits(db, limits);
      const identity = rows(db, 'SELECT sqlite_version() AS version, sqlite_source_id() AS source', 1)[0];
      assert.equal(identity.version, '3.54.0');
      assert.equal(identity.source, '2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3');
      profile(db); db.exec(schema);
      db.exec(`PRAGMA application_id=${V2_METADATA.application_id}; PRAGMA user_version=2`);
      const insert = db.prepare('INSERT INTO meta VALUES (1,2,?,?,1,1,?)');
      withInspectionCleanup(() => insert.run(V2_METADATA.schema_identity, 'physical-fixture', '{}'), () => insert.close());
      assert.ok(statSync(source + '-wal').size > 0, 'ACTUAL_WAL_REQUIRED');
      const checkpoint = rows(db, 'PRAGMA wal_checkpoint(TRUNCATE)', 1)[0];
      assert.equal(checkpoint.busy, 0);
      const pageCount = rows(db, 'PRAGMA page_count', 1)[0].page_count;
      assert.ok(typeof pageCount === 'number' && Number.isSafeInteger(pageCount) && pageCount > 0);
      checkpointBytes = pageCount * V2_CONNECTION_PROFILE.page_size;
    }, () => db.close());
    // No writer/connection survives this checkpoint; source is fixture-owned.
    // This is not a replacement for a production trusted inspection lease.
    const original = digest(source);
    assert.ok(statSync(source).size > 0 && statSync(source).size <= 67108864);
    assert.equal(statSync(source).size, checkpointBytes, 'CHECKPOINT_PAGE_SIZE_BINDING');
    copyFileSync(source, scratch, constants.COPYFILE_EXCL);
    assert.equal(statSync(scratch).size, checkpointBytes);
    return withInspectionCleanup(() => {
      const inspected = new sqlite.Database(assertFixturePath(scratch));
      observeConnection?.(inspected, scratch);
      return withInspectionCleanup(() => { profile(inspected); return use(inspected, source); }, () => inspected.close());
    }, () => assert.equal(digest(source), original, 'ORIGINAL_FIXTURE_IMMUTABILITY'));
  }, () => {
    // Refuse unknown/symlinked objects rather than recursive deletion.
    const names = readdirSync(directory);
    for (const name of names) {
      const s = lstatSync(join(directory, name));
      assert.ok(allowed.has(name) && s.isFile() && !s.isSymbolicLink() && s.nlink === 1, 'CLEANUP_OWNERSHIP');
    }
    for (const name of names) unlinkSync(join(directory, name));
    rmdirSync(directory);
  });
}
test('physical catalog: actual file/WAL/Scratch rows match both comparators, never Guard acceptance', () => fixture(db => {
  const { projections, observation } = capture(db);
  assert.equal(observation.schema.length, 63);
  assert.equal(observation.schema.filter(r => r.type === 'table').length, 9);
  assert.equal(observation.schema.filter(r => r.type === 'index' && r.sql !== null).length, 46);
  assert.equal(observation.schema.filter(r => r.type === 'index' && r.sql === null).length, 8);
  assert.equal(observation.tables.reduce((n, table) =>
    n + new Set(table.foreignKeys.map(f => f.id)).size, 0), 39);
  const physical = compareV2PhysicalCatalog(observation);
  assert.deepEqual(physical.differences, []);
  assert.equal(physical.operationallyAccepted, false);
  const bytes = binary(projections), sha = createHash('sha256').update(bytes).digest('hex');
  const bounded = compareBoundedV2(BoundedV2PhysicalObservation.fromFixture(bytes, sha, 262144), 'U2_PRE_ENFORCEMENT');
  assert.equal(bounded.status, 'BASELINE_MATCH'); assert.equal(bounded.operationallyAccepted, false);
}));
test('physical catalog: actual missing explicit index is incompatible', () => fixture(db => {
  db.exec('DROP INDEX scopes_ride_identity');
  assert.ok(compareV2PhysicalCatalog(capture(db).observation).differences.includes('SCHEMA_SQL:scopes_ride_identity'));
}));
test('physical catalog: extra non-Guard object is incompatible', () => fixture(db => {
  db.exec('CREATE VIEW unexpected_view AS SELECT 1');
  assert.ok(compareV2PhysicalCatalog(capture(db).observation).differences.includes('UNEXPECTED_OBJECT:unexpected_view'));
}));
test('physical catalog: altered identity header cannot match the retained catalog', () => fixture(db => {
  db.exec('PRAGMA user_version=99');
  assert.ok(compareV2PhysicalCatalog(capture(db).observation).differences.includes('METADATA'));
}));
test('physical catalog: changed FK timing is detected by complete SQL, not PRAGMA alone', () => {
  assert.match(V2_RETAINED_SCHEMA_SQL, /DEFERRABLE INITIALLY DEFERRED/);
  const changed = V2_RETAINED_SCHEMA_SQL.replace('DEFERRABLE INITIALLY DEFERRED', 'NOT DEFERRABLE INITIALLY IMMEDIATE');
  fixture(db => assert.ok(compareV2PhysicalCatalog(capture(db).observation).differences.some(d => d.startsWith('SCHEMA_SQL:'))), changed);
});
test('physical catalog: consumer failure preserves the original fixture and performs owned cleanup', () => {
  const primary = new Error('controlled-consumer-failure');
  assert.throws(() => fixture(() => { throw primary; }), error => error === primary);
});

/** Additional fixture-only witnesses. No operational admission or provider
 * evidence is manufactured by constructing ordinary rows in these private DBs. */
function witnessedFixture<T>(name: string, use: (db: Db, observer: () => Db) => T,
  schema = V2_RETAINED_SCHEMA_SQL): T {
  let opened = 0, closed = 0, prepared = 0, finalized = 0;
  let source = '', scratch = '', originalBefore = '', originalAfter = '';
  let sqliteIdentity: Record<string, Cell> | undefined;
  const observe = (db: Db, path: string) => {
    opened++;
    const nativePrepare = db.prepare.bind(db), nativeClose = db.close.bind(db);
    if (path.endsWith('/original.sqlite')) source = path;
    if (path.endsWith('/scratch.sqlite')) scratch = path;
    db.prepare = sql => {
      const statement = nativePrepare(sql); prepared++;
      let done = false;
      return {
        *iterate() {
          for (const row of statement.iterate()) {
            if (sql === 'SELECT sqlite_version() AS version, sqlite_source_id() AS source') sqliteIdentity = row;
            yield row;
          }
        },
        run: (...values) => statement.run(...values),
        close() { assert.equal(done, false); statement.close(); done = true; finalized++; },
      };
    };
    db.close = () => {
      nativeClose(); closed++;
      if (path === source) originalBefore = digest(source);
      if (path === scratch) originalAfter = digest(source);
    };
  };
  return withInspectionCleanup(() =>
    fixture(db => use(db, () => {
      const observer = new sqlite.Database(assertFixturePath(scratch), { readOnly: true });
      observe(observer, scratch);
      try {
        applyV2ScratchLimits(observer, limits);
        observer.exec('PRAGMA foreign_keys=ON');
        assert.equal(rows(observer, 'PRAGMA foreign_keys', 1)[0].foreign_keys, 1);
        return observer;
      } catch (error) {
        return withInspectionCleanup<Db>(() => { throw error; }, () => observer.close());
      }
    }), schema, observe), () => {
    assert.equal(finalized, prepared, 'ALL_EXPLICIT_FIXTURE_STATEMENTS_CLOSED');
    assert.equal(closed, opened, 'ALL_FIXTURE_CONNECTIONS_CLOSED');
    assert.match(originalBefore, /^[a-f0-9]{64}$/);
    assert.equal(originalAfter, originalBefore, 'ORIGINAL_BYTES_AFTER_SCRATCH_CONNECTION_CLOSE');
    assert.equal(existsSync(dirname(source)), false, 'OWNED_FIXTURE_DIRECTORY_REMOVED');
    console.info('R5_FIXTURE_WITNESS '+JSON.stringify({ name, sqliteIdentity,
      connectionsOpened: opened, connectionsClosed: closed, statementsPrepared: prepared,
      statementsClosed: finalized, originalBefore, originalAfter,
      knownOwnedCleanupVerified: true, operationallyAccepted: false }));
  });
}
function run(db: Db, sql: string, values: Cell[] = []) {
  const statement = db.prepare(sql);
  return withInspectionCleanup(() => statement.run(...values), () => statement.close());
}
function insert(db: Db, table: 'invocations' | 'invocation_evidence', fields: readonly string[], value: Record<string, Cell>) {
  run(db, `INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`,
    fields.map(field => value[field]));
}
function foreignKeysOn(db: Db) {
  assert.equal(rows(db, 'PRAGMA foreign_keys', 1)[0].foreign_keys, 1);
  assert.equal(rows(db, 'PRAGMA defer_foreign_keys', 1)[0].defer_foreign_keys, 0,
    'DO_NOT_GLOBALLY_DEFER_IMMEDIATE_CONSTRAINTS');
}
function namespace(db: Db) {
  db.exec(`INSERT INTO scopes VALUES ('fk-scope','fk-account','fk-ride',1,0);
    INSERT INTO sessions VALUES ('fk-session','fk-scope','OPEN',1,NULL,'fk-ride');
    INSERT INTO streams VALUES ('fk-stream','fk-session',1,'fixture-verifier',0,NULL,
      'OPEN','LIVE',1,NULL,NULL,NULL,NULL)`);
}
/** Minimal initial-admission projection from the retained field order and SQL
 * CHECKs (model.ts initial projection shape). Not a production admission call,
 * a reservation receipt, a fabricated publication or a Guard acceptance oracle. */
function admissionPair() {
  const id = 'raw-invocation:v1:'+JSON.stringify(['physical-fixture', 1]);
  const eventId = 'raw-invocation-event:v1:'+JSON.stringify([id, 1]);
  const invocation: Record<string, Cell> = Object.fromEntries(INVOCATION_FIELDS.map(k => [k, null]));
  Object.assign(invocation, { id, scope_key: 'fk-scope', session_id: 'fk-session', stream_id: 'fk-stream',
    origin: 'COORDINATOR', original_writer_epoch: 1, invocation_no: 1, creation_counter: 1,
    core_admitted: 1, resolution_relationship: 'NONE', disposition: 'AWAITING_CANDIDATE',
    settled: 0, capture_fact: 'PENDING', storage_status: 'PENDING', failure_observed: 0,
    reserve_record: 1, reserve_ride: 1, reserved_payload_bytes: 1, reserved_evidence_events: 0,
    reserved_evidence_bytes: 0, head_event_no: 1, head_event_id: eventId });
  const journal: Record<string, Cell> = Object.fromEntries(JOURNAL_FIELDS.map(k => [k, null]));
  Object.assign(journal, { event_id: eventId, invocation_id: id, event_no: 1,
    event_type: 'INVOCATION_ADMITTED', actor_category: 'CORE_WRITER', scope_key: 'fk-scope',
    session_id: 'fk-session', stream_id: 'fk-stream', original_writer_epoch: 1,
    evidence_kind: 'DURABLE_ADMISSION', comparison_result: 'NOT_PERFORMED',
    granted_evidence_events: 0, granted_evidence_bytes: 0, result_projection: JSON.stringify(invocation) });
  return { invocation, journal };
}
function deferredId(db: Db) {
  const six = V2_FOREIGN_KEYS.filter(f => f.timing === 'DEFERRABLE INITIALLY DEFERRED');
  assert.equal(six.length, 6);
  const target = six.find(f => f.table === 'invocation_evidence' && f.parent === 'invocations')!;
  assert.ok(target);
  assert.deepEqual(target.columns, ['invocation_id','scope_key','session_id','stream_id','original_writer_epoch']);
  assert.equal(target.parentKey, 'invocations_scope_identity');
  const observed = rows(db, 'PRAGMA foreign_key_list(invocation_evidence)', 128);
  const match = observed.find(row => row.table === target.parent && row.from === target.columns[0])!;
  assert.ok(match);
  assert.deepEqual(observed.filter(row => row.id === match.id).sort((a,b) => Number(a.seq)-Number(b.seq))
    .map(row => [row.from,row.to]), target.columns.map((column,n) => [column,target.parentColumns[n]]));
  return match.id;
}
function pendingDeferred(db: Db, id: Cell) {
  const pending = rows(db, 'PRAGMA foreign_key_check', 2);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].table, 'invocation_evidence');
  assert.equal(pending[0].parent, 'invocations');
  assert.equal(pending[0].fkid, id);
  return pending;
}
function counts(db: Db) {
  const row = rows(db, `SELECT (SELECT count(*) FROM invocations) AS invocations,
    (SELECT count(*) FROM invocation_evidence) AS events,
    (SELECT next_namespace FROM meta) AS next_namespace,
    (SELECT next_publication FROM meta) AS next_publication`, 1)[0];
  assert.deepEqual(Object.keys(row).sort(), ['events','invocations','next_namespace','next_publication']);
  // SQLite returns null-prototype rows. Compare exact named scalar values,
  // not their driver-owned container prototype; retain strict value checks.
  return { invocations: row.invocations, events: row.events,
    next_namespace: row.next_namespace, next_publication: row.next_publication };
}
function fkFailure(phase: string, use: () => void) {
  assert.throws(use, error => {
    assert.ok(error instanceof Error);
    assert.equal(Reflect.get(error, 'errcode'), 787, 'SQLITE_CONSTRAINT_FOREIGNKEY_NOT_ARBITRARY_FAILURE');
    assert.match(error.message, /FOREIGN KEY constraint failed/);
    console.info('R5_FK_FAILURE '+JSON.stringify({ phase, errcode: Reflect.get(error, 'errcode'), message: error.message }));
    return true;
  });
}
test('R5 extension: actual deferred Journal/Invocation edge resolves before COMMIT', () =>
  witnessedFixture('deferred-resolves-before-commit', (db, openObserver) => {
    foreignKeysOn(db); namespace(db);
    const id = deferredId(db), pair = admissionPair(), observer = openObserver();
    withInspectionCleanup(() => {
      db.exec('BEGIN IMMEDIATE');
      try {
        insert(db, 'invocation_evidence', JOURNAL_FIELDS, pair.journal);
        const pending = pendingDeferred(db, id);
        assert.deepEqual(counts(observer), { invocations: 0, events: 0, next_namespace: 1, next_publication: 1 });
        insert(db, 'invocations', INVOCATION_FIELDS, pair.invocation);
        assert.deepEqual(rows(db, 'PRAGMA foreign_key_check', 1), []);
        assert.equal(rows(db, 'SELECT row_projection FROM invocations', 1)[0].row_projection, pair.journal.result_projection);
        db.exec('COMMIT');
        console.info('R5_FK_COMMIT '+JSON.stringify({ pendingBeforeParent: pending, committed: counts(observer) }));
      } catch (error) { db.exec('ROLLBACK'); throw error; }
      assert.deepEqual(counts(observer), { invocations: 1, events: 1, next_namespace: 1, next_publication: 1 });
    }, () => observer.close());
  }));
test('R5 extension: unresolved deferred COMMIT fails, rollback isolates effects, exact retry is unique', () =>
  witnessedFixture('deferred-failure-rollback-retry', (db, openObserver) => {
    foreignKeysOn(db); namespace(db);
    const id = deferredId(db), pair = admissionPair(), observer = openObserver();
    withInspectionCleanup(() => {
      const initial = counts(observer);
      db.exec('BEGIN IMMEDIATE');
      insert(db, 'invocation_evidence', JOURNAL_FIELDS, pair.journal);
      pendingDeferred(db, id);
      fkFailure('COMMIT', () => db.exec('COMMIT'));
      pendingDeferred(db, id); // Failed COMMIT leaves an unresolved private transaction, not an accepted state.
      assert.deepEqual(counts(observer), initial);
      db.exec('ROLLBACK');
      assert.deepEqual(rows(db, 'PRAGMA foreign_key_check', 1), []);
      assert.deepEqual(counts(db), initial); assert.deepEqual(counts(observer), initial);
      db.exec('BEGIN IMMEDIATE');
      try {
        insert(db, 'invocation_evidence', JOURNAL_FIELDS, pair.journal);
        insert(db, 'invocations', INVOCATION_FIELDS, pair.invocation);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
      const after = counts(observer);
      assert.deepEqual(after, { invocations: 1, events: 1, next_namespace: 1, next_publication: 1 });
      assert.deepEqual(rows(db, 'PRAGMA foreign_key_check', 1), []);
      console.info('R5_FK_ROLLBACK_RETRY '+JSON.stringify({ initial, after, duplicateEffects: false }));
    }, () => observer.close());
  }));
test('R5 extension: actual immediate Session/Scope edge fails at INSERT, not COMMIT', () =>
  witnessedFixture('immediate-insert-failure', (db, openObserver) => {
    foreignKeysOn(db);
    const spec = V2_FOREIGN_KEYS.find(f => f.table === 'sessions' && f.parent === 'scopes')!;
    assert.equal(spec.timing, 'NOT DEFERRABLE INITIALLY IMMEDIATE');
    assert.equal(spec.parentKey, 'scopes_ride_identity');
    const observer = openObserver();
    withInspectionCleanup(() => {
      db.exec('BEGIN IMMEDIATE');
      fkFailure('INSERT sessions', () => db.exec(
        "INSERT INTO sessions VALUES ('fk-session','fk-scope','OPEN',1,NULL,'fk-ride')"));
      assert.equal(rows(db, 'SELECT count(*) AS n FROM sessions', 1)[0].n, 0);
      assert.equal(rows(observer, 'SELECT count(*) AS n FROM sessions', 1)[0].n, 0);
      assert.deepEqual(rows(db, 'PRAGMA foreign_key_check', 1), []);
      db.exec('ROLLBACK'); namespace(db);
      assert.equal(rows(observer, 'SELECT count(*) AS n FROM sessions', 1)[0].n, 1);
      assert.deepEqual(rows(db, 'PRAGMA foreign_key_check', 1), []);
    }, () => observer.close());
  }));
function replaceOnce(needle: string, replacement: string) {
  assert.equal(V2_RETAINED_SCHEMA_SQL.split(needle).length, 2, 'EXACTLY_ONE_RETAINED_FIXTURE_MUTATION');
  return V2_RETAINED_SCHEMA_SQL.replace(needle, replacement);
}
type Negative = { name: string; schema?: () => string; mutate?: (db: Db) => void;
  differences: string[]; bounded: { projection: number; bit: number } | 'CARDINALITY_REFUSED' };
const scopesPosition = V2_CATALOG_QUERY_SHAPES.tables.findIndex(t => t.name === 'scopes');
const sessionsPosition = V2_CATALOG_QUERY_SHAPES.tables.findIndex(t => t.name === 'sessions');
const negatives: Negative[] = [
  { name: 'changed stored generated expression', schema: () => replaceOnce(
    "comparison_result = 'PURGED' THEN 1 ELSE 0 END", "comparison_result = 'PURGED' THEN 0 ELSE 0 END"),
    differences: ['SCHEMA_SQL:invocation_evidence'], bounded: { projection: 1, bit: A23_DIFFERENCE.SCHEMA_SQL } },
  { name: 'changed CHECK definition', schema: () => replaceOnce(
    'CONSTRAINT sc_revoked CHECK (revoked IN (0, 1))', 'CONSTRAINT sc_revoked CHECK (revoked IN (0, 1, 2))'),
    differences: ['SCHEMA_SQL:scopes'], bounded: { projection: 1, bit: A23_DIFFERENCE.SCHEMA_SQL } },
  { name: 'changed column nullability', schema: () => replaceOnce(
    'account_key TEXT NOT NULL COLLATE BINARY', 'account_key TEXT COLLATE BINARY'),
    differences: ['SCHEMA_SQL:scopes','COLUMN_ATTRIBUTES:scopes'],
    bounded: { projection: 2+3*scopesPosition, bit: A23_DIFFERENCE.COLUMN_ATTRIBUTES } },
  { name: 'changed STRICT column type', schema: () => replaceOnce(
    'account_key TEXT NOT NULL COLLATE BINARY', 'account_key ANY NOT NULL COLLATE BINARY'),
    differences: ['SCHEMA_SQL:scopes','COLUMN_ATTRIBUTES:scopes'],
    bounded: { projection: 2+3*scopesPosition, bit: A23_DIFFERENCE.COLUMN_ATTRIBUTES } },
  { name: 'missing actual composite FK', schema: () => replaceOnce(
    ',\n  CONSTRAINT fk_sessions_scope FOREIGN KEY (scope_key, ride_key) REFERENCES scopes (key, ride_key) ON UPDATE NO ACTION ON DELETE NO ACTION NOT DEFERRABLE INITIALLY IMMEDIATE', ''),
    differences: ['SCHEMA_SQL:sessions','FOREIGN_KEY_ATTRIBUTES:sessions'], bounded: 'CARDINALITY_REFUSED' },
  { name: 'altered actual composite FK action', schema: () => replaceOnce(
    'CONSTRAINT fk_sessions_scope FOREIGN KEY (scope_key, ride_key) REFERENCES scopes (key, ride_key) ON UPDATE NO ACTION ON DELETE NO ACTION',
    'CONSTRAINT fk_sessions_scope FOREIGN KEY (scope_key, ride_key) REFERENCES scopes (key, ride_key) ON UPDATE NO ACTION ON DELETE CASCADE'),
    differences: ['SCHEMA_SQL:sessions','FOREIGN_KEY_ATTRIBUTES:sessions'],
    bounded: { projection: 3+3*sessionsPosition, bit: A23_DIFFERENCE.FOREIGN_KEY_ATTRIBUTES } },
  { name: 'extra actual index', mutate: db => db.exec('CREATE INDEX extra_fixture_index ON scopes(epoch)'),
    differences: ['UNEXPECTED_OBJECT:extra_fixture_index','INDEX_LIST:scopes'], bounded: 'CARDINALITY_REFUSED' },
  { name: 'altered retained index direction', mutate: db => db.exec(
    'DROP INDEX scopes_account; CREATE INDEX scopes_account ON scopes(account_key DESC,key)'),
    differences: ['SCHEMA_SQL:scopes_account','INDEX_XINFO:scopes_account'],
    bounded: { projection: 29+V2_CATALOG_QUERY_SHAPES.indexes.findIndex(i => i.name === 'scopes_account'),
      bit: A23_DIFFERENCE.INDEX_XINFO } },
  { name: 'incompatible application identity header', mutate: db => db.exec('PRAGMA application_id=1'),
    differences: ['METADATA'], bounded: { projection: 84, bit: A23_DIFFERENCE.METADATA } },
  { name: 'absent required catalog metadata', mutate: db => db.exec('DELETE FROM meta'),
    differences: ['METADATA'], bounded: 'CARDINALITY_REFUSED' },
];
for (const entry of negatives) test('R5 extension: '+entry.name, () =>
  witnessedFixture(entry.name, db => {
    entry.mutate?.(db);
    const { projections, observation } = capture(db), physical = compareV2PhysicalCatalog(observation);
    assert.equal(physical.status, 'INCOMPATIBLE'); assert.equal(physical.operationallyAccepted, false);
    for (const expected of entry.differences) assert.ok(physical.differences.includes(expected), expected);
    const bytes = binary(projections), hash = createHash('sha256').update(bytes).digest('hex');
    if (entry.bounded === 'CARDINALITY_REFUSED') {
      assert.throws(() => BoundedV2PhysicalObservation.fromFixture(bytes, hash, 262144), /A23_BINARY_HEADER/);
      console.info('R5_CATALOG_REJECTION '+JSON.stringify({ name: entry.name,
        structural: physical.differences, boundedAcquisition: 'A23_BINARY_HEADER' }));
    } else {
      const bounded = compareBoundedV2(BoundedV2PhysicalObservation.fromFixture(bytes, hash, 262144), 'U2_PRE_ENFORCEMENT');
      assert.equal(bounded.status, 'INCOMPATIBLE'); assert.equal(bounded.operationallyAccepted, false);
      const bit = Number.parseInt(bounded.differenceBitsHex.slice(entry.bounded.projection*4, entry.bounded.projection*4+4),16);
      assert.equal(bit & entry.bounded.bit, entry.bounded.bit);
      console.info('R5_CATALOG_REJECTION '+JSON.stringify({ name: entry.name,
        structural: physical.differences, boundedDifferenceBitsHex: bounded.differenceBitsHex }));
    }
  }, entry.schema?.()));
test('R5 extension: escaping consumer failure still closes all handles and preserves the original', () => {
  const primary = new Error('r5-controlled-failure');
  assert.throws(() => witnessedFixture('escaping-consumer-failure', db => {
    rows(db, 'SELECT 1 AS fixture_only', 1); throw primary;
  }), error => error === primary);
});
