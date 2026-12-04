import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalizeHealthInputs, valueCell } from "./canonicalHealthInputManifest";
import { syntheticManifestInput } from "../test/canonicalManifestFixture";
import { generateCandidateManifestFixtures } from "../test/candidateManifestFixtures";
import { contributionSemantics, domainDefinitions, safetyConstraintContract, targetDefinitions, targetFamilies } from "./healthTargetDefinitions";
import { evaluateTargetContributions, type ContributionDeclaration, type TargetEvaluationRequest } from "./healthTargetContributions";
import { serializeResearch } from "./candidateModelFramework";

function setup(family: typeof targetFamilies[number] = "evidence_quality") {
  const raw = syntheticManifestInput(20260719);
  const eligible = generateCandidateManifestFixtures(20260719)[90].canonicalManifest;
  raw.eligibility = eligible.eligibility;
  raw.configuration.revision = valueCell("SEMANTIC_TEST_ONLY:revision");
  raw.configuration.support = valueCell("supported");
  raw.components[0].eligibility = eligible.components[0].eligibility;
  raw.components[0].state = valueCell("CURRENT");
  raw.components[0].fitment = valueCell("CONFIRMED");
  const input = canonicalizeHealthInputs(raw);
  const m = input.manifest; const row = m.components[0];
  const target = targetDefinitions.find((t) => t.targetFamily === family)!;
  const domain = domainDefinitions[1];
  const declaration: ContributionDeclaration = {
    contributionId: "SEMANTIC_TEST_ONLY:primary", contributionVersion: "contribution/1",
    targetId: target.targetId, targetVersion: target.targetVersion,
    domainId: domain.domainId, domainVersion: domain.domainVersion, reviewFamilyId: domain.includedComponentFamilies[0],
    manifestIdentity: { hash: input.hash, manifestVersion: m.manifestVersion }, generation: structuredClone(m.generation),
    context: structuredClone({ motorcycleId: m.motorcycle.id, configuration: m.configuration, scope: m.scope, effectiveAt: m.effectiveAt }),
    source: { collection: "components", recordId: row.id, sourceClass: "component_record" },
    evidenceMeasurementState: { measurement: structuredClone(row.measurement), evidenceAuthority: "not_established" },
    eligibilityDecision: structuredClone(row.eligibility),
    lineage: { sourceIdentity: "SEMANTIC_TEST_ONLY:source", claimIdentity: "SEMANTIC_TEST_ONLY:claim" },
    role: "primary", primaryAttribution: "SEMANTIC_TEST_ONLY:primary", assertion: "recorded_metadata",
    declarationBasis: "TRUSTED_INTERNAL_REVIEW_ONLY_NOT_AUTHORITY",
  };
  const request: TargetEvaluationRequest = {
    definitions: targetDefinitions, domains: domainDefinitions, semantics: contributionSemantics,
    contributions: [declaration],
    dependencies: [{ contributionId: declaration.contributionId, classification: "independent", dependsOn: [] }],
  };
  return { input, raw, request, declaration, run: () => evaluateTargetContributions(input, request, input.manifest.generation) };
}
function add(s: ReturnType<typeof setup>, role: ContributionDeclaration["role"], classification: TargetEvaluationRequest["dependencies"][number]["classification"]) {
  const d = { ...structuredClone(s.declaration), contributionId: "SEMANTIC_TEST_ONLY:secondary", role };
  s.request.contributions = [...s.request.contributions, d];
  s.request.dependencies = [...s.request.dependencies, { contributionId: d.contributionId, classification,
    dependsOn: classification === "independent" || classification === "unknown" ? [] : [s.declaration.contributionId] }];
  return d;
}
const codes = (s: ReturnType<typeof setup>) => s.run().contributions.flatMap((c) => c.reasons);
const primary = (s: ReturnType<typeof setup>) => s.run().contributions.filter((c) => c.disposition === "primary_metadata");

