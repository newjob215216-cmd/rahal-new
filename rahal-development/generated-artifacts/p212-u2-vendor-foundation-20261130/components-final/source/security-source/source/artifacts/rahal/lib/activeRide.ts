import type { GpsPoint } from './gps.ts';
import { filterGpsPoint, isValidSourceTimestamp } from './gps.ts';

/**
 * The ride journal is deliberately independent of React and AsyncStorage.  The
 * background task and the foreground screen both use this same journal, while
 * tests can inject a small in-memory store.
 */
export type RidePersistence = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
  getAllKeys?: () => Promise<readonly string[]>;
};

export type ActiveRideStatus = 'riding' | 'paused' | 'stopped';
export type LocalDiscardState = 'none' | 'undo-window' | 'undo-pending' | 'discard-pending';

export type FinalizedRide = {
  id: string;
  motorcycleId: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  distanceKm: number;
  averageSpeedKmh: number;
  route: Array<{ latitude: number; longitude: number; accuracy: number | null; timestamp: number }>;
  startLocation?: { latitude: number; longitude: number };
  endLocation?: { latitude: number; longitude: number };
};

export type ActiveRide = {
  version: 1;
  accountId: string;
  motorcycleId: string;
  id: string;
  startedAt: number;
  updatedAt: number;
  status: ActiveRideStatus;
  route: GpsPoint[];
  distanceMeters: number;
  lastSeenAt: number | null;
  lastAccuracy: number | null;
  /** Wall-clock time at which the current pause began. */
  pausedAt: number | null;
  /** Total time spent paused, excluded from the mileage-authoritative timer. */
  pausedDurationMs: number;
  /** Local-only discard transaction; no server request is made here. */
  discardState: LocalDiscardState;
  discardDeadlineAt: number | null;
  discardedAt?: number | null;
  discardOperationId?: string | null;
  discardRecordedAt?: string | null;
  undoOperationId?: string | null;
  undoRecordedAt?: string | null;
  undoExpired?: boolean;
  serverTerminalConfirmed?: 'DISCARDED' | 'SAVED' | null;
  restoreOperationId?: string | null;
  restoreRecordedAt?: string | null;
  finalizedRide?: FinalizedRide;
  /** The exact command body awaiting durable placement in the existing outbox. */
  pendingAction?: RideCommand | null;
  /** Last accepted lifecycle intent, for duplicate callbacks after enqueue. */
  lastAction?: Pick<RideCommand, 'command' | 'operationId'> | null;
  /** Replay guard for delayed callbacks after subsequent pause/resume cycles. */
  acceptedActions?: Array<Pick<RideCommand, 'command' | 'operationId'>>;
};

export type IngestResult = {
  accepted: boolean;
  duplicate?: boolean;
  reason?: string;
  distanceMeters: number;
  ride: ActiveRide | null;
};

export const ACTIVE_RIDE_PREFIX = '@rahal/active-ride/v1/';
export const CURRENT_RIDE_SCOPE_KEY = '@rahal/active-ride/current-scope';
export const ORPHANED_RIDE_SCOPE_KEY = '@rahal/active-ride/orphaned-scope';
export const RIDE_COMMAND_OUTBOX_PREFIX = '@rahal/ride-command-outbox/v1/';
export const RIDE_SAVED_PENDING_PREFIX = '@rahal/ride-saved-pending/v1/';
export const RIDE_PENDING_SAVE_PREFIX = '@rahal/ride-pending-save/v1/';
export const RIDE_TRASH_PREFIX = '@rahal/ride-trash/v1/';
export const RIDE_SAVED_TOMBSTONE_PREFIX = '@rahal/ride-saved-tombstone/v1/';
export const RIDE_TRASH_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

export type RideTrashEntry = {
  kind?: 'discarded';
  version: 1;
  accountId: string;
  motorcycleId: string;
  clientRideId: string;
  ride: FinalizedRide;
  discardedAt: number;
  expiresAt: number;
  discardOperationId: string;
  undoOperationId: string | null;
  serverDiscarded: boolean;
  state: 'trashed' | 'restore-pending';
  restoreOperationId: string | null;
  restoreRecordedAt: string | null;
};

export type SavedRideSyncStatus = 'pending' | 'synced';
export type SavedRideLocalState = 'saved' | 'trashed';

export type PendingSavedRide = {
  handoffStatus?: 'archived' | 'server-reconciliation-required';
  version: 1;
  accountId: string;
  motorcycleId: string;
  clientRideId: string;
  saveOperationId: string;
  saveRecordedAt: string;
  saveCommand: RideCommand;
  ride: FinalizedRide;
  origin?: 'local-save' | 'server-adopted';
  /** Local availability is independent of server synchronization. */
  localState: SavedRideLocalState;
  syncStatus: SavedRideSyncStatus;
  savedAt: number;
  deletedAt: number | null;
  trashExpiresAt: number | null;
  deleteOperationId: string | null;
  restoreOperationId: string | null;
  restoreRecordedAt: string | null;
  serverDeleted: boolean;
  /** Compatibility projection for callers from before syncStatus was split. */
  state: 'pending' | 'confirmed';
  confirmedAt: number | null;
};

export type SavedRideTrashEntry = {
  kind: 'saved';
  version: 1;
  accountId: string;
  motorcycleId: string;
  clientRideId: string;
  ride: FinalizedRide;
  deletedAt: number;
  expiresAt: number;
  deleteOperationId: string;
  restoreOperationId: string | null;
  restoreRecordedAt: string | null;
  serverDeleted: boolean;
  syncStatus: SavedRideSyncStatus;
};

/** Route-free local delete intent retained after the private route is purged. */
export type SavedRideDeletionTombstone = {
  version: 1;
  accountId: string;
  motorcycleId: string;
  clientRideId: string;
  saveOperationId: string;
  deleteOperationId: string;
  deletedAt: number;
  saveResolution: 'unresolved' | 'saved-confirmed' | 'delete-confirmed';
  serverDeleted: boolean;
};

export type LocalRideTrashEntry = RideTrashEntry | SavedRideTrashEntry;
export const RIDE_TRASH_REPLAY_GRACE_MS = 7 * 24 * 60 * 60 * 1000;
export type PendingSavedRideRecoveryRequired = {
  handoffStatus: 'server-reconciliation-required';
  clientRideId: string;
  saveOperationId: null;
  ride: FinalizedRide;
};

export class RideSaveCommandMissingError extends Error {
  readonly code = 'ride-save-command-missing';

  constructor(clientRideId: string) {
    super(`ride-save-command-missing:${clientRideId}`);
    this.name = 'RideSaveCommandMissingError';
  }
}

export type RideCommand = {
  clientRideId: string;
  operationId: string;
  motorcycleId?: string;
  command: 'START' | 'PAUSE' | 'RESUME' | 'STOP' | 'SAVE' | 'DISCARD' | 'UNDO' | 'RESTORE' |
    'DELETE_SAVED' | 'RESTORE_SAVED';
  startedAt?: string;
  recordedAt?: string;
  distanceKm?: number;
  durationSeconds?: number;
  deviceMetadata?: Record<string, string>;
  ride?: Record<string, unknown>;
};

const queues = new Map<string, Promise<unknown>>();

const serial = <T>(key: string, work: () => Promise<T>) => {
  const prior = queues.get(key) ?? Promise.resolve();
  const next = prior.then(work, work);
  queues.set(key, next);
  const cleanup = () => {
    if (queues.get(key) === next) queues.delete(key);
  };
  void next.then(cleanup, cleanup);
  return next;
};

const scopePart = (value: string) => encodeURIComponent(value);
export const activeRideKey = (accountId: string, motorcycleId: string) =>
  `${ACTIVE_RIDE_PREFIX}${scopePart(accountId)}/${scopePart(motorcycleId)}`;
export const rideCommandOutboxKey = (accountId: string, motorcycleId: string) =>
  `${RIDE_COMMAND_OUTBOX_PREFIX}${scopePart(accountId)}/${scopePart(motorcycleId)}`;
export const rideSavedPendingKey = (accountId: string, motorcycleId: string) =>
  `${RIDE_SAVED_PENDING_PREFIX}${scopePart(accountId)}/${scopePart(motorcycleId)}`;
export const ridePendingSaveKey = (accountId: string, motorcycleId: string) =>
  `${RIDE_PENDING_SAVE_PREFIX}${scopePart(accountId)}/${scopePart(motorcycleId)}`;
export const rideTrashKey = (accountId: string, motorcycleId: string) =>
  `${RIDE_TRASH_PREFIX}${scopePart(accountId)}/${scopePart(motorcycleId)}`;
export const rideSavedTombstoneKey = (accountId: string, motorcycleId: string) =>
  `${RIDE_SAVED_TOMBSTONE_PREFIX}${scopePart(accountId)}/${scopePart(motorcycleId)}`;

const assertRideScope = (accountId: string, motorcycleId: string) => {
  if (!accountId || accountId === '__unauthenticated__' || !motorcycleId) {
    throw new Error('ride-scope-required');
  }
};

export const markRideSavedPending = (store: RidePersistence, accountId: string, motorcycleId: string, rideId: string) =>
  serial(rideSavedPendingKey(accountId, motorcycleId), () =>
    store.setItem(rideSavedPendingKey(accountId, motorcycleId), JSON.stringify({ rideId })));
export async function readRideSavedPending(store: RidePersistence, accountId: string, motorcycleId: string) {
  const raw = await store.getItem(rideSavedPendingKey(accountId, motorcycleId));
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { rideId?: string };
    return value.rideId || null;
  } catch { return null; }
}
export const clearRideSavedPending = (
  store: RidePersistence, accountId: string, motorcycleId: string, expectedRideId?: string,
) => serial(rideSavedPendingKey(accountId, motorcycleId), async () => {
  const key = rideSavedPendingKey(accountId, motorcycleId);
  if (expectedRideId) {
    const raw = await store.getItem(key);
    if (!raw) return;
    try {
      if ((JSON.parse(raw) as { rideId?: unknown }).rideId !== expectedRideId) return;
    } catch { return; }
  } else {
    const raw = await store.getItem(key);
    if (raw) {
      try {
        const marker = JSON.parse(raw) as { rideId?: unknown };
        if (typeof marker.rideId !== 'string' || !marker.rideId) return;
        const [live, archive] = await Promise.all([
          read(store, accountId, motorcycleId),
          readPendingSaveBucket(store, accountId, motorcycleId),
        ]);
        // A legacy caller has no Ride ID parameter. Never let an older
        // acknowledgement erase a newer live or archived Save marker.
        if (live ||
            archive.entries.some((entry) => entry.clientRideId === marker.rideId)) return;
      } catch { return; }
    }
  }
  await store.removeItem(key);
});

export const rideScope = (accountId: string, motorcycleId: string) => ({ accountId, motorcycleId });

const pointKey = (point: Pick<GpsPoint, 'latitude' | 'longitude' | 'timestamp'>) =>
  `${point.timestamp}:${point.latitude.toFixed(7)}:${point.longitude.toFixed(7)}`;

