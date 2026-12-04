import { and, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { isDeployedRuntime } from "./deploymentRuntime";
import { lockGarageOwner } from "./garageAccess";

export const CREDIT_PERIOD_DAYS = 30;
export const WELCOME_CREDITS = 10;
export const FREE_CREDITS = 30;
export const PLUS_CREDITS = 130;
export const PLUS_CYCLE_BONUS = 10;
export const FREE_CREDIT_CAP = 40;
export const PLUS_CREDIT_CAP = 140;
export const DEVELOPMENT_MOCK_CREDITS = 500;

export function developmentMockCreditsEnabled() {
  return process.env.NODE_ENV === "development" && !isDeployedRuntime();
}

export const DEFAULT_CREDIT_COSTS: Record<string, number> = {
  TEXT_SIMPLE: 1,
  TEXT_MANUFACTURER: 2,
  IMAGE_ANALYSIS: 5,
  RECEIPT_OCR: 5,
  DASHBOARD_IMAGE: 5,
  DOCUMENT_ANALYSIS: 5,
  SOUND_ANALYSIS: 5,
  ADVANCED_MULTI_SOURCE: 5,
  VOICE_TRANSCRIPTION: 1,
};

export class CreditError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

type Tables = {
  usersTable: any;
  aiCreditAccountsTable: any;
  aiCreditCostsTable: any;
  aiCreditOperationsTable: any;
  aiCreditLedgerTable: any;
  billingEntitlementsTable: any;
  billingSubscriptionsTable: any;
};

function plusStatus(status: unknown) {
  return ["ACTIVE", "GRACE_PERIOD", "PAST_DUE", "CANCELED"].includes(String(status));
}

async function isPlus(tx: any, t: Tables, userId: string, now: Date) {
  const entitlement = await tx.select({ id: t.billingEntitlementsTable.id })
    .from(t.billingEntitlementsTable)
    .where(and(
      eq(t.billingEntitlementsTable.userId, userId),
      eq(t.billingEntitlementsTable.kind, "premium_ai"),
      eq(t.billingEntitlementsTable.status, "ACTIVE"),
      sql`(${t.billingEntitlementsTable.validUntil} is null or ${t.billingEntitlementsTable.validUntil} > ${now})`,
    )).limit(1);
  if (entitlement.length) return true;
  const subscriptions = await tx.select({
    status: t.billingSubscriptionsTable.status,
    currentPeriodEndsAt: t.billingSubscriptionsTable.currentPeriodEndsAt,
  }).from(t.billingSubscriptionsTable).where(eq(t.billingSubscriptionsTable.userId, userId));
  return subscriptions.some((row: any) => plusStatus(row.status) &&
    row.currentPeriodEndsAt && new Date(row.currentPeriodEndsAt) > now);
}

function periodEnd(start: Date) {
  return new Date(start.getTime() + CREDIT_PERIOD_DAYS * 24 * 60 * 60 * 1000);
}

function stableFreeCycle(createdAt: Date, now: Date) {
  const start = new Date(createdAt);
  start.setUTCFullYear(now.getUTCFullYear(), now.getUTCMonth(), 1);
  start.setUTCHours(0, 0, 0, 0);
  if (start > now) start.setUTCMonth(start.getUTCMonth() - 1);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  return { start, end };
}

async function appendLedger(tx: any, t: Tables, values: {
  userId: string;
  operationId?: string | null;
  entryType: string;
  amount: number;
  balanceAfter: number;
  metadata?: Record<string, unknown>;
}) {
  await tx.insert(t.aiCreditLedgerTable).values({
    id: randomUUID(),
    userId: values.userId,
    operationId: values.operationId ?? null,
    entryType: values.entryType,
    amount: values.amount,
    balanceAfter: values.balanceAfter,
    metadata: values.metadata ?? {},
  });
}

async function refundReservedForRenewal(tx: any, t: Tables, userId: string, account: any, now: Date) {
  const pending = await tx.select().from(t.aiCreditOperationsTable).where(and(
    eq(t.aiCreditOperationsTable.userId, userId),
    eq(t.aiCreditOperationsTable.status, "RESERVED"),
  )).for("update");
  let balance = Number(account.balance);
  let reserved = Number(account.reserved);
  for (const operation of pending) {
    balance += Number(operation.cost);
    reserved -= Number(operation.cost);
    await tx.update(t.aiCreditOperationsTable).set({
      status: "REFUNDED", errorCode: "CREDIT_CYCLE_ROLLED", refundedAt: now,
    }).where(eq(t.aiCreditOperationsTable.id, operation.id));
    await appendLedger(tx, t, {
      userId, operationId: operation.id, entryType: "REFUND",
      amount: Number(operation.cost), balanceAfter: balance,
      metadata: { requestId: operation.requestId, errorCode: "CREDIT_CYCLE_ROLLED" },
    });
  }
  return { balance, reserved };
}

/**
 * Locks and refreshes one account. Renewal starts at the authoritative
 * server time, not at a calendar boundary. Unused credits roll into the
 * next cycle, bounded by the presentation's cap.
 */
export async function ensureCreditAccount(tx: any, t: Tables, userId: string, now = new Date()) {
  await lockGarageOwner(tx, t, userId, true);
  const plus = await isPlus(tx, t, userId, now);
  const developmentMock = userId === "dev_local_tester" && developmentMockCreditsEnabled();
  const plan = plus ? "PLUS" : "FREE";
  const allowance = developmentMock ? DEVELOPMENT_MOCK_CREDITS : plus ? PLUS_CREDITS : FREE_CREDITS;
  const cycleBonus = plus ? PLUS_CYCLE_BONUS : 0;
  const cap = developmentMock ? DEVELOPMENT_MOCK_CREDITS : plus ? PLUS_CREDIT_CAP : FREE_CREDIT_CAP;
  const accountId = `ai-credits:${userId}`;
  const existedBefore = (await tx.select({ id: t.aiCreditAccountsTable.id })
    .from(t.aiCreditAccountsTable).where(eq(t.aiCreditAccountsTable.userId, userId)).limit(1)).length > 0;
  const user = (await tx.select({ createdAt: t.usersTable.createdAt }).from(t.usersTable)
    .where(eq(t.usersTable.id, userId)).limit(1))[0];
  const freeCycle = stableFreeCycle(user?.createdAt ? new Date(user.createdAt) : now, now);
  const subscription = plus
    ? (await tx.select({ currentPeriodEndsAt: t.billingSubscriptionsTable.currentPeriodEndsAt })
      .from(t.billingSubscriptionsTable)
      .where(and(eq(t.billingSubscriptionsTable.userId, userId), sql`${t.billingSubscriptionsTable.currentPeriodEndsAt} > ${now}`))
      .orderBy(sql`${t.billingSubscriptionsTable.currentPeriodEndsAt} desc`).limit(1))[0]
    : null;
  const initialStart = subscription?.currentPeriodEndsAt
    ? new Date(new Date(subscription.currentPeriodEndsAt).getTime() - CREDIT_PERIOD_DAYS * 24 * 60 * 60 * 1000)
    : freeCycle.start;
  const initialEnd = subscription?.currentPeriodEndsAt ? new Date(subscription.currentPeriodEndsAt) : freeCycle.end;
  await tx.insert(t.aiCreditAccountsTable).values({
    id: accountId,
    userId,
    plan,
    periodStartedAt: initialStart,
    periodEndsAt: initialEnd,
    allowance,
    cap,
    grantTotal: allowance + cycleBonus,
    cycleAllowance: allowance + cycleBonus,
    balance: allowance + cycleBonus,
    reserved: 0,
    welcomeGranted: plus || developmentMock,
    updatedAt: now,
  }).onConflictDoNothing();
  let account = (await tx.select().from(t.aiCreditAccountsTable)
    .where(eq(t.aiCreditAccountsTable.userId, userId)).for("update"))[0];
  if (!account) throw new CreditError(409, "ACCOUNT_NOT_SYNCHRONIZED", "Account must be synchronized before using AI");
  if (!existedBefore) {
    await appendLedger(tx, t, {
      userId, entryType: "PERIOD_GRANT", amount: allowance + cycleBonus, balanceAfter: Number(account.balance),
      metadata: { plan, cycle: plan === "PLUS" ? "PROVIDER_PERIOD" : "ACCOUNT_MONTH", cycleBonus, initial: true, carryOver: false, cap },
    });
  }

  const expired = new Date(account.periodEndsAt) <= now;
  const planChanged = account.plan !== plan;
  if (expired) {
    // A reservation may have been held while the provider was processing at
    // the cycle boundary. Never zero it: refund the operation and let that
    // request safely retry in the new cycle.
    const renewed = await refundReservedForRenewal(tx, t, userId, account, now);
    const cycle = plan === "PLUS" && subscription?.currentPeriodEndsAt
      ? { start: new Date(new Date(subscription.currentPeriodEndsAt).getTime() - CREDIT_PERIOD_DAYS * 24 * 60 * 60 * 1000), end: new Date(subscription.currentPeriodEndsAt) }
      : plan === "FREE" ? stableFreeCycle(user?.createdAt ? new Date(user.createdAt) : now, now) : { start: now, end: periodEnd(now) };
    const available = Math.max(renewed.balance, Math.min(cap, renewed.balance + allowance + cycleBonus));
    const carryOver = Math.min(cap, Math.max(0, renewed.balance));
    const grant = Math.max(0, available - renewed.balance);
    await tx.update(t.aiCreditAccountsTable).set({
      plan, allowance, cap, grantTotal: Number(account.grantTotal ?? account.allowance) + grant,
      balance: available, reserved: 0,
      retainedCeiling: available, cycleAllowance: allowance + cycleBonus,
      periodStartedAt: cycle.start, periodEndsAt: cycle.end, updatedAt: now,
    }).where(eq(t.aiCreditAccountsTable.id, account.id));
    account = {
      ...account, plan, allowance, cap, grantTotal: Number(account.grantTotal ?? account.allowance) + grant,
      balance: available, reserved: 0, periodStartedAt: cycle.start, periodEndsAt: cycle.end,
      retainedCeiling: available, cycleAllowance: allowance + cycleBonus,
    };
    await appendLedger(tx, t, {
      userId, entryType: "PERIOD_GRANT", amount: grant, balanceAfter: available,
      metadata: { plan, cycle: "30_DAY", carryOver, cap },
    });
  } else if (planChanged) {
    // Reconcile the active cycle to the new allowance without erasing valid
    // unused credits. This preserves credits already carried into the cycle,
    // while the new presentation cap remains authoritative.
    const previouslyFunded = Number(account.cycleAllowance) ||
      Number(account.allowance) + (account.plan === "PLUS" ? PLUS_CYCLE_BONUS : 0);
    const cycleAllowance = Math.max(previouslyFunded, allowance + cycleBonus);
    const allowanceDelta = Math.max(0, allowance + cycleBonus - previouslyFunded);
    const maximumAvailable = Math.max(0, cap - Number(account.reserved));
    const balance = Math.max(Number(account.balance), Math.min(maximumAvailable, Number(account.balance) + allowanceDelta));
    const retainedCeiling = Math.max(Number(account.retainedCeiling ?? 0), balance + Number(account.reserved));
    const grant = balance - Number(account.balance);
    await tx.update(t.aiCreditAccountsTable).set({ plan, allowance, cap, balance, retainedCeiling, cycleAllowance, updatedAt: now })
      .where(eq(t.aiCreditAccountsTable.id, account.id));
    await appendLedger(tx, t, {
      userId, entryType: "PERIOD_GRANT", amount: grant,
      balanceAfter: balance,
      metadata: { plan, transition: `${account.plan}_TO_${plan}`, allowanceDelta, cap },
    });
    account = {
      ...account,
      plan,
      allowance,
      cap,
      balance,
      retainedCeiling, cycleAllowance,
      grantTotal: Number(account.grantTotal ?? account.allowance) + Math.max(0, grant),
    };
    if (grant > 0) {
      await tx.update(t.aiCreditAccountsTable).set({ grantTotal: account.grantTotal })
        .where(eq(t.aiCreditAccountsTable.id, account.id));
    }
  }

  // Existing free accounts receive this exactly once.  It is not re-added on
  // renewal and PLUS accounts never receive the welcome grant.
  if (!account.welcomeGranted && plan === "FREE") {
    const amount = Math.min(WELCOME_CREDITS, Math.max(0, cap - Number(account.balance)));
    const balance = Number(account.balance) + amount;
    await tx.update(t.aiCreditAccountsTable).set({ balance, welcomeGranted: true, updatedAt: now })
      .where(eq(t.aiCreditAccountsTable.id, account.id));
    await appendLedger(tx, t, {
      userId, entryType: "WELCOME_GRANT", amount, balanceAfter: balance,
      metadata: { oneTime: true },
    });
    account = { ...account, balance, grantTotal: Number(account.grantTotal ?? account.allowance) + amount, welcomeGranted: true };
    await tx.update(t.aiCreditAccountsTable).set({ grantTotal: account.grantTotal }).where(eq(t.aiCreditAccountsTable.id, account.id));
  }
  return account;
}

/** Provision only through the development mock middleware; never accepts arbitrary identities. */
export async function provisionDevelopmentMockCredits(tx: any, t: Tables, now = new Date()) {
  if (!developmentMockCreditsEnabled()) return;
  const userId = "dev_local_tester";
  const account = await ensureCreditAccount(tx, t, userId, now);
  const reserved = Number(account.reserved ?? 0);
  const cap = Math.max(DEVELOPMENT_MOCK_CREDITS, reserved);
  if (Number(account.cap) >= cap && Number(account.allowance) >= DEVELOPMENT_MOCK_CREDITS) return;
  const balance = Math.max(0, Math.min(cap - reserved, Number(account.balance ?? 0)));
  const target = cap - reserved;
  const grant = target - balance;
  const grantTotal = Number(account.grantTotal ?? account.allowance) + Math.max(0, grant);
  await tx.update(t.aiCreditAccountsTable).set({
    cap, balance: target, allowance: DEVELOPMENT_MOCK_CREDITS, grantTotal, plan: "FREE", updatedAt: now,
  }).where(eq(t.aiCreditAccountsTable.id, account.id));
  if (grant > 0) {
    await appendLedger(tx, t, {
      userId, entryType: "PERIOD_GRANT", amount: grant, balanceAfter: target,
      metadata: { developmentOnly: true, fixedIdentity: true, oneTimeTopUp: true, cap },
    });
  }
}

export async function creditCost(tx: any, t: Tables, operation: string) {
  const configured = await tx.select({ cost: t.aiCreditCostsTable.cost, enabled: t.aiCreditCostsTable.enabled })
    .from(t.aiCreditCostsTable).where(eq(t.aiCreditCostsTable.operation, operation)).limit(1);
  if (configured.length && configured[0].enabled) return Number(configured[0].cost);
  if (configured.length && !configured[0].enabled) throw new CreditError(503, "AI_OPERATION_UNAVAILABLE", "This AI operation is unavailable");
  const fallback = DEFAULT_CREDIT_COSTS[operation];
  if (!fallback) throw new CreditError(400, "UNKNOWN_AI_OPERATION", "Unknown AI operation");
  return fallback;
}

export async function reserveCredits(tx: any, t: Tables, input: {
  userId: string;
  requestId: string;
  requestHash?: string;
  operation: string;
  motorcycleId?: string;
  conversationId?: string;
  now?: Date;
}) {
  await lockGarageOwner(tx, t, input.userId);
  const requestId = input.requestId.trim().slice(0, 200);
  if (!requestId) throw new CreditError(400, "IDEMPOTENCY_KEY_REQUIRED", "A unique requestId is required");
  const existing = (await tx.select().from(t.aiCreditOperationsTable).where(and(
    eq(t.aiCreditOperationsTable.userId, input.userId),
    eq(t.aiCreditOperationsTable.requestId, requestId),
  )).limit(1))[0];
  if (existing) {
    if (existing.operation !== input.operation) {
      throw new CreditError(409, "IDEMPOTENCY_KEY_REUSED", "requestId was already used for another operation");
    }
    if (input.requestHash && existing.requestHash && existing.requestHash !== input.requestHash) {
      throw new CreditError(409, "IDEMPOTENCY_KEY_REUSED", "requestId was already used for another request");
    }
    return { duplicate: true, operation: existing };
  }
  const now = input.now ?? new Date();
  const account = await ensureCreditAccount(tx, t, input.userId, now);
  const cost = await creditCost(tx, t, input.operation);
  if (Number(account.balance) < cost) {
    throw new CreditError(402, "AI_CREDITS_EXHAUSTED", "AI credits are exhausted; upgrade or wait for your next reset");
  }
  // Balance is the available (non-reserved) amount. The additional reserved
  // column makes the invariant explicit and protects concurrent requests.
  const balance = Number(account.balance) - cost;
  const reserved = Number(account.reserved) + cost;
  const operationId = randomUUID();
  await tx.update(t.aiCreditAccountsTable).set({ balance, reserved, updatedAt: now })
    .where(eq(t.aiCreditAccountsTable.id, account.id));
  await tx.insert(t.aiCreditOperationsTable).values({
    id: operationId, userId: input.userId, requestId, requestHash: input.requestHash ?? "", operation: input.operation, cost,
    status: "RESERVED", motorcycleId: input.motorcycleId ?? null,
    conversationId: input.conversationId ?? null, createdAt: now,
    });
  await appendLedger(tx, t, {
    userId: input.userId, operationId, entryType: "RESERVE", amount: -cost,
    balanceAfter: balance, metadata: { requestId, operation: input.operation },
  });
  return { duplicate: false, operation: { id: operationId, userId: input.userId, requestId, operation: input.operation, cost, status: "RESERVED", response: null } };
}

export async function increaseReservation(tx: any, t: Tables, userId: string, operationId: string, operation: string) {
  await lockGarageOwner(tx, t, userId, true);
  const row = (await tx.select().from(t.aiCreditOperationsTable).where(and(
    eq(t.aiCreditOperationsTable.id, operationId), eq(t.aiCreditOperationsTable.userId, userId),
  )).limit(1))[0];
  if (!row || row.status !== "RESERVED") throw new CreditError(409, "CREDIT_RESERVATION_INVALID", "Credit reservation is invalid");
  const target = await creditCost(tx, t, operation);
  const delta = target - Number(row.cost);
  if (delta <= 0) return row;
  const account = (await tx.select().from(t.aiCreditAccountsTable).where(eq(t.aiCreditAccountsTable.userId, userId)).for("update"))[0];
  if (!account || Number(account.balance) < delta) throw new CreditError(402, "AI_CREDITS_EXHAUSTED", "AI credits are exhausted; upgrade or wait for your next reset");
  const balance = Number(account.balance) - delta;
  await tx.update(t.aiCreditAccountsTable).set({
    balance, reserved: Number(account.reserved) + delta, updatedAt: new Date(),
  }).where(eq(t.aiCreditAccountsTable.id, account.id));
  await tx.update(t.aiCreditOperationsTable).set({ cost: target }).where(eq(t.aiCreditOperationsTable.id, operationId));
  await appendLedger(tx, t, {
    userId, operationId, entryType: "RESERVE", amount: -delta, balanceAfter: balance,
    metadata: { operation, upgradedReservation: true },
  });
  return { ...row, cost: target };
}

export async function commitCredits(tx: any, t: Tables, userId: string, operationId: string, response?: unknown) {
  await lockGarageOwner(tx, t, userId, true);
  const operation = (await tx.select().from(t.aiCreditOperationsTable).where(and(
    eq(t.aiCreditOperationsTable.id, operationId), eq(t.aiCreditOperationsTable.userId, userId),
  )).limit(1))[0];
  if (!operation) throw new CreditError(404, "CREDIT_OPERATION_NOT_FOUND", "Credit operation not found");
  if (operation.status === "COMMITTED") return operation;
  if (operation.status === "REFUNDED") throw new CreditError(409, "CREDIT_OPERATION_REFUNDED", "Credit operation was refunded");
  const account = (await tx.select().from(t.aiCreditAccountsTable).where(eq(t.aiCreditAccountsTable.userId, userId)).for("update"))[0];
  if (!account || Number(account.reserved) < Number(operation.cost)) throw new CreditError(409, "CREDIT_RESERVATION_INVALID", "Credit reservation is invalid");
  const now = new Date();
  await tx.update(t.aiCreditAccountsTable).set({ reserved: Number(account.reserved) - Number(operation.cost), updatedAt: now })
    .where(eq(t.aiCreditAccountsTable.id, account.id));
  await tx.update(t.aiCreditOperationsTable).set({ status: "COMMITTED", response: response ?? null, committedAt: now })
    .where(eq(t.aiCreditOperationsTable.id, operationId));
  await appendLedger(tx, t, {
    userId, operationId, entryType: "COMMIT", amount: 0, balanceAfter: Number(account.balance),
    metadata: { requestId: operation.requestId },
  });
  return { ...operation, status: "COMMITTED", response };
}

export async function refundCredits(tx: any, t: Tables, userId: string, operationId: string, errorCode = "AI_PROVIDER_ERROR") {
  await lockGarageOwner(tx, t, userId);
  const operation = (await tx.select().from(t.aiCreditOperationsTable).where(and(
    eq(t.aiCreditOperationsTable.id, operationId), eq(t.aiCreditOperationsTable.userId, userId),
  )).limit(1))[0];
  if (!operation) throw new CreditError(404, "CREDIT_OPERATION_NOT_FOUND", "Credit operation not found");
  if (operation.status === "REFUNDED") return operation;
  if (operation.status === "COMMITTED") return operation;
  const account = (await tx.select().from(t.aiCreditAccountsTable).where(eq(t.aiCreditAccountsTable.userId, userId)).for("update"))[0];
  if (!account || Number(account.reserved) < Number(operation.cost)) throw new CreditError(409, "CREDIT_RESERVATION_INVALID", "Credit reservation is invalid");
  const now = new Date();
  const balance = Number(account.balance) + Number(operation.cost);
  await tx.update(t.aiCreditAccountsTable).set({ balance, reserved: Number(account.reserved) - Number(operation.cost), updatedAt: now })
    .where(eq(t.aiCreditAccountsTable.id, account.id));
  await tx.update(t.aiCreditOperationsTable).set({ status: "REFUNDED", errorCode, refundedAt: now })
    .where(eq(t.aiCreditOperationsTable.id, operationId));
  await appendLedger(tx, t, {
    userId, operationId, entryType: "REFUND", amount: Number(operation.cost),
    balanceAfter: balance, metadata: { requestId: operation.requestId, errorCode },
  });
  return { ...operation, status: "REFUNDED" };
}

export async function creditState(tx: any, t: Tables, userId: string, now = new Date()) {
  const account = await ensureCreditAccount(tx, t, userId, now);
  return creditStateFromAccount(tx, t, account);
}

export async function creditStateFromAccount(tx: any, t: Tables, account: any) {
  const configuredCosts = await tx.select().from(t.aiCreditCostsTable);
  const costs = Object.fromEntries(configuredCosts.map((row: any) => [
    row.operation, { cost: Number(row.cost), enabled: Boolean(row.enabled) },
  ]));
  return {
    plan: account.plan,
    presentationPlan: account.plan === "PLUS" ? "GOLD" : "SILVER",
    remaining: Number(account.balance),
    reserved: Number(account.reserved),
    allowance: Number(account.allowance),
    cap: Number(account.cap ?? (account.plan === "PLUS" ? PLUS_CREDIT_CAP : FREE_CREDIT_CAP)),
    welcomeGranted: Boolean(account.welcomeGranted),
    periodStartedAt: new Date(account.periodStartedAt).toISOString(),
    periodEndsAt: new Date(account.periodEndsAt).toISOString(),
    nextResetAt: new Date(account.periodEndsAt).toISOString(),
    costs,
  };
}