import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { compileFunction, createContext } from 'node:vm';
import { withInspectionCleanup } from './inspectionCleanup.node.ts';

// Extract the exact maintained private declaration, without importing its
// module, exporting a production test hook, rewriting its body or initializing
// SQLite. Only its existing direct dependencies are replaced by mocks.
const ts: typeof import('typescript') =
  createRequire(new URL('../../../../../package.json', import.meta.url))('typescript');
const source = readFileSync(new URL('./storeOwnership.node.ts', import.meta.url), 'utf8');
const parsed = ts.createSourceFile('storeOwnership.node.ts', source, ts.ScriptTarget.Latest, true);
const declarations = parsed.statements.filter((node): node is import('typescript').FunctionDeclaration =>
  ts.isFunctionDeclaration(node) && node.name?.text === 'catalogChild');
assert.equal(declarations.length, 1);
const maintained = declarations[0].getText(parsed);
const bodySha256 = createHash('sha256').update(maintained).digest('hex');
const compiled = ts.transpileModule(maintained, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  reportDiagnostics: true,
});
assert.equal(compiled.diagnostics?.length ?? 0, 0);
type CatalogChild = (path: string, policy: object, limits: Readonly<Record<string, number>>) => Record<string, unknown>;

function fixture(faults: Readonly<Record<string, unknown>> = {}, limitReadback = 64) {
  const events: string[] = [];
  const policy = Object.freeze({ opaqueMockPolicy: true });
  // Mock dependency values only: not approved limits or resource authority.
  const requested = Object.freeze({ length: 64 });
  const options = Object.freeze({ readOnly: true, mockOptions: true });
  const readbacks = Object.freeze({ length: 64 });
  const measured = Object.freeze({ mockMeasurement: true });
  const marker = Object.freeze({ identity: 'unchanged-result-field' });
  const logical = Object.freeze({ marker, nativeMaterialization: 'REFUSED' });
  const path = '/mock-only/scratch';
  const step = (name: string) => {
    events.push(name);
    if (Object.hasOwn(faults, name)) throw faults[name];
  };
  const db = {
    limits: { length: limitReadback, schema: 1 },
    exec(sql: string) {
      assert.ok(sql === 'BEGIN' || sql === 'ROLLBACK', 'no SQL may be added or reordered');
      step(sql);
    },
    prepare(sql: string) {
      assert.equal(sql, 'SELECT 1');
      step('prepare');
      return {
        setReturnArrays(value: boolean) { assert.equal(value, true); step('arrays'); },
        iterate() {
          step('iterate');
          let next = 0;
          return { next() {
            step('next');
            return next++ === 0 ? { done: false, value: [1n] } : { done: true, value: undefined };
          } };
        },
        close() { step('statement-close'); },
      };
    },
    close() { step('connection-close'); },
  };
  const dependencies = {
    withInspectionCleanup,
    readSourceIdentity(value: string) { assert.equal(value, path); step('identity'); },
    v2ScratchConnectionOptions(value: object) { assert.equal(value, policy); step('options'); return options; },
    Database: function(value: string, actualOptions: object) {
      assert.equal(value, path); assert.equal(actualOptions, options); step('acquire'); return db;
    },
    verifyRuntime(value: object) { assert.equal(value, db); step('runtime'); },
    configureV2ScratchPragmas(value: object, actualPolicy: object) {
      assert.equal(value, db); assert.equal(actualPolicy, policy); step('configure');
    },
    insist(condition: unknown, code: string) { if (!condition) throw new Error(code); },
    applyV2ScratchLimits(value: object, limits: object) {
      assert.equal(value, db); assert.equal(limits, requested); step('apply'); return readbacks;
    },
    measureV2ScratchCatalogLogical(value: object, limits: object) {
      assert.equal(value, db); assert.equal(limits, readbacks); step('measure'); return measured;
    },
    checkV2U2CatalogLogicalPreflight(actualPolicy: object, value: object, limits: object) {
      assert.equal(actualPolicy, policy); assert.equal(value, measured); assert.equal(limits, readbacks);
      step('preflight'); return logical;
    },
    process: Object.freeze({ versions: Object.freeze({ v8: 'mock-v8' }) }),
  };
  const factory = compileFunction(compiled.outputText + '\nreturn catalogChild;',
    Object.keys(dependencies), { parsingContext: createContext(Object.create(null)) });
  const actual = factory(...Object.values(dependencies)) as CatalogChild;
  return { invoke: () => actual(path, policy, requested), events, marker, readbacks };
}