const createId = () =>
  `ride-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

async function read(store: RidePersistence, accountId: string, motorcycleId: string) {
  const raw = await store.getItem(activeRideKey(accountId, motorcycleId));
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as ActiveRide;
    if (
      value.version !== 1 ||
      value.accountId !== accountId ||
      value.motorcycleId !== motorcycleId ||
      !value.id ||
      !Array.isArray(value.route)
    ) return null;
    // v1 journals created before pause accounting are still valid. Normalize
    // missing fields at the read boundary so every caller gets safe numbers.
    return {
      ...value,
      pausedAt: value.pausedAt ?? null,
      pausedDurationMs: Number.isFinite(value.pausedDurationMs) ? value.pausedDurationMs : 0,
      discardState: value.discardState ?? 'none',
      discardDeadlineAt: value.discardDeadlineAt ?? null,
      discardedAt: value.discardedAt ?? null,
      discardOperationId: value.discardOperationId ??
        (value.discardState === 'undo-window' || value.discardState === 'undo-pending' || value.discardState === 'discard-pending'
          ? `ride-discard-${value.id}-${value.discardDeadlineAt ?? value.updatedAt}`
          : null),
      discardRecordedAt: value.discardRecordedAt ??
        (value.discardState === 'undo-window' || value.discardState === 'undo-pending' || value.discardState === 'discard-pending'
          ? new Date((value.discardDeadlineAt ?? value.updatedAt + DISCARD_WINDOW_MS) - DISCARD_WINDOW_MS).toISOString()
          : null),
      undoOperationId: value.undoOperationId ?? null,
      undoRecordedAt: value.undoRecordedAt ?? null,
      undoExpired: value.undoExpired ?? false,
      serverTerminalConfirmed: value.serverTerminalConfirmed ?? null,
      restoreOperationId: value.restoreOperationId ?? null,
      restoreRecordedAt: value.restoreRecordedAt ?? null,
    };
  } catch {
    return null;
  }
}

const write = (store: RidePersistence, ride: ActiveRide) =>
  store.setItem(activeRideKey(ride.accountId, ride.motorcycleId), JSON.stringify(ride));

const operationId = () => `ride-op-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export async function enqueueRideCommand(
  store: RidePersistence, accountId: string, motorcycleId: string,
  command: Omit<RideCommand, 'clientRideId' | 'operationId'> &
    { clientRideId?: string; operationId?: string },
) {
  return serial(rideCommandOutboxKey(accountId, motorcycleId), async () => {
    const key = rideCommandOutboxKey(accountId, motorcycleId);
    const raw = await store.getItem(key);
    let pending: RideCommand[] = [];
    try { pending = raw ? JSON.parse(raw) : []; } catch { throw new Error('ride-command-outbox-corrupted'); }
    if (!Array.isArray(pending)) throw new Error('ride-command-outbox-corrupted');
    if (command.operationId) {
      const existing = pending.find((item) => item.operationId === command.operationId);
      if (existing) return existing;
    }
    const next: RideCommand = {
      ...command,
      clientRideId: command.clientRideId ?? command.ride?.id as string ??
        (await read(store, accountId, motorcycleId))?.id ?? '',
      operationId: command.operationId ?? operationId(),
    };
    if (!next.clientRideId) throw new Error('ride-command-missing-client-id');
    pending.push(next);
    await store.setItem(key, JSON.stringify(pending));
    return next;
  });
}

export async function drainRideCommandOutbox(
  store: RidePersistence, accountId: string, motorcycleId: string,
  deliver: (command: RideCommand) => Promise<unknown>,
) {
  return serial(rideCommandOutboxKey(accountId, motorcycleId), async () => {
    const key = rideCommandOutboxKey(accountId, motorcycleId);
    const raw = await store.getItem(key);
    let pending: RideCommand[] = [];
    try { pending = raw ? JSON.parse(raw) : []; } catch { throw new Error('ride-command-outbox-corrupted'); }
    if (!Array.isArray(pending)) throw new Error('ride-command-outbox-corrupted');
    while (pending.length) {
      // Do not shift until acknowledgement. Offline/409 failures therefore
      // retain the command and the stopped journal for a later retry.
      const nextCommand = pending[0];
      if (nextCommand?.command === 'SAVE') {
        const archive = await readPendingSaveBucket(store, accountId, motorcycleId);
        const matchingArchive = archive.entries.some((entry) =>
          entry.clientRideId === nextCommand.clientRideId &&
          entry.saveOperationId === nextCommand.operationId);
        if (!matchingArchive) throw new Error('ride-save-archive-required');
      }
      await deliver(nextCommand);
      pending = pending.slice(1);
      await store.setItem(key, JSON.stringify(pending));
    }
    if (!pending.length) await store.removeItem(key);
    return true;
  });
}

/**
 * Retire a queued SAVE only after an owner-scoped server lookup has confirmed
 * SAVED for this exact clientRideId. This is intentionally serialized with
 * draining and remains useful after the archive has already been acknowledged.
 * Never call it from a drain delivery callback: the drain holds this same queue.
 */
export async function retireConfirmedSavedRideCommand(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  saveOperationId: string,
) {
  assertRideScope(accountId, motorcycleId);
  return serial(rideCommandOutboxKey(accountId, motorcycleId), async () => {
    const key = rideCommandOutboxKey(accountId, motorcycleId);
    const raw = await store.getItem(key);
    let pending: RideCommand[] = [];
    try { pending = raw !== null ? JSON.parse(raw) : []; }
    catch { throw new Error('ride-command-outbox-corrupted'); }
    if (!Array.isArray(pending)) throw new Error('ride-command-outbox-corrupted');
    const index = pending.findIndex((command) =>
      command?.command === 'SAVE' &&
      command.clientRideId === clientRideId &&
      command.operationId === saveOperationId);
    if (index < 0) return false;
    const retained = pending.filter((_, itemIndex) => itemIndex !== index);
    if (retained.length) await store.setItem(key, JSON.stringify(retained));
    else await store.removeItem(key);
    return true;
  });
}

type PendingSaveBucket = {
  version: 1;
  accountId: string;
  motorcycleId: string;
  entries: PendingSavedRide[];
};

type SavedRideTombstoneBucket = {
  version: 1;
  accountId: string;
  motorcycleId: string;
  entries: SavedRideDeletionTombstone[];
};

async function readPendingSaveBucket(
  store: RidePersistence, accountId: string, motorcycleId: string,
): Promise<PendingSaveBucket> {
  const raw = await store.getItem(ridePendingSaveKey(accountId, motorcycleId));
  if (raw === null) return { version: 1, accountId, motorcycleId, entries: [] };
  try {
    const value = JSON.parse(raw) as PendingSaveBucket;
    if (value.version !== 1 || value.accountId !== accountId ||
        value.motorcycleId !== motorcycleId || !Array.isArray(value.entries) ||
        !value.entries.every((entry) => isPendingSavedRide(entry, accountId, motorcycleId))) {
      throw new Error('invalid');
    }
    // Records written before local Saved Rides were retained did not include
    // the independent local/sync lifecycle. Normalize them at the boundary.
    return {
      ...value,
      entries: value.entries.map((entry) => ({
        ...entry,
        localState: entry.localState ?? 'saved',
        syncStatus: entry.syncStatus ?? (entry.state === 'confirmed' ? 'synced' : 'pending'),
        savedAt: Number.isFinite(entry.savedAt) ? entry.savedAt :
          Number.isFinite(Date.parse(entry.saveRecordedAt)) ? Date.parse(entry.saveRecordedAt) : entry.ride.endedAt,
        deletedAt: entry.deletedAt ?? null,
        trashExpiresAt: entry.trashExpiresAt ?? null,
        deleteOperationId: entry.deleteOperationId ?? null,
        restoreOperationId: entry.restoreOperationId ?? null,
        restoreRecordedAt: entry.restoreRecordedAt ?? null,
        serverDeleted: entry.serverDeleted ?? false,
      })),
    };
  } catch {
    throw new Error('ride-pending-saves-corrupted');
  }
}

async function readSavedRideTombstoneBucket(
  store: RidePersistence, accountId: string, motorcycleId: string,
): Promise<SavedRideTombstoneBucket> {
  const raw = await store.getItem(rideSavedTombstoneKey(accountId, motorcycleId));
  if (raw === null) return { version: 1, accountId, motorcycleId, entries: [] };
  try {
    const bucket = JSON.parse(raw) as SavedRideTombstoneBucket;
    if (bucket.version !== 1 || bucket.accountId !== accountId ||
        bucket.motorcycleId !== motorcycleId || !Array.isArray(bucket.entries) ||
        !bucket.entries.every((entry) => entry && entry.version === 1 &&
          entry.accountId === accountId && entry.motorcycleId === motorcycleId &&
          typeof entry.clientRideId === 'string' && entry.clientRideId.length > 0 &&
          typeof entry.saveOperationId === 'string' && entry.saveOperationId.length > 0 &&
          typeof entry.deleteOperationId === 'string' && entry.deleteOperationId.length > 0 &&
          Number.isFinite(entry.deletedAt) &&
          ['unresolved', 'saved-confirmed', 'delete-confirmed'].includes(entry.saveResolution) &&
          typeof entry.serverDeleted === 'boolean')) {
      throw new Error('invalid');
    }
    return bucket;
  } catch {
    throw new Error('ride-saved-tombstones-corrupted');
  }
}

function isFinalizedRide(value: unknown, rideId?: string): value is FinalizedRide {
  if (!value || typeof value !== 'object') return false;
  const ride = value as FinalizedRide;
  return typeof ride.id === 'string' && (!rideId || ride.id === rideId) &&
    typeof ride.motorcycleId === 'string' &&
    Number.isFinite(ride.startedAt) && Number.isFinite(ride.endedAt) &&
    Number.isFinite(ride.durationSeconds) && Number.isFinite(ride.distanceKm) &&
    Number.isFinite(ride.averageSpeedKmh) && Array.isArray(ride.route) &&
    ride.route.every((point) => point && Number.isFinite(point.latitude) &&
      Number.isFinite(point.longitude) &&
      (point.accuracy === null || Number.isFinite(point.accuracy)) &&
      Number.isFinite(point.timestamp));
}

function finalizedRidesMatch(left: FinalizedRide, right: FinalizedRide) {
  return left.id === right.id && left.motorcycleId === right.motorcycleId &&
    left.startedAt === right.startedAt && left.endedAt === right.endedAt &&
    left.durationSeconds === right.durationSeconds && left.distanceKm === right.distanceKm &&
    JSON.stringify(left.route) === JSON.stringify(right.route);
}

function isPendingSavedRide(
  value: unknown, accountId: string, motorcycleId: string,
): value is PendingSavedRide {
  if (!value || typeof value !== 'object') return false;
  const entry = value as PendingSavedRide;
  return entry.version === 1 && entry.accountId === accountId &&
    entry.motorcycleId === motorcycleId && typeof entry.clientRideId === 'string' &&
    entry.clientRideId.length > 0 && typeof entry.saveOperationId === 'string' &&
    entry.saveOperationId.length > 0 && typeof entry.saveRecordedAt === 'string' &&
    isFinalizedRide(entry.ride, entry.clientRideId) &&
    (entry.state === 'pending' || entry.state === 'confirmed') &&
    (entry.confirmedAt === null || Number.isFinite(entry.confirmedAt)) &&
    entry.saveCommand?.command === 'SAVE' &&
    entry.saveCommand.clientRideId === entry.clientRideId &&
    entry.saveCommand.operationId === entry.saveOperationId &&
    entry.saveCommand.recordedAt === entry.saveRecordedAt &&
    (entry.localState === undefined || entry.localState === 'saved' || entry.localState === 'trashed') &&
    (entry.syncStatus === undefined || entry.syncStatus === 'pending' || entry.syncStatus === 'synced') &&
    (entry.savedAt === undefined || Number.isFinite(entry.savedAt)) &&
    (entry.deletedAt === undefined || entry.deletedAt === null || Number.isFinite(entry.deletedAt)) &&
    (entry.trashExpiresAt === undefined || entry.trashExpiresAt === null || Number.isFinite(entry.trashExpiresAt)) &&
    (entry.deleteOperationId === undefined || entry.deleteOperationId === null || typeof entry.deleteOperationId === 'string') &&
    (entry.restoreOperationId === undefined || entry.restoreOperationId === null || typeof entry.restoreOperationId === 'string') &&
    (entry.restoreRecordedAt === undefined || entry.restoreRecordedAt === null || typeof entry.restoreRecordedAt === 'string') &&
    (entry.serverDeleted === undefined || typeof entry.serverDeleted === 'boolean') &&
    (entry.origin === undefined || entry.origin === 'local-save' || entry.origin === 'server-adopted');
}

async function readRideCommandList(
  store: RidePersistence, accountId: string, motorcycleId: string,
): Promise<RideCommand[]> {
  const raw = await store.getItem(rideCommandOutboxKey(accountId, motorcycleId));
  let commands: unknown;
  try { commands = raw !== null ? JSON.parse(raw) : []; }
  catch { throw new Error('ride-command-outbox-corrupted'); }
  if (!Array.isArray(commands)) throw new Error('ride-command-outbox-corrupted');
  return commands as RideCommand[];
}

