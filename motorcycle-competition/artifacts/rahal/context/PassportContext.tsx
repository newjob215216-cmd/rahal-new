import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  getMotorcyclePassportPreview,
  listMotorcyclePassportShares,
  createMotorcyclePassportShare,
  updateMotorcyclePassportShare,
  revokeMotorcyclePassportShare,
  Passport,
  PassportShareMetadata,
  PassportShareCreateRequest,
  PassportSharePatchRequest,
  PassportShareSettings,
  PassportShareIssued
} from '@workspace/api-client-react';
import { useGarage } from '@/context/GarageContext';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';

import {
  acceptsPassportIdentity,
  sanitizeShareTokens,
  validateShareExpiration,
  PassportCacheState,
  applyPassportIdentityGuard
} from '@/lib/passportPhase10';

type PassportContextValue = {
  isLoading: boolean;
  isOffline: boolean;
  stateFor: (motorcycleId: string) => PassportCacheState | undefined;
  refresh: (motorcycleId: string) => Promise<void>;
  createShare: (motorcycleId: string, request: PassportShareCreateRequest) => Promise<PassportShareIssued>;
  updateShare: (motorcycleId: string, shareId: string, patch: PassportSharePatchRequest) => Promise<void>;
  revokeShare: (motorcycleId: string, shareId: string) => Promise<void>;
  lastError: string | null;
};

const CACHE_KEY = '@rahal/passport-phase10/v1';
const scoped = (base: string, userId: string | null) => userId ? `${base}/${userId}` : base;

const PassportContext = createContext<PassportContextValue | null>(null);

function errorStatus(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error ? Number((error as any).status) : undefined;
}

