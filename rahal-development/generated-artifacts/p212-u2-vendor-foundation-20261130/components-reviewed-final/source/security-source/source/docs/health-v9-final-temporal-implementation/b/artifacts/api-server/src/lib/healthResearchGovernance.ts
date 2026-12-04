/** D08: internal research orchestration only. No route, storage or activation.
 * Reuses frozen candidate/target/reference/calibration/D04–D07 interpreters.
 * Caller authorization is required BEFORE supplying a canonical envelope.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { runCandidate, serializeResearch, verifyCandidateInput, type CandidateInput } from "./candidateModelFramework";
import { candidateDefinitions, freezeResearch, physicalDomains } from "./candidateSemanticModels";
import { calibrationProtocol } from "./healthCalibrationPackage";
import { parseReference, assessReference, splitSemantics } from "./healthReferenceContract";
import { analyzeReferenceLeakage } from "./healthReferenceLeakage";
import { contributionSemantics, targetDefinitions, domainDefinitions, targetFamilies } from "./healthTargetDefinitions";
import { dependencyDeclarationSchema, evaluateTargetContributions, type TargetEvaluationRequest } from "./healthTargetContributions";
import { createCausalRuleRegistry } from "./incidentCausalBoundary";
import { evaluateSparseEligibility } from "./sparseEvidenceEligibility";
import { evaluateUsageEvidence } from "./usageEvidenceBoundary";
import { evaluateMileageEvidence } from "./mileageEvidenceBoundary";
import { rational } from "./healthMathRational";
import { assertResearchData, createResearchLeakageIndex, parseResearchRows, researchInstant as instant } from "./healthResearchLeakage";

const id = z.string().regex(/^[a-zA-Z0-9_:./-]{1,256}$/);
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const researchPinsSchema = z.object({
  packageVersion: z.literal("health-research-d08/1"), packageId: id,
  manifestVersion: z.literal("canonical-health-input/1"), referenceVersion: z.literal("reference/1"),
  target: z.enum(targetFamilies), domain: z.enum(physicalDomains),
  evaluatedAt: z.string().max(40).transform(instant),
  datasetId: id, splitId: id, seed: z.number().int().nonnegative().safe(),
  preprocessing: z.literal("identity-no-imputation/1"), canonicalization: z.literal("canonical-health-input/1"),
  contributionSchema: z.literal("contribution/1"), exclusionProtocol: z.literal("explicit-reason-no-posthoc/1"),
  leakageProtocol: z.literal("research-leakage-d08/1"),
  calibrationProtocol: z.literal("reference-comparison-protocol/1"),
  calibrationVersion: z.literal("research-calibration/1"),
  parameterSchema: z.literal("no-numerical-parameters/1"),
  softwareVersion: id, environment: z.literal("INTERNAL_RESEARCH_ONLY"),
  generatedAt: z.string().max(40).transform(instant),
}).strict();
const metricSchema = z.object({
  version: z.literal("research-metric/1"),
  kind: z.enum(["abstention_accounting", "absolute_error", "squared_error", "interval_coverage"]),
  applicability: z.enum(["SOFTWARE_METADATA", "PHYSICAL_REFERENCE_REQUIRED"]),
}).strict().refine(m => (m.kind === "abstention_accounting") === (m.applicability === "SOFTWARE_METADATA"));
const uncertaintySchema = z.object({
  version: z.literal("research-uncertainty/1"),
  measurement: z.literal("NOT_ESTABLISHED"), model: z.literal("NOT_ESTABLISHED"),
  predictionInterval: z.null(), epistemic: z.literal("NOT_ESTABLISHED"), aleatoric: z.literal("NOT_ESTABLISHED"),
}).strict();
const requestSchema = z.object({
  pins: researchPinsSchema, manifestHash: z.string().max(128),
  targetRequest: z.unknown(), rows: z.unknown(),
  references: z.array(z.unknown()).max(256),
  exclusions: z.array(z.object({ rowId: id, reason: id }).strict()).max(2048),
  metric: metricSchema, uncertainty: uncertaintySchema,
  features: z.tuple([z.literal("canonical_semantic_metadata_only")]),
  thresholds: z.tuple([]), parameters: z.tuple([]),
  boundary: z.object({
    sparse: z.object({ request: z.unknown(), graph: z.unknown(), rules: z.array(z.unknown()).max(128) }).strict().nullable(),
    usage: z.object({ request: z.unknown(), sources: z.unknown() }).strict().nullable(),
    mileage: z.object({ request: z.unknown(), sources: z.unknown() }).strict().nullable(),
  }).strict(),
}).strict();
export type ResearchRequest = z.input<typeof requestSchema>;
export type ResearchPins = z.input<typeof researchPinsSchema>;
export type ResearchEntry = { input: CandidateInput; request: ResearchRequest;
  candidateId: string; candidateVersion: string };
const hash = (v: unknown) => createHash("sha256").update(serializeResearch(v)).digest("hex");
const same = (a: unknown, b: unknown) => serializeResearch(a) === serializeResearch(b);
const reject = (code: string) => { throw new Error(code); };

/** The existing contribution evaluator enumerates paths. Budget its expanded
 * work before invoking it; this guard does not replace its admission semantics. */
