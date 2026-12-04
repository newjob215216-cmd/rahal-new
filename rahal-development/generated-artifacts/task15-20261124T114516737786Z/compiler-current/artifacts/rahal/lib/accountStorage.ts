/**
 * Account-scoped cache helpers. The server remains authoritative; these
 * helpers only define safe cache keys and the empty initial state.
 */
import {
  RIDE_TRASH_REPLAY_GRACE_MS,
  RIDE_TRASH_RETENTION_MS,
  RIDE_SAVED_TOMBSTONE_PREFIX,
  rideCommandOutboxKey,
} from './activeRide.ts';
import { healthCacheKey, invalidateHealthCache, withHealthCacheLock } from './healthCacheLifecycle.ts';
import { passportCacheKey, invalidatePassportCache, schedulePassportCleanup } from './passportCacheLifecycle.ts';

export function accountStorageKey(base: string, accountId: string | null): string {
  // Never map an absent identity back to a legacy global key. Callers should
  // still refuse writes without an identity; this sentinel makes accidental
  // reads harmless and keeps any defensive writes isolated from real users.
  return `${base}/${accountId ? encodeURIComponent(accountId) : '__unauthenticated__'}`;
}

export function readCachedGarage(raw: string | null): unknown[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // A device cache is only an optimisation. Corruption must never prevent
    // account startup or be interpreted as another account's data.
    return [];
  }
}

export function isMalformedCachedGarage(raw: string | null): boolean {
  if (!raw) return false;
  try {
    return !Array.isArray(JSON.parse(raw));
  } catch {
    return true;
  }
}

export type AccountStorageStore = {
  removeItem(key: string): Promise<void>;
  getItem?: (key: string) => Promise<string | null>;
  setItem?: (key: string, value: string) => Promise<void>;
  getAllKeys?: () => Promise<readonly string[]>;
};

/** Fixed private-cache keys cleared at an identity boundary. Ride recovery is
 * filtered separately so pending, account-scoped routes survive logout. */
export function accountOwnedKeys(accountId: string, options: { clearMigration?: boolean } = {}): string[] {
  const id = encodeURIComponent(accountId);
  const keys = [
    passportCacheKey(accountId),
    healthCacheKey(accountId),
    `@rahal/garage/${id}`, `@rahal/rides/${id}`, `@rahal/selected-motorcycle/${id}`,
    `@rahal/history-state/v1/${accountId}`, `@rahal/history-cursor/v1/${accountId}`,
    `@rahal/history-outbox/${accountId}`, `@rahal/history-outbox-version/${accountId}`,
    `@rahal/clear-epoch/${accountId}`, `@rahal/clear-garage-operation/${accountId}`,
    `@rahal/migration-stage/v1/${accountId}`,
    `@rahal/deleted-motorcycle/${accountId}`,
  ];
  if (options.clearMigration) keys.push(`@rahal/migration-snapshot/v1/${accountId}`);
  return keys;
}

