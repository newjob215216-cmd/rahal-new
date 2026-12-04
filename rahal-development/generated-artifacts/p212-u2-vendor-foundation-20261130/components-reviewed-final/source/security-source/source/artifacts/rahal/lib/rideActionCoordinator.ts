import {
  clearQueuedRideAction,
  clearCurrentRideScope,
  clearOrphanedRideScope,
  commitRideLifecycleAction,
  CURRENT_RIDE_SCOPE_KEY,
  enqueueRideCommand,
  ensureRideDiscardCommand,
  getCurrentRideScope,
  getOrphanedRideScope,
  inspectRideUiReset,
  readActiveRide,
  rideCommandOutboxKey,
  rideSavedPendingKey,
  requestAndEnqueueRideDiscard,
  setOrphanedRideScope,
  setCurrentRideScope,
  type ActiveRide,
  type RideCommand,
  type RidePersistence,
} from './activeRide.ts';

export type RideActionScope = { accountId: string; motorcycleId: string };
export type RideActionRequest = {
  action: 'START' | 'PAUSE' | 'RESUME' | 'STOP' | 'DISCARD' | 'RESET';
  scope: RideActionScope;
  /** Required for all state-changing actions except START. */
  rideId?: string;
  /** A platform callback may replay this ID, never reuse it for a new intent. */
  operationId?: string;
};
export type RideActionResult = {
  outcome: 'queued' | 'duplicate' | 'inspected';
  ride: ActiveRide | null;
  command: RideCommand | null;
  hasPendingWork?: boolean;
  hasBlockingPendingWork?: boolean;
};

type RideRuntime = {
  startTracking: (
    scope: RideActionScope, action: 'START' | 'RESUME', rideId: string,
  ) => Promise<void>;
  stopTracking: (
    scope: RideActionScope, action: 'PAUSE' | 'STOP', rideId: string | null,
  ) => Promise<void>;
  /** Project a durable local transition to the screen before native or remote work. */
  onLocalCommitted?: (
    scope: RideActionScope,
    action: 'START' | 'PAUSE' | 'RESUME' | 'STOP',
    ride: ActiveRide,
  ) => void;
  /** Reconcile the native subscription only after the scoped journal commit. */
  onLifecycleCommitted?: (
    scope: RideActionScope,
    action: 'START' | 'PAUSE' | 'RESUME' | 'STOP',
    rideId: string,
  ) => Promise<void>;
  onEffectError?: (
    scope: RideActionScope,
    action: 'START' | 'PAUSE' | 'RESUME' | 'STOP',
    error: unknown,
  ) => void;
  resolveAccountId?: () => string | null;
  stopOrphanedTracking?: (
    previousScope: RideActionScope,
    stillOrphaned: () => Promise<boolean>,
  ) => Promise<void>;
  effectTimeoutMs?: number;
};
type RideActionDependencies = RideRuntime & {
  store: RidePersistence;
  /** Must resolve the current authenticated account AND selected motorcycle. */
  resolveScope: () => Promise<RideActionScope | null> | RideActionScope | null;
  onQueued?: (scope: RideActionScope) => void;
};

const queues = new Map<string, Promise<unknown>>();
let lifecycleEffectQueue: Promise<void> = Promise.resolve();
let lifecycleEffectEpoch = 0;
function serialized<T>(scope: RideActionScope, work: () => Promise<T>): Promise<T> {
  // One native location task and one current-scope pointer exist for the app,
  // so acceptance across different accounts/bikes must also be serialized.
  const key = 'ride-action-global';
  const prior = queues.get(key) ?? Promise.resolve();
  const next = prior.then(work, work);
  queues.set(key, next);
  const cleanup = () => { if (queues.get(key) === next) queues.delete(key); };
  void next.then(cleanup, cleanup);
  return next;
}

