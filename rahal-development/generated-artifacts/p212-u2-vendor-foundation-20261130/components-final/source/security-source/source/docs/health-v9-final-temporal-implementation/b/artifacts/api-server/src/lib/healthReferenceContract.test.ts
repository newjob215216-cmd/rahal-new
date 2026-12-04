import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  assessReference, measurementTypes, parseReference, referenceDefinitions, referenceKinds,
  referenceStatus, splitSemantics, syntheticAdjudicationContract, type ReferenceRecord,
} from "./healthReferenceContract";
import { analyzeReferenceLeakage } from "./healthReferenceLeakage";
import { generateReferenceCalibrationFixtures, exportReferenceCalibrationFixtures } from "../test/referenceCalibrationFixtures";
import { generateCalibrationPackages, compareCalibrationPackages } from "./healthCalibrationPackage";
import { runCandidate } from "./candidateModelFramework";

const fixtures = generateReferenceCalibrationFixtures(20260719);
const allReferences = fixtures.flatMap((f) => f.syntheticReferences ?? []);
const ref = (index = 1) => structuredClone(fixtures[index].syntheticReferences![0]);
const pair = () => [ref(1), ref(2)] as [ReferenceRecord, ReferenceRecord];

describe("reference/outcome contract: twenty explicit brief checks", () => {
  it("01 immutable definitions declare no authority for all ten targets", () => {
    expect(referenceDefinitions).toHaveLength(10);
    for (const d of referenceDefinitions) {
      expect(d).toMatchObject(referenceStatus);
      expect(Object.isFrozen(d)).toBe(true);
      expect(Object.isFrozen(d.requirements)).toBe(true);
      expect(d.physicalValue).toBeNull();
      expect(d.requirements.length).toBeGreaterThan(0);
      expect(() => (d as { referenceVersion: string }).referenceVersion = "changed").toThrow();
    }
    expect(Object.isFrozen(syntheticAdjudicationContract)).toBe(true);
    expect(Object.isFrozen(splitSemantics)).toBe(true);
  });
  it("02 target/reference versions and required target cannot be reinterpreted", () => {
    for (const change of [{ targetId: undefined }, { targetId: "unknown" },
      { targetVersion: "target/2" }, { referenceVersion: "reference/2" }, { domainVersion: "domain/2" }])
      expect(parseReference({ ...ref(), ...change })).toBeNull();
  });
  it("03 all eight measurement types and five kinds remain structurally distinct", () => {
    expect(new Set(allReferences.map((r) => r.measurementType)).size).toBe(measurementTypes.length);
    expect(new Set(allReferences.map((r) => r.kind)).size).toBe(referenceKinds.length);
    allReferences.forEach((r) => expect(parseReference(r)).not.toBeNull());
    expect(parseReference({ ...ref(), sourceClass: "owner_observation" })).toBeNull();
  });
  it("04 owner observation never establishes authority or an outcome label", () => {
    const owner = allReferences.find((r) => r.measurementType === "owner_observation")!;
    expect(assessReference(owner)).toMatchObject({ ...referenceStatus, state: "abstained" });
    expect(parseReference({ ...owner, authority: "ESTABLISHED" })).toBeNull();
    expect(parseReference({ ...owner, kind: "repair_failure_outcome" })).toBeNull();
  });
  it("05 OCR never establishes authority", () => {
    const ocr = allReferences.find((r) => r.provenance.extraction === "OCR")!;
    expect(assessReference(ocr).authority).toBe("REFERENCE_AUTHORITY_NOT_ESTABLISHED");
    expect(parseReference({ ...ocr, authority: "OCR_VERIFIED" })).toBeNull();
  });
  it("06 AI never establishes authority", () => {
    const ai = allReferences.find((r) => r.provenance.extraction === "AI")!;
    expect(assessReference(ai).physicalValue).toBeNull();
    expect(parseReference({ ...ai, kind: "reference_measurement" })).toBeNull();
  });
  it("07 maintenance is not a condition label", () => {
    const service = allReferences.find((r) => r.kind === "maintenance_event")!;
    expect(parseReference({ ...service, targetId: "review_target:observed_condition" })).toBeNull();
    expect(parseReference({ ...service, kind: "reference_measurement" })).toBeNull();
  });
  it("08 repair is not a measurement", () => {
    const repair = allReferences.find((r) => r.kind === "repair_failure_outcome")!;
    expect(parseReference({ ...repair, kind: "reference_measurement" })).toBeNull();
    expect(parseReference({ ...repair, targetId: "review_target:observed_condition" })).toBeNull();
  });
  it("09 conflicts remain unresolved with no winner", () => {
    const r = ref(1);
    expect(assessReference(r).code).toBe("UNRESOLVED_CONFLICT");
    expect(parseReference({ ...r, adjudication: "NONE" })).toBeNull();
    expect(r.conflictState).toBe("conflicting");
  });
  it("10 explicit synthetic adjudication differs from unresolved, never real authority", () => {
    expect(assessReference(ref(3)).code).toBe("SYNTHETIC_ADJUDICATION_NOT_AUTHORITY");
    expect(assessReference(ref(2)).code).toBe("UNRESOLVED_CONFLICT");
    expect(parseReference({ ...ref(3), adjudication: "NONE" })).toBeNull();
    expect(assessReference(ref(3))).toMatchObject(referenceStatus);
  });
  it("11 split leakage includes validation/held-out and audit-only separation", () => {
    for (const roles of [["VALIDATION", "HELD_OUT"], ["AUDIT_ONLY", "CALIBRATION"]] as const) {
      const [a, b] = pair(); a.validationRole.role = roles[0]; b.validationRole.role = roles[1];
      b.scope.configurationGeneration = a.scope.configurationGeneration;
      expect(analyzeReferenceLeakage([a, b]).codes).toContain("CONFIGURATION_GENERATION_SPLIT_LEAKAGE");
    }
  });
  it("12 same motorcycle calibration/held-out fails", () => {
    const [a, b] = pair(); a.validationRole.role = "CALIBRATION"; b.validationRole.role = "HELD_OUT";
    b.scope.motorcycle = a.scope.motorcycle;
    expect(analyzeReferenceLeakage([a, b])).toMatchObject({ status: "blocked", independenceBenefit: false });
    expect(analyzeReferenceLeakage([a, b]).codes).toContain("MOTORCYCLE_SPLIT_LEAKAGE");
  });
  it("13 pseudonymous owner group crosses forbidden splits", () => {
    const [a, b] = pair(); b.scope.ownerGroup = a.scope.ownerGroup;
    expect(analyzeReferenceLeakage([a, b]).codes).toContain("OWNER_SPLIT_LEAKAGE");
  });
  it("14 repeated physical events same/changed ID and cross-cohort are not independent", () => {
    const [a, b] = pair(); b.eventIdentity = a.eventIdentity;
    expect(analyzeReferenceLeakage([a, b]).codes).toContain("EVENT_SPLIT_LEAKAGE");
    b.validationRole.role = a.validationRole.role;
    expect(analyzeReferenceLeakage([a, b])).toMatchObject({ independenceBenefit: false, status: "structural_only" });
    expect(analyzeReferenceLeakage([a, structuredClone(a)]).codes).toContain("REPEATED_PHYSICAL_EVENT");
  });
  it("15 dependent repairs and observations receive no independence", () => {
    const [a, b] = pair(); b.validationRole.role = a.validationRole.role;
    b.dependency = { classification: "dependent", references: [a.referenceId] };
    expect(analyzeReferenceLeakage([a, b])).toMatchObject({ independenceBenefit: false });
    expect(analyzeReferenceLeakage([a, b]).codes).toContain("DEPENDENT_OUTCOME");
    b.validationRole.role = "HELD_OUT";
    expect(analyzeReferenceLeakage([a, b]).codes).toContain("TRANSITIVE_SPLIT_LEAKAGE");
  });
  it("16 actual model output and relabeled output cannot become reference", () => {
    const p = generateCalibrationPackages(20260719)[0];
    const output = runCandidate(p.input, p.candidate, p.expectedGeneration);
    expect(parseReference(output)).toBeNull();
    expect(parseReference({ ...ref(), provenance: { ...ref().provenance, origin: "MODEL_OUTPUT" } })).toBeNull();
    expect(parseReference({ ...ref(), output })).toBeNull();
  });
  it("17 synthetic reference export is deterministic and seed-only", () => {
    expect(exportReferenceCalibrationFixtures(20260719)).toBe(exportReferenceCalibrationFixtures(20260719));
    expect(exportReferenceCalibrationFixtures(20260720)).not.toBe(exportReferenceCalibrationFixtures(20260719));
    for (const seed of [NaN, Infinity, -1, 1.1, {}, "20260719"])
      expect(() => exportReferenceCalibrationFixtures(seed as number)).toThrow();
  });
  it("18 all 100 regenerate with optional missing, conflicting and contradictory metadata", () => {
    expect(generateReferenceCalibrationFixtures(20260719)).toEqual(fixtures);
    expect(fixtures).toHaveLength(100);
    expect(fixtures.filter((f) => !f.syntheticReferences)).toHaveLength(10);
    expect(allReferences.some((r) => r.value.expectedSemanticTargetState === "contradictory")).toBe(true);
    expect(new Set(allReferences.map((r) => r.conflictState)).size).toBe(6);
    expect(new Set(fixtures.map((f) => f.referenceTarget.targetId)).size).toBe(10);
  });
  it("19 five portable V9 hash constants copied from pre-work parent baseline", () => {
    const root = fileURLToPath(new URL("../../../../", import.meta.url));
    const hashes = {
      "artifacts/api-server/src/lib/healthEngine.ts": "38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b",
      "artifacts/api-server/src/lib/healthEngine.test.ts": "ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2",
      "artifacts/api-server/src/routes/healthIntelligence.ts": "d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026",
      "artifacts/rahal/context/HealthContext.tsx": "0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab",
      "artifacts/rahal/lib/healthPhase9.ts": "1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1",
    };
    for (const [path, hash] of Object.entries(hashes))
      expect(createHash("sha256").update(readFileSync(`${root}${path}`)).digest("hex")).toBe(hash);
  });
  it("20 privacy rejects rather than redacts arbitrary input; output contains bounded codes only", () => {
    for (const key of ["actorId", "providerId", "privateNarrative", "document", "location", "deletedInformation"]) {
      const value = { ...ref(), [key]: "PRIVATE_SENTINEL" };
      expect(parseReference(value)).toBeNull();
      expect(JSON.stringify(assessReference(value))).not.toContain("PRIVATE_SENTINEL");
    }
    expect(JSON.stringify(assessReference(ref()))).not.toContain("TEST_REFERENCE_ONLY:");
    expect(JSON.stringify(analyzeReferenceLeakage(pair()))).not.toContain("TEST_REFERENCE_ONLY:");
  });
});

