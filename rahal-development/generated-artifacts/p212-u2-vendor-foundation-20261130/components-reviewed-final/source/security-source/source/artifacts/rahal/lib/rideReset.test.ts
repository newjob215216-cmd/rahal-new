import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activeRideKey,
  createActiveRide,
  inspectRideUiReset,
  markRideSavedPending,
  rideCommandOutboxKey,
  rideSavedPendingKey,
  type RidePersistence,
} from './activeRide.ts';

function memoryStore() {
  const values = new Map<string, string>();
  const store: RidePersistence = {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async (key) => { values.delete(key); },
  };
  return { store, values };
}

test('an empty, scoped journal can safely return the Ride screen to idle', async () => {
  const { store } = memoryStore();
  assert.deepEqual(await inspectRideUiReset(store, 'owner-a', 'bike-a'), {
    ride: null, hasPendingWork: false, pendingSavedRides: [],
    pendingWorkIsOnlyArchivedSaves: false, hasBlockingPendingWork: false, canStart: true,
  });
});

test('reset restores an active journal without deleting it or changing another account', async () => {
  const { store, values } = memoryStore();
  const ride = await createActiveRide(store, 'owner-a', 'bike-a', { id: 'ride-a', now: 1000 });
  const before = values.get(activeRideKey('owner-a', 'bike-a'));
  const snapshot = await inspectRideUiReset(store, 'owner-a', 'bike-a');
  assert.equal(snapshot.ride?.id, ride.id);
  assert.equal(snapshot.ride?.status, 'riding');
  assert.equal(snapshot.hasPendingWork, false);
  assert.equal(values.get(activeRideKey('owner-a', 'bike-a')), before);
  assert.deepEqual(await inspectRideUiReset(store, 'owner-b', 'bike-a'), {
    ride: null, hasPendingWork: false, pendingSavedRides: [],
    pendingWorkIsOnlyArchivedSaves: false, hasBlockingPendingWork: false, canStart: true,
  });
});

test('a pending SAVE or command prevents idle even without a journal', async () => {
  const { store, values } = memoryStore();
  await markRideSavedPending(store, 'owner-a', 'bike-a', 'ride-a');
  assert.equal((await inspectRideUiReset(store, 'owner-a', 'bike-a')).hasPendingWork, true);
  values.delete(rideSavedPendingKey('owner-a', 'bike-a'));
  values.set(rideSavedPendingKey('owner-a', 'bike-a'), '{bad');
  await assert.rejects(inspectRideUiReset(store, 'owner-a', 'bike-a'), /ride-saved-pending-corrupted/);
  values.delete(rideSavedPendingKey('owner-a', 'bike-a'));
  values.set(rideCommandOutboxKey('owner-a', 'bike-a'), '[{"command":"STOP"}]');
  assert.equal((await inspectRideUiReset(store, 'owner-a', 'bike-a')).hasPendingWork, true);
});

test('unreadable ride or outbox fails closed rather than enabling Start', async () => {
  const { store, values } = memoryStore();
  values.set(activeRideKey('owner-a', 'bike-a'), '{bad');
  await assert.rejects(inspectRideUiReset(store, 'owner-a', 'bike-a'), /ride-journal-unreadable/);
  values.set(activeRideKey('owner-a', 'bike-a'), JSON.stringify({
    version: 1, accountId: 'owner-a', motorcycleId: 'bike-a', id: 'ride-a', route: [], status: 'unknown',
  }));
  await assert.rejects(inspectRideUiReset(store, 'owner-a', 'bike-a'), /ride-journal-unreadable/);
  values.delete(activeRideKey('owner-a', 'bike-a'));
  values.set(rideCommandOutboxKey('owner-a', 'bike-a'), '{bad');
  await assert.rejects(inspectRideUiReset(store, 'owner-a', 'bike-a'), /ride-command-outbox-corrupted/);
});