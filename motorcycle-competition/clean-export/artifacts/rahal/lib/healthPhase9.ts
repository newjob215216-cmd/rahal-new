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

export function acceptsHealthIdentity(current: HealthIdentity, active: HealthIdentity): boolean {
  return current.userId === active.userId && current.generation === active.generation;
}

export function hydrateHealthCache(raw: Record<string, HealthCacheState>): Record<string, HealthCacheState> {
  const hydrated: Record<string, HealthCacheState> = {};
  for (const key in raw) {
    if (Object.prototype.hasOwnProperty.call(raw, key)) {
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
  return {
    ...current,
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
