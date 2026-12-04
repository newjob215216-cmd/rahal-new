import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { RideDashboard } from '@/components/ride/RideDashboard';
import { rideSpeed } from '@/components/ride/ridePresentation';
import { getRidePermissionNotice, requestRideNotificationPermission } from '../../lib/ridePermission';
import { SavedRide, useGarage } from '@/context/GarageContext';
import {
  drainRideCommandOutbox,
  enqueueRideCommand,
  getCurrentRideScope,
  clearCurrentRideScope,
  setOrphanedRideScope,
  ingestRidePoint,
  readActiveRide,
  activeRideDurationSeconds,
  rideCommandOutboxKey,
  acknowledgeRideUndo,
  acknowledgeRideTrashRestore,
  acknowledgeDiscardedRide,
  moveExpiredDiscardToTrash,
  listRideTrash,
  markRideTrashServerDiscarded,
  retireTrashedRideUndo,
  ensureRideDiscardCommand,
  archivePendingSavedRide,
  listPendingSavedRides,
  listLocalSavedRides,
  type PendingSavedRide,
  recoverPendingSavedRideHandoff,
  acknowledgePendingSavedRide,
  retireConfirmedSavedRideCommand,
  markRideServerTerminalConfirmed,
  markRideUndoExpired,
  retireRideCommandAfterTerminalConfirmation,
  undoAndEnqueueRideDiscard,
  recoverPendingRideUndo,
  setRideDiscardDeadline,
  type ActiveRide,
  type RideCommand,
  type RidePersistence,
} from '@/lib/activeRide';
import { createRideActionCoordinator, type RideActionScope } from '@/lib/rideActionCoordinator';
import { BACKGROUND_LOCATION_TASK, backgroundLocationOptions } from '@/lib/rideLocationTask';
import { resolveRideLifecycleState } from '@/lib/rideLifecycleRestoration';
import { filterGpsPoint, GpsPoint, qualityForAccuracy } from '@/lib/gps';
import { type RideLifecycleStatus } from '@/lib/rideLifecycle';
import { getSyncUserId } from '@/lib/syncIdentity';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { useLocationController } from '@/context/LocationContext';
import { useCapabilities } from '@/hooks/useCapabilities';

type RideState = 'idle' | 'riding' | 'paused' | 'stopped';
type RideCompletion = { status: 'saved' | 'discarded'; ride: SavedRide };
const storage = AsyncStorage as unknown as RidePersistence;
const accountId = () => getSyncUserId() ?? 'guest';
const apiErrorCode = (error: unknown) => {
  if (!error || typeof error !== 'object' || !('data' in error)) return null;
  const data = (error as { data?: unknown }).data;
  return data && typeof data === 'object' && 'code' in data && typeof (data as { code?: unknown }).code === 'string'
    ? (data as { code: string }).code
    : null;
};

export default function RideScreen() {
  return <AuthenticatedRideScreen />;
}

