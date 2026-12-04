import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adoptConfirmedSavedRide,
  acknowledgePendingSavedRide,
  acknowledgeSavedRideTrashDelete,
  acknowledgeSavedRideTrashRestore,
  activeRideKey,
  archivePendingSavedRide,
  createActiveRide,
  drainRideCommandOutbox,
  enqueueRideCommand,
  finalizeActiveRide,
  ingestRidePoint,
  inspectRideUiReset,
  listLocalRideTrash,
  listLocalSavedRides,
  listLocalSavedRideTombstones,
  listPendingSavedRides,
  listSavedRideDeletionTombstones,
  markRideSavedPending,
  readActiveRide,
  readLocalSavedRide,
  readRideSavedPending,
  recoverLocalSavedRideCommands,
  recoverPendingSavedRideHandoff,
  rideCommandOutboxKey,
  ridePendingSaveKey,
  rideSavedTombstoneKey,
  restoreLocalSavedRide,
  retireConfirmedSavedRideCommand,
  type RidePersistence,
  sweepExpiredLocalSavedRides,
  trashLocalSavedRide,
} from './activeRide.ts';
import { cleanupAccountStorage } from './accountStorage.ts';
import { createRideActionCoordinator } from './rideActionCoordinator.ts';

function memoryStore(failRemove?: string) {
  const values = new Map<string, string>();
  let shouldFail = failRemove;
  const store: RidePersistence = {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async (key) => {
      if (shouldFail === key) {
        shouldFail = undefined;
        throw new Error('simulated interrupted removal');
      }
      values.delete(key);
    },
    getAllKeys: async () => [...values.keys()],
  };
  return { store, values };
}

const point = (timestamp: number) => ({
  latitude: 37.775, longitude: -122.418, accuracy: 4, timestamp, speed: null,
});

const serverRide = (id: string, motorcycleId = 'bike-a') => ({
  id,
  motorcycleId,
  startedAt: 1_000,
  endedAt: 6_000,
  durationSeconds: 5,
  distanceKm: 0.25,
  averageSpeedKmh: 180,
  route: [
    { latitude: 37.775, longitude: -122.418, accuracy: 4, timestamp: 2_000 },
    { latitude: 37.776, longitude: -122.419, accuracy: null, timestamp: 4_000 },
  ],
  startLocation: { latitude: 37.775, longitude: -122.418 },
  endLocation: { latitude: 37.776, longitude: -122.419 },
});

async function prepareSavedRide(
  store: RidePersistence,
  id: string,
  startedAt: number,
  saveOperationId = `save-${id}`,
  accountId = 'account-a',
  motorcycleId = 'bike-a',
) {
  await createActiveRide(store, accountId, motorcycleId, { id, now: startedAt });
  await ingestRidePoint(store, accountId, motorcycleId, point(startedAt + 1_000));
  const ride = await finalizeActiveRide(store, accountId, motorcycleId, startedAt + 5_000);
  assert.ok(ride);
  const saveCommand = await enqueueRideCommand(store, accountId, motorcycleId, {
    command: 'SAVE',
    clientRideId: id,
    operationId: saveOperationId,
    recordedAt: new Date(ride.endedAt).toISOString(),
    distanceKm: ride.distanceKm,
    durationSeconds: ride.durationSeconds,
    ride: {
      ...ride,
      startedAt: new Date(ride.startedAt).toISOString(),
      endedAt: new Date(ride.endedAt).toISOString(),
      route: ride.route.map((item) => ({
        ...item, timestamp: new Date(item.timestamp).toISOString(),
      })),
    },
  });
  await markRideSavedPending(store, accountId, motorcycleId, id);
  return { ride, saveCommand };
}

