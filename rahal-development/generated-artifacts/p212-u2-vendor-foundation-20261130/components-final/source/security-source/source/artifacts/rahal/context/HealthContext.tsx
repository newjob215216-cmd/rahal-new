import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  getMotorcycleHealth,
  recalculateMotorcycleHealth,
  getMotorcycleHealthHistory,
  type HealthSnapshot,
} from '@workspace/api-client-react';
import { useGarage } from '@/context/GarageContext';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';
import { HEALTH_CACHE_KEY, healthCacheKey, healthCacheEpoch, subscribeHealthCacheCleanup, withHealthCacheLock } from '@/lib/healthCacheLifecycle';
import { beginHealthRequest, acceptsHealthRequest, invalidateHealthResource, admitHealthResource, healthResourceState, subscribeHealthResourceInvalidation, cancelHealthResourceWork } from '@/lib/healthCacheLifecycle';
import { captureHealthResources, healthHydrationUnchanged, healthCacheEntryReadable, setHealthCacheWriteUnsettled } from '@/lib/healthCacheLifecycle';
import {
  buildHealthParams,
  acceptsHealthIdentity,
  hydrateHealthCache,
  mergeHealthCache,
  shouldRefreshHealth,
  type HealthCacheState,
  type HealthIdentity,
} from '@/lib/healthPhase9';

type HealthContextValue = {
  presentationIdentity: string;
  releaseResource: (id: string) => void;
  isLoading: boolean;
  isOffline: boolean;
  snapshots: Record<string, HealthCacheState>;
  snapshotFor: (motorcycleId: string) => HealthCacheState | undefined;
  refreshSnapshot: (motorcycleId: string) => Promise<void>;
  recalculateHealth: (motorcycleId: string) => Promise<'saved' | 'offline' | 'error'>;
  loadHistory: (motorcycleId: string) => Promise<HealthSnapshot[]>;
  lastError: string | null;
};

// Discard local reads produced before saved-configuration resolution. Persisted
// historical server snapshots and the V9 calculation version are unchanged.
const CACHE_KEY = HEALTH_CACHE_KEY;
const scoped = (base: string, userId: string | null) => userId ? `${base}/${userId}` : base;

const HealthContext = createContext<HealthContextValue | null>(null);

function errorStatus(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error ? Number((error as any).status) : undefined;
}

function validateSnapshot(snapshot: HealthSnapshot, motorcycleId: string) {
  if (!snapshot || snapshot.motorcycleId !== motorcycleId ||
      !Array.isArray(snapshot.categories) || !Array.isArray(snapshot.warnings) ||
      !Array.isArray(snapshot.missingEvidence) || typeof snapshot.calculatedAt !== 'string' ||
      typeof snapshot.calculationVersion !== 'string') {
    throw new Error('Invalid Health response');
  }
}

function readableCache(account: string, saved: Record<string, HealthCacheState>) {
  return Object.fromEntries(Object.entries(saved).filter(([id]) => healthCacheEntryReadable(account, id)));
}

