import { Router, type IRouter, type Request, type Response } from "express";
import { and, desc, eq } from "drizzle-orm";
import { createHash, randomUUID } from "node:crypto";
import { authenticatedUserId } from "../lib/authenticatedUser";
import {
  billingAccountToken,
  billingReadiness,
  BillingProviderUnavailableError,
  configuredProductType,
  getBillingProviderAdapter,
  isBillingProviderName,
  type BillingProviderName,
  type VerifiedBillingTransaction,
} from "../lib/billingProviders";
import { garageAccessState, lockGarageOwner, reconcileGarageClassifications } from "../lib/garageAccess";

const router: IRouter = Router();

function requireUser(req: Request, res: Response) {
  const userId = authenticatedUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  return userId;
}

function eventVersion(value: unknown) {
  return Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : 0;
}

function eventHash(provider: BillingProviderName, item: VerifiedBillingTransaction) {
  return createHash("sha256").update(JSON.stringify({
    provider, transaction: item.providerTransactionId, product: item.productId,
    event: item.providerEventId ?? null, originalTransactionId: item.originalTransactionId ?? null,
    time: date(item.providerEventTime).toISOString(), version: eventVersion(item.providerEventVersion),
    status: item.status ?? "ACTIVE", quantity: Number(item.quantity ?? 1),
    purchaseType: item.purchaseType ?? null, purchasedAt: item.purchasedAt ? date(item.purchasedAt).toISOString() : null,
    subscriptionId: item.subscriptionId ?? null, subscriptionStatus: item.subscriptionStatus ?? null,
    currentPeriodEndsAt: item.currentPeriodEndsAt ? date(item.currentPeriodEndsAt).toISOString() : null,
    canceledAt: item.canceledAt ? date(item.canceledAt).toISOString() : null,
  })).digest("hex");
}

function compareProviderOrder(version: number, eventTime: Date, priorVersion: number, priorTime: Date) {
  if (version !== priorVersion) return version > priorVersion ? 1 : -1;
  if (eventTime.getTime() !== priorTime.getTime()) return eventTime.getTime() > priorTime.getTime() ? 1 : -1;
  return 0;
}

