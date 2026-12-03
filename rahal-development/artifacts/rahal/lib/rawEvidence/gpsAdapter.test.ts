import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGpsCaptureAdapter, type GpsCaptureOptions, type GpsCaptureAdapter } from './gpsAdapter.ts';
import { validateGpsSourceDescriptor, type GpsSourceDescriptor } from './gpsSourceDescriptor.ts';
import { decodeRawValue, encodedByteLength, RawEvidenceError, type RawEvidenceLimits } from './serialization.ts';
import { validateRawObservation, observationIdentity, type RawObservation, type CaptureEvent } from './contracts.ts';
import type { RawEvidenceSink, SinkResult, CaptureLease } from './sink.ts';

// Explicit synthetic policies, not production defaults or measured thresholds.
const limits: RawEvidenceLimits = {
  maxDepth: 32, maxNodes: 3000, maxEncodedObservationBytes: 100000, maxArrayLength: 100, maxObjectEntries: 100,
};
function descriptor(channel: GpsSourceDescriptor['source']['channel'] = 'FOREGROUND_EXPO_LOCATION'): GpsSourceDescriptor {
  return {
    source: { modality: 'GPS', metric: 'POSITION', adapterId: 'disconnected-fixture', adapterVersion: '1', channel },
    sourceReference: `synthetic:${channel}`, acquisitionMethod: 'SYNTHETIC_RAW_CALLBACK',
    timestamp: { sourcePath: ['timestamp'], clockDomain: 'UNIX_EPOCH', unit: 'MILLISECONDS' },
    latitudePath: ['coords', 'latitude'], longitudePath: ['coords', 'longitude'],
    coordinateFrame: 'WGS84_GEODETIC_LAT_LON',
    units: { position: 'WGS84_DEGREES', accuracy: 'METERS', speed: 'METERS_PER_SECOND', heading: 'DEGREES_CLOCKWISE_FROM_NORTH' },
  };
}
function callback() {
  return { coords: { latitude: 24.123456789, longitude: 46.987654321, accuracy: 3.125, speed: -1, heading: 271.75 },
    timestamp: 1700000000000.25, mocked: false, extra: { unicode: 'رحال e\u0301 \ud800', undef: undefined, array: [1, , null] } };
}
function setup(patch: Partial<GpsCaptureOptions> = {}) {
  const calls: Array<{ lease: CaptureLease; record: RawObservation | CaptureEvent }> = [];
  const sink: RawEvidenceSink = {
    async appendObservation(lease, record) { calls.push({ lease, record }); return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.observationId }; },
    async appendCaptureEvent(lease, record) { calls.push({ lease, record }); return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.eventId }; },
  };
  const options: GpsCaptureOptions = {
    sourceDescriptor: descriptor(),
    scope: { ownerAccountId: 'account', motorcycleId: 'motorcycle', rideId: 'ride', scopeFenceId: 'fence' },
    acquisitionSessionId: 'session', streamId: 'stream', receiptClock: () => 1700000001000, sink, limits, ...patch,
  };
  return { adapter: createGpsCaptureAdapter(options), calls, options };
}
async function observation(adapter: GpsCaptureAdapter, input: unknown = callback()) {
  const out = await adapter.captureCallback(input);
  if (out.status !== 'SINK_RESULT') assert.fail(`unexpected ${out.status}`);
  return out;
}
function rejectsDescriptor(input: unknown) {
  assert.throws(() => validateGpsSourceDescriptor(input), RawEvidenceError);
}

