import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@clerk/expo';
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';
import { invalidatePassportCache, drainPassportCleanup } from '@/lib/passportCacheLifecycle';
import { invalidateHealthResource } from '@/lib/healthCacheLifecycle';
import { useGuestSession } from '@/context/GuestSessionContext';
import { ensureMigrationSnapshot, historySyncError, mapRemoteMotorcycleFields, readScopedHistoryState, reconcilePendingRidesWithRemote, recoverPendingRides, scopedHistoryStateKey, writeScopedHistoryState, withHistoryAccountTransaction } from '@workspace/history-sync';
import { clearSynchronizedHistoryUnsafe, commitHistoryPullUnsafe, enqueueHistoryOperationUnsafe, pendingHistoryOperations, pullHistoryChangesUnsafe, quarantineHistoryOperationsUnsafe, quarantineTransferredHistoryOperationsUnsafe, replayHistoryOutboxUnsafe } from '@/lib/historySync';
import { customFetch, deleteMotorcycle as deleteMotorcycleRequest, getApiFailureKind, getGarageAccess, listMotorcycles } from '@workspace/api-client-react';
import { loadMotorcycleImageMetadata, type MotorcycleImageMetadata } from '@/lib/motorcycleImage';
import { loadPrivateImageUri } from '@/lib/privateUpload';
import { accountStorageKey, cleanupAccountStorage, isMalformedCachedGarage, readCachedGarage } from '@/lib/accountStorage';
import { enqueueGenerationWork, mergeMotorcycles } from '@/lib/catalogFlow';
import { attachGaragePhoto, claimGaragePhoto, garagePhotoOperationId, isExpiredUploadClaimError, removeGaragePhoto, type GaragePhotoFile } from '@/lib/garagePhoto';
import { accessibleMotorcycleSelection } from '@/lib/billingPhase14';
import { adoptConfirmedSavedRide } from '@/lib/activeRide';
import {
  listAccountSavedRideDeletionTombstones,
  sweepExpiredLocalSavedRides,
} from '@/lib/rideTrash';
import { savedRideTombstoneIdentity, withoutTombstonedSavedRides } from '@/lib/savedRidePrivacy';
import {
  DEVELOPMENT_MOCK_USER_ID,
  getSessionMode,
  subscribeSessionMode,
  type SessionMode,
} from '@/lib/sessionMode';

export type Motorcycle = {
  id: string;
  /** Server-generated permanent identity; local `id` remains the sync/reference key. */
  rahalMotorcycleId?: string;
  configurationId?: string;
  manufacturer: string;
  model: string;
  year: string;
  engineSize: string;
  /** Optional only when supplied by an authoritative motorcycle/user profile. */
  variant?: string;
  market?: string;
  manufacturerMetadata?: { countryCode: string; countryName: string; flag: string } | null;
  language?: string;
  /** Exact catalog identity retained for offline display and sync. */
  catalogIdentity?: { manufacturer: string; model: string; year: string; engineSize: string; variant: string; market: string; language: string };
  verifiedProfile?: Record<string, unknown>;
  color?: string;
  vin?: string;
  plateNumber?: string;
  description?: string;
  initialService?: { date?: string; mileage?: string; work?: string; notes?: string };
  mileage: number;
  nickname: string;
  status: 'Ready to ride' | 'Needs attention';
  nextServiceMileage?: number;
  nextServiceName?: string;
  lastServiceMileage?: number;
  imageUri?: string;
  imageName?: string;
  imageMimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  imageSize?: number;
  /** Verified, public catalog image metadata. Never contains a private image URI. */
  motorcycleImageMetadata?: MotorcycleImageMetadata;
  /** Private owner-scoped object identity, used only to avoid showing an outdated cached photo. */
  imagePath?: string;
  revision?: number;
};

export type NewMotorcycle = Omit<
  Motorcycle,
  'id' | 'rahalMotorcycleId' | 'status' | 'nextServiceMileage' | 'nextServiceName' | 'lastServiceMileage'
>;

export type SavedRide = {
  id: string;
  motorcycleId: string;
  /** Local archive sync state when projected into History. */
  syncStatus?: 'pending' | 'synced';
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  distanceKm: number;
  averageSpeedKmh: number;
  route: Array<{ latitude: number; longitude: number; accuracy: number | null; timestamp: number }>;
  startLocation?: { latitude: number; longitude: number };
  endLocation?: { latitude: number; longitude: number };
};

export type SaveRideResult = 'saved' | 'already-saved' | 'busy';

type GarageContextValue = {
  motorcycles: Motorcycle[];
  selectedMotorcycle: Motorcycle | null;
  selectedId: string | null;
  isLoading: boolean;
  addMotorcycle: (motorcycle: NewMotorcycle) => Promise<void>;
  selectMotorcycle: (id: string) => Promise<void>;
  addMileage: (distance: number) => Promise<void>;
  deleteMotorcycle: (id: string, expectedRevision: number) => Promise<void>;
  updateMotorcycleProfile: (id: string, expectedRevision: number, changes: Partial<Pick<Motorcycle, 'nickname' | 'color' | 'description' | 'vin' | 'plateNumber'>>) => Promise<Motorcycle>;
  refreshMotorcycle: (id: string) => Promise<Motorcycle>;
  saveMotorcyclePhoto: (id: string, expectedRevision: number, file: GaragePhotoFile, operationId: string) => Promise<Motorcycle>;
  removeMotorcyclePhoto: (id: string, expectedRevision: number, operationId: string) => Promise<Motorcycle>;
  rides: SavedRide[];
  saveRide: (ride: SavedRide) => Promise<SaveRideResult>;
  clearGarage: () => Promise<void>;
  clearLocalAccount: () => Promise<void>;
  refreshHistory: () => void;
  syncError: string | null;
  isGuestMode: boolean;
  isSessionSignedIn: boolean;
  sessionUserId: string | null;
  isSessionReady: boolean;
};

const STORAGE_KEY = '@rahal/garage';
const SELECTED_KEY = '@rahal/selected-motorcycle';
const RIDES_KEY = '@rahal/rides';
const scoped = accountStorageKey;
const savedRideTombstoneSet = (tombstones: Array<{ motorcycleId: string; clientRideId: string }>) =>
  new Set(tombstones.map((item) => savedRideTombstoneIdentity(item.motorcycleId, item.clientRideId)));

const GarageContext = createContext<GarageContextValue | null>(null);

