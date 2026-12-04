import type { HealthSnapshot } from '@workspace/api-client-react';

export type HealthCacheState = {
  snapshot: HealthSnapshot | null;
  cachedAt: string;
  stale: boolean;
};

export type HealthIdentity = {
  userId: string | null;
  generation: number;
};
export function assertCurrentHealthEvaluation(value: HealthSnapshot, motorcycleId: string): void {
  if(value.motorcycleId!==motorcycleId||
    !["STORED","LIVE_ONLY"].includes(value.resultKind)||
    value.calculationVersion!=="9.0.0"||
    !Number.isFinite(Date.parse(value.calculatedAt))) {
    throw new Error("Invalid current Health evaluation contract");
  }
}
export function assertStoredHealthHistory(values: HealthSnapshot[], motorcycleId:string): void {
  for(const value of values) {
    assertCurrentHealthEvaluation(value,motorcycleId);
    if(value.resultKind!=="STORED")throw new Error("LIVE_ONLY cannot be historical Health");
  }
}

export function acceptsHealthIdentity(current: HealthIdentity, active: HealthIdentity): boolean {
  return current.userId === active.userId && current.generation === active.generation;
}

export function hydrateHealthCache(raw: Record<string, HealthCacheState>): Record<string, HealthCacheState> {
  const hydrated: Record<string, HealthCacheState> = {};
  for (const key in raw) {
    if (Object.prototype.hasOwnProperty.call(raw, key) &&
        (raw[key]?.snapshot === null || raw[key]?.snapshot?.motorcycleId === key)) {
      // Older caches lack resultKind: retain only last-known presentation and
      // force refresh. Never guess STORED or relabel an evaluation timestamp.
      hydrated[key] = { ...raw[key], stale: true };
    }
  }
  return hydrated;
}

export function mergeHealthCache(
  current: Record<string, HealthCacheState>,
  motorcycleId: string,
  next: HealthCacheState
): Record<string, HealthCacheState> {
  if(next.snapshot!==null)assertCurrentHealthEvaluation(next.snapshot,motorcycleId);
  if (next.snapshot !== null && next.snapshot.motorcycleId !== motorcycleId) {
    throw new Error('Health motorcycle context mismatch');
  }
  return {
    ...Object.fromEntries(Object.entries(current).filter(([id, state]) =>
      state?.snapshot === null || state?.snapshot?.motorcycleId === id)),
    [motorcycleId]: next,
  };
}

export function shouldRefreshHealth(cacheState: HealthCacheState | undefined): boolean {
  if (!cacheState) return true;
  return cacheState.stale;
}

export function mapHealthStatusToSemantic(status: string | undefined): 'success' | 'warning' | 'destructive' | 'secondary' {
  if (!status) return 'secondary';
  if (status === 'EXCELLENT' || status === 'GOOD') return 'success';
  if (status === 'FAIR' || status === 'ATTENTION_REQUIRED') return 'warning';
  return 'destructive';
}

export function getDisplayScore(status: string, score: number | null): number | null {
  return status === 'INSUFFICIENT_EVIDENCE' ? null : score;
}

export function getFactorLabelKey(code: string): string {
  return `health.code.${code}`;
}

export function buildHealthParams(bike: { variant?: string | null; market?: string | null; language?: string | null } | undefined) {
  if (!bike) return undefined;
  return {
    variant: bike.variant ?? undefined,
    market: bike.market ?? undefined,
    language: bike.language ?? undefined,
  };
}
