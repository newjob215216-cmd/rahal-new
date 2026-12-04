import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  completeMaintenance,
  getMaintenanceOverview,
  type MaintenanceItem,
  type MaintenanceOverview,
} from '@workspace/api-client-react';
import { useGarage, type Motorcycle } from '@/context/GarageContext';
import { CompletionInput, MaintenanceRecord, MaintenanceSchedule } from '@/utils/maintenance';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';
import {
  applicabilityQuery,
  acceptsMaintenanceIdentity,
  canonicalCompletionRequest,
  conditionsForBike,
  consumeMaintenanceReplay,
  findMaintenanceItem,
  hydrateOutbox,
  mergeMaintenanceCache,
  maintenanceContextQuery,
  visibleConflicts,
  type MaintenanceContextDimensions,
  type MaintenanceIdentity,
  type MaintenanceOutboxEntry,
  withMaintenanceOutboxLock,
} from '@/lib/maintenancePhase7';
import { stripWorkshopCredential } from '@/lib/workshopPhase12';

export type MaintenanceCacheState = { overview: MaintenanceOverview; cachedAt: string; stale: boolean };
type CompletionOutcome = 'saved' | 'queued' | 'duplicate' | 'conflict' | 'unsupported' | 'error' | 'missing';
type MaintenanceContextValue = {
  schedules: MaintenanceSchedule[];
  records: MaintenanceRecord[];
  isLoading: boolean;
  isOffline: boolean;
  overviews: Record<string, MaintenanceCacheState>;
  overviewFor: (motorcycleId: string) => MaintenanceCacheState | undefined;
  itemFor: (motorcycleId: string, itemId: string, eventKey?: string) => MaintenanceItem | undefined;
  schedulesFor: (motorcycleId: string) => MaintenanceSchedule[];
  recordsFor: (motorcycleId: string) => MaintenanceRecord[];
  pendingFor: (motorcycleId: string) => number;
  conflictsFor: (motorcycleId: string, ruleId?: string, eventKey?: string) => MaintenanceOutboxEntry[];
  refreshOverview: (motorcycleId: string) => Promise<void>;
  completeItem: (motorcycleId: string, ruleId: string, eventKey: string, input: CompletionInput) => Promise<CompletionOutcome>;
  /** Legacy compatibility entry point; it is still explicitly bike-scoped. */
  completeSchedule: (motorcycleId: string, ruleId: string, eventKey: string, input: CompletionInput) => Promise<CompletionOutcome>;
  retryCompletion: (operationId: string) => Promise<void>;
  acknowledgeCompletion: (operationId: string) => Promise<void>;
  discardCompletion: (operationId: string) => Promise<void>;
  severeUseConditionsFor: (motorcycleId: string) => string[];
  setSevereUseConditions: (motorcycleId: string, conditions: string[]) => Promise<void>;
  lastCompletionError: string | null;
};

// Older overviews could have been resolved from request rather than saved identity.
const CACHE_KEY = '@rahal/maintenance-phase7/v2';
const OUTBOX_KEY = '@rahal/maintenance-phase7-outbox/v1';
const SEVERE_KEY = '@rahal/maintenance-phase7-severe/v1';
const scoped = (base: string, userId: string | null) => userId ? `${base}/${userId}` : base;
const MaintenanceContext = createContext<MaintenanceContextValue | null>(null);

