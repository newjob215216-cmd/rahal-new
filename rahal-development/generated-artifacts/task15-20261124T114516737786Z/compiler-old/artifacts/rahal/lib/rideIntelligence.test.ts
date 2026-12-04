import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  canonicalizeRideEvidence, deriveRideEvidenceEventId, evaluateRideEvidenceSummary,
  rideEvidenceSha256, RideEvidenceContractError, RIDE_SOURCE_REPRESENTATION,
  type RideEvidenceSummaryInput, type TelemetryObservation, type RideEventIdentity,
} from './rideIntelligence.ts';

// Only pure synthetic data. No imports from the ride runtime, storage, app, API,
// database, configuration, hardware or provider. Node crypto is test oracle only.
function freeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
const provenance = freeze({ sourceReference: 'fixture:device:1', acquisitionMethod: 'SYNTHETIC', deviceId: null });
const calibrated = freeze({ status: 'DECLARED_CALIBRATED' as const, reference: 'fixture:calibration', method: 'SYNTHETIC' });
const fixture: RideEvidenceSummaryInput = freeze({
  motorcycleId: 'motorcycle:exact:1', rideId: 'ride:existing:1',
  sourceRepresentation: RIDE_SOURCE_REPRESENTATION,
  rideEvidence: {
    id: 'ride:existing:1', motorcycleId: 'motorcycle:exact:1',
    startedAt: 1000, endedAt: 10000, durationSeconds: 8, distanceKm: 0.2, averageSpeedKmh: 90,
    route: [
      { latitude: 24, longitude: 46, accuracy: 5, timestamp: 1000 },
      { latitude: 24.001, longitude: 46.001, accuracy: 5, timestamp: 2000 },
    ],
  },
  provenance,
});
function input(patch: Record<string, unknown> = {}): RideEvidenceSummaryInput {
  return freeze({ ...fixture, ...patch }) as RideEvidenceSummaryInput;
}
function withRide(patch: Record<string, unknown>): RideEvidenceSummaryInput {
  return input({ rideEvidence: { ...fixture.rideEvidence, ...patch } });
}
function observation(patch: Record<string, unknown> = {}): TelemetryObservation {
  return freeze({
    modality: 'ACCELEROMETER', metric: 'ACCELERATION', value: { x: 1, y: 0, z: 9.81 },
    unit: 'm/s^2', sourceTimestamp: 3000, sourceReference: 'fixture:stream:1',
    evidenceClassification: 'RECORDED_MEASUREMENT', acquisitionProvenance: provenance,
    coordinateFrame: 'DEVICE_XYZ_DECLARED', calibration: calibrated,
    ...patch,
  }) as TelemetryObservation;
}
function withTelemetry(records: readonly TelemetryObservation[]) {
  return evaluateRideEvidenceSummary(input({ telemetry: { version: 1, records } }));
}
function codes(result: ReturnType<typeof evaluateRideEvidenceSummary>) {
  return result.diagnostics.map(d => d.code);
}
function identityOf(result: ReturnType<typeof evaluateRideEvidenceSummary>): RideEventIdentity {
  return {
    modelId: result.modelId, modelVersion: result.modelVersion, contractVersion: result.contractVersion,
    motorcycleId: result.motorcycleId, rideId: result.rideId, eventType: result.eventType,
    sourceRepresentation: result.sourceRepresentation, sourceFingerprint: result.sourceFingerprint,
    interval: result.interval,
  };
}

