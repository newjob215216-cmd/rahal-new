import assert from 'node:assert/strict';
import test from 'node:test';
import { validateGpsBatch } from './rideTaskInput.ts';

const sample = (overrides: Record<string, unknown> = {}) => ({
  ...overrides,
  coords: {
    latitude: 24.7136,
    longitude: 46.6753,
    accuracy: 5,
    speed: 8,
    ...((overrides.coords as Record<string, unknown> | undefined) ?? {}),
  },
  timestamp: overrides.timestamp ?? 1_000,
});

test('returns an empty batch for non-array input', () => {
  assert.deepEqual(validateGpsBatch(null), []);
  assert.deepEqual(validateGpsBatch({ locations: [sample()] }), []);
});

test('normalizes valid samples and skips malformed entries', () => {
  const first = sample();
  const second = sample({ coords: { latitude: -90, longitude: 180, accuracy: null, speed: null }, timestamp: 2 });
  const withoutSpeed = sample({ coords: { speed: undefined } });

  assert.deepEqual(validateGpsBatch([first, null, {}, second, withoutSpeed]), [
    { latitude: 24.7136, longitude: 46.6753, accuracy: 5, timestamp: 1_000, speed: 8 },
    { latitude: -90, longitude: 180, accuracy: null, timestamp: 2, speed: null },
    { latitude: 24.7136, longitude: 46.6753, accuracy: 5, timestamp: 1_000, speed: null },
  ]);
});

test('rejects invalid coordinates and timestamps without discarding valid points', () => {
  const malformed = [
    sample({ coords: { latitude: -90.01 } }),
    sample({ coords: { latitude: 90.01 } }),
    sample({ coords: { longitude: -180.01 } }),
    sample({ coords: { longitude: 180.01 } }),
    sample({ coords: { latitude: Number.NaN } }),
    sample({ coords: { longitude: Number.POSITIVE_INFINITY } }),
    sample({ timestamp: 0 }),
    sample({ timestamp: -1 }),
    sample({ timestamp: Number.NaN }),
    sample({ timestamp: Number.POSITIVE_INFINITY }),
  ];

  assert.deepEqual(validateGpsBatch([...malformed, sample()]), [
    { latitude: 24.7136, longitude: 46.6753, accuracy: 5, timestamp: 1_000, speed: 8 },
  ]);
});

test('rejects unusable accuracy but retains valid positions with unknown speed', () => {
  const malformed = [
    sample({ coords: { accuracy: 0 } }),
    sample({ coords: { accuracy: -1 } }),
    sample({ coords: { accuracy: Number.NaN } }),
    sample({ coords: { accuracy: Number.POSITIVE_INFINITY } }),
  ];

  assert.deepEqual(validateGpsBatch([...malformed, sample({ coords: { accuracy: null, speed: 0 } })]), [
    { latitude: 24.7136, longitude: 46.6753, accuracy: null, timestamp: 1_000, speed: 0 },
  ]);
  assert.deepEqual(validateGpsBatch([sample({ coords: { speed: -1 } })]), [
    { latitude: 24.7136, longitude: 46.6753, accuracy: 5, timestamp: 1_000, speed: null },
  ]);
});