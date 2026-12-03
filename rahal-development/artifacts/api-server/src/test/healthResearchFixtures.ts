/** Synthetic software cases only. NO physical numeric reference labels. */
import { canonicalizeHealthInputs, type ManifestInput } from "../lib/canonicalHealthInputManifest";
import { candidateDefinitions } from "../lib/candidateSemanticModels";
import { emptyTargetRequest, type ResearchEntry, type ResearchRequest } from "../lib/healthResearchGovernance";
import { researchIdentityKinds, type ResearchRow } from "../lib/healthResearchLeakage";
import { mileageFixture } from "./mileageEvidenceFixtures";
import { generateReferenceCalibrationFixtures } from "./referenceCalibrationFixtures";
import { generateCandidateManifestFixtures } from "./candidateManifestFixtures";
const completeEligibility = generateCandidateManifestFixtures(20261008)[90].canonicalManifest.eligibility;

export function researchRow(seed = 1, role: ResearchRow["role"] = "CALIBRATION"): ResearchRow {
  return { id: `research:${seed}`, role,
    identities: Object.fromEntries(researchIdentityKinds.map(k => [k, `TEST_ONLY:${seed}:${k}`])) as ResearchRow["identities"],
    dependency: "independent", dependsOn: [], evidenceKind: "measurement",
    observedAt: "2024-01-02T00:00:00Z", availableAt: "2024-01-03T00:00:00Z",
    outcomeAt: null, intervalEnd: null, configurationAvailableAt: "2024-01-01T00:00:00Z",
    anomaly: "observed", exclusionReason: null };
}
export function researchFixture(seed = 1): ResearchEntry {
  const f = mileageFixture(seed);
  return { input: f.input, candidateId: candidateDefinitions[0].candidateId, candidateVersion: "1.0.0",
    request: {
      pins: {
        packageVersion: "health-research-d08/1", packageId: `TEST_ONLY:package:${seed}`,
        manifestVersion: "canonical-health-input/1", referenceVersion: "reference/1",
        target: "evidence_quality", domain: "brakes",
        evaluatedAt: "2024-06-01T00:00:00Z",
        datasetId: `TEST_ONLY:dataset:${seed}`, splitId: "TEST_ONLY:split:1", seed,
        preprocessing: "identity-no-imputation/1", canonicalization: "canonical-health-input/1",
        contributionSchema: "contribution/1", exclusionProtocol: "explicit-reason-no-posthoc/1",
        leakageProtocol: "research-leakage-d08/1", calibrationProtocol: "reference-comparison-protocol/1",
        calibrationVersion: "research-calibration/1", parameterSchema: "no-numerical-parameters/1",
        softwareVersion: "D08:1", environment: "INTERNAL_RESEARCH_ONLY", generatedAt: "2024-06-01T00:00:00Z",
      },
      manifestHash: f.input.hash, targetRequest: structuredClone(emptyTargetRequest),
      rows: [researchRow(seed)], references: [], exclusions: [],
      metric: { version: "research-metric/1", kind: "abstention_accounting", applicability: "SOFTWARE_METADATA" },
      uncertainty: { version: "research-uncertainty/1", measurement: "NOT_ESTABLISHED", model: "NOT_ESTABLISHED",
        predictionInterval: null, epistemic: "NOT_ESTABLISHED", aleatoric: "NOT_ESTABLISHED" },
      features: ["canonical_semantic_metadata_only"], thresholds: [], parameters: [],
      boundary: { sparse: null, usage: null, mileage: null },
    } };
}
export function compareEntries(f = researchFixture()) {
  return candidateDefinitions.map(c => ({ ...structuredClone(f), candidateId: c.candidateId, candidateVersion: c.candidateVersion }));
}
/** Complete only in the pre-existing synthetic semantic-prerequisite sense.
 * The established fixture eligibility is NOT authenticated physical authority. */
