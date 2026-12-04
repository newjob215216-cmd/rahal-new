/**
 * Closed research fixture adapter. Its ONLY catalog source is the pinned,
 * public-only artifact below. This is not an arbitrary-payload exporter and
 * does not extend/relax reference/1 or the original seed-only math gate.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { syntheticManifestInput } from "./canonicalManifestFixture";
import { canonicalizeHealthInputs, unavailable, valueCell, type ManifestInput } from "../lib/canonicalHealthInputManifest";
import { serializeResearch, verifyCandidateInput } from "../lib/candidateModelFramework";
import { freezeResearch } from "../lib/candidateSemanticModels";
import { targetDefinitions, domainDefinitions, contributionSemantics } from "../lib/healthTargetDefinitions";
import { evaluateMath, type MathInput, type MathOutput } from "../lib/healthMathEvaluation";
import { mathDefinitions, mathTarget } from "../lib/healthMathDefinitions";
import { referenceDataOnly } from "../lib/healthReferenceContract";
import type { ContributionDeclaration } from "../lib/healthTargetContributions";
import type { EligibilityState } from "../lib/healthEligibility";

type CatalogRow = { id: string; manufacturer: string; model: string; model_year: number; engine_size: string;
  variant: string; market: string; language: string; normalized_key: string; supported: boolean };
type Snapshot = {
  version: string; capture: { capturedAt: string; codeCommit: string; origin: string; queries: number; contentHash: string };
  payload: { selectionPolicy: string; availability: Record<string, number>; records: CatalogRow[];
    links: { configuration_id: string; source_id: string }[];
    sources: { id: string; provider: string; source_version: string; status: string; license_status: string; limitations: string }[] };
};
export const catalogContentHash = "57bb55bf166fdc6835c9497911ac30d33d310432d54dbead6dc650d11a403eef";
// No caller path/URL/data accepted. Tests work offline after capture.
const snapshot: Snapshot = JSON.parse(readFileSync(new URL("./controlledCatalogSnapshot.json", import.meta.url), "utf8"));
if (snapshot.version !== "controlled-public-catalog/1" ||
  createHash("sha256").update(JSON.stringify(snapshot.payload)).digest("hex") !== catalogContentHash ||
  snapshot.capture.contentHash !== catalogContentHash || snapshot.payload.records.length !== 100 ||
  new Set(snapshot.payload.records.map((r) => r.id)).size !== 100 ||
  snapshot.payload.records.some((r) => !snapshot.payload.links.some((l) => l.configuration_id === r.id)))
  throw new Error("PINNED_PUBLIC_CATALOG_IDENTITY_MISMATCH");
export const catalogSnapshot = freezeResearch(snapshot);
export const controlledProtocol = freezeResearch({
  version: "controlled-verification/1", scenarioVersion: "controlled-physical-scenario/1",
  seed: 20260803, evaluationAt: "2024-01-01T00:00:00Z", requiredCases: 100,
  markers: ["TEST_REFERENCE_ONLY", "NOT_REAL_WORLD_GROUND_TRUTH", "NOT_PRODUCTION_CALIBRATION"],
  meaning: "CONTROLLED_TARGET_STATE_BOUNDARIES_NOT_PHYSICAL_PREDICTIONS",
  catalogContentHash, physicalModelGate: "NOT_RUN", selection: "NO_RANKING_OR_WINNER",
});
export const controlledScenarios = [
  "unestablished", "missing_required_input", "unresolved_conflict", "unsupported_configuration",
  "unsupported_component", "stale_input", "unauthorized_input", "contradictory_input",
  "late_evidence", "previous_epoch",
] as const;
type Scenario = typeof controlledScenarios[number];
const absentText = (value: string) => value === "UNKNOWN" ? { state: "unknown" as const } : valueCell(value);

/** No catalog fact is replaced by a scenario. Support/epoch adversity is an
 * explicitly synthetic eligibility/context input, not a catalog assertion. */
