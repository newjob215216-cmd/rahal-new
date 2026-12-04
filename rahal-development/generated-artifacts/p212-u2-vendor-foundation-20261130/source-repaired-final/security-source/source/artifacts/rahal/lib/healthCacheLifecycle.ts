// Local storage lifecycle only; no Health calculation or cache freshness policy.
export const HEALTH_CACHE_KEY = '@rahal/health-phase9/v2';
export const healthCacheKey = (accountId: string) => `${HEALTH_CACHE_KEY}/${accountId}`;

const epochs = new Map<string, number>();
const locks = new Map<string, Promise<void>>();
const listeners = new Set<(accountId: string) => void>();
type Resource = { epoch: number; latest: number; history: number; withheld: boolean };
const resources = new Map<string, Map<string, Resource>>();
const resourceListeners = new Set<(account: string, id: string) => void>();
// An issued write may finish after supersession, or fail after changing bytes.
// Until reconciled under the cache lock, its disk cell cannot be consumed.
const unsettled = new Map<string, Set<string>>();
export function setHealthCacheWriteUnsettled(account: string, id: string, value: boolean) {
  let ids = unsettled.get(account);
  if (!ids) unsettled.set(account, ids = new Set());
  if (value) ids.add(id); else ids.delete(id);
}
export function healthCacheEntryReadable(account: string, id: string) {
  return !resource(account, id).withheld && !unsettled.get(account)?.has(id);
}
export function captureHealthResources(account: string) {
  return new Map([...resources.get(account) ?? []].map(([id, value]) => [id, { ...value }]));
}
export function healthHydrationUnchanged(account: string, id: string, baseline: ReturnType<typeof captureHealthResources>) {
  const before = baseline.get(id) ?? { epoch: 0, latest: 0, history: 0, withheld: false };
  const now = resource(account, id);
  return healthCacheEntryReadable(account, id) && before.epoch === now.epoch &&
    before.latest === now.latest && before.history === now.history;
}
function resource(account: string, id: string): Resource {
  let accountResources = resources.get(account);
  if (!accountResources) resources.set(account, accountResources = new Map());
  let value = accountResources.get(id);
  if (!value) accountResources.set(id, value = { epoch: 0, latest: 0, history: 0, withheld: false });
  return value;
}
export function healthResourceState(account: string, id: string) {
  return { ...resource(account, id) };
}
export function cancelHealthResourceWork(account: string, id: string) {
  resource(account, id).epoch++;
}
export function beginHealthRequest(account: string, id: string, channel: 'latest' | 'history') {
  const value = resource(account, id);
  value[channel]++;
  return { account, id, channel, epoch: value.epoch, request: value[channel] };
}
export type HealthRequest = ReturnType<typeof beginHealthRequest>;
export function acceptsHealthRequest(work: HealthRequest, ordered = true) {
  const value = resource(work.account, work.id);
  return value.epoch === work.epoch && (!ordered || value[work.channel] === work.request);
}
// Revocation is publication control, never a calculation trigger or ownership epoch.
export function invalidateHealthResource(account: string, id: string) {
  const value = resource(account, id);
  value.epoch++;
  value.withheld = true;
  for (const notify of resourceListeners) notify(account, id);
}
export function admitHealthResource(work: HealthRequest) {
  if (!acceptsHealthRequest(work)) return false;
  resource(work.account, work.id).withheld = false;
  return true;
}
export function subscribeHealthResourceInvalidation(notify: (account: string, id: string) => void) {
  resourceListeners.add(notify);
  return () => { resourceListeners.delete(notify); };
}

export const healthCacheEpoch = (accountId: string | null) =>
  accountId ? epochs.get(accountId) ?? 0 : 0;

export function invalidateHealthCache(accountId: string) {
  epochs.set(accountId, healthCacheEpoch(accountId) + 1);
  for (const listener of listeners) listener(accountId);
}

export function subscribeHealthCacheCleanup(listener: (accountId: string) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function withHealthCacheLock<T>(accountId: string, work: () => Promise<T>): Promise<T> {
  const next = (locks.get(accountId) ?? Promise.resolve()).then(work, work);
  const settled = next.then(() => undefined, () => undefined);
  locks.set(accountId, settled);
  void settled.then(() => {
    if (locks.get(accountId) === settled) locks.delete(accountId);
  });
  return next;
}