export function PassportProvider({ children }: { children: ReactNode }) {
  const { motorcycles, isLoading: garageLoading } = useGarage();
  const [cache, setCache] = useState<Record<string, PassportCacheState>>({});
  const [loaded, setLoaded] = useState(false);
  const [syncUserId, setSyncUserId] = useState<string | null>(getSyncUserId());
  const [isOffline, setIsOffline] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  
  const generation = useRef(0);
  const identityRef = useRef({ userId: getSyncUserId(), generation: 0 });
  const cacheRef = useRef<Record<string, PassportCacheState>>({});
  const cacheMutex = useRef(Promise.resolve());

  const cacheKey = scoped(CACHE_KEY, syncUserId);

  const captureIdentity = () => ({ ...identityRef.current });
  const isCurrentIdentity = (identity: { userId: string | null, generation: number }) => 
    acceptsPassportIdentity(identityRef.current, identity);

  const withCacheLock = useCallback(<T,>(work: () => Promise<T>) => {
    const next = cacheMutex.current.then(work, work);
    cacheMutex.current = next.then(() => undefined, () => undefined);
    return next;
  }, []);

  const refresh = useCallback(async (motorcycleId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) return;
    setLastError(null);
    
    try {
      const [preview, shares] = await Promise.all([
        getMotorcyclePassportPreview(motorcycleId),
        listMotorcyclePassportShares(motorcycleId)
      ]);
      if (!isCurrentIdentity(identity)) return;
      
      const next: PassportCacheState = { preview, shares, cachedAt: new Date().toISOString(), stale: false };
      
      await withCacheLock(async () => {
        if (!isCurrentIdentity(identity)) return;
        const raw = await AsyncStorage.getItem(cacheKey);
        const saved = raw ? JSON.parse(raw) : {};
        // sanitize tokens from shares before saving to durable storage
        const sanitizedShares = sanitizeShareTokens(shares);
        const savedState = { ...next, shares: sanitizedShares };
        const merged = { ...saved, [motorcycleId]: savedState };
        
        await AsyncStorage.setItem(cacheKey, JSON.stringify(merged));
        
        if (isCurrentIdentity(identity)) {
          cacheRef.current = merged;
          // Keep token in memory for newly fetched shares (if any, though list usually doesn't return token)
          setCache(curr => ({ ...curr, [motorcycleId]: next }));
          setIsOffline(false);
        }
      });
    } catch (error) {
      if (isCurrentIdentity(identity)) {
        const status = errorStatus(error);
        if (status === 404) {
          const next: PassportCacheState = { preview: null, shares: [], cachedAt: new Date().toISOString(), stale: false };
          await withCacheLock(async () => {
            const raw = await AsyncStorage.getItem(cacheKey);
            const saved = raw ? JSON.parse(raw) : {};
            const merged = { ...saved, [motorcycleId]: next };
            await AsyncStorage.setItem(cacheKey, JSON.stringify(merged));
            if (isCurrentIdentity(identity)) {
              cacheRef.current = merged;
              setCache(merged);
              setIsOffline(false);
            }
          });
          return;
        }
        setIsOffline(status === undefined);
        setLastError(status === undefined ? 'offline' : String(status ?? 'passport-unavailable'));
        setCache((curr) => curr[motorcycleId] ? { ...curr, [motorcycleId]: { ...curr[motorcycleId], stale: true } } : curr);
      }
      throw error;
    }
  }, [cacheKey, withCacheLock]);

  const createShare = useCallback(async (motorcycleId: string, request: PassportShareCreateRequest) => {
    const identity = captureIdentity();
    if (!identity.userId) throw new Error('Not signed in');
    setLastError(null);
    try {
      const issuedRaw = await createMotorcyclePassportShare(motorcycleId, request);
      const guarded = applyPassportIdentityGuard(issuedRaw, captureIdentity(), identity);
      const { token: _legacyCredential, ...issued } = guarded;
      await refresh(motorcycleId);
      return issued;
    } catch (error) {
      const status = errorStatus(error);
      if (isCurrentIdentity(identity)) {
        if (status === undefined) setIsOffline(true);
        else setLastError(String(status));
      }
      throw error;
    }
  }, [refresh]);

  const updateShare = useCallback(async (motorcycleId: string, shareId: string, patch: PassportSharePatchRequest) => {
    const identity = captureIdentity();
    if (!identity.userId) throw new Error('Not signed in');
    setLastError(null);
    try {
      await updateMotorcyclePassportShare(motorcycleId, shareId, patch);
      if (!isCurrentIdentity(identity)) return;
      await refresh(motorcycleId);
    } catch (error) {
      const status = errorStatus(error);
      if (isCurrentIdentity(identity)) {
        if (status === undefined) setIsOffline(true);
        else setLastError(String(status));
      }
      throw error;
    }
  }, [refresh]);

  const revokeShare = useCallback(async (motorcycleId: string, shareId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) throw new Error('Not signed in');
    setLastError(null);
    try {
      await revokeMotorcyclePassportShare(motorcycleId, shareId);
      if (!isCurrentIdentity(identity)) return;
      await refresh(motorcycleId);
    } catch (error) {
      const status = errorStatus(error);
      if (isCurrentIdentity(identity)) {
        if (status === undefined) setIsOffline(true);
        else setLastError(String(status));
      }
      throw error;
    }
  }, [refresh]);

  const switchAccount = useCallback((nextUserId: string | null) => {
    generation.current += 1;
    identityRef.current = { userId: nextUserId, generation: generation.current };
    cacheRef.current = {};
    setSyncUserId(nextUserId);
    setCache({});
    setLastError(null);
    setIsOffline(false);
    setLoaded(false);
  }, []);

  useEffect(() => subscribeSyncUserId(switchAccount), [switchAccount]);

  useEffect(() => {
    const id = captureIdentity();
    let active = true;
    if (!id.userId) {
      cacheRef.current = {};
      setCache({});
      setLoaded(true);
      return;
    }
    setLoaded(false);
    
    AsyncStorage.getItem(cacheKey).then(async (cacheRaw) => {
      if (!active || !isCurrentIdentity(id)) return;
      const cached = cacheRaw ? JSON.parse(cacheRaw) : {};
      // Ensure all loaded caches from storage have token removed
      const sanitized = Object.fromEntries(Object.entries(cached).map(([k, v]: [string, any]) => {
        return [k, { ...v, stale: true, shares: sanitizeShareTokens(v.shares || []) }];
      }));
      cacheRef.current = sanitized;
      setCache(sanitized);
      setLoaded(true);
    }).catch(() => {
      if (isCurrentIdentity(id)) {
        setLastError('durable-save-failed');
        setLoaded(true);
      }
    });
    
    return () => { active = false; };
  }, [cacheKey, syncUserId]);

  const value = useMemo<PassportContextValue>(() => ({
    isLoading: !loaded || garageLoading,
    isOffline,
    stateFor: (id) => cache[id],
    refresh,
    createShare,
    updateShare,
    revokeShare,
    lastError,
  }), [loaded, garageLoading, isOffline, cache, refresh, createShare, updateShare, revokeShare, lastError]);

  return <PassportContext.Provider value={value}>{children}</PassportContext.Provider>;
}

export function usePassport() {
  const value = useContext(PassportContext);
  if (!value) throw new Error('usePassport must be used within PassportProvider');
  return value;
}
