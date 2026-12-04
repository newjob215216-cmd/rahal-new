import assert from 'node:assert/strict';
import test from 'node:test';
import { rideCommandOutboxKey, ridePendingSaveKey, type RidePersistence } from './activeRide.ts';
import {
  listAccountSavedRideDeletionTombstones,
  adoptConfirmedSavedRide,
  listLocalSavedRides,
  RIDE_TRASH_REPLAY_GRACE_MS,
  RIDE_TRASH_RETENTION_MS,
  rideSavedTombstoneKey,
  sweepExpiredLocalSavedRides,
  trashLocalSavedRide,
} from './rideTrash.ts';
import { withoutTombstonedSavedRides } from './savedRidePrivacy.ts';

function store(values = new Map<string, string>()): RidePersistence {
  return {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async (key) => { values.delete(key); },
    getAllKeys: async () => [...values.keys()],
  };
}

const serverRide = (id: string, motorcycleId: string) => ({
  id,
  motorcycleId,
  startedAt: 1_000,
  endedAt: 2_000,
  durationSeconds: 1,
  distanceKm: 0.25,
  averageSpeedKmh: 15,
  route: [{ latitude: 24.7, longitude: 46.6, accuracy: 4, timestamp: 2_000 }],
});

test('account sweep purges expired private routes but retains a route-free delete tombstone', async () => {
  const persistence = store();
  const accountA = 'account-a';
  const accountB = 'account-b';
  const deletedRide = serverRide('same-stable-ride', 'bike-a');
  const otherAccountRide = serverRide('other-account-ride', 'bike-a');
  await adoptConfirmedSavedRide(persistence, accountA, 'bike-a', deletedRide);
  await trashLocalSavedRide(persistence, accountA, 'bike-a', deletedRide.id, 10_000);
  await adoptConfirmedSavedRide(persistence, accountB, 'bike-a', otherAccountRide);
  await trashLocalSavedRide(persistence, accountB, 'bike-a', otherAccountRide.id, 10_000);

  const expiredAt = 10_000 + RIDE_TRASH_RETENTION_MS + RIDE_TRASH_REPLAY_GRACE_MS;
  assert.deepEqual(await sweepExpiredLocalSavedRides(persistence, accountA, expiredAt), [
    { motorcycleId: 'bike-a', clientRideId: deletedRide.id },
  ]);
  assert.deepEqual(await listLocalSavedRides(persistence, accountA, 'bike-a'), []);
  const otherAccountArchive = JSON.parse(
    (await persistence.getItem(ridePendingSaveKey(accountB, 'bike-a')))!,
  );
  assert.equal(otherAccountArchive.entries[0].clientRideId, otherAccountRide.id);

  const tombstoneKey = rideSavedTombstoneKey(accountA, 'bike-a');
  const tombstones = JSON.parse((await persistence.getItem(tombstoneKey))!);
  assert.equal(tombstones.entries[0].clientRideId, deletedRide.id);
  assert.equal('route' in tombstones.entries[0], false);
  assert.equal(JSON.stringify(tombstones).includes('46.6'), false);
  const accountTombstones = await listAccountSavedRideDeletionTombstones(persistence, accountA);
  const cacheAfterPrivacyScrub = withoutTombstonedSavedRides(
    [
      deletedRide,
      serverRide('different-ride', 'bike-a'),
      serverRide(deletedRide.id, 'bike-b'),
    ],
    accountTombstones,
  );
  assert.deepEqual(
    cacheAfterPrivacyScrub.map((ride) => `${ride.motorcycleId}/${ride.id}`),
    ['bike-a/different-ride', `bike-b/${deletedRide.id}`],
  );

  const outboxText = await persistence.getItem(rideCommandOutboxKey(accountA, 'bike-a'));
  assert.ok(outboxText);
  const outbox = JSON.parse(outboxText);
  const deletion = outbox.find((command: { command: string; clientRideId: string }) =>
    command.command === 'DELETE_SAVED' && command.clientRideId === deletedRide.id);
  assert.ok(deletion);
  assert.equal('ride' in deletion, false);
  assert.equal(JSON.stringify(deletion).includes('46.6'), false);
  await assert.rejects(
    adoptConfirmedSavedRide(persistence, accountA, 'bike-a', deletedRide),
    /ride-saved-deletion-tombstoned/,
  );
  assert.deepEqual(await listLocalSavedRides(persistence, accountA, 'bike-a'), []);
});
