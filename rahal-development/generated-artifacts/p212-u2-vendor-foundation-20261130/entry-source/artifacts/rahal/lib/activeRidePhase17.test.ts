import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createActiveRide,
  finalizeActiveRide,
  getCurrentRideScope,
  ingestRidePoint,
  markFinalizedRideSaved,
  readActiveRide,
  setActiveRideStatus,
  setCurrentRideScope,
  requestRideDiscard,
  undoRideDiscard,
  expireRideDiscard,
  requestAndEnqueueRideDiscard,
  undoAndEnqueueRideDiscard,
  recoverPendingRideUndo,
  ensureRideDiscardCommand,
  setRideDiscardDeadline,
  acknowledgeRideUndo,
  markRideUndoExpired,
  markRideServerTerminalConfirmed,
  retireRideCommandAfterTerminalConfirmation,
  acknowledgeDiscardedRide,
  drainRideCommandOutbox,
  enqueueRideCommand,
  markRideSavedPending,
  readRideSavedPending,
  clearRideSavedPending,
  type RidePersistence,
} from './activeRide.ts';
import { appendHistoryOperation, drainHistoryOutbox, readHistoryOutbox, type HistoryOperation } from '@workspace/history-sync';
import { serializeRideOperation } from './rideOutbox.ts';
import { setSyncUserId } from './syncIdentity.ts';
import { rideLifecycleStatus } from './rideLifecycle.ts';

function store(values = new Map<string, string>()): RidePersistence {
  return {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async (key) => { values.delete(key); },
    getAllKeys: async () => [...values.keys()],
  };
}

const point = (timestamp: number, latitude: number, longitude: number, accuracy = 4) => ({
  latitude, longitude, accuracy, timestamp, speed: null,
});

test('active ride is durable, scoped, and start is not duplicated', async () => {
  const persistence = store();
  const first = await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-a' });
  const same = await createActiveRide(persistence, 'account-a', 'bike-a', { now: 2_000, id: 'should-not-win' });
  assert.equal(same.id, first.id);
  assert.equal((await readActiveRide(persistence, 'account-a', 'bike-a'))?.id, 'ride-a');
  assert.equal(await readActiveRide(persistence, 'account-b', 'bike-a'), null);
});

test('background ingestion buffers accepted points and rejects duplicates/noise', async () => {
  const persistence = store();
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-a' });
  const first = await ingestRidePoint(persistence, 'account-a', 'bike-a', point(2_000, 40, -73));
  assert.equal(first.accepted, true);
  const duplicate = await ingestRidePoint(persistence, 'account-a', 'bike-a', point(2_000, 40, -73));
  assert.equal(duplicate.duplicate, true);
  const noisy = await ingestRidePoint(persistence, 'account-a', 'bike-a', point(3_000, 40.000001, -73.000001));
  assert.equal(noisy.accepted, false);
  assert.equal((await readActiveRide(persistence, 'account-a', 'bike-a'))?.route.length, 1);
  // A point with no usable accuracy represents GPS loss, not route movement.
  const lost = await ingestRidePoint(persistence, 'account-a', 'bike-a', point(4_000, 40.01, -73.01, 0));
  assert.equal(lost.reason, 'accuracy');
  assert.equal((await readActiveRide(persistence, 'account-a', 'bike-a'))?.route.length, 1);
});

test('stop/finalization and local save recovery are exactly once', async () => {
  const persistence = store();
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-a' });
  await ingestRidePoint(persistence, 'account-a', 'bike-a', point(2_000, 40, -73));
  const stopped = await finalizeActiveRide(persistence, 'account-a', 'bike-a', 5_000);
  const retry = await finalizeActiveRide(persistence, 'account-a', 'bike-a', 99_000);
  assert.deepEqual(retry, stopped);
  assert.deepEqual(stopped?.startLocation, { latitude: 40, longitude: -73 });
  assert.deepEqual(stopped?.endLocation, { latitude: 40, longitude: -73 });
  assert.equal((await readActiveRide(persistence, 'account-a', 'bike-a'))?.status, 'stopped');
  assert.equal(await markFinalizedRideSaved(persistence, 'account-a', 'bike-a', 'wrong-id'), false);
  assert.equal(await markFinalizedRideSaved(persistence, 'account-a', 'bike-a', 'ride-a'), true);
  assert.equal(await markFinalizedRideSaved(persistence, 'account-a', 'bike-a', 'ride-a'), false);
  assert.equal(await readActiveRide(persistence, 'account-a', 'bike-a'), null);
  const nextRide = await createActiveRide(persistence, 'account-a', 'bike-a', { now: 100_000, id: 'ride-a-next' });
  assert.equal(nextRide.id, 'ride-a-next');
});

