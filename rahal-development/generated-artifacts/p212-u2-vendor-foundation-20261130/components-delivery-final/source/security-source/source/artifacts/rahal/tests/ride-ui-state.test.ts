import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync('app/(tabs)/ride.tsx', 'utf8');

test('completed ride keeps a confirmation summary and offers sharing/new ride', () => {
  assert.match(source, /type RideCompletion = \{ status: 'saved' \| 'discarded'; ride: SavedRide \}/);
  assert.match(source, /const presentSavedOnDevice = \(ride: SavedRide\) => \{/);
  assert.match(source, /setCompletion\(\{ status: 'saved', ride \}\)/);
  assert.match(source, /Share\.share/);
  assert.match(source, /Start another ride/);
  assert.match(source, /ابدأ رحلة جديدة/);
  assert.match(source, /testID=\{`ride-\$\{completion\.status\}-confirmation`\}/);
  assert.match(source, /disabled=\{savedPending\}/);
});

test('discard acknowledgement returns to idle with a visible discarded completion', () => {
  assert.match(source, /terminal === 'DISCARDED'/);
  assert.match(source, /setCompletion\(\{ status: 'discarded', ride: confirmation\.ride \}\)/);
  assert.match(source, /locale\.startsWith\('ar'\) \? 'تم تجاهل الرحلة' : 'Ride discarded'/);
  assert.match(source, /ride-\$\{completion\.status\}-confirmation/);
  assert.match(source, /const DISCARD_WINDOW_MS|undoDiscard/);
  assert.match(source, /const submitExpiredDiscard = async/);
  assert.match(source, /action: 'DISCARD'/);
  assert.match(readFileSync('lib/rideActionCoordinator.ts', 'utf8'), /requestAndEnqueueRideDiscard/);
  assert.match(source, /undoAndEnqueueRideDiscard/);
});

test('discard and undo are sent immediately into the server-owned recovery window', () => {
  const discard = source.match(/const discard = async \(\) => \{([\s\S]*?)\n  \};/);
  const undo = source.match(/const undoDiscard = async \(\) => \{([\s\S]*?)\n  \};/);
  assert.ok(discard);
  assert.ok(undo);
  assert.match(discard[1], /coordinator\(\)\.execute/);
  assert.match(discard[1], /action: 'DISCARD'/);
  assert.match(readFileSync('lib/rideActionCoordinator.ts', 'utf8'), /onQueued/);
  assert.match(undo[1], /undoAndEnqueueRideDiscard/);
  assert.match(undo[1], /drainCommands/);
  assert.match(source, /setRideDiscardDeadline/);
});

test('save is blocked throughout undo and reports why', () => {
  const save = source.match(/const save = async \(\) => \{([\s\S]*?)\n  \};/);
  assert.ok(save);
  assert.match(save[1], /discardState !== 'none'/);
  assert.ok(save[1].indexOf("discardState !== 'none'") < save[1].indexOf("command: 'SAVE'"));
  assert.match(source, /disabled=\{savedPending \|\| discardState !== 'none'\}/);
  assert.match(source, /t\('ride\.saveUndoWindow'\)/);
  assert.match(source, /t\(activeRideRef\.current\?\.undoExpired \? 'ride\.undoExpiredPending' : 'ride\.undoPending'\)/);
});

test('Save archives the Ride only after its stable command is durably queued', () => {
  const save = source.match(/const save = async \(\) => \{([\s\S]*?)\n  \};/);
  assert.ok(save);
  assert.match(save[1], /let saveOperationId = `ride-save-\$\{finalized\.id\}`/);
  assert.match(save[1], /saveOperationId = existingSave\?\.operationId \?\? saveOperationId/);
  assert.match(save[1], /command: 'SAVE',\s*operationId: saveOperationId/);
  assert.match(save[1], /await archivePendingSavedRide/);
  assert.match(save[1], /presentSavedOnDevice\(finalized\)/);
  assert.ok(save[1].indexOf("command: 'SAVE'") < save[1].indexOf('await archivePendingSavedRide'));
  assert.ok(save[1].indexOf('await archivePendingSavedRide') < save[1].indexOf('presentSavedOnDevice(finalized)'));
  assert.ok(save[1].indexOf('presentSavedOnDevice(finalized)') < save[1].indexOf('void drainCommands'));
  assert.doesNotMatch(save[1], /await drainCommands/);
  assert.doesNotMatch(save[1], /await coordinator\(\)\.recover/);
  assert.match(source, /t\('ride\.savedOnDevice'\)/);
});

test('paused speed is zero and production status is human-readable', () => {
  assert.match(source, /const displayedSpeedKmh = state === 'paused' \? 0 : speedKmh/);
  assert.match(source, /Math\.round\(displayedSpeedKmh\)/);
  assert.doesNotMatch(source, /ride\.foregroundOnly/);
  assert.match(source, /t\('ride\.gpsActive'\)/);
});

test('lifecycle actions publish the local journal before tracking effects', () => {
  const coordinator = readFileSync('lib/rideActionCoordinator.ts', 'utf8');
  assert.match(coordinator, /onLocalCommitted\?:/);
  const execute = coordinator.slice(coordinator.indexOf('execute: (request: RideActionRequest)'));
  assert.ok(execute.indexOf('deps.onLocalCommitted?.(scope, action, ride)') <
    execute.indexOf('scheduleNativeReconciliation()'));
  assert.match(coordinator, /lifecycleEffectQueue = lifecycleEffectQueue\.then\(run, run\)/);
  assert.match(coordinator, /const readCurrentNativeTarget = async/);
  assert.match(coordinator, /const completedLate = \(\) => scheduleNativeReconciliation\(target\?\.scope \?\? originScope\)/);
  assert.match(coordinator, /const currentOrigin = originScope \?\? target\.scope/);
  assert.match(coordinator, /const afterNativeEffect = await readCurrentNativeTarget\(currentOrigin\)/);
  assert.match(coordinator, /resolveAccountId\?: \(\) => string \| null/);
  assert.match(coordinator, /setOrphanedRideScope\(store, target\.scope\.accountId, target\.scope\.motorcycleId\)/);
  assert.match(coordinator, /clearCurrentRideScope\(store, target\.scope\.accountId, target\.scope\.motorcycleId\)/);
  assert.match(source, /setOrphanedRideScope\(\s*storage, previousScope\.accountId, previousScope\.motorcycleId/);
  assert.match(source, /onLocalCommitted: \(scope, action, ride\) =>/);
  assert.match(source, /stopOrphanedTracking: async \(_previousScope, stillOrphaned\)/);
  assert.match(source, /isCurrentScope\(scope, actionGeneration\)/);
  assert.match(source, /window\.addEventListener\('online', onOnline\)/);
});

test('expired active discards enter local Trash before server acknowledgement', () => {
  assert.match(source, /moveExpiredDiscardToTrash\(storage, scope\.accountId, scope\.motorcycleId\)/);
  assert.doesNotMatch(source, /expireRideDiscard\(/);
  assert.match(source, /markRideTrashServerDiscarded/);
  assert.match(source, /retireTrashedRideUndo/);
  const expiry = source.match(/const submitExpiredDiscard = async[\s\S]*?^\s*\};/m);
  assert.ok(expiry);
  assert.match(expiry[0], /await moveExpiredDiscardToTrash/);
  assert.doesNotMatch(expiry[0], /acknowledgeDiscardedRide/);
});

test('RESTORE responses and recovery GETs acknowledge only the matching restored Ride', () => {
  assert.match(source, /import \{\s*[\s\S]*?acknowledgeRideTrashRestore,/);
  assert.match(source, /command\.command === 'RESTORE'[\s\S]*?session\?\.state === 'STOPPING'[\s\S]*?session\?\.discardAt == null/);
  assert.match(source, /localRide\?\.id === clientRideId && localRide\.restoreOperationId &&\s*terminal === 'STOPPING' && response\.session\?\.discardAt == null/);
  assert.match(source, /if \(localRide\?\.id === clientRideId && localRide\.restoreOperationId\) return false/);
  const acknowledge = source.match(/const acknowledgeRestoredRide = async[\s\S]*?^\s*\};/m);
  assert.ok(acknowledge);
  assert.match(acknowledge[0], /ride\.id !== clientRideId/);
  assert.match(acknowledge[0], /ride\.restoreOperationId !== restoreOperationId/);
  assert.match(acknowledge[0], /acknowledgeRideTrashRestore\(/);
  assert.match(readFileSync('lib/activeRide.ts', 'utf8'), /ride\.restoreOperationId !== restoreOperationId/);
});

test('hydration projects the local journal before detached recovery', () => {
  const hydration = source.match(/\/\/ Project the local journal immediately[\s\S]*?\/\/ The background task owns GPS/);
  assert.ok(hydration);
  assert.ok(hydration[0].indexOf('recoverPendingSavedRideHandoff(storage, scope.accountId, scope.motorcycleId)') <
    hydration[0].indexOf('return readActiveRide(storage, scope.accountId, scope.motorcycleId)'));
  assert.ok(hydration[0].indexOf('return readActiveRide(storage, scope.accountId, scope.motorcycleId)') <
    hydration[0].indexOf('await coordinator().recover(scope)'));
  assert.match(source, /listPendingSavedRides\(storage, scope\.accountId, scope\.motorcycleId\)/);
  assert.match(source, /setPendingSavedCount\(waitingSaved\.length\)/);
  assert.match(source, /disabled=\{hydrating \|\| resetting \|\| journalUnavailable\}/);
  assert.match(source, /onPress=\{\(\) => void save\(\)\} disabled=\{savedPending \|\| discardState !== 'none'\}/);
  assert.match(source, /onPress=\{\(\) => void \(discardState === 'undo-window' \? undoDiscard\(\) : discard\(\)\)\} disabled=\{savedPending\}/);
  assert.match(source, /if \(savedPending\) return;\s*const scope = scopeRef\.current/);
});

test('new ride action clears completion without changing the durable journal flow', () => {
  assert.match(source, /const startAnotherRide = \(\) => \{\s*if \(savedPending\) return;\s*setCompletion\(null\)/);
  assert.match(source, /coordinator\(\)\.execute\(\{ action: 'START', scope \}\)/);
  assert.match(readFileSync('lib/activeRide.ts', 'utf8'), /distanceKm: ride\.finalizedRide!\.distanceKm/);
});

test('Reset Ride is a local-only projection that preserves the journal', () => {
  assert.match(source, /testID="ride-reset"/);
  assert.match(source, /Alert\.alert\(t\('ride\.resetTitle'\)/);
  assert.match(source, /if \(snapshot\.ride\) \{/);
  const reset = source.match(/const resetRide = async[\s\S]*?^\s*\};/m);
  assert.ok(reset);
  assert.doesNotMatch(reset[0], /drainCommands|syncNativeRide|readNativeTaskStatus/);
  assert.match(reset[0], /snapshot\.hasBlockingPendingWork/);
  const coordinator = readFileSync('lib/rideActionCoordinator.ts', 'utf8');
  const execute = coordinator.slice(coordinator.indexOf('execute: (request: RideActionRequest)'));
  assert.ok(execute.indexOf("if (action === 'RESET')") < execute.indexOf('recoverPending(scope)'));
});

test('archived saves remain local-first, visible per Ride, and do not block a new Ride', () => {
  const coordinator = readFileSync('lib/rideActionCoordinator.ts', 'utf8');
  assert.match(coordinator, /snapshot\.ride \|\| snapshot\.hasBlockingPendingWork && !finalizedLocalWork/);
  assert.doesNotMatch(coordinator, /snapshot\.ride \|\| snapshot\.hasPendingWork/);
  assert.match(source, /testID="ride-pending-sync"/);
  assert.match(source, /pendingSavedIds\.includes\(completion\.ride\.id\)/);
  assert.match(source, /t\('ride\.syncedWithServer'\)/);
  assert.match(source, /disabled=\{hydrating \|\| resetting \|\| journalUnavailable\}/);
  assert.match(readFileSync('lib/activeRide.ts', 'utf8'), /canStart: !ride && \(!hasPendingWork \|\| pendingWorkIsOnlyArchivedSaves\)/);
});

test('old SAVE acknowledgements only retire the matching archived Ride', () => {
  const reconcile = source.match(/const reconcilePendingSaves = async[\s\S]*?^  \};/m);
  assert.ok(reconcile);
  assert.match(reconcile[0], /for \(const archived of pending\)/);
  assert.match(reconcile[0], /clientRideId: archived\.clientRideId/);
  assert.match(reconcile[0], /retireConfirmedSavedRideCommand/);
  assert.match(reconcile[0], /acknowledgePendingSavedRide\([\s\S]*?archived\.saveOperationId/);
  assert.ok(reconcile[0].indexOf('retireConfirmedSavedRideCommand') <
    reconcile[0].indexOf('acknowledgePendingSavedRide'));
  assert.match(reconcile[0], /response\.session\?\.state === 'SAVED'[\s\S]*?retireConfirmedSavedRideCommand[\s\S]*?acknowledgePendingSavedRide/);
  assert.doesNotMatch(reconcile[0], /setCompletion|clearCurrentRideScope|setRideState/);
  const delivery = source.match(/drainRideCommandOutbox\([\s\S]*?async \(command\) => \{([\s\S]*?)\n        return response;/);
  assert.ok(delivery);
  assert.doesNotMatch(delivery[1], /retireConfirmedSavedRideCommand/);
});

test('legacy stopped SAVE markers retain local controls without server reconciliation', () => {
  assert.doesNotMatch(source, /recoverSavedHandoff|reconcileLegacySavedRide/);
  const hydration = source.match(/\/\/ Project the local journal immediately[\s\S]*?\/\/ The background task owns GPS/);
  assert.ok(hydration);
  assert.doesNotMatch(hydration[0], /getRideState/);
  assert.match(hydration[0], /handoff\?\.handoffStatus === 'server-reconciliation-required'/);
  assert.doesNotMatch(hydration[0], /setSavedPending\(true\)/);
  assert.match(source, /command: 'SAVE'/);
});

test('only explicit sync intents trigger background outbox drains', () => {
  assert.doesNotMatch(source, /onQueued:\s*\(scope/);
  assert.match(source, /if \(command\.command === 'SAVE'\) return !confirmedIds\.has\(command\.clientRideId\)/);
  assert.match(source, /\['DISCARD', 'UNDO', 'RESTORE', 'DELETE_SAVED', 'RESTORE_SAVED'\]\.includes\(command\.command\)/);
  assert.match(source, /entry\.state === 'pending' && entry\.syncStatus !== 'synced'/);
  assert.match(source, /archived\.state === 'confirmed' \|\| archived\.syncStatus === 'synced'/);
  for (const name of ['start', 'pause', 'resume', 'stop']) {
    const action = source.match(new RegExp(`const ${name} = async \\(\\) => \\{([\\s\\S]*?)\\n  \\};`));
    assert.ok(action, `missing ${name} action`);
    assert.doesNotMatch(action[1], /drainCommands/);
  }
  assert.match(source, /if \(hasSyncIntent\) await drainCommands/);
});

test('Ride screen links to saved rides for the selected motorcycle', () => {
  assert.match(source, /testID="ride-saved-rides-link"/);
  assert.match(source, /pathname: '\/ride-history\/\[id\]', params: \{ id: selectedMotorcycle\.id \}/);
  assert.match(readFileSync('localization/index.ts', 'utf8'), /ride\.savedRidesLink/);
});

test('older terminal confirmations cannot release or project over a newer live Ride', () => {
  const savedTerminal = source.match(/if \(terminal === 'SAVED'\) \{([\s\S]*?)\n      \}/);
  assert.ok(savedTerminal);
  assert.match(savedTerminal[1], /acknowledgePendingSavedRide/);
  assert.doesNotMatch(savedTerminal[1], /clearCurrentRideScope|setCompletion|setRideState|activeRideRef\.current = null/);
  assert.match(source, /localRide\.status !== 'stopped' &&\s*!localRide\.serverTerminalConfirmed\) return false/);
  const coordinator = readFileSync('lib/rideActionCoordinator.ts', 'utf8');
  assert.match(coordinator, /snapshot\.ride \|\| snapshot\.hasBlockingPendingWork && !finalizedLocalWork/);
});

test('GPS callbacks are fenced by the current Ride identity and start timestamp', () => {
  const receive = source.match(/const receivePoint = async \(point: GpsPoint\) => \{([\s\S]*?)\n  \};/);
  assert.ok(receive);
  assert.match(receive[1], /point\.timestamp < currentRide\.startedAt/);
  assert.match(receive[1], /result\.ride\?\.id !== expectedRideId/);
});

test('Reset Ride prompts exist in all three locales', () => {
  const catalog = readFileSync('localization/index.ts', 'utf8');
  for (const label of ['Reset Ride', 'إعادة الضبط', 'Sürüşü sıfırla']) {
    assert.ok(catalog.includes(label));
  }
});