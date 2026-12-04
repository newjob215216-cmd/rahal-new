import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";
import * as policy from "../lib/smartScannerConsentPolicy.ts";
import * as presentation from "../lib/smartScannerConsentPresentation.ts";

// Existing node:test conventions; actual TSX and locale resources are executed.
// Only native hosts/theme are substituted. This is not a browser, authenticated
// server test, native renderer, or a claim of screen-reader/device verification.
const require = createRequire(import.meta.url);
const ts = require("typescript");
function load(relative: string, mocks: Record<string, unknown>) {
  const file = new URL(relative, import.meta.url);
  const code = ts.transpileModule(readFileSync(file, "utf8"), {
    fileName: file.pathname, compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022, esModuleInterop: true,
    },
  }).outputText;
  const module = { exports: {} as any };
  const execute = runInNewContext(`(function(require,module,exports){${code}\n})`);
  execute((name: string) => {
    if (name in mocks) return mocks[name];
    if (["react", "react/jsx-runtime"].includes(name)) return require(name);
    throw new Error(`Unexpected component dependency: ${name}`);
  }, module, module.exports);
  return module.exports;
}
const locales = load("../localization/index.ts", {
  "@react-native-async-storage/async-storage": {},
  "react-native": { I18nManager: { isRTL: false }, Platform: { OS: "web" } },
});
const { SmartScannerConsentControl } = load("../components/SmartScannerConsentControl.tsx", {
  "@expo/vector-icons": { Feather: "Feather" },
  "react-native": { Pressable: "Pressable", Text: "Text", View: "View" },
  "@/hooks/useColors": { useColors: () => ({
    primary: "#123456", primaryForeground: "#ffffff", foreground: "#111111",
    mutedForeground: "#555555", border: "#777777", card: "#ffffff",
  }) },
  "@/lib/smartScannerConsentPolicy": policy,
  "@/lib/smartScannerConsentPresentation": presentation,
});
const granted: policy.SmartScannerConsent = {
  purpose: "smart_scanner_external_ai_processing", requiredVersion: policy.SMART_SCANNER_CONSENT_VERSION,
  disclosure: presentation.SCANNER_CANONICAL_DISCLOSURE, state: "GRANTED",
  version: policy.SMART_SCANNER_CONSENT_VERSION, decidedAt: "2026-10-25T00:00:00Z", allowed: true,
};
function nodes(root: any): any[] {
  if (!root || typeof root !== "object") return [];
  const children = root.props?.children;
  return [root, ...(Array.isArray(children) ? children.flatMap(nodes) : nodes(children))];
}
const byId = (tree: any, id: string) => nodes(tree).find(n => n.props?.testID === id);
function render(overrides: Record<string, unknown> = {}, locale = "en") {
  const decisions: string[] = [];
  const events: string[] = [];
  const labels = Object.fromEntries(Object.entries({
    title: "scannerTitle", statusLabel: "scannerChecking", absentLabel: "scannerNotDecided",
    grantedLabel: "scannerGranted", deniedLabel: "scannerDenied", withdrawnLabel: "scannerWithdrawn",
    inspectLabel: "scannerInspect", scanLabel: "scannerEntry", grantLabel: "scannerGrant",
    refuseLabel: "scannerRefuse", withdrawLabel: "scannerWithdraw", dismissLabel: "scannerDismiss",
    retryLabel: "scannerInspect", unavailableLabel: "scannerStatusUnavailable", manualEntryLabel: "scannerManualOption",
    savingLabel: "scannerSaving", reviewLabel: "scannerReviewRequired", disclosureTranslation: "scannerDisclosure",
  }).map(([prop, key]) => [prop, locales.translate(locale, key === "retry" ? "common.retry" : `ai.${key}`)]));
  const props: Record<string, any> = {
    consent: { ...granted, state: "ABSENT", allowed: false, version: null }, expanded: true,
    busy: false, loading: false, statusUnavailable: false, rtl: locales.isRTL(locale),
    ...labels, onDecision: (state: string) => decisions.push(state),
    onScan: () => events.push("SCAN"), onInspect: () => events.push("INSPECT"),
    onDismiss: () => events.push("DISMISS"), ...overrides,
  };
  return { tree: SmartScannerConsentControl(props), props, decisions, events };
}
test("actual component approval/refusal are explicit and dismissal writes nothing", () => {
  const grant = render(); byId(grant.tree, "smart-scanner-grant").props.onPress();
  assert.deepEqual(grant.decisions, ["GRANTED"]); assert.deepEqual(grant.events, []);
  const refuse = render(); byId(refuse.tree, "smart-scanner-refuse").props.onPress();
  assert.deepEqual(refuse.decisions, ["DENIED"]); assert.deepEqual(refuse.events, []);
  const dismiss = render(); byId(dismiss.tree, "smart-scanner-dismiss").props.onPress();
  assert.deepEqual(dismiss.decisions, []); assert.deepEqual(dismiss.events, ["DISMISS"]);
});
for (const state of ["ABSENT", "GRANTED", "DENIED", "WITHDRAWN"] as const) {
  test(`component shows authoritative ${state} and only grants expose withdrawal`, () => {
    const result = render({ consent: { ...granted, state, allowed: state === "GRANTED" } });
    const expected = { ABSENT: "absentLabel", GRANTED: "grantedLabel", DENIED: "deniedLabel", WITHDRAWN: "withdrawnLabel" }[state];
    assert.equal(byId(result.tree, "smart-scanner-state").props.children, result.props[expected]);
    const withdraw = byId(result.tree, "smart-scanner-withdraw");
    assert.equal(Boolean(withdraw), state === "GRANTED");
    if (withdraw) { withdraw.props.onPress(); assert.deepEqual(result.decisions, ["WITHDRAWN"]); }
  });
}
for (const mode of ["loading", "busy", "statusUnavailable"]) {
  test(`${mode} announces status and prevents consent writes`, () => {
    const result = render({ consent: granted, [mode]: true });
    const status = byId(result.tree, "smart-scanner-state");
    assert.equal(status.props.children, result.props[mode === "busy" ? "savingLabel" : mode === "loading" ? "statusLabel" : "unavailableLabel"]);
    assert.equal(status.props.accessibilityLiveRegion, "polite");
    assert.equal(status.props.accessibilityRole, "alert");
    for (const id of ["smart-scanner-grant", "smart-scanner-refuse"]) {
      const button = byId(result.tree, id);
      assert.equal(button.props.disabled, true);
      assert.equal(button.props.accessibilityState.disabled, true);
      button.props.onPress();
    }
    assert.deepEqual(result.decisions, []);
    if (mode !== "statusUnavailable") {
      const button = byId(result.tree, "smart-scanner-withdraw");
      assert.equal(button.props.disabled, true); button.props.onPress();
      assert.deepEqual(result.decisions, []);
      assert.equal(byId(result.tree, "smart-scanner-entry").props.disabled, true);
    }
  });
}
test("missing disclosure cannot grant, allows retry and closed panel has no decision actions", () => {
  const unavailable = render({ consent: null });
  assert.equal(byId(unavailable.tree, "smart-scanner-grant"), undefined);
  const retry = byId(unavailable.tree, "smart-scanner-retry");
  retry.props.onPress(); assert.deepEqual(unavailable.events, ["INSPECT"]);
  const closed = render({ expanded: false });
  assert.equal(byId(closed.tree, "smart-scanner-grant"), undefined);
  assert.equal(byId(closed.tree, "smart-scanner-disclosure"), undefined);
});
test("outdated grants require review; unknown required version cannot submit the old approval", () => {
  const old = render({ consent: { ...granted, version: "old" } });
  assert.equal(byId(old.tree, "smart-scanner-state").props.children, old.props.reviewLabel);
  const revised = render({ consent: { ...granted, requiredVersion: "future" } });
  byId(revised.tree, "smart-scanner-grant").props.onPress();
  assert.equal(byId(revised.tree, "smart-scanner-grant").props.disabled, true);
  assert.deepEqual(revised.decisions, []);
});
for (const locale of ["en", "ar", "ar-SA", "tr"]) {
  test(`${locale} renders localized accessible controls and version-bound disclosure with correct direction`, () => {
    const result = render({}, locale);
    assert.equal(byId(result.tree, "smart-scanner-disclosure").props.children, granted.disclosure);
    const translated = byId(result.tree, "smart-scanner-disclosure-translation");
    if (locale === "en") assert.equal(translated, undefined);
    else {
      assert.equal(translated.props.children, locales.translate(locale, "ai.scannerDisclosure"));
      assert.equal(translated.props.style.writingDirection, locale.startsWith("ar") ? "rtl" : "ltr");
      assert.ok(translated.props.children.includes("OpenAI"));
    }
    assert.equal(byId(result.tree, "smart-scanner-disclosure").props.style.writingDirection, "ltr");
    assert.equal(byId(result.tree, "smart-scanner-state").props.style.textAlign, locale.startsWith("ar") ? "right" : "left");
    for (const button of nodes(result.tree).filter(n => n.type === "Pressable")) {
      assert.ok(button.props.accessibilityLabel);
      assert.notEqual(button.props.accessibilityLabel, "common.retry");
      assert.equal(typeof button.props.accessibilityState.disabled, "boolean");
    }
  });
}
test("unknown server disclosure remains verbatim, never mislabeled as the approved translation", () => {
  const result = render({ consent: { ...granted, disclosure: "Unrecognized future text" } }, "ar");
  assert.equal(byId(result.tree, "smart-scanner-disclosure").props.children, "Unrecognized future text");
  assert.equal(byId(result.tree, "smart-scanner-disclosure-translation"), undefined);
});
test("canonical disclosure matches unchanged server; translations retain no-retention/no-recall caveats", () => {
  const server = readFileSync(new URL("../../api-server/src/lib/scannerConsent.ts", import.meta.url), "utf8");
  const quoted = server.match(/export const SCANNER_DISCLOSURE = ("[^"]*");/)?.[1];
  assert.equal(JSON.parse(quoted!), presentation.SCANNER_CANONICAL_DISCLOSURE);
  for (const locale of ["en", "ar", "tr"]) {
    for (const key of ["scannerSaving", "scannerReviewRequired", "scannerProcessingFailed", "scannerDisclosure"]) {
      assert.notEqual(locales.translate(locale, `ai.${key}`), `ai.${key}`);
    }
    const status = locales.translate(locale, "ai.scannerStatusUnavailable");
    assert.doesNotMatch(status, /Nothing was uploaded|لم يُرفع أي شيء|Hiçbir şey yüklenmedi/);
  }
});
test("late reads are invalidated by newer reads, account resets and acknowledged decisions", async () => {
  const guard = presentation.createScannerConsentReadGuard();
  const first = guard.begin(); const second = guard.begin();
  assert.equal(first(), false); assert.equal(second(), true);
  guard.invalidate(); assert.equal(second(), false);
  const late = guard.begin(); guard.invalidate(); assert.equal(late(), false);
});
test("structured server denial and failed/interrupted scanner sends are not treated as a generic AI fallback", () => {
  assert.equal(presentation.isScannerConsentDenial({ data: { code: "SMART_SCANNER_CONSENT_REQUIRED" } }), true);
  assert.equal(presentation.isScannerConsentDenial(new Error("SMART_SCANNER_CONSENT_REQUIRED")), true);
  assert.equal(presentation.isScannerConsentDenial(new Error("offline")), false);
  const screen = readFileSync(new URL("../app/(tabs)/ai.tsx", import.meta.url), "utf8");
  assert.match(screen, /else if \(receipt\) setError\(t\("ai.scannerProcessingFailed"\)\)/);
  assert.match(screen, /isScannerConsentDenial\(sendError\)/);
  assert.match(screen, /scannerReadGuard\.current\.invalidate\(\)/);
  assert.match(screen, /!guard\.tryAcquire\(\)/);
  assert.match(screen, /endpoint: "smart-scanner"/);
  assert.match(screen, /receipt \? withFreshScannerPermission|receipt\s*\n\s*\? withFreshScannerPermission/);
});
test("client API uses only existing consent endpoint/version and does not swallow network or server failure", async () => {
  const calls: any[] = [];
  let failure: Error | undefined;
  const api = load("../lib/smartScannerConsentApi.ts", {
    "@workspace/api-client-react": { customFetch: async (path: string, options: unknown) => {
      calls.push([path, options]); if (failure) throw failure; return granted;
    } },
    "./smartScannerConsentPolicy": policy,
  });
  assert.equal(await api.getSmartScannerConsent(), granted);
  assert.equal(await api.decideSmartScannerConsent("WITHDRAWN"), granted);
  assert.deepEqual(calls.map(c => c[0]), ["/api/account/consents/smart-scanner", "/api/account/consents/smart-scanner"]);
  assert.equal(calls[0][1].method, "GET");
  assert.deepEqual(JSON.parse(calls[1][1].body), { state: "WITHDRAWN", version: policy.SMART_SCANNER_CONSENT_VERSION });
  failure = new Error("synthetic offline");
  await assert.rejects(api.decideSmartScannerConsent("GRANTED"), /synthetic offline/);
  assert.equal(calls.length, 3);
});