function finalizedRideFromSaveCommand(command: RideCommand, motorcycleId: string): FinalizedRide {
  const body = command.ride;
  if (!body || body.id !== command.clientRideId ||
      (typeof body.motorcycleId === 'string' && body.motorcycleId !== motorcycleId)) {
    throw new Error('ride-pending-save-route-missing');
  }
  const parseTimestamp = (value: unknown) => typeof value === 'number'
    ? value
    : typeof value === 'string' ? Date.parse(value) : NaN;
  const route = Array.isArray(body.route) ? body.route.map((value) => {
    const point = value as Record<string, unknown>;
    return {
      latitude: Number(point.latitude),
      longitude: Number(point.longitude),
      accuracy: point.accuracy === null ? null : Number(point.accuracy),
      timestamp: parseTimestamp(point.timestamp),
    };
  }) : [];
  const location = (value: unknown) => {
    if (!value || typeof value !== 'object') return undefined;
    const point = value as { latitude?: unknown; longitude?: unknown };
    return Number.isFinite(point.latitude) && Number.isFinite(point.longitude)
      ? { latitude: point.latitude as number, longitude: point.longitude as number }
      : undefined;
  };
  const startLocation = location(body.startLocation);
  const endLocation = location(body.endLocation);
  const ride = {
    id: command.clientRideId,
    motorcycleId,
    startedAt: parseTimestamp(body.startedAt),
    endedAt: parseTimestamp(body.endedAt),
    durationSeconds: Number(body.durationSeconds),
    distanceKm: Number(body.distanceKm),
    averageSpeedKmh: Number(body.averageSpeedKmh),
    route,
    ...(startLocation ? { startLocation } : {}),
    ...(endLocation ? { endLocation } : {}),
  };
  if (!isFinalizedRide(ride, command.clientRideId)) {
    throw new Error('ride-pending-save-route-missing');
  }
  return ride;
}

async function exactPendingSaveCommand(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  expectedOperationId?: string,
) {
  const commands = await readRideCommandList(store, accountId, motorcycleId);
  const matches = commands.filter((command) =>
    command?.command === 'SAVE' && command.clientRideId === clientRideId &&
    (!expectedOperationId || command.operationId === expectedOperationId));
  if (matches.length !== 1) {
    if (matches.length) throw new Error('ride-save-operation-ambiguous');
    throw new RideSaveCommandMissingError(clientRideId);
  }
  const command = matches[0];
  if (!command.operationId || !command.recordedAt ||
      (command.motorcycleId && command.motorcycleId !== motorcycleId) ||
      !command.ride || command.ride.id !== clientRideId) {
    throw new Error('ride-save-command-invalid');
  }
  return command;
}

async function archiveRideSaveRecord(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  ride: FinalizedRide,
  command: RideCommand,
) {
  const key = ridePendingSaveKey(accountId, motorcycleId);
  return serial(key, async () => {
    const tombstones = await readSavedRideTombstoneBucket(store, accountId, motorcycleId);
    if (tombstones.entries.some((entry) => entry.clientRideId === ride.id)) {
      throw new Error('ride-saved-deletion-tombstoned');
    }
    const bucket = await readPendingSaveBucket(store, accountId, motorcycleId);
    const existing = bucket.entries.find((entry) => entry.clientRideId === ride.id);
    if (existing) {
      if (existing.saveOperationId !== command.operationId) {
        throw new Error('ride-save-operation-mismatch');
      }
      return existing;
    }
    const entry: PendingSavedRide = {
      version: 1, accountId, motorcycleId, clientRideId: ride.id,
      saveOperationId: command.operationId,
      saveRecordedAt: command.recordedAt!,
      saveCommand: command,
      ride,
      origin: 'local-save',
      localState: 'saved',
      syncStatus: 'pending',
      savedAt: Number.isFinite(Date.parse(command.recordedAt!))
        ? Date.parse(command.recordedAt!) : ride.endedAt,
      deletedAt: null,
      trashExpiresAt: null,
      deleteOperationId: null,
      restoreOperationId: null,
      restoreRecordedAt: null,
      serverDeleted: false,
      state: 'pending',
      confirmedAt: null,
    };
    bucket.entries.push(entry);
    await store.setItem(key, JSON.stringify(bucket));
    return entry;
  });
}

/**
 * Move a durably queued, locally finalized SAVE out of the single live journal.
 * The per-scope pending archive is written first, making a retry after a crash
 * idempotent. SAVE identity and its original outbox request body are retained.
 */
export async function archivePendingSavedRide(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  expectedOperationId?: string,
) {
  assertRideScope(accountId, motorcycleId);
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const archive = await readPendingSaveBucket(store, accountId, motorcycleId);
    let entry = archive.entries.find((item) => item.clientRideId === clientRideId);
    const live = await read(store, accountId, motorcycleId);
    if (entry) {
      if (expectedOperationId && entry.saveOperationId !== expectedOperationId) {
        throw new Error('ride-save-operation-mismatch');
      }
      if (live?.id === clientRideId) {
        if (live.status !== 'stopped' || live.discardState !== 'none' ||
            !live.finalizedRide || live.finalizedRide.id !== clientRideId ||
            !finalizedRidesMatch(entry.ride, live.finalizedRide)) {
          throw new Error('ride-save-journal-mismatch');
        }
        await store.removeItem(activeRideKey(accountId, motorcycleId));
      }
    } else {
      if (!live || live.id !== clientRideId || live.status !== 'stopped' ||
          live.discardState !== 'none' || live.finalizedRide?.id !== clientRideId) {
        throw new Error('ride-save-journal-mismatch');
      }
      const command = await exactPendingSaveCommand(
        store, accountId, motorcycleId, clientRideId, expectedOperationId,
      );
      entry = await archiveRideSaveRecord(store, accountId, motorcycleId, live.finalizedRide, command);
      // The full route and stable SAVE identity are now durable elsewhere.
      await store.removeItem(activeRideKey(accountId, motorcycleId));
    }
    await clearRideSavedPending(store, accountId, motorcycleId, clientRideId);
    return entry;
  });
}

/** Pending and confirmed records are both returned so an interrupted local
 * acknowledgement cleanup remains visible and can be retried safely. */
export async function listPendingSavedRides(
  store: RidePersistence, accountId: string, motorcycleId: string,
) {
  assertRideScope(accountId, motorcycleId);
  return (await readPendingSaveBucket(store, accountId, motorcycleId)).entries;
}

/**
 * Adopt a previously server-saved Ride into the scoped local archive, e.g. a
 * Ride loaded from the legacy Garage cache on a fresh install. This writes no
 * SAVE outbox command. Existing local state always wins so an adoption can
 * never replace a pending Save or a local Trash/Restore decision.
 */
export async function adoptConfirmedSavedRide(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  serverRide: FinalizedRide,
): Promise<PendingSavedRide> {
  assertRideScope(accountId, motorcycleId);
  if (!serverRide || typeof serverRide !== 'object') {
    throw new Error('ride-saved-adoption-scope-mismatch');
  }
  const raw = serverRide as unknown as Record<string, unknown>;
  if (typeof raw.id !== 'string' || !raw.id || raw.motorcycleId !== motorcycleId ||
      (typeof raw.accountId === 'string' && raw.accountId !== accountId)) {
    throw new Error('ride-saved-adoption-scope-mismatch');
  }
  const finiteNumber = (value: unknown) => {
    if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : NaN;
    }
    return NaN;
  };
  const timestamp = (value: unknown) => {
    const numeric = finiteNumber(value);
    if (Number.isFinite(numeric)) return numeric;
    return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? Date.parse(value) : NaN;
  };
  const location = (value: unknown) => {
    if (value === undefined) return undefined;
    if (!value || typeof value !== 'object') return null;
    const point = value as { latitude?: unknown; longitude?: unknown };
    const latitude = finiteNumber(point.latitude);
    const longitude = finiteNumber(point.longitude);
    return Number.isFinite(latitude) && Number.isFinite(longitude)
      ? { latitude, longitude }
      : null;
  };
  const startLocation = location(raw.startLocation);
  const endLocation = location(raw.endLocation);
  const route = Array.isArray(raw.route) ? raw.route.map((value) => {
    if (!value || typeof value !== 'object') {
      return { latitude: NaN, longitude: NaN, accuracy: null, timestamp: NaN };
    }
    const point = value as Record<string, unknown>;
    return {
      latitude: finiteNumber(point.latitude),
      longitude: finiteNumber(point.longitude),
      accuracy: point.accuracy === null ? null : finiteNumber(point.accuracy),
      timestamp: timestamp(point.timestamp),
    };
  }) : raw.route;
  const ride = {
    id: raw.id,
    motorcycleId: raw.motorcycleId as string,
    startedAt: timestamp(raw.startedAt),
    endedAt: timestamp(raw.endedAt),
    durationSeconds: finiteNumber(raw.durationSeconds),
    distanceKm: finiteNumber(raw.distanceKm),
    averageSpeedKmh: finiteNumber(raw.averageSpeedKmh),
    route,
    ...(startLocation ? { startLocation } : {}),
    ...(endLocation ? { endLocation } : {}),
  } as FinalizedRide;
  if (!isFinalizedRide(ride, ride.id) || startLocation === null || endLocation === null) {
    throw new Error('ride-saved-adoption-data-invalid');
  }
  const key = ridePendingSaveKey(accountId, motorcycleId);
  return serial(key, async () => {
    const tombstones = await readSavedRideTombstoneBucket(store, accountId, motorcycleId);
    if (tombstones.entries.some((entry) => entry.clientRideId === ride.id)) {
      throw new Error('ride-saved-deletion-tombstoned');
    }
    const bucket = await readPendingSaveBucket(store, accountId, motorcycleId);
    const existing = bucket.entries.find((entry) => entry.clientRideId === ride.id);
    if (existing) return existing;

    const saveOperationId = `server-adopted-${scopePart(accountId)}-${scopePart(motorcycleId)}-${scopePart(ride.id)}`;
    const saveRecordedAt = new Date(ride.endedAt).toISOString();
    const entry: PendingSavedRide = {
      version: 1,
      accountId,
      motorcycleId,
      clientRideId: ride.id,
      saveOperationId,
      saveRecordedAt,
      // Minimal provenance only; the sole adopted route copy remains `ride`.
      // This record is never enqueued as a SAVE.
      saveCommand: {
        command: 'SAVE',
        clientRideId: ride.id,
        motorcycleId,
        operationId: saveOperationId,
        recordedAt: saveRecordedAt,
      },
      ride,
      origin: 'server-adopted',
      localState: 'saved',
      syncStatus: 'synced',
      savedAt: ride.endedAt,
      deletedAt: null,
      trashExpiresAt: null,
      deleteOperationId: null,
      restoreOperationId: null,
      restoreRecordedAt: null,
      serverDeleted: false,
      state: 'confirmed',
      confirmedAt: Date.now(),
    };
    bucket.entries.push(entry);
    await store.setItem(key, JSON.stringify(bucket));
    return entry;
  });
}

/**
 * Mark the local Save synchronized only after exact SAVED terminal proof for
 * the same client ride and immutable SAVE operation. Completed local Rides
 * remain available offline after confirmation.
 */
export async function acknowledgePendingSavedRide(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  saveOperationId?: string,
  serverState: 'SAVED' = 'SAVED',
) {
  assertRideScope(accountId, motorcycleId);
  return serial(ridePendingSaveKey(accountId, motorcycleId), async () => {
    const key = ridePendingSaveKey(accountId, motorcycleId);
    const bucket = await readPendingSaveBucket(store, accountId, motorcycleId);
    const index = bucket.entries.findIndex((entry) =>
      entry.clientRideId === clientRideId &&
      (!saveOperationId || entry.saveOperationId === saveOperationId));
    if (index < 0 || serverState !== 'SAVED') return false;
    const current = bucket.entries[index];
    if (current.state !== 'confirmed' || current.syncStatus !== 'synced') {
      bucket.entries[index] = {
        ...current,
        state: 'confirmed',
        syncStatus: 'synced',
        confirmedAt: current.confirmedAt ?? Date.now(),
      };
      await store.setItem(key, JSON.stringify(bucket));
    }
    await clearRideSavedPending(store, accountId, motorcycleId, clientRideId);
    return true;
  });
}