describe("19 requested target/contribution checks", () => {
  it("1 distinct target identities, including separate quality and coverage", () => {
    expect(new Set(targetDefinitions.map((t) => t.targetId)).size).toBe(10);
    expect(targetDefinitions.map((t) => t.targetFamily)).toEqual(targetFamilies);
    expect(targetDefinitions.every((t) => t.validationStatus === "NOT_VALIDATED" && t.productionInputRequirements === "NOT_FINAL")).toBe(true);
  });
  it("2 immutable registry rejects altered meaning at unchanged version AND unknown new versions", () => {
    const s = setup();
    const changed = structuredClone(targetDefinitions);
    changed[0].semanticMeaning = "changed";
    s.request.definitions = changed;
    expect(s.run().reasons).toContain("INVALID_DEFINITION_REGISTRY");
    s.request.definitions = targetDefinitions;
    s.declaration.targetVersion = "target/2";
    expect(codes(s)).toContain("INVALID_DEFINITION_REGISTRY");
  });
  it("3 observed condition and maintenance compliance have disjoint permitted sources", () => {
    expect(setup("observed_condition").run().targets[0].value).toBeNull();
    expect(targetDefinitions.find((t) => t.targetFamily === "maintenance_compliance")?.allowedEvidenceTypes).toEqual(["maintenance_record"]);
    expect(targetDefinitions[0].allowedEvidenceTypes).toEqual(["authenticated_measurement"]);
  });
  it("4 metadata admission is functional but quality and condition never become a value", () => {
    const s = setup();
    expect(primary(s)).toHaveLength(1);
    expect(s.run().targets.every((t) => t.value === null)).toBe(true);
    expect(primary(setup("observed_condition"))).toHaveLength(0);
  });
  it("5 confidence cannot become physical condition or be admitted from metadata", () => {
    expect(codes(setup("confidence"))).toContain("TARGET_NOT_VALIDATED");
    expect(targetDefinitions.find((t) => t.targetFamily === "confidence")?.semanticMeaning).toContain("not goodness");
  });
  it("6 uncertainty is not confidence complement", () => {
    const uncertainty = targetDefinitions.find((t) => t.targetFamily === "uncertainty")!;
    expect(uncertainty.semanticMeaning).toContain("not one minus confidence");
    expect(uncertainty.targetId).not.toBe(targetDefinitions.find((t) => t.targetFamily === "confidence")?.targetId);
    expect(primary(setup("uncertainty"))).toHaveLength(0);
  });
  it("7 safety is a contract with all six requirements, no invented finding or numeric score", () => {
    expect(safetyConstraintContract.required).toEqual(["authenticated_subject", "scope", "method", "severity", "applicable_configuration", "conflict_handling"]);
    expect(safetyConstraintContract.finding).toBeNull();
    expect(safetyConstraintContract.numericalConstraint).toBeNull();
    expect(safetyConstraintContract.productionRuleAuthorized).toBe(false);
    expect(primary(setup("safety_finding"))).toHaveLength(0);
  });
  it("8 contribution traceability verifies manifest, generation, evidence state and eligibility", () => {
    for (const change of [
      (d: ContributionDeclaration) => { d.manifestIdentity.hash = "wrong"; },
      (d: ContributionDeclaration) => { d.generation.version = "wrong"; },
      (d: ContributionDeclaration) => { d.evidenceMeasurementState.measurement = "not_available"; },
      (d: ContributionDeclaration) => { d.eligibilityDecision.decision = "ineligible"; },
    ]) {
      const s = setup(); change(s.declaration);
      expect(primary(s)).toHaveLength(0);
      expect(codes(s).length).toBeGreaterThan(0);
    }
  });
  it("9 exact and semantic duplicate prevention across contribution IDs and domains", () => {
    const s = setup();
    s.request.contributions = [s.declaration, structuredClone(s.declaration)];
    expect(primary(s)).toHaveLength(1);
    const copy = add(s, "primary", "independent");
    copy.domainId = domainDefinitions[4].domainId;
    copy.reviewFamilyId = domainDefinitions[4].includedComponentFamilies[0];
    expect(primary(s)).toHaveLength(1);
    expect(s.run().contributions.filter((c) => c.disposition === "duplicate")).toHaveLength(1);
    // Two claimed primaries are a disagreement, not a sort-order winner.
    copy.primaryAttribution = copy.contributionId;
    expect(primary(s)).toHaveLength(0);
    expect(codes(s)).toContain("PRIMARY_ATTRIBUTION_INVALID");
  });
  it("10 dependent versus independent signals remain distinct without an independence bonus", () => {
    const s = setup(); add(s, "supporting", "dependent");
    expect(primary(s)).toHaveLength(1);
    expect(s.run().contributions.map((c) => c.dependency)).toEqual(["independent", "dependent"]);
    expect(s.run().contributions.every((c) => !c.independenceBenefit)).toBe(true);
  });
  it("11 unknown dependence abstains, including a favorable same-support variant", () => {
    const s = setup(); add(s, "contextual", "unknown");
    expect(primary(s)).toHaveLength(0);
    expect(codes(s)).toContain("UNKNOWN_DEPENDENCE");
  });
  it("12 supporting evidence is not counted twice; derived and duplicate keep separate roles", () => {
    for (const [role, dependency, disposition] of [
      ["supporting", "corroborating", "supporting"], ["derived_nonprimary", "derived", "derived_nonprimary"],
      ["duplicate", "duplicate", "duplicate"], ["contextual", "independent", "contextual"], ["excluded", "independent", "excluded"],
    ] as const) {
      const s = setup(); add(s, role, dependency);
      expect(primary(s)).toHaveLength(1);
      expect(s.run().contributions[1].disposition).toBe(disposition);
    }
  });
  it("13 maintenance completion never asserts healthy condition", () => {
    for (const family of ["observed_condition", "maintenance_compliance"] as const) {
      const s = setup(family);
      const component = s.raw.components[0];
      s.raw.maintenance = [{
        id: "SEMANTIC_TEST_ONLY:completed", ruleId: valueCell("SEMANTIC_TEST_ONLY:rule"),
        scheduleId: valueCell("SEMANTIC_TEST_ONLY:schedule"), completedMileage: valueCell(0),
        completedAt: valueCell("2024-01-01T00:00:00Z"), verification: valueCell("owner_recorded"),
        provenance: valueCell("OWNER_REPORTED"), evidenceTier: valueCell("SELF_REPORTED"),
        ownershipEpoch: s.raw.scope.epoch, sourceVersion: valueCell("SEMANTIC_TEST_ONLY:source_version"),
        privateWork: { state: "unavailable", reason: "privacy_excluded" },
        measurement: component.measurement, eligibility: { ...component.eligibility, scope: "input" },
      }];
      Object.assign(s.input, canonicalizeHealthInputs(s.raw));
      const row = s.input.manifest.maintenance[0];
      s.declaration.manifestIdentity.hash = s.input.hash;
      s.declaration.source = { collection: "maintenance", recordId: row.id, sourceClass: "maintenance_record" };
      s.declaration.eligibilityDecision = row.eligibility;
      s.declaration.evidenceMeasurementState.measurement = row.measurement;
      s.declaration.assertion = "completion_recorded";
      expect(primary(s)).toHaveLength(0);
      expect(codes(s)).toContain(family === "observed_condition" ? "SOURCE_CLASS_NOT_ALLOWED" : "TARGET_NOT_VALIDATED");
      expect(codes(s)).not.toContain("SOURCE_CLASS_MISMATCH");
      expect(codes(s)).not.toContain("MISSING_REQUIRED_INPUT");
      expect(s.run().physicalCondition).toBe("NOT_ESTABLISHED");
    }
  });
  it("14 missing maintenance never asserts unhealthy condition", () => {
    const s = setup("maintenance_compliance");
    s.declaration.source = { collection: "maintenance", recordId: "SEMANTIC_TEST_ONLY:missing", sourceClass: "maintenance_record" };
    expect(codes(s)).toContain("SOURCE_REFERENCE_MISSING");
    expect(s.run().targets.every((t) => t.value === null)).toBe(true);
  });
  it("15 conflict does not choose a winner, including dependent favorable variants", () => {
    const s = setup(); const second = add(s, "supporting", "dependent");
    second.assertion = "unknown";
    expect(primary(s)).toHaveLength(0);
    expect(s.run().contributions.every((c) => c.reasons.includes("UNRESOLVED_CONFLICT"))).toBe(true);
  });
  it("16 configuration mismatch blocks without selecting by model name", () => {
    const s = setup(); s.declaration.context = structuredClone(s.declaration.context);
    s.declaration.context.configuration.model = valueCell("different");
    expect(codes(s)).toContain("CONTEXT_MISMATCH");
    expect(primary(s)).toHaveLength(0);
  });
  it("17 unsupported domain and undeclared family abstain", () => {
    const s = setup(); s.declaration.domainId = "free text engine";
    expect(codes(s)).toContain("UNSUPPORTED_DOMAIN");
    expect(s.run().contributions[0].domain).toBe("unsupported");
    const other = setup(); other.declaration.reviewFamilyId = "production:brake-pad";
    expect(codes(other)).toContain("UNSUPPORTED_DOMAIN");
    expect(domainDefinitions.every((d) => !d.productionFamilyBindings.length)).toBe(true);
  });
  it("18 identical manifest and definitions deterministic; input ordering and mutation safe", () => {
    const s = setup(); add(s, "supporting", "corroborating");
    const before = serializeResearch(s.request);
    const output = serializeResearch(s.run());
    expect(serializeResearch(s.run())).toBe(output);
    expect(serializeResearch(s.request)).toBe(before);
    s.request.contributions = [...s.request.contributions].reverse();
    s.request.dependencies = [...s.request.dependencies].reverse();
    expect(serializeResearch(s.run())).toBe(output);
  });
  it("19 all five V9 files byte-identical to the owning agent's pre-work baseline", () => {
    // Copied from the independently captured pre-work baseline, not calculated
    // from current files. Portable to a fresh checkout without session state.
    const baseline = [
      ["artifacts/api-server/src/lib/healthEngine.ts", "38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b"],
      ["artifacts/api-server/src/lib/healthEngine.test.ts", "ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2"],
      ["artifacts/api-server/src/routes/healthIntelligence.ts", "d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026"],
      ["artifacts/rahal/context/HealthContext.tsx", "0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab"],
      ["artifacts/rahal/lib/healthPhase9.ts", "1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1"],
    ] as const;
    expect(baseline).toHaveLength(5);
    for (const [path, hash] of baseline) {
      expect(createHash("sha256").update(readFileSync(resolve("../..", path))).digest("hex")).toBe(hash);
    }
  });
});

