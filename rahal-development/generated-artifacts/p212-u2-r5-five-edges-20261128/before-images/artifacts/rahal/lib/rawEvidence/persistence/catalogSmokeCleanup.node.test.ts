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

// Assert the exact nested aggregate tree, not merely a flattened leaf list.
function ordered(error: unknown, shape: unknown): void {
  if (!Array.isArray(shape)) {
    assert.equal(error, shape);
    return;
  }
  assert.ok(error instanceof AggregateError);
  pair(error, error.errors[0], error.errors[1]);
  ordered(error.errors[0], shape[0]);
  ordered(error.errors[1], shape[1]);
}
function smokeCleanup(events: string[], owned = true) {
  assertCleanup(events, 1, 1);
  assert.equal(count(events, 'prepare'), 1);
  assert.equal(count(events, 'statement-close'), owned ? 1 : 0);
  assert.deepEqual(events.slice(owned ? -3 : -2),
    owned ? ['statement-close', 'ROLLBACK', 'connection-close'] : ['ROLLBACK', 'connection-close']);
}

test('smoke cleanup: exact maintained statement succeeds and closes before rollback and connection', t => {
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
  smokeCleanup(m.events);
  t.diagnostic('Exact maintained catalogChild declaration SHA-256: ' + bodySha256);
});
for (const stage of ['arrays', 'iterate', 'next']) {
  test(`smoke cleanup: ${stage} failure retains primary identity after successful statement close`, () => {
    const primary = new Error(stage);
    const m = fixture({ [stage]: primary });
    assert.equal(caught(m.invoke), primary);
    smokeCleanup(m.events);
  });
  test(`smoke cleanup: ${stage} and statement-close failures preserve both objects in order`, () => {
    const primary = new Error(stage), statement = new Error('statement close');
    const m = fixture({ [stage]: primary, 'statement-close': statement });
    ordered(caught(m.invoke), [primary, statement]);
    smokeCleanup(m.events);
  });
}
test('smoke cleanup: successful statement use cannot return if statement close fails', () => {
  const statement = new Error('statement close');
  const m = fixture({ 'statement-close': statement });
  assert.equal(caught(m.invoke), statement);
  assert.equal(count(m.events, 'next'), 2);
  smokeCleanup(m.events);
});
test('smoke cleanup: failed acquisition never closes an unowned statement', () => {
  const primary = new Error('prepare'), unownedClose = new Error('must not occur');
  const m = fixture({ prepare: primary, 'statement-close': unownedClose });
  assert.equal(caught(m.invoke), primary);
  assert.equal(count(m.events, 'arrays'), 0);
  smokeCleanup(m.events, false);
});
test('smoke cleanup: acquisition failure still preserves both outer cleanup failures', () => {
  const primary = new Error('prepare'), rollback = new Error('rollback'), connection = new Error('connection');
  const m = fixture({ prepare: primary, ROLLBACK: rollback, 'connection-close': connection });
  ordered(caught(m.invoke), [[primary, rollback], connection]);
  smokeCleanup(m.events, false);
});
const primary = new Error('statement use'), statement = new Error('statement close');
const rollback = new Error('rollback'), connection = new Error('connection close');
const combinations: Array<{ label: string; faults: Readonly<Record<string, unknown>>; shape: unknown }> = [
  { label: 'P + R', faults: { next: primary, ROLLBACK: rollback }, shape: [primary, rollback] },
  { label: 'P + C', faults: { next: primary, 'connection-close': connection }, shape: [primary, connection] },
  { label: 'P + R + C', faults: { next: primary, ROLLBACK: rollback, 'connection-close': connection },
    shape: [[primary, rollback], connection] },
  { label: 'P + S + R', faults: { next: primary, 'statement-close': statement, ROLLBACK: rollback },
    shape: [[primary, statement], rollback] },
  { label: 'P + S + C', faults: { next: primary, 'statement-close': statement, 'connection-close': connection },
    shape: [[primary, statement], connection] },
  { label: 'P + S + R + C', faults: {
    next: primary, 'statement-close': statement, ROLLBACK: rollback, 'connection-close': connection },
    shape: [[[primary, statement], rollback], connection] },
  { label: 'S + R', faults: { 'statement-close': statement, ROLLBACK: rollback }, shape: [statement, rollback] },
  { label: 'S + C', faults: { 'statement-close': statement, 'connection-close': connection }, shape: [statement, connection] },
  { label: 'S + R + C', faults: { 'statement-close': statement, ROLLBACK: rollback, 'connection-close': connection },
    shape: [[statement, rollback], connection] },
];
for (const c of combinations) {
  test(`smoke cleanup: ${c.label} retains exact nested causal relationships`, () => {
    const m = fixture(c.faults);
    ordered(caught(m.invoke), c.shape);
    smokeCleanup(m.events);
  });
}
for (const value of [undefined, null, false, 0, '']) {
  test(`smoke cleanup: false-valued use error ${String(value)} survives all three cleanup failures`, () => {
    const m = fixture({ next: value, 'statement-close': false, ROLLBACK: null, 'connection-close': 0 });
    ordered(caught(m.invoke), [[[value, false], null], 0]);
    smokeCleanup(m.events);
  });
  test(`smoke cleanup: false-valued statement-close error ${String(value)} cannot become success`, () => {
    const m = fixture({ 'statement-close': value });
    assert.equal(caught(m.invoke), value);
    assert.equal(count(m.events, 'next'), 2);
    smokeCleanup(m.events);
  });
  test(`smoke cleanup: false-valued use error ${String(value)} survives successful cleanup`, () => {
    const m = fixture({ next: value });
    assert.equal(caught(m.invoke), value);
    smokeCleanup(m.events);
  });
}
test('smoke cleanup: seam imports no SQLite or production module and adds no production export', () => {
  const loaded = Reflect.get(process, 'moduleLoadList') as readonly string[];
  assert.ok(Array.isArray(loaded) && loaded.every(name => typeof name === 'string'));
  assert.ok(!loaded.some(name => /sqlite/i.test(name)));
  assert.doesNotMatch(compiled.outputText, /\bimport\b|\brequire\s*\(/);
  assert.equal(declarations[0].modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword) ?? false, false);
});
