import assert from 'node:assert/strict';
import test from 'node:test';
import {
  archivePendingSavedRide,
  activeRideKey,
  createActiveRide,
  clearCurrentRideScope,
  enqueueRideCommand,
  getCurrentRideScope,
  getOrphanedRideScope,
  ingestRidePoint,
  markRideSavedPending,
  readActiveRide,
  rideCommandOutboxKey,
  setCurrentRideScope,
  type RidePersistence,
} from './activeRide.ts';
import { createRideActionCoordinator } from './rideActionCoordinator.ts';
import { resolveRideLifecycleState } from './rideLifecycleRestoration.ts';

const scope = { accountId: 'owner-one', motorcycleId: 'motorcycle-one' };
const otherScope = { accountId: 'owner-two', motorcycleId: 'motorcycle-two' };
const point = {
  latitude: 40, longitude: -73, accuracy: 4, speed: null, timestamp: Date.now(),
};

function journal() {
  const values = new Map<string, string>();
  const store: RidePersistence = {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async (key) => { values.delete(key); },
    getAllKeys: async () => [...values.keys()],
  };
  return { store, values };
}
const flushLifecycleEffects = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}
async function waitFor(condition: () => boolean) {
  for (let attempt = 0; attempt < 100 && !condition(); attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
  assert.equal(condition(), true, 'timed out waiting for native lifecycle effect');
}
async function archiveAfterStop(store: RidePersistence, rideId: string) {
  const finalized = (await readActiveRide(store, scope.accountId, scope.motorcycleId))?.finalizedRide;
  assert.ok(finalized);
  const saveOperationId = `save-${rideId}`;
  await enqueueRideCommand(store, scope.accountId, scope.motorcycleId, {
    command: 'SAVE',
    clientRideId: rideId,
    operationId: saveOperationId,
    recordedAt: new Date(finalized.endedAt).toISOString(),
    distanceKm: finalized.distanceKm,
    durationSeconds: finalized.durationSeconds,
    ride: {
      ...finalized,
      startedAt: new Date(finalized.startedAt).toISOString(),
      endedAt: new Date(finalized.endedAt).toISOString(),
      route: finalized.route.map((entry) => ({
        ...entry, timestamp: new Date(entry.timestamp).toISOString(),
      })),
    },
  });
  await markRideSavedPending(store, scope.accountId, scope.motorcycleId, rideId);
  await archivePendingSavedRide(
    store, scope.accountId, scope.motorcycleId, rideId, saveOperationId,
  );
}

test('one Ride task/service survives Pause without GPS and ends on Stop', async () => {
  const { store } = journal();
  const native = {
    service: false, registered: false, gps: false,
    registrations: 0, subscriptions: 0, points: 0,
  };
  const coordinator = createRideActionCoordinator({
    store,
    resolveScope: () => scope,
    startTracking: async (_scope, action) => {
      if (action === 'START') {
        native.registered = true;
        native.service = true;
        native.registrations++;
      } else {
        assert.equal(native.registered, true);
        assert.equal(native.service, true);
        assert.equal(native.gps, false);
      }
    },
    stopTracking: async (_scope, action) => {
      native.gps = false;
      if (action === 'STOP') {
        native.registered = false;
        native.service = false;
      }
    },
    onLifecycleCommitted: async () => {
      const state = await resolveRideLifecycleState(store, scope);
      if (state === 'riding' && !native.gps) {
        native.gps = true;
        native.subscriptions++;
      }
    },
  });

  const started = await coordinator.execute({ action: 'START', scope, operationId: 'start' });
  await flushLifecycleEffects();
  const rideId = started.ride!.id;
  assert.deepEqual([native.service, native.registered, native.gps], [true, true, true]);
  assert.equal(await resolveRideLifecycleState(store, scope), 'riding');
  assert.equal(native.registrations, 1);

  const paused = await coordinator.execute({ action: 'PAUSE', scope, rideId, operationId: 'pause' });
  await flushLifecycleEffects();
  assert.equal(paused.ride?.status, 'paused');
  assert.deepEqual([native.service, native.registered, native.gps], [true, true, false]);
  assert.equal(await resolveRideLifecycleState(store, scope), 'paused');
  const refused = await ingestRidePoint(store, scope.accountId, scope.motorcycleId, point);
  if (refused.accepted) native.points++;
  assert.equal(native.points, 0);
  assert.equal(refused.accepted, false);
  assert.equal((await coordinator.execute({ action: 'PAUSE', scope, rideId, operationId: 'pause' })).outcome, 'duplicate');
  assert.equal(native.registrations, 1);

  const resumed = await coordinator.execute({ action: 'RESUME', scope, rideId, operationId: 'resume' });
  await flushLifecycleEffects();
  assert.equal(resumed.ride?.status, 'riding');
  assert.deepEqual([native.service, native.registered, native.gps], [true, true, true]);
  assert.equal(native.registrations, 1);
  assert.equal(native.subscriptions, 2);
  assert.equal((await coordinator.execute({ action: 'RESUME', scope, rideId, operationId: 'resume' })).outcome, 'duplicate');
  assert.equal(native.subscriptions, 2);

  const stopped = await coordinator.execute({ action: 'STOP', scope, rideId, operationId: 'stop' });
  await flushLifecycleEffects();
  assert.equal(stopped.ride?.status, 'stopped');
  assert.deepEqual([native.service, native.registered, native.gps], [false, false, false]);
  assert.equal(await resolveRideLifecycleState(store, scope), 'stopped');
  assert.equal((await coordinator.execute({ action: 'STOP', scope, rideId, operationId: 'stop' })).outcome, 'duplicate');
  assert.deepEqual([native.service, native.registered, native.gps], [false, false, false]);
});

test('a late START after Stop and Save reconciles the task to the empty journal', async () => {
  const { store } = journal();
  const startGate = deferred();
  let starts = 0;
  let stops = 0;
  let nativeTaskRunning = false;
  const coordinator = createRideActionCoordinator({
    store,
    resolveScope: () => scope,
    effectTimeoutMs: 5,
    startTracking: async () => {
      starts++;
      if (starts === 1) await startGate.promise;
      nativeTaskRunning = true;
    },
    stopTracking: async () => {
      stops++;
      nativeTaskRunning = false;
    },
  });
  const started = await coordinator.execute({ action: 'START', scope, operationId: 'late-start' });
  await waitFor(() => starts === 1);
  await coordinator.execute({
    action: 'STOP', scope, rideId: started.ride!.id, operationId: 'stop-before-start-finishes',
  });
  await waitFor(() => stops > 0);
  await archiveAfterStop(store, started.ride!.id);
  assert.equal(await readActiveRide(store, scope.accountId, scope.motorcycleId), null);

  startGate.resolve();
  await waitFor(() => stops >= 2);
  assert.equal(nativeTaskRunning, false);
});

test('late START is cleaned up after sign-out and switching to an account with no bike', async () => {
  for (const nextAccountId of [null, 'owner-two']) {
    const { store } = journal();
    const startGate = deferred();
    let starts = 0;
    let orphanStops = 0;
    let nativeTaskRunning = false;
    let selectedScope: typeof scope | null = scope;
    let signedInAccount: string | null = scope.accountId;
    const coordinator = createRideActionCoordinator({
      store,
      resolveScope: () => selectedScope,
      resolveAccountId: () => signedInAccount,
      effectTimeoutMs: 5,
      startTracking: async () => {
        starts++;
        await startGate.promise;
        nativeTaskRunning = true;
      },
      stopTracking: async () => {},
      stopOrphanedTracking: async (_oldScope, stillOrphaned) => {
        if (!await stillOrphaned()) return;
        orphanStops++;
        nativeTaskRunning = false;
      },
    });
    await coordinator.execute({ action: 'START', scope, operationId: `private-start-${nextAccountId}` });
    await waitFor(() => starts === 1);

    selectedScope = null;
    signedInAccount = nextAccountId;
    coordinator.reconcileNative(scope);
    await waitFor(() => orphanStops >= 1);
    assert.equal(await getCurrentRideScope(store), null);

    startGate.resolve();
    await waitFor(() => orphanStops >= 2);
    assert.equal(nativeTaskRunning, false);
    assert.equal(await getCurrentRideScope(store), null);
    assert.equal((await readActiveRide(store, scope.accountId, scope.motorcycleId))?.route.length, 0);
  }
});

test('a START completing after sign-out retains its origin for orphan reconciliation', async () => {
  const { store } = journal();
  const startGate = deferred();
  let startEntered = false;
  let orphanStops = 0;
  let nativeTaskRunning = false;
  let selectedScope: typeof scope | null = scope;
  let signedInAccount: string | null = scope.accountId;
  const coordinator = createRideActionCoordinator({
    store,
    resolveScope: () => selectedScope,
    resolveAccountId: () => signedInAccount,
    effectTimeoutMs: 5_000,
    startTracking: async () => {
      startEntered = true;
      await startGate.promise;
      nativeTaskRunning = true;
    },
    stopTracking: async () => {},
    stopOrphanedTracking: async (_oldScope, stillOrphaned) => {
      if (!await stillOrphaned()) return;
      orphanStops++;
      nativeTaskRunning = false;
    },
  });
  await coordinator.execute({ action: 'START', scope, operationId: 'sign-out-start-race' });
  await waitFor(() => startEntered);
  selectedScope = null;
  signedInAccount = null;
  await clearCurrentRideScope(store, scope.accountId, scope.motorcycleId);
  startGate.resolve();

  await waitFor(() => orphanStops > 0);
  assert.equal(nativeTaskRunning, false);
  assert.equal(await getCurrentRideScope(store), null);
  assert.equal((await readActiveRide(store, scope.accountId, scope.motorcycleId))?.route.length, 0);
});

test('failed orphan stop persists intent and retries successfully on foreground reconciliation', async () => {
  const { store } = journal();
  let selectedScope: typeof scope | null = scope;
  let signedInAccount: string | null = scope.accountId;
  let stopAttempts = 0;
  let nativeTaskRunning = false;
  const coordinator = createRideActionCoordinator({
    store,
    resolveScope: () => selectedScope,
    resolveAccountId: () => signedInAccount,
    effectTimeoutMs: 1_000,
    startTracking: async () => { nativeTaskRunning = true; },
    stopTracking: async () => {},
    stopOrphanedTracking: async (_oldScope, stillOrphaned) => {
      if (!await stillOrphaned()) return;
      stopAttempts++;
      if (stopAttempts === 1) throw new Error('native stop temporarily unavailable');
      nativeTaskRunning = false;
    },
  });
  await coordinator.execute({ action: 'START', scope, operationId: 'retryable-orphan-start' });
  await flushLifecycleEffects();
  selectedScope = null;
  signedInAccount = null;
  coordinator.reconcileNative(scope);
  await waitFor(() => stopAttempts === 1);

  assert.equal(await getCurrentRideScope(store), null);
  assert.deepEqual(await getOrphanedRideScope(store), scope);
  assert.equal(nativeTaskRunning, true);

  coordinator.reconcileNative();
  await waitFor(() => stopAttempts === 2);
  assert.equal(nativeTaskRunning, false);
  assert.equal(await getCurrentRideScope(store), null);
  assert.equal(await getOrphanedRideScope(store), null);
});

test('orphan cleanup rechecks scope and will not stop a newly active B Ride', async () => {
  const { store } = journal();
  const cleanupGate = deferred();
  let selectedScope: typeof scope | typeof otherScope | null = scope;
  let cleanupStarted = false;
  let nativeStops = 0;
  const startedIds: string[] = [];
  const coordinator = createRideActionCoordinator({
    store,
    resolveScope: () => selectedScope,
    resolveAccountId: () => selectedScope?.accountId ?? otherScope.accountId,
    startTracking: async (_scope, _action, rideId) => { startedIds.push(rideId); },
    stopTracking: async () => { nativeStops++; },
    stopOrphanedTracking: async (_oldScope, stillOrphaned) => {
      if (!await stillOrphaned()) return;
      cleanupStarted = true;
      await cleanupGate.promise;
      if (!await stillOrphaned()) return;
      nativeStops++;
    },
  });
  await coordinator.execute({ action: 'START', scope, operationId: 'orphan-origin-start' });
  await flushLifecycleEffects();
  selectedScope = null;
  coordinator.reconcileNative(scope);
  await waitFor(() => cleanupStarted);

  const rideB = await createActiveRide(store, otherScope.accountId, otherScope.motorcycleId, {
    id: 'new-account-live-ride', now: 50_000,
  });
  await setCurrentRideScope(store, otherScope.accountId, otherScope.motorcycleId);
  selectedScope = otherScope;
  cleanupGate.resolve();
  await waitFor(() => startedIds.includes(rideB.id));
  assert.equal(nativeStops, 0);
  assert.equal((await readActiveRide(store, otherScope.accountId, otherScope.motorcycleId))?.id, rideB.id);
  assert.equal(await getOrphanedRideScope(store), null);
});

test('a late PAUSE after Resume reconciles the same Ride back to riding', async () => {
  const { store } = journal();
  const pauseGate = deferred();
  let pauseStarted = false;
  let starts = 0;
  let nativeTaskRunning = false;
  const coordinator = createRideActionCoordinator({
    store,
    resolveScope: () => scope,
    effectTimeoutMs: 5,
    startTracking: async () => {
      starts++;
      nativeTaskRunning = true;
    },
    stopTracking: async (_scope, action) => {
      if (action === 'PAUSE' && !pauseStarted) {
        pauseStarted = true;
        await pauseGate.promise;
      }
      nativeTaskRunning = false;
    },
  });
  const started = await coordinator.execute({ action: 'START', scope, operationId: 'pause-race-start' });
  await waitFor(() => starts === 1);
  const pause = await coordinator.execute({
    action: 'PAUSE', scope, rideId: started.ride!.id, operationId: 'pause-race-pause',
  });
  assert.equal(pause.ride?.status, 'paused');
  await waitFor(() => pauseStarted);
  const resumed = await coordinator.execute({
    action: 'RESUME', scope, rideId: started.ride!.id, operationId: 'pause-race-resume',
  });
  assert.equal(resumed.ride?.status, 'riding');
  await waitFor(() => starts >= 2 && nativeTaskRunning);

  pauseGate.resolve();
  await waitFor(() => starts >= 3 && nativeTaskRunning);
  assert.equal((await readActiveRide(store, scope.accountId, scope.motorcycleId))?.status, 'riding');
});

test('a late STOP for archived Ride A cannot leave newly started Ride B stopped', async () => {
  const { store } = journal();
  const stopGate = deferred();
  let stopStarted = false;
  let stopCalls = 0;
  const startedIds: string[] = [];
  let nativeTaskRunning = false;
  const coordinator = createRideActionCoordinator({
    store,
    resolveScope: () => scope,
    effectTimeoutMs: 5,
    startTracking: async (_scope, _action, rideId) => {
      startedIds.push(rideId);
      nativeTaskRunning = true;
    },
    stopTracking: async () => {
      stopCalls++;
      if (!stopStarted) {
        stopStarted = true;
        await stopGate.promise;
      }
      nativeTaskRunning = false;
    },
  });
  const rideA = await coordinator.execute({ action: 'START', scope, operationId: 'ride-a-start' });
  await waitFor(() => startedIds.length === 1);
  await coordinator.execute({
    action: 'STOP', scope, rideId: rideA.ride!.id, operationId: 'ride-a-stop',
  });
  await waitFor(() => stopStarted);
  await archiveAfterStop(store, rideA.ride!.id);
  const rideB = await coordinator.execute({ action: 'START', scope, operationId: 'ride-b-start' });
  assert.notEqual(rideB.ride?.id, rideA.ride?.id);
  await waitFor(() => startedIds.includes(rideB.ride!.id));

  stopGate.resolve();
  await waitFor(() => startedIds.length >= 3 && nativeTaskRunning);
  assert.equal(stopCalls, 1);
  assert.equal((await readActiveRide(store, scope.accountId, scope.motorcycleId))?.id, rideB.ride!.id);
});

test('rehydration reads scoped journal before restoring subscription', async () => {
  const { store, values } = journal();
  assert.equal(await resolveRideLifecycleState(store), null);
  const coordinator = createRideActionCoordinator({
    store,
    resolveScope: () => scope,
    startTracking: async () => {},
    stopTracking: async () => {},
  });
  const started = await coordinator.execute({ action: 'START', scope, operationId: 'recreated' });
  await flushLifecycleEffects();
  assert.deepEqual(await getCurrentRideScope(store), scope);
  assert.equal(await resolveRideLifecycleState(store), 'riding');
  assert.equal(await resolveRideLifecycleState(store, otherScope), null);

  await coordinator.execute({ action: 'PAUSE', scope, rideId: started.ride!.id, operationId: 'paused' });
  await flushLifecycleEffects();
  assert.equal(await resolveRideLifecycleState(store), 'paused');
  assert.equal(await resolveRideLifecycleState(store, otherScope), null);

  values.set(activeRideKey(scope.accountId, scope.motorcycleId), '{corrupt');
  assert.equal(await resolveRideLifecycleState(store), null);
  await setCurrentRideScope(store, otherScope.accountId, otherScope.motorcycleId);
  assert.equal(await resolveRideLifecycleState(store, scope), null);
  assert.equal(await resolveRideLifecycleState(store), null);
});

test('a failed post-commit native restore cannot reject the local action or lose its command', async () => {
  const { store } = journal();
  let starts = 0;
  let restores = 0;
  const coordinator = createRideActionCoordinator({
    store,
    resolveScope: () => scope,
    startTracking: async () => { starts++; },
    stopTracking: async () => {},
    onLifecycleCommitted: async () => {
      restores++;
      if (restores === 1) throw new Error('native restore interrupted');
    },
  });
  const accepted = await coordinator.execute({
    action: 'START', scope, operationId: 'stable-start',
  });
  await flushLifecycleEffects();
  assert.equal(accepted.ride?.status, 'riding');
  assert.equal(accepted.ride?.pendingAction, null);
  const pending = await readActiveRide(store, scope.accountId, scope.motorcycleId);
  assert.equal(pending?.pendingAction, null);
  const queued = JSON.parse(
    (await store.getItem(rideCommandOutboxKey(scope.accountId, scope.motorcycleId))) ?? '[]',
  );
  assert.equal(queued[0]?.operationId, 'stable-start');
  assert.equal(await resolveRideLifecycleState(store), 'riding');

  const recovered = await coordinator.recover(scope);
  await flushLifecycleEffects();
  assert.equal(recovered?.status, 'riding');
  assert.equal(recovered?.pendingAction, null);
  assert.equal(starts, 1);
  assert.equal(restores, 1);
  const replayed = await coordinator.execute({
    action: 'START', scope, operationId: 'stable-start',
  });
  assert.equal(replayed.outcome, 'duplicate');
  assert.equal(starts, 1);
});