export function completeResearchFixture(seed: number) {
  const f = researchFixture(seed);
  reviseResearch(f, raw => {
    raw.eligibility = structuredClone(completeEligibility);
    raw.components[0].eligibility = { ...structuredClone(completeEligibility), scope: "component" };
    raw.components[0].fitment = { state: "present", value: "CONFIRMED" };
    raw.maintenance.push({
      id: `TEST_ONLY:${seed}:maintenance`, ruleId: { state: "present", value: "TEST_ONLY:rule" },
      scheduleId: { state: "missing" }, completedMileage: { state: "present", value: "0" },
      completedAt: { state: "present", value: "2024-01-02T00:00:00Z" },
      verification: { state: "present", value: "owner_recorded" }, provenance: { state: "present", value: "OWNER_REPORTED" },
      evidenceTier: { state: "present", value: "SELF_REPORTED" }, ownershipEpoch: raw.scope.epoch,
      sourceVersion: { state: "present", value: "TEST_ONLY:1" }, privateWork: { state: "unavailable", reason: "privacy_excluded" },
      measurement: structuredClone(raw.components[0].measurement),
      eligibility: { ...structuredClone(completeEligibility), scope: "input" },
    });
    raw.evidence.push({ id: `TEST_ONLY:${seed}:evidence`, kind: "document",
      provenance: { state: "present", value: "DOCUMENT_PROVIDED" },
      createdAt: { state: "present", value: "2024-01-02T00:00:00Z" }, availability: "authorized_row_only",
      authority: "not_established", contents: { state: "unavailable", reason: "privacy_excluded" } });
  });
  return f;
}
export function rows(f: ResearchEntry): ResearchRow[] { return f.request.rows as ResearchRow[]; }
export function reviseResearch(f: ResearchEntry, change: (raw: ManifestInput) => void) {
  const { manifestVersion: _v, normalization: _n, replay: _r, ...raw } = structuredClone(f.input.manifest);
  change(raw); f.input = canonicalizeHealthInputs(raw); f.request.manifestHash = f.input.hash;
}
export function withReference(f: ResearchEntry) {
  const ref = structuredClone(generateReferenceCalibrationFixtures(42)[1].syntheticReferences![0]);
  ref.targetId = `review_target:${f.request.pins.target}`; ref.domainId = f.request.pins.domain;
  ref.validationRole.role = "CALIBRATION";
  f.request.references = [ref]; return ref;
}
export function withBoundaries(seed = 1) {
  const f = researchFixture(seed), prior = mileageFixture(seed), usage = prior.prior, sparse = usage.prior;
  sparse.request.manifestHash = f.input.hash; sparse.graph.manifestHash = f.input.hash;
  sparse.graph.evaluatedAt = f.request.pins.evaluatedAt;
  usage.request.manifestHash = f.input.hash;
  f.request.boundary = { sparse: { request: sparse.request, graph: sparse.graph, rules: [sparse.rule] },
    usage: { request: usage.request, sources: usage.sources }, mileage: { request: prior.request, sources: prior.sources } };
  return f;
}
export function* researchCases(count: number, seed = 20261008) {
  if (!Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(seed) || seed < 0) throw new Error("INVALID_CASE_COUNT");
  for (let i = 0; i < count; i++) yield researchFixture(seed + i);
}
export const pinVariations: [keyof ResearchRequest["pins"], unknown][] = [
  ["packageVersion", "other"], ["packageId", "other"], ["manifestVersion", "other"], ["referenceVersion", "other"],
  ["target", "observed_condition"], ["domain", "fluids"], ["evaluatedAt", "2099-01-01T00:00:00Z"],
  ["datasetId", "other"], ["splitId", "other"], ["seed", 22], ["preprocessing", "other"],
  ["canonicalization", "other"], ["contributionSchema", "other"], ["exclusionProtocol", "other"],
  ["leakageProtocol", "other"], ["calibrationProtocol", "other"], ["calibrationVersion", "other"],
  ["parameterSchema", "other"], ["softwareVersion", "other"], ["environment", "other"], ["generatedAt", "2099-01-01T00:00:00Z"],
];