test('current ride scope is persisted for background recovery', async () => {
  const persistence = store();
  await setCurrentRideScope(persistence, 'account-a', 'bike-a');
  assert.deepEqual(await getCurrentRideScope(persistence), { accountId: 'account-a', motorcycleId: 'bike-a' });
});

test('rider-facing lifecycle truth distinguishes every acceptance state', () => {
  assert.equal(rideLifecycleStatus({}), 'idle');
  assert.equal(rideLifecycleStatus({ journalStatus: 'riding', appActive: true, foregroundWatcherStarted: true }), 'active');
  assert.equal(rideLifecycleStatus({ journalStatus: 'riding', appActive: false, backgroundTaskStarted: true }), 'background');
  assert.equal(rideLifecycleStatus({ journalStatus: 'riding', appActive: true }), 'interrupted');
  assert.equal(rideLifecycleStatus({ journalStatus: 'paused' }), 'interrupted');
  assert.equal(rideLifecycleStatus({ journalStatus: 'riding', hydrating: true }), 'recovering');
  assert.equal(rideLifecycleStatus({ journalStatus: 'stopped' }), 'completed');
  assert.equal(rideLifecycleStatus({ journalStatus: 'riding', failed: true }), 'failed');
  assert.notEqual(rideLifecycleStatus({ journalStatus: 'paused', appActive: false, backgroundTaskStarted: true }), 'background');
});

test('lifecycle recovery keeps one active journal and rejects points while paused', async () => {
  const persistence = store();
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-lifecycle' });
  const paused = await setActiveRideStatus(persistence, 'account-a', 'bike-a', 'paused');
  assert.equal(paused?.status, 'paused');
  const ignored = await ingestRidePoint(persistence, 'account-a', 'bike-a', point(2_000, 40, -73));
  assert.equal(ignored.reason, 'inactive');
  assert.equal((await readActiveRide(persistence, 'account-a', 'bike-a'))?.route.length, 0);
  const resumed = await setActiveRideStatus(persistence, 'account-a', 'bike-a', 'riding');
  assert.equal(resumed?.id, 'ride-lifecycle');
  assert.equal((await ingestRidePoint(persistence, 'account-a', 'bike-a', point(3_000, 40, -73))).accepted, true);
  const recovered = await readActiveRide(persistence, 'account-a', 'bike-a');
  assert.equal(recovered?.status, 'riding');
  assert.equal(recovered?.route.length, 1);
});

test('pause duration is excluded from the authoritative ride timer and resumes same ID', async () => {
  const persistence = store();
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-pause' });
  const paused = await setActiveRideStatus(persistence, 'account-a', 'bike-a', 'paused', { now: 3_000 });
  assert.equal(paused?.pausedAt, 3_000);
  const resumed = await setActiveRideStatus(persistence, 'account-a', 'bike-a', 'riding', { now: 13_000 });
  assert.equal(resumed?.id, 'ride-pause');
  assert.equal(resumed?.pausedDurationMs, 10_000);
  await ingestRidePoint(persistence, 'account-a', 'bike-a', point(14_000, 40, -73));
  const finalized = await finalizeActiveRide(persistence, 'account-a', 'bike-a', 20_000);
  assert.equal(finalized?.durationSeconds, 9);
});

