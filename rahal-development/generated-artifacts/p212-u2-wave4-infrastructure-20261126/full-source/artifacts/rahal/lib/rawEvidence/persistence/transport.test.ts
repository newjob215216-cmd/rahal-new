import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeEnvelope, decodeEnvelope, equalBytes } from './transport.ts';
import { decodeRawValue } from '../serialization.ts';
import { event, observation, proposedPolicy, scope } from './sqlite.node.test.ts';
import type { Writer } from './model.ts';
const writer: Writer = { lease: { scope, acquisitionSessionId: 'session', streamId: 'stream' }, epoch: 1, secret: 'fixture' };
const text = (v: unknown) => new TextDecoder().decode(encodeEnvelope(v, proposedPolicy.raw));
const decode = (s: string) => decodeEnvelope(new TextEncoder().encode(s), proposedPolicy.raw, proposedPolicy.parser);
test('capture-event canonical golden fixture and exact fixed order', () => {
  assert.equal(text(event(writer)), '{"schemaVersion":1,"serialization":"RAHAL_RAW_VALUE_V1","kind":"CAPTURE_EVENT","scope":{"ownerAccountId":"synthetic-account","motorcycleId":"synthetic-bike","rideId":"synthetic-ride","scopeFenceId":"fence-1"},"acquisitionSessionId":"session","streamId":"stream","sequence":1,"eventId":"raw-event:v1:[\\"session\\",\\"stream\\",1]","receivedAt":{"source":"INJECTED_RECEIPT_CLOCK","clockDomain":"UNIX_EPOCH","unit":"MILLISECONDS","value":1700000001000},"capabilitySnapshot":{"permission":"UNKNOWN","capability":"UNKNOWN","availability":"UNKNOWN"},"captureDiagnostics":[],"event":"CAPTURE_FAILED"}');
});
test('every observation and nested metadata field follows the frozen order', () => {
  const parsed = JSON.parse(text(observation(writer)));
  assert.deepEqual(Object.keys(parsed), ['schemaVersion', 'serialization', 'kind', 'scope', 'acquisitionSessionId',
    'streamId', 'sequence', 'observationId', 'receivedAt', 'capabilitySnapshot', 'captureDiagnostics', 'source',
    'originalPayload', 'sourceTimestamp', 'units', 'coordinateFrame', 'acquisitionProvenance']);
  for (const [key, order] of Object.entries({
    source: ['modality', 'metric', 'adapterId', 'adapterVersion', 'channel'],
    originalPayload: ['serialization', 'value'], sourceTimestamp: ['sourcePath', 'presence', 'clockDomain', 'unit'],
    units: ['position', 'accuracy', 'speed', 'heading'], acquisitionProvenance: ['sourceReference', 'acquisitionMethod'],
  })) assert.deepEqual(Object.keys(parsed[key]), order);
});
test('metadata insertion order does not affect bytes; payload entry order does', () => {
  const a = observation(writer, { timestamp: 1, a: 1, b: 2 });
  const reversed: Record<string, unknown> = Object.fromEntries(Object.entries(a).reverse());
  reversed.scope = Object.fromEntries(Object.entries(a.scope).reverse());
  assert.equal(text(a), text(reversed));
  assert.notEqual(text(a), text(observation(writer, { timestamp: 1, b: 2, a: 1 })));
});
test('all tags, prototype distinctions, holes, Unicode and strings survive without normalization', () => {
  const payload = { timestamp: 1, extra: [undefined, , null, -0, NaN, Infinity, -Infinity,
    Object.assign(Object.create(null), { key: 'null prototype' }), true, false, 0, 'é é \ud800 \udfff 😀 / \u2028\u2029'] };
  const a = observation(writer, payload), bytes = encodeEnvelope(a, proposedPolicy.raw);
  const decoded = decodeEnvelope(bytes, proposedPolicy.raw, proposedPolicy.parser);
  assert.equal(decoded.kind, 'GPS_POSITION_CALLBACK');
  if (decoded.kind !== 'GPS_POSITION_CALLBACK') return;
  assert.deepEqual(decodeRawValue(decoded.originalPayload, proposedPolicy.raw), payload);
  assert.ok(equalBytes(bytes, encodeEnvelope(decoded, proposedPolicy.raw)));
  const s = new TextDecoder().decode(bytes);
  assert.ok(s.includes('\\ud800') && s.includes('\\udfff') && s.includes('😀 / \u2028\u2029'));
  assert.ok(!s.includes('�'));
});
test('optional device absence, explicit null and string remain distinct; undefined is invalid', () => {
  const a = observation(writer);
  const b = { ...a, acquisitionProvenance: { ...a.acquisitionProvenance, deviceId: null } };
  assert.notEqual(text(a), text(b));
  assert.notEqual(text(b), text({ ...b, acquisitionProvenance: { ...b.acquisitionProvenance, deviceId: 'synthetic' } }));
  assert.throws(() => text({ ...b, acquisitionProvenance: { ...b.acquisitionProvenance, deviceId: undefined } }));
});
test('control strings use exact short escapes and lowercase required hex', () => {
  const value = '\0\u0001\b\t\n\f\r"\\/';
  assert.ok(text(observation(writer, { timestamp: 1, value })).includes('\\u0000\\u0001\\b\\t\\n\\f\\r\\"\\\\/'));
});
for (const [n, spelling] of [[1e-7, '1e-7'], [1e-6, '0.000001'], [1e20, '100000000000000000000'],
  [1e21, '1e+21'], [Number.MIN_VALUE, '5e-324'], [Number.MAX_VALUE, '1.7976931348623157e+308'],
  [0.30000000000000004, '0.30000000000000004']] as const) {
  test(`finite numeric golden spelling ${n}`, () => {
    const s = text(observation(writer, { timestamp: 1, value: n }));
    assert.ok(s.includes(`["number",${spelling}]`));
    assert.equal(text(decode(s)), s);
  });
}
test('stored V1 rejects whitespace, BOM, optional escapes, alternate order and duplicate keys', () => {
  const s = text(event(writer));
  for (const modified of [' ' + s, s + '\n', '\ufeff' + s, s.replace('"schemaVersion"', '"\\u0073chemaVersion"'),
    s.replace('"schemaVersion":1', '"schemaVersion":1.0'), s.replace('"schemaVersion":1', '"schemaVersion":1e0'),
    s.replace('{"schemaVersion":1,', '{"schemaVersion":1,"schemaVersion":1,'),
    JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(s)).reverse()))]) {
    assert.throws(() => decode(modified));
  }
});
test('validation-required diagnostics repair is rejected instead of silently added', () => {
  const a = observation(writer, { timestamp: -1 });
  assert.ok(a.captureDiagnostics.length > 0);
  assert.throws(() => text({ ...a, captureDiagnostics: [] }), /CONTENT_REPAIR_REQUIRED/);
});
test('accessors and unknown envelope properties fail without invoking accessors', () => {
  let calls = 0;
  const a = Object.defineProperty({ ...event(writer) }, 'event', { enumerable: true, get() { calls++; return 'CAPTURE_FAILED'; } });
  assert.throws(() => text(a)); assert.equal(calls, 0);
  assert.throws(() => text({ ...event(writer), payload: {} }));
});
