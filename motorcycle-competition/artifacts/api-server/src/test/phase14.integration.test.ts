import { afterAll, beforeAll, afterEach, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { resetBillingProviders, setBillingProvider, type BillingProviderAdapter } from "../lib/billingProviders";

describe("Phase 14 real PostgreSQL billing foundation", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (path: string, init?: RequestInit, user?: string) => Promise<{ status: number; body: any }>;
  const owner = "phase14-owner";
  const other = "phase14-other";
  const purchaseOwner = "phase14-purchase-owner";
  const plusOwner = "phase14-plus-owner";
  const raceOwner = "phase14-race-owner";
  const promotionOwner = "phase14-promotion-owner";
  const transferSource = "phase14-transfer-source";
  const transferRecipient = "phase14-transfer-recipient";
  const deadlockSource = "phase14-deadlock-source";
  const deadlockRecipient = "phase14-deadlock-recipient";
  const reviewOwner = "phase14-review-owner";

  const transactions = new Map<string, any>();
  const adapter: BillingProviderAdapter = {
    provider: "google",
    async verifyPurchase(input) {
      const item = transactions.get(input.purchaseToken || input.transactionId || "");
      if (!item) throw new Error("not provider verified");
      return {
        ...item,
        purchaseType: item.purchaseType ?? (String(item.productId).includes("plus") ? "PLUS_SUBSCRIPTION" : "GARAGE_SLOT"),
      };
    },
    async restorePurchases() {
      return [...transactions.values()].map((item) => ({
        ...item,
        purchaseType: item.purchaseType ?? (String(item.productId).includes("plus") ? "PLUS_SUBSCRIPTION" : "GARAGE_SLOT"),
      }));
    },
    async verifyNotification(input) {
      return input.body as any;
    },
  };

  beforeAll(async () => {
    fixture = await createPhase1Database({ enforceBillingCapacity: true });
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (path, init = {}, user = owner) => {
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        ...init,
        headers: { ...fixture.auth(user), ...(init.headers || {}) },
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    };
    for (const user of [owner, other, purchaseOwner, plusOwner, raceOwner, promotionOwner, transferSource, transferRecipient, deadlockSource, deadlockRecipient, reviewOwner]) {
      const response = await call("/account/bootstrap", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: `${user}@phase14.invalid` }),
      }, user);
      expect(response.status).toBe(200);
    }
  }, 120_000);

  afterEach(() => {
    transactions.clear();
    resetBillingProviders();
  });

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  function sync(token: string, item: any, user = owner) {
    transactions.set(token, item);
    return call("/billing/purchases/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider: "google", purchaseToken: token }),
    }, user);
  }

  it("is free and deny-by-default, and enforces one slot atomically", async () => {
    const readiness = await call("/billing/readiness");
    expect(readiness.status).toBe(200);
    expect(readiness.body.available).toBe(false);
    expect(readiness.body.providers).toEqual(expect.arrayContaining([
      expect.objectContaining({ provider: "apple", available: false }),
      expect.objectContaining({ provider: "google", available: false }),
    ]));
    const denied = await call("/billing/purchases/sync", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider: "google", purchaseToken: "unknown" }),
    });
    expect(denied).toMatchObject({ status: 503, body: { code: "BILLING_PROVIDER_UNAVAILABLE" } });
    const state = await call("/billing/entitlements");
    expect(state.body).toMatchObject({ includedGarage: 1, purchasedGarageSlots: 0, capacity: 1, plusSubscription: false });
    const first = await call("/motorcycles", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: "phase14-free-bike", operationId: "free-create" }),
    });
    expect(first.status).toBe(201);
    const second = await call("/motorcycles", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: "phase14-free-bike-2", operationId: "free-create-2" }),
    });
    expect(second).toMatchObject({ status: 409, body: { code: "GARAGE_CAPACITY_EXCEEDED" } });
  });

  it("reconciles permanent purchase, idempotency, ownership isolation, and restore", async () => {
    setBillingProvider("google", adapter);
    const item = {
      providerTransactionId: "garage-tx-1", providerEventId: "garage-event-1",
      providerEventTime: new Date("2025-01-01T00:00:00Z"), productId: "rahal_garage_slot",
      purchaseType: "GARAGE_SLOT", quantity: 1,
    };
    expect((await sync("garage-token", item, purchaseOwner)).status).toBe(200);
    expect((await sync("garage-token", item, purchaseOwner)).status).toBe(200);
    const crossAccount = await sync("garage-token", item, other);
    expect(crossAccount).toMatchObject({ status: 409, body: { code: "CROSS_ACCOUNT_TRANSACTION" } });
    const state = await call("/billing", {}, purchaseOwner);
    expect(state.body.entitlements).toMatchObject({ purchasedGarageSlots: 1, capacity: 2 });
    const restore = await call("/billing/purchases/restore", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider: "google" }),
    }, purchaseOwner);
    expect(restore.status).toBe(200);
    const refund = {
      ...item,
      providerEventId: "garage-refund-event",
      providerEventTime: "2025-01-02T00:00:00.000Z",
      providerEventVersion: 2,
      status: "REFUNDED",
    };
    const notification = await call("/billing/notifications/google", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(refund),
    }, "");
    expect(notification).toMatchObject({ status: 202, body: { accepted: true, duplicate: false } });
    const replay = await call("/billing/notifications/google", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(refund),
    }, "");
    expect(replay).toMatchObject({ status: 202, body: { accepted: true, duplicate: true } });
    expect((await call("/billing", {}, purchaseOwner)).body.entitlements.purchasedGarageSlots).toBe(0);
    const subscription = {
      providerTransactionId: "account-subscription-tx", providerEventId: "account-subscription-event",
      providerEventTime: new Date("2025-01-03T00:00:00Z"), productId: "rahal_plus_monthly",
      subscriptionId: "account-owned-subscription", subscriptionStatus: "ACTIVE",
      currentPeriodEndsAt: new Date("2999-01-01T00:00:00Z"),
    };
    expect((await sync("account-subscription", subscription, purchaseOwner)).status).toBe(200);
    const renewal = { ...subscription, providerTransactionId: "account-subscription-renewal", providerEventId: "account-subscription-renewal-event", providerEventTime: new Date("2025-02-03T00:00:00Z") };
    expect((await sync("account-renewal", renewal, other)).body.code).toBe("CROSS_ACCOUNT_SUBSCRIPTION");
  });

  it("supports Plus to five, cancellation through expiry, and locks without deleting data", async () => {
    setBillingProvider("google", adapter);
    const plus = {
      providerTransactionId: "plus-tx-1", providerEventId: "plus-event-1",
      providerEventTime: new Date("2025-01-02T00:00:00Z"), productId: "rahal_plus_monthly",
      purchaseType: "PLUS_SUBSCRIPTION", subscriptionId: "plus-sub-1",
      subscriptionStatus: "ACTIVE", currentPeriodEndsAt: new Date("2999-01-01T00:00:00Z"),
    };
    expect((await sync("plus-token", plus, plusOwner)).status).toBe(200);
    expect((await call("/billing/entitlements", {}, plusOwner)).body).toMatchObject({ plusSubscription: true, capacity: 5 });
    const canceledSamePeriod = {
      ...plus,
      providerTransactionId: "plus-tx-2",
      providerEventId: "plus-event-canceled",
      providerEventTime: new Date("2025-01-03T00:00:00Z"),
      subscriptionStatus: "CANCELED",
    };
    expect((await sync("plus-canceled", canceledSamePeriod, plusOwner)).status).toBe(200);
    expect((await call("/billing/entitlements", {}, plusOwner)).body.plusSubscription).toBe(true);
    for (let i = 0; i < 4; i++) {
      const result = await call("/motorcycles", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: `phase14-plus-${i}`, operationId: `plus-create-${i}` }),
      }, plusOwner);
      expect(result.status).toBe(201);
    }
    const before = await call("/billing/garage-access", {}, plusOwner);
    expect(before.body.motorcycles).toHaveLength(4);
    const expired = { ...plus, providerTransactionId: "plus-tx-3", providerEventId: "plus-event-2", providerEventTime: new Date("2999-02-01T00:00:00Z"), subscriptionStatus: "EXPIRED", currentPeriodEndsAt: new Date("2000-01-01T00:00:00Z") };
    expect((await sync("plus-expired-token", expired, plusOwner)).status).toBe(200);
    const after = await call("/billing/garage-access", {}, plusOwner);
    expect(after.body.plusSubscription).toBe(false);
    expect(after.body.premiumAi).toBe(false);
    expect(after.body.lockedMotorcycles).toBeGreaterThan(0);
    expect(await call("/motorcycles/phase14-plus-1", {}, plusOwner)).toMatchObject({
      status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" },
    });
    expect(await call("/motorcycles/phase14-plus-1/rides", {}, plusOwner)).toMatchObject({
      status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" },
    });
    expect(await call("/motorcycles/phase14-plus-1", {
      method: "PATCH", headers: { "content-type": "application/json" },
      body: JSON.stringify({ expectedRevision: 1, nickname: "blocked" }),
    }, plusOwner)).toMatchObject({ status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" } });
    expect(await call("/motorcycles/phase14-plus-1/rides", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "locked-ride", startedAt: "2025-01-01T00:00:00Z", clientRequestId: "locked-ride" }),
    }, plusOwner)).toMatchObject({ status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" } });
    const { db, motorcyclesTable } = await import("@workspace/db");
    const retained = await db.select({ id: motorcyclesTable.id }).from(motorcyclesTable)
      .where((await import("drizzle-orm")).eq(motorcyclesTable.id, "phase14-plus-1"));
    expect(retained).toHaveLength(1);
  });

  it("promotes the earliest subscription-only motorcycle when permanent capacity grows", async () => {
    setBillingProvider("google", adapter);
    const plus = {
      providerTransactionId: "promotion-plus-tx", providerEventId: "promotion-plus-event",
      providerEventTime: new Date("2025-03-01T00:00:00Z"), productId: "rahal_plus_monthly",
      subscriptionId: "promotion-sub", subscriptionStatus: "ACTIVE",
      currentPeriodEndsAt: new Date("2999-01-01T00:00:00Z"),
    };
    expect((await sync("promotion-plus", plus, promotionOwner)).status).toBe(200);
    for (let i = 0; i < 2; i++) {
      expect((await call("/motorcycles", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: `promotion-bike-${i}`, operationId: `promotion-create-${i}` }),
      }, promotionOwner)).status).toBe(201);
    }
    const purchase = {
      providerTransactionId: "promotion-slot-tx", providerEventId: "promotion-slot-event",
      providerEventTime: new Date("2025-03-02T00:00:00Z"), productId: "rahal_garage_slot", quantity: 1,
    };
    expect((await sync("promotion-slot", purchase, promotionOwner)).status).toBe(200);
    const access = await call("/billing/garage-access", {}, promotionOwner);
    expect(access.body.ownedMotorcycles).toBe(2);
    expect(access.body.motorcycles[1].accessType).toBe("OWNED");
  });

  it("denies locked storage attachments and AI conversation access", async () => {
    setBillingProvider("google", adapter);
    const plus = {
      providerTransactionId: "review-plus-tx", providerEventId: "review-plus-event",
      providerEventTime: new Date("2025-04-01T00:00:00Z"), productId: "rahal_plus_monthly",
      subscriptionId: "review-plus-sub", subscriptionStatus: "ACTIVE",
      currentPeriodEndsAt: new Date("2999-01-01T00:00:00Z"),
    };
    expect((await sync("review-plus", plus, reviewOwner)).status).toBe(200);
    const owned = await call("/motorcycles", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: "review-owned-bike", operationId: "review-owned-create" }),
    }, reviewOwner);
    expect(owned.status).toBe(201);
    const created = await call("/motorcycles", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: "review-locked-bike", operationId: "review-bike-create" }),
    }, reviewOwner);
    expect(created.status).toBe(201);
    const { db: reviewDb, motorcyclesTable: reviewMotorcycles } = await import("@workspace/db");
    await reviewDb.update(reviewMotorcycles).set({ imageUrl: "/objects/review-locked.jpg" })
      .where((await import("drizzle-orm")).eq(reviewMotorcycles.id, "review-locked-bike"));
    const sections = { maintenance: false, parts: false, expenses: false, documents: false, damageIncidents: false, health: false, ownershipHistory: false, photos: false, selectedDocumentIds: [], selectedPhotoPaths: [] };
    const share = await call("/motorcycles/review-locked-bike/passport/shares", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ operationId: "review-share", profile: "PASSPORT_BASIC", sections }),
    }, reviewOwner);
    expect(share.status).toBe(201);
    const listing = await call("/motorcycles/review-locked-bike/sale-listings", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ operationId: "review-listing", sellerDescription: "review", sections }),
    }, reviewOwner);
    expect(listing.status).toBe(201);
    expect((await call("/motorcycles/review-locked-bike/sale-listings/" + listing.body.listingId + "/activate", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ operationId: "review-listing-activate", expectedRevision: listing.body.revision }),
    }, reviewOwner)).status).toBe(200);
    const conversation = await call("/ai/conversations", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ motorcycle: { id: "review-locked-bike" }, locale: "en" }),
    }, reviewOwner);
    expect(conversation.status).toBe(201);
    const expired = { ...plus, providerTransactionId: "review-expired-tx", providerEventId: "review-expired-event", providerEventTime: new Date("2999-02-01T00:00:00Z"), subscriptionStatus: "EXPIRED", currentPeriodEndsAt: new Date("2000-01-01T00:00:00Z") };
    expect((await sync("review-expired", expired, reviewOwner)).status).toBe(200);
    expect(await call("/storage/uploads/request-url", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ motorcycleId: "review-locked-bike", name: "photo.jpg", size: 10, contentType: "image/jpeg" }),
    }, reviewOwner)).toMatchObject({ status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" } });
    expect(await call("/storage/objects/review-locked.jpg", {}, reviewOwner)).toMatchObject({
      status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" },
    });
    expect((await call(`/passport/${share.body.token}`, {}, "")).status).toBe(404);
    expect((await call(`/sale/${listing.body.credential}`, {}, "")).status).toBe(404);
    expect(await call(`/ai/conversations/${conversation.body.id}/messages`, {}, reviewOwner)).toMatchObject({
      status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" },
    });
    expect(await call("/ai/conversations", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ motorcycle: { id: "review-locked-bike" }, locale: "en" }),
    }, reviewOwner)).toMatchObject({ status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" } });
    const previousOperators = process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS;
    process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS = [previousOperators, reviewOwner].filter(Boolean).join(",");
    try {
      expect(await call("/ai/retrieval-preview", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ motorcycleId: "review-locked-bike", question: "oil specification" }),
      }, reviewOwner)).toMatchObject({ status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" } });
    } finally {
      if (previousOperators === undefined) delete process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS;
      else process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS = previousOperators;
    }
  });

  it("rejects stale provider events and runs concurrent creation under one owner lock", async () => {
    setBillingProvider("google", adapter);
    const purchase = {
      providerTransactionId: "order-tx", providerEventId: "order-event-new",
      providerEventTime: new Date("2025-02-02T00:00:00Z"), productId: "rahal_garage_slot",
    };
    expect((await sync("order-new", purchase, raceOwner)).status).toBe(200);
    const stale = { ...purchase, providerEventId: "order-event-old", providerEventTime: new Date("2025-01-01T00:00:00Z") };
    expect((await sync("order-old", stale, raceOwner)).status).toBe(409);
    const equalConflicting = { ...purchase, providerEventId: "order-event-equal-conflict", quantity: 2 };
    expect((await sync("order-equal", equalConflicting, raceOwner)).status).toBe(409);
    const creates = await Promise.all([0, 1].map((i) => call("/motorcycles", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: `phase14-race-${i}`, operationId: `race-${i}` }),
    }, raceOwner)));
    expect(creates.filter((result) => result.status === 201)).toHaveLength(2);
    const bypass = await call("/sync/mutate", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        operationId: "sync-capacity-bypass", entityType: "motorcycle", entityId: "phase14-sync-bypass",
        clearEpoch: 0, operation: "upsert",
        data: catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }),
      }),
    }, raceOwner);
    expect(bypass).toMatchObject({ status: 409, body: { code: "GARAGE_CAPACITY_EXCEEDED" } });
    expect((await call("/billing", {}, other)).status).toBe(200);
  });

  it("rejects over-capacity ownership transfer atomically", async () => {
    const sourceBike = await call("/motorcycles", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: "transfer-source-bike", operationId: "transfer-source-create" }),
    }, transferSource);
    expect(sourceBike.status).toBe(201);
    expect((await call("/motorcycles", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: "transfer-recipient-bike", operationId: "transfer-recipient-create" }),
    }, transferRecipient)).status).toBe(201);
    const issued = await call(`/motorcycles/${sourceBike.body.id}/transfer-credentials`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ operationId: "transfer-issue", expiresInMinutes: 60 }),
    }, transferSource);
    expect(issued.status).toBe(201);
    const confirmed = await call(`/ownership/transfers/${issued.body.credentialId}/confirm`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ credential: issued.body.credential, operationId: "transfer-over-capacity" }),
    }, transferRecipient);
    expect(confirmed).toMatchObject({ status: 409, body: { code: "GARAGE_CAPACITY_EXCEEDED" } });
    expect((await call(`/motorcycles/${sourceBike.body.id}`, {}, transferSource)).status).toBe(200);
    const { db, motorcyclesTable } = await import("@workspace/db");
    const retained = await db.select({ ownerId: motorcyclesTable.ownerId }).from(motorcyclesTable)
      .where((await import("drizzle-orm")).eq(motorcyclesTable.id, sourceBike.body.id));
    expect(retained[0]?.ownerId).toBe(transferSource);
  });

  it("keeps transfer confirmation and credential validation serialized without deadlock", async () => {
    const sourceBike = await call("/motorcycles", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: "deadlock-transfer-bike", operationId: "deadlock-bike-create" }),
    }, deadlockSource);
    expect(sourceBike.status).toBe(201);
    const issued = await call(`/motorcycles/${sourceBike.body.id}/transfer-credentials`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ operationId: "deadlock-issue", expiresInMinutes: 60 }),
    }, deadlockSource);
    expect(issued.status).toBe(201);

    const [validated, revoked] = await Promise.all([
      call("/ownership/transfers/validate", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ credential: issued.body.credential }),
      }, deadlockRecipient),
      call(`/motorcycles/${sourceBike.body.id}/transfer-credentials/${issued.body.credentialId}`, {
        method: "DELETE", headers: { "content-type": "application/json" },
        body: JSON.stringify({ operationId: "deadlock-revoke" }),
      }, deadlockSource),
    ]);
    expect(revoked.status).toBe(200);
    expect([200, 409, 423]).toContain(validated.status);
    expect(validated.status).not.toBe(503);

    const second = await call(`/motorcycles/${sourceBike.body.id}/transfer-credentials`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ operationId: "deadlock-issue-second", expiresInMinutes: 60 }),
    }, deadlockSource);
    expect(second.status).toBe(201);
    const [validatedDuringCreate, created] = await Promise.all([
      call("/ownership/transfers/validate", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ credential: second.body.credential }),
      }, deadlockRecipient),
      call(`/motorcycles/${sourceBike.body.id}/transfer-credentials`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ operationId: "deadlock-issue-third", expiresInMinutes: 60 }),
      }, deadlockSource),
    ]);
    expect(created.status).toBe(201);
    expect([200, 409, 423]).toContain(validatedDuringCreate.status);
    expect(validatedDuringCreate.status).not.toBe(503);

    const finalCredential = await call(`/motorcycles/${sourceBike.body.id}/transfer-credentials`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ operationId: "deadlock-issue-final", expiresInMinutes: 60 }),
    }, deadlockSource);
    expect(finalCredential.status).toBe(201);
    const [confirmed, competingMutation] = await Promise.all([
      call(`/ownership/transfers/${finalCredential.body.credentialId}/confirm`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ credential: finalCredential.body.credential, operationId: "deadlock-confirm" }),
      }, deadlockRecipient),
      call("/motorcycles", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }), id: "deadlock-competing-bike", operationId: "deadlock-competing-create" }),
      }, deadlockSource),
    ]);
    expect([200, 409, 423]).toContain(confirmed.status);
    expect([201, 409, 423]).toContain(competingMutation.status);
    expect(confirmed.status).not.toBe(503);
    expect(competingMutation.status).not.toBe(503);
  });
});