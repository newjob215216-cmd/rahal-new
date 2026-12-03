import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { ActiveRide, PendingSavedRide } from '../../lib/activeRide.ts';
import { formatRideClock, recentSavedRides, rideControls, rideElapsed, rideSpeed } from './ridePresentation.ts';

const ride = (overrides: Partial<ActiveRide> = {}): ActiveRide => ({
  version: 1, accountId: 'rider-1', motorcycleId: 'bike-1', id: 'trip-1',
  startedAt: 100_000, updatedAt: 100_000, status: 'riding', route: [],
  distanceMeters: 0, lastSeenAt: null, lastAccuracy: null, pausedAt: null,
  pausedDurationMs: 0, discardState: 'none', discardDeadlineAt: null,
  ...overrides,
});

test('local state alone determines visible controls; sync status cannot hide them', () => {
  assert.deepEqual(rideControls('idle'), ['start']);
  assert.deepEqual(rideControls('riding'), ['pause', 'stop']);
  assert.deepEqual(rideControls('paused'), ['resume', 'stop']);
  assert.deepEqual(rideControls('stopped'), ['discard', 'save']);
  assert.deepEqual(rideControls('stopped', 'undo-window'), ['undo', 'save']);
});

test('elapsed reconstructs across restart, pause, resume, and stop', () => {
  assert.equal(rideElapsed(ride(), 166_000), 66);
  assert.equal(rideElapsed(ride({ status: 'paused', pausedAt: 142_000, pausedDurationMs: 8_000 }), 200_000), 34);
  assert.equal(rideElapsed(ride({ startedAt: 100_000, pausedDurationMs: 60_000 }), 220_000), 60);
  assert.equal(rideElapsed(ride({ status: 'stopped', finalizedRide: {
    id: 'trip-1', motorcycleId: 'bike-1', startedAt: 100_000, endedAt: 200_000,
    durationSeconds: 43, distanceKm: 1.37, averageSpeedKmh: 18, route: [],
  } }), 900_000), 43);
});

test('paused speed is zero, no sample is neutral, persisted valid route restores speed', () => {
  assert.equal(rideSpeed(ride(), null), null);
  assert.equal(rideSpeed(ride({ status: 'paused' }), null), 0);
  const route = [
    { latitude: 24.7136, longitude: 46.6753, timestamp: 100_000, accuracy: 5, speed: 4 },
    { latitude: 24.7138, longitude: 46.6755, timestamp: 105_000, accuracy: 5, speed: 5 },
  ];
  assert.equal(rideSpeed(ride({ route }), null) !== null, true);
  assert.equal(rideSpeed(ride({ route }), null, 106_000), null);
  assert.equal(formatRideClock(3671), '01:01:11');
});

test('recent rides come only from canonical local saved archive, newest three', () => {
  const records = [1, 2, 3, 4, 5].map((n) => ({
    clientRideId: `ride-${n}`, savedAt: n * 1000,
    localState: n === 5 ? 'trashed' : 'saved', syncStatus: n === 4 ? 'pending' : 'synced',
  })) as PendingSavedRide[];
  assert.deepEqual(recentSavedRides(records).map((record) => record.clientRideId), ['ride-4', 'ride-3', 'ride-2']);
});

test('reset has no destructive warning and Ride V2 is the rendered projection', () => {
  const source = readFileSync(new URL('../../app/(tabs)/ride.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /Alert\.alert|window\.confirm/);
  assert.match(source, /coordinator\(\)\.execute\(\{ action: 'RESET', scope \}\)/);
  assert.match(source, /hasBlockingPendingWork/);
  assert.match(source, /getCurrentRideScope\(storage\)/);
  assert.match(source, /<RideDashboard/);
});