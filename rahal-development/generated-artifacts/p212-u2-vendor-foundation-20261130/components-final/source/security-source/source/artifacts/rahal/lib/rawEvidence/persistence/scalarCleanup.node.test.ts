import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { compileFunction, createContext } from 'node:vm';
import { withInspectionCleanup } from './inspectionCleanup.node.ts';

// Same private-declaration approach, adapted to the actual scalar const arrow.
// No maintained module import, production export, body rewrite or SQLite load.
const ts: typeof import('typescript') =
  createRequire(new URL('../../../../../package.json', import.meta.url))('typescript');
const source = readFileSync(new URL('./storeOwnership.node.ts', import.meta.url), 'utf8');
const parsed = ts.createSourceFile('storeOwnership.node.ts', source, ts.ScriptTarget.Latest, true);
const variables = parsed.statements.filter(ts.isVariableStatement);
const scalarNodes = variables.filter(node => node.declarationList.declarations.some(
  declaration => ts.isIdentifier(declaration.name) && declaration.name.text === 'scalar'));
assert.equal(scalarNodes.length, 1);
assert.equal(scalarNodes[0].declarationList.declarations.length, 1);
const maintainedScalar = scalarNodes[0].getText(parsed);
function declared(name: string) {
  const nodes = parsed.statements.filter(ts.isFunctionDeclaration).filter(node => node.name?.text === name);
  assert.equal(nodes.length, 1);
  return nodes[0].getText(parsed);
}
function literal(name: string) {
  const nodes = variables.flatMap(node => [...node.declarationList.declarations]).filter(
    node => ts.isIdentifier(node.name) && node.name.text === name);
  assert.equal(nodes.length, 1);
  const initializer = nodes[0].initializer;
  assert.ok(initializer && ts.isStringLiteral(initializer));
  return initializer.text;
}
const texts = {
  scalar: maintainedScalar, verifyRuntime: declared('verifyRuntime'),
  catalogChild: declared('catalogChild'), openSharedReader: declared('openSharedReader'),
};
const hashes = Object.fromEntries(Object.entries(texts).map(
  ([name, text]) => [name, createHash('sha256').update(text).digest('hex')]));
