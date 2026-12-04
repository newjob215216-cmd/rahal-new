import {
  sanitizeShareTokens, readPassportCache, passportAvailable,
  type PassportCacheState, type PassportWork,
} from './passportPhase10.ts';
import type { Passport, PassportShareMetadata } from '@workspace/api-client-react';

export const PASSPORT_CACHE_KEY = '@rahal/passport-phase10/v1';
export const passportCacheKey = (account: string) => `${PASSPORT_CACHE_KEY}/${account}`;
export type PassportStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<unknown>;
  removeItem: (key: string) => Promise<unknown>;
};
type CleanupStore = Pick<PassportStore, 'removeItem'> & Partial<Pick<PassportStore, 'getItem' | 'setItem'>>;
export type PassportCleanupOutcome = {
  status: 'idle' | 'pending' | 'complete' | 'failed';
  reason?: 'cleanup-failed';
  notificationFailed: boolean;
};
type Slot = {
  generation: number;
  resources: Map<string, number>;
  requests: Map<string, number>;
  cleanup: Map<string, number>;
  cleanupFailed?: boolean;
  outcome: PassportCleanupOutcome;
  queue: Promise<unknown>;
};
const slots = new Map<string, Slot>();
type PassportListener = (account: string) => void | Promise<void>;
const listeners = new Set<PassportListener>();
function slot(account: string): Slot {
  let value = slots.get(account);
  if (!value) {
    value = {
      generation: 0, resources: new Map(), requests: new Map(), cleanup: new Map(), queue: Promise.resolve(),
      outcome: { status: 'idle', notificationFailed: false },
    };
    slots.set(account, value);
  }
  return value;
}
export function subscribePassportInvalidation(listener: PassportListener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
/** Process-local reporting only; never an authorization or ownership input. */
export function passportCleanupOutcome(account: string): PassportCleanupOutcome {
  return { ...slot(account).outcome };
}
function notifyPassport(account: string) {
  for (const listener of [...listeners]) {
    try {
      const delivery = listener(account);
      if (delivery) void Promise.resolve(delivery).catch(() => {
        slot(account).outcome.notificationFailed = true;
      });
    }
    catch {
      // A consumer must not abort another consumer or shared account cleanup.
      // Retain the delivery failure independently, without logging private data.
      slot(account).outcome.notificationFailed = true;
    }
  }
}
export function capturePassportWork(account: string, motorcycleId: string): PassportWork {
  const value = slot(account);
  return {
    account, motorcycleId, generation: value.generation,
    resource: value.resources.get(motorcycleId) ?? 0,
    request: value.requests.get(motorcycleId) ?? 0,
  };
}
export function acceptsPassportWork(work: PassportWork, includeRequest = true) {
  const current = capturePassportWork(work.account, work.motorcycleId);
  return current.generation === work.generation && current.resource === work.resource &&
    (!includeRequest || current.request === work.request);
}
function beginRequest(account: string, motorcycleId: string) {
  const value = slot(account);
  value.requests.set(motorcycleId, (value.requests.get(motorcycleId) ?? 0) + 1);
  return capturePassportWork(account, motorcycleId);
}
// Local generations reject obsolete work; none is a server ownership epoch.
export function invalidatePassportCache(account: string, motorcycleId?: string) {
  const value = slot(account);
  if (motorcycleId) {
    const next = (value.resources.get(motorcycleId) ?? 0) + 1;
    value.resources.set(motorcycleId, next);
    value.cleanup.set(motorcycleId, next);
  } else {
    value.generation += 1;
    value.cleanup.set('*', value.generation);
  }
  value.outcome = {
    status: 'pending', reason: value.cleanupFailed ? 'cleanup-failed' : undefined,
    notificationFailed: value.outcome.notificationFailed,
  };
  notifyPassport(account);
}
export function withPassportCacheLock<T>(account: string, work: () => Promise<T>): Promise<T> {
  const value = slot(account);
  const next = value.queue.then(work, work);
  value.queue = next.then(() => undefined, () => undefined);
  return next;
}
async function cleanupUnlocked(store: CleanupStore, account: string) {
  const value = slot(account);
  while (value.cleanup.size) {
    const pending = [...value.cleanup];
    if (value.cleanup.has('*')) {
      await store.removeItem(passportCacheKey(account));
    } else {
      if (!store.getItem || !store.setItem) throw new Error('Passport resource cleanup needs readable storage');
      const saved = readPassportCache(await store.getItem(passportCacheKey(account)), account);
      for (const [id] of pending) delete saved[id];
      await store.setItem(passportCacheKey(account), JSON.stringify(saved));
    }
    for (const [id, generation] of pending) {
      if (value.cleanup.get(id) === generation) value.cleanup.delete(id);
    }
  }
}
async function reportedCleanupUnlocked(store: CleanupStore, account: string) {
  const value = slot(account);
  value.outcome = {
    status: 'pending', reason: value.cleanupFailed ? 'cleanup-failed' : undefined,
    notificationFailed: value.outcome.notificationFailed,
  };
  notifyPassport(account);
  try {
    await cleanupUnlocked(store, account);
    value.cleanupFailed = false;
    value.outcome = { status: 'complete', notificationFailed: value.outcome.notificationFailed };
  } catch (error) {
    value.cleanupFailed = true;
    value.outcome = { status: 'failed', reason: 'cleanup-failed', notificationFailed: value.outcome.notificationFailed };
    notifyPassport(account);
    throw error;
  }
  // Publish inside the queue, before the next attempt can publish its outcome.
  notifyPassport(account);
}
export function drainPassportCleanup(store: CleanupStore, account: string) {
  return withPassportCacheLock(account, () => reportedCleanupUnlocked(store, account));
}
/** Reporting is owned by the coordinator, not the shared account/Health promise. */
export function schedulePassportCleanup(store: CleanupStore, account: string) {
  void drainPassportCleanup(store, account).catch(() => {
    // Failure was recorded and published before rejection. Do not forward it
    // into account teardown, or overwrite a newer queued outcome here.
  });
}
export function passportFailure(error: unknown) {
  const status = typeof error === 'object' && error !== null && 'status' in error
    ? Number((error as { status: unknown }).status) : undefined;
  if ([401, 403, 404, 423].includes(status ?? 0)) return { denied: true, reason: `denied:${status}` };
  return { denied: false, reason: status === undefined ? 'offline' : `unavailable:${status}` };
}
export class ObsoletePassportWork extends Error {
  constructor() { super('Passport request is no longer current'); }
}
type PassportApi = {
  preview: (id: string) => Promise<Passport>;
  shares: (id: string) => Promise<PassportShareMetadata[]>;
};

/** Production coordinator, also exercised with deferred transport/storage in tests. */
export class PassportCacheController {
  private states = new Map<string, PassportCacheState>();
  private disposed = false;
  readonly account: string;
  private store: PassportStore;
  private api: PassportApi;
  private changed: () => void;
  private currentAccount: () => string | null;
  constructor(
    account: string, store: PassportStore, api: PassportApi,
    changed: () => void, currentAccount: () => string | null,
  ) {
    this.account = account;
    this.store = store;
    this.api = api;
    this.changed = changed;
    this.currentAccount = currentAccount;
  }
  dispose() { this.disposed = true; this.states.clear(); }
  current(work: PassportWork, includeRequest = true) {
    return !this.disposed && this.currentAccount() === this.account &&
      work.account === this.account && acceptsPassportWork(work, includeRequest);
  }
  state(id: string): PassportCacheState {
    const state = this.states.get(id);
    if (!state?.context || !this.current(state.context)) {
      return {
        preview: null, shares: [], cachedAt: '', stale: true,
        availability: slot(this.account).cleanupFailed ? 'cleanup-failed' : 'unknown',
        reason: slot(this.account).cleanupFailed ? 'cleanup-failed' : undefined,
      };
    }
    // Unavailable bytes never leave the coordinator as private display data.
    return passportAvailable(state) ? state : { ...state, preview: null, shares: [] };
  }
  available(work: PassportWork) {
    return this.current(work) && passportAvailable(this.state(work.motorcycleId));
  }
  observedInvalidation() {
    for (const [id, state] of this.states) {
      if (state.context && !this.current(state.context)) this.states.delete(id);
    }
    this.changed();
  }
  suspend(reason = 'unknown') {
    for (const [id, state] of this.states) {
      const context = beginRequest(this.account, id);
      this.states.set(id, { ...state, context, stale: true, availability: 'unknown', reason });
    }
    this.changed();
  }
  private put(id: string, state: PassportCacheState) {
    this.states.set(id, state);
    this.changed();
  }
  async hydrate() {
    const work = capturePassportWork(this.account, '');
    await withPassportCacheLock(this.account, async () => {
      if (slot(this.account).cleanup.size) await reportedCleanupUnlocked(this.store, this.account);
      const resources = new Map(slot(this.account).resources);
      const saved = readPassportCache(await this.store.getItem(passportCacheKey(this.account)), this.account);
      if (!this.current(work)) return;
      // Fresh network work may have begun while hydration was awaiting storage.
      for (const [id, state] of Object.entries(saved)) {
        if (this.states.has(id) || capturePassportWork(this.account, id).request !== 0) continue;
        if ((resources.get(id) ?? 0) !== capturePassportWork(this.account, id).resource) continue;
        this.states.set(id, {
          ...state, stale: true, availability: 'unknown',
          context: capturePassportWork(this.account, id),
        });
      }
      this.changed();
    });
  }
  async refresh(id: string): Promise<PassportWork> {
    const work = beginRequest(this.account, id);
    if (!this.current(work)) throw new ObsoletePassportWork();
    this.put(id, { preview: null, shares: [], cachedAt: '', stale: true, availability: 'checking', context: work });
    let stage: 'cleanup' | 'network' | 'save' = 'cleanup';
    try {
      await drainPassportCleanup(this.store, this.account);
      if (!this.current(work)) throw new ObsoletePassportWork();
      stage = 'network';
      // Separate existing requests, not an invented atomic server snapshot.
      const results = await Promise.allSettled([this.api.preview(id), this.api.shares(id)]);
      if (!this.current(work)) throw new ObsoletePassportWork();
      const failures = results.filter(result => result.status === 'rejected');
      if (failures.length) {
        throw (failures.find(result => passportFailure(result.reason).denied) ?? failures[0]).reason;
      }
      if (results[0].status !== 'fulfilled' || results[1].status !== 'fulfilled') throw new Error('Passport unavailable');
      const preview = results[0].value;
      const shares = results[1].value;
      const next: PassportCacheState = {
        preview, shares: sanitizeShareTokens(shares), cachedAt: new Date().toISOString(),
        stale: false, availability: 'available', context: work,
      };
      stage = 'save';
      await withPassportCacheLock(this.account, async () => {
        if (!this.current(work)) throw new ObsoletePassportWork();
        const saved = readPassportCache(await this.store.getItem(passportCacheKey(this.account)), this.account);
        if (!this.current(work)) throw new ObsoletePassportWork();
        saved[id] = { ...next, accountId: this.account, motorcycleId: id, availability: 'unknown', stale: true };
        await this.store.setItem(passportCacheKey(this.account), JSON.stringify(saved));
        if (!this.current(work)) throw new ObsoletePassportWork();
        this.put(id, next);
      });
      return work;
    } catch (error) {
      if (!this.current(work)) throw new ObsoletePassportWork();
      const failure = passportFailure(error);
      if (stage === 'network' && failure.denied) {
        invalidatePassportCache(this.account, id);
        const context = capturePassportWork(this.account, id);
        this.put(id, { preview: null, shares: [], cachedAt: '', stale: true, availability: 'denied', reason: failure.reason, context });
        try { await drainPassportCleanup(this.store, this.account); }
        catch {
          if (this.current(context)) this.put(id, { ...this.state(id), availability: 'cleanup-failed', reason: 'cleanup-failed', context });
        }
      } else {
        this.put(id, {
          preview: null, shares: [], cachedAt: '', stale: true, context: work,
          availability: stage === 'cleanup' ? 'cleanup-failed' : 'unknown',
          reason: stage === 'network' ? failure.reason : `${stage}-failed`,
        });
      }
      throw error;
    }
  }
  async mutate<T>(id: string, operation: () => Promise<T>): Promise<{ result: T; context: PassportWork }> {
    await this.refresh(id);
    const work = beginRequest(this.account, id);
    if (!this.current(work)) throw new ObsoletePassportWork();
    this.put(id, { preview: null, shares: [], cachedAt: '', stale: true, availability: 'checking', context: work });
    let result: T;
    try { result = await operation(); }
    catch (error) {
      if (!this.current(work)) throw new ObsoletePassportWork();
      const failure = passportFailure(error);
      if (failure.denied) {
        invalidatePassportCache(this.account, id);
        const context = capturePassportWork(this.account, id);
        this.put(id, { preview: null, shares: [], cachedAt: '', stale: true, availability: 'denied', reason: failure.reason, context });
        try { await drainPassportCleanup(this.store, this.account); }
        catch {
          if (this.current(context)) this.put(id, { ...this.state(id), availability: 'cleanup-failed', reason: 'cleanup-failed', context });
        }
      } else {
        this.put(id, { ...this.state(id), context: work, stale: true, availability: 'unknown', reason: failure.reason });
      }
      throw error;
    }
    if (!this.current(work)) throw new ObsoletePassportWork();
    const context = await this.refresh(id);
    if (!this.available(context)) throw new ObsoletePassportWork();
    return { result, context };
  }
}