test('multiple completed Saves archive independently and exact acknowledgements preserve the next live Ride', async () => {
  const { store } = memoryStore();
  const first = await prepareSavedRide(store, 'saved-a', 1_000);
  const archivedA = await archivePendingSavedRide(
    store, 'account-a', 'bike-a', 'saved-a', first.saveCommand.operationId,
  );
  assert.deepEqual(archivedA.ride, first.ride);
  assert.equal(await readActiveRide(store, 'account-a', 'bike-a'), null);

  const second = await prepareSavedRide(store, 'saved-b', 10_000);
  const archivedB = await archivePendingSavedRide(
    store, 'account-a', 'bike-a', 'saved-b', second.saveCommand.operationId,
  );
  assert.deepEqual(archivedB.ride, second.ride);
  assert.deepEqual((await listPendingSavedRides(store, 'account-a', 'bike-a'))
    .map((entry) => entry.clientRideId), ['saved-a', 'saved-b']);

  await createActiveRide(store, 'account-a', 'bike-a', { id: 'live-c', now: 20_000 });
  await markRideSavedPending(store, 'account-a', 'bike-a', 'live-c');
  assert.equal(await acknowledgePendingSavedRide(
    store, 'account-a', 'bike-a', 'saved-a', 'wrong-operation', 'SAVED',
  ), false);
  assert.equal(await acknowledgePendingSavedRide(
    store, 'account-a', 'bike-a', 'saved-a', first.saveCommand.operationId, 'SAVED',
  ), true);
  const acknowledged = await listPendingSavedRides(store, 'account-a', 'bike-a');
  assert.deepEqual(acknowledged.map((entry) => entry.clientRideId), ['saved-a', 'saved-b']);
  assert.equal(acknowledged[0].syncStatus, 'synced');
  assert.equal(acknowledged[0].state, 'confirmed');
  assert.equal((await listLocalSavedRides(store, 'account-a', 'bike-a')).length, 2);
  assert.equal((await readActiveRide(store, 'account-a', 'bike-a'))?.id, 'live-c');
  assert.equal(await readRideSavedPending(store, 'account-a', 'bike-a'), 'live-c');
});

test('server-confirmed Saved Rides remain readable offline and isolated by account', async () => {
  const { store } = memoryStore();
  const { ride, saveCommand } = await prepareSavedRide(store, 'local-canonical', 1_000);
  await archivePendingSavedRide(store, 'account-a', 'bike-a', 'local-canonical', saveCommand.operationId);
  assert.equal(await acknowledgePendingSavedRide(
    store, 'account-a', 'bike-a', 'local-canonical', saveCommand.operationId, 'SAVED',
  ), true);

  const local = await readLocalSavedRide(store, 'account-a', 'bike-a', 'local-canonical');
  assert.equal(local?.syncStatus, 'synced');
  assert.deepEqual(local?.ride, ride);
  await cleanupAccountStorage(store, 'account-a', async () => undefined);
  assert.deepEqual((await readLocalSavedRide(store, 'account-a', 'bike-a', 'local-canonical'))?.ride, ride);
  assert.equal(await readLocalSavedRide(store, 'account-b', 'bike-a', 'local-canonical'), null);
  assert.deepEqual((await listLocalSavedRides(store, 'account-a', 'bike-a'))
    .map((entry) => entry.clientRideId), ['local-canonical']);
});

test('legacy server Saved Ride adoption is confirmed, route-complete, idempotent, and creates no SAVE command', async () => {
  const { store, values } = memoryStore();
  const incoming = serverRide('legacy-server-ride');
  const adopted = await adoptConfirmedSavedRide(store, 'account-a', 'bike-a', incoming);
  assert.equal(adopted.origin, 'server-adopted');
  assert.equal(adopted.state, 'confirmed');
  assert.equal(adopted.syncStatus, 'synced');
  assert.equal(adopted.localState, 'saved');
  assert.deepEqual(adopted.ride, incoming);
  assert.deepEqual((await listLocalSavedRides(store, 'account-a', 'bike-a'))
    .map((entry) => entry.clientRideId), ['legacy-server-ride']);
  assert.equal(await store.getItem(rideCommandOutboxKey('account-a', 'bike-a')), null);

  const before = values.get(ridePendingSaveKey('account-a', 'bike-a'));
  const repeated = await adoptConfirmedSavedRide(store, 'account-a', 'bike-a', incoming);
  assert.deepEqual(repeated, adopted);
  assert.equal(values.get(ridePendingSaveKey('account-a', 'bike-a')), before);
  assert.equal(await store.getItem(rideCommandOutboxKey('account-a', 'bike-a')), null);
});