function boundContributionWork(raw: unknown) {
  const target = raw as TargetEvaluationRequest | null;
  if (!target || !Array.isArray(target.contributions) || !Array.isArray(target.dependencies))
    reject("D08_INVALID_CONTRIBUTIONS");
  if (target!.contributions.length > 128 || target!.dependencies.length > 128) reject("D08_CONTRIBUTION_WORK_BUDGET");
  const deps = z.array(dependencyDeclarationSchema.extend({
    dependsOn: dependencyDeclarationSchema.shape.dependsOn.max(128),
  })).parse(target!.dependencies);
  const parents = new Map(deps.map(d => [d.contributionId, d.dependsOn]));
  const memo = new Map<string, number>(), active = new Set<string>();
  const paths = (key: string): number => {
    if (active.has(key)) return reject("D08_CONTRIBUTION_CYCLE");
    if (memo.has(key)) return memo.get(key)!;
    active.add(key);
    let count = 1;
    for (const parent of parents.get(key) ?? []) {
      count += paths(parent);
      if (count > 10000) reject("D08_CONTRIBUTION_WORK_BUDGET");
    }
    active.delete(key); memo.set(key, count); return count;
  };
  let work = 0;
  for (const key of parents.keys()) {
    work += paths(key);
    if (work > 10000) reject("D08_CONTRIBUTION_WORK_BUDGET");
  }
}

function canonicalRequest(raw: unknown) {
  assertResearchData(raw);
  const r = requestSchema.parse(raw);
  boundContributionWork(r.targetRequest);
  const rows = parseResearchRows(r.rows);
  const distinct = <T>(items: T[]) => [...new Map(items.map(item => [serializeResearch(item), item])).values()]
    .sort((a, b) => serializeResearch(a).localeCompare(serializeResearch(b), "en"));
  const references = r.references.map(parseReference);
  if (references.some(v => v === null)) reject("D08_INVALID_REFERENCE");
  references.forEach(ref => ref?.dependency.references.sort());
  const request = { ...r, rows: distinct(rows), references: distinct(references.filter(v => v !== null)),
    exclusions: distinct(r.exclusions) };
  // These declarations are sets under the existing contribution contract.
  const targetRequest = r.targetRequest as TargetEvaluationRequest;
  if (targetRequest && Array.isArray(targetRequest.contributions) && Array.isArray(targetRequest.dependencies))
    request.targetRequest = { ...targetRequest, contributions: distinct([...targetRequest.contributions]),
      dependencies: distinct(targetRequest.dependencies.map(d => ({ ...d, dependsOn: [...d.dependsOn].sort() }))) };
  for (const e of request.exclusions)
    if (!rows.some(row => row.id === e.rowId && row.exclusionReason === e.reason && row.anomaly === "excluded_by_protocol"))
      reject("D08_EXCLUSION_MISMATCH");
  for (const row of rows)
    if (row.exclusionReason && !request.exclusions.some(e => e.rowId === row.id && e.reason === row.exclusionReason))
      reject("D08_EXCLUSION_MISMATCH");
  return request;
}

