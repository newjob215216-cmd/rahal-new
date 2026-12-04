import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  correctMotorcycleHistoryEvent,
  createMotorcycleHistoryEvent,
  getMotorcycleHistory,
  getMotorcycleHistorySummary,
  GetMotorcycleHistoryParams,
  HistoryEventInput,
  HistoryPage,
  HistorySummary,
} from '@workspace/api-client-react';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';
import {
  acceptsHistoryIdentity,
  consumeHistoryReplay,
  createFiltersKey,
  HistoryCacheState,
  HistoryIdentity,
  HistoryOutboxEntry,
  hydrateHistoryOutbox,
  mergeHistoryCache,
  visibleHistoryConflicts,
  withHistoryOutboxLock,
} from '@/lib/historySyncPhase8';
import { useGarage } from './GarageContext';

const CACHE_KEY = '@rahal/history-phase8/v1';
const OUTBOX_KEY = '@rahal/history-phase8-outbox/v1';
const scoped = (base: string, userId: string | null) => userId ? `${base}/${userId}` : base;

type HistoryContextValue = {
  isLoading: boolean;
  isOffline: boolean;
  summaryFor: (motorcycleId: string) => HistorySummary | null;
  pagesFor: (motorcycleId: string) => HistoryPage[];
  outboxFor: (motorcycleId: string) => HistoryOutboxEntry[];
  conflictsFor: (motorcycleId: string, eventId?: string) => HistoryOutboxEntry[];
  loadFirstPage: (motorcycleId: string, filters?: GetMotorcycleHistoryParams) => Promise<void>;
  loadNextPage: (motorcycleId: string) => Promise<void>;
  refreshSummary: (motorcycleId: string) => Promise<void>;
  addEvent: (motorcycleId: string, input: HistoryEventInput) => Promise<'saved' | 'queued' | 'conflict' | 'error'>;
  correctEvent: (motorcycleId: string, eventId: string, input: HistoryEventInput) => Promise<'saved' | 'queued' | 'conflict' | 'error'>;
  retryOutboxItem: (operationId: string) => Promise<void>;
  acknowledgeOutboxItem: (operationId: string) => Promise<void>;
  discardOutboxItem: (operationId: string) => Promise<void>;
  lastError: string | null;
};

const HistoryContext = createContext<HistoryContextValue | null>(null);

function errorStatus(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error ? Number((error as any).status) : undefined;
}

function isNetworkFailure(error: unknown) {
  return errorStatus(error) === undefined &&
    !(error instanceof Error && error.message === 'history-auth-required');
}

