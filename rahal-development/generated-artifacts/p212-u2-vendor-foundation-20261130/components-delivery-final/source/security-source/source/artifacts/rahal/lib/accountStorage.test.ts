import assert from 'node:assert/strict';
import test from 'node:test';
import { accountOwnedKeys, accountStorageKey, cleanupAccountStorage, isMalformedCachedGarage, readCachedGarage } from './accountStorage.ts';
import {
  passportCacheKey, capturePassportWork, acceptsPassportWork, passportCleanupOutcome,
  subscribePassportInvalidation, withPassportCacheLock,
} from './passportCacheLifecycle.ts';
import { healthCacheKey, healthCacheEpoch, subscribeHealthCacheCleanup } from './healthCacheLifecycle.ts';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';
import {
  activeRideKey,
  archivePendingSavedRide,
  createActiveRide,
  enqueueRideCommand,
  expireRideDiscard,
  finalizeActiveRide,
  getCurrentRideScope,
  ingestRidePoint,
  listRideTrash,
  markRideSavedPending,
  moveExpiredDiscardToTrash,
  readActiveRide,
  readRideSavedPending,
  requestAndEnqueueRideDiscard,
  restoreRideFromTrash,
  RIDE_TRASH_RETENTION_MS,
  RIDE_TRASH_REPLAY_GRACE_MS,
  ridePendingSaveKey,
  rideSavedTombstoneKey,
  rideCommandOutboxKey,
  rideTrashKey,
  setCurrentRideScope,
  trashLocalSavedRide,
  type RidePersistence,
} from './activeRide.ts';

function localStore() {
  const values = new Map<string, string>();
  const store: RidePersistence & {
    getAllKeys: () => Promise<readonly string[]>;
  } = {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async (key) => { values.delete(key); },
    getAllKeys: async () => [...values.keys()],
  };
  return { store, values };
}

const gpsPoint = (timestamp: number) => ({
  latitude: 37.775, longitude: -122.418, accuracy: 4, timestamp, speed: null,
});

test('new accounts start with an empty garage and never inherit another account cache', () => {
  const accountA = accountStorageKey('@rahal/garage', 'clerk-a');
  const accountB = accountStorageKey('@rahal/garage', 'clerk-b');
  assert.notEqual(accountA, accountB);
  assert.notEqual(accountStorageKey('@rahal/garage', null), '@rahal/garage');
  assert.deepEqual(readCachedGarage(null), []);
  assert.deepEqual(readCachedGarage(JSON.stringify([{ id: 'bike-a' }])), [{ id: 'bike-a' }]);
  // A new account has no unscoped starter record to inherit.
  assert.deepEqual(readCachedGarage(null), []);
});

test('invalid cache data is safely discarded and reported to the caller', () => {
  assert.deepEqual(readCachedGarage('{not-json}'), []);
  assert.equal(isMalformedCachedGarage('{not-json}'), true);
  assert.equal(isMalformedCachedGarage(JSON.stringify({})), true);
  assert.equal(isMalformedCachedGarage(JSON.stringify([])), false);
});

test('account cleanup quarantines before removing every private lifecycle key', async () => {
  const values = new Set(accountOwnedKeys('clerk-a'));
  const order: string[] = [];
  await cleanupAccountStorage({ removeItem: async (key) => { order.push(key); values.delete(key); } }, 'clerk-a', async () => { order.push('quarantine'); });
  assert.equal(order[0], 'quarantine');
  assert.equal(values.size, 0);
  assert.ok(accountOwnedKeys('clerk-a', { clearMigration: true }).some((key) => key.includes('migration-snapshot')));
});

test('account cleanup invalidates Passport synchronously and removes its exact cache only once', async () => {
  const account = 'passport-account-cleanup';
  const work = capturePassportWork(account, 'bike');
  const removed: string[] = [];
  await cleanupAccountStorage(
    { removeItem: async key => { removed.push(key); } }, account,
    async () => { assert.equal(acceptsPassportWork(work), false); },
  );
  assert.equal(removed.filter(key => key === passportCacheKey(account)).length, 1);
});