const count = (events: string[], name: string) => events.filter(value => value === name).length;
function assertCleanup(events: string[], rollback: number, close: number) {
  assert.equal(count(events, 'ROLLBACK'), rollback);
  assert.equal(count(events, 'connection-close'), close);
  assert.ok(count(events, 'acquire') <= 1);
  assert.ok(count(events, 'statement-close') <= 1);
  if (rollback && close) assert.ok(events.indexOf('ROLLBACK') < events.indexOf('connection-close'));
}
function caught(operation: () => unknown) {
  let failed = false, failure: unknown;
  try { operation(); } catch (error) { failed = true; failure = error; }
  assert.equal(failed, true, 'cleanup failure must never return a successful result');
  return failure;
}
function pair(error: unknown, first: unknown, second: unknown) {
  assert.ok(error instanceof AggregateError);
  assert.equal(error.message, 'V2_INSPECTION_CLEANUP_FAILED');
  assert.equal(error.errors.length, 2);
  assert.equal(error.errors[0], first);
  assert.equal(error.errors[1], second);
}

test('catalogChild cleanup: exact maintained body succeeds only after rollback and close', t => {
  const m = fixture();
  const result = m.invoke();
  assert.equal(result.marker, m.marker);
  assert.equal(result.limitReadbacks, m.readbacks);
  assert.equal(result.nativeMaterialization, 'REFUSED');
  assert.equal(result.arrayScalarSmoke, true);
  assert.equal(result.schemaLimitExposed, true);
  assert.equal(result.v8, 'mock-v8');
  assert.deepEqual(m.events, ['identity', 'options', 'acquire', 'runtime', 'configure', 'apply',
    'BEGIN', 'measure', 'preflight', 'prepare', 'arrays', 'iterate', 'next', 'next',
    'statement-close', 'ROLLBACK', 'connection-close']);
  assertCleanup(m.events, 1, 1);
  t.diagnostic('Exact maintained catalogChild declaration SHA-256: ' + bodySha256);
});
test('catalogChild cleanup: primary error identity survives successful rollback and close', () => {
  const primary = new Error('catalog');
  const m = fixture({ measure: primary });
  assert.equal(caught(m.invoke), primary);
  assertCleanup(m.events, 1, 1);
});
test('catalogChild cleanup: primary and rollback failures retain separate identities', () => {
  const primary = new Error('catalog'), rollback = new Error('rollback');
  const m = fixture({ measure: primary, ROLLBACK: rollback });
  pair(caught(m.invoke), primary, rollback);
  assertCleanup(m.events, 1, 1);
  assert.equal(m.events.at(-1), 'connection-close');
});
test('catalogChild cleanup: primary and connection-close failures are both retained', () => {
  const primary = new Error('catalog'), close = new Error('close');
  const m = fixture({ measure: primary, 'connection-close': close });
  pair(caught(m.invoke), primary, close);
  assertCleanup(m.events, 1, 1);
});
test('catalogChild cleanup: primary, rollback and close preserve nested causal order', () => {
  const primary = new Error('catalog'), rollback = new Error('rollback'), close = new Error('close');
  const m = fixture({ measure: primary, ROLLBACK: rollback, 'connection-close': close });
  const error = caught(m.invoke);
  assert.ok(error instanceof AggregateError);
  pair(error.errors[0], primary, rollback);
  pair(error, error.errors[0], close);
  assertCleanup(m.events, 1, 1);
});
test('catalogChild cleanup: successful work followed by failed rollback cannot return', () => {
  const rollback = new Error('rollback');
  const m = fixture({ ROLLBACK: rollback });
  assert.equal(caught(m.invoke), rollback);
  assertCleanup(m.events, 1, 1);
});
test('catalogChild cleanup: successful work and rollback followed by failed close cannot return', () => {
  const close = new Error('close');
  const m = fixture({ 'connection-close': close });
  assert.equal(caught(m.invoke), close);
  assertCleanup(m.events, 1, 1);
});
test('catalogChild cleanup: both cleanup failures after success remain ordered', () => {
  const rollback = new Error('rollback'), close = new Error('close');
  const m = fixture({ ROLLBACK: rollback, 'connection-close': close });
  pair(caught(m.invoke), rollback, close);
  assertCleanup(m.events, 1, 1);
});
for (const stage of ['runtime', 'configure', 'apply', 'BEGIN']) {
  test(`catalogChild cleanup: ${stage} failure closes the owned connection without rollback`, () => {
    const primary = new Error(stage);
    const m = fixture({ [stage]: primary });
    assert.equal(caught(m.invoke), primary);
    assertCleanup(m.events, 0, 1);
    assert.ok(!m.events.includes('measure'));
  });
}
for (const stage of ['identity', 'options', 'acquire']) {
  test(`catalogChild cleanup: ${stage} failure never closes an unowned connection`, () => {
    const primary = new Error(stage);
    const m = fixture({ [stage]: primary });
    assert.equal(caught(m.invoke), primary);
    assertCleanup(m.events, 0, 0);
    assert.ok(!m.events.includes('runtime'));
  });
}
for (const primary of [undefined, null, false, 0, '']) {
  test(`catalogChild cleanup: false-valued primary ${String(primary)} remains a failure with both cleanup errors`, () => {
    const m = fixture({ measure: primary, ROLLBACK: false, 'connection-close': 0 });
    const error = caught(m.invoke);
    assert.ok(error instanceof AggregateError);
    pair(error.errors[0], primary, false);
    pair(error, error.errors[0], 0);
    assertCleanup(m.events, 1, 1);
  });
}
test('catalogChild cleanup: false-valued rollback alone is never mistaken for success', () => {
  const m = fixture({ ROLLBACK: false });
  assert.equal(caught(m.invoke), false);
  assertCleanup(m.events, 1, 1);
});
test('catalogChild cleanup: undefined connection-close failure is never mistaken for success', () => {
  const m = fixture({ 'connection-close': undefined });
  assert.equal(caught(m.invoke), undefined);
  assertCleanup(m.events, 1, 1);
});
test('catalogChild cleanup: smoke statement failure still attempts statement, rollback and connection cleanup', () => {
  const primary = new Error('statement read'), rollback = new Error('rollback'), close = new Error('close');
  const m = fixture({ next: primary, ROLLBACK: rollback, 'connection-close': close });
  const error = caught(m.invoke);
  assert.ok(error instanceof AggregateError);
  pair(error.errors[0], primary, rollback);
  pair(error, error.errors[0], close);
  assert.equal(count(m.events, 'statement-close'), 1);
  assertCleanup(m.events, 1, 1);
});
test('catalogChild cleanup: existing limit refusal and pre-snapshot ownership remain unchanged', () => {
  const m = fixture({}, 63);
  assert.match(String(caught(m.invoke)), /V2_INSPECTOR_LIMIT_RAISE/);
  assertCleanup(m.events, 0, 1);
  assert.ok(!m.events.includes('apply'));
});
test('catalogChild cleanup: no SQLite binding or maintained module was imported by the seam', () => {
  const loaded = Reflect.get(process, 'moduleLoadList') as readonly string[];
  assert.ok(Array.isArray(loaded) && loaded.every(name => typeof name === 'string'));
  assert.ok(!loaded.some(name => /sqlite/i.test(name)));
  assert.doesNotMatch(compiled.outputText, /\bimport\b|\brequire\s*\(/);
  assert.equal(declarations[0].modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword) ?? false, false);
});