test('discard window survives restart, deduplicates taps, and isolates scopes', async () => {
  const persistence = store();
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-discard' });
  await finalizeActiveRide(persistence, 'account-a', 'bike-a', 2_000);
  const first = await requestRideDiscard(persistence, 'account-a', 'bike-a', 3_000);
  const duplicate = await requestRideDiscard(persistence, 'account-a', 'bike-a', 4_000);
  assert.equal(first?.discardDeadlineAt, 13_000);
  assert.equal(duplicate?.discardDeadlineAt, 13_000);
  assert.equal((await readActiveRide(persistence, 'account-b', 'bike-a')), null);

  // Reading from a fresh process still sees the undo window.
  const restarted = await readActiveRide(persistence, 'account-a', 'bike-a');
  assert.equal(restarted?.discardState, 'undo-window');
  const undone = await undoRideDiscard(persistence, 'account-a', 'bike-a', 9_000);
  assert.equal(undone?.discardState, 'none');
  assert.equal(undone?.status, 'stopped');
  assert.equal(undone?.finalizedRide?.id, 'ride-discard');
  const requestedAgain = await requestRideDiscard(persistence, 'account-a', 'bike-a', 10_000);
  const expired = await expireRideDiscard(persistence, 'account-a', 'bike-a', 20_001);
  assert.equal(requestedAgain?.id, 'ride-discard');
  assert.equal(expired?.discardState, 'discard-pending');
  assert.equal(expired?.finalizedRide?.route.length, 0);
  assert.equal((await readActiveRide(persistence, 'account-a', 'bike-a'))?.id, 'ride-discard');
  assert.equal(await acknowledgeDiscardedRide(persistence, 'account-a', 'bike-a', 'wrong'), false);
  assert.equal(await acknowledgeDiscardedRide(persistence, 'account-a', 'bike-a', 'ride-discard'), true);
  assert.equal(await readActiveRide(persistence, 'account-a', 'bike-a'), null);
  const nextRide = await createActiveRide(persistence, 'account-a', 'bike-a', { now: 30_000, id: 'ride-discard-next' });
  assert.equal(nextRide.id, 'ride-discard-next');
});

test('DISCARD starts one server window immediately and retry/restart preserves payload and Undo', async () => {
  const durable = new Map<string, string>();
  const persistence = store(durable);
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-undo-commit' });
  await finalizeActiveRide(persistence, 'account-a', 'bike-a', 2_000);
  const first = await requestAndEnqueueRideDiscard(persistence, 'account-a', 'bike-a', 3_000);
  assert.equal(first.ride?.discardDeadlineAt, 13_000);
  assert.equal(first.command?.command, 'DISCARD');
  assert.equal(first.command?.recordedAt, new Date(3_000).toISOString());
  const repeatedTap = await requestAndEnqueueRideDiscard(persistence, 'account-a', 'bike-a', 4_000);
  assert.deepEqual(repeatedTap.command, first.command);

  // Server's response is authoritative; the UI deadline is synchronized to
  // the exact remote discardAt rather than starting another ten-second delay.
  const serverDeadline = 14_000;
  const serverWindowRide = await setRideDiscardDeadline(
    persistence, 'account-a', 'bike-a', 'ride-undo-commit', serverDeadline,
  );
  assert.equal(serverWindowRide?.discardDeadlineAt, serverDeadline);

  const undone = await undoAndEnqueueRideDiscard(persistence, 'account-a', 'bike-a', 13_999);
  assert.equal(undone.ride?.discardState, 'undo-pending');
  assert.equal(undone.command?.command, 'UNDO');
  assert.equal(undone.command?.operationId, `${first.command?.operationId}-undo`);
  const outboxKey = '@rahal/ride-command-outbox/v1/account-a/bike-a';
  const beforeRestart = JSON.parse((await persistence.getItem(outboxKey))!);
  assert.deepEqual(beforeRestart.map((command: { command: string }) => command.command), ['DISCARD', 'UNDO']);

  // Simulate server commit followed by a lost HTTP response. Both persisted
  // operations must replay with byte-identical request bodies after restart.
  const serverOperations = new Map<string, { body: string; response: unknown }>();
  let serverDiscardAt = 0;
  let serverNow = 4_000;
  let loseFirstDiscardResponse = true;
  let loseFirstUndoResponse = true;
  const send = async (command: Record<string, unknown>) => {
    const body = JSON.stringify(command);
    const operationId = String(command.operationId);
    const prior = serverOperations.get(operationId);
    if (prior) {
      assert.equal(prior.body, body);
      return prior.response;
    }
    if (command.command === 'DISCARD') {
      serverDiscardAt = serverNow + 10_000;
      const response = { session: { state: 'STOPPING', discardAt: new Date(serverDiscardAt).toISOString() } };
      serverOperations.set(operationId, { body, response });
      if (loseFirstDiscardResponse) {
        loseFirstDiscardResponse = false;
        throw new Error('response lost after server commit');
      }
      return response;
    }
    assert.equal(command.command, 'UNDO');
    assert.ok(serverNow < serverDiscardAt);
    const response = { session: { state: 'STOPPING', discardAt: null } };
    serverOperations.set(operationId, { body, response });
    if (loseFirstUndoResponse) {
      loseFirstUndoResponse = false;
      throw new Error('Undo response lost after server commit');
    }
    return response;
  };
  await assert.rejects(drainRideCommandOutbox(persistence, 'account-a', 'bike-a', send));

  const restarted = store(durable);
  await ensureRideDiscardCommand(restarted, 'account-a', 'bike-a');
  serverNow = 13_999;
  await assert.rejects(drainRideCommandOutbox(restarted, 'account-a', 'bike-a', send));
  const replayedAfterRestart = store(durable);
  await drainRideCommandOutbox(replayedAfterRestart, 'account-a', 'bike-a', send);
  assert.equal(serverOperations.size, 2);
  assert.equal(serverDiscardAt, serverNow + 1);
  const undoConfirmed = await acknowledgeRideUndo(
    restarted, 'account-a', 'bike-a', 'ride-undo-commit', undone.command!.operationId,
  );
  assert.equal(undoConfirmed?.discardState, 'none');
  assert.equal((await readActiveRide(restarted, 'account-a', 'bike-a'))?.id, 'ride-undo-commit');
});