function savedRideTrashEntry(entry: PendingSavedRide): SavedRideTrashEntry | null {
  if (entry.localState !== 'trashed' || entry.deletedAt === null ||
      entry.trashExpiresAt === null || !entry.deleteOperationId) return null;
  return {
    kind: 'saved',
    version: 1,
    accountId: entry.accountId,
    motorcycleId: entry.motorcycleId,
    clientRideId: entry.clientRideId,
    ride: entry.ride,
    deletedAt: entry.deletedAt,
    expiresAt: entry.trashExpiresAt,
    deleteOperationId: entry.deleteOperationId,
    restoreOperationId: entry.restoreOperationId,
    restoreRecordedAt: entry.restoreRecordedAt,
    serverDeleted: entry.serverDeleted,
    syncStatus: entry.syncStatus,
  };
}

/** List locally saved Rides, including server-confirmed Rides. */
export async function listLocalSavedRides(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
): Promise<PendingSavedRide[]> {
  const records = await listPendingSavedRides(store, accountId, motorcycleId);
  return records
    .filter((entry) => entry.localState === 'saved')
    .sort((left, right) => right.savedAt - left.savedAt);
}

/** Read one locally saved Ride by its stable, scoped identity. */
export async function readLocalSavedRide(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
): Promise<PendingSavedRide | null> {
  assertRideScope(accountId, motorcycleId);
  if (!clientRideId) throw new Error('ride-saved-id-required');
  const bucket = await readPendingSaveBucket(store, accountId, motorcycleId);
  return bucket.entries.find((entry) =>
    entry.clientRideId === clientRideId && entry.localState === 'saved') ?? null;
}

/** Repair a crash after persisting a trash/restore intent but before enqueue. */
export async function recoverLocalSavedRideCommands(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
): Promise<RideCommand[]> {
  assertRideScope(accountId, motorcycleId);
  const records = await listPendingSavedRides(store, accountId, motorcycleId);
  const repaired: RideCommand[] = [];
  for (const entry of records) {
    if (entry.localState === 'saved' && entry.restoreOperationId && entry.restoreRecordedAt &&
        entry.deleteOperationId && entry.deletedAt !== null) {
      if (!entry.serverDeleted) {
        await enqueueRideCommand(store, accountId, motorcycleId, {
          command: 'DELETE_SAVED',
          clientRideId: entry.clientRideId,
          motorcycleId,
          operationId: entry.deleteOperationId,
          recordedAt: new Date(entry.deletedAt).toISOString(),
        });
      }
      repaired.push(await enqueueRideCommand(store, accountId, motorcycleId, {
        command: 'RESTORE_SAVED',
        clientRideId: entry.clientRideId,
        motorcycleId,
        operationId: entry.restoreOperationId,
        recordedAt: entry.restoreRecordedAt,
      }));
    } else if (entry.restoreOperationId && entry.restoreRecordedAt) {
      repaired.push(await enqueueRideCommand(store, accountId, motorcycleId, {
        command: 'RESTORE_SAVED',
        clientRideId: entry.clientRideId,
        motorcycleId,
        operationId: entry.restoreOperationId,
        recordedAt: entry.restoreRecordedAt,
      }));
    }
    if (entry.localState === 'trashed' && !entry.serverDeleted &&
        entry.deleteOperationId && entry.deletedAt !== null) {
      repaired.push(await enqueueRideCommand(store, accountId, motorcycleId, {
        command: 'DELETE_SAVED',
        clientRideId: entry.clientRideId,
        motorcycleId,
        operationId: entry.deleteOperationId,
        recordedAt: new Date(entry.deletedAt).toISOString(),
      }));
    }
  }
  const tombstones = await readSavedRideTombstoneBucket(store, accountId, motorcycleId);
  for (const tombstone of tombstones.entries) {
    if (tombstone.serverDeleted) continue;
    repaired.push(await enqueueRideCommand(store, accountId, motorcycleId, {
      command: 'DELETE_SAVED',
      clientRideId: tombstone.clientRideId,
      motorcycleId,
      operationId: tombstone.deleteOperationId,
      recordedAt: new Date(tombstone.deletedAt).toISOString(),
    }));
  }
  return repaired;
}

/** Immediately hides a saved Ride locally, then queues its stable delete. */
export async function trashLocalSavedRide(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  now = Date.now(),
): Promise<SavedRideTrashEntry> {
  assertRideScope(accountId, motorcycleId);
  if (!clientRideId) throw new Error('ride-saved-id-required');
  const changed = await serial(ridePendingSaveKey(accountId, motorcycleId), async () => {
    const key = ridePendingSaveKey(accountId, motorcycleId);
    const bucket = await readPendingSaveBucket(store, accountId, motorcycleId);
    const index = bucket.entries.findIndex((entry) => entry.clientRideId === clientRideId);
    if (index < 0) throw new Error('ride-saved-not-found');
    const entry = bucket.entries[index];
    if (entry.localState === 'trashed' && entry.deletedAt !== null &&
        entry.trashExpiresAt !== null && entry.deleteOperationId) {
      if (entry.trashExpiresAt <= now) throw new Error('ride-trash-expired-or-missing');
      return entry;
    }
    const deletedAt = now;
    const next: PendingSavedRide = {
      ...entry,
      localState: 'trashed',
      deletedAt,
      trashExpiresAt: deletedAt + RIDE_TRASH_RETENTION_MS,
      deleteOperationId: operationId(),
      serverDeleted: false,
    };
    bucket.entries[index] = next;
    await store.setItem(key, JSON.stringify(bucket));
    return next;
  });
  const trash = savedRideTrashEntry(changed);
  if (!trash) throw new Error('ride-trash-entry-inconsistent');
  await recoverLocalSavedRideCommands(store, accountId, motorcycleId);
  return trash;
}

/** Restore a saved Ride in place; it never occupies or replaces the live slot. */
export async function restoreLocalSavedRide(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  now = Date.now(),
): Promise<{ ride: PendingSavedRide; command: RideCommand }> {
  assertRideScope(accountId, motorcycleId);
  if (!clientRideId) throw new Error('ride-saved-id-required');
  const ride = await serial(ridePendingSaveKey(accountId, motorcycleId), async () => {
    const key = ridePendingSaveKey(accountId, motorcycleId);
    const bucket = await readPendingSaveBucket(store, accountId, motorcycleId);
    const index = bucket.entries.findIndex((entry) => entry.clientRideId === clientRideId);
    if (index < 0) throw new Error('ride-trash-expired-or-missing');
    const entry = bucket.entries[index];
    if (entry.restoreOperationId && entry.restoreRecordedAt && entry.localState === 'saved') return entry;
    if (entry.localState !== 'trashed' || entry.deletedAt === null ||
        entry.trashExpiresAt === null || entry.trashExpiresAt <= now ||
        !entry.deleteOperationId) throw new Error('ride-trash-expired-or-missing');
    const next: PendingSavedRide = {
      ...entry,
      localState: 'saved',
      restoreOperationId: operationId(),
      restoreRecordedAt: new Date(now).toISOString(),
    };
    bucket.entries[index] = next;
    await store.setItem(key, JSON.stringify(bucket));
    return next;
  });
  await recoverLocalSavedRideCommands(store, accountId, motorcycleId);
  const command = await enqueueRideCommand(store, accountId, motorcycleId, {
    command: 'RESTORE_SAVED',
    clientRideId,
    motorcycleId,
    operationId: ride.restoreOperationId!,
    recordedAt: ride.restoreRecordedAt!,
  });
  return { ride, command };
}

/** Apply owner-scoped server DELETE_SAVED acknowledgement to one Ride only. */
export async function acknowledgeSavedRideTrashDelete(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  deleteOperationId: string,
) {
  assertRideScope(accountId, motorcycleId);
  return serial(ridePendingSaveKey(accountId, motorcycleId), async () => {
    const key = ridePendingSaveKey(accountId, motorcycleId);
    const bucket = await readPendingSaveBucket(store, accountId, motorcycleId);
    const index = bucket.entries.findIndex((entry) => entry.clientRideId === clientRideId &&
      entry.deleteOperationId === deleteOperationId);
    let acknowledged = false;
    if (index >= 0) {
      bucket.entries[index] = { ...bucket.entries[index], serverDeleted: true };
      await store.setItem(key, JSON.stringify(bucket));
      acknowledged = true;
    }
    const tombstoneBucket = await readSavedRideTombstoneBucket(store, accountId, motorcycleId);
    const tombstoneIndex = tombstoneBucket.entries.findIndex((entry) =>
      entry.clientRideId === clientRideId && entry.deleteOperationId === deleteOperationId);
    if (tombstoneIndex >= 0 && !tombstoneBucket.entries[tombstoneIndex].serverDeleted) {
      tombstoneBucket.entries[tombstoneIndex] = {
        ...tombstoneBucket.entries[tombstoneIndex],
        saveResolution: 'delete-confirmed',
        serverDeleted: true,
      };
      await store.setItem(
        rideSavedTombstoneKey(accountId, motorcycleId),
        JSON.stringify(tombstoneBucket),
      );
      acknowledged = true;
    } else if (tombstoneIndex >= 0) {
      acknowledged = true;
    }
    return acknowledged;
  });
}

/** Apply owner-scoped RESTORE_SAVED acknowledgement without recreating a Ride. */
export async function acknowledgeSavedRideTrashRestore(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  restoreOperationId: string,
) {
  assertRideScope(accountId, motorcycleId);
  return serial(ridePendingSaveKey(accountId, motorcycleId), async () => {
    const key = ridePendingSaveKey(accountId, motorcycleId);
    const bucket = await readPendingSaveBucket(store, accountId, motorcycleId);
    const index = bucket.entries.findIndex((entry) => entry.clientRideId === clientRideId &&
      entry.restoreOperationId === restoreOperationId && entry.localState === 'saved');
    if (index < 0) return false;
    const entry = bucket.entries[index];
    bucket.entries[index] = {
      ...entry,
      deletedAt: null,
      trashExpiresAt: null,
      deleteOperationId: null,
      restoreOperationId: null,
      restoreRecordedAt: null,
      serverDeleted: false,
    };
    await store.setItem(key, JSON.stringify(bucket));
    return true;
  });
}

/**
 * Purge a deleted private route only after its seven-day visible retention and
 * the bounded server replay grace. A pending SAVE request contains a second
 * route copy in the FIFO outbox, so retire that exact command before removing
 * the canonical archive record. The lightweight DELETE_SAVED command remains
 * available to reconcile an already-committed server Save.
 */
