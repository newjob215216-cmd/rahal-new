import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, closeSync, constants, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import * as sqlite from 'node:sqlite';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import {
  SqliteStore, V2_COLUMNS, V2_APPENDED_DECLARATIONS, V2_METADATA, V2_CONNECTION_PROFILE, V2_INDEXES, V2_AUTOINDEXES,
  V2_FOREIGN_KEYS, V2_UNRESOLVED, comparePreparedV2Catalog, requireV2OpeningPrerequisites,
  v2OpeningDisposition, prepareV2Inspection, type V2CatalogObservation,
  V2_U1_CHECKS, V2_INHERITED_CHECKS, V2_DECLARATIONS, V2_TABLE_SQL, V2_INDEX_SQL, V2_RETAINED_SCHEMA_SQL,
  V2_EXPECTED_PHYSICAL_CATALOG, V2_CATALOG_QUERY_SHAPES, V2_SCRATCH_PROTOCOL, inspectPrivateV2Catalog,
  V2_CATALOG_SQL_PLAN, V2_CATALOG_SOURCE_FLOORS, V2_SQLITE_LIMIT_NAMES, planV2CatalogRowStep,
  verifyV2SqliteLimits, v2SchemaStorageEnvelope, type V2SqliteLimits,
  compareV2PhysicalCatalog, catalogSqlTokens, type PrivateCatalogReader, type V2PhysicalObservation,
  V2_U2_CATALOG_CARDINALITY,
  applyV2ScratchLimits, checkV2U2CatalogLogicalPreflight, configureV2ScratchPragmas, measureV2ScratchCatalogLogical,
  readV2InspectionFileIdentities, verifyV2InspectionFileContinuity, verifyV2ScratchPageEnvelope,
  v2ScratchConnectionOptions, withV2ScratchDirectory,
} from './sqlite.node.ts';
import { INVOCATION_FIELDS, JOURNAL_FIELDS, PERMIT_FIELDS, inspectionOutputAccounting } from './model.ts';
import { Authority, Namespaces } from './namespace.ts';
import { Repository } from './repository.ts';
import { Recovery } from './recovery.ts';
import { validateCaptureEvent, captureEventIdentity, createRawObservation, observationIdentity } from '../contracts.ts';
import { encodeRawValue } from '../serialization.ts';
import type { Envelope, InspectionMeasurements, Policy, Writer } from './model.ts';
import { synchronousTransaction, type Binding, type Observer } from './store.ts';
import { probeV2HeapFixture } from './inspectionSupervisor.node.ts';

/** PROPOSED, NOT OWNER-APPROVED qualification values. Never imported by production code.
 * Shared test utilities live in this approved test file to preserve the exact 17-file scope.
 * Scratch lifetime: one test; finally cleanup, except kill scenarios cleaned by the parent.
 */
export const proposedPolicy: Policy = {
  raw: { maxDepth: 32, maxNodes: 10000, maxEncodedObservationBytes: 100000, maxArrayLength: 1000, maxObjectEntries: 1000 },
  parser: { maxBytes: 100000, maxDepth: 128, maxTokens: 50000, maxContainerEntries: 2000, maxStringCodeUnits: 50000 },
  maxActiveSessions: 32, maxStreamsPerSession: 16, maxStreams: 256,
  maxCoordinatorInFlight: 8, maxPendingOperations: 8, maxPendingBytes: 800000,
  maxPreparedRecords: 256, maxPreparedBytes: 8000000,
  maxPublishedRecords: 1024, maxPublishedBytes: 16000000,
  maxSessionRecords: 512, maxSessionBytes: 12000000,
  maxAccountRecords: 1024, maxAccountBytes: 16000000,
  maxRepositoryRecords: 1024, maxRepositoryBytes: 16000000,
  recoveryPageSize: 2, maxRecoveryConcurrency: 1,
  operationBudgetMs: 5000, drainBudgetMs: 1000, recoveryBudgetMs: 10000,
  maxMetadataRows: 2048, maxWalBytes: 33554432, maxDatabaseBytes: 67108864,
  maxInspectionSnapshotBytes: 1024, maxInspectionScratchBytes: 2048,
  maxInspectionSnapshots: 1, maxInspectionProcesses: 1,
  maxInspectionOutputBytes: 1024, maxInspectionBufferBytes: 128,
  inspectionCopyChunkBytes: 64, inspectionScratchAllowanceBytes: 256,
  inspectionLockWaitMs: 10, inspectionBudgetMs: 100, inspectionLeaseBudgetMs: 200,
};

const scratchLimits = {
  length: 262144, sqlLength: 65536, column: V2_CATALOG_SOURCE_FLOORS.column,
  exprDepth: 1000, compoundSelect: 500, vdbeOp: 250000000, functionArg: 1000,
  attach: 0, likePatternLength: 50000, variableNumber: 32766, triggerDepth: 1000,
} satisfies V2SqliteLimits;
const scratchPolicy = { ...proposedPolicy, maxInspectionScratchBytes: 2 ** 20, maxInspectionOutputBytes: 2 ** 20 };

test('u2-a13: native backup of isolated uncheckpointed WAL and scratch-only scalar preflight', async t => {
  type Native = Parameters<typeof configureV2ScratchPragmas>[0] & { close(): void };
  const { Database, backup } = sqlite as unknown as {
    Database: new (path: string, options?: object) => Native;
    backup(source: Native, dest: string): Promise<number>;
  };
  const root = mkdtempSync(join(tmpdir(), 'rahal-a13-source-'));
  const main = join(root, 'source.sqlite');
  const writer = new Database(main);
  const scalar = (db: Native, sql: string) => {
    const stmt = db.prepare(sql);
    try { return stmt.get(); } finally { stmt.close(); }
  };
  try {
    writer.exec(`PRAGMA page_size=4096; PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0;
      ${V2_RETAINED_SCHEMA_SQL}
      PRAGMA application_id=${V2_METADATA.application_id}; PRAGMA user_version=2;
      INSERT INTO meta VALUES(1,2,'RAHAL_RAW_EVIDENCE_SQLITE_V2','uncheckpointed',1,1,'{}');`);
    const before = readV2InspectionFileIdentities(main);
    assert.ok(before.wal && before.wal.bytes > 0 && before.shm && before.shm.bytes > 0);
    // Keep the fixture reader's WAL read transaction active for the comparison.
    // This is test isolation, NOT a production lease or general source guarantee.
    const source = new Database(main, v2ScratchConnectionOptions(scratchPolicy));
    try {
      source.exec('BEGIN');
      scalar(source, 'PRAGMA schema_version');
      const captured = readV2InspectionFileIdentities(main);
      const digests = () => ['', '-wal', '-shm'].map(suffix => createHash('sha256').update(readFileSync(main + suffix)).digest('hex'));
      const hashes = digests();
      await withV2ScratchDirectory(async destination => {
        const pages = await backup(source, destination);
        chmodSync(destination, 0o600);
        const image = readV2InspectionFileIdentities(destination);
        const envelope = verifyV2ScratchPageEnvelope(scratchPolicy, image, pages, 4096);
        assert.equal(envelope.logicalFileBytes, pages * 4096);
        assert.ok(before.main.bytes < BigInt(envelope.logicalFileBytes));
        assert.deepEqual(verifyV2ScratchPageEnvelope({ ...scratchPolicy, maxInspectionScratchBytes: pages * 4096 },
          image, pages, 4096), envelope);
        assert.throws(() => verifyV2ScratchPageEnvelope({ ...scratchPolicy, maxInspectionScratchBytes: pages * 4096 - 1 },
          image, pages, 4096), /INSPECTION_SCRATCH_LIMIT/);
        const db = new Database(destination, v2ScratchConnectionOptions(scratchPolicy));
        try {
          const readbacks = configureV2ScratchPragmas(db, scratchPolicy);
          assert.deepEqual(readbacks,
            { ...V2_CONNECTION_PROFILE, busy_timeout: scratchPolicy.inspectionLockWaitMs });
          const limitReadbacks = applyV2ScratchLimits(db, scratchLimits);
          assert.equal(scalar(db, 'PRAGMA page_count')?.page_count, BigInt(pages));
          assert.equal(scalar(db, 'SELECT incarnation FROM meta')?.incarnation, 'uncheckpointed');
          assert.throws(() => db.exec('CREATE TABLE write_probe(x)'), /readonly/i);
          assert.throws(() => scalar(db, 'SELECT "not_a_column"'), /no such column/i);
          const measured = measureV2ScratchCatalogLogical(db, scratchLimits);
          const actual = measured.slice(1); // exclude trusted_schema control
          assert.deepEqual([actual.reduce((n, row) => n + row.rows, 0),
            actual.reduce((n, row) => n + row.rows * row.columns, 0)], [655, 4225]);
          const logical = checkV2U2CatalogLogicalPreflight(scratchPolicy, measured, scratchLimits);
          t.diagnostic(JSON.stringify({ envelope, readbacks, limitReadbacks, logical,
            scalarQueries: measured.length, schemaRows: measured[1].rows,
            maximumFieldBytes: Math.max(...measured.map(m => m.maxFieldBytes)) }));
          assert.ok(logical.outputLogicalBytes > 0);
          assert.equal(logical.nativeMaterialization, 'REFUSED');
          assert.throws(() => inspectPrivateV2Catalog(db as unknown as PrivateCatalogReader), /OUTPUT_MEASUREMENT_UNRESOLVED/);
          assert.equal(checkV2U2CatalogLogicalPreflight({ ...scratchPolicy, maxInspectionOutputBytes: logical.outputLogicalBytes },
            measured, scratchLimits).outputLogicalBytes, logical.outputLogicalBytes);
          assert.throws(() => checkV2U2CatalogLogicalPreflight({ ...scratchPolicy, maxInspectionOutputBytes: logical.outputLogicalBytes - 1 },
            measured, scratchLimits), /INSPECTION_OUTPUT_LIMIT/);
        } finally { db.close(); }
      }, root);
      verifyV2InspectionFileContinuity(captured, readV2InspectionFileIdentities(main));
      assert.deepEqual(digests(), hashes);
      await assert.rejects(withV2ScratchDirectory(async dest => {
        mkdirSync(dest);
        await backup(source, dest);
      }, root));
      assert.deepEqual(readdirSync(root).sort(), ['source.sqlite', 'source.sqlite-shm', 'source.sqlite-wal']);
      assert.deepEqual(digests(), hashes);
    } finally { source.close(); }
  } finally { try { writer.close(); } finally { rmSync(root, { recursive: true, force: true }); } }
});