export function controlledRawCase(ordinal: number): ManifestInput {
  if (!Number.isInteger(ordinal) || ordinal < 0 || ordinal >= 100) throw new Error("INVALID_CONTROLLED_ORDINAL");
  const record = catalogSnapshot.payload.records[ordinal];
  const kind = controlledScenarios[ordinal % controlledScenarios.length];
  const raw = syntheticManifestInput(controlledProtocol.seed + ordinal);
  const prefix = `SEMANTIC_TEST_ONLY:controlled:${ordinal}`;
  raw.motorcycle.id = `${prefix}:motorcycle`;
  raw.generation = { purpose: "semantic_test", implementation: "controlled-catalog", version: "1" };
  raw.effectiveAt = valueCell(controlledProtocol.evaluationAt);
  raw.configuration = {
    id: valueCell(record.id), revision: unavailable("not_recorded"), basis: "present_catalog_not_historical_pin",
    manufacturer: valueCell(record.manufacturer), model: valueCell(record.model), modelYear: valueCell(record.model_year),
    engineSize: absentText(record.engine_size), market: absentText(record.market), variant: absentText(record.variant),
    language: absentText(record.language), support: valueCell(record.supported ? "supported" : "unsupported"),
  };
  raw.scope.epoch = valueCell(`${prefix}:epoch:current`);
  raw.mileage.value = kind === "missing_required_input" ? { state: "missing" } : valueCell(String(ordinal * 100));
  if (!["unestablished", "late_evidence", "previous_epoch"].includes(kind)) {
    const state = kind as EligibilityState;
    raw.eligibility.decision = "ineligible";
    raw.eligibility.states[state] = true;
    raw.eligibility.blockingStates = [state];
  }
  const component = raw.components[0];
  component.id = `${prefix}:component`;
  component.configurationId = valueCell(record.id);
  // These catalog properties do not exist. Do not infer them from model names.
  component.typeId = unavailable("not_recorded");
  component.profileId = unavailable("not_recorded");
  component.immutableProfileVersion = unavailable("not_recorded");
  component.state = valueCell((["STAGED", "CURRENT", "REMOVED"] as const)[ordinal % 3]);
  component.fitment = valueCell("UNCONFIRMED");
  component.installedAt = kind === "missing_required_input" ? { state: "missing" } : valueCell("2023-12-31T00:00:00Z");
  if (kind === "unresolved_conflict") component.measurement.states.conflicted = true;
  if (kind === "unsupported_component") component.eligibility = { ...structuredClone(raw.eligibility), scope: "component" };
  raw.maintenance = [{
    id: `${prefix}:maintenance`, ruleId: unavailable("not_recorded"), scheduleId: unavailable("not_recorded"),
    completedMileage: kind === "missing_required_input" ? { state: "unknown" } : valueCell(String(ordinal * 100)),
    completedAt: valueCell("2023-12-31T00:00:00Z"), verification: valueCell("owner_recorded"),
    provenance: valueCell("OWNER_REPORTED"), evidenceTier: valueCell("SELF_REPORTED"),
    ownershipEpoch: kind === "previous_epoch" ? valueCell(`${prefix}:epoch:previous`) : raw.scope.epoch,
    sourceVersion: unavailable("not_recorded"), privateWork: unavailable("privacy_excluded"),
    measurement: structuredClone(component.measurement), eligibility: structuredClone(raw.eligibility),
  }];
  raw.evidence = [{
    id: `${prefix}:evidence`, kind: "document", provenance: valueCell("DOCUMENT_PROVIDED"),
    createdAt: valueCell(kind === "late_evidence" ? "2024-01-02T00:00:00Z" : "2023-12-31T00:00:00Z"),
    availability: "authorized_row_only", authority: "not_established", contents: unavailable("privacy_excluded"),
  }];
  raw.history = [{
    id: `${prefix}:history`, eventType: valueCell("MAINTENANCE"), effectiveAt: valueCell("2023-12-31T00:00:00Z"),
    mileage: raw.mileage.value, provenance: valueCell("OWNER_REPORTED"), revision: valueCell(1), details: unavailable("privacy_excluded"),
  }];
  return raw;
}