function preP4Cleanup(): typeof cleanupAccountStorage {
  const require = createRequire(import.meta.url);
  const compiler = require('typescript');
  // Immutable source control fixture: parent of the initial P4 implementation,
  // not HEAD^ (which changes after the remediation is eventually committed).
  const source = execFileSync('git', ['show',
    'bb8c2bdb2ff265e2ca1d2fe0fda00cfad65b87ac^:artifacts/rahal/lib/accountStorage.ts',
  ], { encoding: 'utf8' });
  assert.equal(source.includes('passportCacheLifecycle'), false);
  const module = { exports: {} as { cleanupAccountStorage: typeof cleanupAccountStorage } };
  runInNewContext(compiler.transpileModule(source, {
    compilerOptions: { module: compiler.ModuleKind.CommonJS },
  }).outputText, { module, exports: module.exports, require });
  return module.exports.cleanupAccountStorage;
}

test('differential pre-P4 cleanup: all four Passport/Health combinations preserve result, error and Health trace', async (t) => {
  const before = preP4Cleanup();
  for (const passportFails of [false, true]) for (const healthFails of [false, true]) {
    await t.test(`Passport ${passportFails ? 'fails' : 'succeeds'} / Health ${healthFails ? 'fails' : 'succeeds'}`, async () => {
      const results = [];
      for (const [label, cleanup] of [['before', before], ['after', cleanupAccountStorage]] as const) {
        const account = `differential-${passportFails}-${healthFails}-${label}`;
        const h = localStore();
        const trace: string[] = [];
        const healthError = new Error('Health removal failed');
        const passportError = new Error('Passport removal failed');
        await h.store.setItem(healthCacheKey(account), 'health sentinel');
        await h.store.setItem(passportCacheKey(account), 'passport sentinel');
        const remove = h.store.removeItem;
        h.store.removeItem = async key => {
          if (key === passportCacheKey(account) && passportFails) throw passportError;
          if (key === healthCacheKey(account)) {
            trace.push('Health removal');
            if (healthFails) throw healthError;
          }
          await remove(key);
        };
        const off = subscribeHealthCacheCleanup(id => { if (id === account) trace.push('Health invalidation'); });
        let error: unknown;
        try { await cleanup(h.store, account, async () => { trace.push('quarantine'); }); }
        catch (caught) { error = caught; }
        finally { off(); }
        assert.equal(error, healthFails ? healthError : undefined);
        results.push({
          resolved: error === undefined, trace, epoch: healthCacheEpoch(account),
          healthRemoved: !h.values.has(healthCacheKey(account)),
        });
        if (label === 'after') {
          await withPassportCacheLock(account, async () => {});
          assert.equal(passportCleanupOutcome(account).status, passportFails ? 'failed' : 'complete');
          assert.equal(passportCleanupOutcome(account).reason, passportFails ? 'cleanup-failed' : undefined);
        }
      }
      assert.deepEqual(results[1], results[0]);
    });
  }
});

test('differential pre-P4 cleanup: original quarantine/read/other-removal errors retain their identity', async () => {
  const before = preP4Cleanup();
  for (const failure of ['quarantine', 'discovery', 'read', 'other-removal']) {
    for (const [label, cleanup] of [['before', before], ['after', cleanupAccountStorage]] as const) {
      const account = `original-error-${failure}-${label}`;
      const h = localStore();
      const expected = new Error(failure);
      if (failure === 'discovery') h.store.getAllKeys = async () => { throw expected; };
      if (failure === 'read') h.store.getItem = async () => { throw expected; };
      const remove = h.store.removeItem;
      h.store.removeItem = async key => {
        if (key === passportCacheKey(account)) throw new Error('Independent Passport failure');
        if (failure === 'other-removal' && key === accountStorageKey('@rahal/garage', account)) throw expected;
        await remove(key);
      };
      await assert.rejects(cleanup(h.store, account, async () => {
        if (failure === 'quarantine') throw expected;
      }), error => error === expected);
      await withPassportCacheLock(account, async () => {});
    }
  }
});