function AuthenticatedRideScreen() {
  const router = useRouter();
  const { canTrackRide, requireCapability } = useCapabilities();
  const colors = useColors();
  const { t, rtl, formatNumber, formatDate } = useLocalization();
  const { selectedMotorcycle, refreshMotorcycle, refreshHistory } = useGarage();
  const { snapshot, acquire, retry } = useLocationController();
  const [state, setState] = useState<RideState>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [speedKmh, setSpeedKmh] = useState<number | null>(null);
  const [recentRides, setRecentRides] = useState<PendingSavedRide[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [recentError, setRecentError] = useState(false);
  const recentGeneration = useRef(0);
  const resumedAtRef = useRef<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [route, setRoute] = useState<GpsPoint[]>([]);
  const [backgroundTracking, setBackgroundTracking] = useState(false);
  const [hydrating, setHydrating] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [restartingTracking, setRestartingTracking] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [discardRemaining, setDiscardRemaining] = useState(0);
  const [, setRideRevision] = useState(0);
  const [completion, setCompletion] = useState<RideCompletion | null>(null);
  const [savedPending, setSavedPending] = useState(false);
  const [pendingSavedCount, setPendingSavedCount] = useState(0);
  const [pendingSavedIds, setPendingSavedIds] = useState<string[]>([]);
  const [journalUnavailable, setJournalUnavailable] = useState(false);
  const [lifecycleOverride, setLifecycleOverride] = useState<Extract<RideLifecycleStatus, 'recovering' | 'failed'> | null>('recovering');
  const stateRef = useRef<RideState>('idle');
  const rideRelease = useRef<(() => void) | null>(null);
  const scopeRef = useRef<{ accountId: string; motorcycleId: string } | null>(null);
  const selectedMotorcycleIdRef = useRef<string | null>(null);
  selectedMotorcycleIdRef.current = selectedMotorcycle?.id ?? null;
  const hydrationGeneration = useRef(0);
  const rideActionEpoch = useRef(0);
  const nativeReconcileRef = useRef<((originScope?: RideActionScope) => void) | null>(null);
  const startingRef = useRef(false);
  const savingRef = useRef<{ accountId: string; motorcycleId: string; generation: number } | null>(null);
  const startedAtRef = useRef(0);
  const endedAtRef = useRef<number | null>(null);
  const activeRideRef = useRef<ActiveRide | null>(null);
  const finalizedRef = useRef<SavedRide | null>(null);
  const lastForegroundSampleTimestamp = useRef(0);
  const mountedRef = useRef(false);

  const setRideState = (next: RideState) => {
    stateRef.current = next;
    setState(next);
  };

  const sameScope = (scope: { accountId: string; motorcycleId: string }) =>
    getSyncUserId() === scope.accountId &&
    selectedMotorcycleIdRef.current === scope.motorcycleId &&
    scopeRef.current?.accountId === scope.accountId &&
    scopeRef.current.motorcycleId === scope.motorcycleId;
  const isCurrentScope = (
    scope: { accountId: string; motorcycleId: string },
    generation: number,
  ) => mountedRef.current && generation === hydrationGeneration.current && sameScope(scope);

  const applySnapshot = (ride: ActiveRide | null) => {
    if (!ride) return;
    activeRideRef.current = ride;
    setRideRevision((revision) => revision + 1);
    setRoute(ride.route);
    setDistanceMeters(ride.distanceMeters);
    setAccuracy(ride.lastAccuracy);
    setSpeedKmh(rideSpeed(ride, null, resumedAtRef.current));
    startedAtRef.current = ride.startedAt;
    endedAtRef.current = ride.finalizedRide?.endedAt ?? null;
    if (ride.finalizedRide) finalizedRef.current = ride.finalizedRide;
    const end = ride.finalizedRide?.endedAt ?? Date.now();
    setElapsed(ride.finalizedRide?.durationSeconds ?? activeRideDurationSeconds(ride, end));
    setRideState(ride.status);
  };

  const loadRecent = async () => {
    const scope = scopeRef.current;
    const request = ++recentGeneration.current;
    if (!scope || getSyncUserId() !== scope.accountId) {
      setRecentRides([]);
      setRecentLoading(false);
      return;
    }
    setRecentLoading(true);
    setRecentError(false);
    try {
      const records = await listLocalSavedRides(storage, scope.accountId, scope.motorcycleId);
      if (request === recentGeneration.current && sameScope(scope)) setRecentRides(records);
    } catch {
      if (request === recentGeneration.current && sameScope(scope)) setRecentError(true);
    } finally {
      if (request === recentGeneration.current && sameScope(scope)) setRecentLoading(false);
    }
  };
  useFocusEffect(React.useCallback(() => {
    void loadRecent();
    return () => { ++recentGeneration.current; };
  }, [selectedMotorcycle?.id, accountId()]));

  const stopWatch = () => {
    rideRelease.current?.();
    rideRelease.current = null;
  };

  const stopNativeTask = async (
    strict = false,
    scope?: RideActionScope,
    expectedGeneration = hydrationGeneration.current,
    expectedRideId?: string | null,
    expectedRideStatus?: RideState,
  ) => {
    if (Platform.OS === 'web') return;
    const current = async () => {
      if (scope && !isCurrentScope(scope, expectedGeneration)) return false;
      if (expectedRideId === undefined || !scope) return true;
      const ride = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
      if (scope && !isCurrentScope(scope, expectedGeneration)) return false;
      return expectedRideId === null
        ? ride === null
        : ride?.id === expectedRideId && ride.status === expectedRideStatus;
    };
    if (!await current()) return;
    try {
      const started = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
      if (!await current()) return;
      if (started) {
        await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
      }
    } catch (error) {
      // A task can already be stopped by the operating system during resume.
      if (strict) throw error;
    }
    if (await current()) setBackgroundTracking(false);
  };

  const confirmDiscardedRide = async (
    scope: RideActionScope,
    clientRideId: string,
    expectedGeneration = hydrationGeneration.current,
    retireUndo = true,
  ) => {
    const trash = await listRideTrash(storage, scope.accountId, scope.motorcycleId);
    if (!isCurrentScope(scope, expectedGeneration)) return { handled: false, ride: null };
    const trashedEntry = trash.find((entry) => entry.clientRideId === clientRideId);
    if (trashedEntry) {
      await markRideTrashServerDiscarded(storage, scope.accountId, scope.motorcycleId, clientRideId);
      if (!isCurrentScope(scope, expectedGeneration)) return { handled: false, ride: null };
      if (retireUndo && trashedEntry.undoOperationId) {
        await retireTrashedRideUndo(
          storage, scope.accountId, scope.motorcycleId, clientRideId, trashedEntry.undoOperationId,
        );
      }
      return { handled: true, ride: trashedEntry.ride };
    }

    const ride = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
    if (!isCurrentScope(scope, expectedGeneration) || ride?.id !== clientRideId ||
        ride.restoreOperationId) return { handled: false, ride: null };
    if (ride.discardState !== 'discard-pending' && ride.discardState !== 'undo-pending') {
      return { handled: false, ride: null };
    }
    if (ride.discardState === 'undo-pending') {
      await markRideServerTerminalConfirmed(
        storage, scope.accountId, scope.motorcycleId, clientRideId, 'DISCARDED',
      );
      if (!isCurrentScope(scope, expectedGeneration)) return { handled: false, ride: null };
    }
    await acknowledgeDiscardedRide(storage, scope.accountId, scope.motorcycleId, clientRideId);
    if (!isCurrentScope(scope, expectedGeneration)) return { handled: false, ride: null };
    if (retireUndo && ride.undoOperationId) {
      await retireTrashedRideUndo(
        storage, scope.accountId, scope.motorcycleId, clientRideId, ride.undoOperationId,
      );
    }
    return { handled: true, ride: ride.finalizedRide ?? null };
  };

  const acknowledgeRestoredRide = async (
    scope: RideActionScope,
    clientRideId: string,
    restoreOperationId: string,
    expectedGeneration = hydrationGeneration.current,
  ) => {
    if (!isCurrentScope(scope, expectedGeneration)) return false;
    const ride = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
    if (!isCurrentScope(scope, expectedGeneration) || !ride ||
        ride.id !== clientRideId || ride.status !== 'stopped' ||
        ride.restoreOperationId !== restoreOperationId ||
        ride.pendingAction?.operationId === restoreOperationId) return false;
    return acknowledgeRideTrashRestore(
      storage, scope.accountId, scope.motorcycleId, clientRideId, restoreOperationId,
    );
  };

  const reconcileDiscard = async (
    scope: { accountId: string; motorcycleId: string },
    expectedGeneration = hydrationGeneration.current,
  ) => {
    if (!isCurrentScope(scope, expectedGeneration)) return false;
    try {
      const client = await import('@workspace/api-client-react') as typeof import('@workspace/api-client-react') & {
        getRideState?: (params: { motorcycleId: string; clientRideId: string }) =>
          Promise<{ session?: { state?: string; discardAt?: string | null } }>;
      };
      if (!client.getRideState) return false;
      const localRide = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
      if (!isCurrentScope(scope, expectedGeneration)) return false;
      const trash = await listRideTrash(storage, scope.accountId, scope.motorcycleId);
      if (!isCurrentScope(scope, expectedGeneration)) return false;
      for (const entry of trash) {
        if (entry.serverDiscarded && entry.undoOperationId) {
          await retireTrashedRideUndo(
            storage, scope.accountId, scope.motorcycleId, entry.clientRideId, entry.undoOperationId,
          );
        }
      }
      const trashEntry = trash.find((entry) => !entry.serverDiscarded);
      const alreadyConfirmedTrash = trash.find((entry) =>
        entry.serverDiscarded && entry.state !== 'restore-pending');
      if (!localRide && !trashEntry && alreadyConfirmedTrash) {
        const latestRide = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
        if (!isCurrentScope(scope, expectedGeneration) || latestRide) return false;
        setCompletion({ status: 'discarded', ride: alreadyConfirmedTrash.ride });
        finalizedRef.current = null;
        activeRideRef.current = null;
        setRideState('idle');
        setRoute([]);
        setDistanceMeters(0);
        setElapsed(0);
        setSpeedKmh(null);
        setNotice(null);
        setLifecycleOverride(null);
        return true;
      }
      if (!trashEntry && localRide && localRide.status !== 'stopped' &&
          !localRide.serverTerminalConfirmed) return false;
      const clientRideId = trashEntry?.clientRideId ?? localRide?.id;
      if (!clientRideId) return false;
      const response = await client.getRideState({
        motorcycleId: scope.motorcycleId,
        clientRideId,
      });
      if (!isCurrentScope(scope, expectedGeneration)) return false;
      const terminal = response.session?.state;
      if (localRide?.id === clientRideId && localRide.restoreOperationId &&
          terminal === 'STOPPING' && response.session?.discardAt == null) {
        const acknowledged = await acknowledgeRestoredRide(
          scope, clientRideId, localRide.restoreOperationId, expectedGeneration,
        );
        return acknowledged;
      }
      if (localRide?.id === clientRideId && localRide.restoreOperationId) return false;
      if (terminal !== 'DISCARDED' && terminal !== 'SAVED') return false;
      if (terminal === 'SAVED') {
        const pendingSave = (await listPendingSavedRides(
          storage, scope.accountId, scope.motorcycleId,
        )).find((entry) => entry.clientRideId === clientRideId);
        if (pendingSave) {
          await retireConfirmedSavedRideCommand(
            storage, scope.accountId, scope.motorcycleId,
            clientRideId, pendingSave.saveOperationId,
          );
        }
        const acknowledged = await acknowledgePendingSavedRide(
          storage, scope.accountId, scope.motorcycleId, clientRideId,
          pendingSave?.saveOperationId,
        );
        if (acknowledged) {
          void refreshMotorcycle(scope.motorcycleId);
          refreshHistory();
        }
        if (!isCurrentScope(scope, expectedGeneration)) return false;
        await refreshPendingSavedCount(scope, expectedGeneration);
        return true;
      }
      if (terminal === 'DISCARDED') {
        const confirmation = await confirmDiscardedRide(scope, clientRideId, expectedGeneration);
        if (!confirmation.handled || !isCurrentScope(scope, expectedGeneration)) return false;
        const latestRide = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
        if (!isCurrentScope(scope, expectedGeneration) || latestRide) return false;
        if (confirmation.ride) setCompletion({ status: 'discarded', ride: confirmation.ride });
        finalizedRef.current = null;
        activeRideRef.current = null;
        setRideState('idle');
        setRoute([]);
        setDistanceMeters(0);
        setElapsed(0);
        setSpeedKmh(null);
        setNotice(null);
        setLifecycleOverride(null);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const readNativeTaskStatus = async () => {
    if (Platform.OS === 'web') return false;
    try {
      const [foreground, background, provider, started] = await Promise.all([
        Location.getForegroundPermissionsAsync(),
        Location.getBackgroundPermissionsAsync(),
        Location.getProviderStatusAsync(),
        Platform.OS === 'android'
          ? Location.isRideTrackingActiveAsync(BACKGROUND_LOCATION_TASK)
          : Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK),
      ]);
      return foreground.granted && background.granted &&
        provider.locationServicesEnabled && provider.gpsAvailable !== false && started;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      const previousScope = scopeRef.current ? { ...scopeRef.current } : null;
      mountedRef.current = false;
      ++hydrationGeneration.current;
      scopeRef.current = null;
      stopWatch();
      if (previousScope && getSyncUserId() !== previousScope.accountId) {
        const reconcile = () => nativeReconcileRef.current?.(previousScope);
        void setOrphanedRideScope(
          storage, previousScope.accountId, previousScope.motorcycleId,
        ).then(() => clearCurrentRideScope(
          storage, previousScope.accountId, previousScope.motorcycleId,
        )).then(reconcile, reconcile);
      }
    };
  }, []);

  useEffect(() => {
    const point = snapshot.sample;
    if (!point || point.timestamp <= lastForegroundSampleTimestamp.current) return;
    lastForegroundSampleTimestamp.current = point.timestamp;
    void receivePoint({
      latitude: point.latitude,
      longitude: point.longitude,
      accuracy: point.accuracy,
      timestamp: point.timestamp,
      speed: point.speed,
    });
  }, [snapshot.sample]);

  useEffect(() => {
    if (!snapshot.error || !rideRelease.current || snapshot.attempts >= 2) return;
    const timer = setTimeout(() => { void retry(); }, 250 * (snapshot.attempts + 1));
    return () => clearTimeout(timer);
  }, [retry, snapshot.error, snapshot.attempts]);

  // A screen unmount must not stop the task: the task is the durable ride
  // engine and continues while another app is visible or the phone is locked.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const active = nextState === 'active';
      setAppActive(active);
      if (!active) return;
      if (!scopeRef.current) {
        void coordinator().reconcileNative();
        return;
      }
      const scope = { ...scopeRef.current };
      const generation = hydrationGeneration.current;
      void readActiveRide(storage, scope.accountId, scope.motorcycleId).then(async (ride) => {
        if (!isCurrentScope(scope, generation)) return;
        applySnapshot(ride);
        void coordinator().recover(scope).catch(() => {
          if (isCurrentScope(scope, generation)) setNotice(t('ride.resetPending'));
        });
        void syncNativeRide(scope, generation).catch(() => {
          if (isCurrentScope(scope, generation)) setNotice(t('ride.locationError'));
        });
        const taskStarted = await readNativeTaskStatus();
        if (!isCurrentScope(scope, generation)) return;
        setBackgroundTracking(taskStarted);
        if (ride?.status === 'riding' && !taskStarted) {
          setNotice(t('ride.interruptedNotice'));
        }
        if (ride?.undoExpired || ride?.serverTerminalConfirmed) {
          void reconcileDiscard(scope, generation);
        }
        if (ride?.discardState === 'discard-pending') void submitExpiredDiscard(scope, generation);
        void drainIfSyncIntent(scope, generation);
        void refreshPendingSavedCount(scope, generation).then((pendingCount) => {
          if (!isCurrentScope(scope, generation)) return;
          if (pendingCount) void reconcilePendingSaves(scope, generation);
        });
      }).catch(() => {
        if (isCurrentScope(scope, generation)) setNotice(t('ride.resetError'));
      });
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (state !== 'riding') return;
    const timer = setInterval(() => {
      const ride = activeRideRef.current;
      setElapsed(ride ? activeRideDurationSeconds(ride, Date.now()) : 0);
    }, 1000);
    return () => clearInterval(timer);
  }, [state]);

  // Project the local journal immediately. Native reconciliation and sync
  // recovery are deliberately detached from the controls below.
  useEffect(() => {
    const generation = ++hydrationGeneration.current;
    const previousScope = scopeRef.current ? { ...scopeRef.current } : undefined;
    const previousAccountChanged = previousScope &&
      getSyncUserId() !== previousScope.accountId;
    const reconcilePreviousScope = () => {
      const reconcile = () => { void coordinator().reconcileNative(previousScope); };
      if (previousScope && previousAccountChanged) {
        void setOrphanedRideScope(
          storage, previousScope.accountId, previousScope.motorcycleId,
        ).then(() => clearCurrentRideScope(
          storage, previousScope.accountId, previousScope.motorcycleId,
        )).then(reconcile, reconcile);
      } else {
        reconcile();
      }
    };
    stopWatch();
    scopeRef.current = null;
    activeRideRef.current = null;
    finalizedRef.current = null;
    setCompletion(null);
    setBackgroundTracking(false);
    setLifecycleOverride(null);
    setJournalUnavailable(false);
    setNotice(null);
    setResetting(false);
    setRestartingTracking(false);
    setSavedPending(false);
    setPendingSavedCount(0);
    setPendingSavedIds([]);
    setRoute([]);
    setDistanceMeters(0);
    setElapsed(0);
    setSpeedKmh(null);
    setAccuracy(null);
    if (!selectedMotorcycle || !canTrackRide) {
      setHydrating(false);
      setRideState('idle');
      setSavedPending(false);
      setLifecycleOverride(null);
      reconcilePreviousScope();
      return;
    }
    const scope = { accountId: accountId(), motorcycleId: selectedMotorcycle.id };
    scopeRef.current = scope;
    void loadRecent();
    reconcilePreviousScope();
    setHydrating(true);
    setRideState('idle');
    void recoverPendingSavedRideHandoff(storage, scope.accountId, scope.motorcycleId).then((handoff) => {
      if (!isCurrentScope(scope, generation)) return null;
      return readActiveRide(storage, scope.accountId, scope.motorcycleId).then((ride) => ({ ride, handoff }));
    }).then((hydrated) => {
      if (!hydrated) return;
      if (!isCurrentScope(scope, generation)) return;
      const { ride, handoff } = hydrated;
      if (ride) applySnapshot(ride);
      else setRideState('idle');
      setHydrating(false);
      setLifecycleOverride(null);
      if (handoff?.handoffStatus === 'server-reconciliation-required') {
        setNotice(t('ride.savedOnDevice'));
      }
      void (async () => {
        try {
          const pendingSaved = await listPendingSavedRides(storage, scope.accountId, scope.motorcycleId);
          if (!isCurrentScope(scope, generation)) return;
          const waitingSaved = pendingSaved.filter((savedRide) =>
            savedRide.state === 'pending' && savedRide.syncStatus !== 'synced' &&
            savedRide.localState !== 'trashed');
          setPendingSavedCount(waitingSaved.length);
          setPendingSavedIds(waitingSaved.map((savedRide) => savedRide.clientRideId));
          if (!ride && waitingSaved.length) {
            const lastSaved = waitingSaved[waitingSaved.length - 1];
            if (lastSaved.ride) {
              setCompletion({ status: 'saved', ride: lastSaved.ride as SavedRide });
              setNotice(t('ride.savedOnDevice'));
            }
          }

          // These are local/native recovery operations. They may update
          // notices, but the local journal already owns the visible controls.
          await coordinator().recover(scope);
          if (!isCurrentScope(scope, generation)) return;
          await syncNativeRide(scope, generation);
          const [current, taskStarted] = await Promise.all([
            getCurrentRideScope(storage),
            readNativeTaskStatus(),
          ]);
          if (!isCurrentScope(scope, generation)) return;
          setBackgroundTracking(Boolean(
            ride?.status === 'riding' && taskStarted &&
            current?.accountId === scope.accountId && current.motorcycleId === scope.motorcycleId,
          ));
          if (ride?.status === 'riding' && (!taskStarted ||
              current?.accountId !== scope.accountId || current.motorcycleId !== scope.motorcycleId)) {
            setNotice(t('ride.interruptedNotice'));
          }
          if (ride?.discardState === 'undo-pending' && !ride.undoExpired && !ride.serverTerminalConfirmed) {
            const recoveredUndo = await recoverPendingRideUndo(
              storage, scope.accountId, scope.motorcycleId,
            );
            if (isCurrentScope(scope, generation)) applySnapshot(recoveredUndo.ride);
          } else if (ride?.status === 'stopped' &&
              ['undo-window', 'discard-pending'].includes(ride.discardState)) {
            await ensureRideDiscardCommand(storage, scope.accountId, scope.motorcycleId);
            if (!isCurrentScope(scope, generation)) return;
            if (ride.discardState === 'discard-pending' ||
                ride.discardState === 'undo-window' && (ride.discardDeadlineAt ?? 0) <= Date.now()) {
              const trashed = await moveExpiredDiscardToTrash(
                storage, scope.accountId, scope.motorcycleId,
              );
              if (!isCurrentScope(scope, generation)) return;
              const currentRide = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
              if (currentRide) applySnapshot(currentRide);
              else {
                activeRideRef.current = null;
                finalizedRef.current = null;
                if (trashed?.clientRideId === ride.id) {
                  setCompletion({ status: 'discarded', ride: trashed.ride as SavedRide });
                }
                setRideState('idle');
                setRoute([]);
                setDistanceMeters(0);
                setElapsed(0);
              }
            }
          }
          const localRide = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
          if (!isCurrentScope(scope, generation)) return;
          if (localRide?.discardState === 'discard-pending') void submitExpiredDiscard(scope, generation);
          if (localRide?.undoExpired || localRide?.serverTerminalConfirmed) {
            void reconcileDiscard(scope, generation);
          }
          if (pendingSaved.length) void reconcilePendingSaves(scope, generation);
          void drainIfSyncIntent(scope, generation);
        } catch {
          if (isCurrentScope(scope, generation)) setNotice(t('ride.resetPending'));
        }
      })();
    }).catch(() => {
      if (!isCurrentScope(scope, generation)) return;
      setHydrating(false);
      setJournalUnavailable(true);
      setLifecycleOverride('failed');
      setNotice(t('ride.resetError'));
    });
  }, [selectedMotorcycle?.id, accountId(), canTrackRide]);

  useEffect(() => {
    if (state !== 'stopped' || activeRideRef.current?.discardState !== 'undo-window') {
      setDiscardRemaining(0);
      return;
    }
    const update = () => {
      const ride = activeRideRef.current;
      const deadline = ride?.discardDeadlineAt ?? 0;
      const remaining = Math.max(0, deadline - Date.now());
      setDiscardRemaining(Math.ceil(remaining / 1000));
      if (!remaining && scopeRef.current) {
        const scope = { ...scopeRef.current };
        void submitExpiredDiscard(scope, hydrationGeneration.current);
      }
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [state, activeRideRef.current?.discardState, activeRideRef.current?.discardDeadlineAt]);

  useEffect(() => {
    const ride = activeRideRef.current;
    if (state !== 'stopped' || !scopeRef.current ||
        !(ride?.discardState === 'discard-pending' ||
          ride?.discardState === 'undo-pending' && ride.undoExpired)) return;
    const scope = { ...scopeRef.current };
    void reconcileDiscard(scope);
    const timer = setInterval(() => { void reconcileDiscard(scope); }, 2000);
    return () => clearInterval(timer);
  }, [state, activeRideRef.current?.discardState, activeRideRef.current?.undoExpired]);

  // The background task owns GPS while the app is away. When the app is open,
  // retry only durable pending commands at a bounded cadence, never per point.
  useEffect(() => {
    if (!appActive || hydrating || !scopeRef.current) return;
    const scope = { ...scopeRef.current };
    const generation = hydrationGeneration.current;
    let inFlight = false;
    let cancelled = false;
    const retryPending = async () => {
      if (inFlight || cancelled || !isCurrentScope(scope, generation)) return;
      inFlight = true;
      try {
        await coordinator().recover(scope);
        if (cancelled || !isCurrentScope(scope, generation)) return;
        const [trash, pendingSaved] = await Promise.all([
          listRideTrash(storage, scope.accountId, scope.motorcycleId),
          listPendingSavedRides(storage, scope.accountId, scope.motorcycleId),
        ]);
        const interruptedSave = activeRideRef.current?.status === 'stopped'
          ? pendingSaved.find((entry) => entry.clientRideId === activeRideRef.current?.id &&
              entry.state === 'pending' && entry.syncStatus !== 'synced' &&
              entry.localState !== 'trashed')
          : null;
        if (interruptedSave?.ride && isCurrentScope(scope, generation)) {
          await refreshPendingSavedCount(scope, generation);
          if (isCurrentScope(scope, generation)) {
            presentSavedOnDevice(interruptedSave.ride as SavedRide);
          }
        }
        const hasSyncIntent = await hasLocalSyncIntent(scope);
        const hasTrashIntent = trash.some((entry) =>
          !entry.serverDiscarded || entry.state === 'restore-pending');
        const hasPendingSaved = pendingSaved.some((entry) =>
          entry.state === 'pending' && entry.syncStatus !== 'synced' &&
          entry.localState !== 'trashed');
        if (cancelled || !isCurrentScope(scope, generation) ||
            !hasSyncIntent && !hasPendingSaved && !hasTrashIntent) return;
        if (hasSyncIntent) await drainCommands(scope, generation);
        if (hasPendingSaved) await reconcilePendingSaves(scope, generation);
        if (!cancelled && isCurrentScope(scope, generation) && hasTrashIntent) {
          await reconcileDiscard(scope, generation);
        }
      } catch {
        if (!cancelled && isCurrentScope(scope, generation)) setNotice(t('ride.resetError'));
      } finally {
        inFlight = false;
      }
    };
    const timer = setInterval(() => { void retryPending(); }, 30000);
    const onOnline = () => { void retryPending(); };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('online', onOnline);
    }
    return () => {
      cancelled = true;
      clearInterval(timer);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('online', onOnline);
      }
    };
  }, [appActive, hydrating, selectedMotorcycle?.id, canTrackRide]);

  const receivePoint = async (point: GpsPoint) => {
    const scope = scopeRef.current;
    const currentRide = activeRideRef.current;
    if (!scope || !currentRide || stateRef.current !== 'riding' ||
        point.timestamp < currentRide.startedAt) return;
    const expectedRideId = currentRide.id;
    const generation = hydrationGeneration.current;
    const actionEpoch = rideActionEpoch.current;
    const result = await ingestRidePoint(storage, scope.accountId, scope.motorcycleId, point);
    if (!mountedRef.current || generation !== hydrationGeneration.current ||
        actionEpoch !== rideActionEpoch.current || stateRef.current !== 'riding' || !sameScope(scope) ||
        result.ride?.id !== expectedRideId) return;
    if (result.ride) applySnapshot(result.ride);
    if (!result.accepted) {
      if (result.reason === 'accuracy') setNotice(t('ride.signalPoor'));
      return;
    }
    const previous = result.ride?.route.at(-2) ?? null;
    if (previous) {
      const derived = filterGpsPoint(previous, point);
      if (derived.accepted) setSpeedKmh(derived.speedKmh);
    }
    setNotice(null);
  };

  const beginWatcher = async (
    expectedScope?: RideActionScope,
    expectedGeneration = hydrationGeneration.current,
    expectedRideId?: string,
  ) => {
    const current = () => !expectedScope || isCurrentScope(expectedScope, expectedGeneration);
    const currentRide = async () => {
      if (!current()) return false;
      if (!expectedScope || !expectedRideId) return true;
      const ride = await readActiveRide(storage, expectedScope.accountId, expectedScope.motorcycleId);
      return current() && ride?.id === expectedRideId && ride.status === 'riding';
    };
    if (Platform.OS === 'web') {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        if (current()) setNotice(t('ride.webUnavailable'));
        throw new Error('web-location-unavailable');
      }
      if (!await currentRide()) return;
      rideRelease.current ??= acquire('ride');
      return;
    }
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!await currentRide()) return;
    if (!permission.granted) {
      setNotice(t('ride.permissionDenied'));
      throw new Error('foreground-location-denied');
    }
    const provider = await Location.getProviderStatusAsync();
    if (!await currentRide()) return;
    if (!provider.locationServicesEnabled || provider.gpsAvailable === false) {
      setNotice(t('ride.providerOff'));
      throw new Error('location-provider-off');
    }
    // Android 13+ separates notification visibility from location and
    // foreground-service permissions. Expo Location owns the service and its
    // ongoing notification, but it cannot make this runtime request for us.
    // Notification visibility is separate from location access. Keep starting
    // the existing background task when notification access is denied so a
    // Ride never silently regresses to foreground-only GPS tracking.
    let notificationAllowed = true;
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      notificationAllowed = await requestRideNotificationPermission(
        () => PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS),
        PermissionsAndroid.RESULTS.GRANTED,
      );
      if (!await currentRide()) return;
    }
    let backgroundPermission: Location.PermissionResponse | null = null;
    let backgroundState: 'granted' | 'denied' | 'unavailable' = 'unavailable';
    try {
      backgroundPermission = await Location.requestBackgroundPermissionsAsync();
    } catch {
      if (!await currentRide()) return;
      // Expo Go/iOS can reject this native request even when foreground
      // permission is usable. Foreground rides must still start.
    }
    if (!await currentRide()) return;
    if (backgroundPermission?.granted) {
      backgroundState = 'granted';
      try {
        // A paused Android Ride retains its registered task and service.
        // Re-registering here would refresh options instead of resuming the
        // existing subscription after the journal transition is committed.
        const registered = Platform.OS === 'android' &&
          await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
        if (!await currentRide()) return;
        if (!registered) {
          if (!await currentRide()) return;
          await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, backgroundLocationOptions);
          if (!await currentRide()) return;
        }
        setBackgroundTracking(true);
      } catch {
        backgroundState = 'unavailable';
      }
    } else if (backgroundPermission) {
      backgroundState = 'denied';
    }
    if (!await currentRide()) return;
    const noticeKey = getRidePermissionNotice(backgroundState, notificationAllowed);
    if (noticeKey) setNotice(t(noticeKey));
    rideRelease.current ??= acquire('ride');
  };

  const restartTracking = async () => {
    const scope = scopeRef.current;
    if (!scope || restartingTracking || stateRef.current !== 'riding' || Platform.OS === 'web') return;
    const generation = hydrationGeneration.current;
    setRestartingTracking(true);
    try {
      const ride = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
      if (!isCurrentScope(scope, generation) || ride?.status !== 'riding') return;
      await beginWatcher(scope, generation, ride.id);
      await syncNativeRide(scope, generation);
      if (!isCurrentScope(scope, generation)) return;
      const started = await readNativeTaskStatus();
      if (!isCurrentScope(scope, generation)) return;
      setBackgroundTracking(started);
      if (started) setNotice(null);
      else setNotice(t('ride.interruptedNotice'));
    } catch {
      if (isCurrentScope(scope, generation)) setNotice(t('ride.interruptedNotice'));
    } finally {
      if (isCurrentScope(scope, generation)) setRestartingTracking(false);
    }
  };

  const syncNativeRide = async (
    scope: RideActionScope,
    expectedGeneration = hydrationGeneration.current,
    expectedRideId?: string,
  ) => {
    if (!isCurrentScope(scope, expectedGeneration) || Platform.OS !== 'android') return;
    const expectedRide = expectedRideId
      ? await readActiveRide(storage, scope.accountId, scope.motorcycleId)
      : null;
    if (expectedRideId && (!isCurrentScope(scope, expectedGeneration) ||
        expectedRide?.id !== expectedRideId)) return;
    const started = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
    if (!isCurrentScope(scope, expectedGeneration) || !started) return;
    const state = await resolveRideLifecycleState(storage, scope);
    if (!isCurrentScope(scope, expectedGeneration)) return;
    if (expectedRideId) {
      const currentRide = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
      if (!isCurrentScope(scope, expectedGeneration) ||
          currentRide?.id !== expectedRideId || currentRide.status !== expectedRide?.status) return;
    }
    await Location.restoreRideLocationUpdatesAsync(
      BACKGROUND_LOCATION_TASK, state ?? 'unresolved',
    );
    if (!isCurrentScope(scope, expectedGeneration)) return;
    if (expectedRideId) {
      const currentRide = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
      if (!isCurrentScope(scope, expectedGeneration) ||
          currentRide?.id !== expectedRideId || currentRide.status !== expectedRide?.status) return;
    }
    if (!state) throw new Error('ride-journal-unavailable');
  };

  const coordinator = () => {
    const actionGeneration = hydrationGeneration.current;
    const actionEpoch = rideActionEpoch.current;
    const actionCoordinator = createRideActionCoordinator({
      store: storage,
      resolveScope: () => {
        const scope = scopeRef.current;
        const authenticated = getSyncUserId();
        return scope && authenticated === scope.accountId &&
          selectedMotorcycleIdRef.current === scope.motorcycleId ? scope : null;
      },
      resolveAccountId: () => getSyncUserId(),
      stopOrphanedTracking: async (_previousScope, stillOrphaned) => {
        if (Platform.OS === 'web' || !await stillOrphaned()) return;
        stopWatch();
        const started = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
        if (!await stillOrphaned()) return;
        if (started) {
          await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
        }
        if (mountedRef.current && await stillOrphaned()) setBackgroundTracking(false);
      },
      startTracking: async (actionScope, _action, rideId) => {
        const generation = hydrationGeneration.current;
        if (!isCurrentScope(actionScope, generation)) return;
        const ride = await readActiveRide(storage, actionScope.accountId, actionScope.motorcycleId);
        if (!isCurrentScope(actionScope, generation) ||
            ride?.id !== rideId || ride.status !== 'riding') return;
        await beginWatcher(actionScope, generation, rideId);
      },
      stopTracking: async (actionScope, action, rideId) => {
        const generation = hydrationGeneration.current;
        if (!isCurrentScope(actionScope, generation)) return;
        const expectedStatus = action === 'PAUSE' ? 'paused' : 'stopped';
        const ride = await readActiveRide(storage, actionScope.accountId, actionScope.motorcycleId);
        if (!isCurrentScope(actionScope, generation) ||
            (rideId === null ? Boolean(ride) :
              ride?.id !== rideId || ride.status !== expectedStatus)) return;
        stopWatch();
        if (action === 'PAUSE' && Platform.OS === 'android') {
          const started = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
          const currentRide = await readActiveRide(storage, actionScope.accountId, actionScope.motorcycleId);
          if (!isCurrentScope(actionScope, generation) ||
              currentRide?.id !== rideId || currentRide.status !== 'paused') return;
          if (started) {
            await Location.pauseRideLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
          }
        } else {
          await stopNativeTask(
            Platform.OS === 'android', actionScope, generation, rideId, expectedStatus,
          );
        }
      },
      onLocalCommitted: (scope, action, ride) => {
        if (!isCurrentScope(scope, actionGeneration) || actionEpoch !== rideActionEpoch.current) return;
        applySnapshot(ride);
        if (action === 'PAUSE') setSpeedKmh(0);
        if (action === 'RESUME') {
          resumedAtRef.current = ride.updatedAt;
          setSpeedKmh(null);
        }
        if (action === 'STOP') setSpeedKmh(null);
        setNotice(null);
        setLifecycleOverride(null);
      },
      onLifecycleCommitted: async (actionScope, action, rideId) => {
        const generation = hydrationGeneration.current;
        if (!isCurrentScope(actionScope, generation)) return;
        const ride = await readActiveRide(storage, actionScope.accountId, actionScope.motorcycleId);
        const expectedStatus = action === 'PAUSE' ? 'paused' :
          action === 'STOP' ? 'stopped' : 'riding';
        if (!isCurrentScope(actionScope, generation) ||
            ride?.id !== rideId || ride.status !== expectedStatus) return;
        await syncNativeRide(actionScope, generation, rideId);
      },
      onEffectError: (actionScope) => {
        if (isCurrentScope(actionScope, hydrationGeneration.current)) setNotice(t('ride.locationError'));
      },
    });
    nativeReconcileRef.current = actionCoordinator.reconcileNative;
    return actionCoordinator;
  };

  const refreshPendingSavedCount = async (
    scope: RideActionScope,
    expectedGeneration = hydrationGeneration.current,
  ) => {
    const pending = await listPendingSavedRides(storage, scope.accountId, scope.motorcycleId);
    if (!isCurrentScope(scope, expectedGeneration)) return pending.length;
    const waiting = pending.filter((savedRide) =>
      savedRide.state === 'pending' && savedRide.syncStatus !== 'synced' &&
      savedRide.localState !== 'trashed');
    setPendingSavedCount(waiting.length);
    setPendingSavedIds(waiting.map((savedRide) => savedRide.clientRideId));
    setRecentRides(pending.filter((savedRide) => savedRide.localState === 'saved'));
    setRecentLoading(false);
    return waiting.length;
  };

  const reconcilePendingSaves = async (
    scope: RideActionScope,
    expectedGeneration = hydrationGeneration.current,
  ) => {
    try {
      const client = await import('@workspace/api-client-react') as typeof import('@workspace/api-client-react') & {
        getRideState?: (params: { motorcycleId: string; clientRideId: string }) =>
          Promise<{ session?: { state?: string } }>;
      };
      if (!client.getRideState) return false;
      const pending = await listPendingSavedRides(storage, scope.accountId, scope.motorcycleId);
      let acknowledgedAny = false;
      for (const archived of pending) {
        if (!isCurrentScope(scope, expectedGeneration)) return false;
        if (archived.state === 'confirmed' || archived.syncStatus === 'synced') {
          await retireConfirmedSavedRideCommand(
            storage, scope.accountId, scope.motorcycleId,
            archived.clientRideId, archived.saveOperationId,
          );
          acknowledgedAny = await acknowledgePendingSavedRide(
            storage, scope.accountId, scope.motorcycleId, archived.clientRideId,
            archived.saveOperationId,
          ) || acknowledgedAny;
          continue;
        }
        const response = await client.getRideState({
          motorcycleId: scope.motorcycleId,
          clientRideId: archived.clientRideId,
        });
        if (!isCurrentScope(scope, expectedGeneration)) return false;
        if (response.session?.state === 'SAVED') {
          await retireConfirmedSavedRideCommand(
            storage, scope.accountId, scope.motorcycleId,
            archived.clientRideId, archived.saveOperationId,
          );
          acknowledgedAny = await acknowledgePendingSavedRide(
            storage, scope.accountId, scope.motorcycleId, archived.clientRideId,
            archived.saveOperationId,
          ) || acknowledgedAny;
        }
      }
      if (acknowledgedAny && isCurrentScope(scope, expectedGeneration)) {
        void refreshMotorcycle(scope.motorcycleId);
        refreshHistory();
      }
      await refreshPendingSavedCount(scope, expectedGeneration);
      return true;
    } catch {
      return false;
    }
  };

  const drainCommands = async (
    scope: { accountId: string; motorcycleId: string },
    expectedGeneration = hydrationGeneration.current,
  ) => {
    try {
      await drainRideCommandOutbox(storage, scope.accountId, scope.motorcycleId, async (command) => {
        const { mutateRideState } = await import('@workspace/api-client-react');
        let response: unknown;
        try {
          response = await mutateRideState(command as any);
        } catch (error) {
          if (command.command === 'UNDO' && apiErrorCode(error) === 'UNDO_EXPIRED') {
            const pending = await markRideUndoExpired(
              storage,
              scope.accountId,
              scope.motorcycleId,
              command.clientRideId,
              command.operationId,
            );
            if (isCurrentScope(scope, expectedGeneration)) {
              applySnapshot(pending);
              setNotice(t('ride.undoExpiredPending'));
            }
            void reconcileDiscard(scope, expectedGeneration);
          }
          throw error;
        }
        if (command.command === 'DISCARD') {
          const updated = await setRideDiscardDeadline(
            storage,
            scope.accountId,
            scope.motorcycleId,
            command.clientRideId,
            (response as any)?.session?.discardAt,
          );
          if (isCurrentScope(scope, expectedGeneration)) applySnapshot(updated);
        }
        if (command.command === 'UNDO' && (response as any)?.session?.state === 'STOPPING' &&
            (response as any)?.session?.discardAt == null) {
          const updated = await acknowledgeRideUndo(
            storage,
            scope.accountId,
            scope.motorcycleId,
            command.clientRideId,
            command.operationId,
          );
          if (isCurrentScope(scope, expectedGeneration)) {
            applySnapshot(updated);
            setNotice(null);
          }
        }
        if (command.command === 'DISCARD' && (response as any)?.session?.state === 'DISCARDED') {
          await confirmDiscardedRide(scope, command.clientRideId, expectedGeneration, false);
        }
        if (command.command === 'RESTORE' &&
            (response as any)?.session?.state === 'STOPPING' &&
            (response as any)?.session?.discardAt == null) {
          await acknowledgeRestoredRide(
            scope, command.clientRideId, command.operationId, expectedGeneration,
          );
        }
        // SAVE acknowledgement runs after this callback returns: the outbox
        // must shift its own successful POST before archive cleanup can run.
        return response;
      });
      await refreshPendingSavedCount(scope, expectedGeneration);
      await reconcilePendingSaves(scope, expectedGeneration);
      return true;
    } catch (error) {
      // Retain the command and local Ride record. A later foreground/reconnect drains it.
      const errorCode = error instanceof Error ? error.message.split(':')[0] : '';
      if (errorCode === 'ride-save-archive-required') {
        if (isCurrentScope(scope, expectedGeneration)) setNotice(t('ride.savedOnDevice'));
        return false;
      }
      if (isCurrentScope(scope, expectedGeneration) && apiErrorCode(error) !== 'UNDO_EXPIRED') {
        let savePendingCount = 0;
        try {
          savePendingCount = await refreshPendingSavedCount(scope, expectedGeneration);
        } catch {
          if (isCurrentScope(scope, expectedGeneration)) setNotice(t('ride.resetError'));
          return false;
        }
        if (isCurrentScope(scope, expectedGeneration)) {
          setNotice(t(savePendingCount ? 'ride.savedLocalShort' : 'ride.syncLater'));
        }
      }
      return false;
    }
  };

  const hasLocalSyncIntent = async (scope: RideActionScope) => {
    const [rawOutbox, pendingSaved] = await Promise.all([
      storage.getItem(rideCommandOutboxKey(scope.accountId, scope.motorcycleId)),
      listPendingSavedRides(storage, scope.accountId, scope.motorcycleId),
    ]);
    let commands: RideCommand[] = [];
    try { commands = rawOutbox ? JSON.parse(rawOutbox) : []; } catch {
      throw new Error('ride-command-outbox-corrupted');
    }
    if (!Array.isArray(commands)) throw new Error('ride-command-outbox-corrupted');
    const pendingIds = new Set(pendingSaved
      .filter((entry) => entry.state === 'pending' && entry.syncStatus !== 'synced')
      .map((entry) => entry.clientRideId));
    const confirmedIds = new Set(pendingSaved
      .filter((entry) => entry.state === 'confirmed' || entry.syncStatus === 'synced')
      .map((entry) => entry.clientRideId));
    return pendingIds.size > 0 || commands.some((command) => {
      if (command.command === 'SAVE') return !confirmedIds.has(command.clientRideId);
      return ['DISCARD', 'UNDO', 'RESTORE', 'DELETE_SAVED', 'RESTORE_SAVED'].includes(command.command);
    });
  };

  const drainIfSyncIntent = async (
    scope: RideActionScope,
    expectedGeneration = hydrationGeneration.current,
  ) => {
    if (!isCurrentScope(scope, expectedGeneration) || !await hasLocalSyncIntent(scope)) return false;
    return drainCommands(scope, expectedGeneration);
  };

  const submitExpiredDiscard = async (
    scope: { accountId: string; motorcycleId: string },
    expectedGeneration = hydrationGeneration.current,
  ) => {
    try {
      const previous = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
      if (!isCurrentScope(scope, expectedGeneration) || !previous) return;
      const entry = await moveExpiredDiscardToTrash(storage, scope.accountId, scope.motorcycleId);
      if (!isCurrentScope(scope, expectedGeneration) || !entry) return;
      if (previous.id === entry.clientRideId) {
        activeRideRef.current = null;
        finalizedRef.current = null;
        setCompletion({ status: 'discarded', ride: entry.ride as SavedRide });
        setRideState('idle');
        setRoute([]);
        setDistanceMeters(0);
        setElapsed(0);
        setSpeedKmh(null);
        setNotice(null);
        setLifecycleOverride(null);
      }
      void reconcileDiscard(scope, expectedGeneration);
    } catch {
      if (isCurrentScope(scope, expectedGeneration)) setNotice(t('ride.locationError'));
    }
  };

  const start = async () => {
    if (!requireCapability('canTrackRide')) return;
    if (journalUnavailable) {
      setNotice(t('ride.localWorkPending'));
      return;
    }
    if (hydrating || resetting || startingRef.current ||
        stateRef.current !== 'idle') return;
    if (!selectedMotorcycle) {
      setNotice(t('ride.noBike'));
      return;
    }
    startingRef.current = true;
    ++rideActionEpoch.current;
    const generation = hydrationGeneration.current;
    const actionEpoch = rideActionEpoch.current;
    setCompletion(null);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const scope = { accountId: accountId(), motorcycleId: selectedMotorcycle.id };
    scopeRef.current = scope;
    setNotice(null);
    setLifecycleOverride(null);
    finalizedRef.current = null;
    try {
      const result = await coordinator().execute({ action: 'START', scope });
      if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current && result.ride) {
        applySnapshot(result.ride);
      }
    } catch {
      if (!isCurrentScope(scope, generation) || actionEpoch !== rideActionEpoch.current) return;
      try {
        const ride = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
        if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current && ride) {
          applySnapshot(ride);
          setNotice(t('ride.resetPending'));
        } else if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current) {
          setRideState('idle');
          setNotice(t('ride.resetPending'));
        }
      } catch {
        if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current) {
          setNotice(t('ride.resetError'));
        }
      }
    } finally {
      startingRef.current = false;
    }
  };

  const pause = async () => {
    const scope = scopeRef.current;
    if (!scope || stateRef.current !== 'riding') return;
    ++rideActionEpoch.current;
    const generation = hydrationGeneration.current;
    const actionEpoch = rideActionEpoch.current;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      const result = await coordinator().execute({
        action: 'PAUSE', scope, rideId: activeRideRef.current?.id,
      });
      if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current && result.ride) {
        applySnapshot(result.ride);
        setSpeedKmh(0);
        setLifecycleOverride(null);
      }
    } catch {
      try {
        const ride = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
        if (!isCurrentScope(scope, generation) || actionEpoch !== rideActionEpoch.current) return;
        if (ride) applySnapshot(ride);
        setNotice(t('ride.resetPending'));
      } catch {
        if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current) {
          setNotice(t('ride.resetError'));
        }
      }
    }
  };

  const resume = async () => {
    const scope = scopeRef.current;
    if (!scope || stateRef.current !== 'paused') return;
    ++rideActionEpoch.current;
    const generation = hydrationGeneration.current;
    const actionEpoch = rideActionEpoch.current;
    try {
      const result = await coordinator().execute({
        action: 'RESUME', scope, rideId: activeRideRef.current?.id,
      });
      if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current) {
        if (result.ride) applySnapshot(result.ride);
        setSpeedKmh(null);
        setLifecycleOverride(null);
      }
    } catch {
      try {
        const ride = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
        if (!isCurrentScope(scope, generation) || actionEpoch !== rideActionEpoch.current) return;
        if (ride) applySnapshot(ride);
        setNotice(t('ride.resetPending'));
      } catch {
        if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current) {
          setNotice(t('ride.resetError'));
        }
      }
    }
  };

  const stop = async () => {
    const scope = scopeRef.current;
    if (!scope || !['riding', 'paused'].includes(stateRef.current)) return;
    ++rideActionEpoch.current;
    const generation = hydrationGeneration.current;
    const actionEpoch = rideActionEpoch.current;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const result = await coordinator().execute({
        action: 'STOP', scope, rideId: activeRideRef.current?.id,
      });
      if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current && result.ride) {
        applySnapshot(result.ride);
        setSpeedKmh(null);
        setLifecycleOverride(null);
      }
    } catch {
      try {
        const ride = await readActiveRide(storage, scope.accountId, scope.motorcycleId);
        if (!isCurrentScope(scope, generation) || actionEpoch !== rideActionEpoch.current) return;
        if (ride) applySnapshot(ride);
        setNotice(t('ride.resetPending'));
      } catch {
        if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current) {
          setNotice(t('ride.resetError'));
        }
      }
    }
  };

  const discard = async () => {
    const scope = scopeRef.current;
    if (!scope || stateRef.current !== 'stopped') return;
    ++rideActionEpoch.current;
    const generation = hydrationGeneration.current;
    const actionEpoch = rideActionEpoch.current;
    try {
      const result = await coordinator().execute({
        action: 'DISCARD', scope, rideId: activeRideRef.current?.id,
      });
      if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current) {
        applySnapshot(result.ride);
      }
      if (result.command) {
        void drainCommands(scope, generation).then((delivered) => {
          if (delivered && isCurrentScope(scope, generation)) void reconcileDiscard(scope, generation);
        });
      }
    } catch {
      if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current) {
        setNotice(t('ride.resetPending'));
      }
    }
  };

  const undoDiscard = async () => {
    const scope = scopeRef.current;
    if (!scope || stateRef.current !== 'stopped') return;
    ++rideActionEpoch.current;
    const generation = hydrationGeneration.current;
    const actionEpoch = rideActionEpoch.current;
    const { ride, command } = await undoAndEnqueueRideDiscard(storage, scope.accountId, scope.motorcycleId);
    if (isCurrentScope(scope, generation) && actionEpoch === rideActionEpoch.current) applySnapshot(ride);
    if (command) void drainCommands(scope, generation);
  };

  const presentSavedOnDevice = (ride: SavedRide) => {
    setSavedPending(false);
    setNotice(null);
    activeRideRef.current = null;
    finalizedRef.current = null;
    setCompletion({ status: 'saved', ride });
    setRideState('idle');
    setRoute([]);
    setDistanceMeters(0);
    setElapsed(0);
    setSpeedKmh(null);
    void loadRecent();
    setLifecycleOverride(null);
  };

  const save = async () => {
    if (savedPending) return;
    const scope = scopeRef.current;
    const finalized = finalizedRef.current;
    if (!scope || !finalized) return;
    const generation = hydrationGeneration.current;
    const saveScope = { ...scope, generation };
    if (savingRef.current &&
        savingRef.current.accountId === scope.accountId &&
        savingRef.current.motorcycleId === scope.motorcycleId &&
        savingRef.current.generation === generation) return;
    if (activeRideRef.current?.discardState !== 'none') {
      setNotice(activeRideRef.current?.discardState === 'discard-pending'
        ? t('ride.discardPending')
        : t('ride.saveUndoWindow'));
      return;
    }
    savingRef.current = saveScope;
    setSavedPending(true);
    const ride: SavedRide = finalized;
    let commandQueued = false;
    let saveOperationId = `ride-save-${finalized.id}`;
    try {
      const outboxKey = rideCommandOutboxKey(scope.accountId, scope.motorcycleId);
      const rawOutbox = await storage.getItem(outboxKey);
      let outbox: RideCommand[] = [];
      try { outbox = rawOutbox ? JSON.parse(rawOutbox) : []; } catch {
        throw new Error('ride-command-outbox-corrupted');
      }
      if (!Array.isArray(outbox)) throw new Error('ride-command-outbox-corrupted');
      const existingSave = outbox.find((command) =>
        command.clientRideId === finalized.id && command.command === 'SAVE');
      saveOperationId = existingSave?.operationId ?? saveOperationId;
      if (!isCurrentScope(scope, generation)) return;
      await enqueueRideCommand(storage, scope.accountId, scope.motorcycleId, {
        command: 'SAVE',
        operationId: saveOperationId,
        recordedAt: existingSave?.recordedAt ?? new Date(finalized.endedAt).toISOString(),
        distanceKm: finalized.distanceKm, durationSeconds: finalized.durationSeconds,
        ride: {
          ...ride,
          startedAt: new Date(ride.startedAt).toISOString(),
          endedAt: new Date(ride.endedAt).toISOString(),
          route: ride.route.map((point) => ({ ...point, timestamp: new Date(point.timestamp).toISOString() })),
        },
      });
      commandQueued = true;
      if (!isCurrentScope(scope, generation)) return;
      await archivePendingSavedRide(
        storage, scope.accountId, scope.motorcycleId, finalized.id,
        saveOperationId,
      );
      if (!isCurrentScope(scope, generation)) return;
      await refreshPendingSavedCount(scope, generation);
      if (!isCurrentScope(scope, generation)) return;
      presentSavedOnDevice(finalized);
      // The archived Ride and stable outbox command are durable before Start
      // becomes available; server delivery stays off the UI path.
      void drainCommands(scope, generation).then((delivered) => {
        if (!isCurrentScope(scope, generation)) return;
        if (delivered) {
          void reconcilePendingSaves(scope, generation);
          void reconcileDiscard(scope, generation);
        } else {
          setNotice(t('ride.savedOnDevice'));
          void reconcilePendingSaves(scope, generation);
        }
      });
    } catch {
      if (!isCurrentScope(scope, generation)) return;
      if (commandQueued) {
        void (async () => {
          try {
            await archivePendingSavedRide(
              storage, scope.accountId, scope.motorcycleId, finalized.id, saveOperationId,
            );
            if (!isCurrentScope(scope, generation)) return;
            await refreshPendingSavedCount(scope, generation);
            if (!isCurrentScope(scope, generation)) return;
            presentSavedOnDevice(finalized);
            // Save has durably archived the route; only now initiate delivery.
          void drainCommands(scope, generation).then((delivered) => {
            if (delivered && isCurrentScope(scope, generation)) {
              void reconcilePendingSaves(scope, generation);
              void reconcileDiscard(scope, generation);
            } else if (isCurrentScope(scope, generation)) {
              void reconcilePendingSaves(scope, generation);
            }
          });
          } catch {
            if (isCurrentScope(scope, generation)) {
              setSavedPending(false);
              setNotice(t('ride.saveFailed'));
            }
          }
        })();
      } else {
        setSavedPending(false);
        setNotice(t('ride.saveFailed'));
      }
    } finally {
      if (savingRef.current === saveScope) savingRef.current = null;
    }
  };

  const resetRide = async () => {
    if (resetting) return;
    if (startingRef.current) {
      setNotice(t('ride.resetBusy'));
      return;
    }
    const generation = hydrationGeneration.current;
    const scope = selectedMotorcycle
      ? { accountId: accountId(), motorcycleId: selectedMotorcycle.id }
      : null;
    setResetting(true);
    let hasBlockingPendingWork = false;
    try {
      if (scope) {
        // RESET only inspects serialized local storage, including the outbox.
        // Reading the active key alone could wrongly expose Start when an
        // interrupted command still owns the local Ride.
        const [snapshot, currentScope] = await Promise.all([
          coordinator().execute({ action: 'RESET', scope }),
          getCurrentRideScope(storage),
        ]);
        if (!isCurrentScope(scope, generation)) return;
        const ride = snapshot.ride;
        hasBlockingPendingWork = Boolean(snapshot.hasBlockingPendingWork);
        // The scoped journal wins over a stale pointer; native reconciliation
        // repairs task ownership without waiting for cloud synchronization.
        if (currentScope?.accountId !== scope.accountId ||
            currentScope?.motorcycleId !== scope.motorcycleId || !ride) {
          void coordinator().reconcileNative(scope);
        }
        if (ride) {
          applySnapshot(ride);
          setCompletion(null);
          setNotice(null);
          setJournalUnavailable(false);
          setLifecycleOverride(null);
          void coordinator().reconcileNative();
          void loadRecent();
          return;
        }
      }
      if (generation !== hydrationGeneration.current ||
          scope && !isCurrentScope(scope, generation)) return;
      stopWatch();
      activeRideRef.current = null;
      finalizedRef.current = null;
      setCompletion(null);
      setRoute([]);
      setDistanceMeters(0);
      setElapsed(0);
      setSpeedKmh(null);
      setAccuracy(null);
      setBackgroundTracking(false);
      setRideState('idle');
      setJournalUnavailable(hasBlockingPendingWork);
      setNotice(hasBlockingPendingWork ? t('ride.localWorkPending') : null);
      setLifecycleOverride(null);
      void loadRecent();
    } catch {
      if (generation === hydrationGeneration.current && (!scope || sameScope(scope))) {
        setNotice(t('ride.localRecoveryError'));
      }
    } finally {
      if (mountedRef.current && generation === hydrationGeneration.current) {
        setResetting(false);
      }
    }
  };


  const distanceKm = distanceMeters / 1000;
  const displayedSpeedKmh = state === 'paused' ? 0 : speedKmh;
  const quality = qualityForAccuracy(accuracy);
  const discardState = activeRideRef.current?.discardState ?? 'none';
  const goHistory = () => {
    if (selectedMotorcycle) router.push({ pathname: '/ride-history/[id]', params: { id: selectedMotorcycle.id } } as never);
  };
  const gps = state === 'paused' ? t('ride.gpsPaused')
    : state === 'idle' || state === 'stopped' ? t('ride.gpsReady')
    : accuracy !== null && quality === 'poor' ? t('ride.signalPoor')
      : backgroundTracking ? t('ride.backgroundActive') : t('ride.gpsActive');
  return <Screen contentContainerStyle={{ gap: 19 }}>
    <RideDashboard
      colors={colors} rtl={rtl} t={t} formatNumber={formatNumber} formatDate={formatDate}
      bike={selectedMotorcycle?.nickname ?? selectedMotorcycle?.model ?? t('ride.noBikeShort')}
      state={state} elapsed={elapsed} distanceKm={distanceKm} speed={displayedSpeedKmh}
      gps={gps} notice={notice} records={recentRides} loadingRecords={recentLoading}
      recordsError={recentError} discardState={discardState} discardRemaining={discardRemaining}
      saving={savedPending} busy={hydrating || resetting}
      retryTracking={restartingTracking}
      canRetryTracking={Platform.OS !== 'web' && state === 'riding' && !backgroundTracking}
      completion={completion?.status ?? null}
      onReset={() => void resetRide()}
      onAction={(action) => {
        if (action === 'start') void start();
        if (action === 'pause') void pause();
        if (action === 'resume') void resume();
        if (action === 'stop') void stop();
        if (action === 'discard') void discard();
        if (action === 'undo') void undoDiscard();
        if (action === 'save') void save();
      }}
      onMap={() => router.push('/(tabs)/map' as never)}
      onHistory={goHistory}
      onDetail={(rideId) => {
        if (selectedMotorcycle) router.push({
          pathname: '/ride-history/[id]/[rideId]',
          params: { id: selectedMotorcycle.id, rideId },
        } as never);
      }}
      onRetryRecords={() => void loadRecent()}
      onRetryTracking={() => void restartTracking()}
    />
  </Screen>;
}