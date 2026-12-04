import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeLocationSample } from './locationDomain.ts';
import { validateGpsBatch } from './rideTaskInput.ts';

const coords = { latitude: 24.7136, longitude: 46.6753, accuracy: 5, speed: 8 };
type SourceSample = Parameters<typeof normalizeLocationSample>[0];
const malformed: Array<[string, unknown]> = [
  ['undefined', undefined], ['null', null], ['numeric string', '1000'],
  ['nonnumeric string', 'invalid'], ['true', true], ['false', false],
  ['zero', 0], ['negative', -1], ['NaN', NaN],
  ['positive infinity', Infinity], ['negative infinity', -Infinity],
  ['object', {}], ['array', []], ['bigint', 1000n], ['symbol', Symbol('timestamp')],
];

test('rejects a missing source timestamp without consulting the clock', (t) => {
  t.mock.method(Date, 'now', () => { throw new Error('source time must not be fabricated'); });
  assert.equal(normalizeLocationSample(coords), null);
  assert.deepEqual(validateGpsBatch([{ coords }]), []);
});

for (const [label, timestamp] of malformed) {
  test(`foreground and background reject ${label} source timestamps`, () => {
    const input = { ...coords, timestamp } as SourceSample;
    assert.equal(normalizeLocationSample(input), null);
    assert.deepEqual(validateGpsBatch([{ coords, timestamp }]), []);
  });
}

test('preserves valid source timestamps and sample fields exactly without a future cutoff', (t) => {
  t.mock.method(Date, 'now', () => { throw new Error('valid source time needs no clock'); });
  for (const timestamp of [0.125, 1000.125, 9_999_999_999_999]) {
    const input = Object.freeze({ ...coords, timestamp });
    assert.deepEqual(normalizeLocationSample(input), input);
    assert.deepEqual(validateGpsBatch([{ coords, timestamp }]), [input]);
  }
});

test('preserves existing coordinate, accuracy and speed normalization contracts', () => {
  const sample = { ...coords, timestamp: 1000 };
  assert.equal(normalizeLocationSample({ ...sample, latitude: 91 }), null);
  assert.equal(normalizeLocationSample({ ...sample, longitude: -181 }), null);
  assert.equal(normalizeLocationSample({ ...sample, latitude: NaN }), null);
  assert.deepEqual(normalizeLocationSample({ ...sample, latitude: -90, longitude: 180 }),
    { ...sample, latitude: -90, longitude: 180 });
  assert.deepEqual(normalizeLocationSample({ ...sample, accuracy: null, speed: null }),
    { ...sample, accuracy: null, speed: null });
  assert.deepEqual(normalizeLocationSample({ ...sample, accuracy: -1, speed: -1 }),
    { ...sample, accuracy: null, speed: null });
  assert.deepEqual(normalizeLocationSample({ ...sample, accuracy: 0, speed: 0 }),
    { ...sample, accuracy: 0, speed: 0 });
});
