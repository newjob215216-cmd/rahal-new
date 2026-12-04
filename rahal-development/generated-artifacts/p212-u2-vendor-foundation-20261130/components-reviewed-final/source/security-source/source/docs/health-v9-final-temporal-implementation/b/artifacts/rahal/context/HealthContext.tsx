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
import {
  buildHealthParams,
  acceptsHealthIdentity,
  assertCurrentHealthEvaluation,
  assertStoredHealthHistory,
  hydrateHealthCache,
  mergeHealthCache,
  shouldRefreshHealth,
  type HealthCacheState,
  type HealthIdentity,
} from '@/lib/healthPhase9';

type HealthContextValue = {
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

  const refreshSnapshot = useCallback(async (motorcycleId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) return;
    setLastError(null);
    
    try {
      const params = buildHealthParams(motorcycles.find(m => m.id === motorcycleId));
      const snapshot = await getMotorcycleHealth(motorcycleId, params);
      if (!isCurrentIdentity(identity)) return;
      assertCurrentHealthEvaluation(snapshot,motorcycleId);
      
      const next: HealthCacheState = { snapshot, cachedAt: new Date().toISOString(), stale: false };
      
      await withCacheLock(identity.userId, async () => {
        if (!isCurrentIdentity(identity)) return;
        const key = healthCacheKey(identity.userId!);
        const raw = await AsyncStorage.getItem(key);
        if (!isCurrentIdentity(identity)) return;
        const saved = raw ? JSON.parse(raw) : {};
        const merged = mergeHealthCache(saved, motorcycleId, next);
        
        await AsyncStorage.setItem(key, JSON.stringify(merged));
        
        if (isCurrentIdentity(identity)) {
          cacheRef.current = merged;
          setSnapshots(merged);
          setIsOffline(false);
        }
      });
    } catch (error) {
      if (isCurrentIdentity(identity)) {
        const status = errorStatus(error);
        if (status === 404 || status === 409) {
          if (status === 409) setLastError('409');
          const next: HealthCacheState = { snapshot: null, cachedAt: new Date().toISOString(), stale: false };
          await withCacheLock(identity.userId, async () => {
            if (!isCurrentIdentity(identity)) return;
            const key = healthCacheKey(identity.userId!);
            const raw = await AsyncStorage.getItem(key);
            if (!isCurrentIdentity(identity)) return;
            const saved = raw ? JSON.parse(raw) : {};
            const merged = mergeHealthCache(saved, motorcycleId, next);
            await AsyncStorage.setItem(key, JSON.stringify(merged));
            if (isCurrentIdentity(identity)) {
              cacheRef.current = merged;
              setSnapshots(merged);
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
  }, [cacheKey, withCacheLock]);

  const recalculateHealth = useCallback(async (motorcycleId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) return 'offline';
    setLastError(null);
    try {
      const params = buildHealthParams(motorcycles.find(m => m.id === motorcycleId));
      const snapshot = await recalculateMotorcycleHealth(motorcycleId, params);
      if (!isCurrentIdentity(identity)) return 'saved';
      assertCurrentHealthEvaluation(snapshot,motorcycleId);
      
      const next: HealthCacheState = { snapshot, cachedAt: new Date().toISOString(), stale: false };
      await withCacheLock(identity.userId, async () => {
        if (!isCurrentIdentity(identity)) return;
        const key = healthCacheKey(identity.userId!);
        const raw = await AsyncStorage.getItem(key);
        if (!isCurrentIdentity(identity)) return;
        const saved = raw ? JSON.parse(raw) : {};
        const merged = mergeHealthCache(saved, motorcycleId, next);
        await AsyncStorage.setItem(key, JSON.stringify(merged));
        if (isCurrentIdentity(identity)) {
          cacheRef.current = merged;
          setSnapshots(merged);
          setIsOffline(false);
        }
      });
      return 'saved';
    } catch (error) {
      const status = errorStatus(error);
      if (isCurrentIdentity(identity)) {
        if (status === undefined) {
          setIsOffline(true);
          return 'offline';
        }
        setLastError(String(status));
      }
      return 'error';
    }
  }, [cacheKey, withCacheLock]);

  const loadHistory = useCallback(async (motorcycleId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) return [];
    setLastError(null);
    try {
      // A current Garage tuple cannot supply an older snapshot's context.
      const history = await getMotorcycleHealthHistory(motorcycleId);
      if (!isCurrentIdentity(identity)) return [];
      assertStoredHealthHistory(history.snapshots,motorcycleId);
      setIsOffline(false);
      return history.snapshots;
    } catch (error) {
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
    
    withHealthCacheLock(id.userId, () => AsyncStorage.getItem(healthCacheKey(id.userId!))).then(async (cacheRaw) => {
      if (!active || !isCurrentIdentity(id)) return;
      const cached = cacheRaw ? JSON.parse(cacheRaw) : {};
      const hydratedCache = hydrateHealthCache(cached);
      cacheRef.current = hydratedCache;
      setSnapshots(hydratedCache);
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
    isLoading: !loaded || garageLoading,
    isOffline,
    snapshots,
    snapshotFor: (id) => snapshots[id],
    refreshSnapshot,
    recalculateHealth,
    loadHistory,
    lastError,
  }), [loaded, garageLoading, isOffline, snapshots, refreshSnapshot, recalculateHealth, loadHistory, lastError]);

  return <HealthContext.Provider value={value}>{children}</HealthContext.Provider>;
}

export function useHealth() {
  const value = useContext(HealthContext);
  if (!value) throw new Error('useHealth must be used within HealthProvider');
  return value;
}
