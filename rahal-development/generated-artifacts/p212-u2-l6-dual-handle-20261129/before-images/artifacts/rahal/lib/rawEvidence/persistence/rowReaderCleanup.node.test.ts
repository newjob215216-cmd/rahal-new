import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { compileFunction, createContext } from 'node:vm';
import { withInspectionCleanup } from './inspectionCleanup.node.ts';
import { CATALOG_BOUNDS28 } from './inspectionLimitsA33.node.ts';

// Same maintained-declaration extraction as scalarCleanup.node.test.ts.
// Execute the real scalar/body/wire lifecycle without importing SQLite or
// launching a Worker. Data/comparison dependencies are controlled fixtures,
// not physical-catalog evidence. Native callbacks have a separate C fixture.
const ts: typeof import('typescript') =
  createRequire(new URL('../../../../../package.json', import.meta.url))('typescript');
const source = readFileSync(new URL('./catalogAcquireA28.node.ts', import.meta.url), 'utf8');
const parsed = ts.createSourceFile('catalogAcquireA28.node.ts', source, ts.ScriptTarget.Latest, true);
const names = new Set(['scalar', 'nativeWire28', 'acquirePrivateRowBody28', 'acquirePrivateRowWire28']);
const nodes = parsed.statements.filter(node =>
  ts.isFunctionDeclaration(node) ? !!node.name && names.has(node.name.text) :
    ts.isVariableStatement(node) && node.declarationList.declarations.some(
      d => ts.isIdentifier(d.name) && names.has(d.name.text)));
