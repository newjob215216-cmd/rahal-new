import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withInspectionCleanup } from './inspectionCleanup.node.ts';
import type { Policy } from './model.ts';
import type { Row } from './store.ts';

// The test command must install its mock-only loader before importing the
// actual module. Never initialize even the tooling runtime's SQLite binding.
const isolation = Reflect.get(globalThis, Symbol.for('rahal.p212.scratch.mock-only')) as
  { sqliteImports: number; nativeAttempts: number } | undefined;
assert.ok(isolation, 'Run with the supplied mock-only loader; SQLite/native loading is prohibited');
const { configureV2ScratchPragmas, measureV2ScratchCatalogLogical,
  V2_CONNECTION_PROFILE, V2_CATALOG_SQL_PLAN, V2_CATALOG_QUERY_SHAPES,
  V2_CATALOG_SOURCE_FLOORS } = await import('./sqlite.node.ts');
type Db = Parameters<typeof configureV2ScratchPragmas>[0];

// Disposable mock inputs copied from the maintained fixture policy, not new
// production maxima or whole-engine resource admission.
const policy: Policy = {
  raw: { maxDepth: 32, maxNodes: 10000, maxEncodedObservationBytes: 100000, maxArrayLength: 1000, maxObjectEntries: 1000 },
  parser: { maxBytes: 100000, maxDepth: 128, maxTokens: 50000, maxContainerEntries: 2000, maxStringCodeUnits: 50000 },
  maxActiveSessions: 32, maxStreamsPerSession: 16, maxStreams: 256,
  maxCoordinatorInFlight: 8, maxPendingOperations: 8, maxPendingBytes: 800000,
  maxPreparedRecords: 256, maxPreparedBytes: 8000000, maxPublishedRecords: 1024, maxPublishedBytes: 16000000,
  maxSessionRecords: 512, maxSessionBytes: 12000000, maxAccountRecords: 1024, maxAccountBytes: 16000000,
  maxRepositoryRecords: 1024, maxRepositoryBytes: 16000000, recoveryPageSize: 2, maxRecoveryConcurrency: 1,
  operationBudgetMs: 5000, drainBudgetMs: 1000, recoveryBudgetMs: 10000, maxMetadataRows: 2048,
  maxWalBytes: 33554432, maxDatabaseBytes: 67108864, maxInspectionSnapshotBytes: 1024,
  maxInspectionScratchBytes: 2048, maxInspectionSnapshots: 1, maxInspectionProcesses: 1,
  maxInspectionOutputBytes: 1024, maxInspectionBufferBytes: 128, inspectionCopyChunkBytes: 64,
  inspectionScratchAllowanceBytes: 256, inspectionLockWaitMs: 10, inspectionBudgetMs: 100,
  inspectionLeaseBudgetMs: 200,
};
const limits = Object.freeze({
  length: 262144, sqlLength: 65536, column: V2_CATALOG_SOURCE_FLOORS.column,
  exprDepth: 1000, compoundSelect: 500, vdbeOp: 250000000, functionArg: 1000,
  attach: 0, likePatternLength: 50000, variableNumber: 32766, triggerDepth: 1000,
});
const profile = Object.freeze({ ...V2_CONNECTION_PROFILE, busy_timeout: policy.inspectionLockWaitMs, mmap_size: 0 });
const expectedRows = (q: typeof V2_CATALOG_SQL_PLAN[number]) =>
  q.expectedRows ?? V2_CATALOG_QUERY_SHAPES.schema.knownRows;
