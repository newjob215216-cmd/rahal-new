import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activeRideKey,
  createActiveRide,
  drainRideCommandOutbox,
  enqueueRideCommand,
  expireRideDiscard,
  finalizeActiveRide,
  ingestRidePoint,
  listRideTrash,
  moveExpiredDiscardToTrash,
  readActiveRide,
  requestAndEnqueueRideDiscard,
  restoreRideFromTrash,
  RIDE_TRASH_RETENTION_MS,
  rideCommandOutboxKey,
  rideTrashKey,
  type RidePersistence,
} from './activeRide.ts';

function createStore(values = new Map<string, string>(), failRemove?: string) {
  let failOnce = failRemove;
  const persistence: RidePersistence = {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async (key) => {
      if (failOnce === key) {
        failOnce = undefined;
        throw new Error('simulated interrupted cleanup');
      }
      values.delete(key);
    },
    getAllKeys: async () => [...values.keys()],
  };
  return { persistence, values };
}

async function prepareDiscard(persistence: RidePersistence, id = 'ride-trashed') {
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id });
  await ingestRidePoint(persistence, 'account-a', 'bike-a', {
    latitude: 40.7128, longitude: -74.006, accuracy: 5, timestamp: 2_000, speed: null,
  });
  await finalizeActiveRide(persistence, 'account-a', 'bike-a', 5_000);
  const discard = await requestAndEnqueueRideDiscard(persistence, 'account-a', 'bike-a', 6_000);
  assert.equal(discard.ride?.discardDeadlineAt, 16_000);
  assert.equal(discard.command?.command, 'DISCARD');
}

test('Ride Trash starts only after the 10-second Undo window and preserves the full route', async () => {
  const { persistence } = createStore();
  await prepareDiscard(persistence);

  assert.equal(await moveExpiredDiscardToTrash(persistence, 'account-a', 'bike-a', 15_999), null);
  const beforeExpiry = await readActiveRide(persistence, 'account-a', 'bike-a');
  assert.equal(beforeExpiry?.discardState, 'undo-window');
  assert.equal(beforeExpiry?.finalizedRide?.route.length, 1);

  const undoExpired = await expireRideDiscard(persistence, 'account-a', 'bike-a', 16_000);
  assert.equal(undoExpired?.discardState, 'discard-pending');
  assert.equal(undoExpired?.finalizedRide?.route.length, 1);
  const moved = await moveExpiredDiscardToTrash(persistence, 'account-a', 'bike-a', 16_000);

  assert.equal(moved?.clientRideId, 'ride-trashed');
  assert.equal(moved?.discardedAt, 16_000);
  assert.equal(moved?.expiresAt, 16_000 + RIDE_TRASH_RETENTION_MS);
  assert.equal(moved?.ride.route.length, 1);
  assert.deepEqual(moved?.ride.route[0], {
    latitude: 40.7128, longitude: -74.006, accuracy: 5, timestamp: 2_000,
  });
  assert.equal(await persistence.getItem(activeRideKey('account-a', 'bike-a')), null);
  assert.equal((await listRideTrash(persistence, 'account-a', 'bike-a', 20_000)).length, 1);
  assert.equal(await moveExpiredDiscardToTrash(persistence, 'account-a', 'bike-a', 20_000), null);
});

test('a failed active-journal removal can be retried without duplicating or losing Trash data', async () => {
  const values = new Map<string, string>();
  const activeKey = activeRideKey('account-a', 'bike-a');
  const { persistence } = createStore(values, activeKey);
  await prepareDiscard(persistence, 'ride-crash-recovery');
  await expireRideDiscard(persistence, 'account-a', 'bike-a', 16_000);

  await assert.rejects(
    moveExpiredDiscardToTrash(persistence, 'account-a', 'bike-a', 16_000),
    /simulated interrupted cleanup/,
  );
  const durable = JSON.parse(values.get(rideTrashKey('account-a', 'bike-a'))!);
  assert.equal(durable.entries.length, 1);
  assert.equal(durable.entries[0].ride.route.length, 1);

  const retried = await moveExpiredDiscardToTrash(persistence, 'account-a', 'bike-a', 16_001);
  assert.equal(retried?.clientRideId, 'ride-crash-recovery');
  assert.equal((await listRideTrash(persistence, 'account-a', 'bike-a', 20_000)).length, 1);
});