function date(value: unknown, fallback = new Date()) {
  const parsed = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function plusIsGranting(status: string, expiresAt: Date | null | undefined, now = new Date()) {
  return ["ACTIVE", "GRACE_PERIOD", "CANCELED"].includes(status) &&
    Boolean(expiresAt && expiresAt > now);
}

export class BillingEventOrderError extends Error {
  code = "STALE_PROVIDER_EVENT";
}

export async function applyVerifiedTransaction(
  tx: any,
  t: any,
  userId: string,
  provider: BillingProviderName,
  verified: VerifiedBillingTransaction,
) {
  if (!verified.providerTransactionId || !verified.productId || !verified.providerEventTime) {
    throw new Error("Provider returned an incomplete verification result");
  }
  const type = verified.purchaseType ?? configuredProductType(provider, verified.productId);
  if (!type) throw new Error("Provider product is not configured");
  const providerEventTime = date(verified.providerEventTime);
  const version = eventVersion(verified.providerEventVersion);
  const payloadHash = eventHash(provider, verified);
  const providerEventId = verified.providerEventId || `${verified.providerTransactionId}:${version}:${providerEventTime.toISOString()}`;
  const existing = (await tx.select().from(t.billingPurchasesTable).where(and(
    eq(t.billingPurchasesTable.provider, provider),
    eq(t.billingPurchasesTable.providerTransactionId, verified.providerTransactionId),
  )).limit(1))[0];
  if (existing && existing.userId !== userId) {
    const error = new Error("Provider transaction is already associated with another account");
    (error as any).code = "CROSS_ACCOUNT_TRANSACTION";
    throw error;
  }
  const existingEvent = (await tx.select().from(t.billingEventsTable).where(and(
    eq(t.billingEventsTable.provider, provider), eq(t.billingEventsTable.providerEventId, providerEventId),
  )).limit(1))[0];
  if (existingEvent) {
    if (existingEvent.payloadHash !== payloadHash) throw new BillingEventOrderError("Provider event replay has a different payload");
    return { duplicate: true, purchase: null };
  }
  if (existing) {
    if (compareProviderOrder(version, providerEventTime, Number(existing.providerEventVersion), new Date(existing.providerEventTime)) <= 0) {
      throw new BillingEventOrderError("Out-of-order provider event was rejected");
    }
  }
  const status = verified.status === "REFUNDED" ? "REFUNDED" :
    verified.status === "REVOKED" ? "REVOKED" : "ACTIVE";
  const quantity = Math.max(1, Math.floor(Number(verified.quantity ?? 1)));
  const purchaseId = existing?.id ?? `billing-purchase:${provider}:${verified.providerTransactionId}`;
  const purchaseValues = {
    id: purchaseId, userId, provider,
    providerEnvironment: verified.providerEnvironment ?? "PRODUCTION",
    providerTransactionId: verified.providerTransactionId,
    originalTransactionId: verified.originalTransactionId ?? null,
    productId: verified.productId, purchaseType: type, quantity, status,
    purchasedAt: date(verified.purchasedAt, providerEventTime),
    revokedAt: status === "ACTIVE" ? null : providerEventTime,
    providerEventTime, providerEventVersion: version,
    safeMetadata: verified.safeMetadata ? {
      source: "provider_verified",
      productId: verified.productId,
    } : { source: "provider_verified", productId: verified.productId },
    updatedAt: new Date(),
  };
  if (existing) {
    await tx.update(t.billingPurchasesTable).set(purchaseValues)
      .where(eq(t.billingPurchasesTable.id, existing.id));
  } else {
    await tx.insert(t.billingPurchasesTable).values({ ...purchaseValues, createdAt: new Date() });
  }
  await tx.insert(t.billingEventsTable).values({
    id: `billing-event:${provider}:${providerEventId}`,
    provider, providerEnvironment: verified.providerEnvironment ?? "PRODUCTION",
    providerEventId, providerTransactionId: verified.providerTransactionId,
    userId, eventType: status === "ACTIVE" ? (type === "PLUS_SUBSCRIPTION" ? "subscription_renewed" : "purchase_verified") :
      status === "REFUNDED" ? "purchase_refunded" : "subscription_revoked",
    providerEventTime, providerEventVersion: version, payloadHash,
    processingStatus: "PROCESSED", attemptCount: 1, receivedAt: new Date(),
  });

  if (type === "GARAGE_SLOT") {
    const entitlementId = `billing-entitlement:${purchaseId}:purchased_garage_slots`;
    await tx.insert(t.billingEntitlementsTable).values({
      id: entitlementId, userId, kind: "purchased_garage_slots", sourceType: "PURCHASE",
      sourceId: purchaseId, quantity, status: status === "ACTIVE" ? "ACTIVE" : "REVOKED",
      validUntil: null, updatedAt: new Date(),
    }).onConflictDoUpdate({
      target: [t.billingEntitlementsTable.userId, t.billingEntitlementsTable.sourceType, t.billingEntitlementsTable.sourceId, t.billingEntitlementsTable.kind],
      set: { quantity, status: status === "ACTIVE" ? "ACTIVE" : "REVOKED", updatedAt: new Date() },
    });
  } else {
    const subscriptionId = verified.subscriptionId || verified.originalTransactionId || verified.providerTransactionId;
    const subscriptionKey = `${provider}:${subscriptionId}`;
    const periodEnd = verified.currentPeriodEndsAt ? date(verified.currentPeriodEndsAt) : null;
    const subscriptionStatus = verified.subscriptionStatus || (status === "REVOKED" ? "REVOKED" : status === "REFUNDED" ? "EXPIRED" : "ACTIVE");
    const priorSubscription = (await tx.select().from(t.billingSubscriptionsTable).where(and(
      eq(t.billingSubscriptionsTable.provider, provider),
      eq(t.billingSubscriptionsTable.providerSubscriptionId, subscriptionId),
    )).limit(1))[0];
    if (priorSubscription && priorSubscription.userId !== userId) {
      const error = new Error("Provider subscription is already associated with another account");
      (error as any).code = "CROSS_ACCOUNT_SUBSCRIPTION";
      throw error;
    }
    if (priorSubscription && compareProviderOrder(
      version, providerEventTime, Number(priorSubscription.providerEventVersion), new Date(priorSubscription.providerEventTime),
    ) <= 0) {
      throw new BillingEventOrderError("Out-of-order subscription event was rejected");
    }
    const subId = priorSubscription?.id ?? `billing-subscription:${subscriptionKey}`;
    const subValues = {
      id: subId, userId, provider, providerSubscriptionId: subscriptionId,
      productId: verified.productId, status: subscriptionStatus,
      currentPeriodEndsAt: periodEnd, canceledAt: verified.canceledAt ? date(verified.canceledAt) : null,
      providerEventTime, providerEventVersion: version, updatedAt: new Date(),
    };
    if (priorSubscription) await tx.update(t.billingSubscriptionsTable).set(subValues).where(eq(t.billingSubscriptionsTable.id, subId));
    else await tx.insert(t.billingSubscriptionsTable).values({ ...subValues, createdAt: new Date() });
    const grant = plusIsGranting(subscriptionStatus, periodEnd);
    for (const kind of ["plus_subscription", "premium_ai"] as const) {
      await tx.insert(t.billingEntitlementsTable).values({
        id: `billing-entitlement:${subId}:${kind}`, userId, kind, sourceType: "SUBSCRIPTION",
        sourceId: subId, quantity: 1, status: grant ? "ACTIVE" : "REVOKED",
        validUntil: periodEnd, updatedAt: new Date(),
      }).onConflictDoUpdate({
        target: [t.billingEntitlementsTable.userId, t.billingEntitlementsTable.sourceType, t.billingEntitlementsTable.sourceId, t.billingEntitlementsTable.kind],
        set: { status: grant ? "ACTIVE" : "REVOKED", validUntil: periodEnd, updatedAt: new Date() },
      });
    }
  }
  await tx.insert(t.auditLogsTable).values({
    id: `billing-audit:${provider}:${providerEventId}`,
    userId, action: status === "ACTIVE" ? "purchase_verified" : status === "REFUNDED" ? "purchase_refunded" : "subscription_revoked",
    entityType: "billing", entityId: purchaseId, before: null,
    after: { provider, providerTransactionId: verified.providerTransactionId, productId: verified.productId, status },
  }).onConflictDoNothing();
  return { duplicate: false, purchase: { id: purchaseId, provider, productId: verified.productId, status, quantity } };
}

async function billingState(req: Request, res: Response) {
  const userId = requireUser(req, res); if (!userId) return;
  try {
    const t = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, userId);
      const access = await garageAccessState(tx, t, userId);
      const subscriptions = await tx.select().from(t.billingSubscriptionsTable)
        .where(eq(t.billingSubscriptionsTable.userId, userId)).orderBy(desc(t.billingSubscriptionsTable.updatedAt));
      return { ...access, entitlements: access, subscriptions: subscriptions.map((subscription: any) => ({
        id: subscription.id, provider: subscription.provider, productId: subscription.productId,
        status: subscription.status, currentPeriodEndsAt: subscription.currentPeriodEndsAt,
        canceledAt: subscription.canceledAt,
      })) };
    });
    res.json(result);
  } catch (error) {
    req.log?.error({ error, userId }, "Billing state failed");
    res.status(503).json({ error: "Billing storage unavailable" });
  }
}