export async function cleanupExpiredLocalSavedRides(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  now = Date.now(),
) {
  assertRideScope(accountId, motorcycleId);
  const expiredIds = await serial(ridePendingSaveKey(accountId, motorcycleId), async () => {
    const archiveKey = ridePendingSaveKey(accountId, motorcycleId);
    const bucket = await readPendingSaveBucket(store, accountId, motorcycleId);
    const expired = bucket.entries.filter((entry) => entry.localState === 'trashed' &&
      entry.deletedAt !== null &&
      entry.deletedAt + RIDE_TRASH_RETENTION_MS + RIDE_TRASH_REPLAY_GRACE_MS <= now);
    if (!expired.length) return [];

    // Persist the minimal anti-resurrection proof before retiring any route copy.
    const tombstoneKey = rideSavedTombstoneKey(accountId, motorcycleId);
    const tombstones = await readSavedRideTombstoneBucket(store, accountId, motorcycleId);
    for (const entry of expired) {
      const existing = tombstones.entries.find((item) => item.clientRideId === entry.clientRideId);
      if (existing && existing.deleteOperationId !== entry.deleteOperationId) {
        throw new Error('ride-saved-delete-operation-mismatch');
      }
      if (existing) {
        existing.serverDeleted = existing.serverDeleted || entry.serverDeleted;
        existing.saveResolution = existing.serverDeleted
          ? 'delete-confirmed'
          : entry.syncStatus === 'synced' ? 'saved-confirmed' : existing.saveResolution;
      } else {
        tombstones.entries.push({
          version: 1,
          accountId,
          motorcycleId,
          clientRideId: entry.clientRideId,
          saveOperationId: entry.saveOperationId,
          deleteOperationId: entry.deleteOperationId!,
          deletedAt: entry.deletedAt!,
          saveResolution: entry.serverDeleted
            ? 'delete-confirmed'
            : entry.syncStatus === 'synced' ? 'saved-confirmed' : 'unresolved',
          serverDeleted: entry.serverDeleted,
        });
      }
    }
    await store.setItem(tombstoneKey, JSON.stringify(tombstones));

    // The SAVE request is the only other durable route copy. Retire only the
    // exact operation; DELETE_SAVED is route-free and must remain retryable.
    await serial(rideCommandOutboxKey(accountId, motorcycleId), async () => {
      const commands = await readRideCommandList(store, accountId, motorcycleId);
      const retained = commands.filter((command) => !expired.some((entry) =>
        command.command === 'SAVE' && command.clientRideId === entry.clientRideId &&
        command.operationId === entry.saveOperationId));
      if (retained.length !== commands.length) {
        const outboxKey = rideCommandOutboxKey(accountId, motorcycleId);
        if (retained.length) await store.setItem(outboxKey, JSON.stringify(retained));
        else await store.removeItem(outboxKey);
      }
    });

    const expiredKeys = new Set(expired.map((entry) =>
      `${entry.clientRideId}\u0000${entry.saveOperationId}`));
    const retained = bucket.entries.filter((entry) =>
      !expiredKeys.has(`${entry.clientRideId}\u0000${entry.saveOperationId}`));
    if (retained.length) await store.setItem(archiveKey, JSON.stringify({ ...bucket, entries: retained }));
    else await store.removeItem(archiveKey);
    for (const entry of expired) {
      await clearRideSavedPending(store, accountId, motorcycleId, entry.clientRideId);
    }
    return expired.map((entry) => entry.clientRideId);
  });
  await recoverLocalSavedRideCommands(store, accountId, motorcycleId);
  return expiredIds;
}

/**
 * Sweep expired private Saved Ride routes across every motorcycle owned by
 * this account. Call on account startup, foreground, and periodically (e.g.
 * hourly); relying on opening Trash would retain private routes indefinitely.
 */
export async function sweepExpiredLocalSavedRides(
  store: RidePersistence,
  accountId: string,
  now = Date.now(),
): Promise<Array<{ motorcycleId: string; clientRideId: string }>> {
  if (!accountId || accountId === '__unauthenticated__') throw new Error('ride-scope-required');
  if (!store.getAllKeys) throw new Error('ride-expiry-sweep-key-discovery-unavailable');
  const accountPrefixes = [
    `${RIDE_PENDING_SAVE_PREFIX}${scopePart(accountId)}/`,
    `${RIDE_SAVED_TOMBSTONE_PREFIX}${scopePart(accountId)}/`,
  ];
  const keys = await store.getAllKeys();
  const motorcycles = new Set<string>();
  for (const key of keys) {
    const accountPrefix = accountPrefixes.find((prefix) => key.startsWith(prefix));
    if (!accountPrefix) continue;
    const encodedMotorcycleId = key.slice(accountPrefix.length);
    if (!encodedMotorcycleId || encodedMotorcycleId.includes('/')) continue;
    try {
      const motorcycleId = decodeURIComponent(encodedMotorcycleId);
      if (motorcycleId) motorcycles.add(motorcycleId);
    } catch {
      throw new Error('ride-expiry-sweep-key-invalid');
    }
  }
  const expired: Array<{ motorcycleId: string; clientRideId: string }> = [];
  for (const motorcycleId of motorcycles) {
    const clientRideIds = await cleanupExpiredLocalSavedRides(store, accountId, motorcycleId, now);
    expired.push(...clientRideIds.map((clientRideId) => ({ motorcycleId, clientRideId })));
  }
  return expired;
}

/** Read route-free deletion/synchronization proofs for one account and bike. */
export async function listLocalSavedRideTombstones(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
): Promise<SavedRideDeletionTombstone[]> {
  assertRideScope(accountId, motorcycleId);
  return (await readSavedRideTombstoneBucket(store, accountId, motorcycleId)).entries;
}

/** Backward-compatible alias for callers using the earlier API name. */
export const listSavedRideDeletionTombstones = listLocalSavedRideTombstones;

/** Read every route-free deletion proof belonging to one account only. */
export async function listAccountSavedRideDeletionTombstones(
  store: RidePersistence,
  accountId: string,
): Promise<SavedRideDeletionTombstone[]> {
  if (!accountId || accountId === '__unauthenticated__') throw new Error('ride-scope-required');
  if (!store.getAllKeys) throw new Error('ride-saved-tombstone-key-discovery-unavailable');
  const prefix = `${RIDE_SAVED_TOMBSTONE_PREFIX}${scopePart(accountId)}/`;
  const motorcycleIds = new Set<string>();
  for (const key of await store.getAllKeys()) {
    if (!key.startsWith(prefix)) continue;
    const encodedMotorcycleId = key.slice(prefix.length);
    if (!encodedMotorcycleId || encodedMotorcycleId.includes('/')) continue;
    try {
      const motorcycleId = decodeURIComponent(encodedMotorcycleId);
      if (motorcycleId) motorcycleIds.add(motorcycleId);
    } catch {
      throw new Error('ride-saved-tombstone-key-invalid');
    }
  }
  const tombstones: SavedRideDeletionTombstone[] = [];
  for (const motorcycleId of motorcycleIds) {
    tombstones.push(...await listLocalSavedRideTombstones(store, accountId, motorcycleId));
  }
  return tombstones;
}

/**
 * Lists both existing discarded attempts and saved Ride Trash. Saved routes
 * remain in their canonical Saved Ride record; Trash adds only its lifecycle
 * projection and never stores another copy of the route.
 */
export async function listLocalRideTrash(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  now = Date.now(),
): Promise<LocalRideTrashEntry[]> {
  assertRideScope(accountId, motorcycleId);
  await recoverLocalSavedRideCommands(store, accountId, motorcycleId);
  await cleanupExpiredLocalSavedRides(store, accountId, motorcycleId, now);
  const [discarded, saved] = await Promise.all([
    listRideTrash(store, accountId, motorcycleId, now),
    listPendingSavedRides(store, accountId, motorcycleId),
  ]);
  const savedTrash = saved
    .map(savedRideTrashEntry)
    .filter((entry): entry is SavedRideTrashEntry => entry !== null && entry.expiresAt > now);
  return [...discarded, ...savedTrash].sort((left, right) =>
    ('deletedAt' in right ? right.deletedAt : right.discardedAt) -
    ('deletedAt' in left ? left.deletedAt : left.discardedAt));
}

/**
 * Finish a crash-interrupted SAVE handoff. A legacy marker is adopted only
 * when the exact SAVE remains in the FIFO outbox; the finalized journal is
 * copied before it is removed. If a legacy SAVE was already dequeued, return
 * its intact route and ID for owner-scoped SAVED reconciliation instead.
 */
export async function recoverPendingSavedRideHandoff(
  store: RidePersistence, accountId: string, motorcycleId: string,
): Promise<PendingSavedRide | PendingSavedRideRecoveryRequired | null> {
  assertRideScope(accountId, motorcycleId);
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const rawMarker = await store.getItem(rideSavedPendingKey(accountId, motorcycleId));
    let markedId: string | null = null;
    if (rawMarker !== null) {
      try {
        const marker = JSON.parse(rawMarker) as { rideId?: unknown };
        if (typeof marker.rideId !== 'string' || !marker.rideId) throw new Error('invalid');
        markedId = marker.rideId;
      } catch {
        throw new Error('ride-saved-pending-corrupted');
      }
    }
    const live = await read(store, accountId, motorcycleId);
    const existing = await readPendingSaveBucket(store, accountId, motorcycleId);
    let clientRideId = markedId;
    if (!clientRideId && live?.status === 'stopped') {
      const commands = await readRideCommandList(store, accountId, motorcycleId);
      if (commands.some((command) => command?.command === 'SAVE' && command.clientRideId === live.id) ||
          existing.entries.some((item) => item.clientRideId === live.id)) clientRideId = live.id;
    }
    if (!clientRideId) return null;
    let entry = existing.entries.find((item) => item.clientRideId === clientRideId);
    if (!entry) {
      let command: RideCommand;
      try {
        command = await exactPendingSaveCommand(store, accountId, motorcycleId, clientRideId);
      } catch (error) {
        if (error instanceof RideSaveCommandMissingError && markedId === clientRideId &&
            live?.id === clientRideId && live.status === 'stopped' &&
            live.discardState === 'none' && live.finalizedRide?.id === clientRideId) {
          return {
            handoffStatus: 'server-reconciliation-required',
            clientRideId,
            saveOperationId: null,
            ride: live.finalizedRide,
          };
        }
        throw error;
      }
      const ride = live?.id === clientRideId
        ? live.status === 'stopped' && live.discardState === 'none' && live.finalizedRide
          ? live.finalizedRide
          : null
        : finalizedRideFromSaveCommand(command, motorcycleId);
      if (!ride) throw new Error('ride-save-journal-mismatch');
      entry = await archiveRideSaveRecord(store, accountId, motorcycleId, ride, command);
    } else {
      const commands = await readRideCommandList(store, accountId, motorcycleId);
      const sameIdSave = commands.find((command) =>
        command?.command === 'SAVE' && command.clientRideId === clientRideId);
      if (sameIdSave && sameIdSave.operationId !== entry.saveOperationId) {
        throw new Error('ride-save-operation-mismatch');
      }
    }
    if (live?.id === clientRideId) {
      if (live.status !== 'stopped' || live.discardState !== 'none' ||
          !live.finalizedRide || live.finalizedRide.id !== clientRideId ||
          !finalizedRidesMatch(entry.ride, live.finalizedRide)) {
        throw new Error('ride-save-journal-mismatch');
      }
      await store.removeItem(activeRideKey(accountId, motorcycleId));
    }
    await clearRideSavedPending(store, accountId, motorcycleId, clientRideId);
    return entry;
  });
}

export async function readActiveRide(store: RidePersistence, accountId: string, motorcycleId: string) {
  return read(store, accountId, motorcycleId);
}

// A screen reset may only expose Start when no durable ride or command could
// still be reconciled. An unreadable journal/outbox must fail closed.
export async function inspectRideUiReset(store: RidePersistence, accountId: string, motorcycleId: string) {
  const [rawRide, ride, rawPendingSave, rawOutbox, archive] = await Promise.all([
    store.getItem(activeRideKey(accountId, motorcycleId)),
    read(store, accountId, motorcycleId),
    store.getItem(rideSavedPendingKey(accountId, motorcycleId)),
    store.getItem(rideCommandOutboxKey(accountId, motorcycleId)),
    readPendingSaveBucket(store, accountId, motorcycleId),
  ]);
  if (rawRide !== null && (!ride || !['riding', 'paused', 'stopped'].includes(ride.status))) {
    throw new Error('ride-journal-unreadable');
  }
  let commands: unknown;
  try { commands = rawOutbox !== null ? JSON.parse(rawOutbox) : []; }
  catch { throw new Error('ride-command-outbox-corrupted'); }
  if (!Array.isArray(commands)) throw new Error('ride-command-outbox-corrupted');
  let legacyRideId: string | null = null;
  if (rawPendingSave !== null) {
    try {
      const marker = JSON.parse(rawPendingSave) as { rideId?: unknown };
      if (typeof marker.rideId !== 'string' || !marker.rideId) throw new Error('invalid');
      legacyRideId = marker.rideId;
    } catch {
      throw new Error('ride-saved-pending-corrupted');
    }
  }
  const pendingArchives = archive.entries;
  const archivedIds = new Set(pendingArchives.map((entry) => entry.clientRideId));
  const pendingById = new Map(pendingArchives.map((entry) => [entry.clientRideId, entry]));
  const legacyMarkerCovered = legacyRideId === null ||
    archive.entries.some((entry) => entry.clientRideId === legacyRideId);
  const commandsOnlyForArchivedSaves = (commands as unknown[]).every((value) => {
    if (!value || typeof value !== 'object') return false;
    const command = value as RideCommand;
    if (!archivedIds.has(command.clientRideId) ||
        !['START', 'PAUSE', 'RESUME', 'STOP', 'SAVE', 'DELETE_SAVED', 'RESTORE_SAVED']
          .includes(command.command)) return false;
    const entry = pendingById.get(command.clientRideId);
    if (command.command === 'SAVE') return command.operationId === entry?.saveOperationId;
    if (command.command === 'DELETE_SAVED') return command.operationId === entry?.deleteOperationId;
    if (command.command === 'RESTORE_SAVED') return command.operationId === entry?.restoreOperationId;
    return true;
  });
  const pendingWorkIsOnlyArchivedSaves = pendingArchives.length > 0 &&
    legacyMarkerCovered && commandsOnlyForArchivedSaves;
  const hasPendingWork = rawPendingSave !== null || commands.length > 0 || pendingArchives.length > 0;
  return {
    ride,
    hasPendingWork,
    pendingSavedRides: pendingArchives,
    pendingWorkIsOnlyArchivedSaves,
    hasBlockingPendingWork: hasPendingWork && !pendingWorkIsOnlyArchivedSaves,
    canStart: !ride && (!hasPendingWork || pendingWorkIsOnlyArchivedSaves),
  };
}