test('an offline Trash restore reuses the original ride ID and queues RESTORE behind DISCARD', async () => {
  const { persistence } = createStore();
  await prepareDiscard(persistence, 'ride-restored');
  await expireRideDiscard(persistence, 'account-a', 'bike-a', 16_000);
  await moveExpiredDiscardToTrash(persistence, 'account-a', 'bike-a', 16_000);

  const restored = await restoreRideFromTrash(persistence, 'account-a', 'bike-a', 'ride-restored', 30_000);
  assert.equal(restored.ride.id, 'ride-restored');
  assert.equal(restored.ride.status, 'stopped');
  assert.equal(restored.ride.discardState, 'none');
  assert.equal(restored.ride.finalizedRide?.route.length, 1);
  assert.equal(restored.command.command, 'RESTORE');
  assert.equal(restored.command.clientRideId, 'ride-restored');

  const repeated = await restoreRideFromTrash(persistence, 'account-a', 'bike-a', 'ride-restored', 31_000);
  assert.equal(repeated.command.operationId, restored.command.operationId);
  const outbox = JSON.parse((await persistence.getItem(rideCommandOutboxKey('account-a', 'bike-a')))!);
  assert.deepEqual(outbox.map((command: { command: string }) => command.command), ['DISCARD', 'RESTORE']);
  assert.equal(outbox[1].clientRideId, 'ride-restored');

  // A new START cannot replace this restored stopped journal.
  const attemptedStart = await createActiveRide(persistence, 'account-a', 'bike-a', {
    now: 32_000, id: 'ride-must-not-replace-restored',
  });
  assert.equal(attemptedStart.id, 'ride-restored');
  assert.equal(attemptedStart.finalizedRide?.route.length, 1);

  const sent: string[] = [];
  await drainRideCommandOutbox(persistence, 'account-a', 'bike-a', async (command) => {
    sent.push(`${command.command}:${command.clientRideId}`);
  });
  assert.deepEqual(sent, ['DISCARD:ride-restored', 'RESTORE:ride-restored']);

  // An explicit clientRideId keeps a replayable RESTORE request well-formed
  // even after another cleanup path removes the active journal.
  await persistence.removeItem(activeRideKey('account-a', 'bike-a'));
  const replayAfterCleanup = await enqueueRideCommand(
    persistence, 'account-a', 'bike-a', restored.command,
  );
  assert.equal(replayAfterCleanup.command, 'RESTORE');
  assert.equal(replayAfterCleanup.clientRideId, 'ride-restored');
});

test('Trash is scope-bound and expired route geometry is purged on list', async () => {
  const { persistence, values } = createStore();
  await prepareDiscard(persistence, 'ride-scope');
  await expireRideDiscard(persistence, 'account-a', 'bike-a', 16_000);
  await moveExpiredDiscardToTrash(persistence, 'account-a', 'bike-a', 16_000);

  assert.equal((await listRideTrash(persistence, 'account-b', 'bike-a', 20_000)).length, 0);
  assert.equal((await listRideTrash(persistence, 'account-a', 'bike-b', 20_000)).length, 0);
  await assert.rejects(listRideTrash(persistence, '', 'bike-a'), /ride-scope-required/);

  const expiredList = await listRideTrash(
    persistence,
    'account-a',
    'bike-a',
    16_000 + RIDE_TRASH_RETENTION_MS,
  );
  assert.equal(expiredList.length, 0);
  assert.equal(values.has(rideTrashKey('account-a', 'bike-a')), false);
});

test('Trash restore rejects an expired entry and a competing active ride', async () => {
  const { persistence } = createStore();
  await prepareDiscard(persistence, 'ride-restore-expiry');
  await expireRideDiscard(persistence, 'account-a', 'bike-a', 16_000);
  await moveExpiredDiscardToTrash(persistence, 'account-a', 'bike-a', 16_000);
  await assert.rejects(
    restoreRideFromTrash(
      persistence, 'account-a', 'bike-a', 'ride-restore-expiry',
      16_000 + RIDE_TRASH_RETENTION_MS,
    ),
    /ride-trash-expired-or-missing/,
  );

  await prepareDiscard(persistence, 'ride-restore-conflict');
  await expireRideDiscard(persistence, 'account-a', 'bike-a', 16_000);
  await moveExpiredDiscardToTrash(persistence, 'account-a', 'bike-a', 16_000);
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 20_000, id: 'competing-ride' });
  await assert.rejects(
    restoreRideFromTrash(persistence, 'account-a', 'bike-a', 'ride-restore-conflict', 21_000),
    /ride-active-conflict/,
  );
});