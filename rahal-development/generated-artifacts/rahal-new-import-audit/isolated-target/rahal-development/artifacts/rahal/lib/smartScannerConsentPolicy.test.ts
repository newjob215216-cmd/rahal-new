import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  isReceiptPrompt,
  isSmartScannerAllowedForAccount,
  SMART_SCANNER_CONSENT_VERSION,
  withFreshScannerPermission,
  scannerDisclosureAction,
  type SmartScannerConsent,
} from "./smartScannerConsentPolicy.ts";

const granted: SmartScannerConsent = {
  purpose: "smart_scanner_external_ai_processing",
  requiredVersion: SMART_SCANNER_CONSENT_VERSION,
  disclosure: "Server-provided disclosure, unchanged.",
  state: "GRANTED",
  version: SMART_SCANNER_CONSENT_VERSION,
  decidedAt: "2026-10-25T00:00:00.000Z",
  allowed: true,
};

test("receipt detection covers English, Arabic, and Turkish receipt phrasing", () => {
  assert.equal(isReceiptPrompt("Please scan this receipt"), true);
  assert.equal(isReceiptPrompt("صورة الفاتورة"), true);
  assert.equal(isReceiptPrompt("Servis belgesi"), true);
  assert.equal(isReceiptPrompt("What should I check before a ride?"), false);
});

test("scanner grant must be current, allowed, and owned by the active account", () => {
  assert.equal(isSmartScannerAllowedForAccount(granted, "rider-a", "rider-a"), true);
  assert.equal(isSmartScannerAllowedForAccount(granted, "rider-a", "rider-b"), false);
  assert.equal(isSmartScannerAllowedForAccount({ ...granted, state: "DENIED" }, "rider-a", "rider-a"), false);
  assert.equal(isSmartScannerAllowedForAccount({ ...granted, allowed: false }, "rider-a", "rider-a"), false);
  assert.equal(isSmartScannerAllowedForAccount({ ...granted, version: "old" }, "rider-a", "rider-a"), false);
  assert.equal(isSmartScannerAllowedForAccount(granted, "rider-a", null), false);
  assert.equal(isSmartScannerAllowedForAccount({ ...granted, state: "WITHDRAWN" }, "rider-a", "rider-a"), false);
  assert.equal(isSmartScannerAllowedForAccount(null, "rider-a", "rider-a"), false);
  assert.equal(isSmartScannerAllowedForAccount({ ...granted, requiredVersion: "new" }, "rider-a", "rider-a"), false);
  assert.equal(isSmartScannerAllowedForAccount({ ...granted, purpose: "model_training" } as unknown as SmartScannerConsent, "rider-a", "rider-a"), false);
});

test("dismissal persists no decision; only explicit actions write", async () => {
  const writes: string[] = [];
  const persist = async (state: string) => { writes.push(state); };
  let providerCalls = 0;
  await scannerDisclosureAction("DISMISS", persist);
  assert.deepEqual(writes, []);
  await scannerDisclosureAction("DENIED", persist);
  assert.deepEqual(writes, ["DENIED"]);
  await assert.rejects(withFreshScannerPermission("a", () => "a", async () => ({
    ...granted, state: "DENIED", allowed: false,
  }), async () => { providerCalls++; }), /CONSENT_REQUIRED/);
  assert.equal(providerCalls, 0);
});

test("actual scanner gate performs no media read/upload for offline, stale, absent or refused consent", async () => {
  let operations = 0;
  const process = async () => { operations++; };
  for (const status of [
    null, { ...granted, state: "DENIED" as const }, { ...granted, state: "WITHDRAWN" as const },
    { ...granted, version: "old" }, { ...granted, allowed: false },
  ]) {
    for (let i = 0; i < 3; i++) await assert.rejects(
      withFreshScannerPermission("a", () => "a", async () => status, process),
      /CONSENT_REQUIRED/,
    );
  }
  await assert.rejects(withFreshScannerPermission("a", () => "a", async () => {
    throw new Error("offline");
  }, process), /offline/);
  assert.equal(operations, 0);
});

test("scanner grant permits one request; withdrawal and an account switch block subsequent operations", async () => {
  let operations = 0;
  let state = granted;
  let account = "a";
  const process = async () => { operations++; };
  const read = async () => state;
  await withFreshScannerPermission("a", () => account, read, process);
  assert.equal(operations, 1);
  state = { ...granted, state: "WITHDRAWN", allowed: false };
  await assert.rejects(withFreshScannerPermission("a", () => account, read, process));
  state = granted;
  await assert.rejects(withFreshScannerPermission("a", () => account, async () => {
    account = "b"; return granted;
  }, process));
  assert.equal(operations, 1);
});

test("mobile UI renders exact server disclosure and gates receipt upload before local read", async () => {
  const component = await readFile(new URL("../components/SmartScannerConsentControl.tsx", import.meta.url), "utf8");
  const screen = await readFile(new URL('../app/(tabs)/ai.tsx', import.meta.url), "utf8");
  const upload = await readFile(new URL("./privateUpload.ts", import.meta.url), "utf8");
  const api = await readFile(new URL("./smartScannerConsentApi.ts", import.meta.url), "utf8");
  assert.match(component, /consent\.disclosure/);
  assert.match(component, /smart-scanner-grant/);
  assert.match(component, /smart-scanner-refuse/);
  assert.match(component, /smart-scanner-withdraw/);
  assert.match(screen, /await refreshScannerConsent\(\)/);
  assert.match(screen, /if \(!isSmartScannerAllowedForAccount\(consent/);
  assert.ok(screen.indexOf("if (!isSmartScannerAllowedForAccount(consent") < screen.indexOf("setDraft(\"\")"));
  assert.match(screen, /receiptScan \|\| isReceiptPrompt\(content\)/);
  assert.match(screen, /endpoint: "smart-scanner"/);
  assert.match(upload, /\/api\/storage\/uploads\/smart-scanner\/request-url/);
  assert.match(screen, /isScannerConsentDenial\(sendError\)/);
  assert.match(api, /\/api\/account\/consents\/smart-scanner/);
  assert.match(api, /body: JSON\.stringify\(\{ state, version: SMART_SCANNER_CONSENT_VERSION \}\)/);
});