export function HistoryProvider({ children }: { children: ReactNode }) {
  const { motorcycles, isLoading: garageLoading } = useGarage();
  const [cache, setCache] = useState<Record<string, HistoryCacheState>>({});
  const [outbox, setOutbox] = useState<HistoryOutboxEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  
  const [syncUserId, setSyncUserId] = useState<string | null>(getSyncUserId());
  const generation = useRef(0);
  const identityRef = useRef<HistoryIdentity>({ userId: getSyncUserId(), generation: 0, key: scoped(OUTBOX_KEY, getSyncUserId()) });
  const cacheRef = useRef<Record<string, HistoryCacheState>>({});
  const activeFilters = useRef<Record<string, GetMotorcycleHistoryParams>>({});
  
  const cacheKey = scoped(CACHE_KEY, syncUserId);
  const outboxKey = scoped(OUTBOX_KEY, syncUserId);

  const captureIdentity = (): HistoryIdentity => ({ ...identityRef.current });
  const isCurrentIdentity = (identity: HistoryIdentity) => acceptsHistoryIdentity(identity, identityRef.current);

  const persistOutbox = useCallback(async (entries: HistoryOutboxEntry[], identity: HistoryIdentity) => {
    if (identity.key !== outboxKey && identity.key !== scoped(OUTBOX_KEY, identity.userId)) return;
    try {
      await AsyncStorage.setItem(identity.key, JSON.stringify(entries));
      if (isCurrentIdentity(identity)) setOutbox(entries);
    } catch (error) {
      if (isCurrentIdentity(identity)) setLastError('durable-save-failed');
      throw error;
    }
  }, [outboxKey]);

  const refreshSummary = useCallback(async (motorcycleId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) {
      setLastError('authentication-required');
      throw new Error('history-auth-required');
    }
    setLastError(null);
    try {
      const summary = await getMotorcycleHistorySummary(motorcycleId);
      if (!isCurrentIdentity(identity)) return;
      const nextCache = mergeHistoryCache(cacheRef.current, motorcycleId, { summary, stale: false });
      await AsyncStorage.setItem(cacheKey, JSON.stringify(nextCache));
      if (isCurrentIdentity(identity)) {
        cacheRef.current = nextCache;
        setCache(nextCache);
        setIsOffline(false);
      }
    } catch (e) {
      if (isCurrentIdentity(identity)) {
        setIsOffline(isNetworkFailure(e));
        setLastError(errorStatus(e) === undefined ? 'offline' : String(errorStatus(e) ?? 'history-unavailable'));
      }
      throw e;
    }
  }, [cacheKey]);

  const loadFirstPage = useCallback(async (motorcycleId: string, filters?: GetMotorcycleHistoryParams) => {
    const identity = captureIdentity();
    if (!identity.userId) {
      setLastError('authentication-required');
      throw new Error('history-auth-required');
    }
    setLastError(null);
    const key = createFiltersKey(filters);
    activeFilters.current[motorcycleId] = filters || {};
    try {
      const page = await getMotorcycleHistory(motorcycleId, { ...filters, cursor: undefined });
      if (!isCurrentIdentity(identity)) return;
      
      const nextCache = mergeHistoryCache(cacheRef.current, motorcycleId, { 
        pages: [page], 
        filtersKey: key, 
        stale: false 
      });
      
      // Only persist to AsyncStorage if it's the default filter view
      if (key === 'default') {
        await AsyncStorage.setItem(cacheKey, JSON.stringify(nextCache));
      }
      
      if (isCurrentIdentity(identity)) {
        cacheRef.current = nextCache;
        setCache(nextCache);
        setIsOffline(false);
      }
    } catch (e) {
      if (isCurrentIdentity(identity)) {
        setIsOffline(isNetworkFailure(e));
        setLastError(errorStatus(e) === undefined ? 'offline' : String(errorStatus(e) ?? 'history-unavailable'));
      }
      throw e;
    }
  }, [cacheKey]);

  const loadNextPage = useCallback(async (motorcycleId: string) => {
    const identity = captureIdentity();
    if (!identity.userId) {
      setLastError('authentication-required');
      throw new Error('history-auth-required');
    }
    setLastError(null);
    
    const state = cacheRef.current[motorcycleId];
    if (!state || !state.pages.length) return;
    
    const lastPage = state.pages[state.pages.length - 1];
    if (!lastPage.nextCursor) return;
    
    const filters = activeFilters.current[motorcycleId] || {};
    try {
      const page = await getMotorcycleHistory(motorcycleId, { ...filters, cursor: lastPage.nextCursor });
      if (!isCurrentIdentity(identity)) return;
      
      const nextPages = [...state.pages, page];
      const nextCache = mergeHistoryCache(cacheRef.current, motorcycleId, { pages: nextPages });
      
      if (state.filtersKey === 'default') {
        await AsyncStorage.setItem(cacheKey, JSON.stringify(nextCache));
      }
      
      if (isCurrentIdentity(identity)) {
        cacheRef.current = nextCache;
        setCache(nextCache);
      }
    } catch (e) {
      if (isCurrentIdentity(identity)) {
        setIsOffline(isNetworkFailure(e));
        setLastError(errorStatus(e) === undefined ? 'offline' : String(errorStatus(e) ?? 'history-unavailable'));
      }
      throw e;
    }
  }, [cacheKey]);

  const replay = useCallback(async (identity: HistoryIdentity) => {
    try {
      await withHistoryOutboxLock(async () => {
        const raw = await AsyncStorage.getItem(identity.key);
        let entries = hydrateHistoryOutbox(raw ? JSON.parse(raw) : []);
        for (const entry of entries) {
          if (!isCurrentIdentity(identity)) return;
          if (entry.state === 'conflict') continue;
          
          const sending: HistoryOutboxEntry = { ...entry, state: 'sending', attempts: entry.attempts + 1, updatedAt: new Date().toISOString() };
          entries = entries.map(e => e.operationId === entry.operationId ? sending : e);
          await AsyncStorage.setItem(identity.key, JSON.stringify(entries));
          if (isCurrentIdentity(identity)) setOutbox(entries);
          
          try {
            if (sending.type === 'create') {
              await createMotorcycleHistoryEvent(sending.motorcycleId, sending.request);
            } else if (sending.type === 'correct' && sending.eventId) {
              await correctMotorcycleHistoryEvent(sending.motorcycleId, sending.eventId, sending.request as any);
            }
            
            entries = entries.filter(e => e.operationId !== sending.operationId);
            await AsyncStorage.setItem(identity.key, JSON.stringify(entries));
            if (isCurrentIdentity(identity)) {
              setOutbox(entries);
              await refreshSummary(sending.motorcycleId).catch(() => {});
              await loadFirstPage(sending.motorcycleId, activeFilters.current[sending.motorcycleId]).catch(() => {});
            }
          } catch (e: any) {
            const status = errorStatus(e);
            const terminal = status !== undefined && status !== 500 && status !== 502 && status !== 503 && status !== 504;
            
            const failed: HistoryOutboxEntry = {
              ...sending,
              state: terminal ? 'conflict' : 'pending',
              lastErrorCode: terminal ? String(status) : 'offline',
              lastErrorMessage: e.message || 'error.unknown',
              updatedAt: new Date().toISOString(),
            };
            
            entries = entries.map(e => e.operationId === sending.operationId ? failed : e);
            await AsyncStorage.setItem(identity.key, JSON.stringify(entries));
            if (isCurrentIdentity(identity)) setOutbox(entries);
            if (!terminal) return; // offline, stop replay
          }
        }
      });
    } catch (error) {
      if (isCurrentIdentity(identity)) setLastError('durable-save-failed');
      throw error;
    }
  }, [refreshSummary, loadFirstPage]);

  const replayRef = useRef(replay);
  replayRef.current = replay;

  const handleMutation = useCallback(async (motorcycleId: string, type: 'create' | 'correct', request: any, eventId?: string) => {
    const identity = captureIdentity();
    setLastError(null);
    try {
      if (type === 'create') {
        await createMotorcycleHistoryEvent(motorcycleId, request);
      } else {
        await correctMotorcycleHistoryEvent(motorcycleId, eventId!, request);
      }
      await refreshSummary(motorcycleId);
      await loadFirstPage(motorcycleId, activeFilters.current[motorcycleId]);
      return 'saved' as const;
    } catch (e: any) {
      const status = errorStatus(e);
      if (status !== undefined) {
        // terminal
        const entry: HistoryOutboxEntry = {
          operationId: request.operationId,
          motorcycleId,
          type,
          request,
          eventId,
          state: 'conflict',
          attempts: 1,
          lastErrorCode: String(status),
          lastErrorMessage: e.message,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        await withHistoryOutboxLock(async () => {
          if (!isCurrentIdentity(identity)) return;
          const raw = await AsyncStorage.getItem(identity.key);
          const entries = raw ? JSON.parse(raw) : [];
          await persistOutbox([...entries, entry], identity);
        });
        if (isCurrentIdentity(identity)) {
          setLastError(String(status));
        }
        return 'conflict' as const;
      }
      
      // offline
      const entry: HistoryOutboxEntry = {
        operationId: request.operationId,
        motorcycleId,
        type,
        request,
        eventId,
        state: 'pending',
        attempts: 0,
        lastErrorCode: 'offline',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await withHistoryOutboxLock(async () => {
        if (!isCurrentIdentity(identity)) return;
        const raw = await AsyncStorage.getItem(identity.key);
        const entries = raw ? JSON.parse(raw) : [];
        await persistOutbox([...entries, entry], identity);
      });
      
      if (isCurrentIdentity(identity)) {
        setCache(curr => curr[motorcycleId] ? { ...curr, [motorcycleId]: { ...curr[motorcycleId], stale: true } } : curr);
      }
      
      consumeHistoryReplay(replayRef.current(identity), () => {
        if (isCurrentIdentity(identity)) setLastError('durable-save-failed');
      });
      return 'queued' as const;
    }
  }, [persistOutbox, refreshSummary, loadFirstPage]);

  const addEvent = useCallback((motorcycleId: string, input: HistoryEventInput) => {
    return handleMutation(motorcycleId, 'create', input);
  }, [handleMutation]);

  const correctEvent = useCallback((motorcycleId: string, eventId: string, input: any) => {
    return handleMutation(motorcycleId, 'correct', input, eventId);
  }, [handleMutation]);

  const mutateOutbox = useCallback(async (operationId: string, identity: HistoryIdentity, mutation: (entry: HistoryOutboxEntry) => HistoryOutboxEntry | null) => {
    try {
      await withHistoryOutboxLock(async () => {
        if (!isCurrentIdentity(identity)) return;
        const raw = await AsyncStorage.getItem(identity.key);
        const entries = raw ? JSON.parse(raw) : [];
        const next = entries.flatMap((e: HistoryOutboxEntry) => {
          if (e.operationId !== operationId) return [e];
          const m = mutation(e);
          return m ? [m] : [];
        });
        await persistOutbox(next, identity);
      });
    } catch (e) {
      if (isCurrentIdentity(identity)) setLastError('durable-save-failed');
    }
  }, [persistOutbox]);

  const retryOutboxItem = useCallback(async (opId: string) => {
    const identity = captureIdentity();
    await mutateOutbox(opId, identity, e => ({ ...e, state: 'pending', acknowledgedAt: undefined, updatedAt: new Date().toISOString() }));
    await replayRef.current(identity);
  }, [mutateOutbox]);

  const acknowledgeOutboxItem = useCallback(async (opId: string) => {
    await mutateOutbox(opId, captureIdentity(), e => ({ ...e, acknowledgedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }));
  }, [mutateOutbox]);

  const discardOutboxItem = useCallback(async (opId: string) => {
    await mutateOutbox(opId, captureIdentity(), () => null);
  }, [mutateOutbox]);

  const switchAccount = useCallback((nextUserId: string | null) => {
    generation.current += 1;
    identityRef.current = { userId: nextUserId, generation: generation.current, key: scoped(OUTBOX_KEY, nextUserId) };
    cacheRef.current = {};
    activeFilters.current = {};
    setSyncUserId(nextUserId);
    setCache({});
    setOutbox([]);
    setLastError(null);
    setIsOffline(false);
    setLoaded(false);
  }, []);

  useEffect(() => subscribeSyncUserId(switchAccount), [switchAccount]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        const id = captureIdentity();
        consumeHistoryReplay(replayRef.current(id), () => {
          if (isCurrentIdentity(id)) setLastError('durable-save-failed');
        });
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const id = captureIdentity();
    let active = true;
    if (!id.userId) {
      cacheRef.current = {};
      setCache({});
      setOutbox([]);
      setLoaded(true);
      return;
    }
    setLoaded(false);
    
    Promise.all([
      AsyncStorage.getItem(cacheKey),
      AsyncStorage.getItem(outboxKey)
    ]).then(async ([cacheRaw, outboxRaw]) => {
      if (!active || !isCurrentIdentity(id)) return;
      
      const cached = cacheRaw ? JSON.parse(cacheRaw) : {};
      const hydratedCache = Object.fromEntries(Object.entries(cached).map(([k, v]: [string, any]) => [k, { ...v, stale: true }]));
      cacheRef.current = hydratedCache;
      setCache(hydratedCache);
      
      const entries = hydrateHistoryOutbox(outboxRaw ? JSON.parse(outboxRaw) : []);
      if (outboxRaw) await AsyncStorage.setItem(outboxKey, JSON.stringify(entries));
      if (!active || !isCurrentIdentity(id)) return;
      setOutbox(entries);
      setLoaded(true);
      
      if (entries.some(e => e.state !== 'conflict')) {
        consumeHistoryReplay(replayRef.current(id), () => {
          if (isCurrentIdentity(id)) setLastError('durable-save-failed');
        });
      }
    }).catch(() => {
      if (isCurrentIdentity(id)) {
        setLastError('durable-save-failed');
        setLoaded(true);
      }
    });
    
    return () => { active = false; };
  }, [cacheKey, outboxKey, syncUserId]);

  const value = useMemo<HistoryContextValue>(() => ({
    isLoading: !loaded || garageLoading,
    isOffline,
    summaryFor: (id) => cache[id]?.summary ?? null,
    pagesFor: (id) => cache[id]?.pages ?? [],
    outboxFor: (id) => outbox.filter(e => e.motorcycleId === id && e.state !== 'conflict'),
    conflictsFor: (id, eventId) => visibleHistoryConflicts(outbox, id, eventId),
    loadFirstPage,
    loadNextPage,
    refreshSummary,
    addEvent,
    correctEvent,
    retryOutboxItem,
    acknowledgeOutboxItem,
    discardOutboxItem,
    lastError,
  }), [cache, outbox, loaded, garageLoading, isOffline, loadFirstPage, loadNextPage, refreshSummary, addEvent, correctEvent, retryOutboxItem, acknowledgeOutboxItem, discardOutboxItem, lastError]);

  return <HistoryContext.Provider value={value}>{children}</HistoryContext.Provider>;
}

export function useHistory() {
  const value = useContext(HistoryContext);
  if (!value) throw new Error('useHistory must be used within HistoryProvider');
  return value;
}