describe("fail-closed adversarial admission", () => {
  it("fails graph cycles, missing refs and malformed independent edges", () => {
    const s = setup(); const second = add(s, "supporting", "dependent");
    s.request.dependencies = [
      { contributionId: s.declaration.contributionId, classification: "dependent", dependsOn: [second.contributionId] },
      { contributionId: second.contributionId, classification: "dependent", dependsOn: [s.declaration.contributionId] },
    ];
    expect(codes(s)).toContain("DEPENDENCY_CYCLE"); expect(primary(s)).toHaveLength(0);
    s.request.dependencies = [{ contributionId: s.declaration.contributionId, classification: "independent", dependsOn: ["absent"] },
      s.request.dependencies[1]];
    expect(codes(s)).toContain("DEPENDENCY_REFERENCE_MISSING"); expect(primary(s)).toHaveLength(0);
  });
  it("requires declarations, sources, lineage and dependency for every record", () => {
    const s = setup(); s.request.contributions = []; s.request.dependencies = [];
    expect(s.run().reasons).toContain("NO_DECLARED_CONTRIBUTION");
    const unknown = setup(); unknown.declaration.lineage.sourceIdentity = null;
    expect(codes(unknown)).toContain("LINEAGE_NOT_ESTABLISHED");
    unknown.request.dependencies = [];
    expect(unknown.run().status).toBe("research_error");
  });
  it("rejects altered independent contribution/domain semantics and arbitrary plugins/private keys", () => {
    for (const member of ["domains", "semantics"] as const) {
      const s = setup();
      (s.request as unknown as Record<string, unknown>)[member] = member === "domains"
        ? s.request.domains.map((d) => ({ ...d, semanticScope: "changed" }))
        : { ...s.request.semantics, primary: "changed" };
      expect(s.run().reasons).toContain("INVALID_DEFINITION_REGISTRY");
    }
    for (const value of [() => null, "private artifact", undefined]) {
      const s = setup();
      Object.assign(s.declaration, { actor: value });
      expect(s.run().reasons).toContain("INVALID_DECLARATIONS");
    }
    const s = setup();
    Object.defineProperty(s.request, "plugin", { get: () => { throw Error("must never run"); } });
    expect(s.run().reasons).toContain("INVALID_DECLARATIONS");
  });
  it("preserves each absent context state and manifest eligibility unknown/conflict", () => {
    for (const [cell, code] of [
      [{ state: "missing" }, "MISSING_REQUIRED_INPUT"], [{ state: "unknown" }, "UNKNOWN_INPUT"],
      [{ state: "null" }, "NULL_INPUT"], [{ state: "unsupported" }, "UNSUPPORTED_INPUT"],
      [{ state: "unavailable", reason: "deleted" }, "UNAVAILABLE_INPUT"],
    ] as const) {
      const s = setup(); s.raw.configuration.revision = cell;
      const input = canonicalizeHealthInputs(s.raw);
      const out = evaluateTargetContributions(input, s.request, input.manifest.generation);
      expect(out.contributions[0].reasons).toContain(code);
      expect(out.contributions[0].disposition).toBe("excluded");
    }
    for (const key of ["unresolved_conflict", "contradictory_input"] as const) {
      const s = setup(); s.raw.eligibility.states[key] = true;
      const input = canonicalizeHealthInputs(s.raw);
      expect(evaluateTargetContributions(input, s.request, input.manifest.generation).contributions[0].disposition).toBe("excluded");
    }
  });
  it("does not promote GPS, OCR or copied declaration eligibility into physical authority", () => {
    for (const sourceClass of ["gps_telemetry", "ai_ocr_extraction", "authenticated_measurement"] as const) {
      const s = setup("observed_condition"); s.declaration.source.sourceClass = sourceClass;
      expect(codes(s)).toContain("SOURCE_CLASS_MISMATCH");
      expect(primary(s)).toHaveLength(0);
    }
  });
  it("does not leak raw internal IDs, hash, actor data or malformed input in output", () => {
    const s = setup();
    const output = serializeResearch(s.run());
    expect(output).not.toContain("SEMANTIC_TEST_ONLY");
    expect(output).not.toContain(s.input.hash);
    expect(output).not.toContain("recordId");
    s.input.hash = "private diagnostic text";
    expect(serializeResearch(s.run())).not.toContain("private diagnostic text");
    expect(s.run().reasons).toContain("INVALID_MANIFEST");
  });
  it("same-ID adverse manifest variants cannot supply a surviving favorable representation", () => {
    const s = setup(); s.raw.components.push({ ...structuredClone(s.raw.components[0]), profileId: { state: "unknown" } });
    const input = canonicalizeHealthInputs(s.raw);
    s.declaration.manifestIdentity.hash = input.hash;
    const out = evaluateTargetContributions(input, s.request, input.manifest.generation);
    expect(out.contributions[0].reasons).toContain("SOURCE_VARIANTS_UNRESOLVED");
    expect(out.contributions[0].reasons).toContain("UNKNOWN_INPUT");
    expect(out.contributions[0].disposition).toBe("excluded");
  });
  it("different manifest rows still deduplicate on either explicit source OR claim lineage", () => {
    for (const shared of ["sourceIdentity", "claimIdentity"] as const) {
      const s = setup(); const alias = add(s, "primary", "independent");
      const row = { ...structuredClone(s.raw.components[0]), id: "SEMANTIC_TEST_ONLY:second_row" };
      s.raw.components.push(row);
      Object.assign(s.input, canonicalizeHealthInputs(s.raw));
      alias.source.recordId = row.id;
      alias.lineage[shared === "sourceIdentity" ? "claimIdentity" : "sourceIdentity"] = "SEMANTIC_TEST_ONLY:distinct";
      for (const d of s.request.contributions) d.manifestIdentity.hash = s.input.hash;
      expect(primary(s)).toHaveLength(1);
      expect(s.run().contributions[1].disposition).toBe("duplicate");
      expect(s.run().contributions[1].primaryAttributionRef).toBe("contribution:0");
      alias.primaryAttribution = alias.contributionId;
      expect(primary(s)).toHaveLength(0);
      expect(codes(s)).toContain("PRIMARY_ATTRIBUTION_INVALID");
    }
  });
  it("different targets cannot count a shared source again or hide withheld dependent variants", () => {
    const s = setup(); const alias = add(s, "primary", "independent");
    alias.targetId = targetDefinitions.find((t) => t.targetFamily === "evidence_coverage")!.targetId;
    expect(primary(s)).toHaveLength(0);
    expect(s.run().contributions.every((c) => c.reasons.includes("TARGET_NOT_VALIDATED"))).toBe(true);
    expect(s.run().targets.every((t) => t.value === null)).toBe(true);
  });
});