test('requires exact motorcycle and existing ride identity, without normalization/inference', () => {
  for (const patch of [{ motorcycleId: '' }, { rideId: null }, { motorcycleId: 'catalog:similar' },
    { rideEvidence: { ...fixture.rideEvidence, id: 'another' } }]) {
    assert.throws(() => evaluateRideEvidenceSummary(input(patch)), RideEvidenceContractError);
  }
  assert.equal(evaluateRideEvidenceSummary(fixture).motorcycleId, fixture.motorcycleId);
});
test('rejects missing/different representation and synchronized ISO timestamp evidence', () => {
  for (const rep of [null, '', 'SYNCHRONIZED_ISO_V1']) {
    assert.throws(() => evaluateRideEvidenceSummary(input({ sourceRepresentation: rep })), /representation/);
  }
  assert.throws(() => evaluateRideEvidenceSummary(withRide({ startedAt: '2026-01-01T00:00:00Z' })), /numeric milliseconds/);
});
test('validates versioned telemetry and local ride envelope before evaluating', () => {
  for (const telemetry of [{ version: 2, records: [] }, { version: 1, records: {} }, []]) {
    assert.throws(() => evaluateRideEvidenceSummary(input({ telemetry })), /envelope/);
  }
  assert.throws(() => evaluateRideEvidenceSummary(input({ rideEvidence: null })), /evidence required/);
  assert.throws(() => evaluateRideEvidenceSummary(withRide({ route: {} })), /Route/);
});
test('repeated evaluation yields identical whole output, fingerprints and event IDs', () => {
  const a = evaluateRideEvidenceSummary(fixture);
  assert.deepEqual(a, evaluateRideEvidenceSummary(fixture));
  assert.equal(a.eventType, 'RIDE_EVIDENCE_SUMMARY');
  assert.equal(a.modelId, 'rahal.ride-intelligence.evidence-summary');
  assert.equal(a.modelVersion, '1.0.0');
  assert.equal(a.contractVersion, 1);
  assert.equal(a.eventId, deriveRideEvidenceEventId(identityOf(a)));
});
test('changed evidence changes fingerprint and ID, including telemetry/provenance and array order', () => {
  const original = evaluateRideEvidenceSummary(fixture);
  for (const changed of [withRide({ distanceKm: 0.3 }), input({ provenance: null }),
    withRide({ route: [...fixture.rideEvidence.route!].reverse() }), input({ telemetry: { version: 1, records: [] } })]) {
    const result = evaluateRideEvidenceSummary(changed);
    assert.notEqual(result.sourceFingerprint, original.sourceFingerprint);
    assert.notEqual(result.eventId, original.eventId);
  }
  assert.notEqual(withTelemetry([observation()]).sourceFingerprint,
    withTelemetry([observation({ value: { x: 2, y: 0, z: 9.81 } })]).sourceFingerprint);
});
test('event identity separately binds every interpretation dimension, including future model versions', () => {
  const result = evaluateRideEvidenceSummary(fixture);
  const id = identityOf(result);
  for (const patch of [{ modelVersion: '1.1.0' }, { modelId: 'future:model' }, { contractVersion: 2 },
    { motorcycleId: 'other' }, { rideId: 'other' }, { sourceRepresentation: 'other' },
    { sourceFingerprint: 'other' }, { interval: { startedAt: 1000, endedAt: 9000 } }]) {
    assert.notEqual(deriveRideEvidenceEventId({ ...id, ...patch }), result.eventId);
  }
  assert.equal(result.modelVersion, '1.0.0'); // evaluator is not caller-versioned
});
test('does not mutate frozen input, detach-clones all evidence and freezes output recursively', () => {
  const source = input({ telemetry: { version: 1, records: [observation()] } });
  const before = canonicalizeRideEvidence(source);
  const result = evaluateRideEvidenceSummary(source);
  assert.equal(canonicalizeRideEvidence(source), before);
  assert.notEqual(result.sourceEvidence.rideEvidence, source.rideEvidence);
  assert.notEqual(result.telemetryEvidence.records![0].declared, source.telemetry!.records[0]);
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.sourceEvidence.rideEvidence));
  assert.ok(Object.isFrozen(result.telemetryEvidence.records![0].declared));
});
test('missing observations remain unknown, never zero or fabricated confidence', () => {
  const result = evaluateRideEvidenceSummary(input({
    rideEvidence: { id: fixture.rideId, motorcycleId: fixture.motorcycleId },
    provenance: null,
  }));
  assert.deepEqual(result.interval, { startedAt: null, endedAt: null });
  assert.equal(result.recordedTotals.distanceKm, null);
  assert.equal(result.acceptedGpsEvidence.recordedPointCount, null);
  assert.equal(result.telemetryEvidence.records, null);
  assert.ok(codes(result).includes('MISSING_TELEMETRY'));
  assert.ok(codes(result).includes('PROVENANCE_UNKNOWN'));
  assert.ok(codes(result).includes('OBSERVATION_CONTINUITY_UNKNOWN'));
  assert.equal(result.authenticity, 'UNVERIFIED');
  assert.ok(!JSON.stringify(result).includes('"confidence"'));
});
test('absent, explicit unknown and empty routes retain distinct source identity; empty is not zero use', () => {
  const ride = { ...fixture.rideEvidence };
  delete (ride as { route?: unknown }).route;
  const absent = evaluateRideEvidenceSummary(input({ rideEvidence: ride }));
  const unknown = evaluateRideEvidenceSummary(withRide({ route: null }));
  const empty = evaluateRideEvidenceSummary(withRide({ route: [] }));
  assert.equal(absent.acceptedGpsEvidence.status, 'UNKNOWN');
  assert.equal(unknown.acceptedGpsEvidence.status, 'UNKNOWN');
  assert.equal(empty.acceptedGpsEvidence.status, 'EMPTY');
  assert.equal(empty.acceptedGpsEvidence.recordedPointCount, 0);
  assert.equal(empty.recordedTotals.distanceKm, 0.2);
  assert.equal(new Set([absent.sourceFingerprint, unknown.sourceFingerprint, empty.sourceFingerprint]).size, 3);
});
test('partial rides and invalid numeric totals retain recorded source, without repair', () => {
  const result = evaluateRideEvidenceSummary(withRide({ endedAt: null, distanceKm: -1, durationSeconds: null }));
  assert.equal(result.interval.endedAt, null);
  assert.equal(result.recordedTotals.distanceKm, null);
  assert.ok(codes(result).includes('INVALID_SAMPLE'));
  assert.ok(codes(result).includes('PARTIAL_RECORD'));
  assert.equal((result.sourceEvidence.rideEvidence as Record<string, unknown>).distanceKm, -1);
});
test('invalid interval and timestamps produce diagnostics rather than plausible travel', () => {
  const result = evaluateRideEvidenceSummary(withRide({ startedAt: 5000, endedAt: 2000,
    route: [{ latitude: 91, longitude: 0, accuracy: 5, timestamp: 0 }] }));
  assert.ok(codes(result).includes('CONFLICTING_TIMESTAMP'));
  assert.ok(codes(result).includes('INVALID_SAMPLE'));
  assert.equal(result.interval.endedAt, 2000);
  assert.equal(result.acceptedGpsEvidence.structurallyValidPointCount, 0);
});
test('GPS route ordering, exact duplicates and equal-time coordinate conflicts retain all points', () => {
  const p = fixture.rideEvidence.route![0];
  const route = [p, p, { ...p, latitude: 25 }, { ...p, timestamp: 500 }];
  const result = evaluateRideEvidenceSummary(withRide({ route }));
  assert.deepEqual((result.sourceEvidence.rideEvidence as Record<string, unknown>).route, route);
  for (const code of ['DUPLICATE_OBSERVATION', 'CONFLICTING_TIMESTAMP', 'OUT_OF_ORDER_SAMPLES']) {
    assert.ok(codes(result).includes(code as never));
  }
});
test('GPS telemetry preserves explicit WGS84 position declarations and velocity vectors', () => {
  const result = withTelemetry([
    observation({ modality: 'GPS', metric: 'POSITION', value: { latitude: 24, longitude: 46 }, unit: 'WGS84_DEGREES' }),
    observation({ modality: 'GPS', metric: 'VELOCITY', value: { x: 1, y: 0, z: 0 }, unit: 'm/s' }),
  ]);
  assert.ok(result.telemetryEvidence.records!.every(r => r.validation === 'VALID_DECLARATION'));
  assert.ok(result.telemetryEvidence.records!.every(r => r.authenticity === 'UNVERIFIED'));
  assert.equal(withTelemetry([observation({ modality: 'GPS', metric: 'POSITION',
    value: { latitude: 91, longitude: 0 }, unit: 'WGS84_DEGREES' })]).telemetryEvidence.records![0].validation, 'INVALID');
});
test('accelerometer permits declared units/frame without deriving lean or braking', () => {
  const result = withTelemetry([observation()]);
  assert.equal(result.telemetryEvidence.records![0].validation, 'VALID_DECLARATION');
  assert.equal(result.eventType, 'RIDE_EVIDENCE_SUMMARY');
  assert.equal(result.telemetryEvidence.records!.length, 1);
});
test('gyroscope validates angular velocity units and vector shape', () => {
  const good = observation({ modality: 'GYROSCOPE', metric: 'ANGULAR_VELOCITY', unit: 'rad/s' });
  assert.equal(withTelemetry([good]).telemetryEvidence.records![0].validation, 'VALID_DECLARATION');
  assert.equal(withTelemetry([{ ...good, unit: 'km/h' }]).telemetryEvidence.records![0].validation, 'INVALID');
  assert.equal(withTelemetry([{ ...good, value: { x: 1, y: 2 } }]).telemetryEvidence.records![0].validation, 'INVALID');
});
test('external lean and longitudinal deceleration are supplied declarations, not detected events', () => {
  const model = { modelId: 'fixture:upstream', modelVersion: '1' };
  const records = [
    observation({ modality: 'DERIVED_TELEMETRY', metric: 'LEAN_ANGLE', value: 15, unit: 'deg',
      evidenceClassification: 'EXTERNAL_ESTIMATE', externalDerivation: model }),
    observation({ modality: 'DERIVED_TELEMETRY', metric: 'LONGITUDINAL_ACCELERATION', value: -2,
      evidenceClassification: 'DETERMINISTIC_DERIVATION', externalDerivation: model }),
  ];
  const result = withTelemetry(records);
  assert.ok(result.telemetryEvidence.records!.every(r => r.validation === 'VALID_DECLARATION'));
  assert.equal(result.telemetryEvidence.records!.length, 2);
  assert.equal(withTelemetry([{ ...records[0], externalDerivation: null }]).telemetryEvidence.records![0].validation, 'PARTIAL');
});
test('braking force requires force units, source measurement and calibration provenance', () => {
  const force = observation({ modality: 'DERIVED_TELEMETRY', metric: 'BRAKING_FORCE', value: 100, unit: 'N' });
  assert.equal(withTelemetry([force]).telemetryEvidence.records![0].validation, 'VALID_DECLARATION');
  for (const patch of [{ unit: 'm/s^2' }, { calibration: null }, { acquisitionProvenance: null },
    { evidenceClassification: 'INFERENCE' }]) {
    assert.equal(withTelemetry([{ ...force, ...patch } as TelemetryObservation]).telemetryEvidence.records![0].validation, 'INVALID');
  }
});
test('physical odometer readings/deltas remain distinct from GPS recorded distance', () => {
  const result = withTelemetry([
    observation({ modality: 'DERIVED_TELEMETRY', metric: 'PHYSICAL_ODOMETER_READING', value: 5000, unit: 'km' }),
    observation({ modality: 'DERIVED_TELEMETRY', metric: 'PHYSICAL_ODOMETER_DELTA', value: 0.1, unit: 'km' }),
  ]);
  assert.ok(result.telemetryEvidence.records!.every(r => r.validation === 'VALID_DECLARATION'));
  assert.equal(result.recordedTotals.physicalOdometer, null);
  assert.equal(result.recordedTotals.distanceKm, 0.2);
  assert.equal(withTelemetry([observation({ modality: 'DERIVED_TELEMETRY', metric: 'PHYSICAL_ODOMETER_DELTA',
    value: 0.2, unit: 'km', evidenceClassification: 'DETERMINISTIC_DERIVATION' })])
    .telemetryEvidence.records![0].validation, 'INVALID');
});
test('missing calibration/provenance/frame/classification remain explicit unknowns', () => {
  const result = withTelemetry([observation({ calibration: null, acquisitionProvenance: null,
    coordinateFrame: null, evidenceClassification: 'UNKNOWN' })]);
  const record = result.telemetryEvidence.records![0];
  assert.equal(record.calibration.effectiveStatus, 'NOT_CALIBRATED');
  assert.equal(record.calibration.verified, false);
  assert.equal(record.authenticity, 'UNVERIFIED');
  for (const code of ['CALIBRATION_UNKNOWN', 'PROVENANCE_UNKNOWN', 'PARTIAL_RECORD']) {
    assert.ok(codes(result).includes(code as never));
  }
  assert.equal((record.declared as Record<string, unknown>).evidenceClassification, 'UNKNOWN');
});
test('unknown modalities, malformed records, unsupported units and incomplete metadata are inventoried', () => {
  const result = withTelemetry([observation({ modality: 'UNKNOWN', metric: null, value: null }),
    null as unknown as TelemetryObservation, {} as TelemetryObservation, observation({ unit: 'G' })]);
  assert.equal(result.telemetryEvidence.records!.length, 4);
  assert.ok(codes(result).includes('SOURCE_MODALITY_UNKNOWN'));
  assert.ok(codes(result).includes('INVALID_SAMPLE'));
  assert.ok(codes(result).includes('PARTIAL_RECORD'));
});
test('telemetry duplicates/conflicts/ordering remain deterministic without deduplication or winner selection', () => {
  const a = observation();
  const records = [a, a, observation({ value: { x: 2, y: 0, z: 9.81 } }), observation({ sourceTimestamp: 2000 })];
  const result = withTelemetry(records);
  assert.equal(result.telemetryEvidence.records!.length, 4);
  assert.deepEqual(result.telemetryEvidence.records!.map(r => r.declared), records);
  for (const code of ['DUPLICATE_OBSERVATION', 'CONFLICTING_TIMESTAMP', 'OUT_OF_ORDER_SAMPLES']) {
    assert.ok(codes(result).includes(code as never));
  }
  assert.deepEqual(result, withTelemetry(records));
});
test('independent source streams do not create false conflicts or ordering errors', () => {
  const result = withTelemetry([observation(), observation({ sourceReference: 'fixture:another', sourceTimestamp: 2000 })]);
  assert.ok(!codes(result).includes('CONFLICTING_TIMESTAMP'));
  assert.ok(!codes(result).includes('OUT_OF_ORDER_SAMPLES'));
});
test('canonical keys sort, arrays retain order, units and absent/null remain distinct', () => {
  assert.equal(canonicalizeRideEvidence({ z: 1, a: ['km', null, 1e-7] }), '{"a":["km",null,1e-7],"z":1}');
  assert.equal(canonicalizeRideEvidence({ a: 2, b: 1 }), canonicalizeRideEvidence({ b: 1, a: 2 }));
  assert.notEqual(canonicalizeRideEvidence({}), canonicalizeRideEvidence({ a: null }));
  assert.notEqual(canonicalizeRideEvidence(['km', 'm']), canonicalizeRideEvidence(['m', 'km']));
});
test('canonical input rejects non-JSON, ambiguous numbers, accessors, symbols, cycles and bad Unicode', () => {
  const cycle: unknown[] = []; cycle.push(cycle);
  let getterInvoked = false;
  const accessor = Object.defineProperty({}, 'a', { enumerable: true, get() { getterInvoked = true; return 1; } });
  for (const bad of [undefined, NaN, Infinity, -0, 2 ** 53, BigInt(1), new Date(0), new Map(),
    [undefined], Array(2), { a: undefined }, { [Symbol('s')]: 1 }, accessor, cycle, '\ud800', '\udc00']) {
    assert.throws(() => canonicalizeRideEvidence(bad), RideEvidenceContractError);
  }
  assert.equal(getterInvoked, false);
  assert.throws(() => evaluateRideEvidenceSummary(withRide({ distanceKm: NaN })), /canonical number/);
});
test('SHA-256 standard vectors and independent Node crypto oracle, including Unicode', () => {
  for (const [text, digest] of [
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    ['abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'],
  ]) {
    assert.equal(rideEvidenceSha256(text), digest);
    assert.equal(rideEvidenceSha256(text), createHash('sha256').update(text, 'utf8').digest('hex'));
  }
  const text = canonicalizeRideEvidence({ source: fixture, note: 'رحال 🏍' });
  assert.equal(rideEvidenceSha256(text), createHash('sha256').update(text, 'utf8').digest('hex'));
  const result = evaluateRideEvidenceSummary(fixture);
  const sourceBytes = canonicalizeRideEvidence({ canonicalizationVersion: result.canonicalizationVersion, source: fixture });
  assert.equal(result.sourceFingerprint, createHash('sha256').update(sourceBytes, 'utf8').digest('hex'));
});