export function generateControlledCases() {
  return catalogSnapshot.payload.records.map((catalog, ordinal) => {
    const input = canonicalizeHealthInputs(controlledRawCase(ordinal));
    const m = input.manifest;
    const domain = domainDefinitions[ordinal % domainDefinitions.length];
    const sources = [
      { collection: "components", recordId: m.components[0].id, sourceClass: "component_record" },
      { collection: "maintenance", recordId: m.maintenance[0].id, sourceClass: "maintenance_record" },
    ] as const;
    const contributions: ContributionDeclaration[] = sources.map((source, index) => {
      const row = index === 0 ? m.components[0] : m.maintenance[0];
      const id = `SEMANTIC_TEST_ONLY:controlled:${ordinal}:contribution:${index}`;
      return { contributionId: id, contributionVersion: "contribution/1",
        targetId: "review_target:evidence_quality", targetVersion: "target/1",
        domainId: domain.domainId, domainVersion: domain.domainVersion, reviewFamilyId: domain.includedComponentFamilies[0],
        manifestIdentity: { hash: input.hash, manifestVersion: m.manifestVersion }, generation: m.generation,
        context: { motorcycleId: m.motorcycle.id, configuration: m.configuration, scope: m.scope, effectiveAt: m.effectiveAt },
        source, evidenceMeasurementState: { measurement: row.measurement, evidenceAuthority: "not_established" },
        eligibilityDecision: row.eligibility, lineage: { sourceIdentity: id, claimIdentity: id }, role: "primary",
        primaryAttribution: id, assertion: "recorded_metadata", declarationBasis: "TRUSTED_INTERNAL_REVIEW_ONLY_NOT_AUTHORITY" };
    });
    const experiment: MathInput = { input, generation: m.generation,
      request: { definitions: targetDefinitions, domains: domainDefinitions, semantics: contributionSemantics,
        contributions, dependencies: contributions.map((c) => ({ contributionId: c.contributionId, classification: "independent", dependsOn: [] })) },
      bindings: [{ domain: domain.domainId, coordinate: "left", contributionId: contributions[0].contributionId }] };
    return {
      ordinal, caseVersion: "controlled-catalog-case/1", catalogId: catalog.id,
      catalogContentHash, scenario: controlledScenarios[ordinal % controlledScenarios.length],
      contextOrigin: { identity: "PUBLIC_CATALOG", configurationGeneration: "UNAVAILABLE_NOT_RECORDED",
        components: "SYNTHETIC_UNCONFIRMED_NOT_CATALOG_INSTALLATION", lifecycle: "SYNTHETIC",
        mileage: "SYNTHETIC_NOT_PHYSICAL_AUTHORITY", maintenance: "SYNTHETIC_NO_APPLICABLE_RULE",
        evidence: "SYNTHETIC_NO_VERIFICATION_AUTHORITY", history: "SYNTHETIC", ownershipEpoch: "SYNTHETIC",
        eligibility: "SYNTHETIC_BOUNDARY_NOT_PRODUCTION" },
      physicalScenario: {
        version: controlledProtocol.scenarioVersion, markers: controlledProtocol.markers,
        // Cross-product covers all ten concepts and seven domains without
        // silently defining a numerical physical target or mapping.
        states: targetDefinitions.flatMap((target) => domainDefinitions.map((d) => ({
          targetId: target.targetId, targetVersion: target.targetVersion,
          domainId: d.domainId, domainVersion: d.domainVersion,
          suppliedState: controlledScenarios[ordinal % controlledScenarios.length],
          expectedModelState: "abstained", expectedPhysicalValue: null,
          reason: "CONTROLLED_ASSERTION_IS_NOT_AUTHENTICATED_MEASUREMENT",
        }))),
      },
      experiment,
    };
  });
}
export type ControlledCase = ReturnType<typeof generateControlledCases>[number];
export function generateControlledAssignments() {
  return generateControlledCases().map((fixture) => ({
    fixture, assignments: mathDefinitions.map((definition) => ({ definition, experiment: fixture.experiment })),
  }));
}
export type ControlledCapture = {
  ordinal: number; manifestHash: string; generation: MathInput["generation"];
  normalization: MathInput["input"]["manifest"]["normalization"]; canonicalSerialization: string;
  models: MathOutput[];
};
type Failure = { ordinal: number; manifestHash: string; candidate: string; field: string;
  candidateVersion: string; parameterVersion: string;
  category: "fixture" | "serialization" | "implementation"; responsibleLayer: string;
  expected: string; actual: "MISMATCH"; firstDivergence: string };
const reject = (code: string, firstDivergence: Failure | null = null) =>
  ({ status: "research_error" as const, code, candidateExecutions: 0, firstDivergence });

