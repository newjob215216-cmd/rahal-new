import type { WorkshopProfile } from '@workspace/api-client-react';

/**
 * Small, account-scoped helpers for the Phase 12 rider flow.
 *
 * QR credentials are kept only in the screen's in-memory state and are never
 * written to storage. The generated client sends the credential only for the
 * resolution request and the associated completion request.
 */

export const WORKSHOP_ASSOCIATED = 'WORKSHOP_ASSOCIATED' as const;

export type WorkshopFlowIdentity = {
  userId: string | null;
  generation: number;
  bikeId?: string;
};

export type WorkshopFlowState = {
  identity: WorkshopFlowIdentity;
  credential: string;
  workshop: WorkshopProfile | null;
  provenance: typeof WORKSHOP_ASSOCIATED | null;
};

export function createWorkshopFlowState(identity: WorkshopFlowIdentity): WorkshopFlowState {
  return {
    identity,
    credential: '',
    workshop: null,
    provenance: null,
  };
}

export function normalizeWorkshopCredential(value: string) {
  const normalized = value.trim();
  return /^RAHAL-WQR-[A-Za-z0-9_-]{43}$/.test(normalized) ? normalized : '';
}

/**
 * A response from a future generated resolve endpoint must be checked against
 * the account that initiated the request before it can update the flow.
 */
export function isCurrentWorkshopIdentity(
  captured: WorkshopFlowIdentity,
  current: WorkshopFlowIdentity,
) {
  return captured.userId === current.userId && captured.generation === current.generation;
}

export function clearWorkshopCredential(state: WorkshopFlowState, identity: WorkshopFlowIdentity) {
  return createWorkshopFlowState(identity);
}

/** Durable outbox entries must never contain a workshop bearer credential. */
export function stripWorkshopCredential<T extends { workshopQrCredential?: string }>(request: T) {
  const { workshopQrCredential: _workshopQrCredential, ...safeRequest } = request;
  return safeRequest as Omit<T, 'workshopQrCredential'>;
}