test('server adoption normalizes complete ISO-timestamped route data from the Garage cache', async () => {
  const { store } = memoryStore();
  const source = serverRide('legacy-iso-ride');
  const incoming = {
    ...source,
    startedAt: new Date(source.startedAt).toISOString(),
    endedAt: new Date(source.endedAt).toISOString(),
    durationSeconds: '5',
    distanceKm: '0.25',
    averageSpeedKmh: '180',
    route: source.route.map((point) => ({
      ...point,
      latitude: String(point.latitude),
      longitude: String(point.longitude),
      timestamp: new Date(point.timestamp).toISOString(),
    })),
  } as unknown as ReturnType<typeof serverRide>;
  const adopted = await adoptConfirmedSavedRide(store, 'account-a', 'bike-a', incoming);
  assert.equal(adopted.ride.startedAt, source.startedAt);
  assert.equal(adopted.ride.distanceKm, source.distanceKm);
  assert.equal(adopted.ride.route[0].latitude, source.route[0].latitude);
  assert.equal(adopted.ride.route[0].timestamp, source.route[0].timestamp);
});

test('server adoption validates bike and complete Ride data and preserves pending or trashed local records', async () => {
  const { store } = memoryStore();
  await assert.rejects(
    adoptConfirmedSavedRide(store, 'account-a', 'bike-a', serverRide('wrong-bike', 'bike-b')),
    /ride-saved-adoption-scope-mismatch/,
  );
  await assert.rejects(
    adoptConfirmedSavedRide(store, 'account-a', 'bike-a', {
      ...serverRide('invalid-route'),
      route: [{ latitude: Number.NaN, longitude: -122.418, accuracy: 4, timestamp: 2_000 }],
    }),
    /ride-saved-adoption-data-invalid/,
  );

  const pending = await prepareSavedRide(store, 'local-pending', 10_000);
  await archivePendingSavedRide(store, 'account-a', 'bike-a', 'local-pending', pending.saveCommand.operationId);
  const originalPending = await readLocalSavedRide(store, 'account-a', 'bike-a', 'local-pending');
  const pendingAdoption = await adoptConfirmedSavedRide(store, 'account-a', 'bike-a', {
    ...serverRide('local-pending'),
    distanceKm: 999,
  });
  assert.deepEqual(pendingAdoption, originalPending);
  assert.equal(pendingAdoption.state, 'pending');

  const trashed = await prepareSavedRide(store, 'local-trashed', 30_000);
  await archivePendingSavedRide(store, 'account-a', 'bike-a', 'local-trashed', trashed.saveCommand.operationId);
  const trash = await trashLocalSavedRide(store, 'account-a', 'bike-a', 'local-trashed', 40_000);
  const trashedBefore = await readLocalSavedRide(store, 'account-a', 'bike-a', 'local-trashed');
  // It is intentionally absent from the Saved projection while in Trash.
  assert.equal(trashedBefore, null);
  const trashAdoption = await adoptConfirmedSavedRide(store, 'account-a', 'bike-a', {
    ...serverRide('local-trashed'),
    distanceKm: 999,
  });
  assert.equal(trashAdoption.localState, 'trashed');
  assert.equal(trashAdoption.syncStatus, 'pending');
  assert.equal(trashAdoption.deleteOperationId, trash.deleteOperationId);
  assert.equal(trashAdoption.ride.distanceKm, trashed.ride.distanceKm);
});

test('server adoption is partitioned by account and motorcycle', async () => {
  const { store } = memoryStore();
  const pending = await prepareSavedRide(store, 'scoped-adoption', 1_000);
  await archivePendingSavedRide(store, 'account-a', 'bike-a', 'scoped-adoption', pending.saveCommand.operationId);
  const adopted = await adoptConfirmedSavedRide(store, 'account-b', 'bike-a', serverRide('scoped-adoption'));
  assert.equal(adopted.accountId, 'account-b');
  assert.equal(adopted.syncStatus, 'synced');
  assert.equal((await readLocalSavedRide(store, 'account-a', 'bike-a', 'scoped-adoption'))?.syncStatus, 'pending');
  assert.equal((await readLocalSavedRide(store, 'account-b', 'bike-a', 'scoped-adoption'))?.syncStatus, 'synced');
  assert.equal(await store.getItem(rideCommandOutboxKey('account-b', 'bike-a')), null);
  await assert.rejects(
    adoptConfirmedSavedRide(store, 'account-b', 'bike-b', serverRide('wrong-motorcycle', 'bike-a')),
    /ride-saved-adoption-scope-mismatch/,
  );
});