/** Independent boundary oracle; it does not execute candidates to create expected
 * answers. All catalog cases lack profile/version/authority, so exact numerical
 * arithmetic is correctly NOT_APPLICABLE, rather than a spurious accuracy pass. */
export function checkControlledCaptures(captures: ControlledCapture[]) {
  const cases = generateControlledCases();
  const failures: Failure[] = [];
  if (!referenceDataOnly(captures) || !Array.isArray(captures)) return {
    status: "FAIL", firstDivergence: null, failures: [], mismatchCount: 1, diagnosticsTruncated: false,
    exactArithmetic: "NOT_APPLICABLE_ALL_CATALOG_METADATA_WITHHELD", physicalModelGate: "NOT_RUN",
  };
  let mismatchCount = 0;
  const check = (ok: boolean, ordinal: number, model: number, field: string, expected: string) => {
    if (!ok) mismatchCount++;
    if (!ok && failures.length < 16) failures.push({
      ordinal, manifestHash: cases[ordinal]?.experiment.input.hash ?? catalogContentHash,
      candidate: mathDefinitions[model]?.candidateId ?? "cohort",
      candidateVersion: "1.0.0", parameterVersion: "metadata-math-parameters/1",
      field, category: "implementation", responsibleLayer: "controlled_candidate_boundary",
      expected, actual: "MISMATCH", firstDivergence: field,
    });
  };
  check(captures.length === 100, 0, 0, "capture.length", "100");
  cases.forEach((fixture, ordinal) => {
    const capture = captures[ordinal];
    check(!!capture && capture.ordinal === ordinal && capture.manifestHash === fixture.experiment.input.hash &&
      capture.canonicalSerialization === fixture.experiment.input.serialization &&
      serializeResearch(capture.generation) === serializeResearch(fixture.experiment.generation) &&
      serializeResearch(capture.normalization) === serializeResearch(fixture.experiment.input.manifest.normalization),
    ordinal, 0, "capture.identity", "EXACT_CANONICAL_IDENTITY");
    check(capture?.models.length === 4, ordinal, 0, "models.length", "4");
    mathDefinitions.forEach((definition, model) => {
      const output = capture?.models[model];
      check(output?.status === "research_only" && output?.candidateId === definition.candidateId &&
        output?.candidateVersion === "1.0.0" && output?.parameterVersion === "metadata-math-parameters/1" &&
        output?.targetId === mathTarget.targetId && output?.targetVersion === mathTarget.targetVersion,
      ordinal, model, "model.identity", "FROZEN_RESEARCH_METADATA_MODEL");
      check(output?.physicalTargets.length === 10 && output.physicalTargets.every((t, i) =>
        t.targetId === targetDefinitions[i].targetId && t.targetVersion === "target/1" &&
        t.state === "abstained" && t.value === null), ordinal, model, "physicalTargets", "ALL_TEN_NULL_ABSTENTIONS");
      check(output?.physicalDomains.length === 7 && output.physicalDomains.every((d, i) =>
        d.domain === domainDefinitions[i].domainId && d.value === null && d.state === "abstained"),
      ordinal, model, "physicalDomains", "ALL_SEVEN_NULL_ABSTENTIONS");
      check(output?.domains.length === 7 && output.domains.every((d) =>
        d.abstained && d.value === null && d.enclosure === null && d.uncertainty === "UNKNOWN_PHYSICAL_UNCERTAINTY" &&
        d.coordinates.every((c) => c.value === null)), ordinal, model, "metadataDomains", "WITHHELD_NO_NUMERICAL_INPUT_AUTHORITY");
      check(output?.contributionSummary.length === 2 && output.contributionSummary.every((c) =>
        c.disposition === "excluded" && !c.independenceBenefit && !c.physicalContribution &&
        c.reasons.includes("UNAVAILABLE_INPUT")), ordinal, model, "contributions", "MISSING_CATALOG_VERSION_WITHHELD");
      const codes = output?.contributionSummary.flatMap((c) => c.reasons) ?? [];
      if (fixture.scenario === "unresolved_conflict") check(codes.includes("UNRESOLVED_CONFLICT"),
        ordinal, model, "conflict", "NO_CONFLICT_WINNER");
      if (fixture.scenario === "previous_epoch") check(codes.includes("CONTEXT_MISMATCH"),
        ordinal, model, "epoch", "PREVIOUS_EPOCH_WITHHELD");
      if (["unsupported_configuration", "unsupported_component", "stale_input", "unauthorized_input", "contradictory_input"].includes(fixture.scenario))
        check(codes.includes("INELIGIBLE_INPUT"), ordinal, model, "eligibility", "ADVERSE_SYNTHETIC_INPUT_WITHHELD");
      check(output?.physicalCondition === "NOT_ESTABLISHED" && output.maintenanceCompliance === "SEPARATE_UNESTABLISHED_TARGET" &&
        output.evidenceQuality === "METADATA_ADMISSION_NOT_RATING" && output.evidenceCoverage === "NO_APPROVED_PREREQUISITE_METRIC" &&
        output.independenceBenefit === false && output.selection === "NO_RANKING_OR_WINNER",
      ordinal, model, "separation", "NO_PHYSICAL_AUTHORITY_OR_RANKING");
    });
  });
  return { status: mismatchCount ? "FAIL" : "PASS", firstDivergence: failures[0] ?? null, failures,
    mismatchCount, diagnosticsTruncated: mismatchCount > failures.length,
    exactArithmetic: "NOT_APPLICABLE_ALL_CATALOG_METADATA_WITHHELD", physicalModelGate: "NOT_RUN" };
}