type Responder = (sql: string, id: number) => Row | undefined;
function profileRow(sql: string): Row {
  const key = sql.slice('PRAGMA '.length) as keyof typeof profile;
  return { [key === 'busy_timeout' ? 'timeout' : key]: profile[key] };
}
function logicalRow(sql: string, id: number): Row {
  if (sql === 'PRAGMA encoding') return { encoding: 'UTF-8' };
  const count = sql.startsWith('SELECT count(*)');
  const q = V2_CATALOG_SQL_PLAN[id - 2 - (count ? 0 : V2_CATALOG_SQL_PLAN.length)];
  assert.ok(q, 'mock may answer only the fixed source-derived query plan');
  return count ? { rows: expectedRows(q) } :
    { rows: expectedRows(q), widest: 0, bytes: expectedRows(q) * q.columns * 8, invalid: 0 };
}
function mockDb(respond: Responder, faults: {
  prepare?: Map<number, unknown>; get?: Map<number, unknown>; close?: Map<number, unknown>;
} = {}) {
  const events: string[] = [], owned: number[] = [], closes = new Map<number, number>();
  let next = 0;
  const db: Db = {
    limits: { ...limits },
    exec(sql) { events.push(`exec:${sql}`); },
    prepare(sql) {
      const id = ++next;
      events.push(`prepare:${id}`);
      if (faults.prepare?.has(id)) throw faults.prepare.get(id);
      owned.push(id);
      return {
        get() {
          events.push(`get:${id}`);
          if (faults.get?.has(id)) throw faults.get.get(id);
          return respond(sql, id);
        },
        close() {
          events.push(`close:${id}`);
          closes.set(id, (closes.get(id) ?? 0) + 1);
          if (faults.close?.has(id)) throw faults.close.get(id);
        },
      };
    },
  };
  return { db, events, owned, closes };
}
function assertClosedOnce(m: ReturnType<typeof mockDb>) {
  assert.deepEqual([...m.closes], m.owned.map(id => [id, 1]));
}
function assertPair(operation: () => unknown, primary: unknown, secondary: unknown) {
  assert.throws(operation, error => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.message, 'V2_INSPECTION_CLEANUP_FAILED');
    assert.equal(error.errors.length, 2);
    assert.equal(error.errors[0], primary);
    assert.equal(error.errors[1], secondary);
    return true;
  });
}