test('saved Ride Trash restores the same local record and queues stable FIFO commands', async () => {
  const { store } = memoryStore();
  const { ride, saveCommand } = await prepareSavedRide(store, 'saved-trash', 1_000);
  await archivePendingSavedRide(store, 'account-a', 'bike-a', 'saved-trash', saveCommand.operationId);
  const deletedAt = ride.endedAt + 1_000;
  const trash = await trashLocalSavedRide(store, 'account-a', 'bike-a', 'saved-trash', deletedAt);
  assert.equal(trash.kind, 'saved');
  assert.equal(trash.ride.id, ride.id);
  assert.deepEqual(await listLocalSavedRides(store, 'account-a', 'bike-a'), []);
  assert.equal((await listLocalRideTrash(store, 'account-a', 'bike-a', deletedAt))[0]?.kind, 'saved');

  const restored = await restoreLocalSavedRide(
    store, 'account-a', 'bike-a', 'saved-trash', deletedAt + 1_000,
  );
  assert.equal(restored.ride.clientRideId, 'saved-trash');
  assert.deepEqual(restored.ride.ride, ride);
  assert.deepEqual((await listLocalSavedRides(store, 'account-a', 'bike-a'))
    .map((entry) => entry.clientRideId), ['saved-trash']);
  assert.deepEqual(await listLocalRideTrash(store, 'account-a', 'bike-a', deletedAt + 1_000), []);
  assert.equal(await acknowledgeSavedRideTrashDelete(
    store, 'account-a', 'bike-a', 'saved-trash', trash.deleteOperationId,
  ), true);
  assert.equal(await acknowledgeSavedRideTrashRestore(
    store, 'account-a', 'bike-a', 'saved-trash', restored.command.operationId,
  ), true);
  assert.equal((await listPendingSavedRides(store, 'account-a', 'bike-a'))[0].localState, 'saved');
});

test('persisted saved-Ride Trash intent repairs a crash before outbox placement', async () => {
  const base = memoryStore();
  const outboxKey = rideCommandOutboxKey('account-a', 'bike-a');
  let failOutboxWrite = false;
  const store: RidePersistence = {
    ...base.store,
    setItem: async (key, value) => {
      if (failOutboxWrite && key === outboxKey) {
        failOutboxWrite = false;
        throw new Error('simulated interrupted outbox write');
      }
      await base.store.setItem(key, value);
    },
  };
  const { saveCommand } = await prepareSavedRide(store, 'trash-crash', 1_000);
  await archivePendingSavedRide(store, 'account-a', 'bike-a', 'trash-crash', saveCommand.operationId);
  failOutboxWrite = true;
  await assert.rejects(
    trashLocalSavedRide(store, 'account-a', 'bike-a', 'trash-crash', 10_000),
    /simulated interrupted outbox write/,
  );
  const persisted = (await listPendingSavedRides(store, 'account-a', 'bike-a'))[0];
  assert.equal(persisted.localState, 'trashed');
  const trash = await listLocalRideTrash(store, 'account-a', 'bike-a', 10_000);
  assert.equal(trash[0]?.clientRideId, 'trash-crash');
  const outbox = JSON.parse((await store.getItem(outboxKey))!);
  assert.equal(outbox.some((item: { operationId: string }) =>
    item.operationId === persisted.deleteOperationId), true);
});

test('saved Ride route and queued SAVE are purged only after retention plus replay grace', async () => {
  const { store } = memoryStore();
  const { saveCommand } = await prepareSavedRide(store, 'expired-saved-trash', 1_000);
  await archivePendingSavedRide(
    store, 'account-a', 'bike-a', 'expired-saved-trash', saveCommand.operationId,
  );
  const deletedAt = 10_000;
  const deleted = await trashLocalSavedRide(
    store, 'account-a', 'bike-a', 'expired-saved-trash', deletedAt,
  );
  const beforeGrace = deleted.expiresAt + 7 * 24 * 60 * 60 * 1000 - 1;
  assert.equal((await listLocalRideTrash(store, 'account-a', 'bike-a', beforeGrace)).length, 0);
  assert.equal((await listPendingSavedRides(store, 'account-a', 'bike-a')).length, 1);

  const afterGrace = deleted.expiresAt + 7 * 24 * 60 * 60 * 1000;
  assert.deepEqual(await listLocalRideTrash(store, 'account-a', 'bike-a', afterGrace), []);
  assert.deepEqual(await listPendingSavedRides(store, 'account-a', 'bike-a'), []);
  const remaining = await store.getItem(rideCommandOutboxKey('account-a', 'bike-a'));
  assert.ok(remaining);
  const commands = JSON.parse(remaining);
  assert.equal(commands.some((item: { command: string }) => item.command === 'SAVE'), false);
  assert.equal(commands.some((item: { command: string }) => item.command === 'DELETE_SAVED'), true);
  const tombstoneRaw = await store.getItem(rideSavedTombstoneKey('account-a', 'bike-a'));
  assert.ok(tombstoneRaw);
  const tombstones = JSON.parse(tombstoneRaw);
  assert.deepEqual(tombstones.entries.map((entry: { clientRideId: string }) => entry.clientRideId), [
    'expired-saved-trash',
  ]);
  assert.equal('ride' in tombstones.entries[0], false);
});