test('recovery enqueues the same durable DISCARD payload after a crash before enqueue', async () => {
  const durable = new Map<string, string>();
  const persistence = store(durable);
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-discard-recover' });
  await finalizeActiveRide(persistence, 'account-a', 'bike-a', 2_000);
  const pending = await requestRideDiscard(persistence, 'account-a', 'bike-a', 3_000);
  assert.equal(await persistence.getItem('@rahal/ride-command-outbox/v1/account-a/bike-a'), null);

  const restarted = store(durable);
  const recovered = await ensureRideDiscardCommand(restarted, 'account-a', 'bike-a');
  assert.equal(recovered.command?.operationId, pending?.discardOperationId);
  assert.equal(recovered.command?.recordedAt, new Date(3_000).toISOString());
  const repeatedRecovery = await ensureRideDiscardCommand(restarted, 'account-a', 'bike-a');
  assert.deepEqual(repeatedRecovery.command, recovered.command);
});

test('expired offline Undo stays durable until terminal proof, then unblocks a new START', async () => {
  const durable = new Map<string, string>();
  const persistence = store(durable);
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-expired-undo' });
  await finalizeActiveRide(persistence, 'account-a', 'bike-a', 2_000);
  const discard = await requestAndEnqueueRideDiscard(persistence, 'account-a', 'bike-a', 3_000);
  const serverDeadline = 13_000;
  await setRideDiscardDeadline(persistence, 'account-a', 'bike-a', 'ride-expired-undo', serverDeadline);
  const undo = await undoAndEnqueueRideDiscard(persistence, 'account-a', 'bike-a', 12_999);
  assert.equal(undo.ride?.discardState, 'undo-pending');
  assert.equal(undo.ride?.undoExpired, false);
  assert.equal(undo.command?.recordedAt, new Date(12_999).toISOString());
  assert.equal(undo.ride?.discardDeadlineAt, serverDeadline);

  // The device restarts while still offline; recovery must preserve the exact
  // Undo id and recordedAt before attempting the delayed delivery.
  const beforeDelivery = store(durable);
  const recoveredUndo = await recoverPendingRideUndo(beforeDelivery, 'account-a', 'bike-a');
  assert.equal(recoveredUndo.command?.operationId, undo.command?.operationId);
  assert.equal(recoveredUndo.command?.recordedAt, undo.command?.recordedAt);
  const serverNow = serverDeadline;
  await assert.rejects(drainRideCommandOutbox(beforeDelivery, 'account-a', 'bike-a', async (command) => {
    if (command.command === 'DISCARD') return { session: { state: 'STOPPING', discardAt: new Date(serverDeadline).toISOString() } };
    assert.equal(command.command, 'UNDO');
    assert.ok(serverNow >= serverDeadline);
    throw Object.assign(new Error('Undo window expired'), { status: 409, data: { code: 'UNDO_EXPIRED' } });
  }));
  const failed = await markRideUndoExpired(
    beforeDelivery,
    'account-a',
    'bike-a',
    'ride-expired-undo',
    undo.command!.operationId,
  );
  assert.equal(failed?.undoExpired, true);

  // The API rejection proves the deadline passed, not that the terminal
  // transition completed. Keep the poison at the head until authoritative GET.
  assert.equal(await retireRideCommandAfterTerminalConfirmation(
    persistence, 'account-a', 'bike-a', 'ride-expired-undo', 'DISCARDED', undo.command!.operationId,
  ), false);
  const retained = JSON.parse((await persistence.getItem('@rahal/ride-command-outbox/v1/account-a/bike-a'))!);
  assert.deepEqual(retained.map((command: { command: string }) => command.command), ['UNDO']);
  const restarted = store(durable);
  assert.equal((await readActiveRide(restarted, 'account-a', 'bike-a'))?.undoExpired, true);
  assert.equal((await recoverPendingRideUndo(restarted, 'account-a', 'bike-a')).command, null);

  // Only a terminal response from GET authorizes retirement and local cleanup.
  await markRideServerTerminalConfirmed(
    restarted, 'account-a', 'bike-a', 'ride-expired-undo', 'DISCARDED',
  );
  assert.equal(await retireRideCommandAfterTerminalConfirmation(
    restarted, 'account-a', 'bike-a', 'ride-expired-undo', 'DISCARDED', undo.command!.operationId,
  ), true);
  assert.equal(await acknowledgeDiscardedRide(restarted, 'account-a', 'bike-a', 'ride-expired-undo'), true);
  const nextRide = await createActiveRide(restarted, 'account-a', 'bike-a', { now: 20_000, id: 'ride-after-expired-undo' });
  const start = await enqueueRideCommand(restarted, 'account-a', 'bike-a', {
    command: 'START', motorcycleId: 'bike-a', startedAt: new Date(nextRide.startedAt).toISOString(),
  });
  assert.equal(start.clientRideId, 'ride-after-expired-undo');
  const sent: string[] = [];
  await drainRideCommandOutbox(restarted, 'account-a', 'bike-a', async (command) => {
    sent.push(`${command.command}:${command.clientRideId}`);
  });
  assert.deepEqual(sent, ['START:ride-after-expired-undo']);
  assert.ok(discard.command);
});

