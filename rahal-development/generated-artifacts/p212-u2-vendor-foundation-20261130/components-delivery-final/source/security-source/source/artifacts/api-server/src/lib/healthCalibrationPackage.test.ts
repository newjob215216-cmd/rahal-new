import { describe, expect, it } from "vitest";
import { compareCalibrationPackages, generateCalibrationPackages, calibrationProtocol } from "./healthCalibrationPackage";
import { canonicalizeHealthInputs } from "./canonicalHealthInputManifest";
import { serializeResearch } from "./candidateModelFramework";

describe("all ten comparison invariants fail closed before evaluation", () => {
  const cases: [string, (p: ReturnType<typeof generateCalibrationPackages>) => void][] = [
    ["01 actual canonical hash", (p) => { p[1].input.hash = "spoofed"; }],
    ["01 actual serialization", (p) => { p[1].input.serialization += " "; }],
    ["01 normalization", (p) => { (p[1].input.manifest.normalization as any).version = 2; }],
    ["01 exact fixture identity", (p) => { p[1].fixtureIndex = 2; }],
    ["02 target definition", (p) => { (p[1].targetDefinition as any).semanticMeaning = "changed"; }],
    ["02 domain version", (p) => { (p[1].domainDefinition as any).domainVersion = "domain/2"; }],
    ["03 reference definition", (p) => { (p[1].referenceDefinition as any).referenceVersion = "reference/2"; }],
    ["03 reference identity", (p) => { p[1].referencePackage.references[0].referenceId = "TEST_REFERENCE_ONLY:0:1:reference"; }],
    ["04 split role", (p) => { p[1].splitRole = "HELD_OUT"; }],
    ["05 candidate version", (p) => { p[1].candidateVersion = "2.0.0"; }],
    ["05 candidate implementation", (p) => { (p[1].candidate as any).handling.missing = "silent"; }],
    ["06 parameter version", (p) => { (p[1] as any).parameterVersion = "new"; }],
    ["06 no new parameters", (p) => { (p[1].candidate.parameters as any).weight = "UNAPPROVED"; }],
    ["07 deterministic set ordering", (p) => { [p[1], p[2]] = [p[2], p[1]]; }],
    ["07 duplicate members", (p) => { p[1] = p[2]; }],
    ["08 bike held-out reuse", (p) => { p[2].referencePackage.references[0].scope.motorcycle = p[1].referencePackage.references[0].scope.motorcycle; }],
    ["08 owner reuse", (p) => { p[2].referencePackage.references[0].scope.ownerGroup = p[1].referencePackage.references[0].scope.ownerGroup; }],
    ["09 extra private field", (p) => { (p[1] as any).actorId = "PRIVATE_SENTINEL"; }],
    ["10 model output as reference", (p) => { (p[1].referencePackage.references as any[])[0] = { body: "model_output" }; }],
    ["protocol version", (p) => { (p[1].evaluationProtocol as any).version = "protocol/2"; }],
    ["seed", (p) => { p[1].evaluationSeed++; }],
    ["generation", (p) => { p[1].expectedGeneration.version = "other"; }],
    ["synthetic adjudication contract", (p) => { (p[1].syntheticAdjudicationContract as any).physicalAuthority = true; }],
  ];
  it.each(cases)("%s", (_, mutate) => {
    const left = generateCalibrationPackages(20260719);
    const right = structuredClone(left); mutate(right);
    const result = compareCalibrationPackages(left, right);
    expect(result).toMatchObject({ status: "research_error", candidateEvaluations: 0, referenceEvaluations: 0 });
    expect(JSON.stringify(result)).not.toContain("PRIVATE_SENTINEL");
  });
  it("rejects equally forged sets, including a recomputed private canonical hash", () => {
    const p = generateCalibrationPackages(20260719);
    const { manifestVersion: _v, normalization: _n, replay: _r, ...raw } = p[1].input.manifest;
    raw.motorcycle.id = "PRIVATE_SENTINEL";
    p[1].input = canonicalizeHealthInputs(raw);
    const result = compareCalibrationPackages(p, structuredClone(p));
    expect(result).toMatchObject({ status: "research_error", candidateEvaluations: 0 });
    expect(JSON.stringify(result)).not.toContain("PRIVATE_SENTINEL");
  });
  it("rejects missing set members, callbacks, hidden fields and arbitrary raw input", () => {
    const p = generateCalibrationPackages(20260719);
    let calls = 0;
    const callback = Object.assign(structuredClone(p), { plugin: () => calls++ });
    expect(compareCalibrationPackages(p, callback).status).toBe("research_error");
    expect(compareCalibrationPackages(p, p.slice(1)).status).toBe("research_error");
    expect(compareCalibrationPackages({ actorId: "PRIVATE" }, p).status).toBe("research_error");
    expect(calls).toBe(0);
  });
  it("success contains no identifiers, manifest hashes or raw parameter inputs", () => {
    const p = generateCalibrationPackages(20260719);
    const result = compareCalibrationPackages(p, structuredClone(p));
    expect(result.status).toBe("research_only");
    const text = serializeResearch(result);
    expect(text).not.toContain("TEST_REFERENCE_ONLY:");
    expect(text).not.toContain("SEMANTIC_TEST_ONLY:");
    for (const item of p) expect(text).not.toContain(item.input.hash);
    expect(result).toMatchObject({ productionGate: "NOT_RUN" });
    expect(calibrationProtocol.metrics).toBe("STRUCTURAL_PLACEHOLDER");
    expect(Object.isFrozen(calibrationProtocol)).toBe(true);
  }, 120000);
});