test('account-scoped day-15 sweep purges routes offline but retains delete tombstones and commands', async () => {
  const { store } = memoryStore();
  const now = Date.now();
  const oldDeletedAt = now - 15 * 24 * 60 * 60 * 1000;
  const a = await prepareSavedRide(store, 'offline-expired-a', oldDeletedAt - 10_000, undefined, 'account-a', 'bike-a');
  await archivePendingSavedRide(store, 'account-a', 'bike-a', 'offline-expired-a', a.saveCommand.operationId);
  await trashLocalSavedRide(store, 'account-a', 'bike-a', 'offline-expired-a', oldDeletedAt);
  const b = await prepareSavedRide(store, 'offline-expired-b', oldDeletedAt - 10_000, undefined, 'account-a', 'bike-b');
  await archivePendingSavedRide(store, 'account-a', 'bike-b', 'offline-expired-b', b.saveCommand.operationId);
  await trashLocalSavedRide(store, 'account-a', 'bike-b', 'offline-expired-b', oldDeletedAt);

  const expired = await sweepExpiredLocalSavedRides(store, 'account-a', now);
  assert.deepEqual(expired.sort((left, right) => left.motorcycleId.localeCompare(right.motorcycleId)), [
    { motorcycleId: 'bike-a', clientRideId: 'offline-expired-a' },
    { motorcycleId: 'bike-b', clientRideId: 'offline-expired-b' },
  ]);
  assert.deepEqual(await listPendingSavedRides(store, 'account-a', 'bike-a'), []);
  assert.deepEqual(await listPendingSavedRides(store, 'account-a', 'bike-b'), []);
  for (const motorcycleId of ['bike-a', 'bike-b']) {
    const raw = await store.getItem(rideSavedTombstoneKey('account-a', motorcycleId));
    assert.ok(raw);
    const bucket = JSON.parse(raw);
    assert.equal(bucket.entries.length, 1);
    assert.equal(bucket.entries[0].ride, undefined);
    assert.equal(bucket.entries[0].route, undefined);
    const outbox = JSON.parse((await store.getItem(rideCommandOutboxKey('account-a', motorcycleId)))!);
    assert.equal(outbox.some((item: { command: string }) => item.command === 'SAVE'), false);
    assert.equal(outbox.some((item: { command: string }) => item.command === 'DELETE_SAVED'), true);
  }
  const unresolved = await listSavedRideDeletionTombstones(store, 'account-a', 'bike-a');
  assert.equal(unresolved[0].saveResolution, 'unresolved');
  assert.equal(unresolved[0].saveOperationId, a.saveCommand.operationId);
  const localTombstones = await listLocalSavedRideTombstones(store, 'account-a', 'bike-a');
  assert.deepEqual(localTombstones.map((tombstone) => tombstone.clientRideId), ['offline-expired-a']);
  assert.equal('ride' in localTombstones[0], false);
  assert.equal('route' in localTombstones[0], false);
  assert.deepEqual(await listLocalSavedRideTombstones(store, 'account-b', 'bike-a'), []);
  assert.deepEqual(await listLocalSavedRideTombstones(store, 'account-a', 'bike-c'), []);
  const pendingDelete = JSON.parse((await store.getItem(rideCommandOutboxKey('account-a', 'bike-a')))!);
  assert.deepEqual(pendingDelete.map((item: { command: string }) => item.command), ['DELETE_SAVED']);
  assert.equal(pendingDelete[0].ride, undefined);
  await assert.rejects(
    drainRideCommandOutbox(store, 'account-a', 'bike-a', async () => {
      throw new Error('server-delete-not-confirmed');
    }),
    /server-delete-not-confirmed/,
  );
  assert.equal((await listSavedRideDeletionTombstones(store, 'account-a', 'bike-a'))[0].saveResolution,
    'unresolved');
  assert.deepEqual(JSON.parse((await store.getItem(rideCommandOutboxKey('account-a', 'bike-a')))!),
    pendingDelete);
  await assert.rejects(
    adoptConfirmedSavedRide(store, 'account-a', 'bike-a', serverRide('offline-expired-a')),
    /ride-saved-deletion-tombstoned/,
  );
  assert.equal(
    (await adoptConfirmedSavedRide(store, 'account-b', 'bike-a', serverRide('offline-expired-a'))).accountId,
    'account-b',
  );
  assert.equal(
    (await adoptConfirmedSavedRide(store, 'account-a', 'bike-c',
      serverRide('offline-expired-a', 'bike-c'))).motorcycleId,
    'bike-c',
  );
  await drainRideCommandOutbox(store, 'account-a', 'bike-a', async (command) => {
    assert.equal(command.command, 'DELETE_SAVED');
    // This acknowledgement represents the server's idempotent response for an
    // absent-or-deleted clientRideId. The local layer never invents it.
    return { state: 'DELETED' };
  });
  assert.equal(await acknowledgeSavedRideTrashDelete(
    store, 'account-a', 'bike-a', 'offline-expired-a',
    JSON.parse((await store.getItem(rideSavedTombstoneKey('account-a', 'bike-a')))!).entries[0].deleteOperationId,
  ), true);
  await recoverLocalSavedRideCommands(store, 'account-a', 'bike-a');
  assert.equal(await store.getItem(rideCommandOutboxKey('account-a', 'bike-a')), null);
  const confirmedTombstone = JSON.parse((await store.getItem(
    rideSavedTombstoneKey('account-a', 'bike-a'),
  ))!).entries[0];
  assert.equal(confirmedTombstone.serverDeleted, true);
});