router.get("/billing", billingState);

router.get("/billing/readiness", (req, res) => {
  const userId = requireUser(req, res); if (!userId) return;
  const providers = billingReadiness();
  res.json({
    available: providers.some((provider) => provider.available),
    accountToken: billingAccountToken(userId),
    providers,
  });
});

router.post("/billing/plus/subscription-codes", (req, res) => {
  const userId = requireUser(req, res); if (!userId) return;
  res.status(501).json({
    error: "Plus subscription code generation is not enabled",
    code: "PLUS_SUBSCRIPTION_CODES_NOT_ENABLED",
  });
});

router.get("/billing/entitlements", async (req, res) => {
  const userId = requireUser(req, res); if (!userId) return;
  try {
    const t = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, userId);
      return garageAccessState(tx, t, userId);
    });
    res.json(result);
  } catch {
    res.status(503).json({ error: "Billing storage unavailable" });
  }
});

router.get("/billing/garage-access", async (req, res) => {
  const userId = requireUser(req, res); if (!userId) return;
  try {
    const t = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, userId);
      const access = await garageAccessState(tx, t, userId);
      const motorcycles = await reconcileGarageClassifications(tx, t, userId);
      return { ...access, motorcycles: motorcycles.bikes.map((bike: any, index: number) => ({
        id: bike.id, accessType: bike.garageAccessType,
        // Capacity is deterministic by creation order.  This also safely
        // locks a formerly permanent slot if its provider purchase is later
        // refunded, without changing the historical classification.
        locked: bike.garageAccessType === "SUBSCRIPTION_ONLY"
          ? !access.plusSubscription || index >= access.capacity
          : index >= access.capacity,
      })) };
    });
    res.json(result);
  } catch {
    res.status(503).json({ error: "Billing storage unavailable" });
  }
});

