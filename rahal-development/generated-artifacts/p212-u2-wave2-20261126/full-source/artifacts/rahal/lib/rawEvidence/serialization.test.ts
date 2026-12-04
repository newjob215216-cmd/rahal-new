import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RAW_SERIALIZATION, encodeRawValue, decodeRawValue, encodedByteLength, validateLimits,
  RawEvidenceError, type RawEvidenceLimits,
} from './serialization.ts';

// Synthetic limits are test inputs, not production defaults.
const limits: RawEvidenceLimits = Object.freeze({
  maxDepth: 32, maxNodes: 1000, maxEncodedObservationBytes: 100000, maxArrayLength: 100, maxObjectEntries: 100,
});
const roundtrip = (value: unknown) => decodeRawValue(encodeRawValue(value, limits), limits);
const encoded = (value: unknown) => ({ serialization: RAW_SERIALIZATION, value });
function rejects(fn: () => unknown, code: string) {
  assert.throws(fn, (e: unknown) => e instanceof RawEvidenceError && e.code === code);
}
function limitFailure(fn: () => unknown, key: keyof RawEvidenceLimits, path: readonly (string | number)[] = []) {
  assert.throws(fn, (e: unknown) => {
    assert.ok(e instanceof RawEvidenceError);
    assert.equal(e.code, 'LIMIT_EXCEEDED');
    assert.equal(e.limit, key);
    assert.deepEqual(e.path, path);
    return true;
  });
}
test('primitive tags preserve null, undefined, booleans and strings', () => {
  for (const v of [null, undefined, true, false, '', 'null', 'undefined']) assert.equal(roundtrip(v), v);
  assert.notDeepEqual(encodeRawValue(null, limits), encodeRawValue(undefined, limits));
});
test('absent object properties, explicit undefined and null remain distinct', () => {
  const result = roundtrip({ absentSibling: 1, undef: undefined, nil: null }) as Record<string, unknown>;
  assert.ok(!Object.hasOwn(result, 'missing'));
  assert.ok(Object.hasOwn(result, 'undef'));
  assert.equal(result.undef, undefined);
  assert.equal(result.nil, null);
  assert.notDeepEqual(encodeRawValue({}, limits), encodeRawValue({ missing: undefined }, limits));
});
test('array holes remain distinct from undefined and null after JSON transport', () => {
  const source = new Array(3); source[1] = undefined; source[2] = null;
  const wire = JSON.parse(JSON.stringify(encodeRawValue(source, limits)));
  const out = decodeRawValue(wire, limits) as unknown[];
  assert.equal(out.length, 3);
  assert.ok(!Object.hasOwn(out, 0));
  assert.ok(Object.hasOwn(out, 1));
  assert.equal(out[1], undefined);
  assert.equal(out[2], null);
});
test('negative zero and positive zero have distinct tags', () => {
  assert.ok(Object.is(roundtrip(-0), -0));
  assert.ok(Object.is(roundtrip(0), 0));
  assert.notDeepEqual(encodeRawValue(-0, limits), encodeRawValue(0, limits));
});
test('NaN and both infinities survive JSON transport without becoming null', () => {
  const source = [NaN, Infinity, -Infinity];
  const out = decodeRawValue(JSON.parse(JSON.stringify(encodeRawValue(source, limits))), limits) as number[];
  assert.ok(Number.isNaN(out[0]));
  assert.equal(out[1], Infinity);
  assert.equal(out[2], -Infinity);
});
test('finite numeric edge values round-trip to the same JS Number', () => {
  for (const v of [Number.MIN_VALUE, -Number.MIN_VALUE, Number.MAX_VALUE, -Number.MAX_VALUE,
    Number.EPSILON, Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 2 ** 53, 1e-300, -1e100,
    0.1, 1 / 3, 1700000000000.25]) {
    assert.ok(Object.is(decodeRawValue(JSON.parse(JSON.stringify(encodeRawValue(v, limits))), limits), v));
  }
});
test('Unicode and unpaired surrogates preserve exact code units', () => {
  for (const v of ['رحال', '🏍', '\ud800', '\udc00', 'e\u0301', '\u00e9', '\u0000']) {
    assert.equal(decodeRawValue(JSON.parse(JSON.stringify(encodeRawValue(v, limits))), limits), v);
  }
  assert.notDeepEqual(encodeRawValue('e\u0301', limits), encodeRawValue('\u00e9', limits));
});
test('object entry order is observable JS enumeration order, not sorted keys', () => {
  const source: Record<string, unknown> = {};
  source.z = 1; source['10'] = 2; source['2'] = 3; source.a = 4;
  const tree = encodeRawValue(source, limits);
  assert.deepEqual((tree.value as readonly unknown[])[2], [
    ['2', ['number', 3]], ['10', ['number', 2]], ['z', ['number', 1]], ['a', ['number', 4]],
  ]);
  assert.deepEqual(Object.keys(roundtrip(source) as object), Object.keys(source));
});
test('empty, nested and null-prototype objects retain supported structure', () => {
  const source = Object.assign(Object.create(null), { a: [{}, [], { b: undefined }] });
  const out = roundtrip(source) as Record<string, unknown>;
  assert.equal(Object.getPrototypeOf(out), null);
  assert.deepEqual(out, source);
  assert.deepEqual(roundtrip({}), {});
  assert.deepEqual(roundtrip([]), []);
});
test('tag-like source objects remain ordinary source values', () => {
  const source = { serialization: RAW_SERIALIZATION, value: ['nan'], tag: 'undefined' };
  assert.deepEqual(roundtrip(source), source);
});
test('special property names cannot pollute object prototypes', () => {
  const source = JSON.parse('{"__proto__":{"polluted":true},"constructor":7}');
  const out = roundtrip(source) as Record<string, unknown>;
  assert.ok(Object.hasOwn(out, '__proto__'));
  assert.equal(Object.getPrototypeOf(out), Object.prototype);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.deepEqual(out, source);
});
test('shared non-cyclic objects are copied rather than treated as cycles', () => {
  const shared = { x: 1 };
  const out = roundtrip({ a: shared, b: shared }) as { a: object; b: object };
  assert.deepEqual(out.a, out.b);
  assert.notEqual(out.a, out.b);
  assert.notEqual(out.a, shared);
});
test('object and array cycles are explicitly rejected', () => {
  const obj: Record<string, unknown> = {}; obj.self = obj;
  const array: unknown[] = []; array.push(array);
  rejects(() => encodeRawValue(obj, limits), 'CYCLE');
  rejects(() => encodeRawValue(array, limits), 'CYCLE');
});
test('getters and setters are rejected without invocation', () => {
  let calls = 0;
  for (const source of [
    Object.defineProperty({}, 'x', { enumerable: true, get() { calls++; return 1; } }),
    Object.defineProperty({}, 'x', { enumerable: true, set(_) { calls++; } }),
    Object.defineProperty([], '0', { enumerable: true, get() { calls++; return 1; } }),
  ]) rejects(() => encodeRawValue(source, limits), 'ACCESSOR');
  assert.equal(calls, 0);
});
test('functions, symbols and BigInt are rejected, including nested values', () => {
  for (const value of [() => 1, Symbol('x'), BigInt(1)]) {
    rejects(() => encodeRawValue(value, limits), 'UNSUPPORTED_VALUE');
    rejects(() => encodeRawValue({ nested: value }, limits), 'UNSUPPORTED_VALUE');
  }
});
test('symbol keys and non-enumerable properties are not silently omitted', () => {
  rejects(() => encodeRawValue({ [Symbol('x')]: 1 }, limits), 'SYMBOL_KEY');
  rejects(() => encodeRawValue(Object.defineProperty({}, 'x', { value: 1 }), limits), 'NON_ENUMERABLE');
  const arr = [1]; Object.defineProperty(arr, '0', { enumerable: false });
  rejects(() => encodeRawValue(arr, limits), 'NON_ENUMERABLE');
});
test('unsupported prototypes and array custom properties are rejected', () => {
  class Example { x = 1; }
  for (const value of [new Date(), new Map(), new Set(), new Example(), new Uint8Array(1)]) {
    rejects(() => encodeRawValue(value, limits), 'UNSUPPORTED_OBJECT');
  }
  const arr = Object.assign([1], { extra: 2 });
  rejects(() => encodeRawValue(arr, limits), 'ARRAY_CUSTOM_PROPERTY');
  const symbolic = [1]; Object.defineProperty(symbolic, Symbol('x'), { value: 1 });
  rejects(() => encodeRawValue(symbolic, limits), 'SYMBOL_KEY');
});
test('malformed tags, arities, scalar values and misplaced holes are rejected', () => {
  for (const value of [[], ['null', 1], ['string', 1], ['boolean', 'false'], ['number', NaN],
    ['number', Infinity], ['number', -0], ['array', {}], ['object', 'BAD', []],
    ['object', 'OBJECT', [['x']]], ['object', 'OBJECT', [['x', ['null']], ['x', ['undefined']]]]]) {
    assert.throws(() => decodeRawValue(encoded(value), limits), RawEvidenceError);
  }
  rejects(() => decodeRawValue(encoded(['hole']), limits), 'MISPLACED_HOLE');
  rejects(() => decodeRawValue(encoded(['other']), limits), 'UNKNOWN_TAG');
});
test('malformed encoded containers, accessors and versions fail without getters', () => {
  let calls = 0;
  const bad = Object.defineProperty({}, 'serialization', { enumerable: true, get() { calls++; return RAW_SERIALIZATION; } });
  rejects(() => decodeRawValue(bad, limits), 'ACCESSOR');
  const node = Object.defineProperty(['string', 'x'], '1', { get() { calls++; return 'x'; } });
  rejects(() => decodeRawValue(encoded(node), limits), 'ACCESSOR');
  assert.equal(calls, 0);
  rejects(() => decodeRawValue({ serialization: 'RAHAL_RAW_VALUE_V2', value: ['null'] }, limits), 'UNSUPPORTED_SERIALIZATION');
  rejects(() => decodeRawValue({ serialization: RAW_SERIALIZATION, value: ['null'], extra: true }, limits), 'MALFORMED_ENCODING');
  assert.throws(() => decodeRawValue(encoded(['array', new Array(1)]), limits), RawEvidenceError);
});
test('encoded cycles, custom properties and impossible numeric-key orders are rejected', () => {
  const node: unknown[] = ['array', []]; (node[1] as unknown[]).push(node);
  rejects(() => decodeRawValue(encoded(node), limits), 'CYCLE');
  rejects(() => decodeRawValue(encoded(Object.assign(['null'], { extra: 1 })), limits), 'ARRAY_CUSTOM_PROPERTY');
  rejects(() => decodeRawValue(encoded(['object', 'OBJECT', [['2', ['null']], ['1', ['null']]]]), limits), 'INVALID_ENTRY_ORDER');
});
test('missing, invalid, unknown and accessor-based limits fail closed', () => {
  for (const value of [undefined, null, {}, { ...limits, maxNodes: 0 }, { ...limits, maxDepth: -1 },
    { ...limits, maxArrayLength: Infinity }, { ...limits, maxObjectEntries: 1.5 },
    { ...limits, maxEncodedObservationBytes: Number.MAX_SAFE_INTEGER + 1 }, { ...limits, unknown: 1 }]) {
    assert.throws(() => encodeRawValue(null, value as RawEvidenceLimits), RawEvidenceError);
    assert.throws(() => decodeRawValue(encoded(['null']), value as RawEvidenceLimits), RawEvidenceError);
  }
  let calls = 0;
  const value = Object.defineProperty({ ...limits }, 'maxNodes', { get() { calls++; return 100; } });
  rejects(() => validateLimits(value), 'ACCESSOR');
  assert.equal(calls, 0);
});
test('depth boundary counts root as zero and checks encode and decode', () => {
  const value = { child: 1 };
  const tree = encodeRawValue(value, limits);
  assert.deepEqual(decodeRawValue(tree, { ...limits, maxDepth: 1 }), value);
  assert.ok(encodeRawValue(value, { ...limits, maxDepth: 1 }));
  limitFailure(() => encodeRawValue(value, { ...limits, maxDepth: 0 }), 'maxDepth', ['child']);
  limitFailure(() => decodeRawValue(tree, { ...limits, maxDepth: 0 }), 'maxDepth', ['child']);
});
test('node boundary counts source nodes including holes, on encode and decode', () => {
  const source = [1, , undefined];
  const tree = encodeRawValue(source, limits);
  assert.ok(encodeRawValue(source, { ...limits, maxNodes: 4 }));
  assert.deepEqual(decodeRawValue(tree, { ...limits, maxNodes: 4 }), source);
  limitFailure(() => encodeRawValue(source, { ...limits, maxNodes: 3 }), 'maxNodes', [2]);
  limitFailure(() => decodeRawValue(tree, { ...limits, maxNodes: 3 }), 'maxNodes', [2]);
});
test('byte boundary is exact UTF-8 encoded JSON size, with no truncation', () => {
  const source = 'رحال 🏍 \ud800';
  const tree = encodeRawValue(source, limits);
  const bytes = encodedByteLength(tree);
  assert.equal(bytes, Buffer.byteLength(JSON.stringify(tree), 'utf8'));
  assert.deepEqual(encodeRawValue(source, { ...limits, maxEncodedObservationBytes: bytes }), tree);
  assert.equal(decodeRawValue(tree, { ...limits, maxEncodedObservationBytes: bytes }), source);
  limitFailure(() => encodeRawValue(source, { ...limits, maxEncodedObservationBytes: bytes - 1 }), 'maxEncodedObservationBytes');
  limitFailure(() => decodeRawValue(tree, { ...limits, maxEncodedObservationBytes: bytes - 1 }), 'maxEncodedObservationBytes');
});
test('array and object limits accept exact boundaries and reject overflow without truncation', () => {
  for (const [value, key] of [[[1, 2], 'maxArrayLength'], [{ a: 1, b: 2 }, 'maxObjectEntries']] as const) {
    const tree = encodeRawValue(value, limits);
    assert.deepEqual(decodeRawValue(tree, { ...limits, [key]: 2 }), value);
    assert.ok(encodeRawValue(value, { ...limits, [key]: 2 }));
    limitFailure(() => encodeRawValue(value, { ...limits, [key]: 1 }), key);
    limitFailure(() => decodeRawValue(tree, { ...limits, [key]: 1 }), key);
  }
});
test('output is detached and recursively frozen without freezing caller input', () => {
  const source = { a: [{ b: 'x' }] };
  const tree = encodeRawValue(source, limits);
  assert.ok(!Object.isFrozen(source));
  assert.ok(!Object.isFrozen(source.a));
  assert.ok(Object.isFrozen(tree));
  assert.ok(Object.isFrozen(tree.value));
  const out = decodeRawValue(tree, limits) as typeof source;
  assert.notEqual(out, source);
  assert.notEqual(out.a, source.a);
  assert.ok(Object.isFrozen(out.a[0]));
  source.a[0].b = 'changed';
  assert.equal(out.a[0].b, 'x');
  assert.throws(() => { out.a[0].b = 'no'; }, TypeError);
});
test('repeated encode/decode is deterministic and does not freeze encoded caller input', () => {
  const source = { z: [NaN, , undefined, -0], a: { x: '🏍' } };
  const first = encodeRawValue(source, limits);
  assert.deepEqual(first, encodeRawValue(source, limits));
  const wire = JSON.parse(JSON.stringify(first));
  assert.deepEqual(encodeRawValue(decodeRawValue(wire, limits), limits), first);
  assert.ok(!Object.isFrozen(wire));
  assert.ok(!Object.isFrozen(wire.value));
});
