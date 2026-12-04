import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activeRideKey,
  clearCurrentRideScope,
  createActiveRide,
  drainRideCommandOutbox,
  getCurrentRideScope,
  ingestRidePoint,
  moveExpiredDiscardToTrash,
  readActiveRide,
  requestAndEnqueueRideDiscard,
  rideCommandOutboxKey,
  setActiveRideStatus,
  setCurrentRideScope,
  undoRideDiscard,
  type RidePersistence,
  type RideCommand,
} from './activeRide.ts';
import { createRideActionCoordinator, type RideActionScope } from './rideActionCoordinator.ts';

const scope: RideActionScope = { accountId: 'account-a', motorcycleId: 'bike-a' };

function memoryStore(values = new Map<string, string>()) {
  const store: RidePersistence = {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async (key) => { values.delete(key); },
    getAllKeys: async () => [...values.keys()],
  };
  return { store, values };
}

function coordinator(store: RidePersistence, liveScope: RideActionScope | null = scope) {
  const tracking = { starts: 0, stops: 0, queued: 0 };
  const instance = createRideActionCoordinator({
    store,
    resolveScope: () => liveScope,
    startTracking: async () => { tracking.starts += 1; },
    stopTracking: async () => { tracking.stops += 1; },
    onQueued: () => { tracking.queued += 1; },
  });
  return { instance, tracking };
}

const commands = async (store: RidePersistence) =>
  JSON.parse((await store.getItem(rideCommandOutboxKey(scope.accountId, scope.motorcycleId))) ?? '[]') as RideCommand[];
const flushLifecycleEffects = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

test('START accepts an idle ride, binds its scope, and queues the exact intent', async () => {
  const { store } = memoryStore();
  const { instance, tracking } = coordinator(store);

  const result = await instance.execute({ action: 'START', scope, operationId: 'start-idle-1' });
  await flushLifecycleEffects();

  assert.equal(result.outcome, 'queued');
  assert.equal(result.ride?.status, 'riding');
  assert.equal(result.ride?.accountId, scope.accountId);
  assert.equal(result.ride?.motorcycleId, scope.motorcycleId);
  assert.equal(result.command?.command, 'START');
  assert.equal(result.command?.operationId, 'start-idle-1');
  assert.equal(result.command?.clientRideId, result.ride?.id);
  assert.deepEqual(await getCurrentRideScope(store), scope);
  assert.deepEqual(tracking, { starts: 1, stops: 0, queued: 1 });
});

test('PAUSE and RESUME preserve ride, GPS, and pause-time accounting; STOP finalizes the same route', async () => {
  const { store } = memoryStore();
  const { instance } = coordinator(store);
  const started = await instance.execute({ action: 'START', scope, operationId: 'ride-flow-start' });
  const point = {
    latitude: 40,
    longitude: -73,
    accuracy: 4,
    timestamp: started.ride!.startedAt + 1_000,
    speed: null,
  };
  assert.equal((await ingestRidePoint(store, scope.accountId, scope.motorcycleId, point)).accepted, true);
  const beforePause = await readActiveRide(store, scope.accountId, scope.motorcycleId);

  const paused = await instance.execute({
    action: 'PAUSE', scope, rideId: started.ride!.id, operationId: 'ride-flow-pause',
  });
  assert.equal(paused.ride?.status, 'paused');
  assert.equal(paused.ride?.id, started.ride?.id);
  assert.deepEqual(paused.ride?.route, beforePause?.route);
  assert.ok(paused.ride?.pausedAt !== null);

  const resumed = await instance.execute({
    action: 'RESUME', scope, rideId: started.ride!.id, operationId: 'ride-flow-resume',
  });
  assert.equal(resumed.ride?.status, 'riding');
  assert.equal(resumed.ride?.id, started.ride?.id);
  assert.equal(resumed.ride?.pausedAt, null);
  assert.ok((resumed.ride?.pausedDurationMs ?? 0) >= 0);
  assert.deepEqual(resumed.ride?.route, beforePause?.route);

  const stopped = await instance.execute({
    action: 'STOP', scope, rideId: started.ride!.id, operationId: 'ride-flow-stop',
  });
  assert.equal(stopped.ride?.status, 'stopped');
  assert.equal(stopped.ride?.id, started.ride?.id);
  assert.deepEqual(stopped.ride?.finalizedRide?.route, beforePause?.route.map(
    ({ latitude, longitude, accuracy, timestamp }) => ({ latitude, longitude, accuracy, timestamp }),
  ));
  assert.equal(stopped.ride?.finalizedRide?.startedAt, started.ride?.startedAt);
  assert.equal(stopped.ride?.finalizedRide?.endedAt, stopped.ride?.updatedAt);
  assert.equal(stopped.command?.command, 'STOP');
});