test('archive copy survives a crash before live-journal removal and recovery is idempotent', async () => {
  const { store, values } = memoryStore(activeRideKey('account-a', 'bike-a'));
  const { saveCommand, ride } = await prepareSavedRide(store, 'crash-save', 1_000);
  await assert.rejects(
    archivePendingSavedRide(store, 'account-a', 'bike-a', 'crash-save', saveCommand.operationId),
    /simulated interrupted removal/,
  );
  const copied = JSON.parse(values.get(ridePendingSaveKey('account-a', 'bike-a'))!);
  assert.equal(copied.entries[0].ride.route.length, ride.route.length);
  const recovered = await recoverPendingSavedRideHandoff(store, 'account-a', 'bike-a');
  assert.equal(recovered?.clientRideId, 'crash-save');
  assert.equal(await readActiveRide(store, 'account-a', 'bike-a'), null);
  assert.equal((await listPendingSavedRides(store, 'account-a', 'bike-a')).length, 1);
});

test('outbox drain leaves a queued SAVE untouched while its archive write is delayed', async () => {
  const values = new Map<string, string>();
  const archiveKey = ridePendingSaveKey('account-a', 'bike-a');
  let delayArchiveWrite = false;
  let releaseArchiveWrite!: () => void;
  let archiveWriteStarted!: () => void;
  const archiveStarted = new Promise<void>((resolve) => { archiveWriteStarted = resolve; });
  const archiveRelease = new Promise<void>((resolve) => { releaseArchiveWrite = resolve; });
  const store: RidePersistence = {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => {
      if (key === archiveKey && delayArchiveWrite) {
        delayArchiveWrite = false;
        archiveWriteStarted();
        await archiveRelease;
      }
      values.set(key, value);
    },
    removeItem: async (key) => { values.delete(key); },
    getAllKeys: async () => [...values.keys()],
  };
  const { saveCommand } = await prepareSavedRide(store, 'delayed-archive', 1_000);
  delayArchiveWrite = true;
  const archivePromise = archivePendingSavedRide(
    store, 'account-a', 'bike-a', 'delayed-archive', saveCommand.operationId,
  );
  await archiveStarted;
  const delivered: string[] = [];
  await assert.rejects(
    drainRideCommandOutbox(store, 'account-a', 'bike-a', async (command) => {
      delivered.push(command.operationId);
    }),
    /ride-save-archive-required/,
  );
  assert.deepEqual(delivered, []);
  assert.equal(JSON.parse(values.get(rideCommandOutboxKey('account-a', 'bike-a'))!)[0].operationId,
    saveCommand.operationId);

  releaseArchiveWrite();
  await archivePromise;
  const deliveredAfterArchive: string[] = [];
  await drainRideCommandOutbox(store, 'account-a', 'bike-a', async (command) => {
    deliveredAfterArchive.push(command.operationId);
  });
  assert.deepEqual(deliveredAfterArchive, [saveCommand.operationId]);
});