export async function createActiveRide(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  options: { now?: number; id?: string } = {},
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const existing = await read(store, accountId, motorcycleId);
    // A stopped unsaved Ride remains authoritative until it is explicitly
    // saved or discarded, including after restoration from Ride Trash.
    if (existing) return existing;
    const now = options.now ?? Date.now();
    const ride = newActiveRide(accountId, motorcycleId, now, options.id);
    await write(store, ride);
    return ride;
  });
}

function newActiveRide(accountId: string, motorcycleId: string, now: number, id = createId()): ActiveRide {
  return {
    version: 1, accountId, motorcycleId, id, startedAt: now, updatedAt: now,
    status: 'riding', route: [], distanceMeters: 0, lastSeenAt: null, lastAccuracy: null,
    pausedAt: null, pausedDurationMs: 0, discardState: 'none', discardDeadlineAt: null, discardedAt: null,
    discardOperationId: null, discardRecordedAt: null, undoOperationId: null,
    undoRecordedAt: null, undoExpired: false, serverTerminalConfirmed: null,
  };
}

/**
 * Commit a lifecycle transition and its immutable server intent in ONE journal
 * write. Enqueue happens afterwards, outside the journal queue: the outbox
 * drain sometimes reads/writes the journal while holding its own queue.
 */
export function commitRideLifecycleAction(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  command: 'START' | 'PAUSE' | 'RESUME' | 'STOP',
  options: { now?: number; operationId?: string; expectedRideId?: string } = {},
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const current = await read(store, accountId, motorcycleId);
    if (current?.pendingAction) throw new Error('ride-action-recovery-required');
    const previous = options.operationId && (
      current?.acceptedActions?.find((item) => item.operationId === options.operationId) ??
      (current?.lastAction?.operationId === options.operationId ? current.lastAction : null)
    );
    if (previous) {
      if (previous.command !== command) throw new Error('ride-operation-reused');
      return { ride: current, action: null, duplicate: true };
    }
    const now = options.now ?? Date.now();
    const id = options.operationId ?? operationId();
    const recordedAt = new Date(now).toISOString();
    let ride: ActiveRide;
    let action: RideCommand;
    if (command === 'START') {
      if (current) throw new Error('ride-invalid-transition');
      ride = newActiveRide(accountId, motorcycleId, now);
      action = {
        clientRideId: ride.id, operationId: id, command, motorcycleId,
        startedAt: recordedAt, recordedAt,
      };
    } else {
      if (!current || !options.expectedRideId || current.id !== options.expectedRideId ||
          current.serverTerminalConfirmed || current.discardState !== 'none') {
        throw new Error('ride-invalid-transition');
      }
      if (command === 'PAUSE' && current.status === 'riding') {
        ride = { ...current, status: 'paused', pausedAt: now, updatedAt: now };
      } else if (command === 'RESUME' && current.status === 'paused') {
        ride = {
          ...current, status: 'riding', pausedAt: null, updatedAt: now,
          pausedDurationMs: current.pausedDurationMs + Math.max(0, now - (current.pausedAt ?? now)),
        };
      } else if (command === 'STOP' && (current.status === 'riding' || current.status === 'paused')) {
        ride = {
          ...current, status: 'stopped', updatedAt: now,
          discardState: 'none', discardDeadlineAt: null,
          finalizedRide: asFinalizedRide(current, now),
        };
      } else {
        throw new Error('ride-invalid-transition');
      }
      action = {
        clientRideId: ride.id, operationId: id, command, recordedAt,
        ...(command === 'STOP' ? {
          distanceKm: ride.finalizedRide!.distanceKm,
          durationSeconds: ride.finalizedRide!.durationSeconds,
        } : {}),
      };
    }
    ride.pendingAction = action;
    ride.lastAction = { command, operationId: id };
    ride.acceptedActions = [...(current?.acceptedActions ?? []), ride.lastAction];
    await write(store, ride);
    return { ride, action, duplicate: false };
  });
}

/** Clear the handoff marker only after the outbox write has completed. */
export function clearQueuedRideAction(
  store: RidePersistence, accountId: string, motorcycleId: string, operationIdValue: string,
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.pendingAction?.operationId !== operationIdValue) return ride;
    const next = { ...ride, pendingAction: null };
    await write(store, next);
    return next;
  });
}

export async function setActiveRideStatus(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  status: Extract<ActiveRideStatus, 'riding' | 'paused'>,
  options: { now?: number } = {},
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.status === 'stopped') return ride;
    const now = options.now ?? Date.now();
    // Status transitions are serialized with point ingestion. This makes a
    // rapid pause/resume pair deterministic and prevents paused wall time
    // from being counted as riding time.
    const pausedDurationMs = status === 'riding' && ride.status === 'paused' && ride.pausedAt != null
      ? ride.pausedDurationMs + Math.max(0, now - ride.pausedAt)
      : ride.pausedDurationMs;
    const next = {
      ...ride,
      status,
      updatedAt: now,
      pausedAt: status === 'paused' ? (ride.pausedAt ?? now) : null,
      pausedDurationMs,
    };
    await write(store, next);
    return next;
  });
}

export async function ingestRidePoint(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  point: GpsPoint,
) {
  return serial(activeRideKey(accountId, motorcycleId), async (): Promise<IngestResult> => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.status !== 'riding') return { accepted: false, reason: 'inactive', distanceMeters: 0, ride };
    if (!isValidSourceTimestamp(point.timestamp)) {
      return { accepted: false, reason: 'timestamp', distanceMeters: 0, ride };
    }
    if (point.timestamp < ride.startedAt) {
      return { accepted: false, reason: 'before-ride-start', distanceMeters: 0, ride };
    }
    const key = pointKey(point);
    if (ride.route.some((item) => pointKey(item) === key)) {
      return { accepted: false, duplicate: true, reason: 'duplicate', distanceMeters: 0, ride };
    }
    const filtered = filterGpsPoint(ride.route.at(-1) ?? null, point);
    const seen = {
      ...ride,
      updatedAt: Date.now(),
      lastSeenAt: point.timestamp,
      lastAccuracy: point.accuracy,
    };
    if (!filtered.accepted) {
      await write(store, seen);
      return { accepted: false, reason: filtered.reason, distanceMeters: 0, ride: seen };
    }
    const next = {
      ...seen,
      route: [...ride.route, point],
      distanceMeters: ride.distanceMeters + filtered.distanceMeters,
    };
    await write(store, next);
    return { accepted: true, distanceMeters: filtered.distanceMeters, ride: next };
  });
}

function asFinalizedRide(ride: ActiveRide, endedAt: number): FinalizedRide {
  const pausedDurationMs = ride.pausedDurationMs +
    (ride.status === 'paused' && ride.pausedAt != null ? Math.max(0, endedAt - ride.pausedAt) : 0);
  const durationSeconds = Math.max(0, Math.round((endedAt - ride.startedAt - pausedDurationMs) / 1000));
  const distanceKm = Math.round((ride.distanceMeters / 1000) * 1000) / 1000;
  const first = ride.route.at(0);
  const last = ride.route.at(-1);
  return {
    id: ride.id,
    motorcycleId: ride.motorcycleId,
    startedAt: ride.startedAt,
    endedAt,
    durationSeconds,
    distanceKm,
    averageSpeedKmh: durationSeconds
      ? Math.round((ride.distanceMeters / durationSeconds * 3.6) * 10) / 10
      : 0,
    route: ride.route.map(({ latitude, longitude, accuracy, timestamp }) => ({
      latitude, longitude, accuracy, timestamp,
    })),
    ...(first ? { startLocation: { latitude: first.latitude, longitude: first.longitude } } : {}),
    ...(last ? { endLocation: { latitude: last.latitude, longitude: last.longitude } } : {}),
  };
}

/** Riding time for the live timer; unlike duration in a finalized ride this
 * includes an in-progress pause only when the caller supplies its end time. */
export function activeRideDurationSeconds(ride: ActiveRide, now = Date.now()) {
  const pausedDurationMs = ride.pausedDurationMs +
    (ride.status === 'paused' && ride.pausedAt != null ? Math.max(0, now - ride.pausedAt) : 0);
  return Math.max(0, Math.floor((now - ride.startedAt - pausedDurationMs) / 1000));
}

/** Stop is a journal commit. Repeating it returns the exact same ride. */
export async function finalizeActiveRide(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  endedAt = Date.now(),
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride) return null;
    if (ride.status === 'stopped' && ride.finalizedRide) return ride.finalizedRide;
    const finalizedRide = asFinalizedRide(ride, endedAt);
    await write(store, {
      ...ride,
      status: 'stopped',
      updatedAt: endedAt,
      discardState: 'none',
      discardDeadlineAt: null,
      discardOperationId: null,
      discardRecordedAt: null,
      undoOperationId: null,
      undoRecordedAt: null,
      undoExpired: false,
      serverTerminalConfirmed: null,
      finalizedRide,
    });
    return finalizedRide;
  });
}

const DISCARD_WINDOW_MS = 10_000;

export function requestRideDiscard(
  store: RidePersistence, accountId: string, motorcycleId: string,
  now = Date.now(), requestedOperationId?: string,
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.status !== 'stopped') return ride;
    if (ride.discardState === 'discard-pending' || ride.discardState === 'undo-pending') return ride;
    if (ride.discardState === 'undo-window' && (ride.discardDeadlineAt ?? 0) > now) return ride;
    const discardId = requestedOperationId ?? operationId();
    const next = {
      ...ride,
      discardState: 'undo-window' as const,
      discardDeadlineAt: now + DISCARD_WINDOW_MS,
      discardedAt: null,
      discardOperationId: discardId,
      discardRecordedAt: new Date(now).toISOString(),
      acceptedActions: [...(ride.acceptedActions ?? []), { command: 'DISCARD' as const, operationId: discardId }],
      undoOperationId: null,
      undoRecordedAt: null,
      undoExpired: false,
      serverTerminalConfirmed: null,
      updatedAt: now,
    };
    await write(store, next);
    return next;
  });
}

export function undoRideDiscard(store: RidePersistence, accountId: string, motorcycleId: string, now = Date.now()) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.status !== 'stopped' || ride.discardState !== 'undo-window' ||
        (ride.discardDeadlineAt ?? 0) <= now) return ride;
    const next = {
      ...ride,
      discardState: 'none' as const,
      discardDeadlineAt: null,
      discardedAt: null,
      updatedAt: now,
    };
    await write(store, next);
    return next;
  });
}

async function enqueueDiscardForRide(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  ride: ActiveRide,
) {
  if (!ride.discardOperationId || !ride.discardRecordedAt) {
    throw new Error('ride-discard-operation-missing');
  }
  return enqueueRideCommand(store, accountId, motorcycleId, {
    command: 'DISCARD',
    operationId: ride.discardOperationId,
    recordedAt: ride.discardRecordedAt,
  });
}

