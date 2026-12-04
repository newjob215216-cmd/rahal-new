import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  activateMotorcycleSaleListing,
  archiveMotorcycleSaleListing,
  createMotorcycleSaleListing,
  getOwnMotorcycleSaleListing,
  markMotorcycleSaleListingSold,
  updateMotorcycleSaleListing,
  updateMotorcycleSaleListingPrivacy,
  SaleListing,
  SaleListingCreateRequest,
  SaleListingOperationRequest,
  SaleListingUpdateRequest,
} from '@workspace/api-client-react';
import { useGarage } from '@/context/GarageContext';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';
import {
  buildSaleMutation,
  guardedSaleResult,
  isSaleConflict,
  isSaleOffline,
  saleOperation,
  sanitizeSaleCache,
  stripSaleCredential,
  SaleListingSafe,
  SaleDraftInput,
} from '@/lib/salePhase11';

type SaleContextValue = {
  identityKey: string;
  isLoading: boolean;
  isOffline: boolean;
  stateFor: (motorcycleId: string) => SaleListingSafe | null | undefined;
  refresh: (motorcycleId: string) => Promise<void>;
  create: (motorcycleId: string, input: SaleDraftInput | SaleListingCreateRequest) => Promise<SaleListing>;
  update: (motorcycleId: string, listingId: string, input: SaleDraftInput | SaleListingUpdateRequest) => Promise<void>;
  updatePrivacy: (motorcycleId: string, listingId: string, input: SaleDraftInput | SaleListingUpdateRequest) => Promise<void>;
  activate: (motorcycleId: string, listingId: string) => Promise<void>;
  archive: (motorcycleId: string, listingId: string) => Promise<void>;
  markSold: (motorcycleId: string, listingId: string) => Promise<void>;
  lastError: string | null;
};

const CACHE_KEY = '@rahal/sale-phase11/v1';
const scoped = (base: string, userId: string | null) => userId ? `${base}/${userId}` : base;
const SaleContext = createContext<SaleContextValue | null>(null);

function operationId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
function statusOf(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error ? Number((error as { status?: unknown }).status) : undefined;
}
function safeStored(value: unknown): SaleListingSafe | null {
  if (!value || typeof value !== 'object') return null;
  return stripSaleCredential(value as SaleListing) as SaleListingSafe;
}