export const researchGate = freezeResearch({
  execution: "EXECUTED_RESEARCH_ONLY",
  calibration: "CALIBRATION_REQUIRED",
  physicalCalibration: "CALIBRATION_PHYSICAL_AUTHORITY_NOT_ESTABLISHED",
  validation: "VALIDATION_REQUIRED", validationCompletion: "VALIDATION_NOT_COMPLETED",
  heldOut: "HELD_OUT_REQUIRED", heldOutCompletion: "HELD_OUT_NOT_COMPLETED",
  externalValidation: "EXTERNAL_VALIDATION_NOT_COMPLETED",
  independentReview: "INDEPENDENT_REVIEW_NOT_COMPLETED",
  scientificAuthority: "SCIENTIFIC_AUTHORITY_NOT_ESTABLISHED",
  productionAuthorization: "PRODUCTION_AUTHORIZATION_NOT_ESTABLISHED",
  referenceAuthority: "REFERENCE_AUTHORITY_NOT_ESTABLISHED",
  confidence: "CONFIDENCE_SEMANTICS_NOT_ESTABLISHED",
} as const);
const issuedResults = new WeakSet<object>();

function prepare(entry: ResearchEntry) {
  assertResearchData(entry);
  if (Object.keys(entry).sort().join(",") !== "candidateId,candidateVersion,input,request") reject("D08_INVALID_ENTRY");
  const r = canonicalRequest(entry.request), input = entry.input;
  if (verifyCandidateInput(input, input.manifest.generation) || r.manifestHash !== input.hash) reject("D08_INVALID_MANIFEST");
  const m = input.manifest;
  if (m.effectiveAt.state !== "present" || m.effectiveAt.value !== r.pins.evaluatedAt) reject("D08_EVALUATION_MISMATCH");
  const candidate = candidateDefinitions.find(c => c.candidateId === entry.candidateId);
  if (!candidate || entry.candidateVersion !== candidate.candidateVersion) reject("D08_MODEL_VERSION_MISMATCH");
  if (r.pins.calibrationVersion !== "research-calibration/1") reject("D08_CALIBRATION_VERSION_MISMATCH");
  // Verify every supplied reference coordinate without pretending ordinal time is ISO time.
  for (const ref of r.references) {
    if (ref.targetId !== `review_target:${r.pins.target}`) reject("D08_TARGET_MISMATCH");
    if (ref.domainId !== r.pins.domain) reject("D08_DOMAIN_MISMATCH");
  }
  const target = evaluateTargetContributions(input, r.targetRequest as TargetEvaluationRequest, m.generation);
  if (target.status === "research_error") reject("D08_INVALID_CONTRIBUTIONS");
  const contributions = (r.targetRequest as TargetEvaluationRequest).contributions;
  if (contributions.some(c => c.targetId !== `review_target:${r.pins.target}`)) reject("D08_TARGET_MISMATCH");
  if (contributions.some(c => c.domainId !== r.pins.domain)) reject("D08_DOMAIN_MISMATCH");
  const index = createResearchLeakageIndex(r.pins.evaluatedAt);
  r.rows.forEach(index.add);
  r.references.forEach(index.addReference);
  const leakage = index.finish();
  const temporal: string[] = [];
  // Scan original canonical source time cells; a caller cannot conceal future
  // maintenance/configuration/ownership/history by omitting it from the ledger.
  const scan = (v: unknown, key = "") => {
    if (!v || typeof v !== "object") return;
    const cell = v as { state?: string; value?: unknown };
    if (/(At|Start|End)$/.test(key) && cell.state === "present" && typeof cell.value === "string") {
      if (instant(cell.value) > r.pins.evaluatedAt) temporal.push("FUTURE_MANIFEST_EVIDENCE");
    }
    for (const [k, child] of Object.entries(v)) scan(child, k);
  };
  scan(m);
  // Boundary transports use ISO strings rather than manifest tagged cells.
  // Inspect them at D08 precision even if a legacy nested evaluator rounds time.
  const scanBoundary = (v: unknown, key = "") => {
    if (typeof v === "string" && /(?:At|End)$|^timestamp$/.test(key)) {
      if (instant(v) > r.pins.evaluatedAt) temporal.push("FUTURE_BOUNDARY_EVIDENCE");
    } else if (v && typeof v === "object")
      for (const [k, child] of Object.entries(v)) scanBoundary(child, k);
  };
  scanBoundary(r.boundary);
  const referenceLeakage = r.references.length ? analyzeReferenceLeakage(r.references, splitSemantics) : null;
  for (const boundary of [r.boundary.sparse?.graph, r.boundary.usage?.request, r.boundary.mileage?.request]) {
    if (boundary && typeof boundary === "object" && "evaluatedAt" in boundary &&
      instant(String(boundary.evaluatedAt)) !== r.pins.evaluatedAt) reject("D08_BOUNDARY_TIME_MISMATCH");
  }
  const sparse = r.boundary.sparse && evaluateSparseEligibility(input, r.boundary.sparse.request,
    r.boundary.sparse.graph, createCausalRuleRegistry(r.boundary.sparse.rules));
  if (sparse && sparse.targetId !== `review_target:${r.pins.target}`) reject("D08_TARGET_MISMATCH");
  if (sparse && sparse.domainId !== r.pins.domain) reject("D08_DOMAIN_MISMATCH");
  const usage = r.boundary.usage && evaluateUsageEvidence(input, r.boundary.usage.request, r.boundary.usage.sources);
  const mileage = r.boundary.mileage && evaluateMileageEvidence(input, r.boundary.mileage.request, r.boundary.mileage.sources);
  const split = leakage.status === "STRUCTURAL_ONLY" ? index.partition(r.pins.seed) : [];
  return { r, input, candidate: candidate!, target, leakage, referenceLeakage, temporal, split,
    boundaries: { sparse, usage, mileage } };
}

