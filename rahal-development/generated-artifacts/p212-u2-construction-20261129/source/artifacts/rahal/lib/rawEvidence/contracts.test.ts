import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  observationIdentity, captureEventIdentity, createRawObservation, validateRawObservation, validateCaptureEvent,
  type RawObservationDraft, type RawObservation, type CaptureEvent, type RawEvidenceLimits,
} from './contracts.ts';
import { RAW_SERIALIZATION, encodeRawValue, decodeRawValue, encodedByteLength, RawEvidenceError } from './serialization.ts';
import type { RawEvidenceSink, SinkResult, CaptureLease, RejectionCode } from './sink.ts';

// Pure synthetic fixtures; no runtime acquisition, persistence or P2 imports.
const limits: RawEvidenceLimits = {
  maxDepth: 32, maxNodes: 2000, maxEncodedObservationBytes: 100000, maxArrayLength: 100, maxObjectEntries: 100,
};
function draft(payload: unknown = { coords: { latitude: 24, longitude: 46 }, timestamp: 1700000000000 },
  presence: 'PRESENT' | 'MISSING' | 'UNDEFINED' | 'EXPLICIT_NULL' = 'PRESENT'): RawObservationDraft {
  return {
    schemaVersion: 1, serialization: RAW_SERIALIZATION, kind: 'GPS_POSITION_CALLBACK',
    scope: { ownerAccountId: 'account:fixture', motorcycleId: 'motorcycle:exact', rideId: 'ride:exact', scopeFenceId: 'fence:1' },
    acquisitionSessionId: 'session:1', streamId: 'stream:foreground', sequence: 1,
    observationId: observationIdentity('session:1', 'stream:foreground', 1),
    source: { modality: 'GPS', metric: 'POSITION', adapterId: 'fixture', adapterVersion: '1',
      channel: 'FOREGROUND_EXPO_LOCATION' },
    originalPayload: encodeRawValue(payload, limits),
    sourceTimestamp: { sourcePath: ['timestamp'], presence, clockDomain: 'UNIX_EPOCH', unit: 'MILLISECONDS' },
    units: { position: 'WGS84_DEGREES', accuracy: 'METERS', speed: 'METERS_PER_SECOND', heading: 'DEGREES_CLOCKWISE_FROM_NORTH' },
    coordinateFrame: 'WGS84_GEODETIC_LAT_LON',
    acquisitionProvenance: { sourceReference: 'stream:foreground', acquisitionMethod: 'SYNTHETIC' },
    capabilitySnapshot: { permission: 'GRANTED', capability: 'AVAILABLE', availability: 'AVAILABLE' },
    captureDiagnostics: [],
  };
}
const make = (d = draft(), l = limits) => createRawObservation(d, () => 1700000001000, l);
function rejects(fn: () => unknown, code?: string) {
  assert.throws(fn, (e: unknown) => e instanceof RawEvidenceError && (!code || e.code === code));
}
function event(): CaptureEvent {
  const observation = make();
  const { source, originalPayload, sourceTimestamp, units, coordinateFrame, acquisitionProvenance, observationId, ...base } = observation;
  return { ...base, kind: 'CAPTURE_EVENT', eventId: captureEventIdentity(base.acquisitionSessionId, base.streamId, base.sequence),
    event: 'SESSION_STARTED' };
}
test('exact schema, kind and GPS source declarations are accepted', () => {
  const result = make();
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.serialization, RAW_SERIALIZATION);
  assert.equal(result.kind, 'GPS_POSITION_CALLBACK');
  assert.deepEqual(result.captureDiagnostics, []);
  assert.deepEqual(validateRawObservation(result, limits), result);
});
test('unknown schema, serialization, kind, modality and metric are rejected', () => {
  const good = make();
  for (const patch of [{ schemaVersion: 2 }, { serialization: 'V2' }, { kind: 'OTHER' },
    { source: { ...good.source, modality: 'GYROSCOPE' } }, { source: { ...good.source, metric: 'VELOCITY' } }]) {
    rejects(() => validateRawObservation({ ...good, ...patch }, limits), 'INVALID_ENUM');
  }
});
test('exact scope and scope fence are required without inference or normalization', () => {
  const good = make();
  for (const key of ['ownerAccountId', 'motorcycleId', 'rideId', 'scopeFenceId']) {
    for (const bad of ['', ' ', null, undefined, 42, 'bad\nid']) {
      rejects(() => validateRawObservation({ ...good, scope: { ...good.scope, [key]: bad } }, limits), 'INVALID_IDENTIFIER');
    }
    const scope = { ...good.scope } as Record<string, unknown>; delete scope[key];
    rejects(() => validateRawObservation({ ...good, scope }, limits), 'MISSING_FIELD');
  }
  const supplied = { ...draft(), scope: { ...draft().scope, motorcycleId: ' exact:case-sensitive ' } };
  assert.equal(make(supplied).scope.motorcycleId, ' exact:case-sensitive ');
});
test('deterministic identity binds session, stream and sequence', () => {
  const same = observationIdentity('session', 'stream', 1);
  assert.equal(same, observationIdentity('session', 'stream', 1));
  assert.notEqual(same, observationIdentity('other', 'stream', 1));
  assert.notEqual(same, observationIdentity('session', 'other', 1));
  assert.notEqual(same, observationIdentity('session', 'stream', 2));
  assert.equal(same, 'raw-observation:v1:["session","stream",1]');
  assert.notEqual(same, captureEventIdentity('session', 'stream', 1));
});
test('delimiter-containing identities cannot create ambiguous tuple boundaries', () => {
  const tuples: Array<[string, string, number]> = [
    ['a:b', 'c', 1], ['a', 'b:c', 1], ['a","b', 'c', 1], ['a', 'b","c', 1],
    ['🏍', 'stream:1', 12], ['🏍:stream', '1', 12],
  ];
  assert.equal(new Set(tuples.map(t => observationIdentity(...t))).size, tuples.length);
});
test('invalid identity components and nonpositive or unsafe sequences fail', () => {
  for (const seq of [0, -1, 1.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    rejects(() => observationIdentity('s', 't', seq), 'INVALID_SEQUENCE');
    rejects(() => validateRawObservation({ ...make(), sequence: seq }, limits), 'INVALID_SEQUENCE');
  }
  for (const value of ['', ' ', 'x\n']) rejects(() => observationIdentity(value, 'stream', 1), 'INVALID_IDENTIFIER');
  const max = Number.MAX_SAFE_INTEGER;
  assert.equal(typeof observationIdentity('s', 't', max), 'string');
});
test('envelope identity mismatch is rejected but continuity is not invented', () => {
  const good = make();
  for (const patch of [{ acquisitionSessionId: 'other' }, { streamId: 'other' }, { sequence: 2 }, { observationId: 'forged' }]) {
    rejects(() => validateRawObservation({ ...good, ...patch }, limits), 'IDENTITY_MISMATCH');
  }
  assert.equal(validateRawObservation({ ...good, sequence: 100, observationId: observationIdentity('session:1', 'stream:foreground', 100) }, limits).sequence, 100);
});
test('only approved acquisition channels are accepted', () => {
  const good = make();
  for (const channel of ['FOREGROUND_EXPO_LOCATION', 'BACKGROUND_EXPO_LOCATION', 'WEB_GEOLOCATION']) {
    assert.equal(validateRawObservation({ ...good, source: { ...good.source, channel } }, limits).source.channel, channel);
  }
  for (const channel of ['BLUETOOTH', '', null]) rejects(() => validateRawObservation({ ...good, source: { ...good.source, channel } }, limits), 'INVALID_ENUM');
});
test('missing, undefined, null and present timestamps have consistent distinct descriptors', () => {
  for (const [payload, presence, code] of [
    [{}, 'MISSING', 'SOURCE_TIMESTAMP_MISSING'],
    [{ timestamp: undefined }, 'UNDEFINED', 'SOURCE_TIMESTAMP_UNDEFINED'],
    [{ timestamp: null }, 'EXPLICIT_NULL', 'SOURCE_TIMESTAMP_NULL'],
    [{ timestamp: 1700000000000 }, 'PRESENT', undefined],
  ] as const) {
    const out = make(draft(payload, presence));
    assert.equal(out.sourceTimestamp.presence, presence);
    assert.deepEqual(decodeRawValue(out.originalPayload, limits), payload);
    assert.equal(out.captureDiagnostics.some(d => d.code === code), code !== undefined);
    for (const other of ['MISSING', 'UNDEFINED', 'EXPLICIT_NULL', 'PRESENT']) {
      if (other !== presence) rejects(() => validateRawObservation({ ...out, sourceTimestamp: { ...out.sourceTimestamp, presence: other } }, limits), 'TIMESTAMP_PRESENCE_MISMATCH');
    }
  }
});
test('nested timestamp paths and array holes are resolved by own data properties', () => {
  let d: RawObservationDraft = { ...draft({ samples: [, { sourceTime: 123 }] }),
    sourceTimestamp: { ...draft().sourceTimestamp, sourcePath: ['samples', 1, 'sourceTime'] } };
  assert.equal(make(d).captureDiagnostics.length, 0);
  d = { ...d, sourceTimestamp: { ...d.sourceTimestamp, sourcePath: ['samples', 0], presence: 'MISSING' } };
  assert.ok(make(d).captureDiagnostics.some(v => v.code === 'SOURCE_TIMESTAMP_MISSING'));
  for (const path of [[], ['timestamp.value'], [-1], [1.5], [null]]) {
    rejects(() => validateRawObservation({ ...make(), sourceTimestamp: { ...make().sourceTimestamp, sourcePath: path } }, limits), 'INVALID_PATH');
  }
});
test('malformed timestamp values are retained with field-specific diagnostics', () => {
  for (const value of ['123', -1, 0, NaN, Infinity, {}, []]) {
    const out = make(draft({ timestamp: value }));
    assert.deepEqual(decodeRawValue(out.originalPayload, limits), { timestamp: value });
    assert.ok(out.captureDiagnostics.some(d => d.code === 'SOURCE_TIMESTAMP_INVALID'
      && JSON.stringify(d.path) === '["timestamp"]'));
    assert.ok(!Object.hasOwn(out.sourceTimestamp, 'value'));
  }
});
test('fractional, monotonic and non-millisecond timestamps are not rounded or converted', () => {
  for (const [value, clockDomain, unit] of [
    [1700000000000.25, 'UNIX_EPOCH', 'MILLISECONDS'], [0, 'MONOTONIC', 'NANOSECONDS'],
    [12.75, 'MONOTONIC', 'SECONDS'], [1700000000.25, 'UNIX_EPOCH', 'SECONDS'],
  ] as const) {
    const d: RawObservationDraft = { ...draft({ timestamp: value }),
      sourceTimestamp: { ...draft().sourceTimestamp, clockDomain, unit } };
    const out = make(d);
    assert.ok(Object.is((decodeRawValue(out.originalPayload, limits) as { timestamp: number }).timestamp, value));
    assert.equal(out.sourceTimestamp.clockDomain, clockDomain);
    assert.equal(out.sourceTimestamp.unit, unit);
  }
});
test('clock and unit enums reject arbitrary values and preserve explicit unknowns', () => {
  const good = make();
  for (const patch of [{ clockDomain: 'BOOT' }, { unit: 'TICKS' }]) rejects(() =>
    validateRawObservation({ ...good, sourceTimestamp: { ...good.sourceTimestamp, ...patch } }, limits), 'INVALID_ENUM');
  const out = validateRawObservation({ ...good, sourceTimestamp: { ...good.sourceTimestamp, clockDomain: 'UNKNOWN', unit: 'UNKNOWN' } }, limits);
  assert.ok(out.captureDiagnostics.some(d => d.code === 'SOURCE_CLOCK_UNKNOWN'));
  assert.ok(out.captureDiagnostics.some(d => d.code === 'SOURCE_UNIT_UNKNOWN'));
});
test('receipt clock is injected, separate and never repairs source time', () => {
  let calls = 0;
  const out = createRawObservation(draft({}, 'MISSING'), () => { calls++; return 777; }, limits);
  assert.equal(calls, 1);
  assert.equal(out.receivedAt.value, 777);
  assert.deepEqual(decodeRawValue(out.originalPayload, limits), {});
  for (const value of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '123']) {
    rejects(() => createRawObservation(draft(), () => value as number, limits), 'INVALID_RECEIPT_TIME');
  }
  rejects(() => createRawObservation(draft(), () => { throw new Error('private payload'); }, limits), 'RECEIPT_CLOCK_FAILED');
});
test('provenance fields accept strings or null, device ID is optional', () => {
  const good = make();
  for (const acquisitionProvenance of [
    { sourceReference: 'stream', acquisitionMethod: 'declared' },
    { sourceReference: null, acquisitionMethod: null, deviceId: null },
    { sourceReference: '', acquisitionMethod: '', deviceId: 'optional' },
  ]) assert.deepEqual(validateRawObservation({ ...good, acquisitionProvenance }, limits).acquisitionProvenance, acquisitionProvenance);
  assert.ok(!Object.hasOwn(good.acquisitionProvenance, 'deviceId'));
  for (const key of ['sourceReference', 'acquisitionMethod', 'deviceId']) {
    rejects(() => validateRawObservation({ ...good, acquisitionProvenance: { ...good.acquisitionProvenance, [key]: 42 } }, limits), 'INVALID_PROVENANCE');
  }
  rejects(() => validateRawObservation({ ...good, acquisitionProvenance: { sourceReference: 'x' } }, limits), 'MISSING_FIELD');
});
test('capability, permission and availability states are independently declared', () => {
  const good = make();
  for (const permission of ['GRANTED', 'DENIED', 'UNDETERMINED', 'UNKNOWN']) {
    assert.equal(validateRawObservation({ ...good, capabilitySnapshot: { ...good.capabilitySnapshot, permission } }, limits).capabilitySnapshot.permission, permission);
  }
  for (const capability of ['AVAILABLE', 'UNAVAILABLE', 'UNKNOWN']) {
    assert.equal(validateRawObservation({ ...good, capabilitySnapshot: { ...good.capabilitySnapshot, capability } }, limits).capabilitySnapshot.capability, capability);
  }
  for (const availability of ['AVAILABLE', 'UNAVAILABLE', 'INTERRUPTED', 'UNKNOWN']) {
    assert.equal(validateRawObservation({ ...good, capabilitySnapshot: { ...good.capabilitySnapshot, availability } }, limits).capabilitySnapshot.availability, availability);
  }
  for (const key of ['permission', 'capability', 'availability']) rejects(() =>
    validateRawObservation({ ...good, capabilitySnapshot: { ...good.capabilitySnapshot, [key]: 'VERIFIED' } }, limits), 'INVALID_ENUM');
});
test('unit and coordinate meaning can be unknown but not invented', () => {
  const good = make();
  const out = validateRawObservation({ ...good, units: { position: 'UNKNOWN', accuracy: 'UNKNOWN', speed: 'UNKNOWN', heading: 'UNKNOWN' },
    coordinateFrame: 'UNKNOWN' }, limits);
  assert.equal(out.coordinateFrame, 'UNKNOWN');
  rejects(() => validateRawObservation({ ...good, coordinateFrame: 'MOTORCYCLE_XYZ' }, limits), 'INVALID_ENUM');
  rejects(() => validateRawObservation({ ...good, units: { ...good.units, speed: 'KMH' } }, limits), 'INVALID_ENUM');
});
test('diagnostics have bounded codes and paths, no free-form payload messages', () => {
  const good = make();
  for (const entry of [{ code: 'ANY', path: ['timestamp'] }, { code: 'SOURCE_UNAVAILABLE', path: [], message: 'raw data' },
    { code: 'SOURCE_UNAVAILABLE', path: ['24.123,46.123'] }]) {
    rejects(() => validateRawObservation({ ...good, captureDiagnostics: [entry] }, limits));
  }
  const out = validateRawObservation({ ...good, captureDiagnostics: [{ code: 'SOURCE_UNAVAILABLE', path: ['source'] }] }, limits);
  assert.equal(out.captureDiagnostics.length, 1);
});
test('generated timestamp diagnostics are idempotent across validation', () => {
  const out = make(draft({ timestamp: 'bad' }));
  const twice = validateRawObservation(out, limits);
  assert.deepEqual(twice, out);
  assert.equal(twice.captureDiagnostics.filter(d => d.code === 'SOURCE_TIMESTAMP_INVALID').length, 1);
});
test('validator detaches and freezes results without freezing caller-owned DTOs', () => {
  const source = JSON.parse(JSON.stringify(make()));
  const before = JSON.stringify(source);
  const out = validateRawObservation(source, limits);
  assert.equal(JSON.stringify(source), before);
  assert.ok(!Object.isFrozen(source));
  assert.ok(!Object.isFrozen(source.scope));
  assert.notEqual(out.originalPayload, source.originalPayload);
  assert.ok(Object.isFrozen(out.scope));
  assert.ok(Object.isFrozen(out.sourceTimestamp.sourcePath));
  source.scope.motorcycleId = 'different';
  assert.equal(out.scope.motorcycleId, 'motorcycle:exact');
});
test('unknown fields and excluded conclusions/persistence states are rejected', () => {
  const good = make();
  for (const key of ['validation', 'p2Result', 'healthScore', 'physicalCondition', 'wear', 'confidence',
    'authenticity', 'componentId', 'persistenceStatus', 'receivedAtUnixMs']) {
    rejects(() => validateRawObservation({ ...good, [key]: 'not-authorized' }, limits), 'UNEXPECTED_FIELD');
  }
  rejects(() => validateRawObservation({ ...good, sourceTimestamp: { ...good.sourceTimestamp, value: 1 } }, limits), 'UNEXPECTED_FIELD');
  rejects(() => validateRawObservation({ ...good, scope: { ...good.scope, deviceId: 'motorcycle' } }, limits), 'UNEXPECTED_FIELD');
});
test('contract accessors are rejected without invoking getters', () => {
  let calls = 0;
  const good = make();
  const source = Object.defineProperty({ ...good }, 'scope', { get() { calls++; return good.scope; } });
  rejects(() => validateRawObservation(source, limits), 'ACCESSOR');
  const nested = Object.defineProperty({ ...good.scope }, 'rideId', { get() { calls++; return 'ride'; } });
  rejects(() => validateRawObservation({ ...good, scope: nested }, limits), 'ACCESSOR');
  assert.equal(calls, 0);
});
test('capture events are distinct immutable metadata with no payload or persistence state', () => {
  const original = event();
  const out = validateCaptureEvent(original, limits);
  assert.equal(out.kind, 'CAPTURE_EVENT');
  assert.equal(out.event, 'SESSION_STARTED');
  assert.notEqual(out, original);
  assert.ok(Object.isFrozen(out));
  for (const patch of [{ schemaVersion: 2 }, { event: 'WEAR_DETECTED' }, { kind: 'GPS_POSITION_CALLBACK' },
    { eventId: 'wrong' }, { originalPayload: encodeRawValue({}, limits) }, { persistenceStatus: 'saved' }]) {
    rejects(() => validateCaptureEvent({ ...original, ...patch }, limits));
  }
});
test('observation limits are explicit and enforce whole-envelope bytes exactly', () => {
  const out = make();
  const bytes = encodedByteLength(out);
  assert.ok(validateRawObservation(out, { ...limits, maxEncodedObservationBytes: bytes }));
  assert.throws(() => validateRawObservation(out, { ...limits, maxEncodedObservationBytes: bytes - 1 }),
    (e: unknown) => e instanceof RawEvidenceError && e.limit === 'maxEncodedObservationBytes');
  rejects(() => validateRawObservation(out, undefined as unknown as RawEvidenceLimits));
  rejects(() => validateCaptureEvent(event(), {} as RawEvidenceLimits));
  rejects(() => validateRawObservation(out, { ...limits, maxNodes: 1 }));
  rejects(() => validateRawObservation(out, { ...limits, maxDepth: 0 }));
});
test('capture-event whole-envelope bytes use the same explicit limit', () => {
  const out = validateCaptureEvent(event(), limits);
  const bytes = encodedByteLength(out);
  assert.ok(validateCaptureEvent(out, { ...limits, maxEncodedObservationBytes: bytes }));
  assert.throws(() => validateCaptureEvent(out, { ...limits, maxEncodedObservationBytes: bytes - 1 }),
    (e: unknown) => e instanceof RawEvidenceError && e.limit === 'maxEncodedObservationBytes');
});
test('volatile fixture sink never claims durable persistence and distinguishes rejection', async () => {
  const observation = make();
  const lease: CaptureLease = { scope: observation.scope, acquisitionSessionId: observation.acquisitionSessionId, streamId: observation.streamId };
  const sink: RawEvidenceSink = {
    async appendObservation(_, v) { return { status: 'ACCEPTED_NOT_DURABLE', recordId: v.observationId }; },
    async appendCaptureEvent(_, v) { return { status: 'ACCEPTED_NOT_DURABLE', recordId: v.eventId }; },
  };
  for (const result of [await sink.appendObservation(lease, observation), await sink.appendCaptureEvent(lease, event())]) {
    assert.equal(result.status, 'ACCEPTED_NOT_DURABLE');
    assert.ok(!Object.hasOwn(result, 'receipt'));
  }
  const codes: RejectionCode[] = ['STALE_SCOPE', 'SESSION_CLOSED', 'IDENTITY_COLLISION', 'QUOTA_EXCEEDED',
    'QUEUE_FULL', 'STORAGE_UNAVAILABLE', 'UNSUPPORTED_VERSION'];
  for (const code of codes) {
    const result: SinkResult = { status: 'REJECTED', recordId: observation.observationId, code };
    assert.equal(result.status, 'REJECTED');
    assert.equal(result.code, code);
    assert.ok(!Object.hasOwn(result, 'receipt'));
  }
});
test('volatile fixture retries reuse content and reject identity collisions without overwriting', async () => {
  const stored = new Map<string, string>(); // Test-only volatile content; never a durable receipt.
  const observation = make();
  const lease: CaptureLease = { scope: observation.scope, acquisitionSessionId: observation.acquisitionSessionId, streamId: observation.streamId };
  const sink: RawEvidenceSink = {
    async appendObservation(_, v) {
      const content = JSON.stringify(v);
      const prior = stored.get(v.observationId);
      if (prior !== undefined && prior !== content) return {
        status: 'REJECTED', recordId: v.observationId, code: 'IDENTITY_COLLISION',
      };
      stored.set(v.observationId, content);
      return { status: 'ACCEPTED_NOT_DURABLE', recordId: v.observationId };
    },
    async appendCaptureEvent(_, v) { return { status: 'ACCEPTED_NOT_DURABLE', recordId: v.eventId }; },
  };
  const first = await sink.appendObservation(lease, observation);
  const repeated = await sink.appendObservation(lease, observation);
  assert.deepEqual(repeated, first);
  assert.equal(first.status, 'ACCEPTED_NOT_DURABLE');
  assert.equal(stored.size, 1);
  const changed = make(draft({ timestamp: 1700000000000, coords: { latitude: 25, longitude: 46 } }));
  assert.equal(changed.observationId, observation.observationId);
  assert.deepEqual(await sink.appendObservation(lease, changed), {
    status: 'REJECTED', recordId: observation.observationId, code: 'IDENTITY_COLLISION',
  });
  assert.equal(stored.get(observation.observationId), JSON.stringify(observation));
});
test('invalid resource policy fails before the injected receipt clock is called', () => {
  let calls = 0;
  rejects(() => createRawObservation(draft(), () => { calls++; return 123; }, {} as RawEvidenceLimits));
  assert.equal(calls, 0);
});