async function syncFromProvider(req: Request, res: Response, restore: boolean) {
  const userId = requireUser(req, res); if (!userId) return;
  const provider = req.body?.provider;
  if (!isBillingProviderName(provider)) {
    res.status(400).json({ error: "provider must be apple or google" }); return;
  }
  const adapter = getBillingProviderAdapter(provider);
  if (!adapter) { res.status(503).json({ error: "Billing provider is unavailable", code: "BILLING_PROVIDER_UNAVAILABLE" }); return; }
  try {
    const verified = restore
      ? await adapter.restorePurchases({
        userId,
        purchases: Array.isArray(req.body?.purchases) ? req.body.purchases.map((item: any) => ({
          userId, purchaseToken: item?.purchaseToken, transactionId: item?.transactionId, productId: item?.productId,
        })) : undefined,
      })
      : [await adapter.verifyPurchase({
        userId, purchaseToken: req.body?.purchaseToken, transactionId: req.body?.transactionId, productId: req.body?.productId,
      })];
    const t = await import("@workspace/db");
    const applied = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, userId);
      const results = [];
      for (const transaction of verified) results.push(await applyVerifiedTransaction(tx, t, userId, provider, transaction));
      return results;
    });
    res.json({ restored: restore, verified: applied });
  } catch (error: any) {
    if (error instanceof BillingProviderUnavailableError) { res.status(503).json({ error: "Billing provider is unavailable", code: error.code }); return; }
    if (error?.code === "CROSS_ACCOUNT_TRANSACTION" || error?.code === "CROSS_ACCOUNT_SUBSCRIPTION") { res.status(409).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "PURCHASE_PENDING") { res.status(409).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "STALE_PROVIDER_EVENT") { res.status(409).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, userId, provider }, "Verified billing sync failed");
    res.status(422).json({ error: "Purchase could not be verified", code: "PURCHASE_NOT_VERIFIED" });
  }
}

router.post("/billing/purchases/sync", (req, res) => syncFromProvider(req, res, false));
router.post("/billing/purchases/restore", (req, res) => syncFromProvider(req, res, true));

async function notificationUser(t: any, provider: BillingProviderName, verified: VerifiedBillingTransaction) {
  const purchase = (await t.db.select({ userId: t.billingPurchasesTable.userId }).from(t.billingPurchasesTable).where(and(
    eq(t.billingPurchasesTable.provider, provider),
    eq(t.billingPurchasesTable.providerTransactionId, verified.providerTransactionId),
  )).limit(1))[0];
  if (purchase?.userId) return purchase.userId;
  const subscriptionId = verified.subscriptionId || verified.originalTransactionId;
  if (!subscriptionId) return null;
  return (await t.db.select({ userId: t.billingSubscriptionsTable.userId }).from(t.billingSubscriptionsTable).where(and(
    eq(t.billingSubscriptionsTable.provider, provider),
    eq(t.billingSubscriptionsTable.providerSubscriptionId, subscriptionId),
  )).limit(1))[0]?.userId ?? null;
}

async function receiveNotification(req: Request, res: Response, provider: BillingProviderName) {
  const adapter = getBillingProviderAdapter(provider);
  if (!adapter?.verifyNotification) {
    res.status(503).json({ error: "Billing notifications are unavailable", code: "BILLING_PROVIDER_UNAVAILABLE" });
    return;
  }
  try {
    const verified = await adapter.verifyNotification({ body: req.body, authorization: req.header("authorization") });
    const t = await import("@workspace/db");
    const userId = await notificationUser(t, provider, verified);
    if (!userId) {
      res.status(409).json({ error: "Purchase must first be associated through authenticated sync", code: "BILLING_ACCOUNT_NOT_ASSOCIATED" });
      return;
    }
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, userId);
      return applyVerifiedTransaction(tx, t, userId, provider, verified);
    });
    res.status(202).json({ accepted: true, duplicate: result.duplicate });
  } catch (error: any) {
    if (error?.code === "STALE_PROVIDER_EVENT") {
      res.status(202).json({ accepted: true, stale: true });
      return;
    }
    req.log?.warn({ error, provider }, "Billing notification rejected");
    res.status(401).json({ error: "Provider notification could not be authenticated", code: "INVALID_PROVIDER_NOTIFICATION" });
  }
}

router.post("/billing/notifications/apple", (req, res) => receiveNotification(req, res, "apple"));
router.post("/billing/notifications/google", (req, res) => receiveNotification(req, res, "google"));

export default router;