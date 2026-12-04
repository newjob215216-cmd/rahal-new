import { describe, expect, it } from "vitest";
import { canonicalizeHealthInputs, decimal, instant, labelCell, manifestInputSchema, missing, unavailable, valueCell } from "./canonicalHealthInputManifest";
import { syntheticManifestInput, exportCanonicalManifestFixture } from "../test/canonicalManifestFixture";
import { hasForbiddenHealthEligibilityInput } from "./healthEligibility";
import { assertOdometerAuthorityInput } from "./odometerAuthority";

describe("internal canonical input manifest", () => {
  it("identical authorized inputs repeatedly yield byte-identical serialization and versioned hashes without mutation", () => {
    const input = syntheticManifestInput(1);
    const before = JSON.stringify(input);
    const first = canonicalizeHealthInputs(input);
    for (let n = 0; n < 25; n++) expect(canonicalizeHealthInputs(input)).toEqual(first);
    expect(JSON.stringify(input)).toBe(before);
    expect(first.hash).toMatch(/^sha256:canonical-health-input\/1:[0-9a-f]{64}$/);
    expect(first.manifest.replay.completeCalculationReplay).toBe(false);
  });
  for (const coordinate of ["configuration", "profile", "evidence", "mileage", "eligibility", "generation", "ownership", "effectiveAt"] as const) {
    it(`detects a changed ${coordinate}`, () => {
      const input = syntheticManifestInput(1);
      const original = canonicalizeHealthInputs(input).hash;
      if (coordinate === "configuration") input.configuration.id = valueCell("SEMANTIC_TEST_ONLY:other");
      if (coordinate === "profile") input.components[0].immutableProfileVersion = valueCell(2);
      if (coordinate === "evidence") input.evidence.push({
        id: "SEMANTIC_TEST_ONLY:evidence", kind: "evidence", provenance: valueCell("OWNER_REPORTED"),
        createdAt: missing(), availability: "authorized_row_only", authority: "not_established", contents: unavailable("privacy_excluded"),
      });
      if (coordinate === "mileage") input.mileage.value = valueCell(1);
      if (coordinate === "eligibility") input.eligibility.states.unsupported_component = true;
      if (coordinate === "generation") input.generation.version = "2";
      if (coordinate === "ownership") input.scope.epoch = valueCell("SEMANTIC_TEST_ONLY:new-epoch");
      if (coordinate === "effectiveAt") input.effectiveAt = valueCell("2024-01-02T00:00:00Z");
      expect(canonicalizeHealthInputs(input).hash).not.toBe(original);
    });
  }
  it("normalizes unordered record/key sets and exact duplicates, preserving adverse same-ID variants", () => {
    const input = syntheticManifestInput(2);
    const adverse = structuredClone(input.components[0]);
    adverse.fitment = valueCell("INCOMPATIBLE");
    input.components.push(adverse);
    const first = canonicalizeHealthInputs(input);
    input.components.reverse();
    input.components.push(structuredClone(adverse));
    input.eligibility.undecidedReasons.reverse();
    input.eligibility.undecidedReasons.push(input.eligibility.undecidedReasons[0]);
    const reversed = Object.fromEntries(Object.entries(input).reverse()) as typeof input;
    expect(canonicalizeHealthInputs(reversed)).toEqual(first);
    expect(first.manifest.components).toHaveLength(2);
  });
  it("distinguishes unknown, missing, explicit null, zero, unsupported, deleted and redacted", () => {
    const input = syntheticManifestInput(3);
    const states = [missing(), { state: "unknown" as const }, { state: "null" as const }, valueCell(0),
      { state: "unsupported" as const }, unavailable("deleted"), unavailable("redacted")];
    const hashes = states.map((value) => canonicalizeHealthInputs({ ...input, mileage: { ...input.mileage, value } }).hash);
    expect(new Set(hashes).size).toBe(states.length);
    expect(valueCell(undefined)).toEqual(missing());
    expect(valueCell(null)).toEqual({ state: "null" });
    expect(canonicalizeHealthInputs(input).manifest.mileage.value).toEqual(valueCell("0"));
    expect(() => canonicalizeHealthInputs({ ...input, effectiveAt: undefined } as any)).toThrow();
  });
  it("normalizes decimal/date representation exactly; does not case-fold identities", () => {
    const input = syntheticManifestInput(4);
    const first = canonicalizeHealthInputs(input);
    input.mileage.value = valueCell(" -0.000 ");
    input.effectiveAt = valueCell("2024-01-01T03:00:00+03:00");
    expect(canonicalizeHealthInputs(input)).toEqual(first);
    expect(decimal("9007199254740993.0100")).toBe("9007199254740993.01");
    expect(decimal("1e-3")).toBe("0.001");
    expect(instant("2024-01-01 03:00:00.123456+03")).toBe("2024-01-01T00:00:00.123456Z");
    expect(instant(new Date("2024-01-01T00:00:00.123Z"))).toBe("2024-01-01T00:00:00.123000Z");
    expect(labelCell(" owner_reported ", ["OWNER_REPORTED"])).toEqual(valueCell("OWNER_REPORTED"));
    expect(labelCell("UNKNOWN", ["UNKNOWN"])).toEqual({ state: "unknown" });
    expect(labelCell("private source", ["UNKNOWN"])).toEqual({ state: "unsupported" });
    input.motorcycle.id = input.motorcycle.id.toLowerCase();
    expect(canonicalizeHealthInputs(input).hash).not.toBe(first.hash);
    for (const value of ["", "NaN", "Infinity", "1,000", "1e999"]) expect(() => decimal(value)).toThrow();
    for (const value of ["2024-01-01", "2024-02-30T00:00:00Z", "invalid"]) expect(() => instant(value)).toThrow();
  });
  it("retains conflict and unsupported semantics without selecting a winner", () => {
    const input = syntheticManifestInput(5);
    input.components[0].measurement.states.conflicted = true;
    input.components[0].measurement.conflictBasis = "proposal_value_disagreement";
    input.configuration.support = valueCell("unsupported");
    input.eligibility.states.unresolved_conflict = true;
    const result = canonicalizeHealthInputs(input).manifest;
    expect(result.components[0].measurement.states.conflicted).toBe(true);
    expect(result.components[0].measurement.resolution).toBe("not_established");
    expect(result.configuration.support).toEqual(valueCell("unsupported"));
    expect(result.eligibility.states.unresolved_conflict).toBe(true);
  });
  it("strictly rejects private extra fields, unavailable values, raw reasons and untyped contents", () => {
    const input = syntheticManifestInput(6);
    for (const extra of [{ actorId: "PRIVATE" }, { notes: "PRIVATE" }, { source: "PRIVATE" }, { storageKey: "/objects/private" }]) {
      expect(() => canonicalizeHealthInputs({ ...input, ...extra } as any)).toThrow();
    }
    expect(() => canonicalizeHealthInputs({ ...input, mileage: { ...input.mileage, value: { ...unavailable("deleted"), value: 12 } } } as any)).toThrow();
    input.eligibility.undecidedReasons = ["private source"] as any;
    expect(() => canonicalizeHealthInputs(input)).toThrow();
  });
  it("recanonicalizes the typed normalized inputs identically without adding a generation or time", () => {
    const first = canonicalizeHealthInputs(syntheticManifestInput(7));
    const { manifestVersion: _, normalization: __, replay: ___, ...normalized } = first.manifest;
    expect(canonicalizeHealthInputs(normalized)).toEqual(first);
    expect(() => manifestInputSchema.parse({ ...normalized, generation: undefined })).toThrow();
    expect(() => manifestInputSchema.parse({ ...normalized, generation: { ...normalized.generation, version: "" } })).toThrow();
  });
  it("exports deterministic synthetic fixtures only, with all required preparation fields and no output score", () => {
    const text = exportCanonicalManifestFixture(17);
    expect(text).toBe(exportCanonicalManifestFixture(17));
    const fixture = JSON.parse(text);
    expect(fixture).toMatchObject({ fixtureVersion: 1, stableSeed: 17,
      expectedSemanticEligibility: { decision: "undecided" }, calculationGeneration: { purpose: "semantic_test" } });
    expect(fixture.manifestHash).toBe(canonicalizeHealthInputs(syntheticManifestInput(17)).hash);
    expect(fixture.motorcycleIdentity).toContain("SEMANTIC_TEST_ONLY");
    expect(fixture.configurationIdentity.state).toBe("present");
    expect(text).not.toMatch(/overallScore|conditionScore|ownerId|storageKey/);
    expect(() => exportCanonicalManifestFixture("private-input" as any)).toThrow();
  });
  it("denies all manifest/hash/generation/authority aliases in commands, never opaque notes", () => {
    const fields = ["manifest", "canonicalManifest", "canonical_manifest", "healthInputManifest", "health_input_manifest",
      "canonicalHealthInputManifest", "canonical_health_input_manifest", "inputManifest", "input_manifest",
      "canonicalHash", "canonical_hash", "manifestHash", "manifest_hash", "canonicalManifestHash", "canonical_manifest_hash",
      "calculationGeneration", "calculation_generation", "authorityState", "authority_state", "eligibilityDecision"];
    for (const field of fields) for (const value of [null, false, "forged", {}]) {
      expect(hasForbiddenHealthEligibilityInput({ [field]: value })).toBe(true);
      for (const envelope of ["data", "component", "initialService", "ride"]) {
        expect(() => assertOdometerAuthorityInput({ [envelope]: { [field]: value } })).toThrow();
      }
    }
    expect(() => assertOdometerAuthorityInput({ notes: { manifest: "ordinary text" }, source: "canonicalHash",
      parameterOverride: { calculationGeneration: "opaque" }, route: [{ authorityState: "telemetry" }] })).not.toThrow();
    expect(() => assertOdometerAuthorityInput({ resolvedConflict: false })).toThrow(/measurement/);
  });
});