/** Every run executes the original frozen candidate implementation. Admission
 * results are retained; semantic outputs NEVER substitute for physical targets. */
export function executeResearch(entry: ResearchEntry) {
  const p = prepare(entry);
  const candidate = runCandidate(p.input, p.candidate, p.input.manifest.generation);
  if (candidate.status === "research_error") reject("D08_CANDIDATE_ERROR");
  const blocked = p.leakage.status === "LEAKAGE_DETECTED" || p.referenceLeakage?.status === "blocked" || p.temporal.length > 0;
  const reasons = [...new Set([
    ...p.leakage.codes, ...(p.referenceLeakage?.codes ?? []), ...p.temporal,
    ...p.target.targets.find(t => t.targetFamily === p.r.pins.target)!.reasons,
    ...(!p.r.references.length ? ["MISSING_REFERENCE"] : []), "REFERENCE_AUTHORITY_NOT_ESTABLISHED",
  ])].sort();
  // Count only a coherent existing eligibility result, never a favorable label
  // contradicting its own flags/policy. No new requirements or authority policy.
  const eligibility = p.input.manifest.eligibility;
  const eligibleCases = eligibility.decision === "eligible" &&
    Object.entries(eligibility.states).every(([key, value]) => value === (key === "eligible")) &&
    Object.values(eligibility.requirementPolicy).every(value => value === "established") &&
    !eligibility.blockingStates.length && !eligibility.undecidedReasons.length && !blocked ? 1 : 0;
  const missing = p.input.manifest.eligibility.states.missing_required_input === true || !p.r.references.length;
  const conflict = p.r.rows.some(r => r.anomaly === "conflicting") ||
    p.r.references.some(r => ["conflicting", "unresolved"].includes(r.conflictState)) ||
    p.input.manifest.eligibility.states.unresolved_conflict === true ||
    p.input.manifest.eligibility.states.contradictory_input === true;
  const result = freezeResearch({
    status: blocked ? "LEAKAGE_DETECTED" as const : "EXECUTED_RESEARCH_ONLY" as const,
    candidate, target: p.r.pins.target, domain: p.r.pins.domain,
    manifestHash: p.input.hash, inputIdentity: hash({ input: p.input, request: p.r }),
    contributions: p.target, boundaries: p.boundaries, leakage: p.leakage,
    referenceAssessments: p.r.references.map(assessReference),
    physicalValue: null,
    abstained: true,
    reasons, gate: researchGate,
    metric: { version: p.r.metric.version, kind: p.r.metric.kind,
      status: p.r.metric.kind === "abstention_accounting" ? "SOFTWARE_ACCOUNTING_ONLY" : "NOT_EVALUABLE",
      physicalValue: null, cases: 1, eligibleCases, abstainedCases: 1,
      missingCases: Number(missing), conflictingCases: Number(conflict),
      unsupportedCases: Number(p.input.manifest.eligibility.states.unsupported_configuration === true ||
        p.input.manifest.eligibility.states.unsupported_component === true),
      abstentionRatio: rational(1n, 1n) },
    uncertainty: { ...p.r.uncertainty, missingEvidence: missing, disagreement: conflict,
      unsupportedTarget: targetDefinitions.find(t => t.targetFamily === p.r.pins.target)!.validationStatus,
      unsupportedDomain: domainDefinitions.find(d => d.domainId === p.r.pins.domain)!.status,
      confidenceProbability: null },
    sample: { status: "SAMPLE_SUFFICIENCY_NOT_ESTABLISHED", eligibleCases,
      motorcycles: new Set(p.r.rows.map(r => r.identities.motorcycle).filter(Boolean)).size,
      physicalEvents: new Set(p.r.rows.map(r => r.identities.physicalEvent).filter(Boolean)).size,
      targets: [p.r.pins.target], domains: [p.r.pins.domain],
      configurations: [...new Set(p.r.rows.map(r => r.identities.configurationFamily).filter(Boolean))].sort(),
      outcomes: "NO_PHYSICAL_REFERENCE", missingness: Number(missing), conflicts: Number(conflict),
      conflictRate: rational(BigInt(Number(conflict)), 1n),
      temporalCoverage: p.r.rows.map(r => r.observedAt).sort(),
      cohortDiversity: "NOT_ESTABLISHED", rareEvents: "NO_AUTHENTICATED_OUTCOMES",
      confounding: ["mileage", "age", "configuration", "component_revision", "maintenance", "usage",
        "environment", "owner_behavior", "workshop_selection", "geography", "reporting"],
      causalAdjustment: "NOT_ESTABLISHED", imputation: "NOT_ESTABLISHED" },
  });
  issuedResults.add(result);
  return result;
}

