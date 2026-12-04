import { verifyFocusedHealthIsolation } from "./helpers/focusedHealthIsolation";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import * as health from "../../../rahal/lib/healthPhase9";

type HealthSnapshot = NonNullable<health.HealthCacheState["snapshot"]>;

// Execute the actual screen with inert native components/hooks. No app, effects,
// storage, server or request runs; transpilation stays entirely in memory.
const output = ts.transpileModule(
  readFileSync(new URL("../../../rahal/app/health/[bikeId]/index.tsx", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } },
).outputText;

function snapshot(): HealthSnapshot {
  return {
    motorcycleId: "bike", overallScore: 80, overallStatus: "GOOD",
    confidence: 80, evidenceCoverage: 80, calculatedAt: "2026-01-01T00:00:00.000Z",
    calculationVersion: "9.0.0", warnings: [], positiveFactors: [],
    negativeFactors: [], missingEvidence: [],
    categories: [{
      id: "brakes", score: 0, status: "CRITICAL", confidence: 80, evidenceCoverage: 80,
      evidenceCount: 3, warnings: [], positiveFactors: [], negativeFactors: [], missingEvidence: [],
    }],
  };
}

function render(value: HealthSnapshot) {
  const react = {
    createElement: (type: unknown, props: unknown, ...children: unknown[]) => ({ type, props, children }),
    useState: (initial: unknown) => [initial, () => {}],
    useRef: (initial: unknown) => ({ current: initial }),
    useEffect: () => {},
  };
  const forbiddenRequest = () => { throw new Error("Screen render must not dispatch requests"); };
  const exports: { default?: () => unknown } = {};
  new Function("require", "exports", output)((name: string) => {
    if (name === "react") return { ...react, default: react };
    if (name === "react-native") return {
      StyleSheet: { create: (styles: unknown) => styles },
      View: "View", Text: "Text", Pressable: "Pressable", ScrollView: "ScrollView",
      ActivityIndicator: "ActivityIndicator",
    };
    if (name === "expo-router") return { useLocalSearchParams: () => ({ bikeId: "bike" }), router: {} };
    if (name === "@expo/vector-icons") return { Feather: "Feather", Ionicons: "Ionicons" };
    if (name === "react-native-svg") return { default: "Svg", Circle: "Circle" };
    if (name === "@/components/Screen") return { Screen: "Screen" };
    if (name === "@/context/GarageContext") return { useGarage: () => ({ motorcycles: [{ id: "bike" }] }) };
    if (name === "@/context/HealthContext") return {
      useHealth: () => ({
        snapshotFor: () => ({ snapshot: value, stale: false }), presentationIdentity: "account/0",
        isLoading: false, isOffline: false, lastError: null, releaseResource: () => {},
        refreshSnapshot: forbiddenRequest, recalculateHealth: forbiddenRequest, loadHistory: forbiddenRequest,
      }),
    };
    if (name === "@/hooks/useColors") return { useColors: () => ({}) };
    if (name === "@/localization") return {
      useLocalization: () => ({ t: (key: string) => key, rtl: false, formatDate: () => "", formatPercent: () => "" }),
    };
    if (name === "@/lib/healthPhase9") return health;
    throw new Error(`Unexpected screen dependency: ${name}`);
  }, exports);
  const tree = exports.default!();
  const nodes: { type: any; props: any; children: unknown[] }[] = [];
  function visit(node: any) {
    if (Array.isArray(node)) node.forEach(visit);
    else if (node && typeof node === "object" && "children" in node) {
      nodes.push(node);
      node.children.forEach(visit);
    }
  }
  visit(tree);
  return {
    rings: nodes.filter(node => typeof node.type === "function" && node.type.name === "CircularProgress"),
    text: nodes.filter(node => node.type === "Text").flatMap(node => node.children),
  };
}

describe("Health V9 existing no-score presentation contract (database-free)", () => {
  it("enforces shared I/O isolation even when forbidden exceptions are caught", verifyFocusedHealthIsolation);

  it.each([0, 50, 99])("suppresses an insufficient-evidence overall score of %s", score => {
    const value = snapshot();
    value.overallStatus = "INSUFFICIENT_EVIDENCE";
    value.overallScore = score;
    const before = JSON.stringify(value);
    const view = render(value);
    expect(view.rings).toHaveLength(0);
    expect(view.text).toContain("health.insufficient");
    expect(JSON.stringify(value)).toBe(before);
  });

  it("suppresses an insufficient-evidence category score without changing the snapshot", () => {
    const value = snapshot();
    value.categories[0].status = "INSUFFICIENT_EVIDENCE";
    value.categories[0].score = 51;
    const before = JSON.stringify(value);
    const view = render(value);
    expect(view.text).not.toContain(51);
    expect(view.text).toContain("—");
    expect(view.text).toContain("health.insufficient");
    expect(view.rings[0].props.score).toBe(80);
    expect(JSON.stringify(value)).toBe(before);
  });

  it("keeps a meaningful overall score and a real critical zero visible", () => {
    const value = snapshot();
    const before = JSON.stringify(value);
    const view = render(value);
    expect(view.rings[0].props.score).toBe(80);
    expect(view.text).toContain(0);
    expect(view.text).toContain("health.status.CRITICAL");
    expect(JSON.stringify(value)).toBe(before);
  });
});
