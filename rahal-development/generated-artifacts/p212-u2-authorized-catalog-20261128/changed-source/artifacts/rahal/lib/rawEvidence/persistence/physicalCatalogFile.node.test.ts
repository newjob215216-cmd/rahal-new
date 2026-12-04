/**
 * Maintained, file-backed U2 fixture suite. NOT trusted Inspector acceptance.
 * Run only after independent approved executable/support identity verification,
 * with scripts/p212/sqlite-isolation.mjs and a unique private fixture root.
 * Never use this suite as a runtime pin verifier or a qualification issuer.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, constants, lstatSync, mkdtempSync, readFileSync,
  readdirSync, realpathSync, rmdirSync, statSync, unlinkSync } from 'node:fs';
import { join, sep } from 'node:path';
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
  V2_CONNECTION_PROFILE, V2_SQLITE_LIMIT_NAMES, applyV2ScratchLimits,
  compareV2PhysicalCatalog } = await import('./sqlite.node.ts');
const { A24_SQL_LIMITS } = await import('./inspectionEnvelopeA24.node.ts');
const { BoundedV2PhysicalObservation } = await import('./boundedObservation.node.ts');
const { compareBoundedV2 } = await import('./boundedComparator.node.ts');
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
function fixture<T>(use: (db: Db, source: string) => T, schema = V2_RETAINED_SCHEMA_SQL): T {
  const directory = mkdtempSync(join(root!, 'physical-catalog-'));
  assert.ok(directory.startsWith(root! + sep) && realpathSync(directory) === directory);
  const source = join(directory, 'original.sqlite'), scratch = join(directory, 'scratch.sqlite');
  let checkpointBytes = 0;
  const allowed = new Set(['original.sqlite', 'original.sqlite-wal', 'original.sqlite-shm',
    'scratch.sqlite', 'scratch.sqlite-wal', 'scratch.sqlite-shm']);
  return withInspectionCleanup(() => {
    const db = new sqlite.Database(assertFixturePath(source));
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
