import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";

const phase14Keys = [
  "account.planAccess",
  "billing.title",
  "billing.subtitle",
  "billing.plan",
  "billing.free",
  "billing.plus",
  "billing.garages",
  "billing.usedAvailable",
  "billing.capacity",
  "billing.purchasedSlots",
  "billing.premiumAi",
  "billing.subscription",
  "billing.provider",
  "billing.state",
  "billing.productIds",
  "billing.locked",
  "billing.permanentBody",
  "billing.checkoutNotConfigured",
  "billing.upgrade",
  "billing.buyGarage",
  "billing.restore",
  "billing.restoring",
  "billing.restoreSuccess",
  "billing.restoreError",
  "billing.unconfigured",
  "billing.selectProvider",
  "billing.serverAuthoritative",
  "billing.status.active",
  "billing.status.grace_period",
  "billing.status.past_due",
  "billing.status.canceled",
  "billing.status.expired",
  "billing.status.revoked",
  "billing.provider.apple",
  "billing.provider.google",
];

test("Phase 14 billing copy is assembled for all four supported locales", () => {
  const source = fs.readFileSync("localization/index.ts", "utf8");
  for (const key of phase14Keys) {
    const count = [...source.matchAll(new RegExp(`"${key.replaceAll(".", "\\.")}"\\s*:\\s*"`, "g"))].length;
    assert.ok(count >= 3, `${key} must have EN/AR/TR base values`);
  }
  assert.match(source, /commonTranslations\["ar-SA"\] = \{ \.\.\.commonTranslations\.ar/);
  assert.match(source, /"billing\.checkoutNotConfigured": "Purchases are not available yet; no purchase was made\."/);
  assert.match(source, /"billing\.checkoutNotConfigured": "عمليات الشراء غير متاحة بعد؛ لم يتم إجراء أي عملية شراء\."/);
  assert.match(source, /"billing\.checkoutNotConfigured": "Satın alma işlemleri henüz kullanılamıyor; herhangi bir satın alma yapılmadı\."/);
});