test('owner-confirmed SAVE retirement removes only the exact lost-response command', async () => {
  const { store } = memoryStore();
  const { saveCommand } = await prepareSavedRide(store, 'lost-response', 1_000);
  await archivePendingSavedRide(
    store, 'account-a', 'bike-a', 'lost-response', saveCommand.operationId,
  );
  let releaseDelivery!: () => void;
  let signalDelivery!: () => void;
  const deliveryStarted = new Promise<void>((resolve) => { signalDelivery = resolve; });
  const deliveryRelease = new Promise<void>((resolve) => { releaseDelivery = resolve; });
  const drainPromise = drainRideCommandOutbox(store, 'account-a', 'bike-a', async () => {
    signalDelivery();
    await deliveryRelease;
    throw new Error('response lost after server commit');
  });
  await deliveryStarted;
  const retirementPromise = retireConfirmedSavedRideCommand(
    store, 'account-a', 'bike-a', 'lost-response', saveCommand.operationId,
  );
  assert.equal(await acknowledgePendingSavedRide(
    store, 'account-a', 'bike-a', 'lost-response', saveCommand.operationId, 'SAVED',
  ), true);
  releaseDelivery();
  await assert.rejects(drainPromise, /response lost after server commit/);
  assert.equal(await retirementPromise, true);
  await enqueueRideCommand(store, 'account-a', 'bike-a', {
    command: 'SAVE',
    clientRideId: 'lost-response',
    operationId: 'same-ride-different-save',
    recordedAt: '2025-01-01T00:00:00.000Z',
    ride: { id: 'lost-response' },
  });
  await enqueueRideCommand(store, 'account-a', 'bike-a', {
    command: 'PAUSE',
    clientRideId: 'later-ride',
    operationId: 'later-command',
  });

  // The owner-scoped GET retired the exact lost-response command even though
  // the archive had already been acknowledged independently.
  const remaining = JSON.parse((await store.getItem(rideCommandOutboxKey('account-a', 'bike-a')))!);
  assert.deepEqual(remaining.map((command: { operationId: string }) => command.operationId), [
    'same-ride-different-save', 'later-command',
  ]);
});

test('a legacy marker adopts only its exact durable SAVE command', async () => {
  const { store } = memoryStore();
  const { saveCommand, ride } = await prepareSavedRide(store, 'legacy-save', 1_000);
  const recovered = await recoverPendingSavedRideHandoff(store, 'account-a', 'bike-a');
  assert.equal(recovered?.saveOperationId, saveCommand.operationId);
  assert.equal(recovered?.ride.route.length, ride.route.length);
  assert.equal(await readActiveRide(store, 'account-a', 'bike-a'), null);
  assert.deepEqual(await recoverPendingSavedRideHandoff(store, 'account-a', 'bike-a'), null);
  assert.equal((await inspectRideUiReset(store, 'account-a', 'bike-a')).canStart, true);
  const coordinator = createRideActionCoordinator({
    store,
    resolveScope: () => ({ accountId: 'account-a', motorcycleId: 'bike-a' }),
    startTracking: async () => {},
    stopTracking: async () => {},
  });
  const nextRide = await coordinator.execute({
    action: 'START',
    scope: { accountId: 'account-a', motorcycleId: 'bike-a' },
    operationId: 'next-ride-after-legacy-save',
  });
  assert.equal(nextRide.ride?.status, 'riding');
  assert.notEqual(nextRide.ride?.id, ride.id);
  assert.equal((await listLocalSavedRides(store, 'account-a', 'bike-a')).length, 1);

  const missingStore = memoryStore().store;
  await createActiveRide(missingStore, 'account-a', 'bike-a', { id: 'no-save', now: 20_000 });
  await finalizeActiveRide(missingStore, 'account-a', 'bike-a', 21_000);
  await markRideSavedPending(missingStore, 'account-a', 'bike-a', 'no-save');
  const missing = await recoverPendingSavedRideHandoff(missingStore, 'account-a', 'bike-a');
  assert.equal(missing && 'handoffStatus' in missing
    ? missing.handoffStatus : null, 'server-reconciliation-required');
  assert.equal((await readActiveRide(missingStore, 'account-a', 'bike-a'))?.id, 'no-save');
});