/** Queue DISCARD at tap-time. The server starts its only 10s window then. */
export async function requestAndEnqueueRideDiscard(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  now = Date.now(),
  requestedOperationId?: string,
) {
  const ride = await requestRideDiscard(store, accountId, motorcycleId, now, requestedOperationId);
  if (!ride || ride.serverTerminalConfirmed ||
      !['undo-window', 'undo-pending', 'discard-pending'].includes(ride.discardState)) {
    return { ride, command: null };
  }
  const command = await enqueueDiscardForRide(store, accountId, motorcycleId, ride);
  return { ride, command };
}

export async function ensureRideDiscardCommand(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
) {
  const ride = await read(store, accountId, motorcycleId);
  if (!ride || ride.serverTerminalConfirmed ||
      !['undo-window', 'undo-pending', 'discard-pending'].includes(ride.discardState)) {
    return { ride, command: null };
  }
  const command = await enqueueDiscardForRide(store, accountId, motorcycleId, ride);
  return { ride, command };
}

/** Persist the server-authoritative expiry while retaining local Undo state. */
export function setRideDiscardDeadline(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  rideId: string,
  serverDeadline: unknown,
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    const timestamp = typeof serverDeadline === 'number'
      ? serverDeadline
      : typeof serverDeadline === 'string'
        ? Date.parse(serverDeadline)
        : NaN;
    if (!ride || ride.id !== rideId || ride.status !== 'stopped' ||
        !['undo-window', 'undo-pending'].includes(ride.discardState) || !Number.isFinite(timestamp)) return ride;
    const next = { ...ride, discardDeadlineAt: timestamp };
    await write(store, next);
    return next;
  });
}

/**
 * Record Undo durably before delivery. The deterministic operation ID and
 * recordedAt are stored in the local journal so restart recovery reuses the
 * exact request body and server idempotency hash.
 */
export async function undoAndEnqueueRideDiscard(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  now = Date.now(),
) {
  const pending = await serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.status !== 'stopped') return ride;
    if (ride.discardState === 'undo-pending') return ride;
    if (ride.discardState !== 'undo-window' || (ride.discardDeadlineAt ?? 0) <= now) return ride;
    const discardId = ride.discardOperationId;
    if (!discardId || !ride.discardRecordedAt) throw new Error('ride-discard-operation-missing');
    const next = {
      ...ride,
      discardState: 'undo-pending' as const,
      undoOperationId: ride.undoOperationId ?? `${discardId}-undo`,
      undoRecordedAt: ride.undoRecordedAt ?? new Date(now).toISOString(),
    };
    await write(store, next);
    return next;
  });
  if (!pending || pending.undoExpired || pending.serverTerminalConfirmed ||
      pending.status !== 'stopped' || pending.discardState !== 'undo-pending' ||
      !pending.undoOperationId || !pending.undoRecordedAt) return { ride: pending, command: null };
  await enqueueDiscardForRide(store, accountId, motorcycleId, pending);
  const command = await enqueueRideCommand(store, accountId, motorcycleId, {
    command: 'UNDO',
    operationId: pending.undoOperationId,
    recordedAt: pending.undoRecordedAt,
  });
  return { ride: await read(store, accountId, motorcycleId), command };
}

/** Recovery for a crash after persisting the Undo intent but before enqueue. */
export async function recoverPendingRideUndo(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
) {
  const ride = await read(store, accountId, motorcycleId);
  if (ride?.discardState !== 'undo-pending' || ride.undoExpired || ride.serverTerminalConfirmed) {
    return { ride, command: null };
  }
  return undoAndEnqueueRideDiscard(store, accountId, motorcycleId);
}

export function acknowledgeRideUndo(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  rideId: string,
  operationIdValue: string,
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.id !== rideId || ride.discardState !== 'undo-pending' ||
        ride.undoOperationId !== operationIdValue) return ride;
    const next = {
      ...ride,
      discardState: 'none' as const,
      discardDeadlineAt: null,
      discardedAt: null,
      undoExpired: false,
      undoOperationId: null,
      undoRecordedAt: null,
    };
    await write(store, next);
    return next;
  });
}

export function markRideUndoExpired(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  rideId: string,
  operationIdValue: string,
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.id !== rideId || ride.discardState !== 'undo-pending' ||
        ride.undoOperationId !== operationIdValue) return ride;
    const next = { ...ride, undoExpired: true };
    await write(store, next);
    return next;
  });
}

export function markRideServerTerminalConfirmed(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  rideId: string,
  terminal: 'DISCARDED' | 'SAVED',
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.id !== rideId || ride.status !== 'stopped') return ride;
    const next = { ...ride, serverTerminalConfirmed: terminal };
    await write(store, next);
    return next;
  });
}

/** Remove a failed terminal command only after a server terminal state was saved locally. */
export function retireRideCommandAfterTerminalConfirmation(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  terminal: 'DISCARDED' | 'SAVED',
  undoOperationId: string,
) {
  return serial(rideCommandOutboxKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    const trashedEntry = terminal === 'DISCARDED'
      ? (await readRideTrashBucket(store, accountId, motorcycleId)).entries
        .find((entry) => entry.clientRideId === clientRideId)
      : undefined;
    const terminalConfirmed = ride?.id === clientRideId && ride.serverTerminalConfirmed === terminal ||
      terminal === 'DISCARDED' && trashedEntry?.serverDiscarded === true &&
      trashedEntry.undoOperationId === undoOperationId;
    if (!terminalConfirmed) return false;
    const key = rideCommandOutboxKey(accountId, motorcycleId);
    const raw = await store.getItem(key);
    let pending: RideCommand[] = [];
    try { pending = raw ? JSON.parse(raw) : []; } catch { throw new Error('ride-command-outbox-corrupted'); }
    const next = pending.filter((command) =>
      !(command.clientRideId === clientRideId && (
        command.command === 'UNDO' && command.operationId === undoOperationId ||
        terminal === 'DISCARDED' && command.command === 'SAVE'
      )));
    if (next.length === pending.length) return false;
    if (next.length) await store.setItem(key, JSON.stringify(next));
    else await store.removeItem(key);
    return true;
  });
}

/** Mark the local discard decision at the end of Undo without creating history
 * or mileage. Route data is retained until the Ride Trash write is durable. */
export function expireRideDiscard(store: RidePersistence, accountId: string, motorcycleId: string, now = Date.now()) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.status !== 'stopped' || ride.discardState !== 'undo-window' ||
        (ride.discardDeadlineAt ?? 0) > now) return ride;
    const next = {
      ...ride,
      discardState: 'discard-pending' as const,
      discardedAt: ride.discardDeadlineAt ?? ride.updatedAt,
      discardDeadlineAt: null,
      updatedAt: now,
    };
    await write(store, next);
    return next;
  });
}

type RideTrashBucket = { version: 1; accountId: string; motorcycleId: string; entries: RideTrashEntry[] };

function validTrashEntry(value: unknown, accountId: string, motorcycleId: string): value is RideTrashEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<RideTrashEntry>;
  return entry.version === 1 && entry.accountId === accountId && entry.motorcycleId === motorcycleId &&
    typeof entry.clientRideId === 'string' && entry.clientRideId.length > 0 &&
    typeof entry.discardOperationId === 'string' && entry.discardOperationId.length > 0 &&
    typeof entry.discardedAt === 'number' && Number.isFinite(entry.discardedAt) &&
    typeof entry.expiresAt === 'number' && Number.isFinite(entry.expiresAt) &&
    entry.expiresAt === entry.discardedAt + RIDE_TRASH_RETENTION_MS &&
    typeof entry.serverDiscarded === 'boolean' &&
    (entry.state === 'trashed' || entry.state === 'restore-pending') &&
    (entry.restoreOperationId == null || typeof entry.restoreOperationId === 'string') &&
    (entry.restoreRecordedAt == null || typeof entry.restoreRecordedAt === 'string') &&
    Boolean(entry.ride) && entry.ride!.id === entry.clientRideId &&
    entry.ride!.motorcycleId === motorcycleId && Array.isArray(entry.ride!.route) &&
    entry.ride!.route.every((point) => Number.isFinite(point.latitude) &&
      Number.isFinite(point.longitude) && Number.isFinite(point.timestamp) &&
      (point.accuracy == null || Number.isFinite(point.accuracy)));
}

async function readRideTrashBucket(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
): Promise<RideTrashBucket> {
  assertRideScope(accountId, motorcycleId);
  const raw = await store.getItem(rideTrashKey(accountId, motorcycleId));
  if (!raw) return { version: 1, accountId, motorcycleId, entries: [] };
  try {
    const bucket = JSON.parse(raw) as RideTrashBucket;
    if (bucket.version !== 1 || bucket.accountId !== accountId ||
        bucket.motorcycleId !== motorcycleId || !Array.isArray(bucket.entries) ||
        !bucket.entries.every((entry) => validTrashEntry(entry, accountId, motorcycleId)) ||
        new Set(bucket.entries.map((entry) => entry.clientRideId)).size !== bucket.entries.length) {
      throw new Error('ride-trash-corrupted');
    }
    return bucket;
  } catch (error) {
    if (error instanceof Error && error.message === 'ride-trash-corrupted') throw error;
    throw new Error('ride-trash-corrupted');
  }
}

async function writeRideTrashBucket(store: RidePersistence, bucket: RideTrashBucket) {
  const key = rideTrashKey(bucket.accountId, bucket.motorcycleId);
  if (!bucket.entries.length) {
    await store.removeItem(key);
    return;
  }
  await store.setItem(key, JSON.stringify(bucket));
}

/** Move the expired stopped journal into local Trash without losing its GPS
 * route. The durable Trash write is the commit point; a crash before journal
 * removal leaves a duplicate that a retry recognizes by clientRideId. */
export async function moveExpiredDiscardToTrash(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  now = Date.now(),
) {
  assertRideScope(accountId, motorcycleId);
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    let ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.status !== 'stopped' ||
        !['undo-window', 'undo-pending', 'discard-pending'].includes(ride.discardState)) return null;
    if (ride.discardDeadlineAt != null && ride.discardDeadlineAt > now) return null;
    if (ride.discardState === 'undo-window') {
      ride = {
        ...ride,
        discardState: 'discard-pending',
        discardedAt: ride.discardDeadlineAt ?? ride.updatedAt,
        discardDeadlineAt: null,
        updatedAt: now,
      };
      await write(store, ride);
    }
    const finalizedRide = ride.finalizedRide;
    const discardedAt = ride.discardedAt ?? ride.discardDeadlineAt ?? ride.updatedAt;
    if (!finalizedRide || finalizedRide.id !== ride.id || finalizedRide.motorcycleId !== motorcycleId ||
        !ride.discardOperationId || !Number.isFinite(discardedAt)) {
      throw new Error('ride-trash-journal-inconsistent');
    }
    const trashKey = rideTrashKey(accountId, motorcycleId);
    const entry = await serial(trashKey, async () => {
      const bucket = await readRideTrashBucket(store, accountId, motorcycleId);
      const existing = bucket.entries.find((item) => item.clientRideId === ride!.id);
      if (existing) {
        if (existing.discardOperationId !== ride!.discardOperationId) {
          throw new Error('ride-trash-journal-conflict');
        }
        if (existing.expiresAt <= now) {
          bucket.entries = bucket.entries.filter((item) => item.clientRideId !== ride!.id && item.expiresAt > now);
          await writeRideTrashBucket(store, bucket);
          return null;
        }
        return existing;
      }
      bucket.entries = bucket.entries.filter((item) => item.expiresAt > now);
      if (discardedAt + RIDE_TRASH_RETENTION_MS <= now) {
        await writeRideTrashBucket(store, bucket);
        return null;
      }
      const next: RideTrashEntry = {
        version: 1,
        accountId,
        motorcycleId,
        clientRideId: ride!.id,
        ride: finalizedRide,
        discardedAt,
        expiresAt: discardedAt + RIDE_TRASH_RETENTION_MS,
        discardOperationId: ride!.discardOperationId!,
        undoOperationId: ride!.undoOperationId ?? null,
        serverDiscarded: ride!.serverTerminalConfirmed === 'DISCARDED',
        state: 'trashed',
        restoreOperationId: null,
        restoreRecordedAt: null,
      };
      bucket.entries.push(next);
      await writeRideTrashBucket(store, bucket);
      return next;
    });
    // Expired entries are purged rather than copied into Trash. Otherwise,
    // remove the active journal only after the complete route is durable above.
    await store.removeItem(activeRideKey(accountId, motorcycleId));
    return entry;
  });
}