function operationId() {
  return (globalThis as { crypto?: { randomUUID?: () => string } }).crypto?.randomUUID?.()
    ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function errorStatus(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error ? Number((error as { status?: unknown }).status) : undefined;
}

export function maintenanceCompletionErrorCode(error: unknown) {
  const status = errorStatus(error);
  const data = typeof error === 'object' && error !== null && 'data' in error ? (error as { data?: unknown }).data : undefined;
  const serverCode = typeof data === 'object' && data !== null && 'code' in data ? String((data as { code?: unknown }).code) : '';
  if (serverCode === 'MAINTENANCE_ALREADY_COMPLETED') return 'duplicate';
  if (serverCode === 'UNSUPPORTED_SEVERE_USE_CONTEXT') return 'unsupported-severe-use';
  if (status === 409) return 'conflict';
  if (status === 400) return 'invalid';
  if (status === 401 || status === 403) return 'ownership';
  if (status === 404) return 'missing';
  return 'offline';
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function itemToSchedule(motorcycleId: string, item: MaintenanceItem, overview: MaintenanceOverview): MaintenanceSchedule {
  return {
    id: item.ruleId,
    motorcycleId,
    name: item.item.label,
    nextMileage: item.dueMileage,
    nextAt: item.dueDate,
    sourceLabel: item.provenance.sourceTitle,
    isVerified: overview.knowledgeStatus === 'MANUFACTURER_VERIFIED' || overview.knowledgeStatus === 'MANUFACTURER_SUPPORTED',
    revision: overview.motorcycle.revision,
  };
}

function historyToRecord(motorcycleId: string, entry: NonNullable<MaintenanceOverview['history']>[number]): MaintenanceRecord {
  return { id: entry.id, motorcycleId, scheduleId: entry.ruleId ?? entry.ruleKey ?? entry.eventKey ?? entry.id, completedAt: entry.completedAt, completedMileage: entry.completedMileage, notes: entry.performedWork ?? undefined, evidenceTier: entry.evidenceTier };
}

export function maintenanceStatusKey(status: string) { return `maintenance.status.${status.toLowerCase()}`; }
export function maintenanceKnowledgeKey(status: MaintenanceOverview['knowledgeStatus']) { return `maintenance.knowledge.${status.toLowerCase()}`; }

function knownContextFor(motorcycle: Motorcycle): MaintenanceContextDimensions {
  return applicabilityQuery({
    variant: motorcycle.variant,
    market: motorcycle.market,
    language: motorcycle.language,
  }) ?? {};
}

export function MaintenanceProvider({ children }: { children: ReactNode }) {
  const { motorcycles, isLoading: garageLoading } = useGarage();
  const [overviews, setOverviews] = useState<Record<string, MaintenanceCacheState>>({});
  const [outbox, setOutbox] = useState<MaintenanceOutboxEntry[]>([]);
  const [severeUse, setSevereUse] = useState<Record<string, string[]>>({});
  const [loaded, setLoaded] = useState(false);
  const [syncUserId, setSyncUserId] = useState<string | null>(getSyncUserId());
  const [isOffline, setIsOffline] = useState(false);
  const [lastCompletionError, setLastCompletionError] = useState<string | null>(null);
  const generation = useRef(0);
  const currentIdentityRef = useRef<MaintenanceIdentity>({ userId: getSyncUserId(), generation: 0, key: scoped(OUTBOX_KEY, getSyncUserId()) });
  const cacheRef = useRef<Record<string, MaintenanceCacheState>>({});
  const cacheMutex = useRef(Promise.resolve());
  const automaticRefreshes = useRef(new Set<string>());
  const refreshVersions = useRef<Record<string, number>>({});
  const withCacheLock = useCallback(<T,>(work: () => Promise<T>) => {
    const next = cacheMutex.current.then(work, work);
    cacheMutex.current = next.then(() => undefined, () => undefined);
    return next;
  }, []);
  const generationNow = () => generation.current;
  const cacheKey = scoped(CACHE_KEY, syncUserId);
  const outboxKey = scoped(OUTBOX_KEY, syncUserId);
  const severeKey = scoped(SEVERE_KEY, syncUserId);
  const captureIdentity = (): MaintenanceIdentity => ({ ...currentIdentityRef.current });
  const isCurrentIdentity = (identity: MaintenanceIdentity) =>
    acceptsMaintenanceIdentity(identity, currentIdentityRef.current);

  const persistOutbox = useCallback(async (
    entries: MaintenanceOutboxEntry[],
    capturedUserId: string | null,
    capturedKey: string,
    capturedGeneration: number,
  ) => {
    if (capturedKey !== outboxKey && capturedKey !== scoped(OUTBOX_KEY, capturedUserId)) return;
    try {
      await AsyncStorage.setItem(capturedKey, JSON.stringify(entries));
      if (capturedUserId === currentIdentityRef.current.userId && capturedGeneration === currentIdentityRef.current.generation && capturedKey === currentIdentityRef.current.key) setOutbox(entries);
    } catch (error) {
      if (capturedUserId === currentIdentityRef.current.userId && capturedGeneration === currentIdentityRef.current.generation && capturedKey === currentIdentityRef.current.key) setLastCompletionError('durable-save-failed');
      throw error;
    }
  }, [outboxKey]);

  const refreshOverview = useCallback(async (motorcycleId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) return;
    const capturedUserId = identity.userId;
    const capturedGeneration = identity.generation;
    const capturedCacheKey = cacheKey;
    const bike = motorcycles.find((candidate) => candidate.id === motorcycleId);
    if (!bike) return;
    const version = (refreshVersions.current[motorcycleId] ?? 0) + 1;
    refreshVersions.current[motorcycleId] = version;
    const conditions = conditionsForBike(severeUse[motorcycleId], cacheRef.current[motorcycleId]?.overview.items ?? []);
    const query = maintenanceContextQuery(knownContextFor(bike), conditions);
    const current = () => isCurrentIdentity(identity) && refreshVersions.current[motorcycleId] === version;
    try {
      let overview: MaintenanceOverview;
      try {
        overview = await getMaintenanceOverview(motorcycleId, query);
      } catch (error) {
        // A source update can invalidate a previously persisted condition before
        // the overview can tell us the new union. Re-read without the optional
        // context, then canonicalize and persist it against the new evidence.
        if (maintenanceCompletionErrorCode(error) !== 'unsupported-severe-use') throw error;
        overview = await getMaintenanceOverview(motorcycleId, maintenanceContextQuery(knownContextFor(bike)));
      }
      if (!current()) return;
      if (overview.motorcycle.id !== motorcycleId) throw new Error('Maintenance motorcycle context mismatch');
      const next = { overview, cachedAt: new Date().toISOString(), stale: false };
      await withCacheLock(async () => {
        if (!current()) return;
        const raw = await AsyncStorage.getItem(capturedCacheKey);
        const saved = Object.fromEntries(Object.entries(raw ? JSON.parse(raw) as Record<string, MaintenanceCacheState> : {})
          .filter(([id, state]) => state?.overview?.motorcycle?.id === id));
        const merged = mergeMaintenanceCache(saved, cacheRef.current, motorcycleId, next);
        if (!current()) return;
        try {
          await AsyncStorage.setItem(capturedCacheKey, JSON.stringify(merged));
        } catch (error) {
          if (current()) setLastCompletionError('durable-save-failed');
          throw error;
        }
        if (current()) {
          cacheRef.current = merged;
          setOverviews(merged);
        }
      });
      await withMaintenanceOutboxLock(async () => {
        if (!current()) return;
        const raw = await AsyncStorage.getItem(severeKey);
        const saved = raw ? JSON.parse(raw) as Record<string, string[]> : {};
        const canonical = conditionsForBike(saved[motorcycleId] ?? severeUse[motorcycleId], overview.items);
        const nextSevere = { ...saved, [motorcycleId]: canonical };
        if (JSON.stringify(nextSevere) !== JSON.stringify(saved)) await AsyncStorage.setItem(severeKey, JSON.stringify(nextSevere));
        if (current() && JSON.stringify(nextSevere) !== JSON.stringify(severeUse)) setSevereUse(nextSevere);
      });
      if (current()) {
        setIsOffline(false);
      }
    } catch (error) {
      if (current()) {
        setIsOffline(errorStatus(error) === undefined);
        if (errorStatus(error) === 404 || errorStatus(error) === 409) {
          await withCacheLock(async () => {
            if (!current()) return;
            const next = { ...cacheRef.current };
            delete next[motorcycleId];
            await AsyncStorage.setItem(capturedCacheKey, JSON.stringify(next));
            if (current()) {
              cacheRef.current = next;
              setOverviews(next);
            }
          });
          throw error;
        }
        setOverviews((current) => current[motorcycleId] ? { ...current, [motorcycleId]: { ...current[motorcycleId], stale: true } } : current);
      }
      throw error;
    }
  }, [cacheKey, motorcycles, severeKey, severeUse, syncUserId, withCacheLock]);

  const replay = useCallback(async (identity: MaintenanceIdentity) => {
    const capturedOutboxKey = identity.key;
    const isCurrent = () => isCurrentIdentity(identity);
    try {
      await withMaintenanceOutboxLock(async () => {
      const raw = await AsyncStorage.getItem(capturedOutboxKey);
      let entries = hydrateOutbox(raw ? JSON.parse(raw) as MaintenanceOutboxEntry[] : []);
      for (const entry of entries) {
        if (!isCurrent()) return;
        if (entry.state === 'conflict') continue;
        const sending = { ...entry, state: 'sending' as const, attempts: entry.attempts + 1, updatedAt: new Date().toISOString() };
        entries = entries.map((candidate) => candidate.request.operationId === entry.request.operationId ? sending : candidate);
        await AsyncStorage.setItem(capturedOutboxKey, JSON.stringify(entries));
        if (isCurrent()) setOutbox(entries);
        try {
          await completeMaintenance(sending.motorcycleId, sending.request);
          entries = entries.filter((candidate) => candidate.request.operationId !== sending.request.operationId);
          // Persist deletion before reporting success or refreshing UI.
          await AsyncStorage.setItem(capturedOutboxKey, JSON.stringify(entries));
          if (isCurrent()) {
            setOutbox(entries);
            await refreshOverview(sending.motorcycleId).catch(() => undefined);
          }
        } catch (error) {
          const code = maintenanceCompletionErrorCode(error);
          const terminal = code !== 'offline';
          const failed: MaintenanceOutboxEntry = {
            ...sending,
            state: terminal ? 'conflict' : 'pending',
            lastErrorCode: code,
            lastErrorMessage: errorMessage(error),
            updatedAt: new Date().toISOString(),
          };
          entries = entries.map((candidate) => candidate.request.operationId === sending.request.operationId ? failed : candidate);
          await AsyncStorage.setItem(capturedOutboxKey, JSON.stringify(entries));
          if (isCurrent()) {
            setOutbox(entries);
            if (terminal) setLastCompletionError(code);
          }
          if (!terminal) return;
        }
      }
      });
    } catch (error) {
      if (isCurrent()) setLastCompletionError('durable-save-failed');
      throw error;
    }
  }, [outboxKey, refreshOverview]);
  const replayRef = useRef(replay);
  replayRef.current = replay;

  const switchAccount = useCallback((nextUserId: string | null) => {
    generation.current += 1;
    currentIdentityRef.current = { userId: nextUserId, generation: generation.current, key: scoped(OUTBOX_KEY, nextUserId) };
    cacheRef.current = {};
    automaticRefreshes.current.clear();
    setSyncUserId(nextUserId);
    setOverviews({});
    setOutbox([]);
    setSevereUse({});
    setLastCompletionError(null);
    setIsOffline(false);
    setLoaded(false);
  }, []);

  useEffect(() => subscribeSyncUserId(switchAccount), [switchAccount]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const identity = captureIdentity();
        consumeMaintenanceReplay(replay(identity), () => {
          if (isCurrentIdentity(identity)) setLastCompletionError('durable-save-failed');
        });
      }
    });
    return () => subscription.remove();
  }, [replay]);

  useEffect(() => {
    const identity = captureIdentity();
    const expectedGeneration = identity.generation;
    const capturedUserId = identity.userId;
    const capturedCacheKey = cacheKey;
    const capturedOutboxKey = outboxKey;
    const capturedSevereKey = severeKey;
    let active = true;
    if (!capturedUserId) {
      cacheRef.current = {};
      setOverviews({});
      setOutbox([]);
      setSevereUse({});
      setLoaded(true);
      return;
    }
    setLoaded(false);
    void Promise.all([AsyncStorage.getItem(capturedCacheKey), AsyncStorage.getItem(capturedOutboxKey), AsyncStorage.getItem(capturedSevereKey)]).then(async ([cacheRaw, outboxRaw, severeRaw]) => {
      if (!active || !isCurrentIdentity(identity)) return;
      const cached = cacheRaw ? JSON.parse(cacheRaw) as Record<string, MaintenanceCacheState> : {};
      const hydratedCache = Object.fromEntries(Object.entries(cached)
        .filter(([id, state]) => state?.overview?.motorcycle?.id === id)
        .map(([id, state]) => [id, { ...state, stale: true }]));
      cacheRef.current = hydratedCache;
      setOverviews(hydratedCache);
      const entries = hydrateOutbox(outboxRaw ? JSON.parse(outboxRaw) as MaintenanceOutboxEntry[] : []);
      if (outboxRaw) await AsyncStorage.setItem(capturedOutboxKey, JSON.stringify(entries));
      if (!active || !isCurrentIdentity(identity)) return;
      setOutbox(entries);
      const conditions = severeRaw ? JSON.parse(severeRaw) as Record<string, string[]> : {};
      setSevereUse(Object.fromEntries(Object.entries(conditions).map(([id, values]) => [
        id,
        conditionsForBike(values, hydratedCache[id]?.overview.items ?? []),
      ])));
      setLoaded(true);
      // sending is normalized to pending above; both pending and sending
      // entries are replay candidates after a crash.
      if (entries.some((entry) => entry.state !== 'conflict')) {
        consumeMaintenanceReplay(replayRef.current(identity), () => {
          if (isCurrentIdentity(identity)) setLastCompletionError('durable-save-failed');
        });
      }
    }).catch(() => {
      if (isCurrentIdentity(identity)) {
        setLastCompletionError('durable-save-failed');
        setLoaded(true);
      }
    });
    return () => { active = false; };
  }, [cacheKey, outboxKey, severeKey, syncUserId]);

  useEffect(() => {
    if (!loaded || garageLoading || !syncUserId) return;
    const expectedGeneration = generationNow();
    const pending = motorcycles.flatMap((bike) => {
      const signature = JSON.stringify([
        expectedGeneration,
        bike.id,
        bike.configurationId,
        knownContextFor(bike),
        [...(severeUse[bike.id] ?? [])].sort(),
      ]);
      if (automaticRefreshes.current.has(signature)) return [];
      automaticRefreshes.current.add(signature);
      return [refreshOverview(bike.id).catch(() => undefined)];
    });
    void Promise.all(pending).then(() => {
      if (expectedGeneration !== generationNow()) return;
    });
  }, [garageLoading, loaded, motorcycles, refreshOverview, severeUse, syncUserId]);

  const completeItem = useCallback(async (motorcycleId: string, ruleId: string, eventKey: string, input: CompletionInput): Promise<CompletionOutcome> => {
    const identity = captureIdentity();
    const expectedGeneration = identity.generation;
    const expectedUserId = identity.userId;
    const cached = overviews[motorcycleId];
    const item = cached && findMaintenanceItem(cached.overview, motorcycleId, ruleId, eventKey);
    if (!cached || !item) return 'missing';
    const request = canonicalCompletionRequest(motorcycleId, item, cached.overview.applicability, cached.overview.motorcycle.revision, cached.overview.motorcycle.currentMileage, {
      operationId: operationId(),
      completionDate: input.completedAt,
      completionMileage: input.completedMileage,
      performedWork: input.work?.trim() || `${item.action}: ${item.item.label}`,
      parts: input.parts,
      notes: input.notes,
      severeUseConditions: conditionsForBike(severeUse[motorcycleId], cached.overview.items),
      workshopQrCredential: input.workshopQrCredential,
    });
    setLastCompletionError(null);
    try {
      await completeMaintenance(motorcycleId, request);
      await refreshOverview(motorcycleId);
      return 'saved';
    } catch (error) {
      const code = maintenanceCompletionErrorCode(error);
      // A workshop QR credential is a bearer secret. Never put a request that
      // contains it into the durable outbox: retrying later would either
      // expose the credential at rest or silently downgrade the association.
      if (request.workshopQrCredential) {
        if (isCurrentIdentity(identity)) setLastCompletionError(code);
        return 'error';
      }
      if (code !== 'offline') {
        const conflictEntry: MaintenanceOutboxEntry = {
          motorcycleId,
          request,
          state: 'conflict',
          attempts: 1,
          lastErrorCode: code,
          lastErrorMessage: errorMessage(error),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        // Online terminal decisions are retained just like replay failures.
        await withMaintenanceOutboxLock(async () => {
          if (!isCurrentIdentity(identity)) return;
          const raw = await AsyncStorage.getItem(outboxKey);
          const entries = raw ? JSON.parse(raw) as MaintenanceOutboxEntry[] : [];
          await persistOutbox(
            entries.some((candidate) => candidate.request.operationId === request.operationId)
              ? entries
              : [...entries, conflictEntry],
            expectedUserId,
            identity.key,
            expectedGeneration,
          );
        });
        if (isCurrentIdentity(identity)) {
          setLastCompletionError(code);
          void refreshOverview(motorcycleId).catch(() => undefined);
        }
        return code === 'duplicate' ? 'duplicate' : code === 'missing' ? 'missing' : code === 'conflict' ? 'conflict' : code === 'unsupported-severe-use' ? 'unsupported' : 'error';
      }
      const entry: MaintenanceOutboxEntry = { motorcycleId, request: stripWorkshopCredential(request), state: 'pending', attempts: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), lastErrorCode: code, lastErrorMessage: errorMessage(error) };
      await withMaintenanceOutboxLock(async () => {
        if (!isCurrentIdentity(identity)) return;
        const raw = await AsyncStorage.getItem(outboxKey);
        const entries = raw ? JSON.parse(raw) as MaintenanceOutboxEntry[] : [];
        if (!entries.some((candidate) => candidate.request.operationId === request.operationId)) await persistOutbox([...entries, entry], expectedUserId, identity.key, expectedGeneration);
      });
      if (isCurrentIdentity(identity)) {
        setOverviews((current) => current[motorcycleId] ? { ...current, [motorcycleId]: { ...current[motorcycleId], stale: true } } : current);
      }
      consumeMaintenanceReplay(replay(identity), () => {
        if (isCurrentIdentity(identity)) setLastCompletionError('durable-save-failed');
      });
      return 'queued';
    }
  }, [outboxKey, overviews, persistOutbox, refreshOverview, replay]);

  const mutateEntry = useCallback(async (
    operationIdValue: string,
    identity: MaintenanceIdentity,
    mutation: (entry: MaintenanceOutboxEntry) => MaintenanceOutboxEntry | null,
  ) => {
    const capturedUserId = identity.userId;
    const capturedGeneration = identity.generation;
    const capturedKey = identity.key;
    try {
      await withMaintenanceOutboxLock(async () => {
        if (!isCurrentIdentity(identity)) return;
        const raw = await AsyncStorage.getItem(capturedKey);
        const entries = raw ? JSON.parse(raw) as MaintenanceOutboxEntry[] : [];
        const next = entries.flatMap((entry) => {
          if (entry.request.operationId !== operationIdValue) return [entry];
          const updated = mutation(entry);
          return updated ? [updated] : [];
        });
        await persistOutbox(next, capturedUserId, capturedKey, capturedGeneration);
      });
    } catch (error) {
      if (isCurrentIdentity(identity)) setLastCompletionError('durable-save-failed');
      throw error;
    }
  }, [persistOutbox]);
  const retryCompletion = useCallback(async (id: string) => {
    const identity = captureIdentity();
    try {
      await mutateEntry(id, identity, (entry) => ({ ...entry, state: 'pending', acknowledgedAt: undefined, updatedAt: new Date().toISOString() }));
      await replay(identity);
    } catch {
      if (isCurrentIdentity(identity)) setLastCompletionError('durable-save-failed');
    }
  }, [mutateEntry, replay]);
  const acknowledgeCompletion = useCallback((id: string) => {
    const identity = captureIdentity();
    return mutateEntry(id, identity, (entry) => ({ ...entry, acknowledgedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })).catch(() => undefined);
  }, [mutateEntry]);
  const discardCompletion = useCallback((id: string) => {
    const identity = captureIdentity();
    return mutateEntry(id, identity, () => null).catch(() => undefined);
  }, [mutateEntry]);
  const setSevereUseConditions = useCallback(async (motorcycleId: string, conditions: string[]) => {
    const identity = captureIdentity();
    const capturedKey = scoped(SEVERE_KEY, identity.userId);
    const normalized = conditionsForBike(conditions, overviews[motorcycleId]?.overview.items ?? []);
    try {
      await withMaintenanceOutboxLock(async () => {
        if (!isCurrentIdentity(identity)) return;
        const raw = await AsyncStorage.getItem(capturedKey);
        const current = raw ? JSON.parse(raw) as Record<string, string[]> : {};
        const next = { ...current, [motorcycleId]: normalized };
        await AsyncStorage.setItem(capturedKey, JSON.stringify(next));
        if (isCurrentIdentity(identity)) setSevereUse(next);
      });
    } catch (error) {
      if (isCurrentIdentity(identity)) setLastCompletionError('durable-save-failed');
      throw error;
    }
  }, [overviews]);

  const schedules = useMemo(() => Object.values(overviews).flatMap(({ overview }) => overview.items.map((item) => itemToSchedule(overview.motorcycle.id, item, overview))), [overviews]);
  const records = useMemo(() => Object.values(overviews).flatMap(({ overview }) => (overview.history ?? []).map((entry) => historyToRecord(overview.motorcycle.id, entry))), [overviews]);
  const value = useMemo<MaintenanceContextValue>(() => ({
    schedules, records, isLoading: !loaded || garageLoading, isOffline, overviews,
    overviewFor: (id) => overviews[id],
    itemFor: (motorcycleId, itemId, eventKey) => overviews[motorcycleId]?.overview.items.find((item) => item.ruleId === itemId && (!eventKey || item.eventKey === eventKey)),
    schedulesFor: (id) => schedules.filter((item) => item.motorcycleId === id),
    recordsFor: (id) => records.filter((item) => item.motorcycleId === id),
    pendingFor: (id) => outbox.filter((entry) => entry.motorcycleId === id && entry.state !== 'conflict').length,
    conflictsFor: (id, ruleId, eventKey) => visibleConflicts(outbox, id, ruleId, eventKey),
    severeUseConditionsFor: (id) => severeUse[id] ?? [],
    setSevereUseConditions,
    refreshOverview, completeItem, completeSchedule: completeItem, retryCompletion, acknowledgeCompletion, discardCompletion, lastCompletionError,
  }), [acknowledgeCompletion, completeItem, discardCompletion, garageLoading, isOffline, lastCompletionError, loaded, outbox, overviews, records, refreshOverview, retryCompletion, schedules, severeUse, setSevereUseConditions]);
  return <MaintenanceContext.Provider value={value}>{children}</MaintenanceContext.Provider>;
}

export function useMaintenance() {
  const value = useContext(MaintenanceContext);
  if (!value) throw new Error('useMaintenance must be used within a MaintenanceProvider');
  return value;
}