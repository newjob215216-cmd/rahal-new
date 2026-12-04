import { transform } from "esbuild";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { expect } from "vitest";
import { ReplayHarness, hash, status } from "./replayPresentationHarness";
import { loadReplayPreferenceModules } from "./replayPresentationPlatform";

// Actual provider + actual sender, with platform persistence replaced only at
// its I/O boundary. No locale/replay implementation is copied into this test.
export async function preferenceScenario(id: string, h: ReplayHarness) {
  const mobile = resolve("../rahal");
  const require = createRequire(`${mobile}/package.json`);
  const React = require("react");
  const renderer = require(resolve("../../node_modules/.pnpm/react-test-renderer@19.2.3_react@19.2.3/node_modules/react-test-renderer"));
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const store = new Map<string, string>();
  const key = "rahal.selected-language";
  let readFailure = id === "P4", writeFailure = false;
  const storage = {
    async getItem(k: string) { if (k === key && readFailure) throw new Error("fixture read failure"); return store.get(k) ?? null; },
    async setItem(k: string, v: string) { if (k === key && writeFailure) throw new Error("fixture write failure"); store.set(k, v); },
    async removeItem(k: string) { store.delete(k); },
  };
  const bindings: any = { React, storage, actor: h.owner };
  const { locale, sender, reactNative } = await loadReplayPreferenceModules(mobile, bindings);
  let current: any, root: any;
  function Probe() { current = locale.useLocalization(); return React.createElement("output", null, current.t("language.title")); }
  async function mount() {
    await renderer.act(async () => { root = renderer.create(React.createElement(locale.LocalizationProvider, null, React.createElement(Probe))); });
  }
  async function unmount() { if (root) await renderer.act(async () => root.unmount()); root = null; }
  const op = { kind: "motorcycle", id: h.bike, operationId: `${h.bike}-preference-op`, expectedRevision: 1, clearEpoch: 0,
    value: { id: h.bike, manufacturer: "Honda", model: "CB", year: 2020, mileage: 1000, nickname: "Queued before preference", configurationId: "test-catalog-honda-cb-2020", variant: "UNKNOWN", market: "UNKNOWN" } };
  const transmitted: string[] = [];
  const transport = async (path: string, options: any) => {
    transmitted.push(options.body);
    const response = await h.call(path.replace(/^\/api/, ""), options.method, JSON.parse(options.body));
    status(response, 200); return response.body;
  };
  try {
    await h.manifest("pre-queued-command");
    await sender.enqueueHistoryOperationUnsafe(h.owner, op);
    const queued = await sender.pendingHistoryOperations(h.owner);
    const first = await sender.sendHistoryOperation(h.owner, op, transport);
    const before = await h.manifest("pre-preference");
    if (id === "P1") store.set(key, "ar-SA");
    else if (id !== "P3" && id !== "P4") store.set(key, "tr");
    await mount();
    function capture(label: string) {
      h.events.push({ kind: "preference", label, local: store.get(key) ?? null, locale: current.locale,
        platform: { ...reactNative.state, isRTL: reactNative.I18nManager.isRTL },
        ready: current.ready, rtl: current.rtl, translated: current.t("language.title"),
        formatted: current.formatNumber(1234.5), queuedBefore: queued,
        transmitted: [...transmitted], hashes: transmitted.map(x => hash(JSON.parse(x))) });
    }
    capture("hydrated");
    if (id === "P1") { expect(current.locale).toBe("ar-SA"); expect(current.rtl).toBe(true); await unmount(); await mount(); expect(current.locale).toBe("ar-SA"); }
    if (id === "P4") { expect(current.ready).toBe(true); expect(current.locale).toBe("en"); expect(store.has(key)).toBe(false); }
    if (id === "P5") {
      writeFailure = true;
      await renderer.act(async () => { await expect(current.setLocale("ar")).rejects.toThrow("fixture write failure"); });
      expect(current.locale).toBe("ar"); expect(store.get(key)).toBe("tr");
      writeFailure = false;
    }
    if (["P2","P3","P6"].includes(id)) {
      if (id === "P3") {
        await renderer.act(async () => current.applyGuestDefault());
        expect(current.locale).toBe("ar"); expect(store.has(key)).toBe(false);
        capture("volatile-guest");
      }
      const accountLocale = id === "P2" ? "sa" : "tr";
      await h.sql("update rahal_users set preferred_locale=$2 where id=$1", [h.owner, accountLocale]);
      const user = { id: h.owner, firstName: "", lastName: "", primaryEmailAddress: { emailAddress: `${h.owner}@example.invalid` } };
      let failAccount = id === "P6";
      const bootstrapAccount = async (body: any) => {
        if (failAccount) {
          h.events.push({ kind: "account-update-failure", body, serverPreference: accountLocale });
          throw new Error("fixture account transport failure");
        }
        const response = await h.call("/account/bootstrap", "POST", body);
        status(response, 200);
        h.events.push({ kind: "account-bootstrap", preferredLocale: response.body.preferredLocale });
        return response.body;
      };
      if (id === "P6") {
        // Execute the existing picker callback verbatim with its input/context
        // bindings, rather than duplicating its persistence ordering.
        const source = readFileSync(`${mobile}/app/language.tsx`, "utf8");
        const start = source.indexOf("const chooseLanguage =");
        const end = source.indexOf("\n  };", start) + 5;
        if (start < 0 || end < start) throw new Error("Picker callback extraction unavailable");
        const code = (await transform(source.slice(start, end), { loader: "tsx", format: "cjs" })).code;
        const choose = new Function("bindings", `const {locale,saving,setSaving,setLocale,isSignedIn,user,bootstrapAccount}=bindings;${code};return chooseLanguage;`)({
          locale: current.locale, saving: null, setSaving: (value: any) => h.events.push({ kind: "picker-saving", value }),
          setLocale: current.setLocale, isSignedIn: true, user, bootstrapAccount,
        });
        await renderer.act(async () => choose("ar"));
        expect(store.get(key)).toBe("ar");
        expect((await h.sql("select preferred_locale from rahal_users where id=$1", [h.owner]))[0].preferred_locale).toBe("tr");
        capture("local-server-divergence");
        failAccount = false;
      }
      const source = readFileSync(`${mobile}/app/_layout.tsx`, "utf8");
      const offset = source.indexOf("function AccountLocaleBridge(");
      if (offset < 0) throw new Error("Actual startup component unavailable");
      const code = (await transform(source.slice(offset), { loader: "tsx", format: "cjs" })).code;
      const getToken = async () => "isolated-test-token";
      const diagnostics: string[] = [];
      const StartupBypassContext = React.createContext({ state: { bypassed: false, attempts: { account: 0 } }, bypass() {}, retry() {} });
      const context = {
        React, useState: React.useState, useEffect: React.useEffect,
        useUser: () => ({ user, isLoaded: true }), useAuth: () => ({ getToken, sessionId: "isolated-session" }),
        useClerk: () => ({ signOut: async () => {} }), StartupBypassContext,
        useLocalization: locale.useLocalization, AsyncStorage: storage,
        PENDING_DISPLAY_NAME_KEY: "test-empty-pending-display-name", parsePendingDisplayName: () => null,
        waitForAuthToken: (get: any) => get(), withStartupTimeout: (promise: any) => promise,
        AUTH_TOKEN_STARTUP_TIMEOUT_MS: 1000, ACCOUNT_BOOTSTRAP_TIMEOUT_MS: 1000,
        bootstrapAccount, normalizeLocale: locale.normalizeLocale,
        recordAuthDiagnostic: (event: string) => diagnostics.push(event),
        consumeGoogleBootstrapForSession: () => false, isUnauthorizedAccountError: () => false,
        readBillingSnapshot: async () => null, canRetryStartupFailure: () => false,
        canUseDevelopmentStartupBypass: () => false, runtimeConfig: { environment: "test" },
        View: "view", Text: "text", ActivityIndicator: "activity", Pressable: "pressable",
      };
      const Bridge = new Function("bindings", `const {${Object.keys(context).join(",")}}=bindings;${code};return AccountLocaleBridge;`)(context);
      await unmount();
      await renderer.act(async () => { root = renderer.create(React.createElement(locale.LocalizationProvider, null,
        React.createElement(Probe), React.createElement(Bridge, null, React.createElement("ready")))); });
      for (let i = 0; i < 100 && !diagnostics.includes("ACCOUNT_BOOTSTRAP_READY"); i++) {
        await renderer.act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
      }
      expect(diagnostics).toContain("ACCOUNT_BOOTSTRAP_READY");
      expect(current.locale).toBe(id === "P2" ? "ar-SA" : "tr");
      expect(store.get(key)).toBe(current.locale);
      h.events.push({ kind: "actual-startup", diagnostics, source: "AccountLocaleBridge extracted verbatim; platform/auth timeout boundaries supplied by fixture" });
    }
    capture("after-reconstruction");
    expect(await sender.pendingHistoryOperations(h.owner)).toEqual(queued);
    expect(await sender.sendHistoryOperation(h.owner, op, transport)).toEqual(first);
    expect(transmitted[1]).toBe(transmitted[0]);
    expect(await h.manifest("post-preference-replay")).toEqual(before);
    capture("replayed");
  } finally { await unmount(); readFailure = false; }
}