test('all three channels retain explicit raw paths and detached immutable descriptors', () => {
  for (const channel of ['FOREGROUND_EXPO_LOCATION', 'BACKGROUND_EXPO_LOCATION', 'WEB_GEOLOCATION'] as const) {
    const input = JSON.parse(JSON.stringify(descriptor(channel)));
    const out = validateGpsSourceDescriptor(input);
    assert.equal(out.source.channel, channel);
    assert.deepEqual(out.timestamp.sourcePath, ['timestamp']);
    assert.deepEqual(out.latitudePath, ['coords', 'latitude']);
    assert.deepEqual(out.longitudePath, ['coords', 'longitude']);
    assert.equal(out.timestamp.clockDomain, 'UNIX_EPOCH');
    assert.equal(out.timestamp.unit, 'MILLISECONDS');
    assert.notEqual(out, input);
    assert.ok(Object.isFrozen(out.source) && Object.isFrozen(out.latitudePath) && Object.isFrozen(out.units));
    assert.ok(!Object.isFrozen(input) && !Object.isFrozen(input.source));
    input.source.channel = 'OTHER'; input.timestamp.sourcePath[0] = 'wrong';
    assert.equal(out.source.channel, channel);
    assert.deepEqual(out.timestamp.sourcePath, ['timestamp']);
  }
});
test('descriptor rejects unknown channels, modality, metric and unknown fields', () => {
  const good = descriptor();
  for (const patch of [{ channel: 'OTHER' }, { modality: 'ACCELEROMETER' }, { metric: 'VELOCITY' },
    { adapterId: '' }, { adapterVersion: ' ' }, { surprise: true }]) {
    rejectsDescriptor({ ...good, source: { ...good.source, ...patch } });
  }
  rejectsDescriptor({ ...good, surprise: true });
});
test('descriptor requires declared reference and method, never device-derived identity', () => {
  for (const key of ['sourceReference', 'acquisitionMethod']) {
    for (const value of ['', ' ', null, undefined, 42]) rejectsDescriptor({ ...descriptor(), [key]: value });
    const obj = { ...descriptor() } as Record<string, unknown>; delete obj[key]; rejectsDescriptor(obj);
  }
  rejectsDescriptor({ ...descriptor(), deviceId: 'hardware' });
});
test('descriptor rejects wrong, sparse, accessor and custom source paths without getters', () => {
  let calls = 0;
  const path = Object.defineProperty(['timestamp'], '0', { get() { calls++; return 'timestamp'; } });
  for (const sourcePath of [[], ['coords', 'timestamp'], ['timestamp.value'], [0], new Array(1), path,
    Object.assign(['timestamp'], { extra: 1 })]) {
    rejectsDescriptor({ ...descriptor(), timestamp: { ...descriptor().timestamp, sourcePath } });
  }
  rejectsDescriptor({ ...descriptor(), latitudePath: ['latitude'] });
  rejectsDescriptor({ ...descriptor(), longitudePath: ['coords', 'latitude'] });
  assert.equal(calls, 0);
});
test('descriptor clock, units and frames are explicit and compatible', () => {
  const d = descriptor();
  for (const clockDomain of ['UNIX_EPOCH', 'MONOTONIC', 'UNKNOWN'] as const) {
    for (const unit of ['MILLISECONDS', 'SECONDS', 'NANOSECONDS', 'UNKNOWN'] as const) {
      const out = validateGpsSourceDescriptor({ ...d, timestamp: { ...d.timestamp, clockDomain, unit } });
      assert.equal(out.timestamp.clockDomain, clockDomain); assert.equal(out.timestamp.unit, unit);
    }
  }
  rejectsDescriptor({ ...d, timestamp: { ...d.timestamp, clockDomain: 'BOOT' } });
  rejectsDescriptor({ ...d, timestamp: { ...d.timestamp, unit: 'TICKS' } });
  rejectsDescriptor({ ...d, units: { ...d.units, speed: 'KMH' } });
  rejectsDescriptor({ ...d, coordinateFrame: 'UNKNOWN' });
  rejectsDescriptor({ ...d, units: { ...d.units, position: 'UNKNOWN' } });
  const unknown = validateGpsSourceDescriptor({ ...d, coordinateFrame: 'UNKNOWN',
    units: { position: 'UNKNOWN', speed: 'UNKNOWN', accuracy: 'UNKNOWN', heading: 'UNKNOWN' } });
  assert.equal(unknown.coordinateFrame, 'UNKNOWN');
});
test('descriptor nested accessors are rejected without invocation', () => {
  let calls = 0;
  const source = Object.defineProperty({ ...descriptor().source }, 'channel', { get() { calls++; return 'WEB_GEOLOCATION'; } });
  rejectsDescriptor({ ...descriptor(), source });
  assert.equal(calls, 0);
});
test('all channel fixtures preserve complete raw callbacks, not flattened samples', async () => {
  for (const channel of ['FOREGROUND_EXPO_LOCATION', 'BACKGROUND_EXPO_LOCATION', 'WEB_GEOLOCATION'] as const) {
    const input = callback();
    const { adapter, calls } = setup({ sourceDescriptor: descriptor(channel) });
    const out = await observation(adapter, input);
    assert.deepEqual(decodeRawValue(out.record.originalPayload, limits), input);
    assert.equal(out.record.source.channel, channel);
    assert.equal(out.record.acquisitionProvenance.sourceReference, descriptor(channel).sourceReference);
    assert.ok(!Object.hasOwn(out.record.acquisitionProvenance, 'deviceId'));
    assert.equal(out.sinkResult.status, 'ACCEPTED_NOT_DURABLE');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].record, out.record);
    assert.deepEqual(out.position, { latitude: 'VALID', longitude: 'VALID' });
  }
});
test('accuracy, scalar speed, heading, Unicode and field presence are not rewritten', async () => {
  const input = callback();
  const out = await observation(setup().adapter, input);
  const raw = decodeRawValue(out.record.originalPayload, limits) as ReturnType<typeof callback>;
  assert.deepEqual(raw, input);
  assert.ok(Object.is(raw.timestamp, input.timestamp));
  assert.equal(raw.coords.speed, -1); assert.equal(raw.coords.accuracy, 3.125); assert.equal(raw.coords.heading, 271.75);
  assert.ok(!Object.hasOwn(raw, 'velocity') && !Object.hasOwn(raw.coords, 'velocity'));
  assert.ok(!Object.hasOwn(raw, 'distance') && !Object.hasOwn(raw, 'odometer'));
  assert.ok(Object.hasOwn(raw.extra, 'undef') && !Object.hasOwn(raw.extra.array, 1));
});
test('source object remains unchanged and unfrozen; constructed envelope is detached and frozen', async () => {
  const input = callback();
  const before = structuredClone(input);
  const out = await observation(setup().adapter, input);
  assert.deepEqual(input, before);
  assert.ok(!Object.isFrozen(input) && !Object.isFrozen(input.coords));
  assert.ok(Object.isFrozen(out.record) && Object.isFrozen(out.record.originalPayload) && Object.isFrozen(out.record.scope));
  input.coords.latitude = 0;
  const raw = decodeRawValue(out.record.originalPayload, limits) as ReturnType<typeof callback>;
  assert.equal(raw.coords.latitude, before.coords.latitude);
});
test('coordinate missing, undefined, null, malformed and out-of-range cases are retained', async () => {
  const cases = [[undefined, 'UNDEFINED'], [null, 'EXPLICIT_NULL'], ['24', 'MALFORMED'],
    [NaN, 'MALFORMED'], [Infinity, 'MALFORMED'], [-Infinity, 'MALFORMED'], [[], 'MALFORMED']] as const;
  for (const key of ['latitude', 'longitude'] as const) {
    for (const [value, status] of cases) {
      const input = { ...callback(), coords: { ...callback().coords, [key]: value } };
      const out = await observation(setup().adapter, input);
      assert.equal(out.position?.[key], status);
      assert.deepEqual(decodeRawValue(out.record.originalPayload, limits), input);
    }
    for (const value of key === 'latitude' ? [-90.001, 90.001] : [-180.001, 180.001]) {
      const input = { ...callback(), coords: { ...callback().coords, [key]: value } };
      const out = await observation(setup().adapter, input);
      assert.equal(out.position?.[key], 'OUT_OF_RANGE');
      assert.deepEqual(decodeRawValue(out.record.originalPayload, limits), input);
    }
    const coords: Record<string, unknown> = { ...callback().coords }; delete coords[key];
    const input = { ...callback(), coords };
    const out = await observation(setup().adapter, input);
    assert.equal(out.position?.[key], 'MISSING');
    assert.deepEqual(decodeRawValue(out.record.originalPayload, limits), input);
  }
});
test('coordinate boundaries and negative zero are not rounded or clamped', async () => {
  for (const [latitude, longitude] of [[-90, -180], [90, 180], [-0, -0]]) {
    const input = { coords: { latitude, longitude }, timestamp: 1 };
    const out = await observation(setup().adapter, input);
    assert.deepEqual(out.position, { latitude: 'VALID', longitude: 'VALID' });
    const raw = decodeRawValue(out.record.originalPayload, limits) as typeof input;
    assert.ok(Object.is(raw.coords.latitude, latitude)); assert.ok(Object.is(raw.coords.longitude, longitude));
  }
});
test('unknown coordinate frame does not assert WGS84 range validity', async () => {
  const d = descriptor();
  const out = await observation(setup({ sourceDescriptor: { ...d, coordinateFrame: 'UNKNOWN',
    units: { ...d.units, position: 'UNKNOWN' } } }).adapter, { coords: { latitude: 1000, longitude: 1000 } });
  assert.deepEqual(out.position, { latitude: 'FINITE_RANGE_UNKNOWN', longitude: 'FINITE_RANGE_UNKNOWN' });
});
test('missing or malformed coords container does not manufacture or drop positions', async () => {
  for (const input of [{}, { coords: null }, { coords: 'invalid' }, { coords: {} }]) {
    const out = await observation(setup().adapter, input);
    assert.deepEqual(out.position, { latitude: 'MISSING', longitude: 'MISSING' });
    assert.deepEqual(decodeRawValue(out.record.originalPayload, limits), input);
    assert.ok(out.record.captureDiagnostics.every(d => !d.code.includes('POSITION')));
  }
});
test('integer, fractional, monotonic, seconds and unknown timestamps preserve exact values', async () => {
  for (const [timestamp, clockDomain, unit] of [
    [1700000000000, 'UNIX_EPOCH', 'MILLISECONDS'], [1700000000000.25, 'UNIX_EPOCH', 'MILLISECONDS'],
    [1700000000.5, 'UNIX_EPOCH', 'SECONDS'], [0, 'MONOTONIC', 'NANOSECONDS'],
    [12.75, 'MONOTONIC', 'SECONDS'], [22.125, 'UNKNOWN', 'UNKNOWN'],
  ] as const) {
    const d = descriptor();
    const out = await observation(setup({ sourceDescriptor: { ...d, timestamp: { ...d.timestamp, clockDomain, unit } } }).adapter,
      { coords: { latitude: 1, longitude: 2 }, timestamp });
    const raw = decodeRawValue(out.record.originalPayload, limits) as { timestamp: number };
    assert.ok(Object.is(raw.timestamp, timestamp));
    assert.equal(out.record.sourceTimestamp.clockDomain, clockDomain); assert.equal(out.record.sourceTimestamp.unit, unit);
    assert.ok(!Object.hasOwn(out.record.sourceTimestamp, 'value'));
    if (clockDomain === 'UNKNOWN') assert.ok(out.record.captureDiagnostics.some(v => v.code === 'SOURCE_CLOCK_UNKNOWN'));
  }
});
test('all timestamp presence states remain distinct, without receipt substitution', async () => {
  for (const [input, presence, code] of [
    [{}, 'MISSING', 'SOURCE_TIMESTAMP_MISSING'], [{ timestamp: undefined }, 'UNDEFINED', 'SOURCE_TIMESTAMP_UNDEFINED'],
    [{ timestamp: null }, 'EXPLICIT_NULL', 'SOURCE_TIMESTAMP_NULL'], [{ timestamp: 1 }, 'PRESENT', null],
  ] as const) {
    const out = await observation(setup().adapter, input);
    assert.equal(out.record.sourceTimestamp.presence, presence);
    assert.deepEqual(decodeRawValue(out.record.originalPayload, limits), input);
    assert.equal(out.record.receivedAt.value, 1700000001000);
    if (code) assert.ok(out.record.captureDiagnostics.some(v => v.code === code));
  }
});
test('malformed timestamps are retained with Phase 1 diagnostics', async () => {
  for (const timestamp of ['1', 0, -1, NaN, Infinity, {}, []]) {
    const input = { timestamp };
    const out = await observation(setup().adapter, input);
    assert.deepEqual(decodeRawValue(out.record.originalPayload, limits), input);
    assert.ok(out.record.captureDiagnostics.some(v => v.code === 'SOURCE_TIMESTAMP_INVALID'));
  }
});
test('wrong source path is rejected and constructed descriptors cannot mismatch payload presence', async () => {
  const d = descriptor();
  assert.throws(() => setup({ sourceDescriptor: { ...d, timestamp: { ...d.timestamp, sourcePath: ['clock', 'timestamp'] } } }), RawEvidenceError);
  const { record } = await observation(setup().adapter, {});
  assert.throws(() => validateRawObservation({ ...record, sourceTimestamp: { ...record.sourceTimestamp, presence: 'PRESENT' } }, limits),
    (error: unknown) => error instanceof RawEvidenceError && error.code === 'TIMESTAMP_PRESENCE_MISMATCH');
});
test('invalid receipt clocks and exceptions return explicit sanitized construction failures', async () => {
  for (const value of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    const { adapter, calls } = setup({ receiptClock: () => value });
    const out = await adapter.captureCallback(callback());
    assert.equal(out.status, 'CAPTURE_FAILURE');
    if (out.status === 'CAPTURE_FAILURE') assert.equal(out.code, 'INVALID_RECEIPT_TIME');
    assert.equal(calls.length, 0);
  }
  const { adapter, calls } = setup({ receiptClock: () => { throw new Error('private coordinates'); } });
  for (const out of [await adapter.captureCallback(callback()), await adapter.captureSourceError('SOURCE_ERROR')]) {
    assert.equal(out.status, 'CAPTURE_FAILURE');
    if (out.status === 'CAPTURE_FAILURE') assert.equal(out.code, 'RECEIPT_CLOCK_FAILED');
    assert.ok(!JSON.stringify(out).includes('private coordinates'));
  }
  assert.equal(calls.length, 0);
});
test('repeated equal callbacks get distinct identities with no deduplication', async () => {
  const { adapter } = setup();
  const first = await observation(adapter); const second = await observation(adapter);
  assert.equal(first.record.sequence, 1); assert.equal(second.record.sequence, 2);
  assert.notEqual(first.record.observationId, second.record.observationId);
  assert.deepEqual(first.record.originalPayload, second.record.originalPayload);
});
test('sessions and streams are independently bound including escaped Unicode identities', async () => {
  const tuples = [['session', 'stream'], ['other', 'stream'], ['session', 'other'], ['a:b', 'c'], ['a', 'b:c'],
    ['\ud800', 'e\u0301'], ['\\ud800', '\u00e9']];
  const ids: string[] = [];
  for (const [acquisitionSessionId, streamId] of tuples) {
    const out = await observation(setup({ acquisitionSessionId, streamId }).adapter);
    assert.equal(out.record.observationId, observationIdentity(acquisitionSessionId, streamId, 1));
    ids.push(out.record.observationId);
  }
  assert.equal(new Set(ids).size, tuples.length);
});
test('decreasing or missing source time never reorders synchronous admission', async () => {
  const { adapter } = setup();
  const result = await Promise.all([{ timestamp: 3 }, { timestamp: 1 }, {}, { timestamp: 2 }].map(p => observation(adapter, p)));
  assert.deepEqual(result.map(out => out.record.sequence), [1, 2, 3, 4]);
  assert.deepEqual(result.map(out => decodeRawValue(out.record.originalPayload, limits)), [{ timestamp: 3 }, { timestamp: 1 }, {}, { timestamp: 2 }]);
});
test('async completion order does not alter assigned sequence and close does not cancel admitted calls', async () => {
  const pending: Array<{ record: RawObservation; resolve: (value: SinkResult) => void }> = [];
  const sink: RawEvidenceSink = {
    appendObservation(_, record) { return new Promise(resolve => pending.push({ record, resolve })); },
    async appendCaptureEvent(_, event) { return { status: 'ACCEPTED_NOT_DURABLE', recordId: event.eventId }; },
  };
  const { adapter } = setup({ sink });
  const first = adapter.captureCallback({ timestamp: 2 });
  const second = adapter.captureCallback({ timestamp: 1 });
  assert.deepEqual(pending.map(p => p.record.sequence), [1, 2]);
  adapter.close('SESSION_ENDED');
  pending[1].resolve({ status: 'ACCEPTED_NOT_DURABLE', recordId: pending[1].record.observationId });
  const out2 = await second;
  pending[0].resolve({ status: 'ACCEPTED_NOT_DURABLE', recordId: pending[0].record.observationId });
  const out1 = await first;
  assert.equal(out1.status, 'SINK_RESULT'); assert.equal(out2.status, 'SINK_RESULT');
  if (out1.status === 'SINK_RESULT' && out2.status === 'SINK_RESULT') {
    assert.equal(out1.record.sequence, 1); assert.equal(out2.record.sequence, 2);
  }
});
test('safe sequence exhaustion admits maximum once and never wraps or calls sink again', async () => {
  const { adapter, calls } = setup({ initialSequence: Number.MAX_SAFE_INTEGER });
  const out = await observation(adapter);
  assert.equal(out.record.sequence, Number.MAX_SAFE_INTEGER);
  for (const result of [await adapter.captureCallback(callback()), await adapter.captureSourceError('SOURCE_ERROR')]) {
    assert.equal(result.status, 'CAPTURE_FAILURE');
    if (result.status === 'CAPTURE_FAILURE') assert.equal(result.code, 'SEQUENCE_EXHAUSTED');
  }
  assert.equal(calls.length, 1);
  for (const initialSequence of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, undefined]) {
    assert.throws(() => setup({ initialSequence }), RawEvidenceError);
  }
});
test('construction failures consume admitted identities rather than reusing them', async () => {
  const { adapter, calls } = setup();
  assert.equal((await adapter.captureCallback({ bad: () => 1 })).status, 'CAPTURE_FAILURE');
  const out = await observation(adapter);
  assert.equal(out.record.sequence, 2); assert.equal(calls.length, 1);
});
test('caller-controlled retry reuses exact immutable envelope and does not allocate another identity', async () => {
  const seen: RawObservation[] = [];
  const sink: RawEvidenceSink = {
    async appendObservation(_, record) {
      seen.push(record);
      return seen.length === 1 ? { status: 'REJECTED', recordId: record.observationId, code: 'QUEUE_FULL' }
        : { status: 'ACCEPTED_NOT_DURABLE', recordId: record.observationId };
    },
    async appendCaptureEvent(_, record) { return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.eventId }; },
  };
  const { adapter, options } = setup({ sink });
  const out = await observation(adapter);
  assert.equal(out.sinkResult.status, 'REJECTED');
  const retried = await sink.appendObservation({ scope: options.scope, acquisitionSessionId: options.acquisitionSessionId, streamId: options.streamId }, out.record);
  assert.equal(retried.status, 'ACCEPTED_NOT_DURABLE');
  assert.equal(seen[0], seen[1]); assert.equal(seen[0].observationId, seen[1].observationId);
  assert.equal((await observation(adapter)).record.sequence, 2);
});
test('sink results pass through exactly, rejection is not transformed to acceptance', async () => {
  const rejected: SinkResult = { status: 'REJECTED', recordId: observationIdentity('session', 'stream', 1), code: 'STORAGE_UNAVAILABLE' };
  const sink: RawEvidenceSink = {
    async appendObservation() { return rejected; }, async appendCaptureEvent() { return rejected; },
  };
  const out = await observation(setup({ sink }).adapter);
  assert.equal(out.sinkResult, rejected);
  assert.ok(!Object.isFrozen(rejected));
  assert.equal(out.sinkResult.status, 'REJECTED');
  assert.ok(!Object.hasOwn(out.sinkResult, 'receipt'));
});
test('volatile sink rejects same identity with different content and never overwrites', async () => {
  const stored = new Map<string, string>();
  const sink: RawEvidenceSink = {
    async appendObservation(_, record) {
      const content = JSON.stringify(record); const prior = stored.get(record.observationId);
      if (prior !== undefined && prior !== content) return { status: 'REJECTED', recordId: record.observationId, code: 'IDENTITY_COLLISION' };
      stored.set(record.observationId, content); return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.observationId };
    },
    async appendCaptureEvent(_, record) { return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.eventId }; },
  };
  const first = await observation(setup({ sink }).adapter);
  const second = await observation(setup({ sink }).adapter, { timestamp: 1, coords: { latitude: 0, longitude: 0 } });
  assert.equal(first.record.observationId, second.record.observationId);
  assert.equal(second.sinkResult.status, 'REJECTED');
  assert.equal(stored.size, 1); assert.equal(stored.get(first.record.observationId), JSON.stringify(first.record));
});
test('sink exceptions return constructed records with unknown retention, without retry or error-message leakage', async () => {
  let count = 0;
  const sink: RawEvidenceSink = {
    async appendObservation() { count++; throw new Error('private payload'); },
    async appendCaptureEvent() { count++; throw new Error('private payload'); },
  };
  const { adapter } = setup({ sink });
  for (const out of [await adapter.captureCallback(callback()), await adapter.captureSourceError('SOURCE_ERROR')]) {
    assert.equal(out.status, 'SINK_FAILURE');
    assert.ok(!JSON.stringify(out).includes('private payload'));
    if (out.status === 'SINK_FAILURE') {
      assert.equal(out.code, 'SINK_EXCEPTION'); assert.ok(Object.isFrozen(out.record));
      assert.ok(!Object.hasOwn(out, 'sinkResult'));
    }
  }
  assert.equal(count, 2);
});
test('stateful object sinks accept extra own fields and preserve this for both methods', async () => {
  const sink = {
    count: 0,
    records: [] as Array<RawObservation | CaptureEvent>,
    async appendObservation(_: CaptureLease, record: RawObservation): Promise<SinkResult> {
      assert.equal(this, sink); this.count++; this.records.push(record);
      return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.observationId };
    },
    async appendCaptureEvent(_: CaptureLease, record: CaptureEvent): Promise<SinkResult> {
      assert.equal(this, sink); this.count++; this.records.push(record);
      return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.eventId };
    },
  };
  const before = Object.getOwnPropertyDescriptors(sink);
  const { adapter } = setup({ sink });
  assert.deepEqual(Object.getOwnPropertyDescriptors(sink), before);
  assert.ok(!Object.isFrozen(sink));
  const out = await observation(adapter);
  const event = await adapter.captureSourceError('SOURCE_ERROR');
  assert.equal(event.status, 'SINK_RESULT');
  if (event.status !== 'SINK_RESULT') assert.fail('expected event');
  assert.equal(sink.count, 2); assert.deepEqual(sink.records, [out.record, event.record]);
});
test('class sinks accept prototype methods without freezing or mutating the instance', async () => {
  class Sink implements RawEvidenceSink {
    records: Array<RawObservation | CaptureEvent> = [];
    async appendObservation(_: CaptureLease, record: RawObservation): Promise<SinkResult> {
      assert.equal(this, sink); this.records.push(record);
      return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.observationId };
    }
    async appendCaptureEvent(_: CaptureLease, record: CaptureEvent): Promise<SinkResult> {
      assert.equal(this, sink); this.records.push(record);
      return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.eventId };
    }
  }
  const sink = new Sink();
  const before = Object.getOwnPropertyDescriptors(sink);
  const { adapter } = setup({ sink });
  assert.deepEqual(Object.getOwnPropertyDescriptors(sink), before);
  assert.ok(!Object.isFrozen(sink) && !Object.isFrozen(Sink.prototype));
  assert.ok(!Object.hasOwn(sink, 'appendObservation') && !Object.hasOwn(sink, 'appendCaptureEvent'));
  await observation(adapter);
  assert.equal((await adapter.captureSourceError('SOURCE_ERROR')).status, 'SINK_RESULT');
  assert.equal(sink.records.length, 2);
});
test('subclass sinks inherit methods while retaining the subclass instance as this', async () => {
  class BaseSink implements RawEvidenceSink {
    count = 0;
    async appendObservation(_: CaptureLease, record: RawObservation): Promise<SinkResult> {
      assert.equal(this, sink); this.count++;
      return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.observationId };
    }
    async appendCaptureEvent(_: CaptureLease, record: CaptureEvent): Promise<SinkResult> {
      assert.equal(this, sink); this.count++;
      return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.eventId };
    }
  }
  class Sink extends BaseSink { extra = 'subclass'; }
  const sink = new Sink();
  const { adapter } = setup({ sink });
  await observation(adapter);
  assert.equal((await adapter.captureSourceError('SOURCE_ERROR')).status, 'SINK_RESULT');
  assert.equal(sink.count, 2); assert.equal(sink.extra, 'subclass');
});
test('own and inherited required-method getters are rejected without execution', () => {
  let getters = 0; let clocks = 0; let appends = 0;
  const methods = {
    async appendObservation(): Promise<SinkResult> { appends++; return { status: 'REJECTED', recordId: 'x', code: 'QUEUE_FULL' }; },
    async appendCaptureEvent(): Promise<SinkResult> { appends++; return { status: 'REJECTED', recordId: 'x', code: 'QUEUE_FULL' }; },
  };
  for (const key of ['appendObservation', 'appendCaptureEvent'] as const) {
    for (const inherited of [false, true]) {
      const owner = Object.defineProperty(Object.assign(Object.create(methods), methods), key, {
        get() { getters++; throw new Error('must not run'); },
      });
      const sink = inherited ? Object.create(owner) : owner;
      assert.throws(() => setup({ sink, receiptClock: () => { clocks++; return 1; } }),
        (error: unknown) => error instanceof RawEvidenceError && error.code === 'INVALID_SINK');
    }
  }
  assert.equal(getters, 0); assert.equal(clocks, 0); assert.equal(appends, 0);
});
test('unrelated sink getters are ignored without execution', async () => {
  let getters = 0;
  const sink = Object.defineProperty(setup().options.sink, 'unrelated', {
    get() { getters++; throw new Error('must not run'); },
  });
  for (const method of [sink.appendObservation, sink.appendCaptureEvent]) {
    for (const key of ['name', 'length']) {
      Object.defineProperty(method, key, { get() { getters++; throw new Error('must not run'); } });
    }
  }
  const { adapter } = setup({ sink });
  await observation(adapter);
  assert.equal((await adapter.captureSourceError('SOURCE_ERROR')).status, 'SINK_RESULT');
  assert.equal(getters, 0);
});
test('missing and non-callable sink methods reject without bypassing invalid shadows', () => {
  let clocks = 0;
  const methods = setup().options.sink;
  const invalid: unknown[] = [null, undefined, 1, 'sink', {}, { appendObservation: methods.appendObservation },
    { appendCaptureEvent: methods.appendCaptureEvent }];
  for (const key of ['appendObservation', 'appendCaptureEvent'] as const) {
    for (const value of [undefined, null, 1, 'method', {}]) {
      invalid.push({ ...methods, [key]: value });
      invalid.push(Object.defineProperty(Object.create(methods), key, { value }));
    }
  }
  for (const sink of invalid) {
    assert.throws(() => setup({ sink: sink as RawEvidenceSink, receiptClock: () => { clocks++; return 1; } }),
      (error: unknown) => error instanceof RawEvidenceError && error.code === 'INVALID_SINK');
  }
  assert.equal(clocks, 0);
});
test('sink method references are snapshotted and remain bound after replacement', async () => {
  const sink = {
    count: 0,
    async appendObservation(_: CaptureLease, record: RawObservation): Promise<SinkResult> {
      assert.equal(this, sink); this.count++;
      return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.observationId };
    },
    async appendCaptureEvent(_: CaptureLease, record: CaptureEvent): Promise<SinkResult> {
      assert.equal(this, sink); this.count++;
      return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.eventId };
    },
  };
  const { adapter } = setup({ sink });
  sink.appendObservation = async () => { assert.fail('replacement must not run'); };
  sink.appendCaptureEvent = async () => { assert.fail('replacement must not run'); };
  await observation(adapter);
  assert.equal((await adapter.captureSourceError('SOURCE_ERROR')).status, 'SINK_RESULT');
  assert.equal(sink.count, 2);
});
test('descriptor and prototype reflection exceptions become INVALID_SINK', () => {
  let traps = 0; let clocks = 0;
  // Fault-injection fixtures only, not general or hostile Proxy qualification.
  for (const trap of ['getOwnPropertyDescriptor', 'getPrototypeOf'] as const) {
    const sink = new Proxy({}, {
      [trap]() { traps++; throw new Error('private reflection failure'); },
    });
    assert.throws(() => setup({ sink: sink as RawEvidenceSink, receiptClock: () => { clocks++; return 1; } }),
      (error: unknown) => error instanceof RawEvidenceError && error.code === 'INVALID_SINK'
        && !error.message.includes('private reflection failure'));
  }
  assert.equal(traps, 2); assert.equal(clocks, 0);
});
test('repeated prototype objects reject with INVALID_SINK instead of unbounded traversal', () => {
  let traversals = 0; let clocks = 0;
  // Ordinary prototype cycles are forbidden by JavaScript; use bounded trap fixtures.
  for (const availableMethod of [undefined, 'appendObservation'] as const) {
    const target = availableMethod ? { appendObservation: setup().options.sink.appendObservation } : {};
    const sink: object = new Proxy(target, {
      getPrototypeOf() { traversals++; return sink; },
    });
    assert.throws(() => setup({ sink: sink as RawEvidenceSink, receiptClock: () => { clocks++; return 1; } }),
      (error: unknown) => error instanceof RawEvidenceError && error.code === 'INVALID_SINK');
  }
  assert.equal(traversals, 2); assert.equal(clocks, 0);
});
test('sink retention followed by a throw still reports unknown retention without retry', async () => {
  const retained: Array<RawObservation | CaptureEvent> = [];
  const sink: RawEvidenceSink = {
    async appendObservation(_, record) { retained.push(record); throw new Error('private post-retention failure'); },
    async appendCaptureEvent(_, record) { retained.push(record); throw new Error('private post-retention failure'); },
  };
  const { adapter } = setup({ sink });
  const outcomes = [await adapter.captureCallback(callback()), await adapter.captureSourceError('SOURCE_ERROR')];
  assert.equal(retained.length, 2);
  outcomes.forEach((out, index) => {
    if (out.status !== 'SINK_FAILURE') assert.fail('expected sink failure');
    assert.equal(out.code, 'SINK_EXCEPTION');
    assert.equal(out.record, retained[index]); assert.ok(Object.isFrozen(out.record));
    assert.ok(!Object.hasOwn(out, 'sinkResult') && !Object.hasOwn(out, 'receipt'));
    assert.ok(!JSON.stringify(out).includes('private post-retention failure'));
  });
});
test('event sink rejection is propagated exactly without durable claims or implicit retries', async () => {
  let count = 0;
  const rejected: SinkResult = { status: 'REJECTED', recordId: 'event-rejected', code: 'SESSION_CLOSED' };
  const sink: RawEvidenceSink = {
    async appendObservation(_, record) { return { status: 'ACCEPTED_NOT_DURABLE', recordId: record.observationId }; },
    async appendCaptureEvent() { count++; return rejected; },
  };
  const out = await setup({ sink }).adapter.captureSourceError('SOURCE_UNAVAILABLE');
  if (out.status !== 'SINK_RESULT') assert.fail('expected explicit sink result');
  assert.equal(out.sinkResult, rejected);
  assert.equal(out.sinkResult.status, 'REJECTED');
  assert.ok(!Object.hasOwn(out.sinkResult, 'receipt'));
  assert.equal(count, 1);
});
test('invalid event receipt time fails construction before the event reaches the sink', async () => {
  const { adapter, calls } = setup({ receiptClock: () => 0 });
  const out = await adapter.captureSourceError('PERMISSION_DENIED');
  if (out.status !== 'CAPTURE_FAILURE') assert.fail('expected event construction failure');
  assert.equal(out.code, 'INVALID_RECEIPT_TIME');
  assert.equal(out.stage, 'CONSTRUCTION');
  assert.equal(calls.length, 0);
});
test('classified source errors produce exact Phase 1 events without GPS payloads', async () => {
  const { adapter, calls, options } = setup();
  const expected = { PERMISSION_DENIED: 'PERMISSION_CHANGED', SOURCE_UNAVAILABLE: 'SOURCE_UNAVAILABLE',
    SOURCE_ERROR: 'CAPTURE_FAILED', CAPTURE_INTERRUPTED: 'CAPTURE_INTERRUPTED' } as const;
  let seq = 0;
  for (const code of Object.keys(expected) as Array<keyof typeof expected>) {
    const out = await adapter.captureSourceError(code);
    assert.equal(out.status, 'SINK_RESULT');
    if (out.status !== 'SINK_RESULT') assert.fail('event construction failed');
    assert.equal(out.record.kind, 'CAPTURE_EVENT'); assert.equal(out.record.event, expected[code]);
    assert.equal(out.record.sequence, ++seq);
    assert.deepEqual(out.record.scope, options.scope);
    assert.equal(out.record.acquisitionSessionId, options.acquisitionSessionId);
    assert.equal(out.record.streamId, options.streamId);
    assert.ok(!Object.hasOwn(out.record, 'originalPayload') && !Object.hasOwn(out.record, 'coords'));
    assert.equal(out.sinkResult.status, 'ACCEPTED_NOT_DURABLE');
    if (code === 'PERMISSION_DENIED') assert.equal(out.record.capabilitySnapshot.permission, 'DENIED');
    if (code === 'SOURCE_UNAVAILABLE') assert.equal(out.record.capabilitySnapshot.availability, 'UNAVAILABLE');
    if (code === 'CAPTURE_INTERRUPTED') assert.equal(out.record.capabilitySnapshot.availability, 'INTERRUPTED');
  }
  assert.equal(calls.length, 4);
  assert.equal((await observation(adapter)).record.sequence, 5);
});
test('arbitrary source errors, objects and provider messages are rejected without retention', async () => {
  const { adapter, calls } = setup();
  for (const error of ['UNKNOWN', new Error('secret provider message'), { code: 'SOURCE_ERROR', message: 'secret provider message' }, null]) {
    const out = await adapter.captureSourceError(error as 'SOURCE_ERROR');
    assert.equal(out.status, 'CAPTURE_FAILURE');
    assert.ok(!JSON.stringify(out).includes('secret provider message'));
  }
  assert.equal(calls.length, 0);
  assert.equal((await observation(adapter)).record.sequence, 1);
});
test('close is idempotent and rejects callbacks and events before clock and sink', async () => {
  let clocks = 0;
  const { adapter, calls } = setup({ receiptClock: () => { clocks++; return 1; } });
  const first = adapter.close('SCOPE_ENDED');
  assert.equal(first.status, 'CLOSED'); assert.equal(adapter.close('CALLER_CLOSED'), first);
  for (const out of [await adapter.captureCallback(callback()), await adapter.captureSourceError('SOURCE_ERROR')]) {
    assert.equal(out.status, 'CAPTURE_FAILURE');
    if (out.status === 'CAPTURE_FAILURE') assert.equal(out.code, 'SESSION_CLOSED');
  }
  assert.equal(calls.length, 0); assert.equal(clocks, 0);
});
test('invalid close reason does not close the adapter or retain free text', async () => {
  const { adapter } = setup();
  assert.equal(adapter.close('private reason' as 'CALLER_CLOSED').status, 'CAPTURE_FAILURE');
  assert.equal((await observation(adapter)).record.sequence, 1);
});
test('invalid factory scope and session/stream are rejected without clock or sink', () => {
  let clocks = 0;
  const base = setup().options;
  for (const key of Object.keys(base.scope)) {
    for (const value of ['', null, undefined, 42]) assert.throws(() => createGpsCaptureAdapter({
      ...base, receiptClock: () => { clocks++; return 1; }, scope: { ...base.scope, [key]: value },
    } as unknown as GpsCaptureOptions), RawEvidenceError);
  }
  for (const patch of [{ acquisitionSessionId: '' }, { streamId: '' }]) {
    assert.throws(() => createGpsCaptureAdapter({ ...base, ...patch }), RawEvidenceError);
  }
  assert.equal(clocks, 0);
});
test('explicit invalid and stale leases fail locally before encoding, clock or sink', async () => {
  let clocks = 0;
  const { adapter, calls, options } = setup({ receiptClock: () => { clocks++; return 1; } });
  const good: CaptureLease = { scope: options.scope, acquisitionSessionId: options.acquisitionSessionId, streamId: options.streamId };
  const bad = [null, {}, { ...good, streamId: 'other' }, { ...good, acquisitionSessionId: 'other' },
    ...Object.keys(good.scope).map(k => ({ ...good, scope: { ...good.scope, [k]: 'other' } }))];
  for (const lease of bad) {
    let getters = 0;
    const input = Object.defineProperty({}, 'coords', { enumerable: true, get() { getters++; return {}; } });
    const out = await adapter.captureCallback(input, lease as CaptureLease);
    assert.equal(out.status, 'CAPTURE_FAILURE'); assert.equal(getters, 0);
    assert.equal((await adapter.captureSourceError('SOURCE_ERROR', lease as CaptureLease)).status, 'CAPTURE_FAILURE');
  }
  assert.equal(clocks, 0); assert.equal(calls.length, 0);
  assert.equal((await observation(adapter)).record.sequence, 1);
  const valid = await adapter.captureCallback({}, good);
  assert.equal(valid.status, 'SINK_RESULT');
});
test('scope, descriptors, limits and adapter operations cannot be reassigned through configuration', async () => {
  const options = structuredClone({ ...setup().options, sink: undefined, receiptClock: undefined }) as unknown as GpsCaptureOptions;
  const { adapter, calls } = setup({ scope: options.scope, sourceDescriptor: options.sourceDescriptor, limits: options.limits });
  (options.scope as { motorcycleId: string }).motorcycleId = 'other';
  (options.sourceDescriptor.source as { adapterId: string }).adapterId = 'other';
  (options.limits as { maxNodes: number }).maxNodes = 1;
  const out = await observation(adapter);
  assert.equal(out.record.scope.motorcycleId, 'motorcycle');
  assert.equal(out.record.source.adapterId, 'disconnected-fixture');
  assert.ok(Object.isFrozen(calls[0].lease) && Object.isFrozen(calls[0].lease.scope) && Object.isFrozen(adapter));
  assert.deepEqual(Object.keys(adapter).sort(), ['captureCallback', 'captureSourceError', 'close']);
  assert.throws(() => { (adapter as unknown as { scope: unknown }).scope = {}; }, TypeError);
});
test('invalid or missing limits fail at factory without production defaults', () => {
  for (const policy of [undefined, {}, { ...limits, maxNodes: 0 }, { ...limits, maxDepth: -1 },
    { ...limits, maxArrayLength: 1.5 }, { ...limits, maxObjectEntries: Infinity }]) {
    assert.throws(() => setup({ limits: policy as RawEvidenceLimits }), RawEvidenceError);
  }
});
test('codec depth, node, array and object boundaries are respected without truncation', async () => {
  for (const [input, key, exact] of [
    [{ coords: { latitude: 1, longitude: 2 }, timestamp: 1 }, 'maxDepth', 2],
    [{ coords: { latitude: 1, longitude: 2 }, timestamp: 1 }, 'maxNodes', 5],
    [{ samples: [1, 2], timestamp: 1 }, 'maxArrayLength', 2],
    [{ coords: { latitude: 1, longitude: 2 }, timestamp: 1 }, 'maxObjectEntries', 2],
  ] as const) {
    const out = await observation(setup({ limits: { ...limits, [key]: exact } }).adapter, input);
    assert.deepEqual(decodeRawValue(out.record.originalPayload, limits), input);
    const { adapter, calls } = setup({ limits: { ...limits, [key]: exact - 1 } });
    const failed = await adapter.captureCallback(input);
    assert.equal(failed.status, 'CAPTURE_FAILURE'); assert.equal(calls.length, 0);
    if (failed.status === 'CAPTURE_FAILURE') { assert.equal(failed.code, 'LIMIT_EXCEEDED'); assert.equal(failed.limit, key); }
  }
});
test('whole observation byte boundary is exact and failure never reaches sink', async () => {
  const input = callback();
  const first = await observation(setup().adapter, input);
  const bytes = encodedByteLength(first.record);
  const exact = await observation(setup({ limits: { ...limits, maxEncodedObservationBytes: bytes } }).adapter, input);
  assert.deepEqual(exact.record, first.record);
  const { adapter, calls } = setup({ limits: { ...limits, maxEncodedObservationBytes: bytes - 1 } });
  const out = await adapter.captureCallback(input);
  assert.equal(out.status, 'CAPTURE_FAILURE'); assert.equal(calls.length, 0);
  if (out.status === 'CAPTURE_FAILURE') assert.equal(out.limit, 'maxEncodedObservationBytes');
});
test('whole capture-event byte boundary is enforced separately from callback payloads', async () => {
  const first = await setup().adapter.captureSourceError('SOURCE_ERROR');
  if (first.status !== 'SINK_RESULT') assert.fail('event failed');
  const bytes = encodedByteLength(first.record);
  assert.equal((await setup({ limits: { ...limits, maxEncodedObservationBytes: bytes } }).adapter.captureSourceError('SOURCE_ERROR')).status, 'SINK_RESULT');
  const { adapter, calls } = setup({ limits: { ...limits, maxEncodedObservationBytes: bytes - 1 } });
  const failed = await adapter.captureSourceError('SOURCE_ERROR');
  assert.equal(failed.status, 'CAPTURE_FAILURE'); assert.equal(calls.length, 0);
});
test('unsupported payloads fail explicitly with no partial substitute or getter invocation', async () => {
  const circular: Record<string, unknown> = {}; circular.self = circular;
  let getters = 0;
  const accessors = Object.defineProperty({}, 'coords', { enumerable: true, get() { getters++; return {}; } });
  class PlatformLike { coords = { latitude: 1, longitude: 2 }; timestamp = 1; }
  for (const payload of [null, [], 1, 'x', { bad: () => 1 }, { bad: Symbol('x') }, { bad: BigInt(1) }, circular,
    accessors, new PlatformLike(), Object.defineProperty({}, 'hidden', { value: 1 })]) {
    const { adapter, calls } = setup();
    const out = await adapter.captureCallback(payload);
    assert.equal(out.status, 'CAPTURE_FAILURE'); assert.equal(calls.length, 0);
    assert.ok(!Object.hasOwn(out, 'record'));
  }
  assert.equal(getters, 0);
});
test('module initialization and disconnected calls require no navigator or network acquisition', async () => {
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const originalFetch = globalThis.fetch;
  let nativeAccess = 0;
  try {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, get() { nativeAccess++; throw new Error('no native APIs'); } });
    globalThis.fetch = (() => { nativeAccess++; throw new Error('no network'); }) as typeof fetch;
    const isolationPath = './gpsAdapter.ts?disconnected-isolation';
    const isolated: typeof import('./gpsAdapter.ts') = await import(isolationPath);
    const options = setup().options;
    const adapter = isolated.createGpsCaptureAdapter(options);
    assert.equal((await adapter.captureCallback(callback())).status, 'SINK_RESULT');
    assert.equal((await adapter.captureSourceError('SOURCE_ERROR')).status, 'SINK_RESULT');
    adapter.close('CALLER_CLOSED');
    assert.equal(nativeAccess, 0);
  } finally {
    globalThis.fetch = originalFetch;
    if (navigatorDescriptor) Object.defineProperty(globalThis, 'navigator', navigatorDescriptor);
    else Reflect.deleteProperty(globalThis, 'navigator');
  }
});
