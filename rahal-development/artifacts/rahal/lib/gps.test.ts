import assert from 'node:assert/strict';
import test from 'node:test';
import { filterGpsPoint, haversineMeters, qualityForAccuracy, type GpsPoint } from './gps.ts';

const point = (overrides: Partial<GpsPoint> = {}): GpsPoint => ({
  latitude: 24.7136,
  longitude: 46.6753,
  accuracy: 5,
  timestamp: 1_000,
  speed: null,
  ...overrides,
});

test('rejects stationary drift inside combined GPS uncertainty', () => {
  const previous = point({ accuracy: 8 });
  const candidate = point({
    latitude: 24.71365,
    accuracy: 8,
    timestamp: 3_000,
  });

  const result = filterGpsPoint(previous, candidate);
  assert.equal(result.accepted, false);
  if (result.accepted) return;
  assert.equal(result.reason, 'stationary');
});

test('rejects poor-accuracy fixes before they affect distance', () => {
  const result = filterGpsPoint(null, point({ accuracy: 90 }));
  assert.deepEqual(result, { accepted: false, reason: 'accuracy' });
});

test('accepts plausible movement and reports route-derived speed', () => {
  const previous = point();
  const candidate = point({
    latitude: 24.7145,
    timestamp: 11_000,
    speed: 10,
  });
  const result = filterGpsPoint(previous, candidate);

  assert.equal(result.accepted, true);
  if (!result.accepted) return;
  assert.ok(result.distanceMeters > 90 && result.distanceMeters < 110);
  assert.ok(result.speedKmh > 32 && result.speedKmh < 40);
});

test('rejects implausible jumps and non-forward timestamps', () => {
  const previous = point();
  const jump = filterGpsPoint(previous, point({ latitude: 24.7236, timestamp: 2_000 }));
  assert.equal(jump.accepted, false);
  if (!jump.accepted) assert.equal(jump.reason, 'speed');

  const stale = filterGpsPoint(previous, point({ latitude: 24.7145, timestamp: 1_000 }));
  assert.equal(stale.accepted, false);
  if (!stale.accepted) assert.equal(stale.reason, 'timestamp');
});

test('calculates distance symmetrically and classifies signal quality', () => {
  const a = point();
  const b = point({ latitude: 24.7145 });
  assert.ok(Math.abs(haversineMeters(a, b) - haversineMeters(b, a)) < 0.001);
  assert.equal(qualityForAccuracy(10), 'good');
  assert.equal(qualityForAccuracy(40), 'fair');
  assert.equal(qualityForAccuracy(80), 'poor');
  assert.equal(qualityForAccuracy(null), 'poor');
});

const malformedTimestamps: Array<[string, unknown]> = [
  ['undefined', undefined], ['null', null], ['numeric string', '2000'],
  ['nonnumeric string', 'invalid'], ['true', true], ['false', false],
  ['zero', 0], ['negative', -1], ['NaN', NaN],
  ['positive infinity', Infinity], ['negative infinity', -Infinity],
  ['object', {}], ['array', []], ['bigint', 2000n], ['symbol', Symbol('timestamp')],
];

test('rejects a missing timestamp before accepting the first GPS point', () => {
  const { timestamp: _timestamp, ...withoutTimestamp } = point();
  assert.deepEqual(filterGpsPoint(null, withoutTimestamp as GpsPoint),
    { accepted: false, reason: 'timestamp' });
});

for (const [label, timestamp] of malformedTimestamps) {
  test(`rejects ${label} timestamps with and without a previous point`, () => {
    const candidate = Object.freeze({ ...point(), timestamp }) as GpsPoint;
    for (const previous of [null, point()]) {
      assert.deepEqual(filterGpsPoint(previous, candidate),
        { accepted: false, reason: 'timestamp' });
    }
  });
}

test('preserves an exact valid first-point timestamp without imposing a future cutoff', () => {
  for (const timestamp of [0.125, 1000.125, 9_999_999_999_999]) {
    const candidate = Object.freeze(point({ timestamp, speed: null }));
    assert.deepEqual(filterGpsPoint(null, candidate),
      { accepted: true, point: candidate, distanceMeters: 0, speedKmh: 0 });
  }
});

test('keeps coordinate validation and hardware speed consistency checks', () => {
  assert.deepEqual(filterGpsPoint(null, point({ latitude: 91 })),
    { accepted: false, reason: 'invalid' });
  assert.deepEqual(filterGpsPoint(null, point({ longitude: -181 })),
    { accepted: false, reason: 'invalid' });
  assert.deepEqual(filterGpsPoint(point(), point({ latitude: 24.7146, timestamp: 11_000, speed: 0 })),
    { accepted: false, reason: 'inconsistent' });
});