function bind<T>(name: keyof typeof texts, dependencies: Readonly<Record<string, unknown>>): T {
  const compiled = ts.transpileModule(texts[name], {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    reportDiagnostics: true,
  });
  assert.equal(compiled.diagnostics?.length ?? 0, 0);
  assert.doesNotMatch(compiled.outputText, /\bimport\b|\brequire\s*\(/);
  const factory = compileFunction(compiled.outputText + '\nreturn ' + name + ';', Object.keys(dependencies),
    { parsingContext: createContext(Object.create(null)) });
  return factory(...Object.values(dependencies)) as T;
}
type Scalar = (db: unknown, statement: string) => unknown;
const actualScalar = bind<Scalar>('scalar', { withInspectionCleanup });
const MOCK = 'opaque mock scalar input';
const RUNTIME = 'SELECT sqlite_version() AS version, sqlite_source_id() AS sourceId';
const TRUSTED = 'PRAGMA trusted_schema';
const VERSION = 'SELECT version FROM main.meta';
const WRITE = 'INSERT INTO meta(version) VALUES(2)';
const CHECKPOINT = 'PRAGMA main.wal_checkpoint(PASSIVE)';
const SMOKE = 'SELECT 1';
const DEFAULT_ROW = Object.freeze({ payload: 'opaque mock scalar result' });
type Faults = Readonly<Record<string, unknown>>;
function databaseFixture(options: { faults?: Faults; unitValue?: unknown } = {}) {
  const events: string[] = [];
  const faults = options.faults ?? {};
  const unitValue = Object.hasOwn(options, 'unitValue') ? options.unitValue : DEFAULT_ROW;
  const checkpointRow = Object.freeze({ busy: 0, log: 2, checkpointed: 2 });
  const rows = new Map<string, unknown>([
    [MOCK, unitValue], [RUNTIME, { version: '3.54.0', sourceId: literal('sourceId') }],
    [TRUSTED, { trusted_schema: 0 }], [VERSION, { version: 37 }], [WRITE, undefined], [CHECKPOINT, checkpointRow],
  ]);
  const step = (name: string) => {
    events.push(name);
    if (Object.hasOwn(faults, name)) throw faults[name];
  };
  const db = {
    limits: { length: 64, schema: 1 },
    prepare(query: string) {
      assert.ok(rows.has(query) || query === SMOKE);
      step('prepare:' + query);
      return {
        get() { step('get:' + query); return rows.get(query); },
        close() { step('statement-close:' + query); },
        setReturnArrays(enabled: boolean) { assert.equal(enabled, true); step('arrays'); },
        iterate() {
          step('iterate');
          let n = 0;
          return { next() {
            step('next');
            return n++ === 0 ? { done: false, value: [1n] } : { done: true, value: undefined };
          } };
        },
      };
    },
    exec(query: string) {
      assert.ok(['BEGIN', 'ROLLBACK', 'PRAGMA trusted_schema=OFF'].includes(query));
      step(query);
    },
    setAuthorizer(callback: unknown) { assert.equal(typeof callback, 'function'); step('authorizer'); },
    close() { step('connection-close'); },
  };
  return { db, events, step, unitValue, checkpointRow, invoke: () => actualScalar(db, MOCK) };
}
function caught(operation: () => unknown) {
  let failed = false, value: unknown;
  try { operation(); } catch (error) { failed = true; value = error; }
  assert.equal(failed, true, 'a cleanup failure must never return success');
  return value;
}
function ordered(error: unknown, shape: unknown): void {
  if (!Array.isArray(shape)) {
    assert.equal(error, shape);
    return;
  }
  assert.ok(error instanceof AggregateError);
  assert.equal(error.message, 'V2_INSPECTION_CLEANUP_FAILED');
  assert.equal(error.errors.length, 2);
  ordered(error.errors[0], shape[0]);
  ordered(error.errors[1], shape[1]);
}
const count = (events: string[], event: string) => events.filter(value => value === event).length;
function unitCleanup(events: string[], acquired = true) {
  assert.deepEqual(events, acquired ? ['prepare:' + MOCK, 'get:' + MOCK, 'statement-close:' + MOCK] : ['prepare:' + MOCK]);
  assert.equal(count(events, 'statement-close:' + MOCK), acquired ? 1 : 0);
}
function insist(condition: unknown, code: string) { if (!condition) throw new Error(code); }
// Inert mock identity data satisfying the unchanged caller predicate, NOT a
// statement about the actual tooling executable or an approved native runtime.
const mockProcess = Object.freeze({ version: 'v26.13.0', versions: Object.freeze({ v8: 'mock-v8' }) });
const actualVerify = bind<(db: unknown) => void>('verifyRuntime', {
  scalar: actualScalar, sourceId: literal('sourceId'), process: mockProcess, insist,
});
function catalogFixture(faults: Faults = {}) {
  const m = databaseFixture({ faults });
  const policy = Object.freeze({ mockPolicy: true }), limits = Object.freeze({ length: 64 });
  const readbacks = Object.freeze({ length: 64 }), measured = Object.freeze({ mockMeasurement: true });
  const marker = Object.freeze({ mockLogicalResult: true });
  const options = Object.freeze({ opaqueMockOptions: true });
  const path = '/mock-only/scratch';
  const actual = bind<(p: string, policy: object, limits: object) => Record<string, unknown>>('catalogChild', {
    withInspectionCleanup, verifyRuntime: actualVerify, process: mockProcess, insist,
    readSourceIdentity(value: string) { assert.equal(value, path); m.step('identity'); },
    v2ScratchConnectionOptions(value: object) { assert.equal(value, policy); m.step('options'); return options; },
    Database: function(value: string, actualOptions: object) {
      assert.equal(value, path); assert.equal(actualOptions, options); m.step('acquire'); return m.db;
    },
    configureV2ScratchPragmas(db: object, p: object) {
      assert.equal(db, m.db); assert.equal(p, policy); m.step('configure');
    },
    applyV2ScratchLimits(db: object, l: object) {
      assert.equal(db, m.db); assert.equal(l, limits); m.step('apply'); return readbacks;
    },
    measureV2ScratchCatalogLogical(db: object, l: object) {
      assert.equal(db, m.db); assert.equal(l, readbacks); m.step('measure'); return measured;
    },
    checkV2U2CatalogLogicalPreflight(p: object, value: object, l: object) {
      assert.equal(p, policy); assert.equal(value, measured); assert.equal(l, readbacks); m.step('preflight');
      return { marker, nativeMaterialization: 'REFUSED' };
    },
  });
  return { ...m, marker, readbacks, invoke: () => actual(path, policy, limits) };
}
type Reader = { readVersion(): unknown; checkpoint(): unknown; proveWriteDenied(): void; close(): void };
function readerFixture(faults: Faults = {}) {
  const m = databaseFixture({ faults }), binding = Object.freeze({ root: '/mock-only/reader' });
  const options = Object.freeze({ opaqueMockConnectionOptions: true });
  const lease = { verify() { m.step('lease-verify'); }, release() { m.step('lease-release'); } };
  const expectedPath = binding.root + '/' + literal('storeName');
  const actual = bind<(b: object, timeout: number) => Reader>('openSharedReader', {
    scalar: actualScalar, verifyRuntime: actualVerify, insist, noExtensions: options, storeName: literal('storeName'),
    // Opaque authorizer symbols only; no SQLite library or authorization claim.
    sql: Object.freeze({ SQLITE_DENY: -17, SQLITE_OK: 19, SQLITE_PRAGMA: 23, SQLITE_SELECT: 29, SQLITE_READ: 31 }),
    acquire(b: object, exclusive: boolean, timeout: number) {
      assert.equal(b, binding); assert.equal(exclusive, false); assert.equal(timeout, 7); m.step('lease-acquire'); return lease;
    },
    join(root: string, name: string) {
      assert.equal(root, binding.root); assert.equal(name, literal('storeName')); return expectedPath;
    },
    readSourceIdentity(value: string) { assert.equal(value, expectedPath); m.step('identity'); },
    Database: function(value: string, actualOptions: object) {
      assert.equal(value, expectedPath); assert.equal(actualOptions, options); m.step('acquire'); return m.db;
    },
  });
  return { ...m, open: () => actual(binding, 7) };
}

test('scalar cleanup: exact maintained arrow returns the same row after synchronous close', t => {
  const m = databaseFixture();
  assert.equal(m.invoke(), m.unitValue);
  unitCleanup(m.events);
  t.diagnostic('Exact maintained declaration SHA-256 bindings: ' + JSON.stringify(hashes));
});
for (const value of [undefined, null, false, 0, '']) {
  test(`scalar cleanup: successful get result ${String(value)} is returned unchanged`, () => {
    const m = databaseFixture({ unitValue: value });
    assert.equal(m.invoke(), value);
    unitCleanup(m.events);
  });
}
test('scalar cleanup: get error identity survives successful close', () => {
  const primary = new Error('get'), m = databaseFixture({ faults: { ['get:' + MOCK]: primary } });
  assert.equal(caught(m.invoke), primary);
  unitCleanup(m.events);
});
test('scalar cleanup: simultaneous get and close failures preserve both identities', () => {
  const primary = new Error('get'), secondary = new Error('statement close');
  const m = databaseFixture({ faults: { ['get:' + MOCK]: primary, ['statement-close:' + MOCK]: secondary } });
  ordered(caught(m.invoke), [primary, secondary]);
  unitCleanup(m.events);
});
test('scalar cleanup: successful get cannot return after failed close', () => {
  const secondary = new Error('statement close');
  const m = databaseFixture({ faults: { ['statement-close:' + MOCK]: secondary } });
  assert.equal(caught(m.invoke), secondary);
  unitCleanup(m.events);
});
test('scalar cleanup: failed prepare never gets or closes an unowned statement', () => {
  const primary = new Error('prepare');
  const m = databaseFixture({ faults: {
    ['prepare:' + MOCK]: primary, ['get:' + MOCK]: new Error('unreachable'), ['statement-close:' + MOCK]: new Error('unowned'),
  } });
  assert.equal(caught(m.invoke), primary);
  unitCleanup(m.events, false);
});
test('scalar cleanup: a primary AggregateError remains the same nested object', () => {
  const first = new Error('earlier'), second = new Error('later');
  const primary = new AggregateError([first, second], 'upstream'), secondary = new Error('statement close');
  const m = databaseFixture({ faults: { ['get:' + MOCK]: primary, ['statement-close:' + MOCK]: secondary } });
  ordered(caught(m.invoke), [primary, secondary]);
  assert.deepEqual(primary.errors, [first, second]);
  unitCleanup(m.events);
});
for (const value of [undefined, null, false, 0, '']) {
  test(`scalar cleanup: false-valued get failure ${String(value)} survives successful close`, () => {
    const m = databaseFixture({ faults: { ['get:' + MOCK]: value } });
    assert.equal(caught(m.invoke), value);
    unitCleanup(m.events);
  });
  test(`scalar cleanup: false-valued get failure ${String(value)} survives false-valued close failure`, () => {
    const m = databaseFixture({ faults: { ['get:' + MOCK]: value, ['statement-close:' + MOCK]: false } });
    ordered(caught(m.invoke), [value, false]);
    unitCleanup(m.events);
  });
  test(`scalar cleanup: false-valued close failure ${String(value)} cannot become success`, () => {
    const m = databaseFixture({ faults: { ['statement-close:' + MOCK]: value } });
    assert.equal(caught(m.invoke), value);
    unitCleanup(m.events);
  });
  test(`scalar cleanup: false-valued prepare failure ${String(value)} owns no statement`, () => {
    const m = databaseFixture({ faults: { ['prepare:' + MOCK]: value } });
    assert.equal(caught(m.invoke), value);
    unitCleanup(m.events, false);
  });
}
test('scalar caller: real catalogChild and verifyRuntime preserve success and cleanup ordering', () => {
  const m = catalogFixture(), result = m.invoke();
  assert.equal(result.marker, m.marker);
  assert.equal(result.limitReadbacks, m.readbacks);
  assert.equal(result.nativeMaterialization, 'REFUSED');
  assert.equal(result.arrayScalarSmoke, true);
  assert.equal(result.v8, 'mock-v8');
  assert.equal(count(m.events, 'statement-close:' + RUNTIME), 1);
  assert.ok(m.events.indexOf('statement-close:' + RUNTIME) < m.events.indexOf('BEGIN'));
  assert.deepEqual(m.events.slice(-3), ['statement-close:' + SMOKE, 'ROLLBACK', 'connection-close']);
});
const p = new Error('runtime get'), s = new Error('runtime statement close'), c = new Error('connection close');
const earlyCases: Array<{ label: string; faults: Faults; shape: unknown; owned: boolean }> = [
  { label: 'P', faults: { ['get:' + RUNTIME]: p }, shape: p, owned: true },
  { label: 'P + S', faults: { ['get:' + RUNTIME]: p, ['statement-close:' + RUNTIME]: s }, shape: [p, s], owned: true },
  { label: 'P + S + C', faults: { ['get:' + RUNTIME]: p, ['statement-close:' + RUNTIME]: s, 'connection-close': c },
    shape: [[p, s], c], owned: true },
  { label: 'P + C', faults: { ['get:' + RUNTIME]: p, 'connection-close': c }, shape: [p, c], owned: true },
  { label: 'prepare failure', faults: { ['prepare:' + RUNTIME]: p }, shape: p, owned: false },
  { label: 'S', faults: { ['statement-close:' + RUNTIME]: s }, shape: s, owned: true },
  { label: 'S + C', faults: { ['statement-close:' + RUNTIME]: s, 'connection-close': c }, shape: [s, c], owned: true },
];
for (const entry of earlyCases) {
  test(`scalar caller: catalog ${entry.label} closes its connection but never rolls back before BEGIN`, () => {
    const m = catalogFixture(entry.faults);
    ordered(caught(m.invoke), entry.shape);
    assert.equal(count(m.events, 'prepare:' + RUNTIME), 1);
    assert.equal(count(m.events, 'statement-close:' + RUNTIME), entry.owned ? 1 : 0);
    assert.equal(count(m.events, 'BEGIN'), 0);
    assert.equal(count(m.events, 'ROLLBACK'), 0);
    assert.equal(count(m.events, 'connection-close'), 1);
    assert.ok(!m.events.includes('configure'));
    assert.equal(m.events.at(-1), 'connection-close');
  });
}
test('scalar caller: later real catalog failure preserves rollback and connection errors after scalar success', () => {
  const primary = new Error('catalog measure'), rollback = new Error('rollback');
  const m = catalogFixture({ measure: primary, ROLLBACK: rollback, 'connection-close': c });
  ordered(caught(m.invoke), [[primary, rollback], c]);
  assert.equal(count(m.events, 'statement-close:' + RUNTIME), 1);
  assert.ok(m.events.indexOf('statement-close:' + RUNTIME) < m.events.indexOf('BEGIN'));
  assert.equal(count(m.events, 'BEGIN'), 1);
  assert.equal(count(m.events, 'ROLLBACK'), 1);
  assert.equal(count(m.events, 'connection-close'), 1);
  assert.deepEqual(m.events.slice(-2), ['ROLLBACK', 'connection-close']);
});
test('scalar caller: successful catalog after scalar setup cannot return on rollback and connection failures', () => {
  const rollback = new Error('rollback'), m = catalogFixture({ ROLLBACK: rollback, 'connection-close': c });
  ordered(caught(m.invoke), [rollback, c]);
  assert.equal(count(m.events, 'BEGIN'), 1);
  assert.equal(count(m.events, 'ROLLBACK'), 1);
  assert.equal(count(m.events, 'connection-close'), 1);
  assert.deepEqual(m.events.slice(-3), ['statement-close:' + SMOKE, 'ROLLBACK', 'connection-close']);
});
test('scalar caller: real shared reader returns exact method values and closes before lease release', () => {
  const m = readerFixture(), reader = m.open();
  assert.equal(reader.readVersion(), 37);
  assert.equal(reader.checkpoint(), m.checkpointRow);
  reader.close();
  assert.deepEqual(m.events.slice(-2), ['connection-close', 'lease-release']);
  assert.match(String(caught(reader.close)), /V2_OWNER_UNAVAILABLE/);
  assert.equal(count(m.events, 'connection-close'), 1);
  assert.equal(count(m.events, 'lease-release'), 1);
});
for (const [method, query] of [['readVersion', VERSION], ['checkpoint', CHECKPOINT]] as const) {
  test(`scalar caller: real reader ${method} retains dual errors and quarantines instead of forced close/release`, () => {
    const m = readerFixture({ ['get:' + query]: p, ['statement-close:' + query]: s }), reader = m.open();
    ordered(caught(() => reader[method]()), [p, s]);
    assert.match(String(caught(reader.close)), /V2_OWNER_UNAVAILABLE/);
    assert.match(String(caught(() => reader[method]())), /V2_OWNER_UNAVAILABLE/);
    assert.equal(count(m.events, 'prepare:' + query), 1);
    assert.equal(count(m.events, 'statement-close:' + query), 1);
    assert.equal(count(m.events, 'connection-close'), 0);
    assert.equal(count(m.events, 'lease-release'), 0);
  });
}
test('scalar caller: real denial-probe finally preserves idle reset but never hides dual errors', () => {
  const denial = new Error('not authorized');
  const m = readerFixture({ ['get:' + WRITE]: denial, ['statement-close:' + WRITE]: s }), reader = m.open();
  const error = caught(reader.proveWriteDenied);
  ordered(error, [denial, s]);
  assert.doesNotMatch(String(error), /not authorized/i, 'cleanup failure cannot masquerade as a clean denial proof');
  reader.close();
  assert.equal(count(m.events, 'statement-close:' + WRITE), 1);
  assert.deepEqual(m.events.slice(-2), ['connection-close', 'lease-release']);
});
for (const query of [TRUSTED, RUNTIME]) {
  test(`scalar caller: real reader setup ${query} failure preserves unconfirmed connection ownership`, () => {
    const m = readerFixture({ ['get:' + query]: p, ['statement-close:' + query]: s });
    ordered(caught(m.open), [p, s]);
    assert.equal(count(m.events, 'statement-close:' + query), 1);
    assert.equal(count(m.events, 'connection-close'), 0);
    assert.equal(count(m.events, 'lease-release'), 0);
    assert.equal(count(m.events, 'authorizer'), 0);
  });
}
test('scalar cleanup: no SQLite/module import, native connection or production export was added', () => {
  const loaded = Reflect.get(process, 'moduleLoadList') as readonly string[];
  assert.ok(Array.isArray(loaded) && loaded.every(name => typeof name === 'string'));
  assert.ok(!loaded.some(name => /sqlite/i.test(name)));
  assert.equal(scalarNodes[0].modifiers?.some(node => node.kind === ts.SyntaxKind.ExportKeyword) ?? false, false);
});