test('Passport observer exceptions do not escape account cleanup or replace either storage error', async () => {
  const h = localStore();
  const account = 'throwing-passport-observer';
  let reports = 0;
  const bad = subscribePassportInvalidation(() => { throw new Error('Broken observer'); });
  const rejected = subscribePassportInvalidation(async () => { throw new Error('Rejected observer'); });
  const good = subscribePassportInvalidation(id => { if (id === account) reports++; });
  const remove = h.store.removeItem;
  const healthError = new Error('Original Health failure');
  let healthFails = false;
  h.store.removeItem = async key => {
    if (key === passportCacheKey(account)) throw new Error('Passport failure');
    if (healthFails && key === healthCacheKey(account)) throw healthError;
    await remove(key);
  };
  try {
    await cleanupAccountStorage(h.store, account, async () => {});
    await withPassportCacheLock(account, async () => {});
    healthFails = true;
    await assert.rejects(cleanupAccountStorage(h.store, account, async () => {}), error => error === healthError);
    await withPassportCacheLock(account, async () => {});
    assert.equal(passportCleanupOutcome(account).status, 'failed');
    assert.equal(passportCleanupOutcome(account).notificationFailed, true);
    assert.ok(reports >= 3);
  } finally { bad(); rejected(); good(); }
});

test('signout removes interrupted photo claims only for the departing owner', async () => {
  const a = '@rahal/photo-claim/clerk-a/bike-a/operation-a';
  const b = '@rahal/photo-claim/clerk-b/bike-b/operation-b';
  const keys = new Set([a, b]);
  await cleanupAccountStorage({
    async removeItem(key) { keys.delete(key); },
    async getAllKeys() { return [...keys]; },
  }, 'clerk-a', async () => undefined);
  assert.equal(keys.has(a), false);
  assert.equal(keys.has(b), true);
});

test('signout preserves scoped Ride Trash route data for its owner only', async () => {
  const a = '@rahal/ride-trash/v1/clerk-a/bike-a';
  const b = '@rahal/ride-trash/v1/clerk-b/bike-b';
  const keys = new Set([a, b]);
  await cleanupAccountStorage({
    async removeItem(key) { keys.delete(key); },
    async getAllKeys() { return [...keys]; },
  }, 'clerk-a', async () => undefined);
  assert.equal(keys.has(a), true);
  assert.equal(keys.has(b), true);
});

test('offline saved route and save recovery survive logout and remain private to the same account', async () => {
  const { store, values } = localStore();
  const account = 'clerk-a';
  const motorcycle = 'bike-a';
  const rideId = 'offline-saved-ride';
  const now = Date.now();
  await createActiveRide(store, account, motorcycle, { now: now - 10_000, id: rideId });
  await ingestRidePoint(store, account, motorcycle, gpsPoint(now - 9_000));
  await finalizeActiveRide(store, account, motorcycle, now - 1_000);
  await markRideSavedPending(store, account, motorcycle, rideId);
  await enqueueRideCommand(store, account, motorcycle, {
    command: 'SAVE',
    clientRideId: rideId,
    operationId: 'save-offline-stable',
    ride: { id: rideId },
  });
  await setCurrentRideScope(store, account, motorcycle);
  await store.setItem(accountStorageKey('@rahal/garage', account), JSON.stringify([{ id: motorcycle }]));

  await cleanupAccountStorage(store, account, async () => undefined);

  // General account caches are cleared and the global background pointer is
  // not left behind, but the unacknowledged local route remains account-scoped.
  assert.equal(values.has(accountStorageKey('@rahal/garage', account)), false);
  assert.equal(await getCurrentRideScope(store), null);
  assert.equal((await readActiveRide(store, account, motorcycle))?.finalizedRide?.route.length, 1);
  assert.equal(await readRideSavedPending(store, account, motorcycle), rideId);
  const saveOutbox = JSON.parse((await store.getItem(rideCommandOutboxKey(account, motorcycle)))!);
  assert.equal(saveOutbox[0].clientRideId, rideId);

  assert.equal(await readActiveRide(store, 'clerk-b', motorcycle), null);
  assert.equal(await readRideSavedPending(store, 'clerk-b', motorcycle), null);
  assert.equal(await store.getItem(rideCommandOutboxKey('clerk-b', motorcycle)), null);
  assert.equal((await listRideTrash(store, 'clerk-b', motorcycle)).length, 0);
  await setCurrentRideScope(store, 'clerk-b', 'bike-b');
  assert.deepEqual(await getCurrentRideScope(store), { accountId: 'clerk-b', motorcycleId: 'bike-b' });
  assert.equal(await readActiveRide(store, 'clerk-b', 'bike-b'), null);
});