test('numeric telemetry deviceId is retained, diagnosed and declaration-invalid', () => {
  const malformed = observation({ acquisitionProvenance: { ...provenance, deviceId: 42 } });
  const result = withTelemetry([malformed]);
  assert.ok(result.diagnostics.some(d => d.code === 'INVALID_SAMPLE'
    && d.path === 'telemetry.records[0].acquisitionProvenance.deviceId'));
  assert.equal(result.telemetryEvidence.records![0].validation, 'INVALID');
  assert.deepEqual(result.telemetryEvidence.records![0].declared, malformed);
  assert.notEqual(result.telemetryEvidence.records![0].declared, malformed);
});
test('numeric top-level deviceId is retained without invalidating independent telemetry declarations', () => {
  const malformed = { ...provenance, deviceId: 42 };
  const supplied = input({ provenance: malformed, telemetry: { version: 1, records: [observation()] } });
  const before = canonicalizeRideEvidence(supplied);
  const result = evaluateRideEvidenceSummary(supplied);
  assert.ok(result.diagnostics.some(d => d.code === 'INVALID_SAMPLE' && d.path === 'provenance.deviceId'));
  assert.equal(result.telemetryEvidence.records![0].validation, 'VALID_DECLARATION');
  assert.ok(!result.diagnostics.some(d => d.path.startsWith('telemetry.records[0]')));
  assert.deepEqual(result.sourceEvidence.provenance, malformed);
  assert.notEqual(result.sourceEvidence.provenance, malformed);
  assert.equal(canonicalizeRideEvidence(supplied), before);
  const withoutTelemetry = evaluateRideEvidenceSummary(input({ provenance: malformed }));
  assert.ok(withoutTelemetry.diagnostics.some(d => d.code === 'INVALID_SAMPLE' && d.path === 'provenance.deviceId'));
  assert.deepEqual(withoutTelemetry.sourceEvidence.provenance, malformed);
});
test('malformed external modelId is retained and diagnosed independently of classification', () => {
  for (const classification of ['RECORDED_MEASUREMENT', 'DETERMINISTIC_DERIVATION', 'EXTERNAL_ESTIMATE', 'INFERENCE', 'UNKNOWN']) {
    const supplied = observation({ evidenceClassification: classification,
      externalDerivation: { modelId: 17, modelVersion: '1' } });
    const result = withTelemetry([supplied]);
    assert.ok(result.diagnostics.some(d => d.code === 'INVALID_SAMPLE'
      && d.path === 'telemetry.records[0].externalDerivation.modelId'));
    assert.equal(result.telemetryEvidence.records![0].validation, 'INVALID');
    assert.deepEqual(result.telemetryEvidence.records![0].declared, supplied);
  }
});
test('malformed external modelVersion is retained and declaration-invalid', () => {
  const supplied = observation({ externalDerivation: { modelId: 'fixture:upstream', modelVersion: [] } });
  const result = withTelemetry([supplied]);
  assert.ok(result.diagnostics.some(d => d.code === 'INVALID_SAMPLE'
    && d.path === 'telemetry.records[0].externalDerivation.modelVersion'));
  assert.equal(result.telemetryEvidence.records![0].validation, 'INVALID');
  assert.deepEqual(result.telemetryEvidence.records![0].declared, supplied);
});
test('recorded measurements do not bypass the exact malformed derivation counterexample', () => {
  const supplied = observation({ externalDerivation: { modelId: 17, modelVersion: [] } });
  const result = withTelemetry([supplied]);
  for (const field of ['modelId', 'modelVersion']) {
    assert.ok(result.diagnostics.some(d => d.code === 'INVALID_SAMPLE'
      && d.path === `telemetry.records[0].externalDerivation.${field}`));
  }
  assert.equal(result.telemetryEvidence.records![0].validation, 'INVALID');
  assert.deepEqual(result.telemetryEvidence.records![0].declared, supplied);
});
test('omitted optional deviceId and derivation metadata remain valid where permitted', () => {
  const supplied = observation({
    acquisitionProvenance: { sourceReference: 'fixture:device:1', acquisitionMethod: 'SYNTHETIC' },
  });
  const result = withTelemetry([supplied]);
  assert.equal(result.telemetryEvidence.records![0].validation, 'VALID_DECLARATION');
  assert.ok(!codes(result).includes('INVALID_SAMPLE'));
  const declared = result.telemetryEvidence.records![0].declared as Record<string, unknown>;
  assert.ok(!Object.hasOwn(declared, 'externalDerivation'));
  assert.ok(!Object.hasOwn(declared.acquisitionProvenance as object, 'deviceId'));
});
test('explicit nullable metadata fields remain valid and are not replaced', () => {
  const supplied = observation({ externalDerivation: null, acquisitionProvenance: { ...provenance, deviceId: null } });
  const result = withTelemetry([supplied]);
  assert.equal(result.telemetryEvidence.records![0].validation, 'VALID_DECLARATION');
  assert.ok(!codes(result).includes('INVALID_SAMPLE'));
  assert.deepEqual(result.telemetryEvidence.records![0].declared, supplied);
  const unknown = withTelemetry([observation({
    externalDerivation: { modelId: null, modelVersion: null },
    acquisitionProvenance: { sourceReference: null, acquisitionMethod: null, deviceId: null },
    calibration: null, coordinateFrame: null,
  })]);
  assert.equal(unknown.telemetryEvidence.records![0].validation, 'PARTIAL');
  assert.ok(!codes(unknown).includes('INVALID_SAMPLE'));
  assert.equal(unknown.telemetryEvidence.records![0].calibration.effectiveStatus, 'NOT_CALIBRATED');
  for (const top of [null, { sourceReference: null, acquisitionMethod: null, deviceId: null }]) {
    const summary = evaluateRideEvidenceSummary(input({ provenance: top }));
    assert.ok(!codes(summary).includes('INVALID_SAMPLE'));
    assert.deepEqual(summary.sourceEvidence.provenance, top);
  }
});
test('valid supplied optional metadata and UNKNOWN classification continue to pass', () => {
  const supplied = observation({
    evidenceClassification: 'UNKNOWN',
    acquisitionProvenance: { ...provenance, deviceId: 'fixture:device' },
    externalDerivation: { modelId: 'fixture:model', modelVersion: '1' },
  });
  const result = withTelemetry([supplied]);
  assert.equal(result.telemetryEvidence.records![0].validation, 'VALID_DECLARATION');
  assert.equal(result.authenticity, 'UNVERIFIED');
  assert.ok(!codes(result).includes('INVALID_SAMPLE'));
  assert.deepEqual(result.telemetryEvidence.records![0].declared, supplied);
});
test('provenance containers and all declared fields are validated in both scopes', () => {
  for (const malformed of [[], 'invalid', 42,
    { ...provenance, sourceReference: 17 }, { ...provenance, acquisitionMethod: [] },
    { ...provenance, deviceId: {} }, { sourceReference: 'fixture:missing-method' }]) {
    const telemetry = withTelemetry([observation({ acquisitionProvenance: malformed })]);
    assert.equal(telemetry.telemetryEvidence.records![0].validation, 'INVALID');
    assert.ok(telemetry.diagnostics.some(d => d.code === 'INVALID_SAMPLE'
      && d.path.startsWith('telemetry.records[0].acquisitionProvenance')));
    const top = evaluateRideEvidenceSummary(input({
      provenance: malformed, telemetry: { version: 1, records: [observation()] },
    }));
    assert.equal(top.telemetryEvidence.records![0].validation, 'VALID_DECLARATION');
    assert.ok(!top.diagnostics.some(d => d.path.startsWith('telemetry.records[0]')));
    assert.ok(top.diagnostics.some(d => d.code === 'INVALID_SAMPLE' && d.path.startsWith('provenance')));
    assert.deepEqual(top.sourceEvidence.provenance, malformed);
  }
});
test('supplied derivation container and required nested field shapes are checked', () => {
  for (const malformed of [[], 42, 'invalid', {}, { modelId: 'fixture:model' }]) {
    const supplied = observation({ externalDerivation: malformed });
    const result = withTelemetry([supplied]);
    assert.equal(result.telemetryEvidence.records![0].validation, 'INVALID');
    assert.ok(result.diagnostics.some(d => d.code === 'INVALID_SAMPLE'
      && d.path.startsWith('telemetry.records[0].externalDerivation')));
    assert.deepEqual(result.telemetryEvidence.records![0].declared, supplied);
  }
});
test('optional calibration and frame shapes cannot be mislabeled valid', () => {
  for (const patch of [
    { calibration: [] }, { calibration: 42 }, { calibration: { ...calibrated, status: 'UNSUPPORTED' } },
    { calibration: { ...calibrated, reference: [] } }, { calibration: { ...calibrated, method: 17 } },
    { calibration: { status: 'UNKNOWN' } }, { coordinateFrame: 17 }, { coordinateFrame: [] },
  ]) {
    const supplied = observation(patch);
    const result = withTelemetry([supplied]);
    assert.equal(result.telemetryEvidence.records![0].validation, 'INVALID');
    assert.ok(result.diagnostics.some(d => d.code === 'INVALID_SAMPLE'
      && (d.path.startsWith('telemetry.records[0].calibration') || d.path === 'telemetry.records[0].coordinateFrame')));
    assert.deepEqual(result.telemetryEvidence.records![0].declared, supplied);
  }
});
test('null calibration fields and inapplicable omitted frames follow existing partial semantics', () => {
  const result = withTelemetry([observation({
    calibration: { status: 'UNKNOWN', reference: null, method: null },
    externalDerivation: { modelId: '', modelVersion: '' },
  })]);
  assert.equal(result.telemetryEvidence.records![0].validation, 'PARTIAL');
  assert.ok(!codes(result).includes('INVALID_SAMPLE'));
  assert.equal(result.telemetryEvidence.records![0].calibration.effectiveStatus, 'NOT_CALIBRATED');
  const position = { ...observation({ modality: 'GPS', metric: 'POSITION',
    unit: 'WGS84_DEGREES', value: { latitude: 24, longitude: 46 } }) };
  delete position.coordinateFrame;
  const gps = withTelemetry([position]);
  assert.equal(gps.telemetryEvidence.records![0].validation, 'VALID_DECLARATION');
  assert.ok(!codes(gps).includes('INVALID_SAMPLE'));
});

