import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { useStoreBilling } from "../lib/storeBilling.web.ts";

test("Expo web store helper does not import a native purchase module", () => {
  const web = readFileSync("lib/storeBilling.web.ts", "utf8");
  const native = readFileSync("lib/storeBilling.ts", "utf8");
  assert.doesNotMatch(web, /from ["']expo-iap["']/);
  assert.match(native, /from ["']expo-iap["']/);
  assert.match(readFileSync("app/monetization.tsx", "utf8"), /from ["']@\/lib\/storeBilling["']/);
});

test("web cannot start or restore purchases and never reports a connected store", async () => {
  let verifyCalls = 0;
  const store = useStoreBilling({
    accountToken: "not-a-real-token",
    products: { garageSlot: "test-slot", plusSubscription: "test-plus" },
    onVerify: async () => { verifyCalls++; },
    onError: () => {},
  });
  assert.equal(store.available, false);
  assert.equal(store.busy, false);
  await assert.rejects(store.purchase("test-slot", false), /iOS or Android development build/);
  await assert.rejects(store.restore(), /iOS or Android development build/);
  assert.equal(verifyCalls, 0);
});