import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canonicalizeHealthInputs, manifestMeasurementSchema, missing, unavailable, valueCell, type ManifestInput,
} from "./canonicalHealthInputManifest";
import { measurementAdjudication } from "./measurementAdjudication";
import * as models from "./candidateSemanticModels";
import {
  compareCandidateInputs, firstResearchDivergence, runCandidate, runCandidateComparison,
  runControlledSensitivity, serializeResearch, verifyCandidateInput,
  type CandidateInput, type CandidateOutput, type ComparisonResult,
} from "./candidateModelFramework";
import { generateCandidateManifestFixtures } from "../test/candidateManifestFixtures";

const generation = { purpose: "semantic_test", implementation: "SEMANTIC_TEST_ONLY", version: "1" } as const;
const definitions = models.candidateDefinitions;
const seed = 20260719; // Fixed fixture namespace, not a model/calibration parameter.
function fixtureInput(): ManifestInput {
  const { manifestVersion: _version, normalization: _normalization, replay: _replay, ...input } =
    structuredClone(generateCandidateManifestFixtures(seed)[90].canonicalManifest);
  return input;
}
/** Explicit synthetic semantic prerequisites, NOT measurements or field truth. */
function completeInput(): ManifestInput {
  const input = fixtureInput();
  input.configuration.revision = valueCell("SEMANTIC_TEST_ONLY:revision");
  input.configuration.support = valueCell("supported");
  input.components[0].state = valueCell("CURRENT");
  input.components[0].fitment = valueCell("CONFIRMED");
  input.maintenance = [{
    id: "SEMANTIC_TEST_ONLY:maintenance", ruleId: valueCell("SEMANTIC_TEST_ONLY:rule"), scheduleId: missing(),
    completedMileage: valueCell(0), completedAt: valueCell("2024-01-01T00:00:00Z"),
    verification: valueCell("owner_recorded"), provenance: valueCell("OWNER_REPORTED"), evidenceTier: valueCell("SELF_REPORTED"),
    ownershipEpoch: input.scope.epoch, sourceVersion: valueCell("SEMANTIC_TEST_ONLY:source-v1"),
    privateWork: unavailable("privacy_excluded"),
    measurement: manifestMeasurementSchema.parse(measurementAdjudication({}, "maintenance_record")),
    eligibility: { ...input.eligibility, scope: "input" },
  }];
  input.evidence = [{
    id: "SEMANTIC_TEST_ONLY:evidence", kind: "evidence", provenance: valueCell("OWNER_REPORTED"),
    createdAt: valueCell("2024-01-01T00:00:00Z"), availability: "authorized_row_only",
    authority: "not_established", contents: unavailable("privacy_excluded"),
  }];
  return input;
}
function successful(result: ReturnType<typeof runCandidate>): CandidateOutput {
  expect(result.status).toBe("research_only");
  if (result.status !== "research_only") throw new Error(result.code);
  return result;
}
function comparison(result: ReturnType<typeof runCandidateComparison>): ComparisonResult {
  expect(result.status).toBe("research_only");
  if (result.status !== "research_only") throw new Error(result.code);
  return result;
}
const byFamily = (family: models.ModelFamily) => definitions.find((candidate) => candidate.modelFamily === family)!;
afterEach(() => vi.restoreAllMocks());