describe("adversarial reference and graph boundaries", () => {
  it("rejects missing semantics, unknown required units, scope role confusion and malformed values", () => {
    for (const change of [{ method: undefined }, { unit: "UNKNOWN" }, { uncertainty: {} },
      { value: { representation: "PHYSICAL", physicalValue: null } }, { assessorRole: "QUALIFIED" },
      { domainId: null }, { scope: { ...ref().scope, motorcycle: ref().scope.ownerGroup } },
      { scope: { ...ref().scope, component: null } }, { applicability: "VALID" }])
      expect(parseReference({ ...ref(), ...change })).toBeNull();
  });
  it("rejects callbacks/accessors without executing, hidden fields, cycles and sparse arrays", () => {
    let calls = 0;
    const getter = Object.defineProperty(ref(), "plugin", { enumerable: true, get: () => { calls++; return null; } });
    expect(parseReference(getter)).toBeNull();
    expect(parseReference({ ...ref(), plugin: () => calls++ })).toBeNull();
    expect(parseReference(Object.defineProperty(ref(), "hidden", { value: "PRIVATE" }))).toBeNull();
    const cyclic: Record<string, unknown> = { ...ref() }; cyclic.self = cyclic;
    expect(parseReference(cyclic)).toBeNull();
    expect(analyzeReferenceLeakage(new Array(2)).status).toBe("blocked");
    expect(calls).toBe(0);
  });
  it("GPS telemetry cannot be mechanical reference and all physical values remain unavailable", () => {
    const gps = allReferences.find((r) => r.measurementType === "telemetry_device")!;
    expect(parseReference({ ...gps, kind: "reference_measurement" })).toBeNull();
    for (const r of allReferences) expect(assessReference(r).physicalValue).toBeNull();
  });
  it("rejects missing/ambiguous references, cycles, unknown dependence and contradictory independence", () => {
    const [a, b] = pair();
    a.dependency = { classification: "dependent", references: [b.referenceId] };
    b.dependency = { classification: "dependent", references: [a.referenceId] };
    expect(analyzeReferenceLeakage([a, b]).codes).toContain("DEPENDENCY_CYCLE");
    expect(analyzeReferenceLeakage([a]).codes).toContain("MISSING_DEPENDENCY_REFERENCE");
    expect(analyzeReferenceLeakage([a, b, structuredClone(b)]).codes).toContain("AMBIGUOUS_DEPENDENCY_REFERENCE");
    a.dependency = { classification: "unknown", references: [] };
    expect(analyzeReferenceLeakage([a]).codes).toContain("UNKNOWN_DEPENDENCE");
    a.dependency = { classification: "independent", references: [b.referenceId] };
    expect(analyzeReferenceLeakage([a, b]).codes).toContain("INVALID_DEPENDENCY");
  });
  it("transitive identity and dependency closure is order invariant", () => {
    const a = ref(1), b = ref(2), c = ref(3);
    a.validationRole.role = "CALIBRATION"; b.validationRole.role = "CALIBRATION"; c.validationRole.role = "HELD_OUT";
    b.scope.ownerGroup = a.scope.ownerGroup;
    c.dependency = { classification: "dependent", references: [b.referenceId] };
    const result = analyzeReferenceLeakage([a, b, c]);
    expect(result.codes).toContain("TRANSITIVE_SPLIT_LEAKAGE");
    expect(analyzeReferenceLeakage([c, a, b])).toEqual(result);
  });
  it("changing both event and record IDs cannot manufacture independence at the same observation coordinate", () => {
    const a = ref(), b = structuredClone(a);
    b.referenceId = "TEST_REFERENCE_ONLY:20260719:999:reference";
    b.eventIdentity = "TEST_REFERENCE_ONLY:20260719:999:event";
    expect(analyzeReferenceLeakage([a, b]).codes).toContain("REPEATED_PHYSICAL_EVENT");
    b.validationRole.role = "HELD_OUT";
    expect(analyzeReferenceLeakage([a, b]).codes).toContain("EVENT_SPLIT_LEAKAGE");
    expect(analyzeReferenceLeakage([])).toMatchObject({ status: "blocked", codes: ["NO_REFERENCES"], independenceBenefit: false });
  });
  it("unknown split semantics cannot provide a leakage benefit; shared market is explicit", () => {
    expect(analyzeReferenceLeakage(pair(), { ...splitSemantics, market: "unknown" }).status).toBe("blocked");
    const [a, b] = pair(); b.scope.market = a.scope.market;
    expect(analyzeReferenceLeakage([a, b])).toMatchObject({ status: "structural_only", independenceBenefit: false });
  });
  it("a forged synthetic-origin label is not authentication at the comparison gate", () => {
    const packages = generateCalibrationPackages(20260719);
    const forged = structuredClone(packages);
    forged[1].referencePackage.references[0].eventIdentity = "TEST_REFERENCE_ONLY:1:1:event";
    expect(parseReference(forged[1].referencePackage.references[0])).not.toBeNull();
    expect(compareCalibrationPackages(packages, forged)).toMatchObject({
      status: "research_error", candidateEvaluations: 0, referenceEvaluations: 0,
    });
  });
});