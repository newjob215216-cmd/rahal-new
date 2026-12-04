export type AiPlan = "FREE" | "PLUS" | string;
export type AiCostConfiguration = Record<string, { cost: number; enabled: boolean }>;

export type AiCreditSnapshot = {
  remaining: number;
  used?: number;
  allowance?: number;
  plan?: AiPlan;
  periodStart?: string;
  resetAt?: string;
  nextResetAt?: string;
  serverTime?: string;
};

export type AiErrorKind = "credits" | "rate_limit" | "unauthorized" | "unavailable" | "generic";

export function aiErrorKind(error: unknown): AiErrorKind {
  const status = typeof error === "object" && error !== null && "status" in error
    ? (error as { status?: unknown }).status
    : undefined;
  const data = typeof error === "object" && error !== null && "data" in error
    ? (error as { data?: { code?: unknown } }).data : undefined;
  if (status === 402 || data?.code === "AI_CREDITS_EXHAUSTED") return "credits";
  if (status === 429) return "rate_limit";
  if (status === 401 || status === 403) return "unauthorized";
  if (typeof status === "number" && status >= 500) return "unavailable";
  return "generic";
}

/**
 * A request id is replay-safe only when the client cannot establish whether
 * the server committed the operation. Known HTTP outcomes (including 5xx
 * provider/refund responses) must receive a fresh id on retry because the
 * server records those ids as REFUNDED or otherwise terminal.
 */
export function shouldReuseRequestId(error: unknown) {
  const status = typeof error === "object" && error !== null && "status" in error
    ? (error as { status?: unknown }).status
    : undefined;
  if (typeof status === "number") return false;
  if (error instanceof TypeError) return true;
  return error instanceof Error && /network|fetch|offline|connection|abort/i.test(error.message);
}

export function aiContextKey(motorcycleId?: string | null) {
  return motorcycleId?.trim() || "general";
}

export function canSpendCredits(snapshot: AiCreditSnapshot | null, expectedCost?: number) {
  return expectedCost === undefined || snapshot === null || snapshot.remaining >= expectedCost;
}

/** The server response is the only source of operation prices. */
export function configuredCreditCost(
  costs: AiCostConfiguration | null,
  operation: string,
) {
  const entry = costs?.[operation];
  return entry?.enabled && Number.isFinite(entry.cost) && entry.cost > 0 ? entry.cost : undefined;
}

export function formatResetLabel(resetAt: string | undefined, locale: string) {
  if (!resetAt) return null;
  const date = new Date(resetAt);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}