export function SaleProvider({ children }: { children: ReactNode }) {
  const { isLoading: garageLoading } = useGarage();
  const [syncUserId, setSyncUserId] = useState<string | null>(getSyncUserId());
  const [cache, setCache] = useState<Record<string, SaleListingSafe | null>>({});
  const [loaded, setLoaded] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [identityEpoch, setIdentityEpoch] = useState(0);
  const generation = useRef(0);
  const identityRef = useRef({ userId: getSyncUserId(), generation: 0 });
  const cacheRef = useRef<Record<string, SaleListingSafe | null>>({});
  const cacheKey = scoped(CACHE_KEY, syncUserId);

  const current = useCallback((identity: { userId: string | null; generation: number }) =>
    identityRef.current.userId === identity.userId && identityRef.current.generation === identity.generation, []);
  const persist = useCallback(async (next: Record<string, SaleListingSafe | null>, identity: { userId: string | null; generation: number }) => {
    if (!current(identity)) return;
    // Defense in depth: credentials are stripped immediately after creation and
    // again at the only durable-storage boundary.
    const safeNext = sanitizeSaleCache(next);
    await AsyncStorage.setItem(cacheKey, JSON.stringify(safeNext));
    if (current(identity)) {
      cacheRef.current = safeNext as Record<string, SaleListingSafe | null>;
      setCache(safeNext as Record<string, SaleListingSafe | null>);
    }
  }, [cacheKey, current]);
  const consumeReturnedListing = useCallback(async (
    motorcycleId: string,
    value: unknown,
    identity: { userId: string | null; generation: number },
  ) => {
    if (!current(identity) || !value || typeof value !== 'object' || !('listingId' in value)) return false;
    const safe = stripSaleCredential(value as SaleListing) as SaleListingSafe;
    await persist({ ...cacheRef.current, [motorcycleId]: safe }, identity);
    return current(identity);
  }, [current, persist]);
  const ensureMutationAllowed = useCallback(() => {
    if (isOffline) throw new Error('OFFLINE_MUTATION');
    if (!identityRef.current.userId) throw new Error('AUTHENTICATION_REQUIRED');
  }, [isOffline]);

  const refresh = useCallback(async (motorcycleId: string) => {
    const identity = { ...identityRef.current };
    if (!identity.userId) return;
    try {
      const listing = await getOwnMotorcycleSaleListing(motorcycleId);
      if (!current(identity)) return;
      const safe = stripSaleCredential(listing) as SaleListingSafe;
      const next = { ...cacheRef.current, [motorcycleId]: safe };
      await persist(next, identity);
      if (current(identity)) setIsOffline(false);
    } catch (error) {
      if (!current(identity)) return;
      if (statusOf(error) === 404) {
        await persist({ ...cacheRef.current, [motorcycleId]: null }, identity);
        setIsOffline(false);
      } else {
        setIsOffline(isSaleOffline(error));
        setCache(value => value[motorcycleId] ? value : value);
      }
      throw error;
    }
  }, [current, persist]);

  const create = useCallback(async (motorcycleId: string, input: SaleDraftInput | SaleListingCreateRequest) => {
    ensureMutationAllowed();
    const identity = { ...identityRef.current };
    const request = buildSaleMutation({ ...(input as SaleDraftInput), operationId: input.operationId || operationId() });
    try {
      const result = await createMotorcycleSaleListing(motorcycleId, request);
      const guarded = guardedSaleResult(result, identityRef.current, identity);
      if (!current(identity)) return guarded as SaleListing;
      const safe = stripSaleCredential(result) as SaleListingSafe;
      await persist({ ...cacheRef.current, [motorcycleId]: safe }, identity);
      setIsOffline(false);
      return guarded as SaleListing;
    } catch (error) {
      if (current(identity)) {
        setIsOffline(isSaleOffline(error));
        setLastError(isSaleConflict(error) ? 'conflict' : String(statusOf(error) ?? 'offline'));
      }
      throw error;
    }
  }, [current, ensureMutationAllowed, persist]);

  const mutate = useCallback(async (
    motorcycleId: string,
    listingId: string,
    input: SaleDraftInput | SaleListingUpdateRequest,
    endpoint: 'update' | 'privacy',
  ) => {
    ensureMutationAllowed();
    const identity = { ...identityRef.current };
    const request = {
      ...buildSaleMutation({ ...(input as SaleDraftInput), operationId: input.operationId || operationId() }),
      expectedRevision: (input as SaleListingUpdateRequest).expectedRevision ?? cacheRef.current[motorcycleId]?.revision ?? 1,
    } as SaleListingUpdateRequest;
    const fn = endpoint === 'privacy' ? updateMotorcycleSaleListingPrivacy : updateMotorcycleSaleListing;
    try {
      const response = await fn(motorcycleId, listingId, request) as unknown;
      if (!current(identity)) return;
      if (!(await consumeReturnedListing(motorcycleId, response, identity))) await refresh(motorcycleId);
    } catch (error) {
      if (current(identity)) {
        setIsOffline(isSaleOffline(error));
        setLastError(isSaleConflict(error) ? 'conflict' : String(statusOf(error) ?? 'offline'));
      }
      throw error;
    }
  }, [consumeReturnedListing, current, ensureMutationAllowed, refresh]);

  const transition = useCallback(async (motorcycleId: string, listingId: string, fn: (bike: string, listing: string, req: SaleListingOperationRequest) => Promise<unknown>) => {
    ensureMutationAllowed();
    const identity = { ...identityRef.current };
    try {
      const response = await fn(motorcycleId, listingId, saleOperation(operationId(), cacheRef.current[motorcycleId]?.revision ?? 1));
      if (!current(identity)) return;
      if (!(await consumeReturnedListing(motorcycleId, response, identity))) await refresh(motorcycleId);
    } catch (error) {
      if (current(identity)) {
        setIsOffline(isSaleOffline(error));
        setLastError(isSaleConflict(error) ? 'conflict' : String(statusOf(error) ?? 'offline'));
      }
      throw error;
    }
  }, [consumeReturnedListing, current, ensureMutationAllowed, refresh]);

  const switchAccount = useCallback((nextUserId: string | null) => {
    generation.current += 1;
    setIdentityEpoch(generation.current);
    identityRef.current = { userId: nextUserId, generation: generation.current };
    cacheRef.current = {};
    setSyncUserId(nextUserId);
    setCache({});
    setLoaded(false);
    setIsOffline(false);
    setLastError(null);
  }, []);
  useEffect(() => subscribeSyncUserId(switchAccount), [switchAccount]);
  useEffect(() => {
    const identity = { ...identityRef.current };
    if (!identity.userId) {
      cacheRef.current = {};
      setCache({});
      setLoaded(true);
      return;
    }
    setLoaded(false);
    AsyncStorage.getItem(cacheKey).then(raw => {
      if (!current(identity)) return;
      const parsed = raw ? JSON.parse(raw) : {};
      const safe = Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, safeStored(value)]));
      cacheRef.current = safe;
      setCache(safe);
      setLoaded(true);
    }).catch(() => {
      if (current(identity)) { setLastError('durable-save-failed'); setLoaded(true); }
    });
  }, [cacheKey, current, syncUserId]);

  const value = useMemo<SaleContextValue>(() => ({
    identityKey: `${syncUserId ?? ''}:${identityEpoch}`,
    isLoading: !loaded || garageLoading,
    isOffline,
    stateFor: id => cache[id],
    refresh,
    create,
    update: (bike, listing, input) => mutate(bike, listing, input, 'update'),
    updatePrivacy: (bike, listing, input) => mutate(bike, listing, input, 'privacy'),
    activate: (bike, listing) => transition(bike, listing, activateMotorcycleSaleListing),
    archive: (bike, listing) => transition(bike, listing, archiveMotorcycleSaleListing),
    markSold: (bike, listing) => transition(bike, listing, markMotorcycleSaleListingSold),
    lastError,
  }), [cache, create, garageLoading, identityEpoch, isOffline, lastError, mutate, refresh, syncUserId, transition]);

  return <SaleContext.Provider value={value}>{children}</SaleContext.Provider>;
}

export function useSale() {
  const value = useContext(SaleContext);
  if (!value) throw new Error('useSale must be used within SaleProvider');
  return value;
}