test('ride command outbox replays in order and retains failed operation per scope', async () => {
  const persistence = store();
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-commands' });
  const first = await enqueueRideCommand(persistence, 'account-a', 'bike-a', { command: 'START' });
  await enqueueRideCommand(persistence, 'account-a', 'bike-a', { command: 'STOP' });
  const seen: string[] = [];
  await assert.rejects(drainRideCommandOutbox(persistence, 'account-a', 'bike-a', async (command) => {
    seen.push(command.command);
    throw new Error('offline');
  }));
  assert.deepEqual(seen, ['START']);
  const replayed: string[] = [];
  await drainRideCommandOutbox(persistence, 'account-a', 'bike-a', async (command) => {
    replayed.push(command.command);
  });
  assert.deepEqual(replayed, ['START', 'STOP']);
  assert.equal(first.clientRideId, 'ride-commands');
  assert.equal(await drainRideCommandOutbox(persistence, 'account-b', 'bike-a', async () => undefined), true);
});

test('saved-pending marker reconciles exact ride without crossing accounts', async () => {
  const persistence = store();
  await createActiveRide(persistence, 'account-a', 'bike-a', { now: 1_000, id: 'ride-save-pending' });
  await finalizeActiveRide(persistence, 'account-a', 'bike-a', 2_000);
  await markRideSavedPending(persistence, 'account-a', 'bike-a', 'ride-save-pending');
  assert.equal(await readRideSavedPending(persistence, 'account-a', 'bike-a'), 'ride-save-pending');
  assert.equal(await readRideSavedPending(persistence, 'account-b', 'bike-a'), null);
  // A retry/restart can clear only the exact account+bike marker after the
  // server has already acknowledged SAVE.
  // An ID-less legacy clear fails closed while a live journal is still
  // present; exact confirmation can clear only its own marker.
  await clearRideSavedPending(persistence, 'account-a', 'bike-a');
  assert.equal(await readRideSavedPending(persistence, 'account-a', 'bike-a'), 'ride-save-pending');
  await clearRideSavedPending(persistence, 'account-a', 'bike-a', 'ride-save-pending');
  assert.equal(await readRideSavedPending(persistence, 'account-a', 'bike-a'), null);
  assert.equal((await readActiveRide(persistence, 'account-a', 'bike-a'))?.id, 'ride-save-pending');
});

