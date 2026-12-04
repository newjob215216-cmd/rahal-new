import type { MaintenanceApplicability, MaintenanceCompletionRequest, MaintenanceItem } from '@workspace/api-client-react';

export type MaintenanceContextDimensions = {
  variant?: string;
  market?: string;
  language?: string;
};

const SEVERE_USE_KEY_PATTERN = /^[a-z][a-z0-9_.:-]{0,63}$/;

/** Only manufacturer-evidenced, API-safe condition keys reach the server. */
export function supportedSevereUseConditions(item: unknown): string[] {
  if (!item || typeof item !== 'object') return [];
  const values = (item as { supportedSevereUseConditions?: unknown }).supportedSevereUseConditions;
  if (!Array.isArray(values)) return [];
  return [...new Set(values.filter((value): value is string => typeof value === 'string')
    .map((value) => value.trim()).filter((value) => SEVERE_USE_KEY_PATTERN.test(value)))].sort();
}

export function normalizeSevereUseConditions(input?: readonly string[], supported?: readonly string[]) {
  const allowed = supported ? new Set(supported) : undefined;
  return [...new Set((input ?? []).map((value) => value.trim()).filter((value) => SEVERE_USE_KEY_PATTERN.test(value) && (!allowed || allowed.has(value))))]
    .sort();
}

/** The persisted motorcycle setting is shared by every current rule on that motorcycle. */
export function conditionsForBike(input: readonly string[] | undefined, items: readonly unknown[]) {
  const supported = items.flatMap((item) => supportedSevereUseConditions(item));
  return normalizeSevereUseConditions(input, supported);
}

/** The API only accepts an applicability triple when every dimension is known. */
export function normalizeMaintenanceContext(input?: MaintenanceContextDimensions): MaintenanceContextDimensions {
  const variant = input?.variant?.trim();
  const market = input?.market?.trim();
  const language = input?.language?.trim();
  if (!variant || !market || !language) return {};
  return { variant, market, language };
}

export function applicabilityQuery(input?: MaintenanceContextDimensions) {
  const context = normalizeMaintenanceContext(input);
  return Object.keys(context).length === 3 ? context : undefined;
}

export function maintenanceContextQuery(
  input?: MaintenanceContextDimensions,
  severeUseConditions?: readonly string[],
) {
  const conditions = normalizeSevereUseConditions(severeUseConditions);
  return {
    ...(applicabilityQuery(input) ?? {}),
    ...(conditions.length ? { severeUseConditions: conditions } : {}),
  };
}

export function findMaintenanceItem<T extends Pick<MaintenanceItem, 'ruleId' | 'eventKey'>>(
  overview: { motorcycle: { id: string }; items: T[] },
  motorcycleId: string,
  ruleId: string,
  eventKey: string,
) {
  if (overview.motorcycle.id !== motorcycleId) return undefined;
  return overview.items.find((item) => item.ruleId === ruleId && item.eventKey === eventKey);
}

export const COMPLETION_DISABLED_STATUSES = new Set([
  'INSUFFICIENT_EVIDENCE',
  'CONFLICTING_EVIDENCE',
  'NOT_APPLICABLE',
  'COMPLETED',
]);

export function completionDisabledReason(status: string) {
  return COMPLETION_DISABLED_STATUSES.has(status) ? status : undefined;
}

export type MaintenanceOutboxState = 'pending' | 'sending' | 'conflict';
export type MaintenanceIdentity = { userId: string | null; generation: number; key: string };

export type MaintenanceOutboxEntry = {
  motorcycleId: string;
  request: MaintenanceCompletionRequest;
  state: MaintenanceOutboxState;
  attempts: number;
  lastErrorCode?: string;
  lastErrorMessage?: string;
  createdAt: string;
  updatedAt: string;
  sentAt?: string;
  acknowledgedAt?: string;
};

export function hydrateOutbox(entries: MaintenanceOutboxEntry[], now = new Date().toISOString()) {
  return entries.map((entry) => entry.state === 'sending'
    ? { ...entry, state: 'pending' as const, updatedAt: now }
    : entry);
}

export function replayCandidates(entries: MaintenanceOutboxEntry[]) {
  return entries.filter((entry) => entry.state !== 'conflict');
}

export function visibleConflicts(entries: MaintenanceOutboxEntry[], motorcycleId: string, ruleId?: string, eventKey?: string) {
  return entries.filter((entry) =>
    entry.state === 'conflict' &&
    !entry.acknowledgedAt &&
    entry.motorcycleId === motorcycleId &&
    (!ruleId || entry.request.ruleId === ruleId) &&
    (!eventKey || entry.request.eventKey === eventKey));
}

export function mergeMaintenanceCache<T>(
  saved: Record<string, T>,
  inMemory: Record<string, T>,
  motorcycleId: string,
  value: T,
) {
  return { ...saved, ...inMemory, [motorcycleId]: value };
}

export function acceptsMaintenanceGeneration(
  capturedUserId: string | null,
  capturedGeneration: number,
  currentUserId: string | null,
  currentGeneration: number,
) {
  return capturedUserId === currentUserId && capturedGeneration === currentGeneration;
}

export function acceptsMaintenanceIdentity(captured: MaintenanceIdentity, current: MaintenanceIdentity) {
  return captured.userId === current.userId && captured.generation === current.generation && captured.key === current.key;
}

let outboxMutex = Promise.resolve();

/** Serializes every mobile maintenance outbox read/modify/write and replay. */
export function withMaintenanceOutboxLock<T>(work: () => Promise<T>): Promise<T> {
  const next = outboxMutex.then(work, work);
  outboxMutex = next.then(() => undefined, () => undefined);
  return next;
}

/** Deliberately consumes background replay failures while leaving state reporting to the caller. */
export function consumeMaintenanceReplay(promise: Promise<unknown>, onError: (error: unknown) => void) {
  void promise.catch(onError);
}

export function canonicalCompletionRequest(
  motorcycleId: string,
  item: MaintenanceItem,
  applicability: MaintenanceApplicability,
  revision: number,
  currentMileage: number,
  completion: {
    operationId: string;
    completionDate: string;
    completionMileage: number;
    performedWork: string;
    parts?: string[];
    notes?: string;
    severeUseConditions?: string[];
    workshopQrCredential?: string;
  },
): MaintenanceCompletionRequest {
  return {
    operationId: completion.operationId,
    ruleId: item.ruleId,
    ruleKey: item.ruleKey,
    eventKey: item.eventKey,
    expectedRevision: revision,
    expectedStateToken: `${revision}:${currentMileage}`,
    applicability,
    completionDate: completion.completionDate,
    completionMileage: completion.completionMileage,
    performedWork: completion.performedWork,
    ...(completion.parts?.length ? { parts: completion.parts } : {}),
    ...(completion.notes?.trim() ? { notes: completion.notes.trim() } : {}),
    ...(completion.severeUseConditions?.length ? { severeUseConditions: completion.severeUseConditions } : {}),
    ...(completion.workshopQrCredential ? { workshopQrCredential: completion.workshopQrCredential } : {}),
  };
}