export async function cleanupAccountStorage(
  store: AccountStorageStore,
  accountId: string,
  quarantine: () => Promise<void>,
  options: { clearMigration?: boolean } = {},
) {
  // Invalidate synchronously, then drain already-started Health writes before
  // removing storage. Pending requests/reads must not revive the cleared cache.
  invalidateHealthCache(accountId);
  invalidatePassportCache(accountId);
  await quarantine();
  // This promise retains the pre-P4 account/Health completion and rejection
  // contract. Passport completion/failure is reported by its own coordinator.
  schedulePassportCleanup(store, accountId);
  const id = encodeURIComponent(accountId);
  const exact = accountOwnedKeys(accountId, options);
  const ridePrefixes = [
    `@rahal/active-ride/v1/${id}/`,
    `@rahal/ride-command-outbox/v1/${id}/`,
    `@rahal/ride-saved-pending/v1/${id}/`,
    `@rahal/ride-pending-save/v1/${id}/`,
    `@rahal/ride-trash/v1/${id}/`,
    `${RIDE_SAVED_TOMBSTONE_PREFIX}${id}/`,
  ];
  const prefixes = [
    `@rahal/deleted-motorcycle/${accountId}/`,
    // An interrupted upload cannot be resumed after the selected local image is gone.
    // Discard the claim metadata at the owner boundary; server claims expire independently.
    `@rahal/photo-claim/${accountId}/`,
  ];
  const allKeys = store.getAllKeys ? [...await store.getAllKeys()] : [];
  const discovered = allKeys.filter((key) => prefixes.some((prefix) => key.startsWith(prefix)));
  const rideKeys = allKeys.filter((key) => ridePrefixes.some((prefix) => key.startsWith(prefix)));
  const preservedRideKeys = new Set<string>();
  for (const key of rideKeys) {
    if (key.startsWith(ridePrefixes[0])) {
      // A scoped active journal is unsynced recovery state (including a stopped
      // finalized ride). Its account-qualified key prevents another user from
      // reading it after logout.
      preservedRideKeys.add(key);
    } else if (key.startsWith(ridePrefixes[1])) {
      // Keep non-empty/corrupt outboxes fail-closed; remove only a clean empty
      // outbox left behind after all server acknowledgements.
      if (!store.getItem) {
        preservedRideKeys.add(key);
        continue;
      }
      const raw = await store.getItem?.(key);
      if (raw === null || raw === undefined) continue;
      try {
        const pending: unknown = JSON.parse(raw);
        if (!Array.isArray(pending) || pending.length > 0) preservedRideKeys.add(key);
      } catch {
        preservedRideKeys.add(key);
      }
    } else if (key.startsWith(ridePrefixes[2])) {
      if (!store.getItem) {
        preservedRideKeys.add(key);
        continue;
      }
      const raw = await store.getItem?.(key);
      if (raw === null || raw === undefined) continue;
      try {
        const marker = JSON.parse(raw) as { rideId?: unknown };
        if (typeof marker.rideId === 'string' && marker.rideId.length > 0) preservedRideKeys.add(key);
      } catch {
        // Do not drop an unreadable pending-save marker at an identity boundary.
        preservedRideKeys.add(key);
      }
    } else if (key.startsWith(ridePrefixes[3])) {
      if (!store.getItem) {
        preservedRideKeys.add(key);
        continue;
      }
      const raw = await store.getItem?.(key);
      if (raw === null || raw === undefined) continue;
      try {
        const archive = JSON.parse(raw) as {
          version?: unknown;
          accountId?: unknown;
          motorcycleId?: unknown;
          entries?: unknown;
        };
        if (archive.version !== 1 || archive.accountId !== accountId ||
            typeof archive.motorcycleId !== 'string' || !Array.isArray(archive.entries)) {
          preservedRideKeys.add(key);
          continue;
        }
        const now = Date.now();
        const expiredIds = new Set(archive.entries.flatMap((entry) => {
          if (!entry || typeof entry !== 'object') return [];
          const record = entry as {
            clientRideId?: unknown;
            saveOperationId?: unknown;
            saveRecordedAt?: unknown;
            saveCommand?: unknown;
            ride?: unknown;
            localState?: unknown;
            deletedAt?: unknown;
            deleteOperationId?: unknown;
            serverDeleted?: unknown;
            syncStatus?: unknown;
            state?: unknown;
            confirmedAt?: unknown;
          };
          if (record.localState !== 'trashed' ||
              typeof record.clientRideId !== 'string' || !record.clientRideId ||
              typeof record.saveOperationId !== 'string' || !record.saveOperationId ||
              typeof record.saveRecordedAt !== 'string' ||
              typeof record.deletedAt !== 'number' || !Number.isFinite(record.deletedAt) ||
              typeof record.deleteOperationId !== 'string' || !record.deleteOperationId ||
              record.deletedAt + RIDE_TRASH_RETENTION_MS + RIDE_TRASH_REPLAY_GRACE_MS > now ||
              (record.state !== 'pending' && record.state !== 'confirmed') ||
              !(record.confirmedAt === null || typeof record.confirmedAt === 'number' &&
                Number.isFinite(record.confirmedAt))) return [];
          const command = record.saveCommand as {
            command?: unknown; clientRideId?: unknown; operationId?: unknown; recordedAt?: unknown;
          } | null;
          const ride = record.ride as {
            id?: unknown; motorcycleId?: unknown; startedAt?: unknown; endedAt?: unknown;
            durationSeconds?: unknown; distanceKm?: unknown; averageSpeedKmh?: unknown; route?: unknown;
          } | null;
          if (command?.command !== 'SAVE' || command.clientRideId !== record.clientRideId ||
              command.operationId !== record.saveOperationId ||
              command.recordedAt !== record.saveRecordedAt ||
              ride?.id !== record.clientRideId || ride.motorcycleId !== archive.motorcycleId ||
              !Number.isFinite(ride.startedAt) || !Number.isFinite(ride.endedAt) ||
              !Number.isFinite(ride.durationSeconds) || !Number.isFinite(ride.distanceKm) ||
              !Number.isFinite(ride.averageSpeedKmh) || !Array.isArray(ride.route) ||
              !ride.route.every((point) => point && typeof point === 'object' &&
                Number.isFinite((point as { latitude?: unknown }).latitude) &&
                Number.isFinite((point as { longitude?: unknown }).longitude) &&
                (((point as { accuracy?: unknown }).accuracy === null) ||
                  Number.isFinite((point as { accuracy?: unknown }).accuracy)) &&
                Number.isFinite((point as { timestamp?: unknown }).timestamp))) return [];
          const saveResolution: 'unresolved' | 'saved-confirmed' =
            record.syncStatus === 'synced' ||
              (record.syncStatus !== 'pending' && record.state === 'confirmed')
              ? 'saved-confirmed' : 'unresolved';
          return [{
            clientRideId: record.clientRideId,
            saveOperationId: record.saveOperationId,
            saveResolution,
            deleteOperationId: record.deleteOperationId,
            deletedAt: record.deletedAt,
            serverDeleted: record.serverDeleted === true,
          }];
        }));
        let entries = archive.entries;
        if (expiredIds.size > 0) {
          if (!store.setItem) {
            preservedRideKeys.add(key);
            continue;
          }
          const tombstoneKey =
            `${RIDE_SAVED_TOMBSTONE_PREFIX}${id}/${encodeURIComponent(archive.motorcycleId)}`;
          let tombstones: {
            version: 1;
            accountId: string;
            motorcycleId: string;
            entries: Array<{
              version: 1;
              accountId: string;
              motorcycleId: string;
              clientRideId: string;
              saveOperationId: string;
              deleteOperationId: string;
              deletedAt: number;
              saveResolution: 'unresolved' | 'saved-confirmed' | 'delete-confirmed';
              serverDeleted: boolean;
            }>;
          };
          try {
            const rawTombstones = await store.getItem(tombstoneKey);
            tombstones = rawTombstones === null
              ? { version: 1, accountId, motorcycleId: archive.motorcycleId, entries: [] }
              : JSON.parse(rawTombstones);
            if (tombstones.version !== 1 || tombstones.accountId !== accountId ||
                tombstones.motorcycleId !== archive.motorcycleId || !Array.isArray(tombstones.entries) ||
                !tombstones.entries.every((entry) => entry && entry.version === 1 &&
                  entry.accountId === accountId && entry.motorcycleId === archive.motorcycleId &&
                  typeof entry.clientRideId === 'string' && typeof entry.deleteOperationId === 'string' &&
                  typeof entry.saveOperationId === 'string' &&
                  ['unresolved', 'saved-confirmed', 'delete-confirmed'].includes(entry.saveResolution) &&
                  Number.isFinite(entry.deletedAt) && typeof entry.serverDeleted === 'boolean')) {
              throw new Error('invalid');
            }
          } catch {
            preservedRideKeys.add(key);
            continue;
          }
          let tombstoneMismatch = false;
          for (const expired of expiredIds) {
            const existing = tombstones.entries.find((entry) =>
              entry.clientRideId === expired.clientRideId);
            if (existing) {
              if (existing.deleteOperationId !== expired.deleteOperationId) {
                tombstoneMismatch = true;
                break;
              }
              existing.serverDeleted = existing.serverDeleted || expired.serverDeleted;
              existing.saveResolution = existing.serverDeleted
                ? 'delete-confirmed' : expired.saveResolution === 'saved-confirmed'
                  ? 'saved-confirmed' : existing.saveResolution;
            } else {
              tombstones.entries.push({
                version: 1,
                accountId,
                motorcycleId: archive.motorcycleId,
                clientRideId: expired.clientRideId,
                saveOperationId: expired.saveOperationId,
                deleteOperationId: expired.deleteOperationId,
                deletedAt: expired.deletedAt,
                saveResolution: expired.serverDeleted ? 'delete-confirmed' : expired.saveResolution,
                serverDeleted: expired.serverDeleted,
              });
            }
          }
          if (tombstoneMismatch) {
            preservedRideKeys.add(key);
            continue;
          }
          try {
            await store.setItem(tombstoneKey, JSON.stringify(tombstones));
          } catch {
            preservedRideKeys.add(key);
            continue;
          }
          const outboxKey = rideCommandOutboxKey(accountId, archive.motorcycleId);
          const outboxRaw = await store.getItem(outboxKey);
          let commands: unknown[] = [];
          try {
            commands = outboxRaw === null ? [] : JSON.parse(outboxRaw);
            if (!Array.isArray(commands)) throw new Error('invalid');
          } catch {
            // A corrupt outbox may contain the only durable replay body.
            preservedRideKeys.add(key);
            continue;
          }
          const retainedCommands = commands.filter((command) => {
            if (!command || typeof command !== 'object') return true;
            const value = command as { command?: unknown; clientRideId?: unknown; operationId?: unknown };
            return value.command !== 'SAVE' || ![...expiredIds].some((expired) =>
              value.clientRideId === expired.clientRideId &&
              value.operationId === expired.saveOperationId);
          });
          if (retainedCommands.length !== commands.length) {
            try {
              if (retainedCommands.length) await store.setItem(outboxKey, JSON.stringify(retainedCommands));
              else await store.removeItem(outboxKey);
            } catch {
              preservedRideKeys.add(key);
              continue;
            }
          }
          entries = archive.entries.filter((entry) => {
            if (!entry || typeof entry !== 'object') return true;
            const value = entry as { clientRideId?: unknown; saveOperationId?: unknown };
            return ![...expiredIds].some((expired) =>
              expired.clientRideId === value.clientRideId &&
              expired.saveOperationId === value.saveOperationId);
          });
          try {
            if (entries.length) await store.setItem(key, JSON.stringify({ ...archive, entries }));
            else await store.removeItem(key);
          } catch {
            // The exact SAVE was retired first; retaining the route copy is safe
            // and a later cleanup pass can finish this idempotently.
            preservedRideKeys.add(key);
            continue;
          }
        }
        if (entries.length > 0) preservedRideKeys.add(key);
      } catch {
        // Preserve unreadable routes; dropping them could make an offline SAVE
        // impossible to reconcile after the user changes accounts.
        preservedRideKeys.add(key);
      }
    } else {
      // Trash is account-scoped and retained for seven days. Purge only entries
      // whose local retention deadline has passed; preserve unreadable buckets
      // rather than risking deletion of a valid unsynced route.
      if (!store.getItem) {
        preservedRideKeys.add(key);
        continue;
      }
      const raw = await store.getItem?.(key);
      if (raw === null || raw === undefined) continue;
      try {
        const bucket = JSON.parse(raw) as {
          version?: unknown;
          accountId?: unknown;
          motorcycleId?: unknown;
          entries?: unknown;
        };
        if (bucket.version !== 1 || bucket.accountId !== accountId ||
            typeof bucket.motorcycleId !== 'string' || !Array.isArray(bucket.entries)) {
          preservedRideKeys.add(key);
          continue;
        }
        const now = Date.now();
        const liveEntries = bucket.entries.filter((entry) => {
          if (!entry || typeof entry !== 'object') return true;
          const expiresAt = (entry as { expiresAt?: unknown }).expiresAt;
          return typeof expiresAt !== 'number' || !Number.isFinite(expiresAt) || expiresAt > now;
        });
        if (liveEntries.length !== bucket.entries.length) {
          if (liveEntries.length === 0) {
            await store.removeItem(key);
          } else if (store.setItem) {
            await store.setItem(key, JSON.stringify({ ...bucket, entries: liveEntries }));
          } else {
            preservedRideKeys.add(key);
            continue;
          }
        }
        if (liveEntries.length > 0) preservedRideKeys.add(key);
      } catch {
        preservedRideKeys.add(key);
      }
    }
  }
  const keys = [...new Set([...exact, ...discovered, ...rideKeys])].filter((key) => !preservedRideKeys.has(key));
  if (store.getItem) {
    const current = await store.getItem('@rahal/active-ride/current-scope');
    try {
      if (current && JSON.parse(current)?.accountId === accountId) keys.push('@rahal/active-ride/current-scope');
    } catch { /* malformed scope is harmless and must not cross account boundaries */ }
  }
  await Promise.all([...new Set(keys)].map((key) =>
    key === passportCacheKey(accountId) ? Promise.resolve()
    : key === healthCacheKey(accountId)
      ? withHealthCacheLock(accountId, () => store.removeItem(key))
      : store.removeItem(key)));
}