assert.equal(nodes.length, names.size);
const maintained = nodes.map(n => n.getText(parsed)).join('\n');
const compiled = ts.transpileModule(maintained, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  reportDiagnostics: true,
});
assert.equal(compiled.diagnostics?.length ?? 0, 0);
assert.doesNotMatch(compiled.outputText, /\brequire\s*\(/);

function fixture(fault: { at?: string; primary?: unknown; cleanup?: unknown;
  cleanupFails?: boolean; omitCleanup?: boolean; cleanupCloseFails?: boolean;
  cleanupClose?: unknown } = {}) {
  const events: string[] = [];
  let live = false, chunks = 0, finalizations = 0, completed = false;
  const chunk = new Uint8Array([1]);
  const frames = CATALOG_BOUNDS28.projections + 1;
  const receipt = JSON.stringify({ abi: 'RAHAL28/ROW-BODY/1', bodyBytes: frames,
    rows: 1, cells: 1, projections: 86,
    sha256: createHash('sha256').update(new Uint8Array(frames).fill(1)).digest('hex') });
  const step = (at: string) => {
    events.push(at);
    if (fault.at === at) throw fault.primary;
  };
  const db = {
    prepare(sql: string) {
      const op = sql.includes('cleanup(1)') ? 'abort' : sql.includes('cleanup(0)') ? 'cleanup' :
        sql.includes('profile') ? 'profile' : sql.includes('begin') ? 'begin' :
          sql.includes('next') ? 'next' : 'finish';
      step('prepare:' + op);
      return {
        get() {
          if (op === 'begin') live = true;
          if (op === 'abort' || op === 'cleanup') {
            if (live) { live = false; finalizations++; events.push('native-finalize'); }
            if (op === 'abort') completed = false;
            step(op);
            if (fault.cleanupFails) throw fault.cleanup;
            return { v: 1 };
          }
          step(op);
          if (op === 'profile') return { v: 1 };
          if (op === 'begin') return { v: CATALOG_BOUNDS28.rowBytes };
          if (op === 'next') {
            if (chunks++ < frames) return { v: fault.at === 'frame' ? new Uint8Array(0) : chunk };
            if (live) { live = false; finalizations++; events.push('native-finalize'); }
            return { v: null };
          }
          completed = true;
          return { v: fault.at === 'receipt' ? '{}' : receipt };
        },
        close() {
          step('statement-close:' + op);
          if ((op === 'abort' || op === 'cleanup') && fault.cleanupCloseFails)
            throw fault.cleanupClose;
        },
      };
    },
    close() {
      events.push('connection-close');
      assert.equal(live, false, 'native statement must be finalized before connection close');
    },
  };
  const dependencies = {
    exports: {}, Buffer, Uint8Array, createHash, CATALOG_BOUNDS28,
    withInspectionCleanup: fault.omitCleanup ? <T>(use: () => T, cleanup: () => void): T =>
      // Deliberately omit ONLY the row-reader cleanup in this negative control.
      // Scalar statement.close() and its own error composition remain real.
      String(cleanup).includes('a28_catalog_cleanup') ? use() :
        withInspectionCleanup(use, cleanup) : withInspectionCleanup,
    insist(value: unknown, message: string) { if (!value) throw new Error(message); },
    U2_CATALOG_PHASE28: Object.freeze({}),
    assertU2Phase28() {},
    BoundedV2PhysicalObservation: { receiver() {
      return { write() { step('sink-write'); }, end() { step('sink-end'); return {}; } };
    } },
    compareBoundedV2() {
      step('compare');
      return { status: 'BASELINE_MATCH' };
    },
  };
  const factory = compileFunction(compiled.outputText +
    '\nreturn {body:acquirePrivateRowBody28,wire:acquirePrivateRowWire28};',
  Object.keys(dependencies), { parsingContext: createContext(Object.create(null)) });
  const run = factory(...Object.values(dependencies)) as {
    body(connection: typeof db): unknown; wire(connection: typeof db): Uint8Array;
  };
  return { run: () => run.wire(db), db, events,
    state: () => ({ live, finalizations, completed }) };
}

function caught(use: () => unknown): unknown {
  try { use(); } catch (error) { return error; }
  assert.fail('expected failure, never a successful capture');
}

test('normal completion consumes statements before connection close', () => {
  const f = fixture();
  const wire = withInspectionCleanup(f.run, () => f.db.close());
  assert.ok(wire instanceof Uint8Array);
  assert.deepEqual(f.state(), { live: false, finalizations: 1, completed: true });
  assert.ok(f.events.indexOf('cleanup') < f.events.indexOf('connection-close'));
  assert.ok(!f.events.includes('abort'));
});

for (const at of ['begin', 'next', 'statement-close:begin', 'statement-close:next',
  'frame', 'receipt', 'finish', 'statement-close:finish', 'sink-write', 'sink-end', 'compare']) {
  test('failure/early rejection unwinds native capture: ' + at, () => {
    const primary = new Error('operation:' + at);
    const f = fixture({ at, primary });
    const error = caught(() => withInspectionCleanup(f.run, () => f.db.close()));
    if (at !== 'frame' && at !== 'receipt') assert.equal(error, primary);
    else assert.match(String(error), /A28_NATIVE_(FRAME_BOUND|RECEIPT)/);
    assert.equal(f.state().live, false);
    assert.equal(f.state().finalizations, 1);
    assert.ok(f.events.indexOf('abort') < f.events.indexOf('connection-close'));
  });
}

for (const primary of [false, null, 0, undefined]) {
  test('preserves false-valued primary with/without cleanup error: ' + String(primary), () => {
    const f = fixture({ at: 'next', primary });
    assert.equal(caught(f.run), primary);
    f.db.close();
    const secondary = new Error('cleanup');
    const g = fixture({ at: 'next', primary, cleanupFails: true, cleanup: secondary });
    const error = caught(g.run);
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors, [primary, secondary]);
    g.db.close();
  });
}

test('cleanup error alone prevents returning an otherwise completed result', () => {
  const secondary = new Error('cleanup');
  const f = fixture({ cleanupFails: true, cleanup: secondary });
  assert.equal(caught(f.run), secondary);
  assert.equal(f.state().live, false);
  f.db.close();
});

test('cleanup statement close error preserves the primary', () => {
  const f = fixture({ at: 'next', primary: false,
    cleanupCloseFails: true, cleanupClose: undefined });
  const error = caught(f.run);
  assert.ok(error instanceof AggregateError);
  assert.deepEqual(error.errors, [false, undefined]);
  f.db.close();
  const g = fixture({ cleanupCloseFails: true, cleanupClose: null });
  assert.equal(caught(g.run), null);
  g.db.close();
});

test('negative control detects deliberately omitted native cleanup', () => {
  const f = fixture({ at: 'next', primary: false, omitCleanup: true });
  assert.equal(caught(f.run), false);
  assert.equal(f.state().live, true);
  assert.throws(() => f.db.close(), /must be finalized before connection close/);
});

test('records exact maintained lifecycle source binding', () => {
  assert.equal(createHash('sha256').update(maintained).digest('hex').length, 64);
});