test('u2-a13: aliased or replaced files refuse; scratch cleanup never adopts a replacement directory', async () => {
  const root = mkdtempSync(join(tmpdir(), 'rahal-a13-identity-'));
  try {
    const main = join(root, 'main');
    for (const suffix of ['', '-wal', '-shm']) writeFileSync(main + suffix, 'fixture');
    const before = readV2InspectionFileIdentities(main);
    writeFileSync(`${main}-journal`, 'fixture');
    assert.throws(() => readV2InspectionFileIdentities(main), /ROLLBACK_JOURNAL_PRESENT/);
    rmSync(`${main}-journal`);
    for (const suffix of ['', '-wal', '-shm']) {
      renameSync(main + suffix, `${main + suffix}.original`);
      symlinkSync(`${main + suffix}.original`, main + suffix);
      assert.throws(() => readV2InspectionFileIdentities(main), /NOT_PRIVATE_REGULAR/);
      rmSync(main + suffix);
      writeFileSync(main + suffix, 'fixture');
      const after = readV2InspectionFileIdentities(main);
      assert.notEqual(after[suffix === '' ? 'main' : suffix === '-wal' ? 'wal' : 'shm']?.ino,
        before[suffix === '' ? 'main' : suffix === '-wal' ? 'wal' : 'shm']?.ino);
      assert.throws(() => verifyV2InspectionFileContinuity(before, after), /FILE_CHANGED/);
    }
    await assert.rejects(withV2ScratchDirectory(async () => { throw new Error('query failed'); }, root), /query failed/);
    assert.ok(readdirSync(root).every(name => !name.startsWith('rahal-v2-inspect-')));
    await assert.rejects(withV2ScratchDirectory(async () => assert.fail('must not enter'), main), /ENOTDIR/);
    let moved = '', replacement = '';
    await assert.rejects(withV2ScratchDirectory(async path => {
      replacement = dirname(path);
      moved = `${replacement}.moved`;
      renameSync(replacement, moved);
      mkdirSync(replacement);
      throw new Error('fixture acquisition failed');
    }, root), (error: unknown) => error instanceof AggregateError
      && error.message === 'V2_SCRATCH_CLEANUP_FAILED'
      && error.errors.some(e => String(e).includes('V2_SCRATCH_DIRECTORY_CHANGED')));
    assert.ok(existsSync(moved) && existsSync(replacement));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('u2-a13: all PRAGMA/limit mismatches and logical bounds refuse before full materialization', () => {
  for (const setting of Object.keys(V2_CONNECTION_PROFILE)) {
    let closed = 0;
    const wrong = { exec() {}, limits: {}, prepare(sql: string) {
      const key = sql.replace('PRAGMA ', '');
      return { get: () => ({ [key === 'busy_timeout' ? 'timeout' : key]: key === setting ? null :
        key === 'busy_timeout' ? proposedPolicy.inspectionLockWaitMs : V2_CONNECTION_PROFILE[key as keyof typeof V2_CONNECTION_PROFILE] }),
      close() { closed++; } };
    } };
    assert.throws(() => configureV2ScratchPragmas(wrong, proposedPolicy), new RegExp(`PROFILE_MISMATCH:${setting}`));
    assert.ok(closed > 0);
  }
  for (const key of V2_SQLITE_LIMIT_NAMES) {
    const limits = { ...scratchLimits };
    Object.defineProperty(limits, key, { set() {}, get() { return scratchLimits[key] + 1; } });
    assert.throws(() => applyV2ScratchLimits({ limits }, scratchLimits), /CATALOG_LIMIT_READBACK_MISMATCH/);
  }
  const measured = V2_CATALOG_SQL_PLAN.map(q => ({
    columns: q.columns, rows: q.expectedRows ?? V2_CATALOG_QUERY_SHAPES.schema.knownRows, maxFieldBytes: 0, logicalBytes: 0,
  }));
  const boundary = { ...scratchLimits, length: 1024 };
  measured[1] = { ...measured[1], maxFieldBytes: 1024, logicalBytes: 1024 };
  assert.equal(checkV2U2CatalogLogicalPreflight(proposedPolicy, measured, boundary).outputLogicalBytes, 1024);
  assert.throws(() => checkV2U2CatalogLogicalPreflight(proposedPolicy, measured.slice(1), boundary), /MEASUREMENTS_INCOMPLETE/);
  measured[1] = { ...measured[1], maxFieldBytes: 1025, logicalBytes: 1025 };
  assert.throws(() => checkV2U2CatalogLogicalPreflight(proposedPolicy, measured, boundary), /FIELD_LIMIT/);
  measured[1] = { ...measured[1], maxFieldBytes: 0, logicalBytes: Number.MAX_SAFE_INTEGER };
  measured[0] = { ...measured[0], logicalBytes: 1 };
  assert.throws(() => checkV2U2CatalogLogicalPreflight(proposedPolicy, measured, boundary), /OUTPUT_SIZE_OVERFLOW/);
});

test('u2-a14: one extra native catalog row refuses before the field pass; missing rows and failed conversions clean up', async () => {
  type Native = Parameters<typeof configureV2ScratchPragmas>[0] & { close(): void };
  const { Database } = sqlite as unknown as { Database: new (path: string) => Native };
  assert.deepEqual(V2_U2_CATALOG_CARDINALITY, {
    schema: 63, tableXinfo: 174, foreignKeyList: 155, indexList: 54, indexXinfo: 206,
    metadataAndIdentity: 3, observationRows: 655, observationCells: 4225, controlRows: 1, controlCells: 1,
  });
  let directory = '';
  await assert.rejects(withV2ScratchDirectory(async destination => {
    directory = dirname(destination);
    const db = new Database(destination);
    try {
      db.exec(`PRAGMA journal_mode=WAL; ${V2_RETAINED_SCHEMA_SQL}
        INSERT INTO meta VALUES(1,2,'RAHAL_RAW_EVIDENCE_SQLITE_V2','fixture',1,1,'{}');`);
      configureV2ScratchPragmas(db, scratchPolicy);
      applyV2ScratchLimits(db, scratchLimits);
      let fieldQueries = 0;
      let opened = 0, closed = 0;
      const reader = { limits: db.limits, prepare(sql: string) {
        if (sql.startsWith('WITH projected')) fieldQueries++;
        opened++;
        const stmt = db.prepare(sql);
        return { get: () => stmt.get(), close() { stmt.close(); closed++; } };
      } };
      db.exec('CREATE TABLE extra(x)');
      assert.throws(() => measureV2ScratchCatalogLogical(reader, scratchLimits), /CATALOG_QUERY_ROW_OVERFLOW/);
      assert.equal(fieldQueries, 0);
      assert.equal(opened, closed);
      db.exec('DROP TABLE extra; DELETE FROM meta');
      assert.throws(() => measureV2ScratchCatalogLogical(reader, scratchLimits), /CATALOG_QUERY_INCOMPLETE/);
      assert.equal(fieldQueries, 0);
      assert.equal(opened, closed);
      db.exec("INSERT INTO meta VALUES(1,2,'RAHAL_RAW_EVIDENCE_SQLITE_V2','fixture',1,1,'{}')");
      const wrong = { ...reader, prepare(sql: string) {
        const stmt = reader.prepare(sql);
        return { get: () => sql.startsWith('WITH projected') ? { rows: 'not-a-count', widest: 0, bytes: 0, invalid: 0 } : stmt.get(),
          close: stmt.close };
      } };
      assert.throws(() => measureV2ScratchCatalogLogical(wrong, scratchLimits), /CATALOG_MEASUREMENT_INVALID/);
      assert.equal(fieldQueries, 1);
      assert.equal(opened, closed);
      const conversion = { ...reader, prepare(sql: string) {
        return reader.prepare(sql.startsWith('WITH projected') ? 'SELECT 9007199254740992 AS rows' : sql);
      } };
      assert.throws(() => measureV2ScratchCatalogLogical(conversion, scratchLimits), /too large|out of range/i);
      assert.equal(opened, closed);
      assert.throws(() => inspectPrivateV2Catalog({ get prepare(): PrivateCatalogReader['prepare'] {
        throw new Error('refusal must precede preparation or native conversion');
      } }), /OUTPUT_MEASUREMENT_UNRESOLVED/);
      // The stage comparator has an independent malformed-observation refusal.
      compareV2PhysicalCatalog({ schema: [] });
    } finally { db.close(); }
  }), /MALFORMED_PHYSICAL_CATALOG/);
  assert.ok(directory && !existsSync(directory));
});

test('u2-a14: file-backed engine limit maxima and one-over refusals use bounded scalar outputs', async () => {
  type Native = Parameters<typeof configureV2ScratchPragmas>[0] & { close(): void };
  const { Database } = sqlite as unknown as { Database: new (path: string) => Native };
  await withV2ScratchDirectory(async path => {
    const db = new Database(path);
    const configured = { ...scratchLimits, length: 128, sqlLength: 256, variableNumber: 1 };
    try {
      applyV2ScratchLimits(db, configured);
      const run = (sql: string) => {
        const stmt = db.prepare(sql);
        try { return stmt.get(); } finally { stmt.close(); }
      };
      assert.equal(run('SELECT length(zeroblob(128)) AS bytes')?.bytes, 128);
      assert.throws(() => run('SELECT length(zeroblob(129)) AS bytes'), /string or blob too big/i);
      const sql = `SELECT 1 AS x /*${'x'.repeat(256 - 'SELECT 1 AS x /**/'.length)}*/`;
      assert.equal(Buffer.byteLength(sql), configured.sqlLength);
      assert.equal(run(sql)?.x, 1);
      assert.throws(() => run(sql.replace('*/', 'x*/')), /string or blob too big/i);
      const columns = (count: number) => `SELECT ${Array(count).fill('1').join(',')}`;
      db.prepare(columns(configured.column)).close();
      assert.throws(() => db.prepare(columns(configured.column + 1)), /too many columns/i);
      db.prepare('SELECT ?1').close();
      assert.throws(() => db.prepare('SELECT ?2'), /variable number/i);
    } finally { db.close(); }
  });
});

test('u2-a14: budget reservation refuses overlapping extension before use and latches nested refusal', () => {
  const accounting = inspectionOutputAccounting(proposedPolicy);
  const cap = proposedPolicy.maxInspectionBufferBytes;
  assert.equal(accounting.withBuffer(cap, () => 'exact'), 'exact');
  assert.throws(() => accounting.withBuffer(cap, () => {
    assert.throws(() => accounting.withBuffer(1, () => assert.fail('extension cannot start')), /BUFFER_LIMIT/);
    return 'swallowed refusal cannot return a result';
  }), /INSPECTION_OUTPUT_REFUSED/);
  assert.equal(accounting.status().bufferBytes, 0);
  assert.throws(() => accounting.withBuffer(1, () => assert.fail('refusal must stay latched')), /INSPECTION_OUTPUT_REFUSED/);
});
test('u2-a15: exact hard heap readback does not enforce on the pinned native build', async t => {
  const receipt = await probeV2HeapFixture({ ...scratchPolicy, maxInspectionBufferBytes: 1024,
    inspectionCopyChunkBytes: 1024, inspectionBudgetMs: 5000, inspectionLeaseBudgetMs: 5000 }, 1_048_576);
  t.diagnostic(JSON.stringify(receipt));
  assert.equal(receipt.memoryAccountingDefault, 'disabled');
  assert.equal(receipt.overflow, 'ALLOCATED_ABOVE_LIMIT');
  assert.equal(receipt.admission, 'REFUSED');
});

test('u2-a15: scalar preflight rejects BLOB, REAL and unsafe integer without converting them to JS', async () => {
  type Native = Parameters<typeof configureV2ScratchPragmas>[0] & { close(): void };
  const { Database } = sqlite as unknown as { Database: new (path: string) => Native };
  await withV2ScratchDirectory(async path => {
    const db = new Database(path);
    try {
      db.exec(`PRAGMA journal_mode=WAL; ${V2_RETAINED_SCHEMA_SQL}
        DROP TABLE meta; CREATE TABLE meta(${V2_COLUMNS.meta.join(',')});
        INSERT INTO meta VALUES(1,2,'RAHAL_RAW_EVIDENCE_SQLITE_V2','fixture',1,1,'{}');`);
      configureV2ScratchPragmas(db, scratchPolicy);
      applyV2ScratchLimits(db, scratchLimits);
      measureV2ScratchCatalogLogical(db, scratchLimits); // same count and safe classes
      for (const invalid of ["x'AB'", '1.5', '9007199254740992', '-9007199254740992']) {
        db.exec(`UPDATE meta SET policy=${invalid}; BEGIN`);
        try { assert.throws(() => measureV2ScratchCatalogLogical(db, scratchLimits), /V2_CATALOG_UNSUPPORTED_CELL/); }
        finally { db.exec('ROLLBACK'); }
      }
    } finally { db.close(); }
  });
});

test('u2-a15: authorizer sees trigger origin and does not protect a second connection', async () => {
  type Statement = { get(): Record<string, number>; run(...args: number[]): unknown; close(): void };
  type Action = [number, string | null, string | null, string | null, string | null];
  type Connection = { exec(sql: string): void; close(): void; prepare(sql: string): Statement;
    setAuthorizer(cb: (...args: Action) => number): void };
  const { Database, constants: c } = sqlite as unknown as {
    Database: new (path: string) => Connection; constants: Record<string, number>;
  };
  await withV2ScratchDirectory(async path => {
    const db = new Database(path);
    try {
      db.exec(`PRAGMA trusted_schema=OFF;
        CREATE TABLE journal(n INTEGER); CREATE TABLE ledger(n INTEGER);
        CREATE TRIGGER apply_fixture AFTER INSERT ON journal BEGIN INSERT INTO ledger VALUES(NEW.n); END;`);
      let fixtureOperation = false;
      let triggerSeen = false;
      db.setAuthorizer((action, table, column, schema, origin) => {
        if (!fixtureOperation || schema !== 'main') return c.SQLITE_DENY;
        if (action === c.SQLITE_INSERT && table === 'journal' && column === null && origin === null) return c.SQLITE_OK;
        if (action === c.SQLITE_INSERT && table === 'ledger' && column === null && origin === 'apply_fixture') {
          triggerSeen = true;
          return c.SQLITE_OK;
        }
        if (action === c.SQLITE_READ && table === 'journal' && column === 'n' && origin === 'apply_fixture') return c.SQLITE_OK;
        return c.SQLITE_DENY;
      });
      const direct = () => db.exec('INSERT INTO ledger VALUES(2)');
      const event = () => {
        const stmt = db.prepare('INSERT INTO journal VALUES(?)');
        try { stmt.run(1); } finally { stmt.close(); }
      };
      assert.throws(event, /not authorized/i);
      fixtureOperation = true; // fixture switch, emphatically not Core authority
      try { assert.throws(direct, /not authorized/i); event(); } finally { fixtureOperation = false; }
      assert.equal(triggerSeen, true);
      assert.throws(event, /not authorized/i);
      assert.throws(direct, /not authorized/i);
      const separate = new Database(path);
      try {
        separate.exec('INSERT INTO ledger VALUES(2)');
        const stmt = separate.prepare('SELECT count(*) AS n FROM ledger');
        try { assert.equal(stmt.get().n, 2); } finally { stmt.close(); }
      } finally { separate.close(); }
    } finally { db.close(); }
  });
});
test('pure: SQLite inspection preflight validates logical requirements but never permits opening', () => {
  // Explicit test data, not captured files, a provider, native qualification or capacity.
  const measured: InspectionMeasurements = { main: { presence: 'present', logicalBytes: 100 },
    wal: { presence: 'present', logicalBytes: 20 }, shm: { presence: 'present', logicalBytes: 10 } };
  const before = JSON.stringify({ policy: proposedPolicy, measured });
  const result = prepareV2Inspection(proposedPolicy, measured);
  assert.equal(result.requirements.snapshotBytes, 130);
  assert.equal(result.requirements.requiredScratchBytes, 130 + proposedPolicy.inspectionScratchAllowanceBytes);
  assert.equal(result.requirements.capacityStatus, 'NOT_RESERVED');
  assert.deepEqual(result.opening, v2OpeningDisposition());
  assert.equal(result.opening.writable, false);
  assert.ok(Object.isFrozen(result) && Object.isFrozen(result.requirements));
  assert.equal(JSON.stringify({ policy: proposedPolicy, measured }), before);
  assert.throws(() => requireV2OpeningPrerequisites(proposedPolicy, measured),
    /V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED/);
  assert.throws(() => requireV2OpeningPrerequisites(), /V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED/);
});
test('pure: SQLite opening refusal path checks supplied Policy and measurements before rejecting handoff', () => {
  const measured: InspectionMeasurements = { main: { presence: 'present', logicalBytes: 1 },
    wal: { presence: 'absent' }, shm: { presence: 'absent' } };
  assert.throws(() => requireV2OpeningPrerequisites({ ...proposedPolicy, maxInspectionProcesses: 0 }, measured),
    /INVALID_POLICY/);
  assert.throws(() => requireV2OpeningPrerequisites(undefined, measured), /EXPLICIT_POLICY_REQUIRED/);
  assert.throws(() => requireV2OpeningPrerequisites(proposedPolicy), /INCOMPLETE_INSPECTION_MEASUREMENTS/);
  assert.throws(() => requireV2OpeningPrerequisites(proposedPolicy,
    { ...measured, shm: { presence: 'unobserved' } }), /INCOMPLETE_INSPECTION_MEASUREMENTS/);
  assert.throws(() => requireV2OpeningPrerequisites({ ...proposedPolicy,
    maxInspectionSnapshotBytes: Number.MAX_SAFE_INTEGER, maxInspectionScratchBytes: Number.MAX_SAFE_INTEGER }, {
    ...measured, main: { presence: 'present', logicalBytes: Number.MAX_SAFE_INTEGER },
  }), /OVERFLOW/);
  assert.equal(prepareV2Inspection(proposedPolicy, measured).requirements.capacityStatus, 'NOT_RESERVED');
});
export const scope = { ownerAccountId: 'synthetic-account', motorcycleId: 'synthetic-bike', rideId: 'synthetic-ride', scopeFenceId: 'fence-1' };
export const descriptor = {
  source: { modality: 'GPS', metric: 'POSITION', adapterId: 'synthetic', adapterVersion: '1', channel: 'WEB_GEOLOCATION' },
  sourceReference: 'synthetic:fixture', acquisitionMethod: 'SYNTHETIC_RAW_CALLBACK',
  timestamp: { sourcePath: ['timestamp'], clockDomain: 'UNIX_EPOCH', unit: 'MILLISECONDS' },
  latitudePath: ['coords', 'latitude'], longitudePath: ['coords', 'longitude'],
  coordinateFrame: 'WGS84_GEODETIC_LAT_LON',
  units: { position: 'WGS84_DEGREES', accuracy: 'METERS', speed: 'METERS_PER_SECOND', heading: 'DEGREES_CLOCKWISE_FROM_NORTH' },
} as const;
export function fixture(patch: Partial<Policy> = {}, observer?: Observer) {
  const dir = mkdtempSync(join(tmpdir(), 'rahal-p3-'));
  const path = join(dir, 'evidence.sqlite'), policy = { ...proposedPolicy, ...patch };
  const store = new SqliteStore(path, policy, observer);
  const authority = new Authority(store), namespaces = new Namespaces(authority), repo = new Repository(namespaces);
  const access = authority.grant(scope, ['WRITE', 'READ', 'RECOVER', 'FINALIZE', 'PURGE']);
  const session = namespaces.allocateSession(access), writer = namespaces.openStream(access, session);
  return { dir, path, policy, store, authority, namespaces, repo, access, session, writer, recovery: new Recovery(repo),
    cleanup() { store.close(); rmSync(dir, { recursive: true, force: true }); } };
}
export function event(writer: Writer, sequence = 1, name: 'CAPTURE_FAILED' | 'SESSION_STARTED' = 'CAPTURE_FAILED') {
  return validateCaptureEvent({
    schemaVersion: 1, serialization: 'RAHAL_RAW_VALUE_V1', kind: 'CAPTURE_EVENT',
    ...writer.lease, sequence, eventId: captureEventIdentity(writer.lease.acquisitionSessionId, writer.lease.streamId, sequence),
    receivedAt: { source: 'INJECTED_RECEIPT_CLOCK', clockDomain: 'UNIX_EPOCH', unit: 'MILLISECONDS', value: 1700000001000 },
    capabilitySnapshot: { permission: 'UNKNOWN', capability: 'UNKNOWN', availability: 'UNKNOWN' },
    captureDiagnostics: [], event: name,
  }, proposedPolicy.raw);
}
export function observation(writer: Writer, payload: unknown = { timestamp: 1700000000000, coords: { latitude: 24, longitude: 46 } }, sequence = 1) {
  return createRawObservation({
    schemaVersion: 1, serialization: 'RAHAL_RAW_VALUE_V1', kind: 'GPS_POSITION_CALLBACK',
    ...writer.lease, sequence, observationId: observationIdentity(writer.lease.acquisitionSessionId, writer.lease.streamId, sequence),
    source: descriptor.source, originalPayload: encodeRawValue(payload, proposedPolicy.raw),
    sourceTimestamp: { sourcePath: ['timestamp'], presence: 'PRESENT', clockDomain: 'UNIX_EPOCH', unit: 'MILLISECONDS' },
    units: descriptor.units, coordinateFrame: descriptor.coordinateFrame,
    acquisitionProvenance: { sourceReference: null, acquisitionMethod: null },
    capabilitySnapshot: { permission: 'UNKNOWN', capability: 'UNKNOWN', availability: 'UNKNOWN' }, captureDiagnostics: [],
  }, () => 1700000001000, proposedPolicy.raw);
}
export function id(record: Envelope) { return record.kind === 'CAPTURE_EVENT' ? record.eventId : record.observationId; }

// Importing helpers does not register this file's tests in other test processes.
if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  // Exact C2 archive member RAHAL_P2_12_DDL_Continuation_2_Original.md:
  // 250–274 and 410–502. CHECKs inside CREATE TABLE permits, not triggers.
  const c2PermitState = `CONSTRAINT t_permits_state CHECK (state IN ('RESERVED', 'BOUND', 'PREPARED', 'PUBLISHED', 'REFUSED', 'KNOWN_FAILURE', 'INTERRUPTED_UNKNOWN', 'UNRESOLVED', 'QUARANTINED'))`;
  const c2PermitStatePhase = `CONSTRAINT t_permits_state_phase CHECK (((state = 'RESERVED' AND last_confirmed_phase = 'RESERVED' AND failure_kind IS NULL) OR (state = 'BOUND' AND last_confirmed_phase = 'BOUND' AND failure_kind IS NULL) OR (state = 'PREPARED' AND last_confirmed_phase = 'PREPARED') OR (state = 'PUBLISHED' AND last_confirmed_phase = 'PUBLISHED') OR (state = 'REFUSED' AND last_confirmed_phase = 'RESERVED' AND failure_kind IS NULL) OR (state = 'KNOWN_FAILURE' AND ((failure_kind = 'CONSTRUCTION_NO_CANDIDATE' AND last_confirmed_phase = 'RESERVED' AND origin = 'COORDINATOR') OR (failure_kind = 'CANDIDATE_NOT_RETAINED' AND last_confirmed_phase = 'BOUND'))) OR (state = 'INTERRUPTED_UNKNOWN' AND last_confirmed_phase IN ('RESERVED', 'BOUND') AND failure_kind IS NULL) OR state IN ('UNRESOLVED', 'QUARANTINED')) IS TRUE)`;
  const permitState = V2_INHERITED_CHECKS.permits.find(s => s.startsWith('CONSTRAINT t_permits_state CHECK'))!;
  const permitStatePhase = V2_INHERITED_CHECKS.permits.find(s => s.startsWith('CONSTRAINT t_permits_state_phase CHECK'))!;
  const d8PhaseBranch = ` OR (state = 'RESOLVED_EXISTING' AND last_confirmed_phase = 'RESERVED' AND failure_kind IS NULL)`;
  // Synthetic structural observations only: not a DB, SQL execution, historical
  // evidence, trusted catalog loader, or proof that initialization is supported.
  function catalogObservation(): V2CatalogObservation {
    return structuredClone({
      metadata: V2_METADATA,
      tables: Object.entries(V2_COLUMNS).map(([name, columns]) => {
        const generated = name === 'permits' ? 2 : name === 'invocations' ? 3 : name === 'invocation_evidence' ? 1 : 0;
        return { name, columns: columns.map((column, n) => ({
          name: column, hidden: n >= columns.length - generated ? 3 : 0,
        })) };
      }),
      indexes: [...V2_INDEXES, ...V2_AUTOINDEXES], foreignKeys: V2_FOREIGN_KEYS, otherObjects: [],
    });
  }
  // Malformed structural fixtures only. This helper does not produce native
  // observations, accepted initialization, byte bounds or physical evidence.
  function malformedCatalog(change: (value: any) => void): void {
    const value: any = catalogObservation();
    value.otherObjects = [{ type: 'view', name: 'structural-only', sql: null }];
    change(value);
    let returned = false;
    assert.throws(() => {
      comparePreparedV2Catalog(value); returned = true;
    }, /MALFORMED_PREPARED_CATALOG|DUPLICATE_PREPARED_CATALOG_IDENTITY/);
    assert.equal(returned, false, 'malformed input must not yield a partial comparison result');
  }
  test('pure: prepared catalog requires every declared data field and rejects undeclared fields', () => {
    for (const locate of [
      (v: any) => v, (v: any) => v.metadata, (v: any) => v.tables[0],
      (v: any) => v.tables[0].columns[0], (v: any) => v.indexes[0],
      (v: any) => v.foreignKeys[0], (v: any) => v.otherObjects[0],
    ]) {
      const sample: any = catalogObservation();
      sample.otherObjects = [{ type: 'view', name: 'structural-only', sql: null }];
      for (const key of Object.keys(locate(sample))) {
        malformedCatalog(v => { delete locate(v)[key]; });
        malformedCatalog(v => { locate(v)[key] = undefined; });
      }
      malformedCatalog(v => { locate(v).unexpected = 1; });
      malformedCatalog(v => { locate(v)[Symbol('unexpected')] = 1; });
      malformedCatalog(v => {
        const target = locate(v), key = Object.keys(target)[0];
        Object.defineProperty(target, key, { enumerable: false });
      });
      malformedCatalog(v => { Object.defineProperty(locate(v), 'toJSON', {
        value() { throw new Error('must not serialize malformed data'); },
      }); });
    }
  });
  test('pure: prepared catalog refuses wrong records malformed collections and duplicate named identities', () => {
    for (const value of [undefined, null, [], 1, 'catalog', new Date(0), Object.create({})]) {
      assert.throws(() => comparePreparedV2Catalog(value as V2CatalogObservation), /MALFORMED_PREPARED_CATALOG/);
    }
    for (const locate of [
      (v: any, x: unknown) => { v.metadata = x; },
      (v: any, x: unknown) => { v.tables[0] = x; },
      (v: any, x: unknown) => { v.tables[0].columns[0] = x; },
      (v: any, x: unknown) => { v.indexes[0] = x; },
      (v: any, x: unknown) => { v.foreignKeys[0] = x; },
      (v: any, x: unknown) => { v.otherObjects[0] = x; },
    ]) for (const value of [undefined, null, [], 1, 'record', Object.create({})]) {
      malformedCatalog(v => locate(v, value));
    }
    for (const locate of [
      (v: any) => [v, 'tables'], (v: any) => [v, 'indexes'], (v: any) => [v, 'foreignKeys'],
      (v: any) => [v, 'otherObjects'], (v: any) => [v.tables[0], 'columns'],
      (v: any) => [v.indexes[0], 'columns'], (v: any) => [v.indexes[0], 'collations'],
      (v: any) => [v.indexes[0], 'descending'], (v: any) => [v.foreignKeys[0], 'columns'],
      (v: any) => [v.foreignKeys[0], 'parentColumns'], (v: any) => [v.foreignKeys[0], 'collations'],
    ]) {
      for (const value of [undefined, null, {}, 'array', new Set()]) malformedCatalog(v => {
        const [parent, key] = locate(v); parent[key] = value;
      });
      malformedCatalog(v => { const [parent, key] = locate(v); delete parent[key][0]; });
      malformedCatalog(v => { const [parent, key] = locate(v); parent[key].extra = true; });
      malformedCatalog(v => { const [parent, key] = locate(v); parent[key].map = () => []; });
      malformedCatalog(v => { const [parent, key] = locate(v); parent[key][Symbol('extra')] = 1; });
    }
    malformedCatalog(v => { v.tables.push(v.tables[0]); });
    malformedCatalog(v => { v.tables[0].columns.push(v.tables[0].columns[0]); });
    malformedCatalog(v => { v.indexes.push(v.indexes[0]); });
  });
  test('pure: prepared catalog validates scalar types and interface enums without coercion', () => {
    const setters = [
      (v: any, x: unknown) => { v.metadata.schema_identity = x; },
      (v: any, x: unknown) => { v.tables[0].name = x; },
      (v: any, x: unknown) => { v.tables[0].columns[0].name = x; },
      (v: any, x: unknown) => { v.indexes[0].name = x; },
      (v: any, x: unknown) => { v.indexes[0].columns[0] = x; },
      (v: any, x: unknown) => { v.indexes[0].collations[0] = x; },
      (v: any, x: unknown) => { v.foreignKeys[0].columns[0] = x; },
      (v: any, x: unknown) => { v.foreignKeys[0].parentColumns[0] = x; },
      (v: any, x: unknown) => { v.foreignKeys[0].parentKey = x; },
      (v: any, x: unknown) => { v.foreignKeys[0].collations[0] = x; },
      (v: any, x: unknown) => { v.otherObjects[0].type = x; },
      (v: any, x: unknown) => { v.otherObjects[0].name = x; },
    ];
    for (const set of setters) for (const value of [undefined, null, 1, {}, [], false]) {
      malformedCatalog(v => set(v, value));
    }
    for (const value of [undefined, null, '1', 0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1, 1n]) {
      for (const key of ['application_id', 'user_version', 'version']) {
        malformedCatalog(v => { v.metadata[key] = value; });
      }
      malformedCatalog(v => { v.tables[0].columns[0].hidden = value; });
    }
    for (const value of [undefined, null, 0, 1, 'false', {}]) {
      malformedCatalog(v => { v.indexes[0].unique = value; });
      malformedCatalog(v => { v.indexes[0].descending[0] = value; });
    }
    for (const value of [undefined, false, 1, {}]) {
      malformedCatalog(v => { v.indexes[0].where = value; });
      malformedCatalog(v => { v.otherObjects[0].sql = value; });
    }
    for (const key of ['table', 'parent', 'timing', 'onUpdate', 'onDelete']) {
      malformedCatalog(v => { v.foreignKeys[0][key] = 'unsupported'; });
    }
    // Existing CASCADE counterexamples now fail structurally: these two fields
    // are literal NO ACTION in ForeignKeyDefinition, not open action strings.
    for (let n = 0; n < V2_FOREIGN_KEYS.length; n++) {
      for (const key of ['onUpdate', 'onDelete']) {
        malformedCatalog(v => { v.foreignKeys[n][key] = 'CASCADE'; });
      }
    }
    malformedCatalog(v => { v.indexes[0].table = 'unsupported'; });
    malformedCatalog(v => { v.indexes[0].columns[0] = v; });
  });
  test('pure: prepared catalog rejects accessors before comparison without calling their getters', () => {
    let invoked = 0;
    for (const locate of [
      (v: any) => [v, 'metadata'], (v: any) => [v.metadata, 'version'],
      (v: any) => [v.tables[0], 'name'], (v: any) => [v.tables[0].columns[0], 'hidden'],
      (v: any) => [v.indexes[0], 'where'], (v: any) => [v.foreignKeys[0], 'timing'],
      (v: any) => [v.otherObjects[0], 'sql'], (v: any) => [v.indexes[0].columns, '0'],
    ]) malformedCatalog(v => {
      const [parent, key] = locate(v);
      Object.defineProperty(parent, key, { enumerable: true, get() { invoked++; throw new Error('getter ran'); } });
    });
    assert.equal(invoked, 0);
  });
  test('pure: prepared catalog preserves valid data order independence and existing mismatch semantics', () => {
    const value = catalogObservation(), expected = comparePreparedV2Catalog(value);
    const reordered: V2CatalogObservation = {
      ...value, metadata: Object.assign(Object.create(null), value.metadata),
      tables: [...value.tables].reverse(),
      indexes: [...value.indexes].reverse().map(i => Object.fromEntries(Object.entries(i).reverse()) as typeof i),
      foreignKeys: [...value.foreignKeys].reverse(),
    };
    assert.deepEqual(comparePreparedV2Catalog(reordered), expected);
    assert.equal(expected.accepted, false, 'structurally valid is not operational acceptance');
    assert.equal(expected.status, 'UNRESOLVED');
    const reorderedKeys = Object.fromEntries(Object.entries(value).reverse()) as unknown as V2CatalogObservation;
    assert.deepEqual(comparePreparedV2Catalog(reorderedKeys), expected);
    const columns = value.tables.map(t => ({ ...t, columns: [...t.columns].reverse() }));
    assert.equal(comparePreparedV2Catalog({ ...value, tables: columns }).status, 'INCOMPATIBLE');
  });
  /** Expected-data-only comparator fixture. No native driver, SQL execution,
   * physical observation, inspector provider or qualification is represented.
   * Agreement tests the pure comparison path, NOT SQLite's interpretation.
   */
  function physicalShapeFixture(): V2PhysicalObservation {
    const indexes = [...V2_INDEXES, ...V2_AUTOINDEXES];
    return {
      schema: [
        ...Object.entries(V2_TABLE_SQL).map(([name, sql]) => ({ type: 'table', name, tbl_name: name, sql })),
        ...V2_INDEXES.map((i, n) => ({
          type: 'index', name: i.name, tbl_name: i.table, sql: V2_EXPECTED_PHYSICAL_CATALOG.indexes[n],
        })),
        ...V2_AUTOINDEXES.map(i => ({ type: 'index', name: i.name, tbl_name: i.table, sql: null })),
      ],
      tables: (Object.keys(V2_COLUMNS) as (keyof typeof V2_COLUMNS)[]).map(name => ({
        name,
        columns: V2_DECLARATIONS[name].map((d, cid) => {
          const [column, type] = d.split(' '), pk = d.includes('PRIMARY KEY') ? 1 : 0;
          return { cid, name: column, type,
            notnull: d.includes('NOT NULL') || (pk === 1 && type !== 'INTEGER') ? 1 : 0,
            dflt_value: null, pk, hidden: d.includes('GENERATED ALWAYS') ? 3 : 0 };
        }),
        foreignKeys: V2_FOREIGN_KEYS.filter(f => f.table === name).flatMap((f, id) =>
          f.columns.map((from, seq) => ({ id, seq, table: f.parent, from, to: f.parentColumns[seq],
            on_update: f.onUpdate, on_delete: f.onDelete, match: 'NONE' }))),
        indexes: indexes.filter(i => i.table === name).map((i, seq) => ({ seq, name: i.name,
          unique: i.unique ? 1 : 0, origin: i.name.startsWith('sqlite_autoindex_') ? 'pk' : 'c',
          partial: i.where === null ? 0 : 1 })),
      })),
      indexes: indexes.map(i => ({ name: i.name, keys: [
        ...i.columns.map((name, seqno) => ({ seqno, cid: (V2_COLUMNS[i.table] as readonly string[]).indexOf(name),
          name, desc: 0, coll: 'BINARY', key: 1 })),
        { seqno: i.columns.length, cid: -1, name: null, desc: 0, coll: 'BINARY', key: 0 },
      ] })),
      metadata: [{ id: 1, version: V2_METADATA.version, schema_identity: V2_METADATA.schema_identity,
        incarnation: 'structural-only', policy: '{}', next_namespace: 1, next_publication: 1 }],
      applicationId: V2_METADATA.application_id, userVersion: V2_METADATA.user_version,
    };
  }
  const unresolvedPhysical = { accepted: false, operationallyAccepted: false, status: 'UNRESOLVED',
    differences: [], triggers: [], unresolved: V2_UNRESOLVED };
  function malformedPhysical(change: (value: any) => void): void {
    const value: any = physicalShapeFixture(); change(value);
    let returned = false;
    assert.throws(() => { compareV2PhysicalCatalog(value); returned = true; }, /MALFORMED_PHYSICAL_CATALOG/);
    assert.equal(returned, false, 'no partial physical comparison result');
  }
  test('pure: physical outer validation preserves matching comparisons and incomplete design guards', () => {
    const value = physicalShapeFixture(), before = JSON.stringify(value);
    const result = compareV2PhysicalCatalog(value);
    assert.deepEqual(result, unresolvedPhysical);
    assert.equal(JSON.stringify(value), before);
    assert.equal(V2_EXPECTED_PHYSICAL_CATALOG.guards.complete, false);
    assert.ok(value.schema.some(r => r.sql === null), 'nullable autoindex SQL remains null');
    assert.ok(value.tables.some(t => t.columns.some(r => r.dflt_value === null)));
    assert.equal(Object.hasOwn(result, 'guards'), false, 'no fabricated empty guard evidence');
    malformedPhysical(v => { v.guards = null; }); // Not a declared observation field.
    malformedPhysical(v => { v.schema = null; }); // Not an unresolved collection.
  });
  test('pure: physical closed wrappers require exact defined ordinary data fields', () => {
    for (const locate of [
      (v: any) => v, (v: any) => v.tables[0], (v: any) => v.indexes[0],
    ]) {
      for (const key of Object.keys(locate(physicalShapeFixture()))) {
        malformedPhysical(v => { delete locate(v)[key]; });
        malformedPhysical(v => { locate(v)[key] = undefined; });
      }
      malformedPhysical(v => { locate(v).unexpected = true; });
      malformedPhysical(v => { locate(v)[Symbol('unexpected')] = true; });
      malformedPhysical(v => {
        const record = locate(v), key = Object.keys(record)[0];
        Object.defineProperty(record, key, { enumerable: false });
      });
      malformedPhysical(v => {
        const record = locate(v), key = Object.keys(record)[0], inherited = { [key]: record[key] };
        delete record[key]; Object.setPrototypeOf(record, inherited);
      });
    }
    for (const value of [undefined, null, [], 'root', 1, new Date(0)]) {
      assert.throws(() => compareV2PhysicalCatalog(value as unknown as V2PhysicalObservation), /MALFORMED_PHYSICAL_CATALOG/);
    }
    for (const name of [undefined, null, 1, {}, 'not-a-V2Table']) {
      malformedPhysical(v => { v.tables[0].name = name; });
    }
    for (const name of [undefined, null, 1, {}]) malformedPhysical(v => { v.indexes[0].name = name; });
  });
  test('pure: physical collections are dense data arrays and Row containers stay ordinary', () => {
    for (const locate of [
      (v: any) => [v, 'schema'], (v: any) => [v, 'tables'], (v: any) => [v, 'indexes'],
      (v: any) => [v, 'metadata'], (v: any) => [v.tables[0], 'columns'],
      (v: any) => [v.tables[0], 'foreignKeys'], (v: any) => [v.tables[0], 'indexes'],
      (v: any) => [v.indexes[0], 'keys'],
    ]) {
      for (const value of [undefined, null, {}, 'array', new Set()]) malformedPhysical(v => {
        const [parent, key] = locate(v); parent[key] = value;
      });
      malformedPhysical(v => { const [parent, key] = locate(v); parent[key] = new Array(1); });
      malformedPhysical(v => { const [parent, key] = locate(v); parent[key] = [undefined]; });
      malformedPhysical(v => { const [parent, key] = locate(v); parent[key].extra = true; });
      malformedPhysical(v => { const [parent, key] = locate(v); parent[key][Symbol('extra')] = true; });
    }
    for (const locate of [
      (v: any) => [v.schema, 0], (v: any) => [v.metadata, 0],
      (v: any) => [v.tables[0].columns, 0], (v: any) => [v.tables[0].indexes, 0],
      (v: any) => [v.indexes[0].keys, 0],
      (v: any) => [v.tables.find((t: any) => t.foreignKeys.length).foreignKeys, 0],
    ]) for (const value of [undefined, null, [], 1, 'row', Object.create({})]) malformedPhysical(v => {
      const [parent, key] = locate(v); parent[key] = value;
    });
  });
  test('pure: physical accessors refuse before getters tokenization or serialization', () => {
    let invoked = 0;
    for (const locate of [
      (v: any) => [v, 'schema'], (v: any) => [v, 'applicationId'], (v: any) => [v.tables[0], 'name'],
      (v: any) => [v.indexes[0], 'keys'], (v: any) => [v.schema, '0'],
      (v: any) => [v.schema[0], 'sql'], (v: any) => [v.metadata[0], 'policy'],
    ]) malformedPhysical(v => {
      const [parent, key] = locate(v);
      Object.defineProperty(parent, key, { enumerable: true, get() { invoked++; throw new Error('getter ran'); } });
    });
    malformedPhysical(v => {
      v.tables[0].columns[0].name = { toJSON() { invoked++; throw new Error('serialized before validation'); } };
      v.schema[0].sql = "CHECK (x='unterminated)";
      v.indexes[0].keys = undefined;
    });
    assert.equal(invoked, 0);
  });
  test('u2-a8: every projected leaf must be an exact own primitive data field', () => {
    // Literal row vectors, independent of the expected catalog builders. Each
    // replacement is malformed in its own right, even if the rest of the
    // observation would be incompatible.
    const vectors: [Record<string, unknown>, (v: any, row: Record<string, unknown>) => void][] = [
      [{ type: 'index', name: 'sqlite_autoindex_scopes_1', tbl_name: 'scopes', sql: null },
        (v, row) => { v.schema[0] = row; }],
      [{ cid: 0, name: 'id', type: 'INTEGER', notnull: 0, dflt_value: null, pk: 1, hidden: 0 },
        (v, row) => { v.tables[0].columns[0] = row; }],
      [{ id: 0, seq: 0, table: 'scopes', from: 'scope_key', to: 'key',
        on_update: 'NO ACTION', on_delete: 'NO ACTION', match: 'NONE' },
        (v, row) => { v.tables.find((t: any) => t.name === 'sessions').foreignKeys[0] = row; }],
      [{ seq: 0, name: 'scopes_ride_identity', unique: 1, origin: 'c', partial: 0 },
        (v, row) => { v.tables.find((t: any) => t.name === 'scopes').indexes[0] = row; }],
      [{ seqno: 2, cid: -1, name: null, desc: 0, coll: 'BINARY', key: 0 },
        (v, row) => { const keys = v.indexes.find((i: any) => i.name === 'scopes_ride_identity').keys; keys[keys.length - 1] = row; }],
      [{ id: 1, version: 2, schema_identity: 'RAHAL_RAW_EVIDENCE_SQLITE_V2', incarnation: 'test',
        next_namespace: 1, next_publication: 1, policy: '{}' }, (v, row) => { v.metadata[0] = row; }],
    ];
    let invoked = 0;
    for (const [literal, install] of vectors) {
      for (const key of Object.keys(literal)) {
        for (const change of [
          (row: Record<string, unknown>) => { delete row[key]; },
          (row: Record<string, unknown>) => { row[key] = undefined; },
          (row: Record<string, unknown>) => { row[key] = { toJSON() { invoked++; return literal[key]; } }; },
          (row: Record<string, unknown>) => { Object.defineProperty(row, key, { enumerable: false }); },
          (row: Record<string, unknown>) => { Object.defineProperty(row, key, { get() { invoked++; return literal[key]; } }); },
        ]) malformedPhysical(v => { const row = { ...literal }; change(row); install(v, row); });
        if (literal[key] !== null) malformedPhysical(v => install(v, { ...literal, [key]: null }));
      }
      malformedPhysical(v => install(v, { ...literal, extra: 1 }));
      malformedPhysical(v => install(v, { ...literal, [Symbol('extra')]: 1 }));
    }
    malformedPhysical(v => {
      const row = { ...v.metadata[0] }, inherited = { id: row.id };
      delete row.id; Object.setPrototypeOf(row, inherited); v.metadata[0] = row;
    });
    assert.equal(invoked, 0);
  });
  test('u2-a8: reject the old A3V fixture and duplicate, missing, or invalid sequence and group fields', () => {
    malformedPhysical(v => {
      for (const t of v.tables) for (const r of t.indexes) delete r.seq;
    });
    for (const seq of [-1, -0, 99, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '0']) {
      malformedPhysical(v => { v.tables.find((t: any) => t.name === 'scopes').indexes[0].seq = seq; });
    }
    malformedPhysical(v => {
      const t = v.tables.find((t: any) => t.name === 'scopes');
      t.indexes[1].seq = t.indexes[0].seq;
    });
    malformedPhysical(v => { v.tables[0].columns[1].name = v.tables[0].columns[0].name; });
    malformedPhysical(v => { v.tables[0].columns[1].cid = v.tables[0].columns[0].cid; });
    for (const field of ['id', 'table', 'on_update', 'on_delete']) {
      malformedPhysical(v => {
        const rows = v.tables.find((t: any) => t.name === 'sessions').foreignKeys;
        assert.equal(new Set(rows.map((r: any) => r.id)).size, 1);
        if (field === 'id') for (const row of rows) delete row.id;
        else rows[1][field] = field === 'table' ? 'rides' : 'CASCADE';
      });
    }
    for (const id of [-0, -1, 0.5, '0', NaN]) {
      malformedPhysical(v => { v.tables.find((t: any) => t.name === 'sessions').foreignKeys[0].id = id; });
    }
    const incomplete = physicalShapeFixture();
    const sessions = incomplete.tables.find(t => t.name === 'sessions')!;
    sessions.foreignKeys = sessions.foreignKeys.slice(0, -1);
    physicalDifferences(incomplete, 'FOREIGN_KEY_ATTRIBUTES:sessions');
    assert.deepEqual(compareV2PhysicalCatalog(physicalShapeFixture()), unresolvedPhysical);
  });
  test('pure: physical rows reject unknown payloads and wrong scalar types', () => {
    const value = physicalShapeFixture();
    malformedPhysical(v => { v.metadata[0].extra = { opaque: true }; });
    malformedPhysical(v => { v.metadata[0].unknown = undefined; });
    malformedPhysical(v => { v.metadata[0][Symbol('extra')] = null; });
    value.metadata = [Object.assign(Object.create(null), value.metadata[0])];
    assert.deepEqual(compareV2PhysicalCatalog(value).differences, []);
    for (const scalar of [null, 'wrong', NaN, Infinity, -Infinity, -0, 2 ** 31, {}, false, new Number(2)]) {
      for (const key of ['applicationId', 'userVersion'] as const) {
        malformedPhysical(v => { v[key] = scalar; });
      }
    }
    physicalDifferences({ ...value, userVersion: -1 }, 'METADATA');
    const changed = physicalShapeFixture();
    changed.tables[0].columns[0].hidden = 3;
    const withFk = changed.tables.find(t => t.foreignKeys.length)!;
    withFk.foreignKeys.filter(r => r.id === withFk.foreignKeys[0].id).forEach(r => { r.on_delete = 'CASCADE'; });
    const result = compareV2PhysicalCatalog(changed);
    assert.ok(result.differences.includes('COLUMN_ATTRIBUTES:meta'));
    assert.ok(result.differences.includes(`FOREIGN_KEY_ATTRIBUTES:${withFk.name}`));
    assert.equal(result.accepted, false);
    malformedPhysical(v => { v.metadata[0].next_namespace = Number.MAX_SAFE_INTEGER + 1; });
  });
  test('pure: physical duplicate cardinality ordering and SQL mismatch behavior are preserved', () => {
    const value = physicalShapeFixture(), expected = compareV2PhysicalCatalog(value);
    assert.deepEqual(compareV2PhysicalCatalog({ ...value, schema: [...value.schema].reverse(),
      tables: [...value.tables].reverse(), indexes: [...value.indexes].reverse() }), expected);
    const schema = [...value.schema, value.schema[0]];
    assert.throws(() => compareV2PhysicalCatalog({ ...value, schema }), /MALFORMED_PHYSICAL_CATALOG/);
    const tables = [...value.tables, value.tables[0]];
    assert.throws(() => compareV2PhysicalCatalog({ ...value, tables }), /MALFORMED_PHYSICAL_CATALOG/);
    const indexes = [...value.indexes, value.indexes[0]];
    assert.throws(() => compareV2PhysicalCatalog({ ...value, indexes }), /MALFORMED_PHYSICAL_CATALOG/);
    assert.ok(compareV2PhysicalCatalog({ ...value, tables: [], indexes: [] })
      .differences.includes('TABLE_INSPECTION:meta'));
    assert.ok(compareV2PhysicalCatalog({ ...value, indexes: [...value.indexes, { name: 'unexpected', keys: [] }] })
      .differences.includes('UNEXPECTED_INDEX_INSPECTION'));
    const changed = physicalShapeFixture();
    changed.schema[0].sql += ' /* formatting only */';
    assert.deepEqual(compareV2PhysicalCatalog(changed), expected);
    changed.schema[0].sql = changed.schema[0].sql.replace('version INTEGER', 'version TEXT');
    assert.ok(compareV2PhysicalCatalog(changed).differences.includes('SCHEMA_SQL:meta'));
    const ordered = physicalShapeFixture();
    ordered.tables = ordered.tables.map((t, n) => n === 0 ? { ...t, columns: [...t.columns].reverse() } : t);
    assert.throws(() => compareV2PhysicalCatalog(ordered), /MALFORMED_PHYSICAL_CATALOG/);
  });
  /** Expected-data fixtures only; these assertions do not establish native FK
   * numbering, PRAGMA output, bounded materialization or physical acceptance.
   */
  function physicalDifferences(value: V2PhysicalObservation, ...differences: string[]): void {
    const result = compareV2PhysicalCatalog(value);
    assert.equal(result.accepted, false);
    assert.equal(result.operationallyAccepted, false);
    assert.equal(result.status, 'INCOMPATIBLE');
    assert.deepEqual([...result.differences].sort(), [...differences].sort());
    assert.deepEqual(result.unresolved, V2_UNRESOLVED);
  }
  test('pure: physical FK group labels and row order are immaterial when tuples retain sequence', () => {
    const value = physicalShapeFixture();
    value.tables = value.tables.map(t => ({ ...t,
      foreignKeys: [...t.foreignKeys].reverse().map(r => ({
        ...r, id: new Set(t.foreignKeys.map(f => f.id)).size - 1 - r.id,
      })),
    }));
    assert.deepEqual(compareV2PhysicalCatalog(value),
      unresolvedPhysical);
  });
  test('pure: physical FK tuple members and sequence positions remain significant', () => {
    for (const [field, replacement] of [
      ['seq', 42], ['table', 'rides'], ['from', 'ride_key'], ['to', 'ride_key'],
      ['on_update', 'CASCADE'], ['on_delete', 'CASCADE'], ['match', 'FULL'],
    ] as const) {
      const value = physicalShapeFixture(), table = value.tables.find(t => t.name === 'sessions')!;
      if (['table', 'on_update', 'on_delete'].includes(field)) {
        for (const row of table.foreignKeys) row[field] = replacement;
      } else table.foreignKeys[0][field] = replacement;
      if (field === 'seq' || field === 'match') assert.throws(() => compareV2PhysicalCatalog(value), /MALFORMED_PHYSICAL_CATALOG/);
      else physicalDifferences(value, 'FOREIGN_KEY_ATTRIBUTES:sessions');
    }
    const value = physicalShapeFixture(), table = value.tables.find(t => t.name === 'sessions')!;
    // Swap semantic component positions, not merely the input row order.
    table.foreignKeys = table.foreignKeys.map(r => ({ ...r, seq: 1 - r.seq }));
    physicalDifferences(value, 'FOREIGN_KEY_ATTRIBUTES:sessions');
  });
  test('pure: physical FK tuple and group multiplicity splitting and merging remain differences', () => {
    for (const change of ['duplicate-tuple', 'remove-tuple', 'remove-group', 'duplicate-group', 'split-group']) {
      const value = physicalShapeFixture(), table = value.tables.find(t => t.name === 'sessions')!;
      if (change === 'duplicate-tuple') table.foreignKeys = [...table.foreignKeys, { ...table.foreignKeys[0] }];
      if (change === 'remove-tuple') table.foreignKeys = table.foreignKeys.slice(1);
      if (change === 'remove-group') table.foreignKeys = [];
      if (change === 'duplicate-group') table.foreignKeys = [
        ...table.foreignKeys, ...table.foreignKeys.map(r => ({ ...r, id: r.id + 1 })),
      ];
      if (change === 'split-group') table.foreignKeys[0].id = 100;
      if (['duplicate-tuple', 'remove-tuple', 'split-group'].includes(change)) {
        assert.throws(() => compareV2PhysicalCatalog(value), /MALFORMED_PHYSICAL_CATALOG/);
      } else physicalDifferences(value, 'FOREIGN_KEY_ATTRIBUTES:sessions');
    }
    const value = physicalShapeFixture(), table = value.tables.find(t => t.name === 'permits')!;
    table.foreignKeys = table.foreignKeys.map(r => r.id === 1 ? { ...r, id: 0 } : r);
    assert.throws(() => compareV2PhysicalCatalog(value), /MALFORMED_PHYSICAL_CATALOG/);
  });
  test('pure: physical FK child table is its enclosing inspection not an invented row identity', () => {
    const value = physicalShapeFixture(), source = value.tables.find(t => t.name === 'sessions')!;
    const target = value.tables.find(t => t.name === 'streams')!;
    const offset = new Set(target.foreignKeys.map(r => r.id)).size;
    target.foreignKeys = [...target.foreignKeys, ...source.foreignKeys.map(r => ({ ...r, id: r.id + offset }))];
    source.foreignKeys = [];
    physicalDifferences(value, 'FOREIGN_KEY_ATTRIBUTES:sessions', 'FOREIGN_KEY_ATTRIBUTES:streams');
  });
  test('pure: independent physical index inspections and index-list rows may be reordered', () => {
    const value = physicalShapeFixture();
    value.indexes = [...value.indexes].reverse();
    value.tables = value.tables.map(t => ({ ...t, indexes: [...t.indexes].reverse() }));
    assert.deepEqual(compareV2PhysicalCatalog(value),
      unresolvedPhysical);
  });
  test('pure: physical index-list tuples retain names uniqueness origin partial status and multiplicity', () => {
    for (const [field, replacement] of [
      ['name', 'unexpected'], ['unique', 0], ['origin', 'pk'], ['partial', 1],
    ] as const) {
      const value = physicalShapeFixture(), table = value.tables.find(t => t.name === 'scopes')!;
      table.indexes.find(r => r.name === 'scopes_ride_identity')![field] = replacement;
      physicalDifferences(value, 'INDEX_LIST:scopes',
        ...(field === 'name' ? ['INDEX_XINFO:unexpected', 'UNEXPECTED_INDEX_INSPECTION'] : []));
    }
    const partial = V2_INDEXES.find(i => i.where !== null)!;
    const value = physicalShapeFixture(), table = value.tables.find(t => t.name === partial.table)!;
    table.indexes.find(r => r.name === partial.name)!.partial = 0;
    physicalDifferences(value, `INDEX_LIST:${partial.table}`);
    for (const change of ['missing', 'duplicate', 'unexpected']) {
      const fixture = physicalShapeFixture(), list = fixture.tables.find(t => t.name === 'scopes')!;
      if (change === 'missing') list.indexes = list.indexes.filter(r => r.name !== 'scopes_ride_identity')
        .map((r, seq) => ({ ...r, seq }));
      if (change === 'duplicate') list.indexes = [...list.indexes, { ...list.indexes[0] }];
      if (change === 'unexpected') list.indexes = [...list.indexes, {
        seq: list.indexes.length, name: 'unexpected', unique: 0, origin: 'c', partial: 0,
      }];
      if (change === 'duplicate') assert.throws(() => compareV2PhysicalCatalog(fixture), /MALFORMED_PHYSICAL_CATALOG/);
      else physicalDifferences(fixture, 'INDEX_LIST:scopes',
        ...(change === 'unexpected' ? ['INDEX_XINFO:unexpected'] : ['UNEXPECTED_INDEX_INSPECTION']));
    }
  });
  test('pure: physical ordered index keys retain every key and auxiliary tuple attribute', () => {
    for (const [field, replacement] of [
      ['seqno', 99], ['cid', -1], ['name', 'ride_key'], ['desc', 1], ['coll', 'NOCASE'], ['key', 0],
    ] as const) {
      const value = physicalShapeFixture(), index = value.indexes.find(i => i.name === 'scopes_ride_identity')!;
      index.keys[0][field] = replacement;
      if (field === 'seqno' || field === 'cid') assert.throws(() => compareV2PhysicalCatalog(value), /MALFORMED_PHYSICAL_CATALOG/);
      else physicalDifferences(value, 'INDEX_XINFO:scopes_ride_identity');
    }
    for (const [field, replacement] of [
      ['seqno', 99], ['cid', 0], ['name', 'rowid'], ['desc', 1], ['coll', 'NOCASE'], ['key', 1],
    ] as const) {
      const value = physicalShapeFixture(), index = value.indexes.find(i => i.name === 'scopes_ride_identity')!;
      index.keys[index.keys.length - 1][field] = replacement;
      if (['seqno', 'cid', 'name'].includes(field)) assert.throws(() => compareV2PhysicalCatalog(value), /MALFORMED_PHYSICAL_CATALOG/);
      else physicalDifferences(value, 'INDEX_XINFO:scopes_ride_identity');
    }
    for (const change of ['row-order', 'sequence', 'missing', 'duplicate']) {
      const value = physicalShapeFixture(), index = value.indexes.find(i => i.name === 'scopes_ride_identity')!;
      if (change === 'row-order') index.keys = [...index.keys].reverse();
      if (change === 'sequence') index.keys = index.keys.map((r, n) => n < 2 ? { ...r, seqno: 1 - n } : r);
      if (change === 'missing') index.keys = index.keys.slice(0, -1);
      if (change === 'duplicate') index.keys = [...index.keys, { ...index.keys[0] }];
      if (change === 'missing') physicalDifferences(value, 'INDEX_XINFO:scopes_ride_identity');
      else assert.throws(() => compareV2PhysicalCatalog(value), /MALFORMED_PHYSICAL_CATALOG/);
    }
  });
  test('pure: physical index inspection names and cardinality retain their existing differences', () => {
    for (const change of ['missing', 'duplicate', 'renamed', 'unexpected']) {
      const value = physicalShapeFixture(), index = value.indexes.find(i => i.name === 'scopes_ride_identity')!;
      if (change === 'missing') value.indexes = value.indexes.filter(i => i !== index);
      if (change === 'duplicate') value.indexes = [...value.indexes, { ...index }];
      if (change === 'renamed') index.name = 'unexpected';
      if (change === 'unexpected') value.indexes = [...value.indexes, { name: 'unexpected', keys: [] }];
      if (change === 'duplicate') assert.throws(() => compareV2PhysicalCatalog(value), /MALFORMED_PHYSICAL_CATALOG/);
      else physicalDifferences(value,
        ...(change === 'unexpected' ? [] : ['INDEX_XINFO:scopes_ride_identity']),
        ...(['renamed', 'unexpected'].includes(change) ? ['UNEXPECTED_INDEX_INSPECTION'] : []));
    }
  });
  test('pure: physical FK and index fixtures distinguish malformed incompatible and unresolved evidence', () => {
    malformedPhysical(v => { v.tables.find((t: any) => t.name === 'sessions').foreignKeys = undefined; });
    malformedPhysical(v => { v.indexes[0].keys = [undefined]; });
    const value = physicalShapeFixture(), table = value.tables.find(t => t.name === 'sessions')!;
    for (const row of table.foreignKeys) row.on_delete = 'CASCADE';
    physicalDifferences(value, 'FOREIGN_KEY_ATTRIBUTES:sessions');
    const guard = physicalShapeFixture();
    const trigger = { type: 'trigger', name: 'fixture_guard', tbl_name: 'records',
      sql: 'CREATE TRIGGER fixture_guard BEFORE DELETE ON records BEGIN SELECT 1; END' };
    guard.schema = [...guard.schema, trigger];
    assert.deepEqual(compareV2PhysicalCatalog(guard), { ...unresolvedPhysical, triggers: [trigger] });
    assert.equal(V2_EXPECTED_PHYSICAL_CATALOG.guards.complete, false);
  });
  test('pure: V2 preparation freezes nine tables, append order and unchanged 42/47/22 images', () => {
    assert.deepEqual(Object.keys(V2_COLUMNS),
      ['meta', 'scopes', 'sessions', 'streams', 'rides', 'permits', 'records', 'invocations', 'invocation_evidence']);
    assert.deepEqual(V2_COLUMNS.sessions, ['id', 'scope_key', 'state', 'recovery_epoch', 'manifest', 'ride_key']);
    assert.equal(V2_COLUMNS.streams[12], 'closed_writer_epoch');
    assert.deepEqual(V2_COLUMNS.records.slice(16), [
      'owner_permit_id', 'lifecycle_state', 'confirmed_phase', 'preparing_invocation_id', 'preparation_event_id',
      'publication_invocation_id', 'publication_event_id', 'publication_counter',
    ]);
    assert.equal(INVOCATION_FIELDS.length, 42); assert.equal(JOURNAL_FIELDS.length, 47); assert.equal(PERMIT_FIELDS.length, 22);
    assert.deepEqual(V2_COLUMNS.invocations.slice(0, 42), INVOCATION_FIELDS);
    assert.deepEqual(V2_COLUMNS.invocation_evidence.slice(0, 47), JOURNAL_FIELDS);
    assert.deepEqual(V2_COLUMNS.permits.slice(0, 22), PERMIT_FIELDS);
    assert.equal(Object.values(V2_APPENDED_DECLARATIONS).flat().length, 10);
    assert.equal(V2_APPENDED_DECLARATIONS.sessions[0], 'ride_key TEXT NOT NULL COLLATE BINARY');
    assert.equal(V2_APPENDED_DECLARATIONS.streams[0], 'closed_writer_epoch INTEGER');
    for (const declaration of Object.values(V2_APPENDED_DECLARATIONS).flat()) {
      assert.doesNotMatch(declaration, /DEFAULT|GENERATED/);
    }
    assert.ok(Object.isFrozen(V2_COLUMNS.records));
    assert.ok(Object.isFrozen(V2_INDEXES[0].columns));
  });
  test('pure: V2 preserves ordered keys, partial predicates, BINARY collation and 39 selected FK timings', () => {
    assert.equal(V2_INDEXES.length, 46);
    assert.equal(V2_INDEXES.filter(i => i.unique).length, 32);
    assert.equal(V2_AUTOINDEXES.length, 8);
    assert.deepEqual(V2_INDEXES.find(i => i.name === 'records_scope_identity')!.columns, ['id', 'stream_id', 'session_id']);
    assert.deepEqual(V2_INDEXES.find(i => i.name === 'records_pending')!.columns, ['session_id', 'stream_id', 'sequence']);
    assert.equal(V2_INDEXES.find(i => i.name === 'records_pending')!.where, 'published = 0');
    assert.equal(V2_INDEXES.find(i => i.name === 'permits_candidate_owner')!.where, 'record_id IS NOT NULL');
    assert.equal(V2_FOREIGN_KEYS.length, 39);
    const deferred = V2_FOREIGN_KEYS.filter(f => f.timing === 'DEFERRABLE INITIALLY DEFERRED');
    assert.deepEqual(deferred.map(f => [f.table, f.columns]), [
      ['permits', ['creating_invocation_id', 'required_creator_adapter_admission']],
      ['records', ['owner_permit_id', 'lifecycle_state', 'stream_id', 'session_id']],
      ['records', ['owner_permit_id', 'confirmed_phase', 'stream_id', 'session_id']],
      ['records', ['preparing_invocation_id', 'preparation_event_id', 'stream_id', 'session_id']],
      ['records', ['publication_invocation_id', 'publication_event_id', 'stream_id', 'session_id']],
      ['invocation_evidence', ['invocation_id', 'scope_key', 'session_id', 'stream_id', 'original_writer_epoch']],
    ]);
    assert.equal(V2_FOREIGN_KEYS.filter(f => f.timing === 'NOT DEFERRABLE INITIALLY IMMEDIATE').length, 33);
    assert.equal(V2_FOREIGN_KEYS.find(f => f.table === 'records' && f.parent === 'rides')!.timing,
      'NOT DEFERRABLE INITIALLY IMMEDIATE');
    for (const f of V2_FOREIGN_KEYS) {
      assert.equal(f.onUpdate, 'NO ACTION'); assert.equal(f.onDelete, 'NO ACTION');
      assert.equal(f.columns.length, f.parentColumns.length);
      for (const c of f.columns) assert.ok((V2_COLUMNS[f.table] as readonly string[]).includes(c));
      for (const c of f.parentColumns) assert.ok((V2_COLUMNS[f.parent] as readonly string[]).includes(c));
      if (f.parentKey !== 'PRIMARY KEY') {
        const parent = V2_INDEXES.find(i => i.name === f.parentKey)!;
        assert.equal(parent.table, f.parent); assert.equal(parent.unique, true);
        assert.equal(parent.where, null); assert.deepEqual(parent.columns, f.parentColumns);
        assert.deepEqual(parent.collations, f.collations);
      } else assert.deepEqual(f.parentColumns, [V2_COLUMNS[f.parent][0]]);
    }
  });
  test('pure: matching prepared components or metadata never establish an accepted V2 edition', () => {
    const observed = catalogObservation(), before = JSON.stringify(observed);
    const result = comparePreparedV2Catalog(observed);
    assert.equal(result.accepted, false); assert.equal(result.status, 'UNRESOLVED');
    assert.deepEqual(result.differences, []); assert.deepEqual(result.unresolved, V2_UNRESOLVED);
    assert.ok(!result.unresolved.some(s => s.includes('EXCLUDE_RESOLVED_EXISTING')));
    assert.ok(result.unresolved.includes('FINAL_GUARD_NAMES_BODIES_AND_RETAIN_REPLACE_DROP_DISPOSITION'));
    assert.equal(JSON.stringify(observed), before);
    assert.equal(comparePreparedV2Catalog({ ...observed, tables: [], indexes: [], foreignKeys: [] }).status,
      'INCOMPLETE_INITIALIZATION');
    assert.equal(comparePreparedV2Catalog({ ...observed, metadata: { ...V2_METADATA, version: 1 } }).status,
      'INCOMPATIBLE');
    for (const key of Object.keys(V2_METADATA) as (keyof typeof V2_METADATA)[]) {
      const metadata = { ...V2_METADATA, [key]: typeof V2_METADATA[key] === 'number' ? -1 : 'incompatible' };
      assert.ok(comparePreparedV2Catalog({ ...observed, metadata }).differences.includes(`METADATA:${key}`));
    }
  });
  test('pure: missing, duplicate, extra, reordered or unexpectedly generated columns and tables refuse', () => {
    const observed = catalogObservation();
    for (const tables of [
      observed.tables.slice(1),
      [...observed.tables, { name: 'witness', columns: [] }],
      observed.tables.map(t => t.name === 'records' ? { ...t, columns: t.columns.slice(1) } : t),
      observed.tables.map(t => t.name === 'records' ? { ...t, columns: [...t.columns].reverse() } : t),
      observed.tables.map(t => t.name === 'records' ? { ...t, columns: t.columns.map(c => ({ ...c, hidden: 3 })) } : t),
      observed.tables.map(t => t.name === 'permits' ? { ...t, columns: t.columns.map(c => ({ ...c, hidden: 0 })) } : t),
    ]) {
      const result = comparePreparedV2Catalog({ ...observed, tables });
      assert.equal(result.accepted, false); assert.ok(result.differences.length > 0);
    }
  });
  test('pure: each index definition compares table, order, uniqueness, predicate, collation and direction', () => {
    const observed = catalogObservation();
    for (const original of observed.indexes) {
      for (const changed of [
        { ...original, name: original.name + '_unexpected' },
        { ...original, table: original.table === 'meta' ? 'scopes' as const : 'meta' as const },
        { ...original, columns: [...original.columns, 'unexpected_expression'] },
        { ...original, columns: [...original.columns].reverse(), descending: original.descending.map(() => true) },
        { ...original, unique: !original.unique }, { ...original, where: '1' },
        { ...original, collations: original.collations.map(() => 'NOCASE') },
      ]) {
        const result = comparePreparedV2Catalog({
          ...observed, indexes: observed.indexes.map(i => i.name === original.name ? changed : i),
        });
        assert.equal(result.status, 'INCOMPATIBLE'); assert.ok(result.differences.length > 0);
      }
    }
    for (const indexes of [observed.indexes.slice(1)]) {
      assert.equal(comparePreparedV2Catalog({ ...observed, indexes }).status, 'INCOMPATIBLE');
    }
  });
  test('pure: each FK compares exact tuples, parent key, timing, actions and collation', () => {
    const observed = catalogObservation();
    for (const original of observed.foreignKeys) {
      for (const changed of [
        { ...original, columns: [...original.columns, 'unexpected'] },
        { ...original, parentColumns: [...original.parentColumns, 'unexpected'] },
        { ...original, parentKey: 'wrong_parent_key' },
        { ...original, timing: original.timing === 'DEFERRABLE INITIALLY DEFERRED'
          ? 'NOT DEFERRABLE INITIALLY IMMEDIATE' as const : 'DEFERRABLE INITIALLY DEFERRED' as const },
        { ...original, collations: original.collations.map(() => 'NOCASE') },
      ]) {
        const foreignKeys = observed.foreignKeys.map(f => f === original ? changed : f) as V2CatalogObservation['foreignKeys'];
        assert.equal(comparePreparedV2Catalog({ ...observed, foreignKeys }).status, 'INCOMPATIBLE');
      }
    }
    for (const foreignKeys of [observed.foreignKeys.slice(1), [...observed.foreignKeys, observed.foreignKeys[0]]]) {
      assert.equal(comparePreparedV2Catalog({ ...observed, foreignKeys }).status, 'INCOMPATIBLE');
    }
  });
  test('pure: unexpected objects refuse and missing guard definitions remain unresolved, not an empty catalog', () => {
    for (const type of ['trigger', 'view', 'virtual table']) {
      const result = comparePreparedV2Catalog({ ...catalogObservation(),
        otherObjects: [{ type, name: 'unexpected', sql: 'not executed' }] });
      assert.equal(result.accepted, false);
      assert.deepEqual(result.differences, [type === 'trigger' ? 'UNRESOLVED_GUARD:unexpected' : 'UNEXPECTED_OBJECT:unexpected']);
    }
    assert.equal(v2OpeningDisposition().state, 'REFUSED_BEFORE_OPEN');
    assert.equal(v2OpeningDisposition().writable, false);
    assert.equal(v2OpeningDisposition().trustedSchema, 'OFF');
    assert.deepEqual(V2_CONNECTION_PROFILE, {
      page_size: 4096, journal_mode: 'wal', synchronous: 2, foreign_keys: 1,
      read_uncommitted: 0, locking_mode: 'normal', busy_timeout: 250,
      wal_autocheckpoint: 0, journal_size_limit: 8388608, trusted_schema: 0,
    });
    assert.throws(() => requireV2OpeningPrerequisites(), /V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED/);
  });
  test('native: V2 refusal leaves fresh paths and existing main/WAL/SHM/journal sentinels untouched',
    { skip: !(process.version === 'v26.13.0' && process.platform === 'linux' && process.arch === 'x64'
      && createHash('sha256').update(readFileSync(process.execPath)).digest('hex')
        === '0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b') }, () => {
      const dir = mkdtempSync(join(tmpdir(), 'p212-unit2-refusal-'));
      const path = join(dir, 'existing.sqlite');
      const files = ['', '-wal', '-shm', '-journal'].map(suffix => path + suffix);
      try {
        for (const file of files) writeFileSync(file, Buffer.from(`untouched sentinel ${file}`));
        const before = files.map(file => ({ bytes: readFileSync(file), stat: statSync(file) }));
        assert.throws(() => new SqliteStore(path, proposedPolicy), /V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED/);
        files.forEach((file, n) => {
          assert.deepEqual(readFileSync(file), before[n].bytes);
          const after = statSync(file);
          for (const k of ['dev', 'ino', 'mode', 'size', 'mtimeMs', 'ctimeMs'] as const) {
            assert.equal(after[k], before[n].stat[k]);
          }
        });
        const fresh = join(dir, 'fresh.sqlite');
        assert.throws(() => new SqliteStore(fresh, proposedPolicy), /V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED/);
        assert.throws(() => statSync(fresh), { code: 'ENOENT' });
      } finally { rmSync(dir, { recursive: true, force: true }); }
    });
  test('pure: approved U1 checks coexist with retained and D8-amended CHECKs', () => {
    assert.equal(Object.values(V2_U1_CHECKS).flat().length, 8);
    for (const check of Object.values(V2_U1_CHECKS).flat()) assert.match(check, /IS TRUE\)$/);
    for (const table of Object.keys(V2_TABLE_SQL) as (keyof typeof V2_TABLE_SQL)[]) {
      for (const check of V2_INHERITED_CHECKS[table]) assert.ok(V2_TABLE_SQL[table].includes(check));
      assert.deepEqual(V2_DECLARATIONS[table].map(d => d.split(' ')[0]), V2_COLUMNS[table]);
      assert.match(V2_TABLE_SQL[table], /\) STRICT;$/);
    }
    assert.match(V2_TABLE_SQL.records, /CONSTRAINT r_publication CHECK/);
    assert.match(V2_TABLE_SQL.records, /CONSTRAINT r_payload CHECK/);
    assert.equal(V2_EXPECTED_PHYSICAL_CATALOG.guards.complete, false, 'denial-only design is not an enabling specification');
    assert.ok(V2_EXPECTED_PHYSICAL_CATALOG.guards.definitions.length > 0);
    assert.ok(!V2_UNRESOLVED.some(s => /U1_LITERAL/.test(s)));
    assert.equal(V2_SCRATCH_PROTOCOL.specification, 'SOURCE-RESOLVED');
    assert.equal(V2_SCRATCH_PROTOCOL.stages.length, 8);
    assert.equal(V2_SCRATCH_PROTOCOL.provider, 'ENGINEERING-TRANSLATION-OPEN');
  });
  // Pure lexical/structural fixtures only: not native SQLite evidence.
  test('pure: catalog SQL refuses non-string representations before coercion or scanning', () => {
    const invoke = catalogSqlTokens as (...args: unknown[]) => readonly string[];
    const refuses = (...args: unknown[]) => {
      let returned = false;
      assert.throws(() => { invoke(...args); returned = true; },
        { message: 'MALFORMED_CATALOG_SQL_INPUT' });
      assert.equal(returned, false, 'no empty or partial token result after refusal');
    };
    refuses(); // Missing argument, distinct from explicitly supplied undefined.
    for (const value of [undefined, null, 0, 1, NaN, Infinity, true, false,
      [], ['CHECK'], {}, Symbol('sql'), 0n, new String('CHECK'), () => 'CHECK']) refuses(value);
    let invoked = 0;
    const trap = () => { invoked++; throw new Error('invalid input hook ran'); };
    for (const value of [
      { get length() { return trap(); } },
      { length: 1, toString: trap },
      { length: 1, valueOf: trap },
      { length: 1, [Symbol.toPrimitive]: trap },
      { get toString() { return trap(); } },
      { get valueOf() { return trap(); } },
      { get [Symbol.toPrimitive]() { return trap(); } },
    ]) refuses(value);
    assert.equal(invoked, 0);
  });
  test('pure: catalog SQL retains empty input comments whitespace and one terminal semicolon', () => {
    for (const sql of ['', ' \t\r\n', '-- line comment', '/* block comment */', ';', ' ; -- tail\n']) {
      assert.deepEqual(catalogSqlTokens(sql), []);
    }
    const tokens = ['CHECK', '(', 'x', '>=', '1', 'AND', 'y', '<>', '2', '||', 'z', ')'];
    assert.deepEqual(catalogSqlTokens('CHECK(x>=1 AND y<>2||z);'), tokens);
    assert.deepEqual(catalogSqlTokens(' \nCHECK/*format*/ ( x >= 1 -- line\r\nAND y <> 2 || z ) ; /*tail*/'), tokens);
    assert.deepEqual(catalogSqlTokens('x;;'), ['x', ';'], 'only one terminal semicolon is removed');
    assert.deepEqual(catalogSqlTokens('x;y;'), ['x', ';', 'y'], 'interior semicolons remain tokens');
    assert.deepEqual(catalogSqlTokens(')))'), [')', ')', ')'], 'no new parenthesis grammar');
  });
  test('pure: catalog SQL preserves quoted content escapes expressions case and token order', () => {
    const quoted = ["'a''b'", '"a""b"', '`a``b`', '[a b]', "'-- /* ; ( ) */'"];
    assert.deepEqual(catalogSqlTokens(quoted.join(' ')), quoted);
    for (const [a, b] of [
      ["'a b'", "'a  b'"], ['"a b"', '"a  b"'], ['`a b`', '`a  b`'], ['[a b]', '[a  b]'],
      ['x+y', 'y+x'], ['x+1', 'x-1'], ['x*(y+z)', '(x*y)+z'], ['CHECK(x)', 'check(x)'],
    ]) assert.notDeepEqual(catalogSqlTokens(a), catalogSqlTokens(b));
  });
  test('pure: catalog SQL preserves established unclosed-delimiter refusal and comment fallback', () => {
    for (const sql of ["'", '"', '`', '[', "'unfinished", '"unfinished', '`unfinished', '[unfinished']) {
      assert.throws(() => catalogSqlTokens(sql), { message: 'UNSUPPORTED_CATALOG_SQL' });
    }
    // Existing fallback, not an assertion that unfinished comments are valid SQL.
    assert.deepEqual(catalogSqlTokens('/* unfinished'), ['/', '*', 'unfinished']);
    assert.deepEqual(catalogSqlTokens('x/*'), ['x', '/', '*']);
    assert.deepEqual(catalogSqlTokens('*/'), ['*', '/']);
  });
  test('pure: lexical input guard preserves physical comparison and existing SQL type screening', () => {
    const value = physicalShapeFixture(), expected = compareV2PhysicalCatalog(value);
    assert.deepEqual(expected, unresolvedPhysical);
    value.schema[0].sql += ' /* formatting */ -- tail';
    assert.deepEqual(compareV2PhysicalCatalog(value), expected);
    value.schema[0].sql = V2_TABLE_SQL.meta.replace('version INTEGER', 'version TEXT');
    const changed = compareV2PhysicalCatalog(value);
    assert.equal(changed.accepted, false); assert.equal(changed.status, 'INCOMPATIBLE');
    assert.deepEqual(changed.differences, ['SCHEMA_SQL:meta']);
    value.schema[0].sql = "'unfinished";
    assert.throws(() => compareV2PhysicalCatalog(value), { message: 'UNSUPPORTED_CATALOG_SQL' });
    let invoked = 0;
    value.schema[0].sql = { toString() { invoked++; throw new Error('SQL coercion ran'); } };
    assert.throws(() => compareV2PhysicalCatalog(value), /MALFORMED_PHYSICAL_CATALOG/);
    assert.equal(invoked, 0);
  });
  test('pure: literal-aware catalog comparison preserves CHECKs, defaults and generated expressions', () => {
    assert.deepEqual(catalogSqlTokens("CHECK (x = 'a b');"), catalogSqlTokens("CHECK/*format*/(x='a b')"));
    assert.notDeepEqual(catalogSqlTokens("CHECK (x = 'a b')"), catalogSqlTokens("CHECK (x = 'a  b')"));
    assert.notDeepEqual(catalogSqlTokens('x INTEGER'), catalogSqlTokens('x INTEGER DEFAULT 0'));
    assert.notDeepEqual(catalogSqlTokens('x TEXT'), catalogSqlTokens('x TEXT COLLATE NOCASE'));
    assert.throws(() => catalogSqlTokens("CHECK (x='unterminated)"), /UNSUPPORTED_CATALOG_SQL/);
    const state = V2_INHERITED_CHECKS.permits.find(s => s.startsWith('CONSTRAINT t_permits_state CHECK'))!;
    const phase = V2_INHERITED_CHECKS.permits.find(s => s.startsWith('CONSTRAINT t_permits_state_phase CHECK'))!;
    assert.equal(state.replace(`, 'RESOLVED_EXISTING'`, ''), c2PermitState);
    assert.equal(phase.replace(d8PhaseBranch, ''), c2PermitStatePhase);
    assert.match(V2_INHERITED_CHECKS.permits.find(s => s.startsWith('CONSTRAINT t_permits_phase_fields'))!,
      /last_confirmed_phase = 'RESERVED' AND record_id IS NULL AND retained_record_id IS NULL/);
  });
  test('pure: catalog query shapes count composite FK parts and index auxiliary rows without assuming guards', () => {
    const q = V2_CATALOG_QUERY_SHAPES;
    assert.deepEqual(q.schema, { columns: 4, knownRows: 63, expectedRows: null });
    assert.equal(q.tables.length, 9);
    assert.equal(q.indexes.length, 54);
    const shapes = [...q.tables.flatMap(t => [t.table_xinfo, t.foreign_key_list, t.index_list]),
      ...q.indexes.map(i => i.index_xinfo), q.metadata, q.applicationId, q.userVersion];
    assert.equal(shapes.length + 2, 86); // schema and trusted-schema control
    assert.equal(shapes.reduce((n, s) => n + s.expectedRows, q.schema.knownRows), 655);
    assert.equal(shapes.reduce((n, s) => n + s.expectedRows * s.columns, q.schema.knownRows * q.schema.columns), 4225);
    assert.ok(Object.isFrozen(q) && q.tables.every(t => Object.isFrozen(t.foreign_key_list))
      && q.indexes.every(i => Object.isFrozen(i.index_xinfo)));
  });
  test('pure: catalog accounting refuses excess measured output and buffer without claiming capacity', () => {
    const output = inspectionOutputAccounting(proposedPolicy);
    const atLimit = {};
    assert.equal(output.retain(atLimit, proposedPolicy.maxInspectionOutputBytes), atLimit);
    assert.throws(() => output.retain({}, 1), /INSPECTION_OUTPUT_LIMIT/);
    assert.deepEqual(output.status(), { outputBytes: proposedPolicy.maxInspectionOutputBytes, bufferBytes: 0,
      refused: true, complete: false, capacityStatus: 'NOT_RESERVED' });
    const buffer = inspectionOutputAccounting(proposedPolicy);
    assert.throws(() => buffer.withBuffer(proposedPolicy.maxInspectionBufferBytes + 1,
      () => assert.fail('over-limit allocation must not run')), /INSPECTION_BUFFER_LIMIT/);
    assert.deepEqual(buffer.status(), { outputBytes: 0, bufferBytes: 0, refused: true, complete: false,
      capacityStatus: 'NOT_RESERVED' });
  });
  test('pure: private-reader refuses unmeasured native output before preparing any statement', () => {
    const reads: string[] = [];
    const reader: PrivateCatalogReader = { prepare(sql) {
      reads.push(sql);
      return {
        run() { throw new Error('writes forbidden by test control'); },
        get() { return { trusted_schema: 1 }; },
        all() { throw new Error('catalog must not be inspected'); },
      };
    } };
    assert.throws(() => inspectPrivateV2Catalog(reader), /V2_CATALOG_OUTPUT_MEASUREMENT_UNRESOLVED/);
    assert.deepEqual(reads, []);
    // Even looking up prepare on an already-open reader would cross the boundary.
    assert.throws(() => inspectPrivateV2Catalog({ get prepare() {
      return assert.fail('no reader property may be accessed');
    } }), /V2_CATALOG_OUTPUT_MEASUREMENT_UNRESOLVED/);
    assert.equal(v2OpeningDisposition().writable, false);
  });

  const admissionFixture = {
    length: V2_CATALOG_SOURCE_FLOORS.retainedDdlStatementBytes * 4,
    // CREATE also prepares internal SQL containing the DDL as a quoted value.
    // Allow fixture construction headroom for escaping and the internal statement.
    sqlLength: 2 * V2_CATALOG_SOURCE_FLOORS.retainedDdlStatementBytes + 1024,
    column: V2_CATALOG_SOURCE_FLOORS.column,
    exprDepth: 1000, compoundSelect: 500, vdbeOp: 250000000, functionArg: 1000,
    attach: 0, likePatternLength: 50000, variableNumber: 32766, triggerDepth: 1000,
  } satisfies V2SqliteLimits; // Fixture inputs only; the numeric defaults are not proposed V2 limits.

  test('u2-a3: source floors and effective readback fail closed', () => {
    assert.deepEqual(V2_CATALOG_SOURCE_FLOORS.tables.map(t => [t.name, t.count]), [
      ['meta', 7], ['scopes', 5], ['sessions', 6], ['streams', 13], ['rides', 2],
      ['permits', 24], ['records', 24], ['invocations', 45], ['invocation_evidence', 48],
    ]);
    assert.equal(V2_CATALOG_SQL_PLAN.length, 86);
    assert.equal(V2_CATALOG_SOURCE_FLOORS.column, 48);
    assert.equal(V2_CATALOG_SOURCE_FLOORS.indexKeyColumns, 10);
    assert.equal(V2_CATALOG_SOURCE_FLOORS.indexRecordColumns, 11);
    assert.equal(V2_CATALOG_SOURCE_FLOORS.resultColumns, 8);
    assert.equal(V2_CATALOG_SOURCE_FLOORS.generatedFunctionArguments, 84);
    verifyV2SqliteLimits(admissionFixture, { ...admissionFixture });
    for (const key of V2_SQLITE_LIMIT_NAMES) {
      const { [key]: _, ...missing } = admissionFixture;
      assert.throws(() => verifyV2SqliteLimits(admissionFixture, missing), /CATALOG_LIMIT_READBACK_MISMATCH/);
      assert.throws(() => verifyV2SqliteLimits(admissionFixture, { ...admissionFixture, [key]: admissionFixture[key] + 1 }),
        /CATALOG_LIMIT_READBACK_MISMATCH/);
    }
    const below = { ...admissionFixture, column: 47 };
    assert.throws(() => verifyV2SqliteLimits(below, below), /CATALOG_LIMIT_BELOW_SOURCE_FLOOR/);
  });

  test('u2-a3: storage envelope is conditional and unknown schema cardinality refuses a row step', () => {
    assert.deepEqual(v2SchemaStorageEnvelope(3), { schemaObjectCeiling: 6132n, schemaSqlStorageByteCeiling: 12288n });
    assert.throws(() => v2SchemaStorageEnvelope(0), /CATALOG_PAGE_COUNT_UNPROVED/);
    assert.throws(() => planV2CatalogRowStep({
      expectedRows: V2_CATALOG_QUERY_SHAPES.schema.expectedRows, columns: 4,
      retainedRows: 0, retainedBytes: 0, peakNextRowBytes: 4, availablePeakBytes: 64,
    }), /CATALOG_SCHEMA_OBJECT_BOUND_UNRESOLVED/);
  });

  test('u2-a3: reserve an overflow probe before reading and reject incomplete or excessive observations', () => {
    const state = { expectedRows: 1, columns: 4, retainedRows: 0, retainedBytes: 60,
      peakNextRowBytes: 30, availablePeakBytes: 100 };
    const step = planV2CatalogRowStep(state);
    assert.equal(step.requiredPeakBytes, 90);
    assert.throws(() => step.accept(null), /CATALOG_QUERY_INCOMPLETE/);
    const row = ['sql', new Uint8Array(1), 1n, null];
    assert.throws(() => step.accept({ row, retainedRowBytes: 31 }), /CATALOG_ROW_BOUND_VIOLATED/);
    assert.throws(() => step.accept({ row: [...row, 1], retainedRowBytes: 10 }), /INVALID_CATALOG_ROW_SHAPE/);
    assert.throws(() => step.accept({ row: ['sql', [], 1n, null], retainedRowBytes: 10 }), /INVALID_CATALOG_ROW_VALUE/);
    const added = step.accept({ row, retainedRowBytes: 20 });
    assert.deepEqual(added, { retainedRows: 1, retainedBytes: 80, complete: false });
    assert.throws(() => planV2CatalogRowStep({ ...state, ...added }), /CATALOG_PROBE_BUDGET_EXCEEDED/);
    const reserved = planV2CatalogRowStep({ ...state, ...added, availablePeakBytes: 110 });
    assert.equal(reserved.requiredPeakBytes, 110);
    assert.throws(() => reserved.accept({ row, retainedRowBytes: 20 }), /CATALOG_QUERY_ROW_OVERFLOW/);
    assert.deepEqual(reserved.accept(null), { ...added, complete: true });
  });

  type AdmissionMemoryDb = {
    limits: Record<string, number>;
    prepare(sql: string): { get(): unknown; run(): unknown; columns(): unknown[];
      setReturnArrays(v: boolean): void; iterate(): IterableIterator<unknown[]>; close(): void };
    exec(sql: string): void;
    serialize(): Uint8Array;
    deserialize(bytes: Uint8Array): void;
    close(): void;
  };
  function admissionMemoryDb(limits: V2SqliteLimits): AdmissionMemoryDb {
    assert.equal(process.version, 'v26.13.0');
    assert.equal(process.platform, 'linux');
    assert.equal(process.arch, 'x64');
    assert.equal(createHash('sha256').update(readFileSync(process.execPath)).digest('hex'),
      '0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b');
    const { Database } = sqlite as unknown as { Database: new (path: string, options: object) => AdmissionMemoryDb };
    return new Database(':memory:', { limits, allowExtension: false, enableDoubleQuotedStringLiterals: false });
  }

  test('u2-a3: admitted binding limit keys and their own descriptors', () => {
    const db = admissionMemoryDb(admissionFixture);
    try {
      const effective = db.limits;
      const keys = Reflect.ownKeys(effective);
      const descriptors = Object.getOwnPropertyDescriptors(effective);
      console.log('u2-a3 limit properties', keys, descriptors);
      verifyV2SqliteLimits(admissionFixture, effective);
      assert.equal(Object.hasOwn(effective, 'schema'), false);
      assert.equal(Object.hasOwn(effective, 'triggerSteps'), false);
      for (const key of V2_SQLITE_LIMIT_NAMES) {
        assert.ok(descriptors[key]);
        const value = admissionFixture[key];
        db.limits[key] = value > 0 ? value - 1 : 1;
        assert.notEqual(db.limits[key], value);
        db.limits[key] = value;
        assert.equal(db.limits[key], value);
      }
    } finally { db.close(); }
  });

  test('u2-a3: cold retained schema and fixed projections at source-derived column width', () => {
    const origin = admissionMemoryDb(admissionFixture);
    let image: Uint8Array;
    try {
      verifyV2SqliteLimits(admissionFixture, origin.limits);
      for (const sql of [...Object.values(V2_TABLE_SQL), ...V2_INDEX_SQL]) {
        origin.exec(sql);
      }
      origin.exec(`INSERT INTO meta VALUES (1,2,'${V2_METADATA.schema_identity}','u2-a3-fixture',1,1,'{}')`);
      image = origin.serialize();
    } finally { origin.close(); }
    const cold = admissionMemoryDb(admissionFixture);
    try {
      verifyV2SqliteLimits(admissionFixture, cold.limits);
      cold.deserialize(image);
      cold.exec('PRAGMA trusted_schema=OFF');
      verifyV2SqliteLimits(admissionFixture, cold.limits);
      for (const q of V2_CATALOG_SQL_PLAN) {
        const statement = cold.prepare(q.sql);
        try {
          assert.equal(statement.columns().length, q.columns, q.sql);
          statement.setReturnArrays(true);
          let count = 0;
          const limit = q.expectedRows ?? V2_CATALOG_QUERY_SHAPES.schema.knownRows; // no guards in this fixture
          for (const row of statement.iterate()) {
            assert.ok(++count <= limit, q.sql);
            assert.equal(row.length, q.columns, q.sql);
          }
          assert.equal(count, limit, q.sql);
        } finally { statement.close(); }
      }
    } finally { cold.close(); }
    const narrow = admissionMemoryDb({ ...admissionFixture, column: admissionFixture.column - 1 });
    try {
      const tooWide = () => {
        narrow.deserialize(image);
        narrow.prepare('SELECT name FROM sqlite_schema').get();
      };
      assert.throws(tooWide, /too many columns/i);
    } finally { narrow.close(); }
  });

  test('u2-a3: engine refuses oversized projections, SQL, values and packed records', () => {
    const db = admissionMemoryDb(admissionFixture);
    try {
      verifyV2SqliteLimits(admissionFixture, db.limits);
      assert.throws(() => db.prepare(`SELECT ${Array(admissionFixture.column + 1).fill('1').join(',')}`),
        /too many columns/i);
      assert.throws(() => db.prepare('SELECT 1'.padEnd(admissionFixture.sqlLength + 32)), /string or blob too big/i);
      db.exec('CREATE TABLE value_limit (a BLOB, b BLOB)');
      db.limits.length = 128; // Disposable isolated limit test, not an inspection configuration.
      assert.equal(db.limits.length, 128);
      assert.throws(() => db.prepare('SELECT zeroblob(129)').get(), /string or blob too big/i);
      assert.throws(() => db.prepare('SELECT hex(zeroblob(80))').get(), /string or blob too big/i);
      assert.throws(() => db.prepare('INSERT INTO value_limit VALUES (zeroblob(80),zeroblob(80))').run(),
        /string or blob too big/i);
      db.prepare('INSERT INTO value_limit VALUES (zeroblob(20),zeroblob(20))').run();
    } finally { db.close(); }
  });

  type FixtureDatabase = PrivateCatalogReader & { exec(sql: string): void; close(): void };
  const nativeApi = sqlite as unknown as {
    Database: new (path: string, options?: Record<string, unknown>) => FixtureDatabase; Statement: Function;
  };
  // Source-only native cases. Nothing in this task evaluates this gate or loads
  // SQLite. Later execution must use this exact executable and actual exports;
  // the engine/source identity is asserted on the private connection before DDL.
  const admittedNative = process.version === 'v26.13.0' && process.platform === 'linux' && process.arch === 'x64'
    && createHash('sha256').update(readFileSync(process.execPath)).digest('hex')
      === '0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b'
    && typeof nativeApi.Database === 'function' && typeof nativeApi.Statement === 'function';
  function assertNativeEngine(db: PrivateCatalogReader) {
    const row = db.prepare('SELECT sqlite_version() AS version,sqlite_source_id() AS sourceId').get()!;
    assert.equal(row.version, '3.54.0');
    assert.equal(row.sourceId, '2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3');
  }
  // Verbatim historical const schema from sqlite.node.ts at the authorized
  // reference 978ffe9ff76cbf2bde0c049baba7c40f2aabffcf. Not a V2 initializer.
  const historicalV1Schema = `
CREATE TABLE meta(id INTEGER PRIMARY KEY CHECK(id=1),version INTEGER NOT NULL,incarnation TEXT NOT NULL,
 next_namespace INTEGER NOT NULL,next_publication INTEGER NOT NULL,policy TEXT NOT NULL);
CREATE TABLE scopes(key TEXT PRIMARY KEY,account_key TEXT NOT NULL,ride_key TEXT NOT NULL,epoch INTEGER NOT NULL,revoked INTEGER NOT NULL);
CREATE TABLE sessions(id TEXT PRIMARY KEY,scope_key TEXT NOT NULL REFERENCES scopes(key),state TEXT NOT NULL,
 recovery_epoch INTEGER NOT NULL DEFAULT 1,manifest TEXT);
CREATE TABLE streams(id TEXT PRIMARY KEY,session_id TEXT NOT NULL REFERENCES sessions(id),epoch INTEGER NOT NULL,
 verifier TEXT NOT NULL,claimed INTEGER NOT NULL DEFAULT 0,clean_close TEXT);
CREATE TABLE records(id TEXT PRIMARY KEY,session_id TEXT NOT NULL REFERENCES sessions(id),
 stream_id TEXT NOT NULL REFERENCES streams(id),ride_key TEXT NOT NULL,sequence INTEGER NOT NULL,kind TEXT NOT NULL,
 transport TEXT NOT NULL,bytes BLOB,digest TEXT NOT NULL,length INTEGER NOT NULL,
 preparing_epoch INTEGER NOT NULL,published INTEGER NOT NULL DEFAULT 0,commit_id TEXT,
 ordinal INTEGER,recovered INTEGER NOT NULL DEFAULT 0,purged INTEGER NOT NULL DEFAULT 0,
 CHECK((published=0 AND commit_id IS NULL AND ordinal IS NULL) OR
 (published=1 AND commit_id IS NOT NULL AND ordinal IS NOT NULL)),
 CHECK((purged=0 AND bytes IS NOT NULL) OR (purged=1 AND bytes IS NULL)));
CREATE TABLE rides(key TEXT PRIMARY KEY,next_ordinal INTEGER NOT NULL);
CREATE INDEX records_session ON records(session_id,id);
CREATE INDEX records_pending ON records(session_id,published,id);
CREATE UNIQUE INDEX publication_identity ON records(commit_id) WHERE commit_id IS NOT NULL;
CREATE UNIQUE INDEX ride_sequence ON records(ride_key,ordinal) WHERE ordinal IS NOT NULL;
`;
  function fileImages(path: string) {
    return ['', '-wal', '-shm', '-journal'].map(suffix => {
      const file = path + suffix;
      if (!existsSync(file)) return { file, present: false };
      // Linux owner-created fixture files: evidence reads must not change atime.
      const fd = openSync(file, constants.O_RDONLY | constants.O_NOATIME);
      let bytes: Buffer;
      try { bytes = readFileSync(fd); } finally { closeSync(fd); }
      const st = statSync(file);
      const fields = ['dev', 'ino', 'mode', 'nlink', 'uid', 'gid', 'rdev', 'size', 'blksize', 'blocks',
        'atimeMs', 'mtimeMs', 'ctimeMs', 'birthtimeMs'] as const;
      return { file, present: true, bytes, metadata: fields.map(k => [k, st[k]]) };
    });
  }
  for (const mode of ['WAL', 'DELETE'] as const) {
    test(`native: real historical V1 ${mode} fixture refuses V2 open without changing any original file`,
      { skip: !admittedNative }, () => {
        const dir = mkdtempSync(join(tmpdir(), 'p212-real-v1-'));
        const path = join(dir, 'v1.sqlite');
        const db = new nativeApi.Database(path, { enableLoadExtension: false });
        try {
          assertNativeEngine(db);
          db.exec(`PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON; PRAGMA journal_mode=${mode}; PRAGMA wal_autocheckpoint=0;`);
          db.exec(historicalV1Schema);
          db.exec(`INSERT INTO meta VALUES(1,1,'historical-v1-fixture',1,1,'{}')`);
          // Keep real native WAL/SHM or rollback-journal state stable throughout
          // refusal; no checkpoint or connection-close occurs between images.
          db.exec('BEGIN IMMEDIATE; UPDATE meta SET next_namespace=2');
          assert.ok(existsSync(path + (mode === 'WAL' ? '-wal' : '-journal')));
          if (mode === 'WAL') assert.ok(existsSync(path + '-shm'));
          const fd = openSync(path, constants.O_RDONLY | constants.O_NOATIME);
          try { assert.equal(readFileSync(fd).subarray(0, 16).toString('binary'), 'SQLite format 3\u0000'); }
          finally { closeSync(fd); }
          const before = fileImages(path);
          assert.throws(() => new SqliteStore(path, proposedPolicy),
            /V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED/);
          assert.deepEqual(fileImages(path), before);
          const fresh = join(dir, 'fresh.sqlite');
          assert.throws(() => new SqliteStore(fresh, proposedPolicy),
            /V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED/);
          for (const image of fileImages(fresh)) assert.equal(image.present, false);
          assert.deepEqual(fileImages(path), before);
          db.exec('ROLLBACK');
        } finally { try { db.close(); } finally { rmSync(dir, { recursive: true, force: true }); } }
      });
  }
  test('native: real private D8-aware V2 catalog matches physical definitions but cannot accept missing guards',
    { skip: 'DEFERRED: catalog output byte rule and bounded native materialization unresolved' }, () => {
      const dir = mkdtempSync(join(tmpdir(), 'p212-v2-catalog-'));
      const db = new nativeApi.Database(join(dir, 'private.sqlite'), { enableLoadExtension: false });
      try {
        assertNativeEngine(db);
        db.exec('PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON; PRAGMA application_id=0x52414532; PRAGMA user_version=2;');
        db.exec(V2_RETAINED_SCHEMA_SQL);
        db.prepare('INSERT INTO meta VALUES(1,2,?,?,1,1,?)')
          .run(V2_METADATA.schema_identity, 'private-catalog-fixture', '{}');
        const actual = inspectPrivateV2Catalog(db);
        const before = JSON.stringify(actual);
        const result = compareV2PhysicalCatalog(actual);
        assert.deepEqual(result.differences, [], 'physical candidate only; not operational acceptance');
        assert.equal(result.accepted, false);
        assert.equal(result.status, 'UNRESOLVED');
        assert.equal(JSON.stringify(actual), before);
        assert.equal(actual.schema.filter(o => o.type === 'table').length, 9);
        assert.equal(actual.schema.filter(o => o.type === 'index').length, 54);
        // These mutate READ observations, not SQL or database facts. The actual
        // baseline above comes from SQLite, not from the expected manifest.
        for (const [table, from, to] of [
          ['records', "('PREPARED','PUBLISHED')", "('PREPARED','PUBLISHED','BOUND')"],
          ['streams', 'closed_writer_epoch INTEGER', 'closed_writer_epoch INTEGER DEFAULT 0'],
          ['permits', 'ELSE NULL END', 'ELSE 0 END'],
          ['invocations', "'PUBLISHED_IDENTITY_PURGED'", "'NONE'"],
          ['records', 'NOT DEFERRABLE INITIALLY IMMEDIATE', 'DEFERRABLE INITIALLY DEFERRED'],
        ]) {
          const schema = actual.schema.map(o => o.name === table ? { ...o, sql: o.sql.replace(from, to) } : o);
          assert.notDeepEqual(schema, actual.schema);
          assert.equal(compareV2PhysicalCatalog({ ...actual, schema }).status, 'INCOMPATIBLE');
        }
        const schema = [...actual.schema, { type: 'trigger', name: 'unapproved', tbl_name: 'records', sql: 'not executed' }];
        assert.equal(compareV2PhysicalCatalog({ ...actual, schema }).status, 'INCOMPATIBLE');
      } finally { try { db.close(); } finally { rmSync(dir, { recursive: true, force: true }); } }
    });
  // TARGETED D8 CASES: AUTHORED, UNEXECUTED. Direct private SQL controls below
  // test CHECK/FK/index enforcement, not a Unit 3 operation runner, authority,
  // accounting, replay protocol or a qualified operational history.
  type FixtureRow = Record<string, Binding>;
  const row = (fields: readonly string[], values: FixtureRow): FixtureRow =>
    Object.fromEntries(fields.map(k => [k, Object.hasOwn(values, k) ? values[k] : null]));
  const image = (fields: readonly string[], values: FixtureRow) =>
    JSON.stringify(Object.fromEntries(fields.map(k => [k, values[k]])));
  const eventId = (invocation: string, n: number) => `raw-invocation-event:v1:${JSON.stringify([invocation, n])}`;
  function insertRow(db: FixtureDatabase, table: 'permits' | 'invocations' | 'invocation_evidence' | 'records',
    fields: readonly string[], values: FixtureRow) {
    db.prepare(`INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`)
      .run(...fields.map(k => values[k]));
  }
  function updateRow(db: FixtureDatabase, table: 'permits' | 'invocations' | 'invocation_evidence' | 'records',
    id: string, values: FixtureRow) {
    const fields = Object.keys(values);
    db.prepare(`UPDATE ${table} SET ${fields.map(k => `${k}=?`).join(',')} WHERE ${table === 'invocation_evidence' ? 'event_id' : 'id'}=?`)
      .run(...fields.map(k => values[k]), id);
  }
  function withPrivateCatalog(sql: string, body: (db: FixtureDatabase) => void) {
    const dir = mkdtempSync(join(tmpdir(), 'p212-d8-private-'));
    const db = new nativeApi.Database(join(dir, 'control.sqlite'), { enableLoadExtension: false });
    try {
      assertNativeEngine(db);
      db.exec('PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON; PRAGMA application_id=0x52414532; PRAGMA user_version=2;');
      db.exec(sql);
      body(db);
    } finally { try { db.close(); } finally { rmSync(dir, { recursive: true, force: true }); } }
  }
  function d8Fixture(db: FixtureDatabase, published: boolean) {
    const bytes = Buffer.from('D8 catalog-control bytes, not a qualified transport Envelope');
    const candidate = { record_id: 'd8-record', sequence: 1, kind: 'CAPTURE_EVENT',
      candidate_length: bytes.length, candidate_digest: createHash('sha256').update(bytes).digest('hex') };
    const observed = { candidate_record_id: candidate.record_id, candidate_sequence: candidate.sequence,
      candidate_kind: candidate.kind, candidate_length: candidate.candidate_length, candidate_digest: candidate.candidate_digest };
    const initialInvocation = (id: string, n: number) => row(INVOCATION_FIELDS, {
      id, scope_key: 'scope', session_id: 'session', stream_id: 'stream', origin: 'COORDINATOR',
      original_writer_epoch: 1, invocation_no: n, creation_counter: n, core_admitted: 1,
      resolution_relationship: 'NONE', disposition: 'AWAITING_CANDIDATE', settled: 0,
      capture_fact: 'PENDING', storage_status: 'PENDING', failure_observed: 0,
      reserve_record: 1, reserve_ride: 1, reserved_payload_bytes: bytes.length,
      reserved_evidence_events: 2, reserved_evidence_bytes: 200, head_event_no: 1, head_event_id: eventId(id, 1),
    });
    function journal(invocation: FixtureRow, type: string, extra: FixtureRow = {}) {
      return row(JOURNAL_FIELDS, {
        event_id: invocation.head_event_id, invocation_id: invocation.id, event_no: invocation.head_event_no,
        event_type: type, actor_category: 'CORE_WRITER', scope_key: 'scope', session_id: 'session',
        stream_id: 'stream', original_writer_epoch: 1, evidence_kind: 'DURABLE_ADMISSION',
        comparison_result: 'NOT_PERFORMED', granted_evidence_events: 0, granted_evidence_bytes: 0,
        result_projection: image(INVOCATION_FIELDS, invocation), ...extra,
      });
    }
    function admit(invocation: FixtureRow) {
      // Only the retained Journal->Invocation edge is deferred here; the
      // Invocation->head edge remains immediate. No global deferral switch.
      insertRow(db, 'invocation_evidence', JOURNAL_FIELDS, journal(invocation, 'INVOCATION_ADMITTED'));
      insertRow(db, 'invocations', INVOCATION_FIELDS, invocation);
    }
    db.exec(`BEGIN;
      INSERT INTO meta VALUES(1,2,'RAHAL_RAW_EVIDENCE_SQLITE_V2','d8-control',3,8,'{}');
      INSERT INTO scopes VALUES('scope','account','ride',1,0);
      INSERT INTO rides VALUES('ride',12);
      INSERT INTO sessions VALUES('session','scope','OPEN',1,NULL,'ride');
      INSERT INTO streams VALUES('stream','session',1,'verifier',1,NULL,'OPEN','LIVE',3,NULL,NULL,NULL,NULL);`);
    const creator = initialInvocation('creator', 1);
    admit(creator);
    const bound = row(PERMIT_FIELDS, {
      id: 'p0', session_id: 'session', stream_id: 'stream', creating_invocation_id: 'creator',
      writer_epoch: 1, origin: 'COORDINATOR', state: 'BOUND', last_confirmed_phase: 'BOUND',
      ...candidate, reserve_record: 1, reserve_ride: 1, reserved_payload_bytes: bytes.length,
      last_event_id: creator.head_event_id,
    });
    insertRow(db, 'permits', PERMIT_FIELDS, bound);
    const preparedEvent = eventId('creator', 2);
    const record = row(V2_COLUMNS.records, {
      id: candidate.record_id, session_id: 'session', stream_id: 'stream', ride_key: 'ride',
      sequence: 1, kind: candidate.kind, transport: 'RAHAL_RAW_ENVELOPE_JSON_V1', bytes,
      digest: candidate.candidate_digest, length: bytes.length, preparing_epoch: 1, published: 0,
      recovered: 0, purged: 0, owner_permit_id: 'p0', lifecycle_state: 'PREPARED', confirmed_phase: 'PREPARED',
      preparing_invocation_id: 'creator', preparation_event_id: preparedEvent,
    });
    insertRow(db, 'records', V2_COLUMNS.records, record);
    let owner = { ...bound, state: 'PREPARED', last_confirmed_phase: 'PREPARED',
      retained_record_id: candidate.record_id, reserve_record: 0, reserve_ride: 0,
      reserved_payload_bytes: 0, last_event_id: preparedEvent };
    // Last-event FK stays immediate: point it only after the event is inserted.
    updateRow(db, 'permits', 'p0', { ...owner, last_event_id: bound.last_event_id });
    let ownerInvocation = { ...creator, ...observed, adapter_capture_admitted: 1,
      canonical_permit_id: 'p0', canonical_record_id: candidate.record_id,
      resolution_relationship: 'CREATED_OWNER', disposition: 'CANDIDATE_RESOLVED', capture_fact: 'CANDIDATE_KNOWN',
      storage_status: 'PREPARED', reserve_record: 0, reserve_ride: 0, reserved_payload_bytes: 0,
      head_event_no: 2, head_event_id: preparedEvent };
    insertRow(db, 'invocation_evidence', JOURNAL_FIELDS, journal(ownerInvocation, 'CANDIDATE_PREPARED', {
      ...observed, canonical_permit_id: 'p0', canonical_record_id: candidate.record_id,
      affected_permit_id: 'p0', permit_before: image(PERMIT_FIELDS, bound), permit_after: image(PERMIT_FIELDS, owner),
      evidence_kind: 'RETAINED_CANONICAL_CUSTODY',
    }));
    updateRow(db, 'permits', 'p0', owner);
    updateRow(db, 'invocations', 'creator', ownerInvocation);
    if (published) {
      const publicationEvent = eventId('creator', 3);
      const receipt = { receipt_record_id: candidate.record_id, receipt_commit_id: 'existing-commit',
        receipt_ordinal: 11, receipt_length: bytes.length };
      const before = owner;
      owner = { ...owner, state: 'PUBLISHED', last_confirmed_phase: 'PUBLISHED', last_event_id: publicationEvent };
      updateRow(db, 'records', candidate.record_id, { published: 1, lifecycle_state: 'PUBLISHED',
        confirmed_phase: 'PUBLISHED', commit_id: 'existing-commit', ordinal: 11,
        publication_invocation_id: 'creator', publication_event_id: publicationEvent, publication_counter: 7 });
      updateRow(db, 'permits', 'p0', { ...owner, last_event_id: before.last_event_id });
      ownerInvocation = { ...ownerInvocation, ...receipt, storage_status: 'PUBLISHED', head_event_no: 3, head_event_id: publicationEvent };
      insertRow(db, 'invocation_evidence', JOURNAL_FIELDS, journal(ownerInvocation, 'PUBLICATION_COMMITTED', {
        ...observed, canonical_permit_id: 'p0', canonical_record_id: candidate.record_id,
        evidence_kind: 'PUBLICATION_TRANSACTION', affected_permit_id: 'p0',
        permit_before: image(PERMIT_FIELDS, before), permit_after: image(PERMIT_FIELDS, owner),
        observed_receipt_record_id: candidate.record_id, observed_receipt_commit_id: 'existing-commit',
        observed_receipt_ordinal: 11, observed_receipt_length: bytes.length,
      }));
      updateRow(db, 'permits', 'p0', owner);
      updateRow(db, 'invocations', 'creator', ownerInvocation);
      const acknowledged = { ...ownerInvocation, ack_observed: 1, head_event_no: 4, head_event_id: eventId('creator', 4) };
      insertRow(db, 'invocation_evidence', JOURNAL_FIELDS, journal(acknowledged, 'ACK_OBSERVED', {
        evidence_kind: 'CORE_ACK_OBSERVATION',
      }));
      updateRow(db, 'invocations', 'creator', acknowledged);
    }
    const resolver = initialInvocation('resolver', 2);
    admit(resolver);
    const p1 = row(PERMIT_FIELDS, {
      id: 'p1', session_id: 'session', stream_id: 'stream', creating_invocation_id: 'resolver',
      writer_epoch: 1, origin: 'COORDINATOR', state: 'RESERVED', last_confirmed_phase: 'RESERVED',
      reserve_record: 1, reserve_ride: 1, reserved_payload_bytes: bytes.length, last_event_id: resolver.head_event_id,
    });
    insertRow(db, 'permits', PERMIT_FIELDS, p1);
    db.exec('COMMIT');
    // Baseline is a real committed nine-table catalog with FK checks ON.
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    function canonicalSnapshot() {
      return JSON.stringify({
        owner: db.prepare("SELECT * FROM permits WHERE id='p0'").get(),
        record: db.prepare('SELECT * FROM records').all(),
        creator: db.prepare("SELECT * FROM invocations WHERE id='creator'").get(),
        history: db.prepare("SELECT * FROM invocation_evidence WHERE invocation_id='creator' ORDER BY event_no").all(),
        counters: [db.prepare('SELECT * FROM rides').all(), db.prepare('SELECT * FROM meta').all()],
      });
    }
    const protectedBefore = canonicalSnapshot();
    const matchId = eventId('resolver', 2);
    const matched: FixtureRow = { ...resolver, ...observed, adapter_capture_admitted: 1, canonical_permit_id: 'p0',
      canonical_record_id: candidate.record_id, resolution_relationship: published ? 'EXISTING_PUBLICATION' : 'EXISTING_OWNER',
      disposition: published ? 'EXISTING_PUBLICATION_MATCH' : 'EXISTING_CANDIDATE_MATCH', capture_fact: 'CANDIDATE_KNOWN',
      storage_status: published ? 'PUBLISHED' : 'PREPARED', head_event_no: 2, head_event_id: matchId,
    };
    if (published) Object.assign(matched, { receipt_record_id: candidate.record_id, receipt_commit_id: 'existing-commit',
      receipt_ordinal: 11, receipt_length: bytes.length });
    const match = journal(matched, published ? 'EXISTING_PUBLICATION_MATCHED' : 'EXISTING_CANDIDATE_MATCHED', {
      ...observed, canonical_permit_id: 'p0', canonical_record_id: candidate.record_id,
      comparison_permit_id: 'p0', comparison_record_id: candidate.record_id,
      evidence_kind: published ? 'EXISTING_PUBLICATION' : 'RETAINED_CANONICAL_CUSTODY',
      secondary_evidence_kind: published ? 'RETAINED_CANONICAL_CUSTODY' : null, comparison_result: 'EXACT',
      evidence_invocation_id: 'creator', evidence_event_no: 2,
      observed_receipt_record_id: published ? candidate.record_id : null,
      observed_receipt_commit_id: published ? 'existing-commit' : null,
      observed_receipt_ordinal: published ? 11 : null, observed_receipt_length: published ? bytes.length : null,
    });
    db.exec('BEGIN');
    insertRow(db, 'invocation_evidence', JOURNAL_FIELDS, match);
    updateRow(db, 'permits', 'p1', { state: 'RESOLVED_EXISTING', last_event_id: matchId });
    updateRow(db, 'invocations', 'resolver', matched);
    db.exec('COMMIT');
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    return { candidate, observed, match, p1, resolver, protectedBefore, canonicalSnapshot };
  }
  const d8WrongPhases = ['BOUND', 'PREPARED', 'PUBLISHED'] as const;
  const d8CandidateNonNull = {
    record_id: 'non-owner-candidate', sequence: 2, kind: 'GPS_POSITION_CALLBACK',
    candidate_length: 1, candidate_digest: '1'.repeat(64),
  };
  for (const published of [false, true]) {
    test(`native: D8 ${published ? 'published' : 'prepared'} P0 coexists with non-owning P1; SQL truth table and ownership stay intact`,
      { skip: !admittedNative }, () => withPrivateCatalog(V2_RETAINED_SCHEMA_SQL, db => {
        const f = d8Fixture(db, published);
        const before = db.prepare("SELECT * FROM permits WHERE id='p1'").get()!;
        assert.equal(before.state, 'RESOLVED_EXISTING');
        assert.equal(before.last_confirmed_phase, 'RESERVED');
        for (const key of [...Object.keys(d8CandidateNonNull), 'retained_record_id']) assert.equal(before[key], null);
        // Continuity Audit §4.1: verify INSERT as well as the fixture's UPDATE.
        // Private SQL control only, not an append-only/lifecycle operation.
        db.exec('SAVEPOINT resolver_insert_control');
        try {
          db.prepare("DELETE FROM permits WHERE id='p1'").run();
          insertRow(db, 'permits', PERMIT_FIELDS, row(PERMIT_FIELDS, before));
          assert.deepEqual(db.prepare("SELECT * FROM permits WHERE id='p1'").get(), before);
          assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
        } finally { db.exec('ROLLBACK TO resolver_insert_control; RELEASE resolver_insert_control'); }
        assert.notEqual(before.id, 'p0');
        const invocation = db.prepare("SELECT * FROM invocations WHERE id='resolver'").get()!;
        assert.equal(before.creating_invocation_id, invocation.id);
        for (const [a, b] of [['session_id', 'session_id'], ['stream_id', 'stream_id'],
          ['origin', 'origin'], ['writer_epoch', 'original_writer_epoch']]) assert.equal(before[a], invocation[b]);
        const evidence = db.prepare('SELECT * FROM invocation_evidence WHERE event_id=?').get(f.match.event_id)!;
        for (const [k, v] of Object.entries(f.observed)) {
          assert.equal(invocation[k], v); assert.equal(evidence[k], v);
        }
        assert.deepEqual([evidence.affected_permit_id, evidence.permit_before, evidence.permit_after], [null, null, null]);
        assert.equal(invocation.ack_observed, null, 'canonical creator ACK is never borrowed by the resolver');
        for (const key of ['reserve_record', 'reserve_ride', 'reserved_payload_bytes']) assert.equal(before[key], f.p1[key]);
        for (const key of ['reserve_record', 'reserve_ride', 'reserved_payload_bytes', 'reserved_evidence_events',
          'reserved_evidence_bytes']) assert.equal(invocation[key], f.resolver[key], 'matching alone does not release reservations');
        const reject = (table: 'permits' | 'invocation_evidence', id: string, patch: FixtureRow, error: RegExp, label?: string) => {
          db.exec('SAVEPOINT negative_control');
          try { assert.throws(() => updateRow(db, table, id, patch), error, label); }
          finally { db.exec('ROLLBACK TO negative_control; RELEASE negative_control'); }
        };
        // Owner §4 source-level truth table, executed against the real private
        // nine-table catalog later. Each of the five partial fields is separate.
        const truthTable: { label: string; patch: FixtureRow; error: RegExp | null }[] = [
          { label: 'Valid RESERVED resolver: all five Candidate fields and retained ID NULL',
            patch: { state: 'RESOLVED_EXISTING', last_confirmed_phase: 'RESERVED' }, error: null },
          ...d8WrongPhases.map(phase => ({ label: `Wrong phase ${phase}, Candidate NULL`,
            patch: { last_confirmed_phase: phase }, error: /CHECK constraint failed/ })),
          ...Object.entries(d8CandidateNonNull).map(([key, value]) => ({ label: `Partial Candidate: only ${key} non-NULL`,
            patch: { [key]: value }, error: /CHECK constraint failed: t_permits_candidate_group/ })),
          { label: 'Full Candidate populated at RESERVED', patch: d8CandidateNonNull,
            error: /CHECK constraint failed: t_permits_phase_fields/ },
          { label: 'Retained Record non-NULL', patch: { retained_record_id: f.candidate.record_id },
            error: /CHECK constraint failed/ },
          ...['RESERVED', ...d8WrongPhases].map(phase => ({ label: `Unsupported state at ${phase}`,
            patch: { state: 'UNSUPPORTED', last_confirmed_phase: phase }, error: /CHECK constraint failed: t_permits_state/ })),
        ];
        for (const c of truthTable) {
          if (c.error) reject('permits', 'p1', c.patch, c.error, c.label);
          else updateRow(db, 'permits', 'p1', c.patch);
        }
        for (const failure of ['CONSTRUCTION_NO_CANDIDATE', 'CANDIDATE_NOT_RETAINED']) {
          reject('permits', 'p1', { failure_kind: failure }, /CHECK constraint failed/);
        }
        // Coherent owning shapes cannot bypass the new state/phase restriction.
        reject('permits', 'p1', { ...d8CandidateNonNull, last_confirmed_phase: 'BOUND' },
          /CHECK constraint failed: t_permits_state_phase/);
        for (const phase of ['PREPARED', 'PUBLISHED']) {
          reject('permits', 'p1', { ...f.candidate, retained_record_id: f.candidate.record_id,
            last_confirmed_phase: phase, reserve_record: 0, reserve_ride: 0, reserved_payload_bytes: 0 },
          /CHECK constraint failed: t_permits_state_phase/);
        }
        reject('permits', 'p1', { id: 'p0' }, /UNIQUE constraint failed/);
        reject('permits', 'p1', { creating_invocation_id: 'missing-resolver' }, /FOREIGN KEY constraint failed/);
        reject('permits', 'p1', { creating_invocation_id: 'creator' }, /UNIQUE constraint failed/);
        reject('permits', 'p1', { writer_epoch: 2 }, /FOREIGN KEY constraint failed/);
        reject('permits', 'p1', { origin: 'DIRECT_APPEND' }, /FOREIGN KEY constraint failed/);
        reject('permits', 'p1', { session_id: 'wrong-session' }, /FOREIGN KEY constraint failed/);
        reject('permits', 'p1', { stream_id: 'wrong-stream' }, /FOREIGN KEY constraint failed/);
        // Accepted old BOUND shape reaches the unchanged partial unique indexes.
        reject('permits', 'p1', { ...f.candidate, state: 'BOUND', last_confirmed_phase: 'BOUND' },
          /UNIQUE constraint failed: permits\.(record_id|stream_id)/);
        const corruptPermitPatches: FixtureRow[] = [{ affected_permit_id: 'p0' }, { permit_before: '{}' }, { permit_after: '{}' },
          { affected_permit_id: 'p0', permit_before: '{}', permit_after: '{}' }];
        for (const patch of corruptPermitPatches) {
          reject('invocation_evidence', String(f.match.event_id), patch, /CHECK constraint failed/);
        }
        assert.throws(() => insertRow(db, 'invocation_evidence', JOURNAL_FIELDS, f.match), /UNIQUE constraint failed/);
        assert.equal(db.prepare("SELECT count(*) AS n FROM permits WHERE record_id IS NOT NULL").get()!.n, 1);
        assert.equal(db.prepare('SELECT count(*) AS n FROM records').get()!.n, 1);
        assert.deepEqual(db.prepare("SELECT * FROM permits WHERE id='p1'").get(), before);
        assert.equal(f.canonicalSnapshot(), f.protectedBefore, 'P0, Record, creator, history, receipts and counters unchanged');
      }));
  }
  test('native: all original Permit state/phase/failure/origin CHECK outcomes are preserved',
    { skip: !admittedNative }, () => {
      // Isolated CHECK control, NOT a complete catalog/FK/history qualification.
      // Uses the exact Permit declarations and every Permit CHECK. No production
      // table/index definition is changed; no foreign_keys=OFF is used.
      const states = ['RESERVED', 'BOUND', 'PREPARED', 'PUBLISHED', 'REFUSED', 'KNOWN_FAILURE',
        'INTERRUPTED_UNKNOWN', 'UNRESOLVED', 'QUARANTINED'];
      const cases: FixtureRow[] = [];
      for (const state of states) for (const phase of ['RESERVED', ...d8WrongPhases]) {
        for (const failure of [null, 'CONSTRUCTION_NO_CANDIDATE', 'CANDIDATE_NOT_RETAINED']) {
          for (const origin of ['COORDINATOR', 'DIRECT_APPEND', 'RECOVERY_SURVIVOR']) {
            const active = ['RESERVED', 'BOUND'].includes(phase) && !['REFUSED', 'KNOWN_FAILURE', 'INTERRUPTED_UNKNOWN'].includes(state);
            cases.push(row(PERMIT_FIELDS, {
              id: 'control', session_id: 'session', stream_id: 'stream', creating_invocation_id: 'creator',
              writer_epoch: 1, origin, state, last_confirmed_phase: phase,
              ...row(Object.keys(d8CandidateNonNull), phase === 'RESERVED' ? {} : d8CandidateNonNull),
              retained_record_id: ['PREPARED', 'PUBLISHED'].includes(phase) ? d8CandidateNonNull.record_id : null,
              failure_kind: failure, absence_event_id: failure === 'CANDIDATE_NOT_RETAINED' ? 'absence' : null,
              block_reason: state === 'UNRESOLVED' ? 'STORAGE_UNKNOWN' : state === 'QUARANTINED' ? 'PROTOCOL_VIOLATION' : null,
              resolution_epoch: 1, reserve_record: active ? 1 : 0, reserve_ride: active ? 1 : 0,
              reserved_payload_bytes: active ? d8CandidateNonNull.candidate_length : 0, last_event_id: 'event',
            }));
          }
        }
      }
      const outcomes: boolean[][] = [];
      for (const original of [true, false]) {
        const checks = V2_INHERITED_CHECKS.permits.map(c =>
          original && c === permitState ? c2PermitState : original && c === permitStatePhase ? c2PermitStatePhase : c);
        withPrivateCatalog(`CREATE TABLE permits (${[...V2_DECLARATIONS.permits, ...checks].join(',')}) STRICT;`, db => {
          outcomes.push(cases.map(values => {
            db.exec('DELETE FROM permits');
            try { insertRow(db, 'permits', PERMIT_FIELDS, values); return true; }
            catch (e) { assert.match(String(e), /CHECK constraint failed/); return false; }
          }));
        });
      }
      assert.equal(cases.length, 324);
      assert.ok(outcomes[0].some(Boolean));
      assert.deepEqual(outcomes[1], outcomes[0]);
    });
  test('native: actual catalog distinguishes corrected, C2, altered, missing CHECKs and unexpected objects',
    { skip: 'DEFERRED: catalog output byte rule and bounded native materialization unresolved' }, () => {
      for (const [corrected, original] of [[permitState, c2PermitState], [permitStatePhase, c2PermitStatePhase]]) {
        for (const replacement of [corrected, original, corrected.replace('RESOLVED_EXISTING', 'UNSUPPORTED')]) {
          withPrivateCatalog(V2_RETAINED_SCHEMA_SQL.replace(corrected, replacement), db => {
            db.prepare('INSERT INTO meta VALUES(1,2,?,?,1,1,?)').run(V2_METADATA.schema_identity, 'catalog-control', '{}');
            const differences = compareV2PhysicalCatalog(inspectPrivateV2Catalog(db)).differences;
            assert.equal(differences.includes('SCHEMA_SQL:permits'), replacement !== corrected);
          });
        }
        withPrivateCatalog(V2_RETAINED_SCHEMA_SQL.replace(`${corrected},\n  `, ''), db => {
          assert.ok(compareV2PhysicalCatalog(inspectPrivateV2Catalog(db)).differences.includes('SCHEMA_SQL:permits'));
        });
      }
      withPrivateCatalog(V2_RETAINED_SCHEMA_SQL, db => {
        db.exec('CREATE VIEW d8_unexpected AS SELECT 1 AS value');
        assert.ok(compareV2PhysicalCatalog(inspectPrivateV2Catalog(db)).differences.includes('UNEXPECTED_OBJECT:d8_unexpected'));
      });
    });
  test('pure: unapproved runtime refuses before touching an existing sentinel file',
    { skip: process.version === 'v26.13.0' && process.platform === 'linux' && process.arch === 'x64' }, () => {
      const dir = mkdtempSync(join(tmpdir(), 'p212-runtime-gate-'));
      const path = join(dir, 'sentinel');
      const original = Buffer.from('sentinel is not a native SQLite compatibility fixture');
      try {
        writeFileSync(path, original);
        const before = statSync(path);
        assert.throws(() => new SqliteStore(path, proposedPolicy), /REFERENCE_RUNTIME_MISMATCH/);
        assert.deepEqual(readFileSync(path), original);
        const after = statSync(path);
        assert.equal(after.size, before.size);
        assert.equal(after.mtimeMs, before.mtimeMs);
      } finally { rmSync(dir, { recursive: true, force: true }); }
    });
  // Control-flow faults only. These controls do not parse SQL or emulate a database.
  for (const fault of ['BODY', 'BEFORE_COMMIT', 'COMMIT_BEFORE_EFFECT', 'COMMIT_UNKNOWN',
    'AFTER_COMMIT', 'ROLLBACK', 'DISPOSE', 'DISPOSE_OBSERVER'] as const) {
    test(`pure: transaction disposition ${fault}`, () => {
      const trace: string[] = [];
      const original = new Error(`original ${fault}`);
      let healthy = true, committed = false, possibleBodyEffects = false;
      const controls = {
        begin() { trace.push('begin'); },
        commit() {
          trace.push('commit');
          if (fault === 'COMMIT_BEFORE_EFFECT') throw original;
          committed = true;
          if (fault === 'COMMIT_UNKNOWN') throw original;
        },
        rollback() {
          trace.push('rollback');
          if (['ROLLBACK', 'DISPOSE', 'DISPOSE_OBSERVER'].includes(fault)) throw new Error('rollback failed');
          possibleBodyEffects = false;
        },
        quarantine() { trace.push('quarantine'); healthy = false; },
        dispose() { trace.push('dispose'); if (fault === 'DISPOSE') throw new Error('disposal failed'); },
      };
      const definite = fault === 'BODY' || fault === 'BEFORE_COMMIT';
      assert.throws(() => synchronousTransaction(controls, () => {
        possibleBodyEffects = true;
        if (['BODY', 'ROLLBACK', 'DISPOSE', 'DISPOSE_OBSERVER'].includes(fault)) throw original;
        return 'result';
      }, boundary => {
        trace.push(boundary);
        if (boundary === fault || (fault === 'DISPOSE_OBSERVER' && boundary === 'BEFORE_DISPOSE')) throw original;
      }), error => definite ? error === original : error instanceof Error && error.message === 'STORAGE_DISPOSITION_UNKNOWN');
      assert.equal(healthy, definite);
      if (definite) {
        assert.equal(possibleBodyEffects, false);
        assert.equal(committed, false);
        assert.equal(trace.includes('dispose'), false);
      } else {
        assert.ok(trace.includes('quarantine'));
        assert.ok(trace.includes('dispose'));
        assert.ok(trace.indexOf('quarantine') < trace.indexOf('dispose'));
      }
      if (['COMMIT_BEFORE_EFFECT', 'COMMIT_UNKNOWN', 'AFTER_COMMIT'].includes(fault)) {
        assert.equal(trace.includes('rollback'), false);
      }
      // The fixture knows this commit did not take effect; the driver still cannot infer it.
      if (fault === 'COMMIT_BEFORE_EFFECT') assert.equal(committed, false);
    });
  }
  test('pure: synchronous transaction success, refused BEGIN and Thenable rejection', () => {
    const trace: string[] = [];
    const controls = {
      begin() { trace.push('begin'); }, commit() { trace.push('commit'); },
      rollback() { trace.push('rollback'); }, quarantine() { trace.push('quarantine'); },
      dispose() { trace.push('dispose'); },
    };
    assert.equal(synchronousTransaction(controls, () => 42), 42);
    assert.deepEqual(trace, ['begin', 'commit']);
    trace.length = 0;
    assert.throws(() => synchronousTransaction(controls, () => Promise.resolve(42)), /ASYNC_TRANSACTION_FORBIDDEN/);
    assert.deepEqual(trace, ['begin', 'rollback']);
    trace.length = 0;
    const original = new Error('entry refused');
    assert.throws(() => synchronousTransaction({ ...controls, begin() { throw original; } },
      () => { throw new Error('must not enter'); }), e => e === original);
    assert.deepEqual(trace, []);
  });
  // Retained assertions are V1 workflow qualification, not Unit 2 acceptance.
  // Explicitly disabled while fresh V2 opening and Unit 3 workflows are unsupported.
  const legacyV1Test = test.skip;
  legacyV1Test('SQLite pins required configuration, engine fingerprint and private database permissions', () => {
    const f = fixture();
    try {
      assert.equal(statSync(f.path).mode & 0o777, 0o600);
      const fp = f.store.fingerprints();
      assert.equal(fp.version, '3.54.0');
      assert.equal(fp.sourceId, '2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3');
      assert.equal(fp.compileOptions.length, 51);
      assert.equal(createHash('sha256').update(JSON.stringify(fp.compileOptions)).digest('hex'),
        '152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139');
      for (const [key, value] of Object.entries({ page_size: 4096, journal_mode: 'wal', synchronous: 2,
        foreign_keys: 1, read_uncommitted: 0, locking_mode: 'normal', busy_timeout: 250,
        wal_autocheckpoint: 0, journal_size_limit: 8388608 })) {
        assert.equal(f.store.read(tx => Object.values(tx.get(`PRAGMA ${key}`)!)[0]), value);
      }
    } finally { f.cleanup(); }
  });
  legacyV1Test('transactions rollback callback errors and reject asynchronous transaction bodies', () => {
    const f = fixture();
    try {
      const before = f.store.read(tx => tx.get('SELECT next_namespace FROM meta')!.next_namespace);
      assert.throws(() => f.store.transaction(tx => { tx.run('UPDATE meta SET next_namespace=99'); throw new Error('fixture'); }));
      assert.equal(f.store.read(tx => tx.get('SELECT next_namespace FROM meta')!.next_namespace), before);
      assert.throws(() => f.store.transaction(() => Promise.resolve()), /ASYNC_TRANSACTION_FORBIDDEN/);
    } finally { f.cleanup(); }
  });
  legacyV1Test('reopen requires identical explicit policy and refuses incompatible database configuration', () => {
    const f = fixture();
    try {
      f.store.close();
      assert.throws(() => new SqliteStore(f.path, { ...f.policy, maxPendingOperations: 9 }), /INCOMPATIBLE_REPOSITORY/);
      const reopened = new SqliteStore(f.path, f.policy);
      assert.equal(reopened.incarnation, f.store.incarnation);
      reopened.close();
    } finally { f.cleanup(); }
  });
  legacyV1Test('logical WAL high water rejects new preparation without evicting existing bytes', () => {
    const f = fixture({ maxWalBytes: 1 });
    try {
      assert.throws(() => f.repo.prepare(f.access, f.writer, event(f.writer)), /QUOTA_EXCEEDED/);
      assert.equal(f.store.read(tx => tx.get('SELECT COUNT(*) AS n FROM records')!.n), 0);
      assert.ok(f.store.checkpoint());
    } finally { f.cleanup(); }
  });
  legacyV1Test('stored payload is a BLOB and publication preserves exact prepared bytes', () => {
    const f = fixture();
    try {
      const e = event(f.writer); f.repo.prepare(f.access, f.writer, e);
      const before = f.store.read(tx => tx.get('SELECT bytes,typeof(bytes) AS type FROM records')!);
      assert.equal(before.type, 'blob');
      f.repo.publish(f.access, f.writer, id(e));
      assert.deepEqual(f.store.read(tx => tx.get('SELECT bytes FROM records')!.bytes), before.bytes);
    } finally { f.cleanup(); }
  });
  legacyV1Test('transaction handles expire after commit and rollback, including delayed async continuation', async () => {
    const f = fixture();
    try {
      let saved: import('./store.ts').Tx | undefined;
      f.store.transaction(tx => { saved = tx; });
      assert.throws(() => saved!.run('UPDATE meta SET next_namespace=99'), /TRANSACTION_HANDLE_EXPIRED/);
      let delayed: Promise<void> | undefined;
      assert.throws(() => f.store.transaction(tx => {
        delayed = Promise.resolve().then(() => {
          assert.throws(() => tx.run('UPDATE meta SET next_namespace=99'), /TRANSACTION_HANDLE_EXPIRED/);
        });
        return delayed;
      }), /ASYNC_TRANSACTION_FORBIDDEN/);
      await delayed;
    } finally { f.cleanup(); }
  });
  legacyV1Test('blocked reader prevents complete passive checkpoint; quiescent explicit checkpoint can truncate', () => {
    const f = fixture(), reader = new SqliteStore(f.path, f.policy);
    try {
      reader.read(tx => {
        tx.get('SELECT * FROM meta');
        f.repo.prepare(f.access, f.writer, event(f.writer));
        const result = f.store.checkpoint()!;
        assert.ok(result.log > result.checkpointed);
      });
      const result = f.store.checkpoint(true)!;
      assert.equal(result.busy, 0); assert.equal(result.log, 0);
    } finally { reader.close(); f.cleanup(); }
  });
  legacyV1Test('SQLite page-limit FULL fault is not misreported as a definite non-retention rejection', () => {
    const f = fixture();
    let reopened: SqliteStore | undefined;
    try {
      f.store.transaction(tx => {
        const pages = tx.get('PRAGMA page_count')!.page_count;
        tx.get(`PRAGMA max_page_count=${pages}`);
      });
      const candidate = observation(f.writer, { timestamp: 1, value: 'x'.repeat(40000) });
      assert.throws(() => f.repo.prepare(f.access, f.writer, candidate), error =>
        error instanceof Error && (f.store.healthy ? /full/i.test(error.message)
          : error.message === 'STORAGE_DISPOSITION_UNKNOWN'));
      // SQLite can roll back automatically on FULL. A failed explicit rollback quarantines this connection.
      assert.equal(f.recovery.reconcile(f.access, f.session, 'unretained-fixture').status, 'UNKNOWN');
      f.store.close(); reopened = new SqliteStore(f.path, f.policy);
      const authority = new Authority(reopened), access = authority.grant(scope, ['READ', 'RECOVER']);
      const recovery = new Recovery(new Repository(new Namespaces(authority)));
      const result = recovery.recoverSession(access, f.session);
      assert.equal(result.status, 'RESOLVED');
      assert.equal(recovery.reconcile(access, f.session, candidate.observationId, undefined, result.barrier).status,
        'NOT_COMMITTED_AS_OF_BARRIER');
    } finally { reopened?.close(); f.cleanup(); }
  });
}