/** Lists unexpired entries and removes expired route geometry on every read. */
export async function listRideTrash(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  now = Date.now(),
) {
  assertRideScope(accountId, motorcycleId);
  return serial(rideTrashKey(accountId, motorcycleId), async () => {
    const bucket = await readRideTrashBucket(store, accountId, motorcycleId);
    const visible = bucket.entries.filter((entry) => entry.expiresAt > now);
    if (visible.length !== bucket.entries.length) {
      bucket.entries = visible;
      await writeRideTrashBucket(store, bucket);
    }
    return visible.sort((a, b) => b.discardedAt - a.discardedAt);
  });
}

/** Restores the same stopped Ride ID locally and appends RESTORE after any
 * outstanding DISCARD/UNDO command. The journal intent is persisted first so
 * restart recovery can enqueue the exact stable operation. */
export async function restoreRideFromTrash(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  now = Date.now(),
) {
  assertRideScope(accountId, motorcycleId);
  if (!clientRideId) throw new Error('ride-trash-id-required');
  const result = await serial(activeRideKey(accountId, motorcycleId), async () => {
    const bucket = await readRideTrashBucket(store, accountId, motorcycleId);
    let entry = bucket.entries.find((item) => item.clientRideId === clientRideId);
    if (!entry || entry.expiresAt <= now) {
      bucket.entries = bucket.entries.filter((item) => item.expiresAt > now);
      await writeRideTrashBucket(store, bucket);
      throw new Error('ride-trash-expired-or-missing');
    }
    if (!entry.restoreOperationId) {
      entry = {
        ...entry,
        state: 'restore-pending',
        restoreOperationId: operationId(),
        restoreRecordedAt: new Date(now).toISOString(),
      };
      bucket.entries = bucket.entries.map((item) => item.clientRideId === clientRideId ? entry! : item);
      await writeRideTrashBucket(store, bucket);
    }
    const current = await read(store, accountId, motorcycleId);
    if (current && current.id !== clientRideId) throw new Error('ride-active-conflict');
    const recordedAt = entry.restoreRecordedAt;
    const restoreOperationId = entry.restoreOperationId;
    if (!recordedAt || !restoreOperationId) throw new Error('ride-trash-restore-inconsistent');
    const command: RideCommand = {
      clientRideId, motorcycleId, operationId: restoreOperationId,
      command: 'RESTORE', recordedAt,
    };
    let restored: ActiveRide;
    if (current && current.status === 'stopped' && current.restoreOperationId === restoreOperationId) {
      restored = current;
    } else {
      if (current && (current.status !== 'stopped' ||
          current.discardOperationId !== entry.discardOperationId ||
          current.discardState === 'none')) {
        throw new Error('ride-trash-active-conflict');
      }
      const route = entry.ride.route.map((point) => ({ ...point, speed: null }));
      const lastPoint = route.at(-1);
      restored = {
        version: 1,
        accountId,
        motorcycleId,
        id: clientRideId,
        startedAt: entry.ride.startedAt,
        updatedAt: now,
        status: 'stopped',
        route,
        distanceMeters: entry.ride.distanceKm * 1000,
        lastSeenAt: lastPoint?.timestamp ?? null,
        lastAccuracy: lastPoint?.accuracy ?? null,
        pausedAt: null,
        pausedDurationMs: 0,
        discardState: 'none',
        discardDeadlineAt: null,
        discardedAt: null,
        discardOperationId: null,
        discardRecordedAt: null,
        undoOperationId: null,
        undoRecordedAt: null,
        undoExpired: false,
        serverTerminalConfirmed: null,
        finalizedRide: entry.ride,
        restoreOperationId,
        restoreRecordedAt: recordedAt,
        pendingAction: command,
        lastAction: { command: 'RESTORE', operationId: restoreOperationId },
        acceptedActions: [{ command: 'RESTORE', operationId: restoreOperationId }],
      };
      await write(store, restored);
    }
    return { ride: restored, command, operationId: restoreOperationId };
  });
  await enqueueRideCommand(store, accountId, motorcycleId, result.command);
  await clearQueuedRideAction(store, accountId, motorcycleId, result.operationId);
  const ride = await readActiveRide(store, accountId, motorcycleId);
  if (!ride || ride.id !== clientRideId) throw new Error('ride-trash-restore-inconsistent');
  return { ride, command: result.command };
}

/** Remove a Trash copy only after the matching server RESTORE response. */
export async function acknowledgeRideTrashRestore(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  restoreOperationId: string,
) {
  assertRideScope(accountId, motorcycleId);
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.id !== clientRideId || ride.status !== 'stopped' ||
        ride.restoreOperationId !== restoreOperationId ||
        ride.pendingAction?.operationId === restoreOperationId) return false;
    return serial(rideTrashKey(accountId, motorcycleId), async () => {
      const bucket = await readRideTrashBucket(store, accountId, motorcycleId);
      const entry = bucket.entries.find((item) => item.clientRideId === clientRideId);
      if (!entry || entry.state !== 'restore-pending' || entry.restoreOperationId !== restoreOperationId) {
        return false;
      }
      bucket.entries = bucket.entries.filter((item) => item.clientRideId !== clientRideId);
      await writeRideTrashBucket(store, bucket);
      return true;
    });
  });
}

/** Records server terminal proof for a locally trashed Ride. */
export async function markRideTrashServerDiscarded(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
) {
  assertRideScope(accountId, motorcycleId);
  return serial(rideTrashKey(accountId, motorcycleId), async () => {
    const bucket = await readRideTrashBucket(store, accountId, motorcycleId);
    let changed = false;
    bucket.entries = bucket.entries.map((entry) => {
      if (entry.clientRideId !== clientRideId || entry.serverDiscarded) return entry;
      changed = true;
      return { ...entry, serverDiscarded: true };
    });
    if (changed) await writeRideTrashBucket(store, bucket);
    return changed;
  });
}

/** A failed offline Undo can be retired only after terminal server proof. */
export async function retireTrashedRideUndo(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  clientRideId: string,
  undoOperationId: string,
) {
  assertRideScope(accountId, motorcycleId);
  return serial(rideCommandOutboxKey(accountId, motorcycleId), async () => {
    const bucket = await readRideTrashBucket(store, accountId, motorcycleId);
    const entry = bucket.entries.find((item) => item.clientRideId === clientRideId);
    if (!entry || !entry.serverDiscarded || entry.undoOperationId !== undoOperationId) return false;
    const key = rideCommandOutboxKey(accountId, motorcycleId);
    const raw = await store.getItem(key);
    let pending: RideCommand[];
    try { pending = raw ? JSON.parse(raw) : []; } catch { throw new Error('ride-command-outbox-corrupted'); }
    if (!Array.isArray(pending)) throw new Error('ride-command-outbox-corrupted');
    const next = pending.filter((command) =>
      !(command.clientRideId === clientRideId && command.command === 'UNDO' &&
        command.operationId === undoOperationId));
    if (next.length === pending.length) return false;
    if (next.length) await store.setItem(key, JSON.stringify(next));
    else await store.removeItem(key);
    return true;
  });
}

/** Acknowledges server discard while retaining an unexpired local Trash entry. */
export function acknowledgeDiscardedRide(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  rideId: string,
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.status !== 'stopped' ||
        !(ride.discardState === 'discard-pending' ||
          ride.discardState === 'undo-pending' && ride.serverTerminalConfirmed === 'DISCARDED') ||
        ride.id !== rideId) return false;
    const discardedAt = ride.discardedAt ?? ride.discardDeadlineAt ?? ride.updatedAt;
    const finalizedRide = ride.finalizedRide;
    if (!finalizedRide || !ride.discardOperationId) throw new Error('ride-trash-journal-inconsistent');
    const now = Date.now();
    const trashKey = rideTrashKey(accountId, motorcycleId);
    await serial(trashKey, async () => {
      const bucket = await readRideTrashBucket(store, accountId, motorcycleId);
      if (discardedAt + RIDE_TRASH_RETENTION_MS > now) {
        const existing = bucket.entries.find((entry) => entry.clientRideId === rideId);
        if (existing && existing.discardOperationId !== ride.discardOperationId) {
          throw new Error('ride-trash-journal-conflict');
        }
        if (!existing) {
          bucket.entries = bucket.entries.filter((entry) => entry.expiresAt > now);
          bucket.entries.push({
            version: 1, accountId, motorcycleId, clientRideId: rideId,
            ride: finalizedRide, discardedAt,
            expiresAt: discardedAt + RIDE_TRASH_RETENTION_MS,
            discardOperationId: ride.discardOperationId!,
            undoOperationId: ride.undoOperationId ?? null,
            serverDiscarded: true, state: 'trashed',
            restoreOperationId: null, restoreRecordedAt: null,
          });
        } else {
          bucket.entries = bucket.entries.map((entry) =>
            entry.clientRideId === rideId ? { ...entry, serverDiscarded: true } : entry);
        }
      } else {
        bucket.entries = bucket.entries.filter((entry) => entry.clientRideId !== rideId && entry.expiresAt > now);
      }
      await writeRideTrashBucket(store, bucket);
    });
    await store.removeItem(activeRideKey(accountId, motorcycleId));
    return true;
  });
}

export async function markFinalizedRideSaved(
  store: RidePersistence,
  accountId: string,
  motorcycleId: string,
  rideId: string,
) {
  return serial(activeRideKey(accountId, motorcycleId), async () => {
    const ride = await read(store, accountId, motorcycleId);
    if (!ride || ride.status !== 'stopped' || ride.finalizedRide?.id !== rideId) return false;
    await store.removeItem(activeRideKey(accountId, motorcycleId));
    return true;
  });
}

export const discardActiveRide = (store: RidePersistence, accountId: string, motorcycleId: string) =>
  serial(activeRideKey(accountId, motorcycleId), () => store.removeItem(activeRideKey(accountId, motorcycleId)));

export const setCurrentRideScope = (store: RidePersistence, accountId: string, motorcycleId: string) =>
  serial(CURRENT_RIDE_SCOPE_KEY, () =>
    store.setItem(CURRENT_RIDE_SCOPE_KEY, JSON.stringify(rideScope(accountId, motorcycleId))));

export async function getCurrentRideScope(store: RidePersistence) {
  const raw = await store.getItem(CURRENT_RIDE_SCOPE_KEY);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { accountId: string; motorcycleId: string };
    return value.accountId && value.motorcycleId ? value : null;
  } catch {
    return null;
  }
}

export async function getOrphanedRideScope(store: RidePersistence) {
  const raw = await store.getItem(ORPHANED_RIDE_SCOPE_KEY);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { accountId: string; motorcycleId: string };
    return value.accountId && value.motorcycleId ? value : null;
  } catch {
    return null;
  }
}

export const setOrphanedRideScope = (
  store: RidePersistence, accountId: string, motorcycleId: string,
) => serial(ORPHANED_RIDE_SCOPE_KEY, async () => {
  if (await getOrphanedRideScope(store)) return;
  await store.setItem(
    ORPHANED_RIDE_SCOPE_KEY, JSON.stringify(rideScope(accountId, motorcycleId)),
  );
});

export const clearOrphanedRideScope = (
  store: RidePersistence, scope?: { accountId: string; motorcycleId: string },
) => serial(ORPHANED_RIDE_SCOPE_KEY, async () => {
  if (scope) {
    const current = await getOrphanedRideScope(store);
    if (current?.accountId !== scope.accountId || current.motorcycleId !== scope.motorcycleId) return;
  }
  await store.removeItem(ORPHANED_RIDE_SCOPE_KEY);
});

export const clearCurrentRideScope = (
  store: RidePersistence, accountId?: string, motorcycleId?: string,
) => serial(CURRENT_RIDE_SCOPE_KEY, async () => {
  if (accountId && motorcycleId) {
    const current = await getCurrentRideScope(store);
    if (current?.accountId !== accountId || current.motorcycleId !== motorcycleId) return;
  }
  await store.removeItem(CURRENT_RIDE_SCOPE_KEY);
});