test('legacy SAVE already dequeued requests server reconciliation and retains its finalized route', async () => {
  const { store } = memoryStore();
  const { ride } = await prepareSavedRide(store, 'legacy-dequeued', 1_000);
  await store.removeItem(rideCommandOutboxKey('account-a', 'bike-a'));

  const status = await recoverPendingSavedRideHandoff(store, 'account-a', 'bike-a');
  assert.equal(status && 'handoffStatus' in status
    ? status.handoffStatus : null, 'server-reconciliation-required');
  assert.equal(status?.clientRideId, 'legacy-dequeued');
  assert.deepEqual(status?.ride, ride);
  assert.deepEqual((await readActiveRide(store, 'account-a', 'bike-a'))?.finalizedRide, ride);
  assert.equal(await readRideSavedPending(store, 'account-a', 'bike-a'), 'legacy-dequeued');
});

test('pending archive Start inspection is safe, while corruption and unrelated commands fail closed', async () => {
  const { store, values } = memoryStore();
  const { saveCommand } = await prepareSavedRide(store, 'saved-a', 1_000);
  await archivePendingSavedRide(store, 'account-a', 'bike-a', 'saved-a', saveCommand.operationId);
  const snapshot = await inspectRideUiReset(store, 'account-a', 'bike-a');
  assert.equal(snapshot.pendingWorkIsOnlyArchivedSaves, true);
  assert.equal(snapshot.hasBlockingPendingWork, false);
  assert.equal(snapshot.canStart, true);
  assert.equal(snapshot.pendingSavedRides[0].clientRideId, 'saved-a');

  await enqueueRideCommand(store, 'account-a', 'bike-a', {
    command: 'DISCARD', clientRideId: 'unrelated-ride', operationId: 'discard-unrelated',
  });
  const blocked = await inspectRideUiReset(store, 'account-a', 'bike-a');
  assert.equal(blocked.canStart, false);
  assert.equal(blocked.hasBlockingPendingWork, true);

  values.set(ridePendingSaveKey('account-b', 'bike-a'), '{bad');
  await assert.rejects(inspectRideUiReset(store, 'account-b', 'bike-a'), /ride-pending-saves-corrupted/);
});

test('unreadable Save archives are not overwritten or acknowledged', async () => {
  const { store, values } = memoryStore();
  const key = ridePendingSaveKey('account-a', 'bike-a');
  values.set(key, '{broken');
  await assert.rejects(listPendingSavedRides(store, 'account-a', 'bike-a'), /ride-pending-saves-corrupted/);
  await assert.rejects(
    acknowledgePendingSavedRide(store, 'account-a', 'bike-a', 'ride-a', 'save-a', 'SAVED'),
    /ride-pending-saves-corrupted/,
  );
});

test('pending Saves remain account-scoped and survive logout cleanup', async () => {
  const { store, values } = memoryStore();
  const { saveCommand } = await prepareSavedRide(store, 'private-save', 1_000);
  await archivePendingSavedRide(store, 'account-a', 'bike-a', 'private-save', saveCommand.operationId);
  await cleanupAccountStorage(store, 'account-a', async () => undefined);
  assert.equal(values.has(ridePendingSaveKey('account-a', 'bike-a')), true);
  assert.equal(await listPendingSavedRides(store, 'account-b', 'bike-a').then((items) => items.length), 0);
  assert.equal(values.has(rideCommandOutboxKey('account-a', 'bike-a')), true);
});

test('GPS points older than Ride start are rejected but the exact start boundary is accepted', async () => {
  const { store } = memoryStore();
  await createActiveRide(store, 'account-a', 'bike-a', { id: 'boundary-ride', now: 5_000 });
  const stale = await ingestRidePoint(store, 'account-a', 'bike-a', point(4_999));
  assert.equal(stale.accepted, false);
  assert.equal(stale.reason, 'before-ride-start');
  assert.equal(stale.ride?.route.length, 0);
  const boundary = await ingestRidePoint(store, 'account-a', 'bike-a', point(5_000));
  assert.equal(boundary.accepted, true);
  assert.equal(boundary.ride?.route.length, 1);
});