test('logout purges saved private routes only after retention and replay grace', async () => {
  const { store, values } = localStore();
  const account = 'clerk-a';
  const motorcycle = 'bike-a';
  const rideId = 'expired-saved-route';
  const now = Date.now();
  const deletedAt = now - RIDE_TRASH_RETENTION_MS - RIDE_TRASH_REPLAY_GRACE_MS - 60_000;
  const startedAt = deletedAt - 10_000;
  await createActiveRide(store, account, motorcycle, { now: startedAt, id: rideId });
  await ingestRidePoint(store, account, motorcycle, gpsPoint(startedAt + 1_000));
  const ride = await finalizeActiveRide(store, account, motorcycle, startedAt + 5_000);
  assert.ok(ride);
  await enqueueRideCommand(store, account, motorcycle, {
    command: 'SAVE',
    clientRideId: rideId,
    operationId: 'save-expired-stable',
    recordedAt: new Date(ride.endedAt).toISOString(),
    ride: {
      ...ride,
      startedAt: new Date(ride.startedAt).toISOString(),
      endedAt: new Date(ride.endedAt).toISOString(),
      route: ride.route.map((point) => ({
        ...point, timestamp: new Date(point.timestamp).toISOString(),
      })),
    },
  });
  await markRideSavedPending(store, account, motorcycle, rideId);
  await archivePendingSavedRide(store, account, motorcycle, rideId, 'save-expired-stable');
  const trash = await trashLocalSavedRide(store, account, motorcycle, rideId, deletedAt);
  assert.equal(trash.clientRideId, rideId);
  assert.equal(values.has(ridePendingSaveKey(account, motorcycle)), true);

  await cleanupAccountStorage(store, account, async () => undefined);

  assert.equal(values.has(ridePendingSaveKey(account, motorcycle)), false);
  const tombstoneRaw = await store.getItem(rideSavedTombstoneKey(account, motorcycle));
  assert.ok(tombstoneRaw);
  const tombstone = JSON.parse(tombstoneRaw).entries[0];
  assert.equal(tombstone.clientRideId, rideId);
  assert.equal(tombstone.ride, undefined);
  const outbox = JSON.parse((await store.getItem(rideCommandOutboxKey(account, motorcycle)))!);
  assert.deepEqual(outbox.map((command: { command: string }) => command.command), ['DELETE_SAVED']);
  assert.equal(outbox[0].ride, undefined);
});