function getId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function isCreatedMotorcycle(value: unknown): value is {
  id: string;
  revision?: number;
  rahalMotorcycleId?: string;
  configurationId?: string;
} {
  if (!value || typeof value !== 'object') return false;
  const item = value as { id?: unknown };
  return typeof item.id === 'string' && item.id.length > 0;
}

export function GarageProvider({ children }: { children: ReactNode }) {
  const guest = useGuestSession();
  const [guestSelectedId, setGuestSelectedId] = useState<string | null>(null);
  const { isLoaded: isAuthLoaded, isSignedIn, userId: authUserId } = useAuth();
  const [motorcycles, setMotorcycles] = useState<Motorcycle[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [rides, setRides] = useState<SavedRide[]>([]);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [syncUserId, setSyncUserId] = useState<string | null>(getSyncUserId());
  const [sessionMode, setSessionMode] = useState<SessionMode>(getSessionMode());
  const [syncError, setSyncError] = useState<string | null>(null);
  const syncRetryAttempt = React.useRef(0);
  const syncRetryTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDeveloperMode = sessionMode.kind === 'developer' &&
    sessionMode.userId === DEVELOPMENT_MOCK_USER_ID &&
    syncUserId === DEVELOPMENT_MOCK_USER_ID;
  const sessionIsSignedIn = Boolean(isSignedIn || isDeveloperMode);
  const effectiveUserId = isDeveloperMode ? DEVELOPMENT_MOCK_USER_ID : authUserId;
  const isGuestMode = isAuthLoaded && !sessionIsSignedIn;
  const isSessionReady = Boolean(
    isAuthLoaded &&
    sessionIsSignedIn &&
    effectiveUserId &&
    syncUserId === effectiveUserId,
  );
  const savingRideIds = React.useRef(new Set<string>());
  const generation = React.useRef(0);
  const addQueue = React.useRef(Promise.resolve());
  const mutationQueue = React.useRef(Promise.resolve());
  const addAbortControllers = React.useRef(new Set<AbortController>());

  const switchAccount = React.useCallback((nextUserId: string | null) => {
    const previousUserId = syncUserId;
    generation.current += 1;
    addAbortControllers.current.forEach((controller) => controller.abort());
    addAbortControllers.current.clear();
    // Detach future work from the previous account's queue. Jobs already
    // waiting on the old chain still re-check generation before POSTing.
    addQueue.current = Promise.resolve();
    mutationQueue.current = Promise.resolve();
    setIsLoading(true);
    setSyncUserId(nextUserId);
    setMotorcycles([]);
    setRides([]);
    setSelectedId(null);
    setSyncError(null);
    syncRetryAttempt.current = 0;
    if (syncRetryTimer.current) clearTimeout(syncRetryTimer.current);
    setRefreshSignal(0);
    savingRideIds.current.clear();
    if (previousUserId && previousUserId !== nextUserId) {
      // Logout/account switch is a hard local boundary: pending writes are
      // quarantined and the private active cache is removed. Migration
      // snapshots intentionally remain managed by the account screen.
      void withHistoryAccountTransaction(previousUserId, () =>
        cleanupAccountStorage(
          AsyncStorage,
          previousUserId,
          () => quarantineHistoryOperationsUnsafe(previousUserId),
          { clearMigration: false },
        ),
      ).catch(() => undefined);
    }
  }, [syncUserId]);
  useEffect(() => subscribeSyncUserId(switchAccount), [switchAccount]);
  useEffect(() => subscribeSessionMode(setSessionMode), []);
  useEffect(() => {
    if (!syncUserId) return;
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    void withHistoryAccountTransaction(capturedUserId, async () => {
      if (capturedUserId !== syncUserId || capturedGeneration !== generation.current) return;
      await ensureMigrationSnapshot(AsyncStorage, capturedUserId);
    });
  }, [syncUserId]);
  useEffect(() => {
    if (!syncUserId || syncUserId === '__unauthenticated__') return;
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    let active = true;
    let inFlight = false;
    const isCurrent = () =>
      active &&
      capturedUserId === syncUserId &&
      capturedGeneration === generation.current;
    const sweep = async () => {
      if (!isCurrent() || inFlight) return;
      inFlight = true;
      try {
        await withHistoryAccountTransaction(capturedUserId, async () => {
          if (!isCurrent()) return;
          await sweepExpiredLocalSavedRides(AsyncStorage, capturedUserId);
          if (!isCurrent()) return;
          const tombstones = await listAccountSavedRideDeletionTombstones(AsyncStorage, capturedUserId);
          const cached = await readScopedHistoryState<Motorcycle, SavedRide>(
            AsyncStorage,
            capturedUserId,
            scoped(STORAGE_KEY, capturedUserId),
            scoped(RIDES_KEY, capturedUserId),
          );
          if (!isCurrent()) return;
          const safeRides = withoutTombstonedSavedRides(cached.rides, tombstones);
          if (safeRides.length !== cached.rides.length) {
            await writeScopedHistoryState(AsyncStorage, capturedUserId, {
              motorcycles: cached.motorcycles,
              rides: safeRides,
            });
          }
          // The legacy standalone cache is still read as a fallback when no
          // combined history snapshot exists, so scrub it as well.
          await AsyncStorage.setItem(scoped(RIDES_KEY, capturedUserId), JSON.stringify(safeRides));
          if (!isCurrent()) return;
          setRides((previous) => isCurrent() ? withoutTombstonedSavedRides(previous, tombstones) : previous);
        });
      } catch {
        if (isCurrent()) {
          setRides([]);
          setSyncError('GARAGE_RIDE_TRASH_CLEANUP_FAILED');
        }
      } finally {
        inFlight = false;
      }
    };
    void sweep();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void sweep();
    });
    const hourly = setInterval(() => { void sweep(); }, 60 * 60 * 1000);
    return () => {
      active = false;
      appState.remove();
      clearInterval(hourly);
    };
  }, [syncUserId]);
  useEffect(() => {
    if (!syncUserId) {
      setIsLoading(false);
      return;
    }
    if (!isSessionReady) return;
    async function loadGarage() {
      const capturedUserId = syncUserId;
      if (!capturedUserId) return;
      const capturedGeneration = generation.current;
      const isCurrent = () => capturedUserId === syncUserId && capturedGeneration === generation.current;
      try {
        await withHistoryAccountTransaction(capturedUserId, async () => {
        const [storedGarage, storedSelectedId, storedRides, pending, scopedState] = await Promise.all([
          AsyncStorage.getItem(scoped(STORAGE_KEY, capturedUserId)),
          AsyncStorage.getItem(scoped(SELECTED_KEY, capturedUserId)),
          AsyncStorage.getItem(scoped(RIDES_KEY, capturedUserId)),
          pendingHistoryOperations(capturedUserId),
          readScopedHistoryState<Motorcycle, SavedRide>(
            AsyncStorage,
            capturedUserId,
            scoped(STORAGE_KEY, capturedUserId),
            scoped(RIDES_KEY, capturedUserId),
          ).catch(() => null),
        ]);
        // A missing cache is an empty garage.  Never seed a motorcycle on the
        // unauthenticated path: development fixtures must not leak into a
        // newly authenticated account or become mistaken for server data.
        const cacheMalformed = isMalformedCachedGarage(storedGarage) || isMalformedCachedGarage(storedRides);
        const parsedGarage: Motorcycle[] = scopedState?.motorcycles ?? readCachedGarage(storedGarage) as Motorcycle[];
        const nextSelectedId =
          storedSelectedId && parsedGarage.some((bike) => bike.id === storedSelectedId)
            ? storedSelectedId
            : parsedGarage[0]?.id ?? null;
        const parsedRides: SavedRide[] = scopedState?.rides ?? readCachedGarage(storedRides) as SavedRide[];
        const rideTombstones = await listAccountSavedRideDeletionTombstones(AsyncStorage, capturedUserId);
        const recovered = recoverPendingRides(
          parsedGarage,
          withoutTombstonedSavedRides(parsedRides, rideTombstones),
          pending,
        );
        recovered.rides = withoutTombstonedSavedRides(recovered.rides, rideTombstones);
        if (!isCurrent()) return;
        await writeScopedHistoryState(AsyncStorage, capturedUserId, recovered);
        await AsyncStorage.setItem(scoped(RIDES_KEY, capturedUserId), JSON.stringify(recovered.rides));
        if (!isCurrent()) return;
        setMotorcycles(recovered.motorcycles);
        setSelectedId(nextSelectedId);
         setRides(recovered.rides);
         if (cacheMalformed) setSyncError('Your offline garage cache was unreadable; showing server data.');
        });
      } catch {
        if (isCurrent()) {
          setRides([]);
          setSyncError('GARAGE_RIDE_TOMBSTONE_READ_FAILED');
        }
      } finally {
        if (isCurrent()) setIsLoading(false);
      }
    }
    void loadGarage();
  }, [isSessionReady, syncUserId]);

  // Local history remains usable offline. When a Clerk bearer is available,
  // reconcile from the owner-scoped API so a second device sees saved bikes.
  useEffect(() => {
    if (!syncUserId || !isSessionReady || isLoading) return;
    let active = true;
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    const isCurrent = () => active && capturedUserId === syncUserId && capturedGeneration === generation.current;
    let deletionTombstoneReadFailed = false;
    void withHistoryAccountTransaction(capturedUserId, async () => {
      try {
        const pulled = await pullHistoryChangesUnsafe(syncUserId);
        if (!isCurrent()) return;
        for (const change of pulled.changes) {
          if (change.entityType === 'motorcycle' && change.operation === 'delete') {
            invalidateHealthResource(capturedUserId, String(change.entityId));
          }
        }
        // Existing authenticated observations also invalidate Passport. They
        // grant no access and do not change the pull/replay payload or cursor.
        const passportChanges = new Set(pulled.changes
          .filter((change: any) => change.entityType === 'motorcycle')
          .map((change: any) => String(change.entityId)));
        for (const id of passportChanges) invalidatePassportCache(capturedUserId, id);
        // Passport cleanup failure is surfaced by its coordinator, never by
        // changing the existing history replay/cursor outcome.
        if (passportChanges.size) void drainPassportCleanup(AsyncStorage, capturedUserId).catch(() => {});
        const localEpoch = Number(await AsyncStorage.getItem(`@rahal/clear-epoch/${syncUserId}`) ?? 0) || 0;
        if (pulled.clearEpoch > localEpoch) {
          await AsyncStorage.setItem(`@rahal/clear-epoch/${syncUserId}`, String(pulled.clearEpoch));
          const stale = await pendingHistoryOperations(syncUserId);
          if (stale.length) await quarantineHistoryOperationsUnsafe(syncUserId);
        }
        const transferredMotorcycles = new Set(pulled.changes
          .filter((change: any) => change.operation === 'delete' && change.entityType === 'motorcycle' && change.payload?.ownershipTransferred)
          .map((change: any) => change.entityId));
        await quarantineTransferredHistoryOperationsUnsafe(syncUserId, transferredMotorcycles);
        const replayed = await replayHistoryOutboxUnsafe(syncUserId);
        if (!isCurrent()) return;
        setSyncError(historySyncError(replayed));
        const tombstones = new Set(pulled.changes.filter((change: any) => change.operation === 'delete').map((change: any) => change.entityId));
        const pending = await pendingHistoryOperations(syncUserId);
        let localRideDeletionTombstoneEntries;
        try {
          localRideDeletionTombstoneEntries =
            await listAccountSavedRideDeletionTombstones(AsyncStorage, capturedUserId);
        } catch (error) {
          deletionTombstoneReadFailed = true;
          throw error;
        }
        const localRideDeletionTombstones = savedRideTombstoneSet(localRideDeletionTombstoneEntries);
        if (!isCurrent()) return;
        const [remote, access] = await Promise.all([listMotorcycles(), getGarageAccess()]);
        const remoteRides = (await Promise.all(remote.map((bike) =>
          customFetch<SavedRide[]>(`/api/motorcycles/${encodeURIComponent(bike.id)}/rides`, { responseType: 'json' })
        ))).flat();
        if (!isCurrent()) return;
        const cachedState = await readScopedHistoryState<Motorcycle, SavedRide>(AsyncStorage, syncUserId, scoped(STORAGE_KEY, syncUserId), scoped(RIDES_KEY, syncUserId));
        const cachedBikes = cachedState.motorcycles;
        const cachedRides = cachedState.rides;
        const cachedById = new Map(cachedBikes.map((bike) => [bike.id, bike]));
        const remoteBikes = await Promise.all(remote.map(async (bike: any) =>
           {
             const cached = cachedById.get(bike.id);
             const imageUri = bike.imageUrl
               ? await loadPrivateImageUri(bike.imageUrl).catch(() =>
                   cached?.imagePath === bike.imageUrl ? cached?.imageUri : undefined)
               : undefined;
              const mapped = mapRemoteMotorcycleFields(bike, imageUri);
              const motorcycleImageMetadata = bike.configurationId
                ? await loadMotorcycleImageMetadata({
                  configurationId: bike.configurationId,
                  manufacturer: String(bike.manufacturer),
                  model: String(bike.model),
                  year: String(bike.modelYear),
                }).catch(() => undefined)
                : undefined;
             return {
               ...mapped,
               imagePath: bike.imageUrl ?? undefined,
                motorcycleImageMetadata,
               configurationId: bike.configurationId ?? undefined,
               variant: bike.variant ?? undefined,
                market: bike.market ?? undefined,
                language: bike.language ?? undefined,
                color: bike.color ?? undefined,
                 description: bike.description ?? undefined,
                vin: bike.vin ?? undefined,
                plateNumber: bike.plateNumber ?? undefined,
               catalogIdentity: bike.configurationId ? {
                 manufacturer: String(bike.manufacturer), model: String(bike.model),
                  year: String(bike.modelYear), engineSize: String(bike.engineSize ?? 'UNKNOWN'),
                  variant: String(bike.variant ?? 'UNKNOWN'), market: String(bike.market ?? 'UNKNOWN'),
                  language: String(bike.language ?? 'UNKNOWN'),
               } : undefined,
             };
           }
        ));
        // A permanently rejected create is not a usable motorcycle. Keeping it
        // visible causes every server-backed screen to call routes for an ID
        // that does not exist. Preserve the blocked outbox for diagnostics, but
        // remove the false active-garage representation.
        const pendingBikes = new Set(pending
          .filter((item) => item.kind === 'motorcycle' && !item.blocked)
          .map((item) => item.id));
        const pendingRideIds = new Set(pending.filter((item) => item.kind === 'ride').map((item) => item.id));
        const rideHistoryTombstones = new Set(pulled.changes.filter((change: any) => change.operation === 'delete' && change.entityType === 'ride').map((change: any) => change.entityId));
        const hydratedRides = remoteRides.map((ride: any) => ({
          ...ride,
          startedAt: new Date(ride.startedAt).getTime(),
          endedAt: new Date(ride.endedAt).getTime(),
          distanceKm: Number(ride.distanceKm),
          averageSpeedKmh: Number(ride.averageSpeedKmh),
        })).filter((ride: SavedRide) =>
          !rideHistoryTombstones.has(ride.id) &&
          !localRideDeletionTombstones.has(savedRideTombstoneIdentity(ride.motorcycleId, ride.id)));
        // Only the successful, current-owner Ride endpoint is authoritative
        // adoption input. Cached Garage history remains display-only until a
        // Ride is confirmed by the server; the archive API preserves any local
        // pending Save or Trash decision for the same stable Ride ID.
        const remoteMotorcycleIds = new Set(remote.map((bike: any) => bike.id));
        let rideArchiveAdoptionFailed = false;
        let rideArchiveRouteMissing = false;
        for (const ride of hydratedRides) {
          if (!isCurrent() || !remoteMotorcycleIds.has(ride.motorcycleId) ||
              rideHistoryTombstones.has(ride.id) ||
              localRideDeletionTombstones.has(savedRideTombstoneIdentity(ride.motorcycleId, ride.id))) continue;
          if (!Array.isArray(ride.route)) {
            rideArchiveAdoptionFailed = true;
            rideArchiveRouteMissing = true;
            continue;
          }
          try {
            await adoptConfirmedSavedRide(AsyncStorage, capturedUserId, ride.motorcycleId, ride);
          } catch {
            // Keep the authoritative server Ride visible if a legacy route
            // cannot be adopted, while surfacing that offline Trash is not
            // available for that record yet.
            rideArchiveAdoptionFailed = true;
          }
        }
        if (!isCurrent()) return;
        const recovered = reconcilePendingRidesWithRemote(remoteBikes, hydratedRides, pending);
        const synced = [
          ...recovered.motorcycles.filter((item) => !pendingBikes.has(item.id)),
          ...cachedBikes.filter((local) => pendingBikes.has(local.id) && !tombstones.has(local.id)),
        ];
        const mergedRides = [
          ...withoutTombstonedSavedRides(recovered.rides, localRideDeletionTombstoneEntries),
          ...withoutTombstonedSavedRides(cachedRides, localRideDeletionTombstoneEntries)
            .filter((local) => pendingRideIds.has(local.id) && !rideHistoryTombstones.has(local.id) && !recovered.rides.some((item) => item.id === local.id)),
        ];
        if (!isCurrent()) return;
        setMotorcycles(synced);
        setRides(mergedRides);
         const selected = accessibleMotorcycleSelection(selectedId, synced.map((bike) => bike.id), access);
        setSelectedId(selected);
        await Promise.all([
          commitHistoryPullUnsafe(syncUserId, { motorcycles: synced, rides: mergedRides }, pulled.cursor),
          selected ? AsyncStorage.setItem(scoped(SELECTED_KEY, syncUserId), selected) : Promise.resolve(),
        ]);
         syncRetryAttempt.current = 0;
          setSyncError(rideArchiveRouteMissing
            ? 'GARAGE_RIDE_ARCHIVE_ROUTE_MISSING'
            : rideArchiveAdoptionFailed ? 'GARAGE_RIDE_ARCHIVE_FAILED' : null);
      } catch (error) {
        // Keep the durable local cache visible while offline.
        if (isCurrent()) {
          if (deletionTombstoneReadFailed) setRides([]);
          const failure = getApiFailureKind(error);
           const retryable = failure === 'expired-auth' || failure === 'unauthorized' || failure === 'offline' || failure === 'unavailable';
           if (retryable && syncRetryAttempt.current < 2) {
             syncRetryAttempt.current += 1;
             syncRetryTimer.current = setTimeout(() => {
               syncRetryTimer.current = null;
               if (!active || capturedUserId !== syncUserId || capturedGeneration !== generation.current) return;
               setRefreshSignal((value) => value + 1);
             }, 400 * syncRetryAttempt.current);
           } else {
             setSyncError('GARAGE_SYNC_FAILED');
           }
        }
      }
    });
    return () => {
      active = false;
      if (syncRetryTimer.current) {
        clearTimeout(syncRetryTimer.current);
        syncRetryTimer.current = null;
      }
    };
  }, [isLoading, isSessionReady, refreshSignal, syncUserId]);

  const persistUnsafe = useCallback(async (next: Motorcycle[], nextSelectedId?: string | null) => {
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    const isCurrent = () => capturedUserId === syncUserId && capturedGeneration === generation.current;
    if (isCurrent()) setMotorcycles(next);
    if (capturedUserId) {
      const state = await readScopedHistoryState<Motorcycle, SavedRide>(AsyncStorage, capturedUserId, scoped(STORAGE_KEY, capturedUserId), scoped(RIDES_KEY, capturedUserId));
      await writeScopedHistoryState(AsyncStorage, capturedUserId, { motorcycles: next, rides: state.rides });
    }
    // Never write a legacy global cache. Unauthenticated state is intentionally
    // ephemeral and is cleared by the account transition above.
    if (!capturedUserId) return;
    if (!isCurrent()) return;
    if (nextSelectedId !== undefined) {
      setSelectedId(nextSelectedId);
       if (nextSelectedId && capturedUserId) await AsyncStorage.setItem(scoped(SELECTED_KEY, capturedUserId), nextSelectedId);
    }
  }, [syncUserId]);
  const persist = useCallback((next: Motorcycle[], nextSelectedId?: string | null) =>
    syncUserId ? withHistoryAccountTransaction(syncUserId, () => persistUnsafe(next, nextSelectedId)) : persistUnsafe(next, nextSelectedId),
  [persistUnsafe, syncUserId]);

  const addMotorcycle = useCallback(
    async (motorcycle: NewMotorcycle) => {
      const capturedUserId = syncUserId;
      const capturedGeneration = generation.current;
      if (!isAuthLoaded) {
        throw new Error('Your active session is still loading. Try again in a moment.');
      }
      if (!capturedUserId || !sessionIsSignedIn || !effectiveUserId) {
        throw new Error('Real account login required to save motorcycles to the cloud.');
      }
      if (capturedUserId !== effectiveUserId) {
        throw new Error('Your active session is not ready. Sign in again before adding a motorcycle.');
      }
      // Serialize creates so two Add Motorcycle screens cannot both append to
      // the same stale closure and accidentally discard the first bike.
      // Capture the prior queue before publishing this result. Reading the ref
      // inside the deferred account transaction would make the job wait on its
      // own promise and leave the Add screen stuck in "Saving".
      const priorAddQueue = addQueue.current;
      const result = withHistoryAccountTransaction(capturedUserId, () => enqueueGenerationWork(priorAddQueue, capturedGeneration, () => generation.current, async () => {
      if (capturedUserId !== syncUserId || capturedGeneration !== generation.current) {
        throw new Error('Account changed before motorcycle creation started.');
      }
      const localId = getId();
      const controller = new AbortController();
      addAbortControllers.current.add(controller);
      let created: any;
      try {
        // This is intentionally the final ownership check before the network
        // side effect. Account switching aborts requests already in flight.
        if (capturedUserId !== syncUserId || capturedGeneration !== generation.current) {
          throw new Error('Account changed before motorcycle creation started.');
        }
        created = await customFetch<any>('/api/motorcycles', {
          method: 'POST',
          responseType: 'json',
          signal: controller.signal,
          body: JSON.stringify({
            id: localId,
            configurationId: motorcycle.configurationId,
            manufacturer: motorcycle.manufacturer,
            model: motorcycle.model,
            modelYear: Number(motorcycle.year),
            variant: motorcycle.variant,
            market: motorcycle.market,
             engineSize: motorcycle.engineSize,
             language: motorcycle.language,
            currentMileage: motorcycle.mileage,
            nickname: motorcycle.nickname,
             color: motorcycle.color,
             description: motorcycle.description,
             vin: motorcycle.vin,
             plateNumber: motorcycle.plateNumber,
             initialService: motorcycle.initialService?.date && motorcycle.initialService?.work ? {
               completedAt: motorcycle.initialService.date,
               completedMileage: motorcycle.initialService.mileage ? Number(motorcycle.initialService.mileage) : motorcycle.mileage,
               performedWork: motorcycle.initialService.work,
               notes: motorcycle.initialService.notes,
             } : undefined,
          }),
        });
      } finally {
        addAbortControllers.current.delete(controller);
      }
      // A successful HTTP response is not enough: accepting an empty or
      // malformed body would create a local bike that can never be addressed
      // by server-backed screens.
      if (!isCreatedMotorcycle(created)) {
        throw new Error('Motorcycle creation returned an invalid response.');
      }
      const mapped = mapRemoteMotorcycleFields(created);
       // A local URI is not a server-authoritative photo. Keep it only in the
       // durable outbox value until claim + attach succeeds, otherwise a
       // failed upload would appear as a falsely saved garage photo.
       const next: Motorcycle = {
        ...motorcycle,
        ...mapped,
        id: created.id,
        rahalMotorcycleId: created.rahalMotorcycleId,
        configurationId: created.configurationId ?? motorcycle.configurationId,
        revision: created.revision,
        status: 'Ready to ride',
        // A new profile has no manufacturer-verified service interval yet.
        // Never infer one from mileage or a generic reminder.
        nextServiceMileage: undefined,
        nextServiceName: undefined,
        lastServiceMileage: undefined,
         imageUri: undefined,
      };
      const currentState = await readScopedHistoryState<Motorcycle, SavedRide>(
        AsyncStorage, capturedUserId, scoped(STORAGE_KEY, capturedUserId), scoped(RIDES_KEY, capturedUserId),
      );
      const currentBikes = currentState.motorcycles.length ? currentState.motorcycles : motorcycles;
      if (capturedUserId !== syncUserId || capturedGeneration !== generation.current) return;
      const merged = mergeMotorcycles(currentBikes, next, selectedId);
      await persistUnsafe(merged.motorcycles, merged.selectedId);
      if (motorcycle.imageUri) {
        await enqueueHistoryOperationUnsafe(capturedUserId, {
          kind: 'motorcycle',
          id: next.id,
           value: { ...next, imageUri: motorcycle.imageUri },
          expectedRevision: created.revision,
        });
        await replayHistoryOutboxUnsafe(capturedUserId);
      }
      if (capturedUserId === syncUserId && capturedGeneration === generation.current) {
        // Always reconcile after a server create, not only after an image
        // upload, so navigation and reload converge on owner-scoped data.
        setRefreshSignal((value) => value + 1);
      }
      }));
      addQueue.current = result.catch(() => undefined);
      return result;
    },
    [effectiveUserId, isAuthLoaded, motorcycles, persist, selectedId, sessionIsSignedIn, syncUserId],
  );

  const selectMotorcycle = useCallback(
    async (id: string) => {
      const capturedUserId = syncUserId;
      const capturedGeneration = generation.current;
      if (!motorcycles.some((bike) => bike.id === id)) {
        throw new Error('Motorcycle is no longer available.');
      }
      if (!capturedUserId) throw new Error('Sign in before selecting a motorcycle.');
      await withHistoryAccountTransaction(capturedUserId, async () => {
        if (capturedUserId !== syncUserId || capturedGeneration !== generation.current) return;
        await AsyncStorage.setItem(scoped(SELECTED_KEY, capturedUserId), id);
        if (capturedUserId === syncUserId && capturedGeneration === generation.current) {
          setSelectedId(id);
        }
      });
    },
    [motorcycles, syncUserId],
  );

  const addMileage = useCallback(
    async (distance: number) => {
      const capturedUserId = syncUserId;
      const capturedGeneration = generation.current;
      if (!selectedId || !capturedUserId) return;
      const operation = () => withHistoryAccountTransaction(capturedUserId, async () => {
      // Re-read inside the serialized history state so simultaneous mileage
      // events cannot both derive from the same React render.
      const state = await readScopedHistoryState<Motorcycle, SavedRide>(
        AsyncStorage, capturedUserId, scoped(STORAGE_KEY, capturedUserId), scoped(RIDES_KEY, capturedUserId),
      );
      if (capturedGeneration !== generation.current || capturedUserId !== syncUserId) return;
      const currentBikes = state.motorcycles.length ? state.motorcycles : motorcycles;
      const next = currentBikes.map((bike) =>
        bike.id === selectedId
          ? { ...bike, mileage: Math.round((bike.mileage + distance) * 10) / 10 }
          : bike,
      );
      await persistUnsafe(next);
      if (capturedUserId) {
        const updated = next.find((bike) => bike.id === selectedId);
        if (updated) {
           await enqueueHistoryOperationUnsafe(capturedUserId, {
            kind: 'motorcycle', id: updated.id, value: updated,
            expectedRevision: state.motorcycles.find((bike) => bike.id === selectedId)?.revision,
          });
          await replayHistoryOutboxUnsafe(capturedUserId);
          if (capturedUserId === syncUserId && capturedGeneration === generation.current) {
            setRefreshSignal((value) => value + 1);
          }
        }
      }
      });
      const result = mutationQueue.current.then(operation);
      mutationQueue.current = result.then(() => undefined, () => undefined);
      await result;
    },
     [motorcycles, persist, selectedId, syncUserId],
  );

  const deleteMotorcycle = useCallback(async (id: string, expectedRevision: number) => {
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    const bike = motorcycles.find((item) => item.id === id);
    if (!bike) throw new Error('MOTORCYCLE_NOT_AVAILABLE');
    if (!capturedUserId) throw new Error('GARAGE_SYNC_IDENTITY_NOT_READY');
    if (capturedGeneration !== generation.current || capturedUserId !== syncUserId) {
      throw new Error('GARAGE_ACCOUNT_CHANGED');
    }
    await withHistoryAccountTransaction(capturedUserId, async () => {
      await deleteMotorcycleRequest(id, { expectedRevision });
      if (capturedGeneration !== generation.current || capturedUserId !== syncUserId) {
        throw new Error('GARAGE_ACCOUNT_CHANGED');
      }
      invalidatePassportCache(capturedUserId, id);
      invalidateHealthResource(capturedUserId, id);
      void drainPassportCleanup(AsyncStorage, capturedUserId).catch(() => {});
      const next = motorcycles.filter((item) => item.id !== id);
      const nextSelectedId = selectedId === id ? next[0]?.id ?? null : selectedId;
      await persistUnsafe(next, nextSelectedId);
      await AsyncStorage.setItem(`@rahal/deleted-motorcycle/${capturedUserId}/${id}`, JSON.stringify({ id, revision: expectedRevision + 1, deletedAt: Date.now() }));
      setRefreshSignal((value) => value + 1);
    });
  }, [motorcycles, persistUnsafe, selectedId, syncUserId]);

  const readAuthoritativeMotorcycle = useCallback(async (id: string): Promise<Motorcycle> => {
    const bike = await customFetch<any>(`/api/motorcycles/${encodeURIComponent(id)}`, { responseType: 'json' });
    if (!bike || typeof bike.id !== 'string') throw new Error('Motorcycle refresh returned an invalid response.');
    // Do not mark an attachment as saved if its private asset cannot be displayed yet.
    // Keeping the prior cache intact lets the user retry the same receipt safely.
    const imageUri = bike.imageUrl ? await loadPrivateImageUri(bike.imageUrl) : undefined;
    const mapped = mapRemoteMotorcycleFields(bike, imageUri);
    const motorcycleImageMetadata = bike.configurationId
      ? await loadMotorcycleImageMetadata({
        configurationId: bike.configurationId,
        manufacturer: String(bike.manufacturer),
        model: String(bike.model),
        year: String(bike.modelYear),
      }).catch(() => undefined)
      : undefined;
    return {
      ...mapped,
      imagePath: bike.imageUrl ?? undefined,
      motorcycleImageMetadata,
      id: bike.id,
      rahalMotorcycleId: bike.rahalMotorcycleId,
      configurationId: bike.configurationId ?? undefined,
      variant: bike.variant ?? undefined,
      market: bike.market ?? undefined,
      language: bike.language ?? undefined,
      color: bike.color ?? undefined,
      description: bike.description ?? undefined,
      vin: bike.vin ?? undefined,
      plateNumber: bike.plateNumber ?? undefined,
      revision: bike.revision,
    } as Motorcycle;
  }, []);

  const applyAuthoritativeMotorcycle = useCallback(async (bike: Motorcycle, userId: string, capturedGeneration: number) => {
    if (userId !== syncUserId || capturedGeneration !== generation.current) {
      throw new Error('GARAGE_ACCOUNT_CHANGED');
    }
    const state = await readScopedHistoryState<Motorcycle, SavedRide>(
      AsyncStorage, userId, scoped(STORAGE_KEY, userId), scoped(RIDES_KEY, userId),
    );
    const next = state.motorcycles.map((item) => item.id === bike.id ? { ...item, ...bike } : item);
    await persistUnsafe(next);
    if (userId === syncUserId && capturedGeneration === generation.current) setRefreshSignal((value) => value + 1);
    return bike;
  }, [persistUnsafe, syncUserId]);

  const refreshMotorcycle = useCallback(async (id: string) => {
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    if (!capturedUserId) throw new Error('GARAGE_SYNC_IDENTITY_NOT_READY');
    return withHistoryAccountTransaction(capturedUserId, async () => {
      const bike = await readAuthoritativeMotorcycle(id);
      return applyAuthoritativeMotorcycle(bike, capturedUserId, capturedGeneration);
    });
  }, [applyAuthoritativeMotorcycle, readAuthoritativeMotorcycle, syncUserId]);

  const updateMotorcycleProfile = useCallback(async (
    id: string,
    expectedRevision: number,
    changes: Partial<Pick<Motorcycle, 'nickname' | 'color' | 'description' | 'vin' | 'plateNumber'>>,
  ) => {
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    if (!capturedUserId) throw new Error('GARAGE_SYNC_IDENTITY_NOT_READY');
    const operation = mutationQueue.current.then(() => withHistoryAccountTransaction(capturedUserId, async () => {
      if (capturedUserId !== syncUserId || capturedGeneration !== generation.current) throw new Error('GARAGE_ACCOUNT_CHANGED');
      const payload = Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined));
      await customFetch(`/api/motorcycles/${encodeURIComponent(id)}`, {
        method: 'PATCH', responseType: 'json',
        body: JSON.stringify({ ...payload, expectedRevision }),
      });
      return applyAuthoritativeMotorcycle(
        await readAuthoritativeMotorcycle(id), capturedUserId, capturedGeneration,
      );
    }));
    mutationQueue.current = operation.then(() => undefined, () => undefined);
    return operation;
  }, [applyAuthoritativeMotorcycle, readAuthoritativeMotorcycle, syncUserId]);

  const saveMotorcyclePhoto = useCallback(async (
    id: string,
    expectedRevision: number,
    file: GaragePhotoFile,
    operationId: string,
  ) => {
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    if (!capturedUserId) throw new Error('GARAGE_SYNC_IDENTITY_NOT_READY');
    const operation = mutationQueue.current.then(() => withHistoryAccountTransaction(capturedUserId, async () => {
      if (capturedUserId !== syncUserId || capturedGeneration !== generation.current) throw new Error('GARAGE_ACCOUNT_CHANGED');
      const claimKey = `@rahal/photo-claim/${capturedUserId}/${id}/${operationId}`;
      let claim: Awaited<ReturnType<typeof claimGaragePhoto>> | undefined;
      let attachOperationId = operationId;
      const savedClaim = await AsyncStorage.getItem(claimKey);
      if (savedClaim) {
        try {
          const parsed = JSON.parse(savedClaim);
          if (parsed?.claimId && parsed?.expiresAt) claim = parsed;
          if (parsed?.operationId) attachOperationId = parsed.operationId;
        } catch {
          await AsyncStorage.removeItem(claimKey);
        }
      }
      if (!claim) claim = await claimGaragePhoto(id, file);
      if (capturedUserId !== syncUserId || capturedGeneration !== generation.current) throw new Error('GARAGE_ACCOUNT_CHANGED');
      const activeClaim = claim;
      try {
        await AsyncStorage.setItem(claimKey, JSON.stringify({ ...activeClaim, operationId: attachOperationId }));
        await attachGaragePhoto(id, expectedRevision, attachOperationId, activeClaim.claimId);
      } catch (error) {
        const expired = typeof activeClaim.expiresAt === 'string' && new Date(activeClaim.expiresAt).getTime() <= Date.now();
        if (!expired || !isExpiredUploadClaimError(error)) throw error;
        claim = await claimGaragePhoto(id, file);
        if (capturedUserId !== syncUserId || capturedGeneration !== generation.current) throw new Error('GARAGE_ACCOUNT_CHANGED');
        attachOperationId = garagePhotoOperationId();
        await AsyncStorage.setItem(claimKey, JSON.stringify({ ...claim, operationId: attachOperationId }));
        await attachGaragePhoto(id, expectedRevision, attachOperationId, claim.claimId);
      }
      const updated = await applyAuthoritativeMotorcycle(
        await readAuthoritativeMotorcycle(id), capturedUserId, capturedGeneration,
      );
      await AsyncStorage.removeItem(claimKey);
      return updated;
    }));
    mutationQueue.current = operation.then(() => undefined, () => undefined);
    return operation;
  }, [applyAuthoritativeMotorcycle, readAuthoritativeMotorcycle, syncUserId]);

  const removeMotorcyclePhoto = useCallback(async (
    id: string,
    expectedRevision: number,
    operationId: string,
  ) => {
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    if (!capturedUserId) throw new Error('GARAGE_SYNC_IDENTITY_NOT_READY');
    const operation = mutationQueue.current.then(() => withHistoryAccountTransaction(capturedUserId, async () => {
      if (capturedUserId !== syncUserId || capturedGeneration !== generation.current) throw new Error('GARAGE_ACCOUNT_CHANGED');
      await removeGaragePhoto(id, expectedRevision, operationId);
      return applyAuthoritativeMotorcycle(
        await readAuthoritativeMotorcycle(id), capturedUserId, capturedGeneration,
      );
    }));
    mutationQueue.current = operation.then(() => undefined, () => undefined);
    return operation;
  }, [applyAuthoritativeMotorcycle, readAuthoritativeMotorcycle, syncUserId]);

  const saveRide = useCallback(async (ride: SavedRide) => {
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    const isCurrent = () => capturedUserId === syncUserId && capturedGeneration === generation.current;
    // Read persisted values so a repeated Save tap (or app resume) cannot add mileage twice.
    if (savingRideIds.current.has(ride.id)) return 'busy' as const;
    if (!capturedUserId) return 'busy' as const;
    savingRideIds.current.add(ride.id);
    try {
    return await withHistoryAccountTransaction(capturedUserId, async () => {
    const state = capturedUserId
      ? await readScopedHistoryState<Motorcycle, SavedRide>(AsyncStorage, capturedUserId, scoped(STORAGE_KEY, capturedUserId), scoped(RIDES_KEY, capturedUserId))
      : { rides: [], motorcycles: [] };
    const persistedRides = state.rides;
    const mileageBefore = state.motorcycles.find((bike) => bike.id === ride.motorcycleId)?.mileage;
    const alreadySaved = persistedRides.some((item) => item.id === ride.id);
    const mileageAfter = alreadySaved ? mileageBefore : Math.round(((mileageBefore ?? 0) + ride.distanceKm) * 10) / 10;
    if (!isCurrent()) return 'busy' as const;
    await enqueueHistoryOperationUnsafe(capturedUserId, { kind: 'ride', id: ride.id, value: { ...ride, mileageBefore: alreadySaved ? undefined : mileageBefore, mileageAfter } });
    if (alreadySaved) {
      await replayHistoryOutboxUnsafe(capturedUserId);
      if (isCurrent()) setRefreshSignal((value) => value + 1);
      return 'already-saved' as const;
    }
    const nextRides = [ride, ...persistedRides];
    const persistedGarage = state.motorcycles;
    const nextGarage = persistedGarage.map((bike) =>
      bike.id === ride.motorcycleId
        ? { ...bike, mileage: Math.round((bike.mileage + ride.distanceKm) * 10) / 10 }
        : bike,
    );
    if (!isCurrent()) return 'busy' as const;
    await writeScopedHistoryState(AsyncStorage, capturedUserId, { motorcycles: nextGarage, rides: nextRides });
    if (isCurrent()) {
      setRides(nextRides);
      setMotorcycles(nextGarage);
    }
    await replayHistoryOutboxUnsafe(capturedUserId);
    if (isCurrent()) setRefreshSignal((value) => value + 1);
    return 'saved' as const;
    });
    } finally {
      savingRideIds.current.delete(ride.id);
    }
  }, [motorcycles, syncUserId]);

  const clearGarage = useCallback(async () => {
    const capturedUserId = syncUserId;
    const capturedGeneration = generation.current;
    const isCurrent = () => capturedUserId === syncUserId && capturedGeneration === generation.current;
    try {
      if (capturedUserId) await withHistoryAccountTransaction(capturedUserId, async () => {
        await clearSynchronizedHistoryUnsafe(capturedUserId);
        await Promise.all([
          AsyncStorage.removeItem(scoped(STORAGE_KEY, capturedUserId)),
          AsyncStorage.removeItem(scoped(RIDES_KEY, capturedUserId)),
          AsyncStorage.removeItem(scoped(SELECTED_KEY, capturedUserId)),
          AsyncStorage.removeItem(scopedHistoryStateKey(capturedUserId)),
        ]);
      });
      if (isCurrent()) {
        setMotorcycles([]);
        setSelectedId(null);
        setRides([]);
      }
    } catch (error) {
      if (isCurrent()) setSyncError(error instanceof Error ? error.message : 'Could not clear cloud garage.');
    }
  }, [syncUserId]);

  const clearLocalAccount = useCallback(async () => {
    const capturedUserId = syncUserId;
    if (!capturedUserId) return;
    generation.current += 1;
    addAbortControllers.current.forEach((controller) => controller.abort());
    addAbortControllers.current.clear();
    addQueue.current = Promise.resolve();
    mutationQueue.current = Promise.resolve();
    savingRideIds.current.clear();
    setMotorcycles([]);
    setSelectedId(null);
    setRides([]);
    setSyncError(null);
    setIsLoading(false);
    await withHistoryAccountTransaction(capturedUserId, () =>
      cleanupAccountStorage(
        AsyncStorage,
        capturedUserId,
        () => quarantineHistoryOperationsUnsafe(capturedUserId),
        { clearMigration: true },
      ),
    );
  }, [syncUserId]);

  const selectedMotorcycle =
    motorcycles.find((motorcycle) => motorcycle.id === selectedId) ?? motorcycles[0] ?? null;

  const value = useMemo(
    () => ({
      motorcycles,
      selectedMotorcycle,
      selectedId,
      isLoading,
      addMotorcycle,
      selectMotorcycle,
      addMileage,
      deleteMotorcycle,
      updateMotorcycleProfile,
      refreshMotorcycle,
      saveMotorcyclePhoto,
      removeMotorcyclePhoto,
      rides,
      saveRide,
      clearGarage,
      clearLocalAccount,
      syncError,
      refreshHistory: () => setRefreshSignal((current) => current + 1),
      isGuestMode,
      isSessionSignedIn: sessionIsSignedIn,
      sessionUserId: effectiveUserId ?? null,
      isSessionReady,
    }),
    [addMileage, addMotorcycle, clearGarage, clearLocalAccount, deleteMotorcycle, effectiveUserId, isGuestMode, isLoading, isSessionReady, motorcycles, rides, saveRide, selectedId, selectedMotorcycle, selectMotorcycle, sessionIsSignedIn, syncError, updateMotorcycleProfile, refreshMotorcycle, saveMotorcyclePhoto, removeMotorcyclePhoto],
  );

  const temporaryBikes: Motorcycle[] = guest.motorcycles.map(bike => ({
    ...bike, engineSize: bike.engineSize ?? '', nickname: bike.nickname ?? '',
    mileage: bike.mileage ?? 0, status: 'Ready to ride', revision: 0,
  }));
  const deny = async (): Promise<never> => { throw new Error('سجّل الدخول لاستخدام هذه الميزة.'); };
  const temporaryValue: GarageContextValue = {
    ...value,
    motorcycles: temporaryBikes,
    selectedMotorcycle: temporaryBikes.find(bike => bike.id === guestSelectedId) ?? temporaryBikes[0] ?? null,
    selectedId: guestSelectedId ?? temporaryBikes[0]?.id ?? null,
    isLoading: false,
    rides: [],
    syncError: null,
    addMotorcycle: async (bike) => {
      const added = await guest.addMotorcycle({
        manufacturer: bike.manufacturer, model: bike.model, year: bike.year,
        engineSize: bike.engineSize, nickname: bike.nickname, mileage: bike.mileage,
        color: bike.color, description: bike.description, vin: bike.vin, plateNumber: bike.plateNumber,
      });
      setGuestSelectedId(added.id);
    },
    selectMotorcycle: async id => { setGuestSelectedId(id); },
    deleteMotorcycle: async id => guest.deleteMotorcycle(id),
    updateMotorcycleProfile: async (id, _revision, changes) => {
      const updated = await guest.updateMotorcycle(id, changes);
      return { ...updated, engineSize: updated.engineSize ?? '', nickname: updated.nickname ?? '', mileage: updated.mileage ?? 0, status: 'Ready to ride', revision: 0 };
    },
    refreshMotorcycle: async id => {
      const bike = temporaryBikes.find(item => item.id === id);
      if (!bike) throw new Error('الدراجة غير موجودة.');
      return bike;
    },
    addMileage: deny, saveRide: deny, saveMotorcyclePhoto: deny, removeMotorcyclePhoto: deny,
    clearGarage: guest.exitGuest, clearLocalAccount: guest.exitGuest,
    refreshHistory: () => undefined,
  };
  return <GarageContext.Provider value={isGuestMode ? temporaryValue : value}>{children}</GarageContext.Provider>;
}

export function useGarage() {
  const value = useContext(GarageContext);
  if (!value) throw new Error('useGarage must be used within GarageProvider');
  return value;
}