export function createRideActionCoordinator(deps: RideActionDependencies) {
  const { store } = deps;
  const verify = async (scope: RideActionScope) => {
    const live = await deps.resolveScope();
    if (!live?.accountId || !live.motorcycleId ||
        live.accountId !== scope.accountId || live.motorcycleId !== scope.motorcycleId) {
      throw new Error('ride-scope-mismatch');
    }
  };
  const runBoundedEffect = async (
    action: 'START' | 'PAUSE' | 'RESUME' | 'STOP',
    effect: () => Promise<void>,
    onLateCompletion?: () => void,
  ) => {
    const pending = Promise.resolve().then(effect);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let completed: boolean;
    try {
      completed = await Promise.race([
        pending.then(() => true),
        new Promise<boolean>((resolve) => {
          timer = setTimeout(() => resolve(false), Math.max(1, deps.effectTimeoutMs ?? 15_000));
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (!completed) {
      if (onLateCompletion) void pending.then(onLateCompletion, () => {});
      throw new Error(`ride-native-effect-timeout:${action}`);
    }
  };
  type NativeTarget = {
    scope: RideActionScope;
    ride: ActiveRide | null;
    action: 'START' | 'PAUSE' | 'RESUME' | 'STOP';
    orphaned: boolean;
  };
  const nativeTarget = (
    scope: RideActionScope, ride: ActiveRide | null, orphaned: boolean,
  ): NativeTarget => ({
    scope,
    ride,
    orphaned,
    action: orphaned ? 'STOP' : ride?.status === 'riding'
      ? ride.lastAction?.command === 'START' ? 'START' : 'RESUME'
      : ride?.status === 'paused' ? 'PAUSE' : 'STOP',
  });
  const readCurrentNativeTarget = async (
    originScope?: RideActionScope,
  ): Promise<NativeTarget | null> => {
    const scope = await deps.resolveScope();
    const accountId = deps.resolveAccountId?.() ?? scope?.accountId ?? null;
    const currentScope = await getCurrentRideScope(store);
    const orphanedScope = await getOrphanedRideScope(store);
    if (scope?.accountId && scope.motorcycleId) {
      const ride = await readActiveRide(store, scope.accountId, scope.motorcycleId);
      const verifiedScope = await deps.resolveScope();
      if (!verifiedScope || verifiedScope.accountId !== scope.accountId ||
          verifiedScope.motorcycleId !== scope.motorcycleId) return null;
      if (ride) {
        if (!currentScope || currentScope.accountId !== scope.accountId ||
            currentScope.motorcycleId !== scope.motorcycleId) {
          await setCurrentRideScope(store, scope.accountId, scope.motorcycleId);
          const restoredScope = await getCurrentRideScope(store);
          const latestScope = await deps.resolveScope();
          if (!latestScope || latestScope.accountId !== scope.accountId ||
              latestScope.motorcycleId !== scope.motorcycleId ||
              restoredScope?.accountId !== scope.accountId ||
              restoredScope.motorcycleId !== scope.motorcycleId) return null;
        }
        return nativeTarget(scope, ride, false);
      }
      if (currentScope && (currentScope.accountId !== scope.accountId ||
          currentScope.motorcycleId !== scope.motorcycleId)) {
        const previousRide = await readActiveRide(
          store, currentScope.accountId, currentScope.motorcycleId,
        );
        if (orphanedScope?.accountId === currentScope.accountId &&
            orphanedScope.motorcycleId === currentScope.motorcycleId) {
          return nativeTarget(orphanedScope, previousRide, true);
        }
        if (currentScope.accountId === accountId && previousRide &&
            (previousRide.status === 'riding' || previousRide.status === 'paused')) {
          return nativeTarget(currentScope, previousRide, false);
        }
        return nativeTarget(currentScope, previousRide, true);
      }
      if (orphanedScope) {
        const orphanedRide = await readActiveRide(
          store, orphanedScope.accountId, orphanedScope.motorcycleId,
        );
        return nativeTarget(orphanedScope, orphanedRide, true);
      }
      return nativeTarget(scope, null, true);
    }
    if (currentScope) {
      const ride = await readActiveRide(store, currentScope.accountId, currentScope.motorcycleId);
      const currentAccount = deps.resolveAccountId?.() ?? null;
      const verifiedScope = await deps.resolveScope();
      if (verifiedScope) return readCurrentNativeTarget(originScope);
      if (orphanedScope?.accountId === currentScope.accountId &&
          orphanedScope.motorcycleId === currentScope.motorcycleId) {
        return nativeTarget(orphanedScope, ride, true);
      }
      const originChanged = originScope &&
        (originScope.accountId !== currentScope.accountId ||
         originScope.motorcycleId !== currentScope.motorcycleId);
      if ((originChanged || currentAccount === currentScope.accountId) && ride &&
          (ride.status === 'riding' || ride.status === 'paused')) {
        return nativeTarget(currentScope, ride, false);
      }
      if (orphanedScope) {
        const orphanedRide = await readActiveRide(
          store, orphanedScope.accountId, orphanedScope.motorcycleId,
        );
        return nativeTarget(orphanedScope, orphanedRide, true);
      }
      return nativeTarget(currentScope, ride, true);
    }
    if (orphanedScope) {
      const orphanedRide = await readActiveRide(
        store, orphanedScope.accountId, orphanedScope.motorcycleId,
      );
      return nativeTarget(orphanedScope, orphanedRide, true);
    }
    if (originScope) return nativeTarget(originScope, null, true);
    return null;
  };
  const sameNativeTarget = (left: NativeTarget | null, right: NativeTarget | null) =>
    left?.scope.accountId === right?.scope.accountId &&
    left?.scope.motorcycleId === right?.scope.motorcycleId &&
    left?.ride?.id === right?.ride?.id &&
    left?.ride?.status === right?.ride?.status &&
    left?.action === right?.action &&
    left?.orphaned === right?.orphaned;
  const scheduleNativeReconciliation = (originScope?: RideActionScope) => {
    const epoch = ++lifecycleEffectEpoch;
    const run = async () => {
      let target: NativeTarget | null = null;
      try {
        if (epoch !== lifecycleEffectEpoch) return;
        target = await readCurrentNativeTarget(originScope);
        if (epoch !== lifecycleEffectEpoch || !target) return;
        const completedLate = () => scheduleNativeReconciliation(target?.scope ?? originScope);
        if (target.orphaned) {
          const stillOrphaned = async () => {
            const latest = await readCurrentNativeTarget(target!.scope);
            return Boolean(latest?.orphaned);
          };
          let cleanupIntent = await getOrphanedRideScope(store);
          if (!cleanupIntent) {
            await setOrphanedRideScope(store, target.scope.accountId, target.scope.motorcycleId);
            cleanupIntent = await getOrphanedRideScope(store) ?? target.scope;
          }
          if (!await stillOrphaned()) {
            scheduleNativeReconciliation(originScope);
            return;
          }
          // Remove point ownership before awaiting native teardown. The
          // durable intent allows later retries after failed native teardown.
          // The conditional clear cannot erase a newer scope installed by B.
          await clearCurrentRideScope(store, target.scope.accountId, target.scope.motorcycleId);
          const stop = deps.stopOrphanedTracking
            ? () => deps.stopOrphanedTracking!(target!.scope, stillOrphaned)
            : () => deps.stopTracking(target!.scope, 'STOP', target!.ride?.id ?? null);
          await runBoundedEffect('STOP', stop, completedLate);
          const afterOrphanStop = await readCurrentNativeTarget(originScope ?? target.scope);
          if (afterOrphanStop && !afterOrphanStop.orphaned) {
            scheduleNativeReconciliation(originScope);
          } else {
            await clearOrphanedRideScope(store, cleanupIntent);
          }
          return;
        }
        if (target.ride?.status === 'riding') {
          await runBoundedEffect(
            target.action,
            () => deps.startTracking(target!.scope, target!.action as 'START' | 'RESUME', target!.ride!.id),
            completedLate,
          );
        } else {
          await runBoundedEffect(
            target.action,
            () => deps.stopTracking(target!.scope, target!.action === 'PAUSE' ? 'PAUSE' : 'STOP',
              target!.ride?.id ?? null),
            completedLate,
          );
        }
        const currentOrigin = originScope ?? target.scope;
        const afterNativeEffect = await readCurrentNativeTarget(currentOrigin);
        if (!sameNativeTarget(target, afterNativeEffect)) {
          scheduleNativeReconciliation(currentOrigin);
          return;
        }
        if (target.ride && deps.onLifecycleCommitted) {
          await runBoundedEffect(
            target.action,
            () => deps.onLifecycleCommitted!(target!.scope, target!.action, target!.ride!.id),
            completedLate,
          );
          const afterLifecycleEffect = await readCurrentNativeTarget(currentOrigin);
          if (!sameNativeTarget(target, afterLifecycleEffect)) {
            scheduleNativeReconciliation(currentOrigin);
          }
        }
        if (target.ride) {
          const cleanupIntent = await getOrphanedRideScope(store);
          if (cleanupIntent) {
            const latest = await readCurrentNativeTarget(currentOrigin);
            const current = await getCurrentRideScope(store);
            if (sameNativeTarget(target, latest) && latest && !latest.orphaned &&
                current?.accountId === target.scope.accountId &&
                current.motorcycleId === target.scope.motorcycleId) {
              await clearOrphanedRideScope(store, cleanupIntent);
            }
          }
        }
      } catch (error) {
        if (target) {
          try { deps.onEffectError?.(target.scope, target.action, error); } catch {
            // A notice callback cannot roll back the local Ride decision.
          }
        }
      }
    };
    lifecycleEffectQueue = lifecycleEffectQueue.then(run, run);
  };
  const notifyQueued = (scope: RideActionScope) => {
    // Delivery is intentionally separate from acceptance: never report server
    // success merely because the command was placed in the durable outbox.
    try { deps.onQueued?.(scope); } catch {
      // The persisted outbox is authoritative even if a UI refresh callback fails.
    }
  };
  const hasOnlyLocalFinalizedCommands = async (
    scope: RideActionScope,
    pendingSavedRides: Awaited<ReturnType<typeof inspectRideUiReset>>['pendingSavedRides'],
  ) => {
    const [rawOutbox, pendingSaveMarker] = await Promise.all([
      store.getItem(rideCommandOutboxKey(scope.accountId, scope.motorcycleId)),
      store.getItem(rideSavedPendingKey(scope.accountId, scope.motorcycleId)),
    ]);
    let commands: RideCommand[];
    try { commands = rawOutbox ? JSON.parse(rawOutbox) : []; } catch {
      throw new Error('ride-command-outbox-corrupted');
    }
    if (!Array.isArray(commands) || !commands.length) return false;
    const savedById = new Map(pendingSavedRides.map((saved) => [saved.clientRideId, saved]));
    if (pendingSaveMarker !== null) {
      try {
        const marker = JSON.parse(pendingSaveMarker) as { rideId?: unknown };
        if (typeof marker.rideId !== 'string' || !savedById.has(marker.rideId)) return false;
      } catch {
        throw new Error('ride-saved-pending-corrupted');
      }
    }
    const discardedRideIds = new Set(commands
      .filter((command) => command?.command === 'DISCARD')
      .map((command) => command.clientRideId));
    const discardSequenceCommands = ['START', 'PAUSE', 'RESUME', 'STOP', 'DISCARD', 'UNDO', 'RESTORE'];
    const archivedSaveCommands = ['START', 'PAUSE', 'RESUME', 'STOP', 'SAVE', 'DELETE_SAVED', 'RESTORE_SAVED'];
    return commands.every((command) => {
      if (discardedRideIds.has(command.clientRideId) &&
          discardSequenceCommands.includes(command.command)) return true;
      const saved = savedById.get(command.clientRideId);
      if (!saved || !archivedSaveCommands.includes(command.command)) return false;
      if (command.command === 'SAVE') return command.operationId === saved.saveOperationId;
      if (command.command === 'DELETE_SAVED') return command.operationId === saved.deleteOperationId;
      if (command.command === 'RESTORE_SAVED') return command.operationId === saved.restoreOperationId;
      return true;
    });
  };
  const recoverPending = async (scope: RideActionScope) => {
    await verify(scope);
    const ride = await readActiveRide(store, scope.accountId, scope.motorcycleId);
    const pending = ride?.pendingAction;
    if (!pending) return ride;
    if (pending.clientRideId !== ride.id ||
        (pending.motorcycleId && pending.motorcycleId !== scope.motorcycleId)) {
      throw new Error('ride-action-scope-corrupted');
    }
    await verify(scope);
    if (pending.command === 'START') {
      const rawScope = await store.getItem(CURRENT_RIDE_SCOPE_KEY);
      const current = await getCurrentRideScope(store);
      if (rawScope && !current) throw new Error('ride-scope-unreadable');
      if (current && (current.accountId !== scope.accountId ||
          current.motorcycleId !== scope.motorcycleId)) {
        const other = await readActiveRide(store, current.accountId, current.motorcycleId);
        if (other && !other.serverTerminalConfirmed) throw new Error('ride-scope-mismatch');
      }
      await setCurrentRideScope(store, scope.accountId, scope.motorcycleId);
    }
    await enqueueRideCommand(store, scope.accountId, scope.motorcycleId, pending);
    const recovered = await readActiveRide(store, scope.accountId, scope.motorcycleId);
    if (recovered && (pending.command === 'START' || pending.command === 'PAUSE' ||
        pending.command === 'RESUME' || pending.command === 'STOP')) {
      try { deps.onLocalCommitted?.(scope, pending.command, recovered); } catch {
        // Rendering is a projection; the journal and outbox remain authoritative.
      }
    }
    notifyQueued(scope);
    if (recovered && (pending.command === 'START' || pending.command === 'PAUSE' ||
        pending.command === 'RESUME' || pending.command === 'STOP')) {
      scheduleNativeReconciliation();
    }
    await clearQueuedRideAction(store, scope.accountId, scope.motorcycleId, pending.operationId);
    return readActiveRide(store, scope.accountId, scope.motorcycleId);
  };

  return {
    /** Reconcile stale native work after account or bike scope changes. */
    reconcileNative: (originScope?: RideActionScope) => scheduleNativeReconciliation(originScope),
    /** Rehydrate a crash between the single journal commit and outbox write. */
    recover: (scope: RideActionScope) => serialized(scope, () => recoverPending(scope)),
    execute: (request: RideActionRequest): Promise<RideActionResult> => serialized(request.scope, async () => {
      const { scope, action, rideId } = request;
      await verify(scope);
      if (action === 'RESET') {
        const snapshot = await inspectRideUiReset(store, scope.accountId, scope.motorcycleId);
        const finalizedLocalWork = !snapshot.ride && snapshot.hasBlockingPendingWork
          ? await hasOnlyLocalFinalizedCommands(scope, snapshot.pendingSavedRides)
          : false;
        return {
          outcome: 'inspected', ride: snapshot.ride, command: null,
          hasPendingWork: snapshot.hasPendingWork,
          hasBlockingPendingWork: snapshot.hasBlockingPendingWork && !finalizedLocalWork,
        };
      }
      let ride: ActiveRide | null = await recoverPending(scope);
      await verify(scope);
      const prior = request.operationId && (
        ride?.acceptedActions?.find((item) => item.operationId === request.operationId) ??
        (ride?.lastAction?.operationId === request.operationId ? ride.lastAction : null)
      );
      if (prior) {
        if (prior.command !== action || action !== 'START' && ride?.id !== rideId) {
          throw new Error('ride-operation-reused');
        }
        if (action === 'DISCARD' && ride?.discardState !== 'none' && !ride?.serverTerminalConfirmed) {
          const repaired = await ensureRideDiscardCommand(store, scope.accountId, scope.motorcycleId);
          if (repaired.command) notifyQueued(scope);
        }
        return { outcome: 'duplicate', ride, command: null };
      }
      if (action === 'START') {
        const snapshot = await inspectRideUiReset(store, scope.accountId, scope.motorcycleId);
        const finalizedLocalWork = !snapshot.ride && snapshot.hasBlockingPendingWork
          ? await hasOnlyLocalFinalizedCommands(scope, snapshot.pendingSavedRides)
          : false;
        if (snapshot.ride || snapshot.hasBlockingPendingWork && !finalizedLocalWork) {
          throw new Error('ride-invalid-transition');
        }
        const rawScope = await store.getItem(CURRENT_RIDE_SCOPE_KEY);
        const current = await getCurrentRideScope(store);
        if (rawScope && !current) throw new Error('ride-scope-unreadable');
        if (current && (current.accountId !== scope.accountId ||
            current.motorcycleId !== scope.motorcycleId)) {
          const other = await readActiveRide(store, current.accountId, current.motorcycleId);
          if (other && !other.serverTerminalConfirmed) throw new Error('ride-other-motorcycle-active');
        }
      } else if (!ride || ride.id !== rideId) {
        throw new Error('ride-invalid-transition');
      }
      if (action === 'DISCARD') {
        if (ride?.status !== 'stopped' || ride.serverTerminalConfirmed) throw new Error('ride-invalid-transition');
        if (request.operationId && ride.discardState !== 'none' &&
            ride.discardOperationId !== request.operationId) throw new Error('ride-action-recovery-required');
        const result = await requestAndEnqueueRideDiscard(
          store, scope.accountId, scope.motorcycleId, Date.now(), request.operationId,
        );
        if (result.command) notifyQueued(scope);
        return {
          outcome: result.command ? 'queued' : 'duplicate',
          ride: result.ride, command: result.command,
        };
      }
      if (action === 'START') {
        // Scope conflicts are checked before creating a local journal, but
        // starting native GPS is an effect of the durable local decision.
      } else {
        const allowed = action === 'PAUSE' ? ride?.status === 'riding' :
          ride?.status === 'riding' || ride?.status === 'paused';
        if (!allowed) {
          throw new Error('ride-invalid-transition');
        }
      }
      await verify(scope);
      const committed = await commitRideLifecycleAction(
        store, scope.accountId, scope.motorcycleId, action,
        { expectedRideId: rideId, operationId: request.operationId },
      );
      if (!committed.action) return { outcome: 'duplicate', ride: committed.ride, command: null };
      ride = committed.ride;
      if (ride) {
        try { deps.onLocalCommitted?.(scope, action, ride); } catch {
          // Rendering is a projection; the journal remains authoritative.
        }
      }
      if (action === 'START') {
        try { await setCurrentRideScope(store, scope.accountId, scope.motorcycleId); } catch {
          // Keep the accepted local Ride visible if native scope metadata fails.
        }
      }
      try {
        await enqueueRideCommand(store, scope.accountId, scope.motorcycleId, committed.action);
        await clearQueuedRideAction(store, scope.accountId, scope.motorcycleId, committed.action.operationId);
      } catch {
        // Local lifecycle truth is durable even when local sync bookkeeping
        // needs recovery; the pendingAction marker remains available for retry.
      }
      notifyQueued(scope);
      if (ride && (action === 'START' || action === 'PAUSE' ||
          action === 'RESUME' || action === 'STOP')) {
        scheduleNativeReconciliation();
      }
      ride = await readActiveRide(store, scope.accountId, scope.motorcycleId);
      return { outcome: 'queued', ride, command: committed.action };
    }),
  };
}