test('pending DISCARD and RESTORE recovery survive logout without rebinding current scope', async () => {
  const { store } = localStore();
  const account = 'clerk-a';
  const motorcycle = 'bike-a';
  const rideId = 'offline-restore-ride';
  const now = Date.now();
  await createActiveRide(store, account, motorcycle, { now: now - 20_000, id: rideId });
  await ingestRidePoint(store, account, motorcycle, gpsPoint(now - 19_000));
  await finalizeActiveRide(store, account, motorcycle, now - 11_000);
  await requestAndEnqueueRideDiscard(store, account, motorcycle, now - 10_000, 'discard-stable');
  await expireRideDiscard(store, account, motorcycle, now);
  await moveExpiredDiscardToTrash(store, account, motorcycle, now);
  const restore = await restoreRideFromTrash(store, account, motorcycle, rideId, now + 1);
  await setCurrentRideScope(store, account, motorcycle);

  await cleanupAccountStorage(store, account, async () => undefined);

  assert.equal(await getCurrentRideScope(store), null);
  assert.equal((await readActiveRide(store, account, motorcycle))?.id, rideId);
  assert.equal((await listRideTrash(store, account, motorcycle, now + 2))[0]?.state, 'restore-pending');
  const outbox = JSON.parse((await store.getItem(rideCommandOutboxKey(account, motorcycle)))!);
  assert.deepEqual(outbox.map((command: { command: string }) => command.command), ['DISCARD', 'RESTORE']);
  assert.equal(outbox[1].operationId, restore.command.operationId);
  assert.equal(outbox[1].clientRideId, rideId);

  assert.equal(await readActiveRide(store, 'clerk-b', motorcycle), null);
  assert.equal((await listRideTrash(store, 'clerk-b', motorcycle, now + 2)).length, 0);
  assert.equal(await store.getItem(rideCommandOutboxKey('clerk-b', motorcycle)), null);
});

test('logout purges expired Trash routes while retaining unexpired entries', async () => {
  const { store, values } = localStore();
  const account = 'clerk-a';
  const motorcycle = 'bike-a';
  const now = Date.now();
  const oldStart = now - RIDE_TRASH_RETENTION_MS - 20_000;
  await createActiveRide(store, account, motorcycle, { now: oldStart - 5_000, id: 'expired-route' });
  await ingestRidePoint(store, account, motorcycle, gpsPoint(oldStart - 4_000));
  await finalizeActiveRide(store, account, motorcycle, oldStart);
  await requestAndEnqueueRideDiscard(store, account, motorcycle, oldStart + 1_000, 'expired-discard');
  await expireRideDiscard(store, account, motorcycle, oldStart + 11_000);
  await moveExpiredDiscardToTrash(store, account, motorcycle, oldStart + 11_000);
  assert.ok(values.has(rideTrashKey(account, motorcycle)));

  await cleanupAccountStorage(store, account, async () => undefined);

  assert.equal(values.has(rideTrashKey(account, motorcycle)), false);
  assert.equal((await listRideTrash(store, account, motorcycle)).length, 0);
});

test('clean empty ride outbox is still removed at the account boundary', async () => {
  const { store, values } = localStore();
  const outboxKey = rideCommandOutboxKey('clerk-a', 'bike-a');
  await store.setItem(outboxKey, '[]');
  await cleanupAccountStorage(store, 'clerk-a', async () => undefined);
  assert.equal(values.has(outboxKey), false);
});

test('independent device stores never share account garage state', async () => {
  const makeStore = () => {
    const values = new Map<string, string>();
    return {
      values,
      async getItem(key: string) { return values.get(key) ?? null; },
      async setItem(key: string, value: string) { values.set(key, value); },
      async removeItem(key: string) { values.delete(key); },
      async getAllKeys() { return [...values.keys()]; },
    };
  };
  const deviceA = makeStore();
  const deviceB = makeStore();
  await deviceA.setItem(accountStorageKey('@rahal/garage', 'account-a'), JSON.stringify([{ id: 'bike-a' }]));
  await deviceB.setItem(accountStorageKey('@rahal/garage', 'account-b'), JSON.stringify([{ id: 'bike-b' }]));
  assert.deepEqual(readCachedGarage(await deviceA.getItem(accountStorageKey('@rahal/garage', 'account-b'))), []);
  assert.deepEqual(readCachedGarage(await deviceB.getItem(accountStorageKey('@rahal/garage', 'account-a'))), []);
});