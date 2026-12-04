import type { PassportShareMetadata, PassportShareIssued, PassportShareSettings, Passport, PassportSharePatchRequest } from '@workspace/api-client-react';

export type PassportIdentity = { userId: string | null; generation: number };
export type PassportWork = {
  account: string; motorcycleId: string; generation: number; resource: number; request: number;
};

export type PassportCacheState = {
  preview: Passport | null;
  shares: PassportShareMetadata[];
  cachedAt: string;
  stale: boolean;
  availability?: 'unknown' | 'checking' | 'available' | 'denied' | 'cleanup-failed';
  reason?: string;
  context?: PassportWork;
  accountId?: string;
  motorcycleId?: string;
};

export const passportAvailable = (state: PassportCacheState | undefined) =>
  state?.availability === 'available' && !state.stale && !!state.preview;

export function readPassportCache(raw: string | null, account: string): Record<string, PassportCacheState> {
  if (!raw) return {};
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return {}; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  const result: Record<string, PassportCacheState> = {};
  for (const [id, value] of Object.entries(parsed)) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const entry = value as PassportCacheState;
    // Legacy entries lack association metadata and are discarded, never authorized.
    if (entry.accountId !== account || entry.motorcycleId !== id ||
        !Array.isArray(entry.shares) || typeof entry.cachedAt !== 'string' ||
        !entry.preview || typeof entry.preview.identity?.publicId !== 'string' ||
        entry.shares.some(share => !share || typeof share.shareId !== 'string')) continue;
    result[id] = { ...entry, shares: sanitizeShareTokens(entry.shares), stale: true, availability: 'unknown' };
  }
  return result;
}

export function acceptsPassportIdentity(current: PassportIdentity, caller: PassportIdentity) {
  return current.userId === caller.userId && current.generation === caller.generation;
}

export function sanitizeShareTokens(shares: PassportShareMetadata[] | PassportShareIssued[]): PassportShareMetadata[] {
  return shares.map(share => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { token, ...rest } = share as any;
    // Canonical short-link metadata is safe to persist; the legacy bearer
    // token is intentionally removed from every durable representation.
    return rest as PassportShareMetadata;
  });
}

export function validateShareExpiration(expiresInDays: number | undefined): number | undefined {
  if (expiresInDays === undefined) return undefined;
  if (expiresInDays < 1) return 1;
  if (expiresInDays > 365) return 365;
  return Math.floor(expiresInDays);
}

export function injectShareToken(shares: PassportShareMetadata[], shareId: string, token?: string, tokenAvailable?: boolean): PassportShareMetadata[] {
  return shares.map(s => {
    if (s.shareId === shareId && tokenAvailable) {
      return { ...s, token, tokenAvailable };
    }
    return s;
  });
}

export function getSectionsForProfileTemplate(profile: string): PassportShareSettings {
  const isFull = profile === 'PASSPORT_FULL';
  return {
    maintenance: isFull,
    parts: isFull,
    expenses: isFull,
    documents: isFull,
    damageIncidents: isFull,
    health: isFull,
    ownershipHistory: isFull,
    photos: isFull,
  };
}

export function isShareCreationAllowed(profile: string): boolean {
  return profile !== 'PRIVATE';
}

export function createPatchRequest(profile: string, sections: PassportShareSettings): PassportSharePatchRequest {
  return {
    profile: profile as any,
    sections: {
      maintenance: !!sections.maintenance,
      parts: !!sections.parts,
      expenses: !!sections.expenses,
      documents: !!sections.documents,
      damageIncidents: !!sections.damageIncidents,
      health: !!sections.health,
      ownershipHistory: !!sections.ownershipHistory,
      photos: !!sections.photos,
    }
  };
}

export function applyPassportIdentityGuard<T extends { token?: string, tokenAvailable?: boolean }>(
  result: T,
  currentIdentity: PassportIdentity,
  callerIdentity: PassportIdentity
): T {
  if (!acceptsPassportIdentity(currentIdentity, callerIdentity)) {
    return { ...result, token: undefined, tokenAvailable: false };
  }
  return result;
}
