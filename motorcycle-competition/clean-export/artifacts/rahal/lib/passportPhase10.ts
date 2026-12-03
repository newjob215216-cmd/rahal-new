import type { PassportShareMetadata, PassportShareIssued, PassportShareSettings, Passport, PassportSharePatchRequest } from '@workspace/api-client-react';

export type PassportIdentity = { userId: string | null; generation: number };

export type PassportCacheState = {
  preview: Passport | null;
  shares: PassportShareMetadata[];
  cachedAt: string;
  stale: boolean;
};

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
