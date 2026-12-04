import { beforeAll, describe, expect, it } from "vitest";
import { compareMathCaptures, compareMathReruns, generateMathAssignments, runMathAssignments, runMathGate, type MathCapture } from "./healthMathGate";
import { mathDefinitions } from "./healthMathDefinitions";
import { serializeResearch } from "./candidateModelFramework";
import { generateMathFixtures } from "../test/healthMathFixtures";

let gate: Extract<ReturnType<typeof runMathGate>, { status: "research_only" }>;
beforeAll(() => {
  const result = runMathGate();
  expect(result.status).toBe("research_only");
  if (result.status !== "research_only") throw new Error(result.code);
  gate = result;
}, 120000);

describe("mathematics brief checks 8–10: complete synthetic implementation gate", () => {
  it("8 seed 20260719 all100/all4 full captures match independent exact oracle and same-model reruns", () => {
    expect(gate.comparison.implementationGate).toBe("PASS");
    expect(gate.candidateEvaluations).toBe(400);
    expect(gate.captures).toHaveLength(100);
    const second = runMathGate();
    if (second.status !== "research_only") throw new Error(second.code);
    expect(compareMathReruns(gate.captures, second.captures)).toBeNull();
    expect(serializeResearch(gate)).toBe(serializeResearch(second));
    if (gate.comparison.status !== "research_only") throw new Error("comparison");
    expect(gate.comparison.candidateResults.map((c) => [c.passingCases, c.mismatchCount])).toEqual(Array(4).fill([100, 0]));
    expect(gate.abstentions.map((c) => [c.metadataDomains, c.physicalTargets])).toEqual(Array(4).fill([650, 1000]));
    expect(gate.referenceLimitations).toMatchObject({ absentFixtures: 10, contradictoryAssertions: 10,
      physicalAssessmentsAbstained: 100, numericalReferencesAvailable: 0 });
    expect(gate.physicalModelGate).toBe("NOT_RUN");
    expect(gate.referenceComparisons.filter((r) => r.assertionDifference)).toHaveLength(10);
    expect(gate.referenceComparisons.every((r) => !r.actualAbstentionDifference && r.physicalValue === null)).toBe(true);
    expect(gate.candidateComparison.every((c) => c.intentionalNumericalDifferences > 0 && c.abstentionDifferences === 0)).toBe(true);
  }, 120000);
  it("9 one altered numerical case = 99/100 FAIL; every mismatch is retained, never autoapproved", () => {
    const changed = structuredClone(gate.captures);
    // Replace the point rather than mutating a rational object shared with its
    // exact enclosure and minimum's coordinate. One field, not four aliases.
    changed[0].models[0].domains[0].value = { numerator: "99", denominator: "2" };
    const comparison = compareMathCaptures(20260719, changed);
    expect(comparison.implementationGate).toBe("FAIL");
    if (comparison.status !== "research_only") throw new Error(comparison.code);
    expect(comparison.candidateResults[0]).toMatchObject({ passingCases: 99, mismatchCount: 1, status: "FAIL" });
    expect(comparison.candidateResults.slice(1).every((c) => c.passingCases === 100)).toBe(true);
    expect(comparison.errorCategories.numerical).toBe(1);
    changed[1].models[0].domains[1].reasons.push("WRONG");
    changed[2].models[0].domains[2].abstained = true;
    const multiple = compareMathCaptures(20260719, changed);
    if (multiple.status !== "research_only") throw new Error(multiple.code);
    expect(multiple.differences.length).toBeGreaterThan(2);
    expect(multiple.errorCategories.explanation).toBeGreaterThan(0);
    expect(multiple.errorCategories.abstention).toBeGreaterThan(0);
    // Repair is central source/oracle investigation, never write these captures.
    expect(compareMathCaptures(20260719, gate.captures).implementationGate).toBe("PASS");
  });
  it("10 first divergence reports actual candidate/version/parameter/target/domain without private bytes", () => {
    const changed = structuredClone(gate.captures);
    const domain = generateMathFixtures(20260719)[73].domain;
    const d = changed[73].models[2].domains.find((d) => d.domain === domain)!;
    d.value = { numerator: "1", denominator: "2" };
    const comparison = compareMathCaptures(20260719, changed);
    if (comparison.status !== "research_only") throw new Error(comparison.code);
    expect(comparison.firstNumericalDivergence).toMatchObject({
      fixtureOrdinal: 73, candidateId: mathDefinitions[2].candidateId, candidateVersion: "1.0.0",
      parameterVersion: "metadata-math-parameters/1", targetId: "synthetic_metadata:recorded_interval_functional",
      targetVersion: "metadata-functional/1", domain, category: "numerical",
    });
    expect(compareMathReruns(gate.captures, changed)?.fixtureIndex).toBe(73);
    expect(compareMathReruns(gate.captures, gate.captures.slice(0, 99))?.kind).toBe("capture_length");
    expect(compareMathCaptures(20260719, gate.captures.slice(0, 99)).implementationGate).toBe("FAIL");
  });
});