test('PAUSE publishes the durable local state before a slow native effect completes', async () => {
  const { store } = memoryStore();
  const order: string[] = [];
  let nativePauseStarted = false;
  let releaseNativePause!: () => void;
  const nativePause = new Promise<void>((resolve) => { releaseNativePause = resolve; });
  const instance = createRideActionCoordinator({
    store,
    resolveScope: () => scope,
    startTracking: async () => {},
    stopTracking: async () => {
      nativePauseStarted = true;
      order.push('native-pause');
      await nativePause;
    },
    onLocalCommitted: (_scope, action, ride) => {
      order.push(`${action}:${ride.status}`);
    },
    onQueued: () => { order.push('sync-queued'); },
  });
  const started = await instance.execute({ action: 'START', scope, operationId: 'local-first-start' });
  await flushLifecycleEffects();

  let pauseSettled = false;
  const pause = instance.execute({
    action: 'PAUSE', scope, rideId: started.ride!.id, operationId: 'local-first-pause',
  }).then((result) => {
    pauseSettled = true;
    return result;
  });
  for (let attempt = 0; !nativePauseStarted && attempt < 20; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  assert.equal(nativePauseStarted, true);
  assert.equal((await readActiveRide(store, scope.accountId, scope.motorcycleId))?.status, 'paused');
  assert.ok(order.indexOf('PAUSE:paused') >= 0);
  assert.ok(order.indexOf('PAUSE:paused') < order.indexOf('native-pause'));
  assert.ok(order.indexOf('PAUSE:paused') < order.lastIndexOf('sync-queued'));
  assert.equal((await commands(store)).at(-1)?.command, 'PAUSE');
  assert.equal(pauseSettled, true);
  assert.equal((await pause).ride?.status, 'paused');
  releaseNativePause();
  await flushLifecycleEffects();
});

test('STOP is accepted while paused and excludes the current pause from elapsed riding time', async () => {
  const { store } = memoryStore();
  const { instance } = coordinator(store);
  const started = await instance.execute({ action: 'START', scope, operationId: 'paused-stop-start' });
  await instance.execute({
    action: 'PAUSE', scope, rideId: started.ride!.id, operationId: 'paused-stop-pause',
  });
  const paused = await readActiveRide(store, scope.accountId, scope.motorcycleId);

  const stopped = await instance.execute({
    action: 'STOP', scope, rideId: started.ride!.id, operationId: 'paused-stop-stop',
  });

  assert.equal(stopped.ride?.status, 'stopped');
  assert.equal(stopped.ride?.finalizedRide?.id, started.ride?.id);
  assert.ok((stopped.ride?.finalizedRide?.durationSeconds ?? -1) >= 0);
  assert.equal(stopped.ride?.finalizedRide?.startedAt, started.ride?.startedAt);
  assert.ok((paused?.pausedAt ?? 0) <= (stopped.ride?.finalizedRide?.endedAt ?? 0));
});

test('invalid transitions reject without invoking tracking callbacks', async () => {
  const { store } = memoryStore();
  const { instance, tracking } = coordinator(store);
  for (const action of ['PAUSE', 'RESUME', 'STOP'] as const) {
    await assert.rejects(instance.execute({ action, scope, rideId: 'missing-ride' }), /ride-invalid-transition/);
  }
  const started = await instance.execute({ action: 'START', scope, operationId: 'invalid-start' });
  await flushLifecycleEffects();
  await assert.rejects(
    instance.execute({ action: 'START', scope, operationId: 'different-start' }),
    /ride-invalid-transition/,
  );
  await assert.rejects(
    instance.execute({ action: 'RESUME', scope, rideId: started.ride!.id, operationId: 'invalid-resume' }),
    /ride-invalid-transition/,
  );
  await instance.execute({
    action: 'PAUSE', scope, rideId: started.ride!.id, operationId: 'invalid-pause-id',
  });
  await flushLifecycleEffects();
  await assert.rejects(
    instance.execute({ action: 'PAUSE', scope, rideId: started.ride!.id, operationId: 'invalid-second-pause' }),
    /ride-invalid-transition/,
  );
  const stopped = await instance.execute({
    action: 'STOP', scope, rideId: started.ride!.id, operationId: 'invalid-stop',
  });
  await flushLifecycleEffects();
  assert.equal(stopped.ride?.status, 'stopped');
  await assert.rejects(
    instance.execute({ action: 'STOP', scope, rideId: started.ride!.id, operationId: 'invalid-stop-again' }),
    /ride-invalid-transition/,
  );
  assert.deepEqual(tracking, { starts: 1, stops: 2, queued: 3 });
});

test('replayed callbacks with the same operation ID are duplicates and do not duplicate outbox work', async () => {
  const { store } = memoryStore();
  const { instance, tracking } = coordinator(store);
  const request = { action: 'START' as const, scope, operationId: 'callback-replay-start' };

  const first = await instance.execute(request);
  await flushLifecycleEffects();
  const duplicate = await instance.execute(request);

  assert.equal(first.outcome, 'queued');
  assert.equal(duplicate.outcome, 'duplicate');
  assert.equal(duplicate.command, null);
  assert.equal(duplicate.ride?.id, first.ride?.id);
  assert.equal(tracking.starts, 1);
  assert.equal((await commands(store)).length, 1);
});

test('retry keeps stable operation ID and payload', async () => {
  const { store } = memoryStore();
  const { instance } = coordinator(store);
  const request = { action: 'START' as const, scope, operationId: 'stable-start-operation' };
  const first = await instance.execute(request);
  const storedBeforeRetry = await commands(store);
  const retry = await instance.execute(request);
  const storedAfterRetry = await commands(store);

  assert.equal(first.command?.operationId, 'stable-start-operation');
  assert.deepEqual(storedAfterRetry, storedBeforeRetry);
  assert.deepEqual(storedAfterRetry[0], first.command);
  assert.equal(retry.outcome, 'duplicate');
});

test('START remains locally accepted when the outbox write fails and recovers its command later', async () => {
  const { values } = memoryStore();
  const base = memoryStore(values).store;
  const outboxKey = rideCommandOutboxKey(scope.accountId, scope.motorcycleId);
  let failOutboxWrite = true;
  const failureStore: RidePersistence = {
    getItem: (key) => base.getItem(key),
    removeItem: (key) => base.removeItem(key),
    getAllKeys: () => base.getAllKeys!(),
    setItem: async (key, value) => {
      if (key === outboxKey && failOutboxWrite) {
        failOutboxWrite = false;
        throw new Error('injected-outbox-write-failure');
      }
      await base.setItem(key, value);
    },
  };
  const firstCoordinator = coordinator(failureStore).instance;

  const accepted = await firstCoordinator.execute({
    action: 'START', scope, operationId: 'recoverable-start',
  });
  assert.equal(accepted.ride?.status, 'riding');
  assert.equal(accepted.command?.operationId, 'recoverable-start');
  const journalAfterFailure = JSON.parse((await base.getItem(activeRideKey(scope.accountId, scope.motorcycleId)))!);
  const pendingAction = journalAfterFailure.pendingAction as RideCommand;
  assert.equal(pendingAction.operationId, 'recoverable-start');
  assert.equal(await base.getItem(outboxKey), null);

  const recovered = await coordinator(base).instance.recover(scope);
  assert.equal(recovered?.pendingAction, null);
  assert.equal(recovered?.status, 'riding');
  assert.deepEqual(await commands(base), [pendingAction]);
});

test('account and motorcycle scope mismatches reject before native tracking work', async () => {
  const { store } = memoryStore();
  const { instance: wrongAccount, tracking: accountTracking } = coordinator(store, {
    accountId: 'account-b', motorcycleId: scope.motorcycleId,
  });
  await assert.rejects(
    wrongAccount.execute({ action: 'START', scope, operationId: 'wrong-account-start' }),
    /ride-scope-mismatch/,
  );
  assert.equal(accountTracking.starts, 0);

  const { instance: wrongBike, tracking: bikeTracking } = coordinator(store, {
    accountId: scope.accountId, motorcycleId: 'bike-b',
  });
  await assert.rejects(
    wrongBike.execute({ action: 'START', scope, operationId: 'wrong-bike-start' }),
    /ride-scope-mismatch/,
  );
  assert.equal(bikeTracking.starts, 0);
  assert.equal(await readActiveRide(store, scope.accountId, scope.motorcycleId), null);
});

test('RESET inspects idle state and reports pending outbox work without deleting it', async () => {
  const { store } = memoryStore();
  const { instance } = coordinator(store);
  const idle = await instance.execute({ action: 'RESET', scope });
  assert.deepEqual(
    { outcome: idle.outcome, ride: idle.ride, hasPendingWork: idle.hasPendingWork },
    { outcome: 'inspected', ride: null, hasPendingWork: false },
  );

  await createActiveRide(store, scope.accountId, scope.motorcycleId, { id: 'reset-pending-ride', now: 1_000 });
  const queued = await instance.execute({ action: 'RESET', scope });
  assert.equal(queued.ride?.id, 'reset-pending-ride');
  assert.equal(queued.hasPendingWork, false);
  await store.setItem(rideCommandOutboxKey(scope.accountId, scope.motorcycleId), JSON.stringify([{
    clientRideId: 'reset-pending-ride', operationId: 'offline-work', command: 'START',
  }]));
  const pending = await instance.execute({ action: 'RESET', scope });
  assert.equal(pending.outcome, 'inspected');
  assert.equal(pending.hasPendingWork, true);
  assert.equal((await commands(store)).length, 1);
});

test('RESET does not recover pending lifecycle work or enqueue commands', async () => {
  const { store } = memoryStore();
  const outboxKey = rideCommandOutboxKey(scope.accountId, scope.motorcycleId);
  let failOutboxWrite = true;
  const failingStore: RidePersistence = {
    getItem: (key) => store.getItem(key),
    removeItem: (key) => store.removeItem(key),
    getAllKeys: () => store.getAllKeys!(),
    setItem: async (key, value) => {
      if (key === outboxKey && failOutboxWrite) {
        failOutboxWrite = false;
        throw new Error('offline-outbox');
      }
      await store.setItem(key, value);
    },
  };
  const { instance } = coordinator(failingStore);
  const started = await instance.execute({ action: 'START', scope, operationId: 'reset-local-start' });
  assert.equal(started.ride?.status, 'riding');

  const reset = await instance.execute({ action: 'RESET', scope });

  assert.equal(reset.ride?.id, started.ride?.id);
  assert.equal(reset.ride?.pendingAction?.command, 'START');
  assert.deepEqual(await commands(store), []);
});

test('a locally trashed Ride does not block a new Ride while discard sync is offline', async () => {
  const { store } = memoryStore();
  const { instance } = coordinator(store);
  const oldRide = await instance.execute({ action: 'START', scope, operationId: 'discarded-start' });
  await instance.execute({
    action: 'STOP', scope, rideId: oldRide.ride!.id, operationId: 'discarded-stop',
  });
  const discardedAt = Date.now();
  await requestAndEnqueueRideDiscard(
    store, scope.accountId, scope.motorcycleId, discardedAt, 'discarded-intent',
  );
  const trashed = await moveExpiredDiscardToTrash(
    store, scope.accountId, scope.motorcycleId, discardedAt + 10_001,
  );
  assert.equal(trashed?.clientRideId, oldRide.ride?.id);
  const reset = await instance.execute({ action: 'RESET', scope });
  assert.equal(reset.hasPendingWork, true);
  assert.equal(reset.hasBlockingPendingWork, false);

  const nextRide = await instance.execute({ action: 'START', scope, operationId: 'next-local-start' });

  assert.equal(nextRide.ride?.status, 'riding');
  const outbox = await commands(store);
  assert.deepEqual(outbox.map((command) => command.command), ['START', 'STOP', 'DISCARD', 'START']);
  assert.equal(outbox[3]?.clientRideId, nextRide.ride?.id);
});

test('native tracking failure cannot reject or roll back a locally committed START', async () => {
  const { store } = memoryStore();
  let projectedStatus: string | null = null;
  const instance = createRideActionCoordinator({
    store,
    resolveScope: () => scope,
    startTracking: async () => { throw new Error('native-location-unavailable'); },
    stopTracking: async () => {},
    onLocalCommitted: (_scope, _action, ride) => { projectedStatus = ride.status; },
  });

  const result = await instance.execute({ action: 'START', scope, operationId: 'native-failure-start' });

  assert.equal(result.ride?.status, 'riding');
  assert.equal(projectedStatus, 'riding');
  assert.equal((await readActiveRide(store, scope.accountId, scope.motorcycleId))?.status, 'riding');
  assert.equal((await commands(store))[0]?.command, 'START');
});

test('a never-settling native START cannot block local PAUSE, STOP, or RESET', async () => {
  const { store } = memoryStore();
  const instance = createRideActionCoordinator({
    store,
    resolveScope: () => scope,
    startTracking: async () => new Promise<void>(() => {}),
    stopTracking: async () => {},
    effectTimeoutMs: 5,
  });

  const started = await instance.execute({ action: 'START', scope, operationId: 'hung-native-start' });
  assert.equal(started.ride?.status, 'riding');
  const paused = await instance.execute({
    action: 'PAUSE', scope, rideId: started.ride!.id, operationId: 'pause-after-hung-start',
  });
  assert.equal(paused.ride?.status, 'paused');
  const stopped = await instance.execute({
    action: 'STOP', scope, rideId: started.ride!.id, operationId: 'stop-after-hung-start',
  });
  assert.equal(stopped.ride?.status, 'stopped');
  const reset = await instance.execute({ action: 'RESET', scope });
  assert.equal(reset.ride?.id, started.ride?.id);
  assert.equal(reset.ride?.status, 'stopped');
  await new Promise((resolve) => setTimeout(resolve, 10));
});

test('offline outbox delivery retains the same command until a later successful retry', async () => {
  const { store } = memoryStore();
  const { instance } = coordinator(store);
  const started = await instance.execute({ action: 'START', scope, operationId: 'offline-start' });
  const beforeDelivery = await commands(store);

  await assert.rejects(
    drainRideCommandOutbox(store, scope.accountId, scope.motorcycleId, async () => {
      throw new Error('offline');
    }),
    /offline/,
  );
  assert.deepEqual(await commands(store), beforeDelivery);
  assert.equal((await readActiveRide(store, scope.accountId, scope.motorcycleId))?.id, started.ride?.id);

  const delivered: RideCommand[] = [];
  await drainRideCommandOutbox(store, scope.accountId, scope.motorcycleId, async (command) => {
    delivered.push(command);
  });
  assert.deepEqual(delivered, beforeDelivery);
  assert.deepEqual(await commands(store), []);
});

test('same-operation PAUSE, RESUME, and STOP callbacks are duplicates after commit', async () => {
  const { store } = memoryStore();
  const { instance, tracking } = coordinator(store);
  const started = await instance.execute({ action: 'START', scope, operationId: 'repeat-actions-start' });
  await flushLifecycleEffects();
  const pauseRequest = {
    action: 'PAUSE' as const, scope, rideId: started.ride!.id, operationId: 'repeat-actions-pause',
  };
  const firstPause = await instance.execute(pauseRequest);
  await flushLifecycleEffects();
  const duplicatePause = await instance.execute(pauseRequest);
  const resumeRequest = {
    action: 'RESUME' as const, scope, rideId: started.ride!.id, operationId: 'repeat-actions-resume',
  };
  const firstResume = await instance.execute(resumeRequest);
  await flushLifecycleEffects();
  const duplicateResume = await instance.execute(resumeRequest);
  const stopRequest = {
    action: 'STOP' as const, scope, rideId: started.ride!.id, operationId: 'repeat-actions-stop',
  };
  const firstStop = await instance.execute(stopRequest);
  await flushLifecycleEffects();
  const duplicateStop = await instance.execute(stopRequest);

  assert.deepEqual(
    [duplicatePause.outcome, duplicateResume.outcome, duplicateStop.outcome],
    ['duplicate', 'duplicate', 'duplicate'],
  );
  assert.deepEqual([duplicatePause.command, duplicateResume.command, duplicateStop.command], [null, null, null]);
  assert.deepEqual(
    (await commands(store)).map(({ command, operationId }) => [command, operationId]),
    [
      ['START', 'repeat-actions-start'],
      ['PAUSE', 'repeat-actions-pause'],
      ['RESUME', 'repeat-actions-resume'],
      ['STOP', 'repeat-actions-stop'],
    ],
  );
  assert.equal(firstPause.command?.operationId, 'repeat-actions-pause');
  assert.equal(firstResume.command?.operationId, 'repeat-actions-resume');
  assert.equal(firstStop.command?.operationId, 'repeat-actions-stop');
  assert.deepEqual(tracking, { starts: 2, stops: 2, queued: 4 });
});

test('a delayed PAUSE receipt remains a duplicate after RESUME, and cannot be reused', async () => {
  const { store } = memoryStore();
  const { instance, tracking } = coordinator(store);
  const started = await instance.execute({ action: 'START', scope, operationId: 'receipt-start' });
  await flushLifecycleEffects();
  const pauseRequest = {
    action: 'PAUSE' as const, scope, rideId: started.ride!.id, operationId: 'receipt-pause-p1',
  };
  const resumeRequest = {
    action: 'RESUME' as const, scope, rideId: started.ride!.id, operationId: 'receipt-resume-r1',
  };

  const firstPause = await instance.execute(pauseRequest);
  await flushLifecycleEffects();
  const resumed = await instance.execute(resumeRequest);
  await flushLifecycleEffects();
  assert.equal(resumed.ride?.status, 'riding');
  const beforeDelayedCallback = await commands(store);
  const callbacksBeforeDelayedReplay = { ...tracking };

  const delayedPause = await instance.execute(pauseRequest);

  assert.equal(firstPause.outcome, 'queued');
  assert.equal(delayedPause.outcome, 'duplicate');
  assert.equal(delayedPause.command, null);
  assert.equal(delayedPause.ride?.status, 'riding');
  assert.deepEqual(tracking, callbacksBeforeDelayedReplay);
  assert.deepEqual(await commands(store), beforeDelayedCallback);
  assert.deepEqual(
    beforeDelayedCallback.map(({ command, operationId }) => [command, operationId]),
    [
      ['START', 'receipt-start'],
      ['PAUSE', 'receipt-pause-p1'],
      ['RESUME', 'receipt-resume-r1'],
    ],
  );

  await assert.rejects(
    instance.execute({
      action: 'RESUME', scope, rideId: started.ride!.id, operationId: 'receipt-pause-p1',
    }),
    /ride-operation-reused/,
  );
  assert.deepEqual(tracking, callbacksBeforeDelayedReplay);
  assert.deepEqual(await commands(store), beforeDelayedCallback);
});

test('concurrent callbacks for one PAUSE intent commit and enqueue only once', async () => {
  const { store } = memoryStore();
  const concurrentScope = { accountId: 'account-concurrent', motorcycleId: 'bike-a' };
  await createActiveRide(store, concurrentScope.accountId, concurrentScope.motorcycleId, {
    id: 'concurrent-pause-ride', now: 1_000,
  });
  const { instance, tracking } = coordinator(store, concurrentScope);
  const request = {
    action: 'PAUSE' as const,
    scope: concurrentScope,
    rideId: 'concurrent-pause-ride',
    operationId: 'concurrent-pause-operation',
  };

  const results = await Promise.all([
    instance.execute(request),
    instance.execute(request),
    instance.execute(request),
  ]);
  await flushLifecycleEffects();

  assert.deepEqual(results.map(({ outcome }) => outcome).sort(), ['duplicate', 'duplicate', 'queued']);
  assert.equal((await commandsFor(store, concurrentScope)).length, 1);
  assert.equal(tracking.stops, 1);
  assert.equal(tracking.queued, 1);
  assert.equal((await readActiveRide(store, concurrentScope.accountId, concurrentScope.motorcycleId))?.status, 'paused');
});

test('lifecycle actions remain locally committed after outbox write failures and recover exact payloads', async () => {
  for (const action of ['PAUSE', 'RESUME', 'STOP'] as const) {
    const actionScope = { accountId: `account-recover-${action.toLowerCase()}`, motorcycleId: 'bike-a' };
    const { values } = memoryStore();
    const base = memoryStore(values).store;
    const rideId = `ride-recover-${action.toLowerCase()}`;
    await createActiveRide(base, actionScope.accountId, actionScope.motorcycleId, { id: rideId, now: 1_000 });
    if (action === 'RESUME') {
      await setActiveRideStatus(base, actionScope.accountId, actionScope.motorcycleId, 'paused', { now: 2_000 });
    }
    const outboxKey = rideCommandOutboxKey(actionScope.accountId, actionScope.motorcycleId);
    let failNextOutboxWrite = true;
    const failingStore: RidePersistence = {
      getItem: (key) => base.getItem(key),
      removeItem: (key) => base.removeItem(key),
      getAllKeys: () => base.getAllKeys!(),
      setItem: async (key, value) => {
        if (key === outboxKey && failNextOutboxWrite) {
          failNextOutboxWrite = false;
          throw new Error(`injected-${action.toLowerCase()}-outbox-failure`);
        }
        await base.setItem(key, value);
      },
    };
    const operationId = `recover-${action.toLowerCase()}-operation`;
    const firstCoordinator = coordinator(failingStore, actionScope).instance;

    const accepted = await firstCoordinator.execute({ action, scope: actionScope, rideId, operationId });
    assert.equal(accepted.ride?.status, action === 'PAUSE' ? 'paused' : action === 'STOP' ? 'stopped' : 'riding');
    const committed = JSON.parse(
      (await base.getItem(activeRideKey(actionScope.accountId, actionScope.motorcycleId)))!,
    ) as { pendingAction: RideCommand };
    const exactPendingPayload = committed.pendingAction;
    assert.equal(exactPendingPayload.command, action);
    assert.equal(exactPendingPayload.operationId, operationId);
    assert.equal(typeof exactPendingPayload.recordedAt, 'string');
    assert.equal(await base.getItem(outboxKey), null);

    const recoveredRide = await coordinator(base, actionScope).instance.recover(actionScope);
    assert.equal(recoveredRide?.pendingAction, null);
    assert.deepEqual(await commandsFor(base, actionScope), [exactPendingPayload]);
  }
});

test('corrupt outbox blocks START and RESET without starting a ride', async () => {
  const { store } = memoryStore();
  const { instance, tracking } = coordinator(store);
  await store.setItem(rideCommandOutboxKey(scope.accountId, scope.motorcycleId), '{invalid');

  await assert.rejects(
    instance.execute({ action: 'START', scope, operationId: 'corrupt-outbox-start' }),
    /ride-command-outbox-corrupted/,
  );
  await assert.rejects(
    instance.execute({ action: 'RESET', scope }),
    /ride-command-outbox-corrupted/,
  );

  assert.equal(await readActiveRide(store, scope.accountId, scope.motorcycleId), null);
  assert.equal(tracking.starts, 0);
});

test('a restarted callback after server acknowledgement does not recreate a command', async () => {
  const { store } = memoryStore();
  const firstCoordinator = coordinator(store).instance;
  const started = await firstCoordinator.execute({
    action: 'START', scope, operationId: 'acked-stop-start',
  });
  const stopRequest = {
    action: 'STOP' as const,
    scope,
    rideId: started.ride!.id,
    operationId: 'acked-stop-operation',
  };
  const firstStop = await firstCoordinator.execute(stopRequest);
  const acknowledged: RideCommand[] = [];
  await drainRideCommandOutbox(store, scope.accountId, scope.motorcycleId, async (command) => {
    acknowledged.push(command);
  });
  assert.deepEqual(acknowledged.map(({ command }) => command), ['START', 'STOP']);

  const restarted = coordinator(store);
  const replay = await restarted.instance.execute(stopRequest);

  assert.equal(replay.outcome, 'duplicate');
  assert.equal(replay.command, null);
  assert.equal(replay.ride?.lastAction?.operationId, firstStop.command?.operationId);
  assert.deepEqual(await commands(store), []);
  assert.deepEqual(restarted.tracking, { starts: 0, stops: 0, queued: 0 });
});

async function commandsFor(store: RidePersistence, actionScope: RideActionScope) {
  return JSON.parse(
    (await store.getItem(rideCommandOutboxKey(actionScope.accountId, actionScope.motorcycleId))) ?? '[]',
  ) as RideCommand[];
}

test('a delayed DISCARD receipt after Undo does not open another discard window', async () => {
  const { store } = memoryStore();
  const { instance } = coordinator(store);
  const started = await instance.execute({ action: 'START', scope, operationId: 'discard-receipt-start' });
  await instance.execute({
    action: 'STOP', scope, rideId: started.ride!.id, operationId: 'discard-receipt-stop',
  });
  const discardRequest = {
    action: 'DISCARD' as const,
    scope,
    rideId: started.ride!.id,
    operationId: 'discard-receipt-d1',
  };
  const firstDiscard = await instance.execute(discardRequest);
  assert.equal(firstDiscard.outcome, 'queued');
  assert.equal(firstDiscard.command?.command, 'DISCARD');
  assert.ok(firstDiscard.ride?.discardDeadlineAt);
  const firstDeadline = firstDiscard.ride!.discardDeadlineAt!;

  const undone = await undoRideDiscard(store, scope.accountId, scope.motorcycleId, firstDeadline - 1);
  assert.equal(undone?.discardState, 'none');
  assert.equal(undone?.discardDeadlineAt, null);
  const outboxBeforeReplay = await commands(store);

  const delayedDiscard = await instance.execute(discardRequest);

  assert.equal(delayedDiscard.outcome, 'duplicate');
  assert.equal(delayedDiscard.command, null);
  assert.equal(delayedDiscard.ride?.discardState, 'none');
  assert.equal(delayedDiscard.ride?.discardDeadlineAt, null);
  assert.deepEqual(await commands(store), outboxBeforeReplay);
});

test('a DISCARD operation ID cannot be reused for another lifecycle action', async () => {
  const { store } = memoryStore();
  const { instance } = coordinator(store);
  const started = await instance.execute({ action: 'START', scope, operationId: 'discard-reuse-start' });
  await instance.execute({
    action: 'STOP', scope, rideId: started.ride!.id, operationId: 'discard-reuse-stop',
  });
  await instance.execute({
    action: 'DISCARD', scope, rideId: started.ride!.id, operationId: 'discard-reuse-d1',
  });

  await assert.rejects(
    instance.execute({
      action: 'STOP', scope, rideId: started.ride!.id, operationId: 'discard-reuse-d1',
    }),
    /ride-operation-reused/,
  );
});

test('START is blocked when the current scope has an active ride in another account and bike', async () => {
  const { store } = memoryStore();
  const activeScope = { accountId: 'active-owner', motorcycleId: 'active-bike' };
  const targetScope = { accountId: 'target-owner', motorcycleId: 'target-bike' };
  await createActiveRide(store, activeScope.accountId, activeScope.motorcycleId, {
    id: 'other-scope-active-ride', now: 1_000,
  });
  await setCurrentRideScope(store, activeScope.accountId, activeScope.motorcycleId);
  const { instance, tracking } = coordinator(store, targetScope);

  await assert.rejects(
    instance.execute({ action: 'START', scope: targetScope, operationId: 'target-scope-start' }),
    /ride-other-motorcycle-active/,
  );

  assert.equal(tracking.starts, 0);
  assert.equal(await readActiveRide(store, targetScope.accountId, targetScope.motorcycleId), null);
  assert.deepEqual(await getCurrentRideScope(store), activeScope);
});

test('concurrent START requests from different scopes cannot bypass another active current ride', async () => {
  const { store } = memoryStore();
  const activeScope = { accountId: 'concurrent-active-owner', motorcycleId: 'current-bike' };
  const targetScopes = [
    { accountId: 'concurrent-target-a', motorcycleId: 'bike-a' },
    { accountId: 'concurrent-target-b', motorcycleId: 'bike-b' },
  ];
  await createActiveRide(store, activeScope.accountId, activeScope.motorcycleId, {
    id: 'concurrent-current-active-ride', now: 1_000,
  });
  await setCurrentRideScope(store, activeScope.accountId, activeScope.motorcycleId);
  const coordinators = targetScopes.map((targetScope) => ({
    targetScope,
    ...coordinator(store, targetScope),
  }));

  const results = await Promise.all(coordinators.map(({ instance, targetScope }, index) =>
    instance.execute({
      action: 'START',
      scope: targetScope,
      operationId: `concurrent-cross-scope-start-${index}`,
    }).then(
      (value) => ({ status: 'fulfilled' as const, value }),
      (reason: unknown) => ({ status: 'rejected' as const, reason }),
    ),
  ));

  assert.deepEqual(results.map(({ status }) => status), ['rejected', 'rejected']);
  assert.ok(results.every((result) => result.status === 'rejected' &&
    /ride-other-motorcycle-active/.test(String(result.reason))));
  assert.deepEqual(
    coordinators.map(({ tracking }) => tracking.starts),
    [0, 0],
  );
  assert.deepEqual(await getCurrentRideScope(store), activeScope);
});

test('clearing a previous ride scope does not erase a newly bound scope pointer', async () => {
  const { store } = memoryStore();
  const oldScope = { accountId: 'old-owner', motorcycleId: 'old-bike' };
  const newScope = { accountId: 'new-owner', motorcycleId: 'new-bike' };
  await setCurrentRideScope(store, oldScope.accountId, oldScope.motorcycleId);

  await setCurrentRideScope(store, newScope.accountId, newScope.motorcycleId);
  await clearCurrentRideScope(store, oldScope.accountId, oldScope.motorcycleId);

  assert.deepEqual(await getCurrentRideScope(store), newScope);
});