test('malformed summary and local provenance leave independently valid records unaffected', () => {
  const malformedTop = { ...provenance, deviceId: 42 };
  const malformedLocal = observation({ acquisitionProvenance: { ...provenance, deviceId: 17 } });
  const valid = observation({ sourceTimestamp: 4000 });
  for (const records of [[malformedLocal, valid], [valid, malformedLocal]]) {
    const supplied = input({ provenance: malformedTop, telemetry: { version: 1, records } });
    const before = canonicalizeRideEvidence(supplied);
    const result = evaluateRideEvidenceSummary(supplied);
    const invalidIndex = records.indexOf(malformedLocal);
    const validIndex = records.indexOf(valid);
    assert.equal(result.telemetryEvidence.records![invalidIndex].validation, 'INVALID');
    assert.equal(result.telemetryEvidence.records![validIndex].validation, 'VALID_DECLARATION');
    assert.deepEqual(result.diagnostics.filter(d => d.code === 'INVALID_SAMPLE').map(d => d.path), [
      'provenance.deviceId', `telemetry.records[${invalidIndex}].acquisitionProvenance.deviceId`,
    ]);
    assert.ok(!result.diagnostics.some(d => d.path.startsWith(`telemetry.records[${validIndex}]`)));
    assert.deepEqual(result.sourceEvidence, supplied);
    assert.notEqual(result.sourceEvidence, supplied);
    for (const [index, record] of records.entries()) {
      assert.deepEqual(result.telemetryEvidence.records![index].declared, record);
      assert.notEqual(result.telemetryEvidence.records![index].declared, record);
    }
    assert.equal(canonicalizeRideEvidence(supplied), before);
  }
});

