import { afterAll, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { comparePair } from "./replayPresentationComparison";
import { createReplayNativeBinding, loadReplayPreferenceModules } from "./replayPresentationPlatform";
import { ReplayExecutionGate } from "./replayPresentationExecution";
import { HarnessBlocked } from "./replayPresentationReset";

const directory = "test-results/replay-presentation/harness-correction";
mkdirSync(directory, { recursive: true });
const checks: any[] = [];
afterAll(() => writeFileSync(`${directory}/focused-evidence.json`, JSON.stringify({
  semanticScenariosExecuted: [], checks,
}, null, 2)));
const copy = (x: any) => JSON.parse(JSON.stringify(x));
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
function fixture() {
  const snapshots = ["fingerprint-A", "fingerprint-B"].map((fingerprint, i) => ({
    id: uid(i + 1), motorcycle_id: "fixture-bike", ownership_epoch: uid(9),
    ownership_started_at: "2026-01-01T00:00:00Z", calculation_version: "9.0.0",
    input_fingerprint: fingerprint, calculated_at: `2026-02-0${i + 1}T00:00:00Z`,
    created_at: `2026-02-0${i + 1}T00:00:01Z`, overall_score: 30 + i,
    overall_status: "FAIR", confidence: 20, evidence_coverage: 10,
    source_references: ["fixture"], warnings: [],
  }));
  const categories = snapshots.flatMap((s, i) => ["brakes", "tires"].map((c, j) => ({
    id: uid(20 + i * 2 + j), snapshot_id: s.id, category_id: c, score: i * 10 + j,
    status: "FAIR", confidence: 20, evidence_coverage: 10, evidence_count: 1,
    positive_factors: [], negative_factors: [], warnings: [], missing_evidence: [],
  })));
  return { state: { health_snapshots: snapshots, categories }, inputs: { mileage: 1000 },
    history: { status: 200, body: { snapshots: snapshots.map(s => ({
      calculatedAt: s.calculated_at, calculationVersion: s.calculation_version, overallScore: s.overall_score,
    })) } } };
}
function corresponding() {
  const left = fixture(), right = copy(left);
  right.state.health_snapshots.forEach((row: any, i: number) => { row.id = uid(100 + i); });
  right.state.categories.forEach((row: any, i: number) => {
    row.id = uid(200 + i); row.snapshot_id = uid(100 + Math.floor(i / 2));
  });
  right.state.health_snapshots.reverse(); right.state.categories.reverse();
  return { left, right };
}
describe("semantic snapshot/category correspondence, no semantic execution", () => {
  it("equates generated-ID/order permutations while retaining full semantics", () => {
    const { left, right } = corresponding(), events: any[] = [];
    expect(() => comparePair(left, right, events)).not.toThrow();
    expect(events.filter(x => x.path.endsWith(".id"))).toHaveLength(6);
    checks.push({ group: "comparison", case: "permutation", left, right, correspondence: events });
  });
  it("compares the saved R1 manifests as fixtures without rerunning R1", () => {
    const saved = JSON.parse(readFileSync("test-results/replay-presentation/R1.json", "utf8"));
    const finals = saved.evidence.filter((e: any) => e.kind === "manifest" && e.label === "final");
    expect(finals).toHaveLength(2);
    const events: any[] = [];
    expect(() => comparePair(finals[0].manifest, finals[1].manifest, events)).not.toThrow();
    checks.push({ group: "comparison", case: "saved-R1-data-only", correspondence: events, noScenarioExecution: true });
  });
  const corruptions: Record<string, (r: any) => void> = {
    "missing snapshot": r => r.state.health_snapshots.pop(),
    "extra snapshot": r => r.state.health_snapshots.push({ ...r.state.health_snapshots[0], id: uid(777), input_fingerprint: "extra" }),
    "changed fingerprint": r => { r.state.health_snapshots[0].input_fingerprint = "changed"; },
    "duplicate identity": r => r.state.health_snapshots.push({ ...r.state.health_snapshots[0], id: uid(778) }),
    "changed snapshot data": r => { r.state.health_snapshots[0].confidence++; },
    "changed calculated timestamp": r => { r.state.health_snapshots[0].calculated_at = "2026-03-01T00:00:00Z"; },
    "changed ownership start": r => { r.state.health_snapshots[0].ownership_started_at = "2026-01-02T00:00:00Z"; },
    "changed calculation version": r => { r.state.health_snapshots[0].calculation_version = "changed"; },
    "changed input": r => { r.inputs.mileage++; },
    "changed history": r => { r.history.body.snapshots[0].overallScore++; },
    "changed history order": r => r.history.body.snapshots.reverse(),
    "changed category": r => { r.state.categories[0].score++; },
    "missing category": r => r.state.categories.pop(),
    "extra category": r => r.state.categories.push({ ...r.state.categories[0], id: uid(779), category_id: "extra" }),
    "changed category FK": r => { r.state.categories[0].snapshot_id = uid(999); },
  };
  it.each(Object.entries(corruptions))("rejects %s", (name, corrupt) => {
    const { left, right } = corresponding(); corrupt(right);
    expect(() => comparePair(left, right, [])).toThrow();
    checks.push({ group: "comparison", case: name, mismatchDetected: true });
  });
});

describe("real localization provider and platform boundary only", () => {
  it("tracks allowed and forced web RTL direction explicitly", () => {
    const native = createReplayNativeBinding();
    native.I18nManager.allowRTL(true); native.I18nManager.forceRTL(true);
    expect(native.I18nManager.isRTL).toBe(true);
    native.I18nManager.forceRTL(false); expect(native.I18nManager.isRTL).toBe(false);
    native.I18nManager.allowRTL(false); native.I18nManager.forceRTL(true);
    expect(native.I18nManager.isRTL).toBe(false);
    checks.push({ group: "platform", case: "allow/force RTL", state: native.state });
  });
  it("initializes, switches RTL, reconstructs, and preserves real queued/sent business payload", async () => {
    const mobile = resolve("../rahal"), require = createRequire(`${mobile}/package.json`);
    const React = require("react");
    const renderer = require(resolve("../../node_modules/.pnpm/react-test-renderer@19.2.3_react@19.2.3/node_modules/react-test-renderer"));
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const store = new Map<string, string>([["rahal.selected-language", "en"]]);
    const storage = {
      async getItem(k: string) { return store.get(k) ?? null; },
      async setItem(k: string, v: string) { store.set(k, v); }, async removeItem(k: string) { store.delete(k); },
    };
    const { locale, sender, reactNative } = await loadReplayPreferenceModules(mobile, {
      React, storage, actor: "platform-fixture-actor",
    });
    let current: any, root: any;
    function Probe() { current = locale.useLocalization(); return React.createElement("output", null, current.t("language.title")); }
    async function mount() {
      await renderer.act(async () => { root = renderer.create(React.createElement(locale.LocalizationProvider, null, React.createElement(Probe))); });
    }
    const op = { kind: "motorcycle", id: "platform-fixture-bike", operationId: "platform-fixture-operation",
      expectedRevision: 1, clearEpoch: 0, value: { id: "platform-fixture-bike", nickname: "untouched business value" } };
    const transmitted: string[] = [];
    const transport = async (_path: string, options: any) => {
      transmitted.push(options.body);
      return { operationId: op.operationId, entity: op.value, revision: 1 };
    };
    try {
      await sender.enqueueHistoryOperationUnsafe("platform-fixture-actor", op);
      const queued = await sender.pendingHistoryOperations("platform-fixture-actor");
      await sender.sendHistoryOperation("platform-fixture-actor", op, transport);
      await mount();
      expect(current.ready).toBe(true); expect(current.locale).toBe("en");
      expect(current.rtl).toBe(false); expect(reactNative.I18nManager.isRTL).toBe(false);
      await renderer.act(async () => { await current.setLocale("ar-SA"); });
      expect(current.rtl).toBe(true); expect(reactNative.I18nManager.isRTL).toBe(true);
      expect(reactNative.state.calls).toContainEqual({ api: "allowRTL", value: true });
      await renderer.act(async () => { await current.setLocale("tr"); });
      expect(current.rtl).toBe(false); expect(reactNative.I18nManager.isRTL).toBe(false);
      await renderer.act(async () => { await current.setLocale("ar-SA"); });
      await renderer.act(async () => root.unmount()); root = null;
      await mount();
      expect(current.locale).toBe("ar-SA"); expect(current.ready).toBe(true); expect(current.rtl).toBe(true);
      expect(await sender.pendingHistoryOperations("platform-fixture-actor")).toEqual(queued);
      await sender.sendHistoryOperation("platform-fixture-actor", op, transport);
      expect(transmitted).toHaveLength(2); expect(transmitted[1]).toBe(transmitted[0]);
      const hashes = transmitted.map(x => createHash("sha256").update(x).digest("hex"));
      expect(hashes[1]).toBe(hashes[0]);
      expect(JSON.parse(transmitted[1]).operationId).toBe(op.operationId);
      checks.push({ group: "platform", case: "real provider initialization/RTL/remount/queue",
        state: reactNative.state, locale: current.locale, queued, transmitted, hashes,
        transport: "capture-only fixture; no HTTP request or business mutation" });
    } finally { if (root) await renderer.act(async () => root.unmount()); }
  });
});

describe("fail-fast infrastructure, no semantic scenarios", () => {
  it("blocks dependent callbacks for reset and platform failures", async () => {
    for (const fault of [new HarnessBlocked("intentional reset failure"), new TypeError("missing platform API")]) {
      const gate = new ReplayExecutionGate(); let dependentStarts = 0;
      await expect(gate.run("fixture-first", async () => { throw fault; })).rejects.toBeInstanceOf(HarnessBlocked);
      await expect(gate.run("fixture-dependent", async () => { dependentStarts++; })).rejects.toBeInstanceOf(HarnessBlocked);
      expect(dependentStarts).toBe(0); expect(gate.failure?.name).toBe(fault.name);
      checks.push({ group: "fail-fast", case: fault.name, failure: gate.failure, dependentStarts });
    }
  });
  it("does not misclassify contract assertions as harness failures", async () => {
    const gate = new ReplayExecutionGate(), assertion = new Error("contract mismatch"); assertion.name = "AssertionError";
    await expect(gate.run("fixture-contract", async () => { throw assertion; })).rejects.toBe(assertion);
    expect(gate.blocked).toBe(false);
    expect(await gate.run("fixture-independent", async () => "started")).toBe("started");
  });
  it("real child runner exits nonzero, preserves failure and skips its dependent case", () => {
    const output = resolve(`${directory}/fail-fast-child.json`), report = resolve(`${directory}/fail-fast-runner.json`);
    const run = spawnSync("pnpm", ["exec", "vitest", "run", "--no-cache", "--maxWorkers=1", "--minWorkers=1",
      "src/test/replayPresentationFailFast.fixture.test.ts", "--reporter=json", `--outputFile=${report}`], {
      env: { ...process.env, REPLAY_FAILFAST_SELFTEST: "1", REPLAY_FAILFAST_EVIDENCE: output },
      encoding: "utf8", timeout: 60000,
    });
    writeFileSync(`${directory}/fail-fast-child.log`, `${run.stdout}\n${run.stderr}`);
    expect(run.status).toBe(1);
    const evidence = JSON.parse(readFileSync(output, "utf8")), runner = JSON.parse(readFileSync(report, "utf8"));
    expect(evidence.status).toBe("HARNESS_BLOCKED");
    expect(evidence.started).toEqual(["fixture-first"]);
    expect(evidence.failure.name).toBe("TypeError");
    expect(runner.numFailedTests).toBe(1); expect(runner.numPendingTests).toBe(1);
    checks.push({ group: "fail-fast", case: "real runner nonzero + dependent skip", exit: run.status, evidence });
  });
});