test('finalized ride outbox survives offline customFetch and replays once with stable IDs and ISO timestamps', async () => {
  const persistence = store();
  const userId = 'account-outbox';
  setSyncUserId(userId);
  await createActiveRide(persistence, userId, 'bike-a', { now: Date.UTC(2026, 0, 1, 10, 0, 0), id: 'ride-outbox' });
  await ingestRidePoint(persistence, userId, 'bike-a', point(Date.UTC(2026, 0, 1, 10, 1, 0), 40, -73));
  const finalized = await finalizeActiveRide(persistence, userId, 'bike-a', Date.UTC(2026, 0, 1, 10, 2, 0));
  assert.ok(finalized);

  await appendHistoryOperation(persistence, userId, {
    kind: 'ride',
    id: finalized!.id,
    value: finalized,
  });
  const beforeReplay = (await readHistoryOutbox(persistence, userId))[0];
  assert.ok(beforeReplay?.operationId);

  let attempts = 0;
  let requestBody: Record<string, any> | null = null;
  type TestTransport = (url: string, options: { body?: unknown }) => Promise<unknown>;
  const offlineTransport: TestTransport = async () => {
    attempts += 1;
    throw new TypeError('Failed to fetch');
  };
  const deliver = (transport: TestTransport) => async (operation: HistoryOperation): Promise<void> => {
    const request = serializeRideOperation(operation);
    await transport(request.url, request.options);
  };
  await drainHistoryOutbox(persistence, userId, deliver(offlineTransport));
  const retained = (await readHistoryOutbox(persistence, userId))[0];
  assert.equal(attempts, 1);
  assert.equal(retained?.operationId, beforeReplay.operationId);

  const onlineTransport: TestTransport = async (_url, options) => {
    attempts += 1;
    requestBody = JSON.parse(String(options?.body));
    return undefined;
  };
  await drainHistoryOutbox(persistence, userId, deliver(onlineTransport));
  assert.equal(attempts, 2);
  assert.equal((await readHistoryOutbox(persistence, userId)).length, 0);
  const sent = requestBody as unknown as Record<string, any>;
  assert.equal(sent.operationId, beforeReplay.operationId);
  assert.equal(sent.data.clientRequestId, finalized!.id);
  assert.equal(sent.data.startedAt, new Date(finalized!.startedAt).toISOString());
  assert.equal(sent.data.endedAt, new Date(finalized!.endedAt).toISOString());
  assert.equal(sent.data.route[0].timestamp, new Date(finalized!.route[0].timestamp).toISOString());
  assert.deepEqual(sent.data.startLocation, finalized!.startLocation);
  assert.deepEqual(sent.data.endLocation, finalized!.endLocation);
  await drainHistoryOutbox(persistence, userId, deliver(onlineTransport));
  assert.equal(attempts, 2);
  setSyncUserId(null);
});

const malformedTimestamps: Array<[string, unknown]> = [
  ['undefined', undefined], ['null', null], ['numeric string', '2000'],
  ['nonnumeric string', 'invalid'], ['true', true], ['false', false],
  ['zero', 0], ['negative', -1], ['NaN', NaN],
  ['positive infinity', Infinity], ['negative infinity', -Infinity],
  ['object', {}], ['array', []], ['bigint', 2000n], ['symbol', Symbol('timestamp')],
];

