import { describe, expect, it } from "vitest";
import { canonicalizeHealthInputs, type ManifestInput } from "../lib/canonicalHealthInputManifest";
import { generateCandidateManifestFixtures, exportCandidateManifestFixtures, type CandidateManifestFixture } from "./candidateManifestFixtures";

const seed = 20240101;
const fixtures = generateCandidateManifestFixtures(seed);
const inStratum = (stratum: CandidateManifestFixture["scenario"]["stratum"]) =>
  fixtures.filter((fixture) => fixture.scenario.stratum === stratum);

function canonicalInput(fixture: CandidateManifestFixture): ManifestInput {
  const { manifestVersion: _, normalization: __, replay: ___, ...input } = fixture.canonicalManifest;
  return structuredClone(input);
}

function reorderAndDuplicate<T>(records: T[]): void {
  records.reverse();
  if (records.length) records.push(structuredClone(records[0]));
}

describe("100 synthetic manifests: fixture infrastructure only, NOT a model-validation gate", () => {
  it("returns exactly 100 versioned unique cases with ten cases per named stratum", () => {
    expect(fixtures).toHaveLength(100);
    expect(new Set(fixtures.map((fixture) => fixture.motorcycleIdentity)).size).toBe(100);
    expect(new Set(fixtures.map((fixture) => fixture.manifestHash)).size).toBe(100);
    expect(new Set(fixtures.map((fixture) => JSON.stringify(fixture.configurationIdentity))).size).toBe(100);
    const counts: Record<string, number> = {};
    for (const [index, fixture] of fixtures.entries()) {
      counts[fixture.scenario.stratum] = (counts[fixture.scenario.stratum] ?? 0) + 1;
      expect(fixture.index).toBe(index);
      expect(fixture.fixtureVersion).toBe(1);
      expect(fixture.stableSeed).toBe(seed);
      expect(fixture.scenario.caseId).toBe(`SEMANTIC_TEST_ONLY:${seed}:case:${String(index).padStart(3, "0")}`);
      expect(Object.keys(fixture).sort()).toEqual([
        "fixtureVersion", "stableSeed", "index", "scenario", "canonicalManifest", "manifestHash",
        "manifestSerialization", "expectedSemanticEligibility", "calculationGeneration",
        "motorcycleIdentity", "configurationIdentity",
      ].sort());
    }
    expect(counts).toEqual({
      sparse: 10, missing: 10, conflict: 10, unsupported: 10, duplicate_evidence: 10,
      configuration_variation: 10, profile_version_variation: 10, mileage_variation: 10,
      ownership_scope_variation: 10, eligibility_variation: 10,
    });
  });

  it("stratifies fictional catalog cases while retaining explicit missing dimensions", () => {
    const configurations = new Map<string, number>();
    for (const fixture of fixtures) {
      const { manufacturer, model, modelYear, market, variant, language } = fixture.canonicalManifest.configuration;
      // Engine size is deliberately missing in the missing stratum, not filled
      // from the nominal catalog case merely to make coverage appear complete.
      const key = JSON.stringify({ manufacturer, model, modelYear, market, variant, language });
      configurations.set(key, (configurations.get(key) ?? 0) + 1);
      expect(fixture.scenario.status).toBe("TEST_ONLY/NOT_CALIBRATED/NOT_PRODUCTION");
    }
    expect(configurations.size).toBe(10);
    expect([...configurations.values()]).toEqual(Array(10).fill(10));
    for (const stratum of new Set(fixtures.map((fixture) => fixture.scenario.stratum))) {
      expect(inStratum(stratum).map((fixture) => fixture.scenario.syntheticCatalogCaseIndex))
        .toEqual(Array.from({ length: 10 }, (_, index) => index));
    }
    expect(inStratum("missing").every((fixture) =>
      fixture.canonicalManifest.configuration.engineSize.state === "missing")).toBe(true);
    expect(fixtures.filter((fixture) => fixture.scenario.stratum !== "missing").every((fixture) =>
      fixture.canonicalManifest.configuration.engineSize.state === "present")).toBe(true);
  });

  it("reruns all 100 manifests and JSON exports byte-identically with an explicit fixed seed", () => {
    const bytes = exportCandidateManifestFixtures(seed);
    for (let rerun = 0; rerun < 3; rerun++) {
      const repeated = generateCandidateManifestFixtures(seed);
      expect(repeated).toEqual(fixtures);
      expect(repeated.map((fixture) => fixture.manifestSerialization)).toEqual(fixtures.map((fixture) => fixture.manifestSerialization));
      expect(exportCandidateManifestFixtures(seed)).toBe(bytes);
    }
    expect(JSON.parse(bytes)).toEqual(fixtures);
  });

  it("changes every identity/hash on seed changes, but keeps strata and dimensions fixed", () => {
    const changed = generateCandidateManifestFixtures(seed + 1);
    for (const [index, fixture] of changed.entries()) {
      expect(fixture.motorcycleIdentity).not.toBe(fixtures[index].motorcycleIdentity);
      expect(fixture.configurationIdentity).not.toEqual(fixtures[index].configurationIdentity);
      expect(fixture.manifestHash).not.toBe(fixtures[index].manifestHash);
      expect(fixture.scenario.stratum).toBe(fixtures[index].scenario.stratum);
      expect(fixture.scenario.syntheticCatalogCaseIndex).toBe(fixtures[index].scenario.syntheticCatalogCaseIndex);
    }
    for (const boundary of [0, Number.MAX_SAFE_INTEGER]) {
      expect(generateCandidateManifestFixtures(boundary)).toHaveLength(100);
      expect(exportCandidateManifestFixtures(boundary)).toBe(exportCandidateManifestFixtures(boundary));
    }
  });

  it("rejects absent, nonfinite, fractional, negative, unsafe and raw-object seeds without inspecting them", () => {
    for (const invalid of [undefined, null, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1,
      "123", { privateRecords: "never-imported" }]) {
      expect(() => generateCandidateManifestFixtures(invalid as number)).toThrow(/explicit nonnegative safe integer seed/);
      expect(() => exportCandidateManifestFixtures(invalid as number)).toThrow(/explicit nonnegative safe integer seed/);
    }
    const privateInput = { get privateRecords() { throw new Error("must not inspect raw records"); } };
    expect(() => generateCandidateManifestFixtures(privateInput as unknown as number))
      .toThrow(/explicit nonnegative safe integer seed/);
  });

  it("recanonicalizes each typed canonical result with identical hash, serialization and generation", () => {
    for (const fixture of fixtures) {
      const result: ReturnType<typeof canonicalizeHealthInputs> = canonicalizeHealthInputs(canonicalInput(fixture));
      expect(result.manifest).toEqual(fixture.canonicalManifest);
      expect(result.serialization).toBe(fixture.manifestSerialization);
      expect(result.hash).toBe(fixture.manifestHash);
      expect(JSON.stringify(fixture.canonicalManifest)).toBe(fixture.manifestSerialization);
      expect(fixture.expectedSemanticEligibility).toEqual(result.manifest.eligibility);
      expect(fixture.calculationGeneration).toEqual(result.manifest.generation);
      expect(result.manifest.replay.completeCalculationReplay).toBe(false);
    }
  });

  it("preserves duplicate/adverse evidence and same-ID conflicts under reordered/duplicated typed records", () => {
    for (const fixture of fixtures) {
      const input = canonicalInput(fixture);
      reorderAndDuplicate(input.components);
      reorderAndDuplicate(input.maintenance);
      reorderAndDuplicate(input.evidence);
      reorderAndDuplicate(input.evidenceLinks);
      reorderAndDuplicate(input.observations);
      reorderAndDuplicate(input.history);
      input.eligibility.undecidedReasons.reverse();
      input.eligibility.undecidedReasons.push(...input.eligibility.undecidedReasons);
      const reordered: ManifestInput = { ...Object.fromEntries(Object.entries(input).reverse()) } as ManifestInput;
      const result: ReturnType<typeof canonicalizeHealthInputs> = canonicalizeHealthInputs(reordered);
      expect(result.serialization).toBe(fixture.manifestSerialization);
      expect(result.hash).toBe(fixture.manifestHash);
    }
    for (const fixture of inStratum("duplicate_evidence")) {
      const manifest = fixture.canonicalManifest;
      expect(manifest.evidence).toHaveLength(2);
      expect(manifest.evidenceLinks).toHaveLength(1);
      expect(new Set(manifest.evidence.map((evidence) => evidence.id)).size).toBe(1);
      expect(manifest.evidence.map((evidence) => evidence.provenance.state).sort()).toEqual(["present", "unknown"]);
      expect(manifest.eligibility.states.insufficient_evidence).toBe(true);
      expect(manifest.eligibility.states.eligible).toBe(false);
    }
  });

  it("keeps zero, unknown, missing, null, unsupported and unavailable mileages distinct, with exact decimals", () => {
    const mileages = inStratum("mileage_variation").map((fixture) => fixture.canonicalManifest.mileage.value);
    expect(mileages).toEqual([
      { state: "present", value: "0" }, { state: "unknown" }, { state: "missing" },
      { state: "null" }, { state: "unsupported" }, { state: "unavailable", reason: "deleted" },
      { state: "unavailable", reason: "redacted" }, { state: "unavailable", reason: "not_recorded" },
      { state: "present", value: "125.5" }, { state: "present", value: "9007199254740993.01" },
    ]);
    expect(new Set(mileages.map((value) => JSON.stringify(value))).size).toBe(10);
    // Isolate the cells from identity differences: the engine must distinguish them too.
    const input = canonicalInput(inStratum("mileage_variation")[0]);
    const hashes = mileages.map((value) =>
      canonicalizeHealthInputs({ ...input, mileage: { ...input.mileage, value } }).hash);
    expect(new Set(hashes).size).toBe(10);
  });

  it("retains sparse and missing cases without fabricating positive evidence", () => {
    for (const fixture of inStratum("sparse")) {
      expect(fixture.canonicalManifest.components).toEqual([]);
      expect(fixture.canonicalManifest.evidence).toEqual([]);
      expect(fixture.canonicalManifest.mileage.value).toEqual({ state: "unknown" });
      expect(fixture.expectedSemanticEligibility.decision).toBe("undecided");
    }
    for (const fixture of inStratum("missing")) {
      expect(fixture.canonicalManifest.mileage.value).toEqual({ state: "missing" });
      expect(fixture.canonicalManifest.components[0].immutableProfileVersion).toEqual({ state: "missing" });
      expect(fixture.expectedSemanticEligibility.states.missing_required_input).toBe(true);
    }
  });

  it("retains unresolved proposals and unsupported cases, never resolving or measuring them", () => {
    for (const fixture of inStratum("conflict")) {
      const observations = fixture.canonicalManifest.observations;
      expect(observations).toHaveLength(2);
      expect(observations[0].id).toBe(observations[1].id);
      expect(observations[0].value).not.toEqual(observations[1].value);
      for (const observation of observations) {
        expect(observation.measurement).toMatchObject({
          states: { conflicted: true, correction_proposed: true, adjudication_pending: true, measured: false },
          measurementAuthority: "not_established", resolution: "not_established",
          conflictBasis: "proposal_value_disagreement", verifier: null, adjudicatedAt: null,
        });
      }
      expect(fixture.expectedSemanticEligibility.states.unresolved_conflict).toBe(true);
      expect(fixture.expectedSemanticEligibility.decision).toBe("ineligible");
    }
    for (const fixture of inStratum("unsupported")) {
      expect(fixture.canonicalManifest.configuration.support).toEqual({ state: "present", value: "unsupported" });
      expect(fixture.canonicalManifest.components[0].typeId).toEqual({ state: "unsupported" });
      expect(fixture.expectedSemanticEligibility.decision).toBe("ineligible");
      expect(fixture.expectedSemanticEligibility.states.eligible).toBe(false);
    }
  });

  it("preserves immutable versions and configuration variations without claiming historical replay", () => {
    for (const fixture of inStratum("profile_version_variation")) {
      const components = fixture.canonicalManifest.components;
      expect(components).toHaveLength(2);
      expect(components[0].profileId).toEqual(components[1].profileId);
      expect(new Set(components.map((component) => JSON.stringify(component.immutableProfileVersion))).size).toBe(2);
    }
    expect(inStratum("configuration_variation").filter((fixture) =>
      fixture.canonicalManifest.configuration.revision.state === "present")).toHaveLength(5);
    for (const fixture of fixtures) {
      expect(fixture.canonicalManifest.configuration.basis).toBe("present_catalog_not_historical_pin");
      expect(fixture.canonicalManifest.replay.completeCalculationReplay).toBe(false);
    }
  });

  it("does not turn unknown/prior ownership scope into an authorized owner or reveal actor identities", () => {
    for (const fixture of inStratum("ownership_scope_variation")) {
      expect(fixture.canonicalManifest.scope.kind).toBe("authorized_current_read");
      expect(fixture.canonicalManifest.scope.startedAt).toEqual({ state: "missing" });
      expect(["unknown", "unavailable"]).toContain(fixture.canonicalManifest.scope.epoch.state);
      expect(fixture.canonicalManifest.history[0].details).toEqual({ state: "unavailable", reason: "privacy_excluded" });
      expect(fixture.expectedSemanticEligibility.states.eligible).toBe(false);
      expect(fixture.expectedSemanticEligibility.states.unauthorized_input)
        .toBe(fixture.scenario.eligibilityCase === "unauthorized_scope" ? true : null);
    }
  });

  it("explicitly marks the sole positive eligibility case SEMANTIC_TEST_ONLY, not production authority", () => {
    const eligibilityCases = inStratum("eligibility_variation");
    expect(eligibilityCases.map((fixture) => fixture.expectedSemanticEligibility.decision)).toEqual([
      "eligible", "undecided", "ineligible", "ineligible", "undecided", "ineligible",
      "ineligible", "ineligible", "not_applicable", "ineligible",
    ]);
    expect(fixtures.filter((fixture) => fixture.expectedSemanticEligibility.decision === "eligible")).toHaveLength(1);
    for (const fixture of fixtures) {
      expect(fixture.calculationGeneration).toEqual({
        purpose: "semantic_test", implementation: "SEMANTIC_TEST_ONLY", version: "1",
      });
      expect(fixture.expectedSemanticEligibility.productionFormula).toBe("not_established");
      if (fixture.expectedSemanticEligibility.states.eligible) {
        expect(fixture.scenario.eligibilityContract).toBe("SEMANTIC_TEST_ONLY");
        expect(fixture.scenario.eligibilityCase).toBe("eligible");
      }
      expect(fixture.canonicalManifest.mileage.physicalAuthority).toBe("not_established");
      for (const evidence of fixture.canonicalManifest.evidence) expect(evidence.authority).toBe("not_established");
      for (const component of fixture.canonicalManifest.components) expect(component.measurement.states.measured).toBe(false);
    }
  });

  it("exports only minimized synthetic types, never private contents, deleted values, scores or raw inputs", () => {
    const forbiddenKeys = new Set([
      "ownerId", "actorId", "userId", "storageKey", "receiptUrl", "notes", "sourceText",
      "rawEvidence", "privateRecords", "overallScore", "conditionScore", "groundTruth",
    ]);
    const visit = (node: unknown): void => {
      if (!node || typeof node !== "object") return;
      for (const [key, value] of Object.entries(node)) {
        expect(forbiddenKeys.has(key)).toBe(false);
        if (key === "state" && value === "unavailable") expect(Object.keys(node).sort()).toEqual(["reason", "state"]);
        visit(value);
      }
    };
    for (const fixture of fixtures) {
      visit(fixture);
      for (const evidence of fixture.canonicalManifest.evidence) expect(evidence.contents).toEqual({ state: "unavailable", reason: "privacy_excluded" });
      for (const record of fixture.canonicalManifest.maintenance) expect(record.privateWork).toEqual({ state: "unavailable", reason: "privacy_excluded" });
      for (const component of fixture.canonicalManifest.components) expect(component.overrides).toEqual({ state: "unavailable", reason: "privacy_excluded" });
      for (const record of fixture.canonicalManifest.history) expect(record.details).toEqual({ state: "unavailable", reason: "privacy_excluded" });
    }
    // Independent calls cannot retain caller mutation in global fixture state.
    const changed = generateCandidateManifestFixtures(seed);
    changed[0].canonicalManifest.motorcycle.id = "caller-mutation";
    expect(generateCandidateManifestFixtures(seed)[0].motorcycleIdentity).toBe(fixtures[0].motorcycleIdentity);
    expect(exportCandidateManifestFixtures(seed)).not.toContain("caller-mutation");
  });
});