/** Exact equality after declared set canonicalization. Candidate identity/version
 * is the ONLY allowed axis. No repair/recanonicalization of the manifest itself. */
export function compareResearch(entries: readonly ResearchEntry[]) {
  assertResearchData(entries);
  if (entries.length < 2 || entries.length > 4) reject("MODEL_COMPARISON_INVALID");
  const prepared = entries.map(entry => {
    try { return prepare(entry); }
    catch { return reject("MODEL_COMPARISON_INVALID"); }
  });
  const first = prepared[0];
  if (new Set(prepared.map(p => p.candidate.candidateId)).size !== prepared.length) reject("MODEL_COMPARISON_INVALID");
  for (const p of prepared.slice(1)) {
    if (p.r.pins.target !== first.r.pins.target) reject("MODEL_COMPARISON_INVALID");
    if (p.r.pins.domain !== first.r.pins.domain) reject("MODEL_COMPARISON_INVALID");
    if (p.r.pins.splitId !== first.r.pins.splitId) reject("MODEL_COMPARISON_INVALID");
    if (!same({ input: p.input, request: p.r }, { input: first.input, request: first.r })) reject("MODEL_COMPARISON_INVALID");
  }
  const results = entries.map(executeResearch);
  return freezeResearch({ status: results.some(r => r.status === "LEAKAGE_DETECTED") ? "leakage_detected" : "comparable",
    results, selection: modelSelection(results) });
}

export function modelSelection(results: readonly ReturnType<typeof executeResearch>[]) {
  // Reject forged outputs by never accepting caller approval or numerical ranking.
  assertResearchData(results);
  if (!Array.isArray(results) || results.length > 4 || results.some(r => !issuedResults.has(r)))
    reject("D08_UNTRUSTED_RESULT");
  return freezeResearch({ status: "MODEL_SELECTION_NOT_ESTABLISHED",
    reasons: ["INSUFFICIENT_REFERENCE", "INSUFFICIENT_SAMPLE", "CALIBRATION_INCOMPLETE",
      "VALIDATION_INCOMPLETE", "HELD_OUT_INCOMPLETE", "EXTERNAL_VALIDATION_INCOMPLETE", "SCIENTIFIC_REVIEW_REQUIRED",
      ...(results.some(r => r.status === "LEAKAGE_DETECTED") ? ["LEAKAGE_DETECTED"] : [])],
    preferredCandidate: null, metricRanking: null,
    productionAuthorization: researchGate.productionAuthorization });
}

/** Pins original foundation's protocol and candidate parameters. No fitting or
 * held-out outcome access occurs. Identical input produces identical bytes. */
