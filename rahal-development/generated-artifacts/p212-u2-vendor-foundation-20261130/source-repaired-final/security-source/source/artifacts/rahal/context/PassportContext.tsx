import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  getMotorcyclePassportPreview, listMotorcyclePassportShares,
  createMotorcyclePassportShare, updateMotorcyclePassportShare, revokeMotorcyclePassportShare,
  type PassportShareCreateRequest, type PassportSharePatchRequest, type PassportShareIssued,
} from '@workspace/api-client-react';
import { useGarage } from '@/context/GarageContext';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';
import { type PassportCacheState, type PassportWork } from '@/lib/passportPhase10';
import {
  PassportCacheController, invalidatePassportCache, schedulePassportCleanup,
  passportCleanupOutcome, type PassportCleanupOutcome,
  subscribePassportInvalidation, ObsoletePassportWork,
} from '@/lib/passportCacheLifecycle';
import { passportPublicUrl, type PassportPublicShare } from '@/lib/passportShare';

type PassportContextValue = {
  isLoading: boolean;
  isOffline: boolean;
  sessionKey: string | null;
  stateFor: (id: string) => PassportCacheState | undefined;
  refresh: (id: string) => Promise<void>;
  createShare: (id: string, request: PassportShareCreateRequest) => Promise<PassportShareIssued & { cacheContext: PassportWork }>;
  updateShare: (id: string, shareId: string, patch: PassportSharePatchRequest) => Promise<void>;
  revokeShare: (id: string, shareId: string) => Promise<void>;
  isCurrent: (context: PassportWork | undefined) => boolean;
  authorizeShare: (id: string, share: PassportPublicShare) => Promise<{ url: string; context: PassportWork }>;
  lastError: string | null;
  cleanupOutcome: PassportCleanupOutcome | null;
};
const PassportContext = createContext<PassportContextValue | null>(null);