describe("preexecution identity and oracle independence adversaries", () => {
  it("all candidate identities include same manifest/reference/target/contribution/generation/normalization", () => {
    const cases: ((set: ReturnType<typeof generateMathAssignments>) => void)[] = [
      (s) => { s[99].assignments[3].experiment.generation.version = "bad"; },
      (s) => { s[99].assignments[3].experiment.input.manifest.normalization.version = 2; },
      (s) => { s[99].assignments[3].experiment.input.hash = "bad"; },
      (s) => { (s[99].assignments[3].referencePackage as any).version = "bad"; },
      (s) => { (s[99].assignments[3].targetDefinitions[0] as any).semanticMeaning = "bad"; },
      (s) => { (s[99].assignments[3].contributionSemantics as any).primary = "bad"; },
      (s) => { (s[99].assignments[3].definition.parameters.entries[0] as any).default = "1"; },
      (s) => { (s[99].assignments[3].domainDefinitions[0] as any).domainVersion = "bad"; },
    ];
    const original = generateMathAssignments();
    for (const change of cases) {
      const set = structuredClone(original); change(set);
      expect(runMathAssignments(set)).toMatchObject({ status: "research_error", candidateEvaluations: 0, referenceEvaluations: 0 });
    }
  }, 120000);
  it("even identically forged candidates fail regeneration; no plugin, hidden or private payloads", () => {
    const set = structuredClone(generateMathAssignments());
    for (const a of set[0].assignments) (a.experiment.input as any).rawArtifact = "PRIVATE";
    expect(runMathAssignments(set)).toMatchObject({ candidateEvaluations: 0, implementationGate: "FAIL" });
    let called = false;
    const accessor = structuredClone(generateMathAssignments());
    Object.defineProperty(accessor[0], "plugin", { enumerable: true, get() { called = true; return "PRIVATE"; } });
    expect(runMathAssignments(accessor).status).toBe("research_error"); expect(called).toBe(false);
    for (const seed of [-1, NaN, Infinity, 0.1, Number.MAX_SAFE_INTEGER + 1])
      expect(runMathGate(seed).status).toBe("research_error");
  }, 120000);
  it("oracle catches consistently wrong reruns: determinism is not correctness", () => {
    const changed = structuredClone(gate.captures);
    changed[0].models[1].domains[0].value = { numerator: "5", denominator: "8" };
    expect(compareMathReruns(changed, structuredClone(changed))).toBeNull();
    expect(compareMathCaptures(20260719, changed).implementationGate).toBe("FAIL");
  });
  it("reference comparison detects semantic assessment errors; physical labels remain unavailable", () => {
    const changed = structuredClone(gate.captures);
    changed[1].referenceAssessments[0].code = "WRONG";
    const result = compareMathCaptures(20260719, changed);
    if (result.status !== "research_only") throw new Error(result.code);
    expect(result.implementationGate).toBe("FAIL"); expect(result.errorCategories.reference).toBe(4);
    expect(result.firstDivergence).toMatchObject({ targetId: "review_target:predicted_wear", domain: "brakes" });
    expect(gate.captures.every((c) => c.referenceAssessments.every((r) => r.physicalValue === null))).toBe(true);
  });
  it("output privacy, capture schema and complete membership reject extras/callbacks/order changes", () => {
    expect(JSON.stringify(gate)).not.toMatch(/sha256:|TEST_REFERENCE_ONLY:|SEMANTIC_TEST_ONLY:|actorId|location/);
    const extra = structuredClone(gate.captures); (extra[0] as any).privateData = "PRIVATE";
    const extraModel = structuredClone(gate.captures); (extraModel[0].models[0] as any).privateData = "PRIVATE";
    const bad: any = structuredClone(gate.captures); bad[0].models[0].callback = () => "PRIVATE";
    for (const changed of [extra, extraModel, bad, [...gate.captures].reverse(),
      [...gate.captures, gate.captures[0]] as MathCapture[]]) {
      const result = compareMathCaptures(20260719, changed);
      expect(result.implementationGate).toBe("FAIL");
      expect(JSON.stringify(result)).not.toContain("PRIVATE");
    }
  });
});