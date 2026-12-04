import assert from "node:assert/strict";
import test from "node:test";
import { accessibleMotorcycleSelection, billingProviderKey, billingStatusKey, billingSummary, canStartStoreBilling, lockedMotorcycleIds, primarySubscription } from "./billingPhase14.ts";

test("billing summary stays server-authoritative and distinguishes permanent capacity", () => {
  const summary = billingSummary({
    includedGarage: 1,
    purchasedGarageSlots: 2,
    plusSubscription: true,
    premiumAi: true,
    capacity: 5,
    used: 4,
    available: 1,
    ownedMotorcycles: 3,
    subscriptionOnlyMotorcycles: 2,
    lockedMotorcycles: 0,
  });
  assert.deepEqual(summary, {
    plan: "plus",
    used: 4,
    capacity: 5,
    available: 1,
    purchasedSlots: 2,
    premiumAi: true,
    lockedMotorcycles: 0,
  });
});

test("locked subscription motorcycles are filtered and sorted deterministically", () => {
  assert.deepEqual(lockedMotorcycleIds({
    motorcycles: [
      { id: "z", accessType: "SUBSCRIPTION_ONLY", locked: true },
      { id: "owned", accessType: "OWNED", locked: true },
      { id: "a", accessType: "SUBSCRIPTION_ONLY", locked: true },
      { id: "open", accessType: "SUBSCRIPTION_ONLY", locked: false },
    ],
  }), ["a", "z"]);
});

test("subscription state and provider labels are safe for all server states", () => {
  assert.equal(billingStatusKey("ACTIVE"), "billing.status.active");
  assert.equal(billingStatusKey("GRACE_PERIOD"), "billing.status.grace_period");
  assert.equal(billingStatusKey("PAST_DUE"), "billing.status.past_due");
  assert.equal(billingStatusKey("CANCELED"), "billing.status.canceled");
  assert.equal(billingStatusKey("EXPIRED"), "billing.status.expired");
  assert.equal(billingStatusKey("REVOKED"), "billing.status.revoked");
  assert.equal(billingStatusKey("bogus"), "billing.status.unknown");
  assert.equal(billingProviderKey("apple"), "billing.provider.apple");
  assert.equal(billingProviderKey("google"), "billing.provider.google");
  assert.equal(billingProviderKey(""), "billing.provider.unconfigured");
});

test("primary subscription selection is stable and favors access-granting states", () => {
  const selected = primarySubscription([
    { id: "expired", provider: "apple", productId: "old", status: "EXPIRED" },
    { id: "active", provider: "google", productId: "plus", status: "ACTIVE" },
  ]);
  assert.equal(selected?.id, "active");
});

test("selection moves to an accessible motorcycle when Plus access locks the current bike", () => {
  const access = {
    motorcycles: [
      { id: "owned", accessType: "OWNED" as const, locked: false },
      { id: "plus", accessType: "SUBSCRIPTION_ONLY" as const, locked: true },
    ],
  };
  assert.equal(accessibleMotorcycleSelection("plus", ["owned", "plus"], access), "owned");
  assert.equal(accessibleMotorcycleSelection("owned", ["owned", "plus"], access), "owned");
});

test("checkout stays disabled until both the provider and native store are fully ready", () => {
  const complete = { providerAvailable: true, storeConnected: true, accountToken: "account", productId: "product" };
  assert.equal(canStartStoreBilling(complete), true);
  assert.equal(canStartStoreBilling({ ...complete, providerAvailable: false }), false);
  assert.equal(canStartStoreBilling({ ...complete, storeConnected: false }), false);
  assert.equal(canStartStoreBilling({ ...complete, accountToken: null }), false);
  assert.equal(canStartStoreBilling({ ...complete, productId: undefined }), false);
});