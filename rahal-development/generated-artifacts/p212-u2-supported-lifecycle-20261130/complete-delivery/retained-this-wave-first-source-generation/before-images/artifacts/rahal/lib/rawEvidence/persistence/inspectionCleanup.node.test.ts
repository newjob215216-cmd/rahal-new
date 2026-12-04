import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { withInspectionCleanup } from './inspectionCleanup.node.ts';
import { integratedWorkerSource29 } from './workerTransformA29.node.mjs';

test('inspection cleanup: return only after exactly one successful cleanup', () => {
  const order: string[] = [], value = Object.freeze({ bounded: true });
  const actual = withInspectionCleanup(() => { order.push('use'); return value; },
    () => { order.push('cleanup'); });
  order.push('returned');
  assert.equal(actual, value);
  assert.deepEqual(order, ['use', 'cleanup', 'returned']);
});

test('inspection cleanup: primary failure retains its exact identity', () => {
  const primary = new Error('read failed');
  let cleaned = 0;
  assert.throws(() => withInspectionCleanup(() => { throw primary; }, () => { cleaned++; }),
    error => error === primary);
  assert.equal(cleaned, 1);
});

test('inspection cleanup: cleanup failure forbids a successful return and is never retried', () => {
  const secondary = new Error('statement close failed');
  let closed = 0, published = false;
  assert.throws(() => {
    withInspectionCleanup(() => 'private result', () => { closed++; throw secondary; });
    published = true;
  }, error => error === secondary);
  assert.equal(closed, 1);
  assert.equal(published, false);
});

test('inspection cleanup: retain both read and close failures in causal order', () => {
  const primary = new Error('invalid row'), secondary = new Error('close uncertain');
  let closed = 0;
  assert.throws(() => withInspectionCleanup(() => { throw primary; },
    () => { closed++; throw secondary; }), error => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.message, 'V2_INSPECTION_CLEANUP_FAILED');
      assert.deepEqual(error.errors, [primary, secondary]);
      return true;
    });
  assert.equal(closed, 1);
});

for (const primary of [undefined, null, false, 0, '']) {
  test(`inspection cleanup: a false-valued primary (${String(primary)}) is not success`, () => {
    const secondary = new Error('close failed');
    let caught = false;
    try {
      withInspectionCleanup(() => { throw primary; }, () => { throw secondary; });
    } catch (error) {
      caught = true;
      assert.ok(error instanceof AggregateError);
      assert.equal(error.errors[0], primary);
      assert.equal(error.errors[1], secondary);
    }
    assert.equal(caught, true);
  });
}

test('inspection cleanup: false-valued cleanup failure is not suppressed', () => {
  const primary = new Error('read failed');
  assert.throws(() => withInspectionCleanup(() => { throw primary; }, () => { throw undefined; }),
    error => error instanceof AggregateError && error.errors[0] === primary &&
      error.errors.length === 2 && error.errors[1] === undefined);
});

test('inspection cleanup: outer database close still runs after both inner failures', () => {
  const primary = new Error('row'), statementClose = new Error('statement'), dbClose = new Error('database');
  const order: string[] = [];
  let emitted = false;
  assert.throws(() => {
    withInspectionCleanup(() => withInspectionCleanup(() => {
      order.push('read'); throw primary;
    }, () => { order.push('statement close'); throw statementClose; }),
    () => { order.push('database close'); throw dbClose; });
    emitted = true;
  }, error => {
    assert.ok(error instanceof AggregateError);
    assert.ok(error.errors[0] instanceof AggregateError);
    assert.deepEqual(error.errors[0].errors, [primary, statementClose]);
    assert.equal(error.errors[1], dbClose);
    return true;
  });
  assert.deepEqual(order, ['read', 'statement close', 'database close']);
  assert.equal(emitted, false);
});

test('inspection cleanup: failed acquisition is not adopted or closed', () => {
  let closed = 0;
  const acquire = (): never => { throw new Error('prepare failed'); };
  assert.throws(() => {
    const resource = acquire();
    withInspectionCleanup(() => resource, () => { closed++; });
  }, /prepare failed/);
  assert.equal(closed, 0);
});

test('inspection cleanup: validation failure still closes the statement', () => {
  let closed = 0;
  assert.throws(() => withInspectionCleanup(() => {
    assert.fail('invalid bounded scalar shape');
  }, () => { closed++; }), /invalid bounded scalar shape/);
  assert.equal(closed, 1);
});

test('inspection cleanup: generated current Worker retains cleanup and read-only source wiring', () => {
  // Source transformation only. Never import/execute generated Worker code,
  // load an extension, open SQLite, install a Guardian or invent an image pin.
  const root = fileURLToPath(new URL('.', import.meta.url));
  for (const version of ['a29', 'a30']) {
    const source = integratedWorkerSource29(root, version);
    assert.match(source, /import \{ withInspectionCleanup \} from '\.\/inspectionCleanup\.node\.ts'/);
    assert.match(source, /return withInspectionCleanup\(\(\)=>s\.get/);
    assert.match(source, /withInspectionCleanup\(\(\)=>\{\s+db\.loadExtension/);
    assert.match(source, /\},\(\)=>db\.close\(\)\);\s+insist\(captured,'A24_INCOMPLETE_CAPTURE'\)/);
    assert.ok(source.indexOf("insist(captured,'A24_INCOMPLETE_CAPTURE')") <
      source.indexOf('closedStatementsAndDatabase:true'));
    assert.match(source, /guardianSqliteUri413\(c\.scratch,'ro'\)/);
    assert.match(source, /const extensionSha256=null/); // Missing build input remains refused.
    assert.doesNotMatch(source, /ATTACH DATABASE|PRAGMA scratch\./);
  }
  const reader = readFileSync(new URL('./catalogAcquireA28.node.ts', import.meta.url), 'utf8');
  assert.match(reader, /return withInspectionCleanup\(\(\)=>\{[\s\S]*?\},\(\)=>statement\.close\(\)\)/);
  assert.doesNotMatch(reader, /\b(?:db|statement)\.all\(/);
});