/** Whole-set exact regeneration is the trust boundary. No callback, alternate
 * catalog, candidate registry, or unverified payload export is supported. */
export function runControlledAssignments(raw: unknown) {
  try {
    if (!referenceDataOnly(raw) || !Array.isArray(raw) || raw.length !== 100) return reject("INVALID_CONTROLLED_SET");
    const expected = generateControlledAssignments();
    for (let ordinal = 0; ordinal < expected.length; ordinal++) {
      if (serializeResearch(raw[ordinal]) !== serializeResearch(expected[ordinal])) {
        const model = expected[ordinal].assignments.findIndex((assignment, index) =>
          serializeResearch(raw[ordinal]?.assignments?.[index]) !== serializeResearch(assignment));
        // Only trusted regenerated coordinates enter this diagnostic. Unknown
        // fields, values, supplied hashes and private input paths are not echoed.
        const field = model < 0 ? "fixture.identity" : "assignment.identity";
        return reject("CONTROLLED_ASSIGNMENT_IDENTITY_MISMATCH", {
          ordinal, manifestHash: expected[ordinal].fixture.experiment.input.hash,
          candidate: model < 0 ? "cohort" : mathDefinitions[model].candidateId,
          candidateVersion: "1.0.0", parameterVersion: "metadata-math-parameters/1",
          field, category: "serialization", responsibleLayer: "controlled_preflight",
          expected: "EXACT_PINNED_ASSIGNMENT", actual: "MISMATCH", firstDivergence: field,
        });
      }
      const first = expected[ordinal].assignments[0].experiment;
      for (const assignment of expected[ordinal].assignments) {
        if (verifyCandidateInput(assignment.experiment.input, first.generation) ||
          serializeResearch(assignment.experiment) !== serializeResearch(first)) return reject("CONTROLLED_MANIFEST_MISMATCH");
      }
    }
    const captures: ControlledCapture[] = expected.map(({ fixture, assignments }) => {
      const models = assignments.map(({ experiment, definition }) =>
        evaluateMath(freezeResearch(JSON.parse(JSON.stringify(experiment))), definition));
      if (models.some((m) => m.status === "research_error")) throw new Error("CONTROLLED_EXECUTION_FAILED");
      return { ordinal: fixture.ordinal, manifestHash: fixture.experiment.input.hash,
        generation: fixture.experiment.generation, normalization: fixture.experiment.input.manifest.normalization,
        canonicalSerialization: fixture.experiment.input.serialization, models: models as MathOutput[] };
    });
    return freezeResearch({ status: "research_only" as const, candidateExecutions: 400,
      cases: 100, distinctConfigurations: 100, repeatedConfigurations: 0, captures,
      comparison: checkControlledCaptures(captures),
      protocol: controlledProtocol });
  } catch { return reject("INVALID_CONTROLLED_ASSIGNMENT_OR_EXECUTION"); }
}
export function runControlledCohort() { return runControlledAssignments(generateControlledAssignments()); }