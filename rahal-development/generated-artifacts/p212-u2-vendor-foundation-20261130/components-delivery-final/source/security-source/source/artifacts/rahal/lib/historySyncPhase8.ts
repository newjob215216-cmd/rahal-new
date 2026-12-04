import type { HistoryEventInput, HistoryCorrectionInput, HistoryPage, HistorySummary } from '@workspace/api-client-react';

export type HistoryIdentity = {
  userId: string | null;
  generation: number;
  key: string;
};

export function acceptsHistoryIdentity(current: HistoryIdentity, expected: HistoryIdentity) {
  return current.userId === expected.userId &&
         current.generation === expected.generation &&
         current.key === expected.key;
}

export type HistoryOperationType = 'create' | 'correct';

export type HistoryOutboxEntry = {
  operationId: string;
  motorcycleId: string;
  type: HistoryOperationType;
  request: HistoryEventInput | HistoryCorrectionInput;
  eventId?: string;
  state: 'pending' | 'sending' | 'conflict';
  attempts: number;
  lastErrorCode?: string;
  lastErrorMessage?: string;
  createdAt: string;
  updatedAt: string;
  acknowledgedAt?: string;
};

export function hydrateHistoryOutbox(entries: any[]): HistoryOutboxEntry[] {
  return entries.map(entry => ({
    ...entry,
    state: entry.state === 'sending' ? 'pending' : entry.state,
  }));
}

export function visibleHistoryConflicts(outbox: HistoryOutboxEntry[], motorcycleId: string, eventId?: string): HistoryOutboxEntry[] {
  return outbox.filter(entry => 
    entry.motorcycleId === motorcycleId && 
    entry.state === 'conflict' && 
    !entry.acknowledgedAt &&
    (!eventId || entry.eventId === eventId)
  );
}

// Bounded pagination cache merging
export type HistoryCacheState = {
  summary: HistorySummary | null;
  pages: HistoryPage[];
  filtersKey: string;
  stale: boolean;
};

export function createFiltersKey(filters?: any): string {
  if (!filters || Object.keys(filters).length === 0) return 'default';
  return JSON.stringify(filters, Object.keys(filters).sort());
}

export function mergeHistoryCache(
  existing: Record<string, HistoryCacheState>,
  motorcycleId: string,
  updates: Partial<HistoryCacheState>
): Record<string, HistoryCacheState> {
  const current = existing[motorcycleId] || {
    summary: null,
    pages: [],
    filtersKey: 'default',
    stale: false,
  };
  return {
    ...existing,
    [motorcycleId]: {
      ...current,
      ...updates,
    },
  };
}

let historyOutboxReplayPromise: Promise<void> | null = null;
let historyOutboxReplayLock = Promise.resolve();

export function withHistoryOutboxLock<T>(work: () => Promise<T>): Promise<T> {
  const next = historyOutboxReplayLock.then(work, work);
  historyOutboxReplayLock = next.then(() => undefined, () => undefined);
  return next;
}

export function consumeHistoryReplay(promise: Promise<void>, onError: (e: any) => void) {
  if (historyOutboxReplayPromise === promise) return;
  historyOutboxReplayPromise = promise;
  promise.catch(onError).finally(() => {
    if (historyOutboxReplayPromise === promise) historyOutboxReplayPromise = null;
  });
}