export function prepareResearchCalibration(entry: ResearchEntry) {
  const p = prepare(entry);
  if (p.r.rows.some(r => r.role !== "CALIBRATION") ||
    p.r.references.some(r => r.validationRole.role !== "CALIBRATION")) reject("D08_CALIBRATION_ROLE_VIOLATION");
  if (p.leakage.status === "LEAKAGE_DETECTED" || p.temporal.length ||
    p.referenceLeakage?.status === "blocked") reject("D08_CALIBRATION_LEAKAGE");
  const artifact = { pins: p.r.pins, manifest: p.input, request: p.r,
    candidate: p.candidate, protocol: calibrationProtocol, splitSemantics,
    parameters: p.candidate.parameters, parameterValues: [],
    status: "RESEARCH_ARTIFACT_ONLY_NOT_FITTED", gate: researchGate };
  const serialization = serializeResearch(artifact);
  // Reuse the already-validated canonical transport as the private copy and
  // hash preimage; never freeze caller aliases or serialize the large tree twice.
  return freezeResearch({ artifact: JSON.parse(serialization) as typeof artifact, serialization,
    hash: createHash("sha256").update(serialization).digest("hex") });
}

/** In-process trusted lock handle, not caller-controlled hash authentication.
 * Full canonical dataset/protocol/configuration/reference pins are sealed before
 * any research held-out evaluation. No persistence or production workflow. */
const locks = new WeakMap<object, string>();
export function lockResearchProtocol(entry: ResearchEntry) {
  prepare(entry);
  const handle = Object.freeze({ version: "research-lock/1" });
  locks.set(handle, serializeResearch(entry));
  return handle;
}
export function verifyResearchLock(handle: object, entry: ResearchEntry) {
  assertResearchData(entry);
  if (!locks.has(handle) || locks.get(handle) !== serializeResearch(entry)) reject("D08_POSTHOC_CHANGE_REJECTED");
  return true;
}
export function evaluateLockedResearch(handle: object, entry: ResearchEntry, role: "VALIDATION" | "HELD_OUT") {
  if (role !== "VALIDATION" && role !== "HELD_OUT") reject("D08_VALIDATION_ROLE_VIOLATION");
  verifyResearchLock(handle, entry);
  const p = prepare(entry);
  if (p.r.rows.some(r => r.role !== role) || p.r.references.some(r => r.validationRole.role !== role))
    reject("D08_VALIDATION_ROLE_VIOLATION");
  return executeResearch(entry);
}

/** Generator does not retain results; shared leakage index DOES retain identity
 * graph state (O(unique identities)), so million-case execution is not claimed. */
export function* streamResearch(entries: Iterable<ResearchEntry>) {
  let index: ReturnType<typeof createResearchLeakageIndex> | undefined, at: string | undefined;
  for (const entry of entries) {
    assertResearchData(entry);
    if (at && at !== instant(entry.request.pins.evaluatedAt)) reject("D08_STREAM_TIME_MISMATCH");
    at = instant(entry.request.pins.evaluatedAt); index ??= createResearchLeakageIndex(at);
    const rows = parseResearchRows(entry.request.rows);
    rows.forEach(index.add);
    entry.request.references.forEach(index.addReference);
    const result = executeResearch(entry);
    const referenceIds = entry.request.references.map(ref => `reference-node:${parseReference(ref)!.referenceId}`);
    index.bindManifest(entry.input, [...rows.map(row => row.id), ...referenceIds]);
    yield { kind: "provisional_case" as const, result };
  }
  yield { kind: "final_leakage" as const, cumulativeLeakage: index?.finish() ?? null };
}

export function verifyCalibrationSerialization(text: string) {
  if (typeof text !== "string" || Buffer.byteLength(text) > 4194304) reject("D08_RESOURCE_BUDGET");
  const raw: unknown = JSON.parse(text); assertResearchData(raw);
  const parsed = z.object({ artifact: z.unknown(), serialization: z.string(), hash: sha }).strict().parse(raw);
  if (serializeResearch(parsed.artifact) !== parsed.serialization || hash(parsed.artifact) !== parsed.hash)
    reject("D08_ARTIFACT_IDENTITY_MISMATCH");
  // A self-consistent hash is not authority: reconstruct from the pinned input.
  const a = parsed.artifact as ReturnType<typeof prepareResearchCalibration>["artifact"];
  const reconstructed = prepareResearchCalibration({ input: a.manifest, request: a.request,
    candidateId: a.candidate.candidateId, candidateVersion: a.candidate.candidateVersion });
  if (!same(parsed, reconstructed)) reject("D08_ARTIFACT_IDENTITY_MISMATCH");
  return reconstructed;
}

export const emptyTargetRequest: TargetEvaluationRequest = freezeResearch({
  definitions: targetDefinitions, domains: domainDefinitions, semantics: contributionSemantics,
  contributions: [], dependencies: [],
});
