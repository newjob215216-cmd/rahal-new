import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { account, classify, requireQualificationPass, type Observation, type Result } from "./accounting";
import { draw, manifest, manifestDigest } from "./generator";
import { auditDirectory, auditSources } from "./importAudit";

const plan = () => manifest([
  { id: "K02", dimension: "qualification", ordinal: 1 },
  { id: "K01", dimension: "qualification", ordinal: 0 },
]);
const observation = (id: string): Observation => ({
  id, started: true, completed: true, assertions: 1, mismatch: false, infrastructureErrors: [],
});
const passes = (): Result[] => ["K01", "K02"].map(id => ({ observation: observation(id), claimed: "PASSED" }));

describe("zero-population deterministic generator and accounting qualification", () => {
  it("matches independent Python hashlib known draws, without any motorcycle generation", () => {
    expect(draw("qualification", 0, 997)).toBe(890);
    expect(draw("qualification", 1, 997)).toBe(666);
    expect(draw("qualification", 2, 997)).toBe(911);
    expect(draw("qualification", 0, 2_147_483_649)).toBe(1_795_983_729);
    expect(draw("qualification", 2, 997)).toBe(911);
    expect(draw("qualification", 0, 997)).toBe(890); // Reverse/repeated scheduling cannot consume shared RNG state.
  });
  it("pins manifest format, ordering and independently computed digest", () => {
    const value = plan();
    expect(value.populationSize).toBe(0);
    expect(value.cases.map(row => row.id)).toEqual(["K01", "K02"]);
    expect(manifestDigest(value)).toBe("0581c79ba775ddb18c34a94baa38cb5014fd4cd8597e4e08e036f9fd46dca06a");
    expect(manifestDigest(manifest([...value.cases].reverse()))).toBe(manifestDigest(value));
    expect(() => manifestDigest({ ...value, seed: "different" } as never)).toThrow("NONCANONICAL_MANIFEST");
  });
  it("rejects invalid draw domains and duplicate cases", () => {
    expect(() => draw("bad\0label", 0, 3)).toThrow("DRAW_LABEL");
    expect(() => draw("qualification", -1, 3)).toThrow("DRAW_ORDINAL");
    expect(() => draw("qualification", 0, 0)).toThrow("DRAW_BOUND");
    expect(() => manifest([plan().cases[0], plan().cases[0]])).toThrow("CASE_IDS");
  });
  it("accounts for every case and admits only a complete passing qualification", () => {
    expect(account(plan(), passes())).toEqual({ PASSED: 2, FAILED: 0, SKIPPED: 0, BLOCKED: 0, INFRASTRUCTURE_FAILED: 0 });
    expect(() => requireQualificationPass(plan(), passes())).toThrow("LEGACY_QUALIFICATION_DISABLED");
    expect(() => requireQualificationPass(manifest([]), [])).toThrow("LEGACY_QUALIFICATION_DISABLED");
  });
  it("detects a deliberately removed case and duplicate/extra results", () => {
    expect(() => account(plan(), passes().slice(1))).toThrow("MISSING_OR_EXTRA_CASE");
    expect(() => account(plan(), [passes()[0], passes()[0]])).toThrow("DUPLICATE_RESULT");
    expect(() => account(plan(), [...passes(), { observation: observation("extra"), claimed: "PASSED" }])).toThrow("MISSING_OR_EXTRA_CASE");
  });
  it("detects an infrastructure failure disguised as PASS", () => {
    const results = passes();
    results[0].observation.infrastructureErrors.push("DISPOSABLE_DATABASE_UNAVAILABLE");
    expect(classify(results[0].observation)).toBe("INFRASTRUCTURE_FAILED");
    expect(() => account(plan(), results)).toThrow("DISGUISED_RESULT:K01:INFRASTRUCTURE_FAILED");
    results[0].claimed = "INFRASTRUCTURE_FAILED";
    expect(() => requireQualificationPass(plan(), results)).toThrow("LEGACY_QUALIFICATION_DISABLED");
  });
  it("does not classify skipped, incomplete or zero-assertion cases as passing", () => {
    expect(classify({ ...observation("q"), skipReason: "not executed" })).toBe("SKIPPED");
    expect(classify({ ...observation("q"), completed: false })).toBe("BLOCKED");
    expect(classify({ ...observation("q"), assertions: 0 })).toBe("BLOCKED");
    expect(classify({ ...observation("q"), mismatch: true })).toBe("FAILED");
  });
});

describe("closed transitive dependency boundary", () => {
  it("audits every real oracle module, not just its direct imports", () => {
    const report = auditDirectory(fileURLToPath(new URL(".", import.meta.url)));
    expect(report.modules).toContain("numerical.ts");
    expect(report.modules).toContain("vectors.ts");
    console.info("ORACLE_IMPORT_AUDIT", JSON.stringify(report));
  });
  it("rejects indirect production contamination through a local bridge", () => {
    expect(() => auditSources({
      "entry.ts": 'export { value } from "./bridge";',
      "bridge.ts": 'import { calculateHealth } from "../lib/healthEngine"; export const value = calculateHealth;',
    })).toThrow("FORBIDDEN_DEPENDENCY:bridge.ts");
  });
  it("rejects type-only production imports, direct routes and external packages", () => {
    for (const source of [
      'import type { Input } from "../lib/healthEngine";',
      'import { x } from "../routes/healthIntelligence";',
      'import x from "@workspace/db";',
      'type Input = import("../lib/healthEngine").Input;',
    ]) expect(() => auditSources({ "entry.ts": source })).toThrow("FORBIDDEN_DEPENDENCY");
  });
  it("rejects dynamic loaders, tooling leaks, missing transitive files and unreferenced contamination", () => {
    for (const source of ['const x = import("./bridge");', 'const loader = require;', 'const x = eval("1");']) {
      expect(() => auditSources({ "entry.ts": source })).toThrow();
    }
    expect(() => auditSources({ "entry.ts": 'import "./absent";' })).toThrow("MISSING_LOCAL_DEPENDENCY");
    expect(() => auditSources({ "entry.ts": 'import "./driver.test";', "driver.test.ts": "" })).toThrow("TOOLING_LEAK");
    expect(() => auditSources({ "entry.ts": "", "unused.ts": 'import x from "unapproved";' })).toThrow("FORBIDDEN_DEPENDENCY");
  });
});