export function HealthProvider({ children }: { children: ReactNode }) {
  const { motorcycles, isLoading: garageLoading } = useGarage();
  const [snapshots, setSnapshots] = useState<Record<string, HealthCacheState>>({});
  const [loaded, setLoaded] = useState(false);
  const [syncUserId, setSyncUserId] = useState<string | null>(getSyncUserId());
  const [isOffline, setIsOffline] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  
  const generation = useRef(0);
  const identityRef = useRef<HealthIdentity>({ userId: getSyncUserId(), generation: 0 });
  const cacheRef = useRef<Record<string, HealthCacheState>>({});

  const cacheKey = scoped(CACHE_KEY, syncUserId);

  const captureIdentity = () => ({ ...identityRef.current, cleanupEpoch: healthCacheEpoch(identityRef.current.userId) });
  const isCurrentIdentity = (identity: ReturnType<typeof captureIdentity>) =>
    acceptsHealthIdentity(identityRef.current, identity) &&
    healthCacheEpoch(identity.userId) === identity.cleanupEpoch;

  const withCacheLock = withHealthCacheLock;

  // Must run inside the account cache lock. Preserve prior permitted cells,
  // and repair an obsolete issued write before another reader/writer enters.
  const persistCell = async (account: string, motorcycleId: string, next: HealthCacheState, current: () => boolean) => {
    if (!current()) return false;
    const key = healthCacheKey(account);
    const raw = await AsyncStorage.getItem(key);
    if (!current()) return false;
    const saved = readableCache(account, raw ? JSON.parse(raw) : {});
    const merged = mergeHealthCache(saved, motorcycleId, next);
    setHealthCacheWriteUnsettled(account, motorcycleId, true);
    const repair = async () => {
      // The prior cell was read before marking this write unsettled. It can be
      // restored as last-known information, but never across known withholding.
      const prior = { ...readableCache(account, saved) };
      if (!healthResourceState(account, motorcycleId).withheld && saved[motorcycleId]) {
        prior[motorcycleId] = saved[motorcycleId];
      }
      await AsyncStorage.setItem(key, JSON.stringify(prior));
      setHealthCacheWriteUnsettled(account, motorcycleId, false);
    };
    try {
      await AsyncStorage.setItem(key, JSON.stringify(merged));
    } catch (error) {
      // A failed write may have changed storage. Failed repair leaves the
      // process-local read barrier in place; do not claim durable cleanup.
      try { await repair(); } catch { /* retained unsettled barrier */ }
      throw error;
    }
    if (!current()) {
      await repair();
      return false;
    }
    setHealthCacheWriteUnsettled(account, motorcycleId, false);
    return true;
  };

  const publishCell = (motorcycleId: string, next: HealthCacheState) => {
    cacheRef.current = { ...cacheRef.current, [motorcycleId]: next };
    setSnapshots(curr => ({ ...curr, [motorcycleId]: next }));
  };

  const refreshSnapshot = useCallback(async (motorcycleId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) return;
    const work = beginHealthRequest(identity.userId, motorcycleId, 'latest');
    const current = () => isCurrentIdentity(identity) && acceptsHealthRequest(work);
    setLastError(null);
    
    try {
      const params = buildHealthParams(motorcycles.find(m => m.id === motorcycleId));
      const snapshot = await getMotorcycleHealth(motorcycleId, params);
      if (!current()) return;
      validateSnapshot(snapshot, motorcycleId);
      
      const next: HealthCacheState = { snapshot, cachedAt: new Date().toISOString(), stale: false };
      
      await withCacheLock(identity.userId, async () => {
        if (await persistCell(identity.userId!, motorcycleId, next, current) && current()) {
          admitHealthResource(work);
          publishCell(motorcycleId, next);
          setIsOffline(false);
        }
      });
    } catch (error) {
      if (isCurrentIdentity(identity) && acceptsHealthRequest(work, false) && [401, 403, 423].includes(errorStatus(error) ?? 0)) {
        invalidateHealthResource(identity.userId, motorcycleId);
        setIsOffline(false);
        setLastError(String(errorStatus(error)));
        throw error;
      }
      if (!current()) return;
      if (current()) {
        const status = errorStatus(error);
        if (status === 404 || status === 409) {
          if (status === 409) setLastError('409');
          const next: HealthCacheState = { snapshot: null, cachedAt: new Date().toISOString(), stale: false };
          await withCacheLock(identity.userId, async () => {
            if (await persistCell(identity.userId!, motorcycleId, next, current) && current()) {
              publishCell(motorcycleId, next);
              setIsOffline(false);
            }
          });
          return;
        }
        setIsOffline(status === undefined);
        setLastError(status === undefined ? 'offline' : String(status ?? 'health-unavailable'));
        setSnapshots((curr) => curr[motorcycleId] ? { ...curr, [motorcycleId]: { ...curr[motorcycleId], stale: true } } : curr);
      }
      throw error;
    }
  }, [cacheKey, withCacheLock, motorcycles]);

  const recalculateHealth = useCallback(async (motorcycleId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) return 'offline';
    const work = beginHealthRequest(identity.userId, motorcycleId, 'latest');
    const current = () => isCurrentIdentity(identity) && acceptsHealthRequest(work);
    setLastError(null);
    try {
      const params = buildHealthParams(motorcycles.find(m => m.id === motorcycleId));
      const snapshot = await recalculateMotorcycleHealth(motorcycleId, params);
      if (!current()) return 'error';
      validateSnapshot(snapshot, motorcycleId);
      
      const next: HealthCacheState = { snapshot, cachedAt: new Date().toISOString(), stale: false };
      await withCacheLock(identity.userId, async () => {
        if (await persistCell(identity.userId!, motorcycleId, next, current) && current()) {
          admitHealthResource(work);
          publishCell(motorcycleId, next);
          setIsOffline(false);
        }
      });
      return current() ? 'saved' : 'error';
    } catch (error) {
      const status = errorStatus(error);
      if (isCurrentIdentity(identity) && acceptsHealthRequest(work, false) && [401, 403, 423].includes(status ?? 0)) {
        invalidateHealthResource(identity.userId, motorcycleId);
        setIsOffline(false);
        setLastError(String(status));
        return 'error';
      }
      if (current()) {
        if (status === undefined) {
          setIsOffline(true);
          return 'offline';
        }
        setLastError(String(status));
      }
      return 'error';
    }
  }, [cacheKey, withCacheLock, motorcycles]);

  const loadHistory = useCallback(async (motorcycleId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) return [];
    const work = beginHealthRequest(identity.userId, motorcycleId, 'history');
    setLastError(null);
    try {
      // A current Garage tuple cannot supply an older snapshot's context.
      const history = await getMotorcycleHealthHistory(motorcycleId);
      if (!isCurrentIdentity(identity) || !acceptsHealthRequest(work) || healthResourceState(identity.userId, motorcycleId).withheld) return [];
      if (!Array.isArray(history?.snapshots)) throw new Error('Invalid Health history response');
      for (const snapshot of history.snapshots) validateSnapshot(snapshot, motorcycleId);
      setIsOffline(false);
      return history.snapshots;
    } catch (error) {
      if (isCurrentIdentity(identity) && acceptsHealthRequest(work, false) && [401, 403, 423].includes(errorStatus(error) ?? 0)) {
        invalidateHealthResource(identity.userId, motorcycleId);
        setIsOffline(false);
        setLastError(String(errorStatus(error)));
      }
      if (!isCurrentIdentity(identity) || !acceptsHealthRequest(work)) return [];
      if (isCurrentIdentity(identity)) {
        setIsOffline(errorStatus(error) === undefined);
        setLastError(errorStatus(error) === undefined ? 'offline' : String(errorStatus(error) ?? 'health-history-unavailable'));
      }
      throw error;
    }
  }, []);

  const switchAccount = useCallback((nextUserId: string | null) => {
    generation.current += 1;
    identityRef.current = { userId: nextUserId, generation: generation.current };
    cacheRef.current = {};
    setSyncUserId(nextUserId);
    setSnapshots({});
    setLastError(null);
    setIsOffline(false);
    setLoaded(false);
  }, []);

  useEffect(() => subscribeSyncUserId(switchAccount), [switchAccount]);
  useEffect(() => subscribeHealthResourceInvalidation((account, id) => {
    if (identityRef.current.userId !== account) return;
    const identity = captureIdentity();
    const invalidated = healthResourceState(account, id);
    const blocked: HealthCacheState = { snapshot: null, cachedAt: '', stale: false };
    cacheRef.current = { ...cacheRef.current, [id]: blocked };
    setSnapshots(curr => ({ ...curr, [id]: blocked }));
    // Drain behind already-issued writes. Failure never releases withheld UI.
    void withHealthCacheLock(account, async () => {
      const raw = await AsyncStorage.getItem(healthCacheKey(account));
      const saved = raw ? JSON.parse(raw) : {};
      delete saved[id];
      await AsyncStorage.setItem(healthCacheKey(account), JSON.stringify(saved));
    }).catch(() => {
      const now = healthResourceState(account, id);
      if (isCurrentIdentity(identity) && now.epoch === invalidated.epoch &&
          now.latest === invalidated.latest && now.history === invalidated.history) {
        setLastError('durable-save-failed');
      }
    });
  }), []);
  useEffect(() => subscribeHealthCacheCleanup((accountId) => {
    if (identityRef.current.userId !== accountId) return;
    switchAccount(accountId);
    setLoaded(true);
  }), [switchAccount]);

  useEffect(() => {
    const id = captureIdentity();
    let active = true;
    if (!id.userId) {
      cacheRef.current = {};
      setSnapshots({});
      setLoaded(true);
      return;
    }
    setLoaded(false);
    const hydrationStart = captureHealthResources(id.userId);
    
    withHealthCacheLock(id.userId, () => AsyncStorage.getItem(healthCacheKey(id.userId!))).then(async (cacheRaw) => {
      if (!active || !isCurrentIdentity(id)) return;
      const cached = cacheRaw ? JSON.parse(cacheRaw) : {};
      const hydratedCache = hydrateHealthCache(cached);
      for (const key of Object.keys(hydratedCache)) {
        if (!healthHydrationUnchanged(id.userId!, key, hydrationStart)) delete hydratedCache[key];
        else if (hydratedCache[key].snapshot) {
          try { validateSnapshot(hydratedCache[key].snapshot!, key); }
          catch { delete hydratedCache[key]; }
        }
      }
      cacheRef.current = { ...hydratedCache, ...cacheRef.current };
      setSnapshots(cacheRef.current);
      setLoaded(true);
    }).catch(() => {
      if (active && isCurrentIdentity(id)) {
        setLastError('durable-save-failed');
        setLoaded(true);
      }
    });
    
    return () => { active = false; };
  }, [cacheKey, syncUserId]);

  const value = useMemo<HealthContextValue>(() => ({
    presentationIdentity: `${syncUserId ?? ''}/${generation.current}`,
    releaseResource: (id) => { if (syncUserId) cancelHealthResourceWork(syncUserId, id); },
    isLoading: !loaded || garageLoading,
    isOffline,
    snapshots,
    snapshotFor: (id) => syncUserId && healthResourceState(syncUserId, id).withheld
      ? { snapshot: null, cachedAt: '', stale: false } : snapshots[id],
    refreshSnapshot,
    recalculateHealth,
    loadHistory,
    lastError,
  }), [syncUserId, loaded, garageLoading, isOffline, snapshots, refreshSnapshot, recalculateHealth, loadHistory, lastError]);

  return <HealthContext.Provider value={value}>{children}</HealthContext.Provider>;
}

export function useHealth() {
  const value = useContext(HealthContext);
  if (!value) throw new Error('useHealth must be used within HealthProvider');
  return value;
}