test('missing and null local provenance stay partial without inheriting summary provenance', () => {
  const missing = { ...observation() };
  delete (missing as Partial<TelemetryObservation>).acquisitionProvenance;
  for (const record of [freeze(missing), observation({ acquisitionProvenance: null })]) {
    for (const top of [undefined, null, provenance, { ...provenance, deviceId: 42 }]) {
      const supplied = input({
        ...(top === undefined ? {} : { provenance: top }),
        telemetry: { version: 1, records: [record] },
      });
      // input() normally supplies fixture provenance; explicitly omit it for this case.
      const source = top === undefined
        ? freeze(Object.fromEntries(Object.entries(supplied).filter(([key]) => key !== 'provenance'))) as RideEvidenceSummaryInput
        : supplied;
      const result = evaluateRideEvidenceSummary(source);
      assert.equal(result.telemetryEvidence.records![0].validation, 'PARTIAL');
      assert.ok(result.diagnostics.some(d => d.code === 'PARTIAL_RECORD'
        && d.path === 'telemetry.records[0].acquisitionProvenance'));
      assert.ok(result.diagnostics.some(d => d.code === 'PROVENANCE_UNKNOWN' && d.path === 'telemetry.records[0]'));
      assert.ok(!result.diagnostics.some(d => d.code === 'INVALID_SAMPLE' && d.path.startsWith('telemetry.records[0]')));
      assert.equal(result.diagnostics.some(d => d.code === 'INVALID_SAMPLE' && d.path === 'provenance.deviceId'),
        top !== null && top !== undefined && top.deviceId === 42);
      assert.deepEqual(result.sourceEvidence, source);
      assert.deepEqual(result.telemetryEvidence.records![0].declared, record);
      assert.equal(Object.hasOwn(result.telemetryEvidence.records![0].declared as object, 'acquisitionProvenance'),
        Object.hasOwn(record, 'acquisitionProvenance'));
    }
  }
});