describe("internal candidate framework — non-production semantic policies", () => {
  it("declares and freezes all versioned contracts with no numerical parameters", () => {
    expect(definitions).toHaveLength(4);
    for (const candidate of definitions) {
      expect(candidate.requiredSemanticInputs.global).toEqual(["configuration.id", "scope.epoch"]);
      expect(candidate.parameters.classification).toEqual(["TEST_ONLY", "NOT_CALIBRATED", "NOT_PRODUCTION"]);
      expect(Object.isFrozen(candidate.requiredSemanticInputs.components)).toBe(true);
      expect(candidate.normalizationAssumptions).toContain("no_repair");
      expect(candidate.handling.conflicts).toBe("unresolved_never_select_winner");
    }
  });

  it("same manifest/id/version/parameters/generation has byte-identical output without input mutation", () => {
    const input = canonicalizeHealthInputs(completeInput());
    const before = JSON.stringify(input);
    for (const candidate of definitions) {
      expect(JSON.stringify(runCandidate(input, candidate, generation))).toBe(JSON.stringify(runCandidate(input, candidate, generation)));
    }
    expect(JSON.stringify(input)).toBe(before);
  });

  it("same manifest produces byte-identical comparisons regardless of candidate input ordering", () => {
    const input = canonicalizeHealthInputs(completeInput());
    const first = comparison(runCandidateComparison(input, definitions, generation));
    expect(JSON.stringify(first)).toBe(JSON.stringify(runCandidateComparison(input, [...definitions].reverse(), generation)));
    expect(first.selection).toBe("NO_RANKING_OR_WINNER");
    expect(first.disagreementReport).toHaveLength(6);
    expect(first.sensitivityDifferences.state).toBe("NOT_RUN");
  });

  it("four families differ in explicit completeness, domain, record-subset and physical-authority abstention behavior", () => {
    const input = completeInput();
    input.components.push({ ...input.components[0], id: "SEMANTIC_TEST_ONLY:second", profileId: missing() });
    const canonical = canonicalizeHealthInputs(input);
    const outputs = definitions.map((candidate) => successful(runCandidate(canonical, candidate, generation)));
    const strict = outputs.find((output) => output.modelFamily === "strict_complete")!;
    const conditional = outputs.find((output) => output.modelFamily === "domain_conditional")!;
    const partial = outputs.find((output) => output.modelFamily === "bounded_partial")!;
    const heavy = outputs.find((output) => output.modelFamily === "abstention_heavy")!;
    expect(strict.body.state).toBe("abstained");
    expect(conditional.body.domains.find((domain) => domain.domain === "components")?.state).toBe("abstained");
    expect(conditional.body.domains.find((domain) => domain.domain === "mileage")?.state).toBe("conditional");
    expect(partial.body.domains.find((domain) => domain.domain === "components")).toMatchObject({
      state: "partial", coverage: { inspectedRecords: 2, supportedRecords: 1, withheldRecords: 1 },
    });
    expect(heavy.body.reasons).toContain("PHYSICAL_AUTHORITY_NOT_ESTABLISHED");
    expect(heavy.body.state).toBe("abstained");
    expect(new Set(outputs.map((output) => serializeResearch(output.body))).size).toBe(4);
  });

  it("even complete semantic fixtures establish neither physical health nor production eligibility", () => {
    const canonical = canonicalizeHealthInputs(completeInput());
    for (const candidate of definitions) {
      const output = successful(runCandidate(canonical, candidate, generation));
      expect(output.body.physicalCondition).toBe("NOT_ESTABLISHED");
      expect(output.body.productionEligibility).toBe("NOT_ESTABLISHED");
      expect(output.body.uncertainty).toBe("NOT_ESTABLISHED");
      expect(output.body.physicalDomains).toHaveLength(7);
      expect(output.body.physicalDomains.every((domain) => domain.state === "abstained" && domain.value === null)).toBe(true);
      expect(output.body.domains.every((domain) => domain.uncertainty === "NOT_ESTABLISHED")).toBe(true);
      if (candidate.modelFamily === "strict_complete") expect(output.body.state).toBe("conditional");
    }
  });

  it("different valid manifests fail closed before any candidate executes, even with hash spoofing", () => {
    const first = canonicalizeHealthInputs(completeInput());
    const changed = completeInput(); changed.mileage.value = valueCell(17);
    const second = canonicalizeHealthInputs(changed);
    const spy = vi.spyOn(models, "evaluateCandidateSemantics");
    expect(compareCandidateInputs([
      { input: first, candidate: definitions[0] }, { input: second, candidate: definitions[1] },
    ], generation)).toMatchObject({ status: "research_error", code: "INPUT_IDENTITY_MISMATCH" });
    expect(compareCandidateInputs([
      { input: first, candidate: definitions[0] }, { input: { ...second, hash: first.hash }, candidate: definitions[1] },
    ], generation)).toMatchObject({ code: "MANIFEST_HASH_MISMATCH" });
    expect(spy).not.toHaveBeenCalled();
  });

  it("candidate version change is identified even when semantic output is unchanged", () => {
    const canonical = canonicalizeHealthInputs(completeInput());
    const next = models.defineCandidate("strict_complete", "2.0.0");
    const oldOutput = successful(runCandidate(canonical, definitions[0], generation));
    const newOutput = successful(runCandidate(canonical, next, generation));
    expect(JSON.stringify(oldOutput)).not.toBe(JSON.stringify(newOutput));
    expect(oldOutput.body).toEqual(newOutput.body);
    expect(comparison(runCandidateComparison(canonical, [definitions[0], next], generation)).disagreementReport[0].versionDifference).toBe(true);
  });

  it("rejects generation mismatch and different normalization versions", () => {
    const canonical = canonicalizeHealthInputs(completeInput());
    expect(runCandidate(canonical, definitions[0], { ...generation, version: "2" })).toMatchObject({ code: "GENERATION_MISMATCH" });
    const changed = structuredClone(canonical); changed.manifest.normalization.version = 2;
    expect(runCandidateComparison(changed, definitions, generation)).toMatchObject({ code: "NORMALIZATION_MISMATCH" });
  });

  it.each([
    ["missing", "MISSING_REQUIRED_INPUT"], ["unknown", "UNKNOWN_INPUT"],
    ["unsupported", "UNSUPPORTED_INPUT"], ["null", "NULL_INPUT"],
  ] as const)("%s required coordinates cause explicit abstention, never zero/healthy", (state, reason) => {
    const input = completeInput(); input.mileage.value = { state };
    for (const candidate of definitions) {
      const output = successful(runCandidate(canonicalizeHealthInputs(input), candidate, generation));
      expect(output.body.domains.find((domain) => domain.domain === "mileage")).toMatchObject({
        state: "abstained", value: { kind: "withheld" }, reasons: expect.arrayContaining([reason]),
      });
    }
  });

  it.each(["deleted", "redacted"] as const)("unavailable/%s cannot reconstruct a value", (reason) => {
    const input = completeInput(); input.mileage.value = unavailable(reason);
    const output = successful(runCandidate(canonicalizeHealthInputs(input), definitions[2], generation));
    expect(output.body.domains.find((domain) => domain.domain === "mileage")).toMatchObject({
      state: "abstained", reasons: expect.arrayContaining(["UNAVAILABLE_INPUT"]),
    });
  });

  it("declared global prerequisites withhold every family, and declarations cannot be weakened", () => {
    const input = completeInput(); input.scope.epoch = missing();
    for (const candidate of definitions) {
      expect(successful(runCandidate(canonicalizeHealthInputs(input), candidate, generation)).body).toMatchObject({
        state: "abstained", reasons: expect.arrayContaining(["REQUIRED_GLOBAL_INPUT_WITHHELD"]),
      });
    }
    const forged = { ...definitions[2], requiredSemanticInputs: { ...definitions[2].requiredSemanticInputs, global: [] } };
    expect(runCandidate(canonicalizeHealthInputs(completeInput()), forged, generation)).toMatchObject({ code: "INVALID_CANDIDATE_DEFINITION" });
  });

  it("unresolved child conflict remains withheld without contaminating independently conditional domains", () => {
    const input = completeInput();
    input.components[0].measurement.states.conflicted = true;
    const output = successful(runCandidate(canonicalizeHealthInputs(input), byFamily("domain_conditional"), generation));
    expect(output.body.domains.find((domain) => domain.domain === "components")).toMatchObject({
      state: "abstained", reasons: expect.arrayContaining(["UNRESOLVED_CONFLICT"]),
    });
    expect(output.body.domains.find((domain) => domain.domain === "mileage")?.state).toBe("conditional");
    expect(output.body.reasons).not.toContain("RESOLVED");
  });

  it("global conflict and contradictory eligibility are conservative even if decision claims eligible", () => {
    const input = completeInput(); input.eligibility.states.unresolved_conflict = true;
    input.eligibility.states.contradictory_input = true;
    for (const candidate of definitions) {
      expect(successful(runCandidate(canonicalizeHealthInputs(input), candidate, generation)).body).toMatchObject({
        state: "abstained", reasons: expect.arrayContaining(["UNRESOLVED_CONFLICT", "CONTRADICTORY_INPUT"]),
      });
    }
    const unknownApplicability = completeInput();
    unknownApplicability.eligibility.states.not_applicable = null;
    expect(successful(runCandidate(canonicalizeHealthInputs(unknownApplicability), definitions[2], generation)).body).toMatchObject({
      state: "abstained", reasons: expect.arrayContaining(["ELIGIBILITY_UNDECIDED"]),
    });
  });

  it("unsupported configuration, ineligible and not-applicable states cannot produce semantic success", () => {
    for (const decision of ["ineligible", "not_applicable"] as const) {
      const input = completeInput(); input.eligibility.decision = decision;
      expect(successful(runCandidate(canonicalizeHealthInputs(input), definitions[2], generation)).body.state).toBe("abstained");
    }
    const input = completeInput(); input.configuration.support = valueCell("unsupported");
    expect(successful(runCandidate(canonicalizeHealthInputs(input), definitions[2], generation)).body.reasons).toContain("UNSUPPORTED_INPUT");
  });

  it("duplicate evidence and reordered records canonicalize upstream to exactly the same result", () => {
    const input = completeInput();
    input.evidence.push({ ...input.evidence[0], id: "SEMANTIC_TEST_ONLY:evidence-2" });
    const base = canonicalizeHealthInputs(input);
    const reordered = structuredClone(input);
    reordered.evidence.reverse(); reordered.evidence.push(structuredClone(reordered.evidence[0]));
    const alternate = canonicalizeHealthInputs(reordered);
    expect(alternate).toEqual(base);
    expect(JSON.stringify(runCandidateComparison(base, definitions, generation))).toBe(JSON.stringify(runCandidateComparison(alternate, definitions, generation)));
  });

  it("same-ID adverse variants are retained, never newest/majority-wins", () => {
    const input = completeInput(); input.evidence.push({ ...input.evidence[0], provenance: { state: "unknown" } });
    const canonical = canonicalizeHealthInputs(input);
    expect(canonical.manifest.evidence).toHaveLength(2);
    const output = successful(runCandidate(canonical, byFamily("domain_conditional"), generation));
    expect(output.body.domains.find((domain) => domain.domain === "evidence")).toMatchObject({
      state: "abstained", reasons: expect.arrayContaining(["UNKNOWN_INPUT"]),
    });
    expect(successful(runCandidate(canonical, byFamily("bounded_partial"), generation)).body.domains
      .find((domain) => domain.domain === "evidence")?.state).toBe("abstained");
  });

  it("malformed/extra/private fields fail explicitly without echoing validation contents", () => {
    const canonical = canonicalizeHealthInputs(completeInput());
    const invalid = structuredClone(canonical);
    Object.assign(invalid.manifest, { ownerId: "PRIVATE_ACTOR", sourceText: "PRIVATE_SOURCE" });
    const result = runCandidate(invalid, definitions[0], generation);
    expect(result).toMatchObject({ code: "MALFORMED_MANIFEST" });
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE_ACTOR|PRIVATE_SOURCE/);
    const deletedWithValue = structuredClone(canonical);
    Object.assign(deletedWithValue.manifest.mileage.value, { state: "unavailable", reason: "deleted", value: "PRIVATE_DELETED" });
    expect(runCandidate(deletedWithValue, definitions[0], generation)).toMatchObject({ code: "MALFORMED_MANIFEST" });
  });

  it("never silently repairs noncanonical representations, serialization, hashes or missing schema fields", () => {
    const canonical = canonicalizeHealthInputs(completeInput());
    const noncanonical = structuredClone(canonical); noncanonical.manifest.mileage.value = valueCell("0.00");
    expect(verifyCandidateInput(noncanonical, generation)).toMatchObject({ code: "NONCANONICAL_MANIFEST" });
    expect(verifyCandidateInput({ ...canonical, serialization: canonical.serialization + " " }, generation)).toMatchObject({ code: "MANIFEST_SERIALIZATION_MISMATCH" });
    expect(verifyCandidateInput({ ...canonical, hash: "forged" }, generation)).toMatchObject({ code: "MANIFEST_HASH_MISMATCH" });
    const missing = structuredClone(canonical) as any; delete missing.manifest.mileage;
    expect(verifyCandidateInput(missing, generation)).toMatchObject({ code: "MALFORMED_MANIFEST" });
    const hidden = structuredClone(canonical);
    Object.assign(hidden.manifest.normalization, { droppedByJSON: undefined });
    expect(verifyCandidateInput(hidden, generation)).toMatchObject({ code: "MALFORMED_MANIFEST" });
    const accessor = structuredClone(canonical);
    const getter = vi.fn(() => "PRIVATE_GETTER");
    Object.defineProperty(accessor.manifest, "sourceText", { enumerable: true, get: getter });
    expect(verifyCandidateInput(accessor, generation)).toMatchObject({ code: "MALFORMED_MANIFEST" });
    expect(getter).not.toHaveBeenCalled();
  });

  it("research output uses bounded scoped explanations, not actor/source/evidence identifiers or manifest hashes", () => {
    const input = completeInput();
    input.motorcycle.id = "PRIVATE_BIKE_ID";
    input.evidence[0].id = "PRIVATE_EVIDENCE_ID";
    input.components[0].id = "PRIVATE_COMPONENT_ID";
    const canonical = canonicalizeHealthInputs(input);
    const result = JSON.stringify(runCandidateComparison(canonical, definitions, generation));
    expect(result).not.toMatch(/PRIVATE_|sha256:|rawSource|ownerId|overallScore|confidence/);
    expect(result).toContain("bounded_codes_and_semantic_domain_refs_only");
  });

  it("no missing evidence can become positive evidence or a confidence value", () => {
    const input = completeInput(); input.evidence = [];
    const output = successful(runCandidate(canonicalizeHealthInputs(input), definitions[2], generation));
    expect(output.body.domains.find((domain) => domain.domain === "evidence")).toMatchObject({
      state: "abstained", reasons: expect.arrayContaining(["NO_EVIDENCE"]), coverage: { supportedRecords: 0 },
    });
  });

  it("controlled sensitivity uses separate fully verified comparisons and reports differences without ranking", () => {
    const baseline = canonicalizeHealthInputs(completeInput());
    const input = completeInput(); input.mileage.value = missing();
    const variation = canonicalizeHealthInputs(input);
    const result = runControlledSensitivity(baseline, variation, definitions, generation, "mileage");
    expect(result.status).toBe("research_only");
    if (result.status !== "research_only") throw new Error(result.code);
    expect(result.inputIdentity).toBe("DIFFERENT_BY_DESIGN_NOT_A_SAME_INPUT_COMPARISON");
    expect(result.baselineRun.inputVerification).toBe("identical_hash_serialization_generation_normalization");
    expect(result.variationRun.inputVerification).toBe(result.baselineRun.inputVerification);
    expect(result.sensitivityDifferences.some((difference) => difference.disagreement)).toBe(true);
    expect(JSON.stringify(result)).toBe(JSON.stringify(runControlledSensitivity(baseline, variation, definitions, generation, "mileage")));
    expect(runControlledSensitivity(baseline, variation, definitions, generation, "evidence")).toMatchObject({ code: "INVALID_CONTROLLED_VARIATION" });
    expect(runControlledSensitivity(baseline, baseline, definitions, generation, "mileage")).toMatchObject({ code: "INVALID_CONTROLLED_VARIATION" });
    input.motorcycle.id = "SEMANTIC_TEST_ONLY:other-bike";
    expect(runControlledSensitivity(baseline, canonicalizeHealthInputs(input), definitions, generation, "mileage")).toMatchObject({ code: "INVALID_CONTROLLED_VARIATION" });
  });

  it("rejects duplicate/too-few definitions and undeclared plugin/parameter fields", () => {
    const canonical = canonicalizeHealthInputs(completeInput());
    expect(runCandidateComparison(canonical, [definitions[0]], generation)).toMatchObject({ code: "TWO_CANDIDATES_REQUIRED" });
    expect(runCandidateComparison(canonical, [definitions[0], definitions[0]], generation)).toMatchObject({ code: "DUPLICATE_CANDIDATE" });
    expect(runCandidate(canonical, { ...definitions[0], parameters: { ...definitions[0].parameters, weight: 7 } } as any, generation)).toMatchObject({ code: "INVALID_CANDIDATE_DEFINITION" });
    // Executable callbacks are not part of the interface and never invoked.
    const plugin = vi.fn();
    expect(runCandidate(canonical, { ...definitions[0], evaluate: plugin } as any, generation)).toMatchObject({ code: "INVALID_CANDIDATE_DEFINITION" });
    expect(plugin).not.toHaveBeenCalled();
  });

  it("trusted implementation crashes fail closed without leaking exception text or falling back", () => {
    vi.spyOn(models, "evaluateCandidateSemantics").mockImplementation(() => { throw new Error("PRIVATE_CRASH_TEXT"); });
    const result = runCandidateComparison(canonicalizeHealthInputs(completeInput()), definitions, generation);
    expect(result).toMatchObject({ code: "CANDIDATE_EXECUTION_ERROR", abstained: true });
    expect(JSON.stringify(result)).not.toContain("PRIVATE_CRASH_TEXT");
  });

  it("invalid trusted implementation outputs fail closed rather than returning private fields/physical scores", () => {
    vi.spyOn(models, "evaluateCandidateSemantics").mockReturnValue({ score: 100, actorId: "PRIVATE_ACTOR" } as any);
    const result = runCandidateComparison(canonicalizeHealthInputs(completeInput()), definitions, generation);
    expect(result).toMatchObject({ code: "INVALID_CANDIDATE_OUTPUT" });
    expect(JSON.stringify(result)).not.toContain("PRIVATE_ACTOR");
  });

  it("100 regenerated manifests AND complete four-candidate captures rerun byte-identically in memory", () => {
    const capture = () => generateCandidateManifestFixtures(seed).map((fixture) => {
      const input: CandidateInput = { manifest: fixture.canonicalManifest, serialization: fixture.manifestSerialization, hash: fixture.manifestHash };
      const result = comparison(runCandidateComparison(input, definitions, fixture.calculationGeneration));
      expect(result.candidateOutputs).toHaveLength(4);
      return serializeResearch({ fixture, definitions, result });
    });
    const first = capture(); const second = capture();
    expect(first).toHaveLength(100); expect(second).toHaveLength(100);
    expect(firstResearchDivergence(first, second)).toBeNull();
    expect(first).toEqual(second);
    const changed = [...second]; changed[73] += "!";
    expect(firstResearchDivergence(first, changed)).toEqual({ fixtureIndex: 73, characterOffset: first[73].length, kind: "output_bytes" });
    expect(firstResearchDivergence(first, second.slice(0, 99))).toEqual({ fixtureIndex: 99, characterOffset: 0, kind: "capture_length" });
    // Full captures remain local: no log/file/persistence export.
  });

  it("synthetic fixture identity/absence invariants remain private-data-free", () => {
    for (const fixture of generateCandidateManifestFixtures(seed)) {
      expect(fixture.motorcycleIdentity).toMatch(/^SEMANTIC_TEST_ONLY:/);
      expect(fixture.manifestSerialization).not.toMatch(/ownerId|actorId|receiptUrl|rawSource|PRIVATE_|storageKey/);
      expect(fixture.canonicalManifest.evidence.every((evidence) => !("value" in evidence.contents))).toBe(true);
    }
  });
});