test('scratch cleanup: PRAGMA success returns the unchanged profile after every close', () => {
  const m = mockDb(profileRow);
  const result = configureV2ScratchPragmas(m.db, policy);
  assert.deepEqual(result, profile);
  assert.ok(Object.isFrozen(result));
  assert.equal(m.owned.length, Object.keys(profile).length);
  assert.equal(m.events.at(-1), `close:${m.owned.length}`);
  assertClosedOnce(m);
  assert.deepEqual(m.db.limits, limits);
});
test('scratch cleanup: PRAGMA getter failure retains its identity after successful close', () => {
  const primary = new Error('pragma getter');
  const m = mockDb(profileRow, { get: new Map([[2, primary]]) });
  assert.throws(() => configureV2ScratchPragmas(m.db, policy), error => error === primary);
  assert.deepEqual(m.owned, [1, 2]);
  assertClosedOnce(m);
});
test('scratch cleanup: PRAGMA getter and close failures remain separately identifiable', () => {
  const primary = new Error('pragma getter'), secondary = new Error('pragma close');
  const m = mockDb(profileRow, { get: new Map([[2, primary]]), close: new Map([[2, secondary]]) });
  assertPair(() => configureV2ScratchPragmas(m.db, policy), primary, secondary);
  assertClosedOnce(m);
});
test('scratch cleanup: PRAGMA validation failure still closes exactly once', () => {
  const m = mockDb(() => ({ page_size: -1 }));
  assert.throws(() => configureV2ScratchPragmas(m.db, policy), /V2_SCRATCH_PROFILE_MISMATCH:page_size/);
  assertClosedOnce(m);
});
test('scratch cleanup: PRAGMA validation and close failures are both retained', () => {
  const secondary = new Error('profile close');
  const m = mockDb(() => ({ page_size: -1 }), { close: new Map([[1, secondary]]) });
  assert.throws(() => configureV2ScratchPragmas(m.db, policy), error => {
    assert.ok(error instanceof AggregateError);
    assert.match(String(error.errors[0]), /V2_SCRATCH_PROFILE_MISMATCH:page_size/);
    assert.equal(error.errors[1], secondary);
    return true;
  });
  assertClosedOnce(m);
});
test('scratch cleanup: successful PRAGMA getter followed by failed close never returns success', () => {
  const secondary = new Error('profile close');
  const m = mockDb(profileRow, { close: new Map([[2, secondary]]) });
  assert.throws(() => configureV2ScratchPragmas(m.db, policy), error => error === secondary);
  assert.equal(m.events.at(-1), 'close:2');
  assertClosedOnce(m);
});
test('scratch cleanup: logical measurement success preserves every source-derived result', () => {
  const m = mockDb(logicalRow);
  const result = measureV2ScratchCatalogLogical(m.db, limits);
  assert.deepEqual(result, V2_CATALOG_SQL_PLAN.map(q => ({
    rows: expectedRows(q), columns: q.columns, maxFieldBytes: 0, logicalBytes: expectedRows(q) * q.columns * 8,
  })));
  assert.ok(Object.isFrozen(result));
  assert.equal(m.owned.length, 1 + 2 * V2_CATALOG_SQL_PLAN.length);
  assertClosedOnce(m);
  assert.deepEqual(m.db.limits, limits);
});
test('scratch cleanup: logical validation failure follows successful statement cleanup', () => {
  const m = mockDb((sql, id) => sql.startsWith('WITH projected') ?
    { ...logicalRow(sql, id), invalid: 1 } : logicalRow(sql, id));
  assert.throws(() => measureV2ScratchCatalogLogical(m.db, limits), /V2_CATALOG_UNSUPPORTED_CELL/);
  assert.equal(m.owned.length, V2_CATALOG_SQL_PLAN.length + 2);
  assertClosedOnce(m);
});
test('scratch cleanup: logical getter failure retains original identity', () => {
  const primary = new Error('logical getter');
  const m = mockDb(logicalRow, { get: new Map([[3, primary]]) });
  assert.throws(() => measureV2ScratchCatalogLogical(m.db, limits), error => error === primary);
  assertClosedOnce(m);
});
test('scratch cleanup: logical getter and close failures retain causal ordering', () => {
  const primary = new Error('logical getter'), secondary = new Error('logical close');
  const m = mockDb(logicalRow, { get: new Map([[3, primary]]), close: new Map([[3, secondary]]) });
  assertPair(() => measureV2ScratchCatalogLogical(m.db, limits), primary, secondary);
  assert.deepEqual(m.events.slice(-3), ['prepare:3', 'get:3', 'close:3']);
  assertClosedOnce(m);
});
test('scratch cleanup: final successful logical read cannot return after failed close', () => {
  const secondary = new Error('last logical close');
  const final = 1 + 2 * V2_CATALOG_SQL_PLAN.length;
  const m = mockDb(logicalRow, { close: new Map([[final, secondary]]) });
  assert.throws(() => measureV2ScratchCatalogLogical(m.db, limits), error => error === secondary);
  assert.equal(m.owned.length, final);
  assertClosedOnce(m);
});
for (const mode of ['profile', 'logical'] as const) {
  test(`scratch cleanup: ${mode} acquisition failure never closes an unowned statement`, () => {
    const primary = new Error('prepare');
    const m = mockDb(mode === 'profile' ? profileRow : logicalRow, { prepare: new Map([[2, primary]]) });
    assert.throws(() => mode === 'profile' ? configureV2ScratchPragmas(m.db, policy) :
      measureV2ScratchCatalogLogical(m.db, limits), error => error === primary);
    assert.deepEqual(m.owned, [1]);
    assert.equal(m.events.at(-1), 'prepare:2');
    assertClosedOnce(m);
  });
  test(`scratch cleanup: ${mode} inner failure cannot suppress required outer cleanup`, () => {
    const primary = new Error('get'), secondary = new Error('statement close'), outer = new Error('connection close');
    const m = mockDb(mode === 'profile' ? profileRow : logicalRow,
      { get: new Map([[2, primary]]), close: new Map([[2, secondary]]) });
    let outerCloses = 0, returned = false;
    assert.throws(() => {
      withInspectionCleanup(() => mode === 'profile' ? configureV2ScratchPragmas(m.db, policy) :
        measureV2ScratchCatalogLogical(m.db, limits), () => { outerCloses++; throw outer; });
      returned = true;
    }, error => {
      assert.ok(error instanceof AggregateError);
      assert.ok(error.errors[0] instanceof AggregateError);
      assert.deepEqual(error.errors[0].errors, [primary, secondary]);
      assert.equal(error.errors[1], outer);
      return true;
    });
    assert.equal(outerCloses, 1);
    assert.equal(returned, false);
    assertClosedOnce(m);
  });
}
test('scratch cleanup: separate statement lifetimes never overwrite earlier error identities', () => {
  const p1 = new Error('first get'), c1 = new Error('first close'),
    p2 = new Error('second get'), c2 = new Error('second close');
  const m = mockDb(profileRow, { get: new Map([[2, p1], [4, p2]]), close: new Map([[2, c1], [4, c2]]) });
  let first: AggregateError | undefined;
  assert.throws(() => configureV2ScratchPragmas(m.db, policy), error => {
    assert.ok(error instanceof AggregateError); first = error;
    assert.deepEqual(error.errors, [p1, c1]); return true;
  });
  assertPair(() => configureV2ScratchPragmas(m.db, policy), p2, c2);
  assert.deepEqual(first?.errors, [p1, c1]);
  assertClosedOnce(m);
});
test('scratch cleanup: only the intercepted SQLite namespace was imported; no native call occurred', () => {
  assert.ok(isolation.sqliteImports > 0);
  assert.equal(isolation.nativeAttempts, 0);
});