export function PassportProvider({ children }: { children: ReactNode }) {
  const { isLoading: garageLoading } = useGarage();
  const [syncUserId, setSyncUserId] = useState(getSyncUserId());
  const [loaded, setLoaded] = useState(false);
  const [revision, setRevision] = useState(0);
  const [lastError, setLastError] = useState<string | null>(null);
  const mounted = useRef(true);
  const sessionSerial = useRef(0);
  const activeResources = useRef(new Set<string>());
  const changed = useCallback(() => {
    if (mounted.current) setRevision(value => value + 1);
  }, []);
  const makeController = useCallback((account: string | null) => account
    ? new PassportCacheController(account, AsyncStorage, {
        preview: getMotorcyclePassportPreview, shares: listMotorcyclePassportShares,
      }, changed, getSyncUserId)
    : null, [changed]);
  const [initialController] = useState(() => makeController(getSyncUserId()));
  const controllerRef = useRef<PassportCacheController | null>(initialController);

  useEffect(() => {
    mounted.current = true;
    const switchAccount = (account: string | null) => {
      const previous = controllerRef.current;
      if (previous) {
        invalidatePassportCache(previous.account);
        schedulePassportCleanup(AsyncStorage, previous.account);
        previous.dispose();
      }
      controllerRef.current = makeController(account);
      sessionSerial.current += 1;
      activeResources.current.clear();
      setSyncUserId(account);
      setLoaded(false);
      setLastError(null);
      changed();
    };
    if (!controllerRef.current || controllerRef.current.account !== getSyncUserId()) switchAccount(getSyncUserId());
    const unsubscribe = subscribeSyncUserId(switchAccount);
    const invalidation = subscribePassportInvalidation(account => {
      const controller = controllerRef.current;
      if (controller?.account !== account || getSyncUserId() !== account) return;
      controller.observedInvalidation();
      const outcome = passportCleanupOutcome(account);
      if (outcome.status === 'failed') setLastError('cleanup-failed');
      else if (outcome.status === 'complete') {
        setLastError(previous => previous === 'cleanup-failed' ? null : previous);
      }
    });
    return () => {
      mounted.current = false;
      unsubscribe();
      invalidation();
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, [changed, makeController]);

  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) { setLoaded(true); return; }
    let active = true;
    void controller.hydrate().catch(() => {
      if (active && controllerRef.current === controller) {
        setLastError(passportCleanupOutcome(controller.account).status === 'failed' ? 'cleanup-failed' : 'hydrate-failed');
      }
    }).finally(() => {
      if (active && controllerRef.current === controller) setLoaded(true);
    });
    return () => { active = false; };
  }, [syncUserId]);

  const currentController = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller || controller.account !== getSyncUserId()) throw new ObsoletePassportWork();
    return controller;
  }, []);
  const refresh = useCallback(async (id: string) => {
    const controller = currentController();
    activeResources.current.add(id);
    await controller.refresh(id);
  }, [currentController]);
  const isCurrent = useCallback((context: PassportWork | undefined) =>
    !!context && !!controllerRef.current?.available(context), []);
  const createShare = useCallback(async (id: string, request: PassportShareCreateRequest) => {
    const controller = currentController();
    const { result, context } = await controller.mutate(id, () => createMotorcyclePassportShare(id, request));
    if (!controller.available(context)) throw new ObsoletePassportWork();
    const { token: _legacyCredential, ...issued } = result;
    return { ...issued, cacheContext: context };
  }, [currentController]);
  const updateShare = useCallback(async (id: string, shareId: string, patch: PassportSharePatchRequest) => {
    await currentController().mutate(id, () => updateMotorcyclePassportShare(id, shareId, patch));
  }, [currentController]);
  const revokeShare = useCallback(async (id: string, shareId: string) => {
    await currentController().mutate(id, () => revokeMotorcyclePassportShare(id, shareId));
  }, [currentController]);
  const authorizeShare = useCallback(async (id: string, share: PassportPublicShare) => {
    const controller = currentController();
    const context = await controller.refresh(id);
    const state = controller.state(id);
    const current = state.shares.find(entry =>
      entry.status === 'ACTIVE' && entry.shareId === share.shareId &&
      (!share.publicShareId || entry.publicShareId === share.publicShareId));
    const url = current && passportPublicUrl({ ...current, permanentPublicId: state.preview?.identity.publicId });
    if (!url || !controller.available(context)) throw new ObsoletePassportWork();
    return { url, context };
  }, [currentController]);

  useEffect(() => {
    const suspend = () => controllerRef.current?.suspend('unknown');
    const resume = () => {
      suspend();
      for (const id of activeResources.current) void refresh(id).catch(() => {});
    };
    const subscription = AppState.addEventListener('change', state => state === 'active' ? resume() : suspend());
    const offline = () => controllerRef.current?.suspend('offline');
    const web = typeof window !== 'undefined' && typeof window.addEventListener === 'function';
    if (web) {
      window.addEventListener('offline', offline);
      window.addEventListener('online', resume);
    }
    return () => {
      subscription.remove();
      if (web) { window.removeEventListener('offline', offline); window.removeEventListener('online', resume); }
    };
  }, [refresh]);

  const value = useMemo<PassportContextValue>(() => ({
    isLoading: !loaded || garageLoading,
    isOffline: [...activeResources.current].some(id => controllerRef.current?.state(id).reason === 'offline'),
    sessionKey: syncUserId ? `${syncUserId}/${sessionSerial.current}` : null,
    stateFor: id => controllerRef.current?.state(id),
    cleanupOutcome: syncUserId && getSyncUserId() === syncUserId ? passportCleanupOutcome(syncUserId) : null,
    refresh, createShare, updateShare, revokeShare, authorizeShare, isCurrent, lastError,
  }), [loaded, garageLoading, syncUserId, revision, refresh, createShare, updateShare, revokeShare, authorizeShare, isCurrent, lastError]);
  return <PassportContext.Provider value={value}>{children}</PassportContext.Provider>;
}

export function usePassport() {
  const value = useContext(PassportContext);
  if (!value) throw new Error('usePassport must be used within PassportProvider');
  return value;
}