for (const [label, timestamp] of [['missing', undefined], ...malformedTimestamps] as Array<[string, unknown]>) {
  test(`journal rejects ${label} timestamps without writing empty or populated ride state`, async () => {
    const durable = new Map<string, string>();
    let writes = 0;
    const persistence = {
      ...store(durable),
      setItem: async (key: string, value: string) => { writes += 1; durable.set(key, value); },
    };
    await createActiveRide(persistence, 'timestamp-account', 'timestamp-bike',
      { now: 1000, id: 'timestamp-ride' });
    const { timestamp: _timestamp, ...position } = point(2000, 40, -73);
    const malformed = { ...position, ...(label === 'missing' ? {} : { timestamp }) };
    for (const populated of [false, true]) {
      if (populated) {
        const first = await ingestRidePoint(persistence, 'timestamp-account', 'timestamp-bike', point(2000.125, 40, -73));
        assert.equal(first.accepted, true);
        assert.equal(first.ride?.route[0].timestamp, 2000.125);
      }
      const before = new Map(durable);
      const beforeRide = await readActiveRide(persistence, 'timestamp-account', 'timestamp-bike');
      const beforeWrites = writes;
      const result = await ingestRidePoint(persistence, 'timestamp-account', 'timestamp-bike',
        malformed as Parameters<typeof ingestRidePoint>[3]);
      assert.deepEqual(result, { accepted: false, reason: 'timestamp', distanceMeters: 0, ride: beforeRide });
      assert.equal(writes, beforeWrites);
      assert.deepEqual(durable, before);
      assert.deepEqual(await readActiveRide(store(durable), 'timestamp-account', 'timestamp-bike'), beforeRide);
    }
    const valid = await ingestRidePoint(persistence, 'timestamp-account', 'timestamp-bike', point(12_000.25, 40.001, -73));
    assert.equal(valid.accepted, true);
    assert.ok(valid.distanceMeters > 100);
    assert.equal(valid.ride?.route.length, 2);
    assert.equal(valid.ride?.lastSeenAt, 12_000.25);
  });
}

test('invalid timestamps are rejected before route-key access', async () => {
  const persistence = store();
  await createActiveRide(persistence, 'timestamp-order', 'bike', { now: 1000, id: 'ride' });
  const malformed = {
    ...point(NaN, 40, -73),
    get latitude(): number { throw new Error('route key must not read coordinates'); },
  };
  const result = await ingestRidePoint(persistence, 'timestamp-order', 'bike', malformed);
  assert.equal(result.reason, 'timestamp');
  assert.equal(result.ride?.lastSeenAt, null);
});

test('timestamp repair preserves paused/stopped, duplicate, pre-start and scope isolation behavior', async () => {
  const durable = new Map<string, string>();
  const persistence = store(durable);
  for (const [account, bike] of [['timestamp-scope', 'bike-a'], ['timestamp-scope', 'bike-b'], ['other-account', 'bike-a']]) {
    await createActiveRide(persistence, account, bike, { now: 1000, id: `${account}:${bike}` });
  }
  const before = new Map(durable);
  assert.equal((await ingestRidePoint(persistence, 'timestamp-scope', 'bike-a', point(999, 40, -73))).reason,
    'before-ride-start');
  assert.deepEqual(durable, before);
  assert.equal((await ingestRidePoint(persistence, 'timestamp-scope', 'bike-a', point(1000, 40, -73))).accepted, true);
  assert.equal((await ingestRidePoint(persistence, 'timestamp-scope', 'bike-a', point(1000, 40, -73))).duplicate, true);
  assert.equal((await readActiveRide(persistence, 'timestamp-scope', 'bike-b'))?.route.length, 0);
  assert.equal((await readActiveRide(persistence, 'other-account', 'bike-a'))?.route.length, 0);
  assert.equal((await ingestRidePoint(persistence, 'absent-account', 'bike-a', point(2000, 40, -73))).reason, 'inactive');
  await setActiveRideStatus(persistence, 'timestamp-scope', 'bike-a', 'paused', { now: 2000 });
  const paused = new Map(durable);
  assert.equal((await ingestRidePoint(persistence, 'timestamp-scope', 'bike-a', point(NaN, 40, -73))).reason, 'inactive');
  assert.deepEqual(durable, paused);
  await setActiveRideStatus(persistence, 'timestamp-scope', 'bike-a', 'riding', { now: 3000 });
  await finalizeActiveRide(persistence, 'timestamp-scope', 'bike-a', 4000);
  const stopped = new Map(durable);
  assert.equal((await ingestRidePoint(persistence, 'timestamp-scope', 'bike-a', point(5000, 40.001, -73))).reason, 'inactive');
  assert.deepEqual(durable, stopped);
});