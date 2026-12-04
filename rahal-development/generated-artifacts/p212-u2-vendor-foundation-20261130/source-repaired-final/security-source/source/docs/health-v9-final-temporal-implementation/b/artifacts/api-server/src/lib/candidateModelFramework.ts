/**
 * Internal, in-memory controlled evaluation. Not imported by any route/worker.
 * Callers must authorize before obtaining a manifest; a hash is not permission.
 */
import { canonicalizeHealthInputs, MANIFEST_VERSION, type ManifestGeneration, type ManifestInput } from "./canonicalHealthInputManifest";
import {
  defineCandidate, evaluateCandidateSemantics, freezeResearch, semanticBodySchema,
  semanticDomains, physicalDomains, type CandidateDefinition, type SemanticBody,
} from "./candidateSemanticModels";

export type CandidateInput = ReturnType<typeof canonicalizeHealthInputs>;
const frameworkVersion = "candidate-framework/1" as const;
const outputVersion = "candidate-research-output/1" as const;
type ErrorCode = "MALFORMED_MANIFEST" | "NONCANONICAL_MANIFEST" | "MANIFEST_HASH_MISMATCH" |
  "MANIFEST_SERIALIZATION_MISMATCH" | "GENERATION_MISMATCH" | "NORMALIZATION_MISMATCH" |
  "INPUT_IDENTITY_MISMATCH" | "INVALID_CANDIDATE_DEFINITION" | "DUPLICATE_CANDIDATE" |
  "TWO_CANDIDATES_REQUIRED" | "CANDIDATE_EXECUTION_ERROR" | "INVALID_CANDIDATE_OUTPUT" |
  "INVALID_CONTROLLED_VARIATION";
export type ResearchError = { frameworkVersion: typeof frameworkVersion; status: "research_error"; abstained: true; code: ErrorCode };
function error(code: ErrorCode): ResearchError { return { frameworkVersion, status: "research_error", abstained: true, code }; }

/** Reject executable/accessor/undefined/symbol/non-JSON properties instead of
 * letting JSON.stringify silently drop them. The API is for trusted data only. */
function isResearchData(value: unknown): boolean {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) {
    return Object.keys(value).length === value.length &&
      Reflect.ownKeys(value).every((key) => key === "length" ||
        typeof key === "string" && /^(0|[1-9]\d*)$/.test(key) &&
        Number(key) < value.length && "value" in Object.getOwnPropertyDescriptor(value, key)! &&
        isResearchData(value[Number(key)]));
  }
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Reflect.ownKeys(value).every((key) => typeof key === "string" &&
      Object.getOwnPropertyDescriptor(value, key)!.enumerable &&
      "value" in Object.getOwnPropertyDescriptor(value, key)! && isResearchData((value as Record<string, unknown>)[key]));
  }
  return false;
}

/** Stable object keys; array order is contract order, not silently repaired. */
export function serializeResearch(value: unknown): string {
  const order = (item: unknown): unknown => {
    if (Array.isArray(item)) return item.map(order);
    if (item && typeof item === "object") return Object.fromEntries(Object.entries(item)
      .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, child]) => [key, order(child)]));
    return item;
  };
  return JSON.stringify(order(value));
}

/** Recompute solely to VERIFY, never to repair or substitute caller input. */
export function verifyCandidateInput(input: CandidateInput, expectedGeneration: ManifestGeneration): ResearchError | null {
  try {
    if (!isResearchData(input) || !isResearchData(expectedGeneration)) return error("MALFORMED_MANIFEST");
    if (!input || typeof input !== "object" || Object.keys(input).sort().join(",") !== "hash,manifest,serialization" ||
      !input.manifest || typeof input.serialization !== "string" || typeof input.hash !== "string") return error("MALFORMED_MANIFEST");
    const { manifestVersion, normalization, replay, ...semanticInput } = input.manifest;
    if (manifestVersion !== MANIFEST_VERSION) return error("MALFORMED_MANIFEST");
    const verified = canonicalizeHealthInputs(semanticInput as ManifestInput);
    if (serializeResearch(normalization) !== serializeResearch(verified.manifest.normalization)) return error("NORMALIZATION_MISMATCH");
    if (serializeResearch(input.manifest.generation) !== serializeResearch(expectedGeneration)) return error("GENERATION_MISMATCH");
    if (serializeResearch(replay) !== serializeResearch(verified.manifest.replay)) return error("MALFORMED_MANIFEST");
    // A normalized decimal/time/set must already match. No dedup/reordering or
    // raw-input normalization occurs inside a comparison.
    if (JSON.stringify(input.manifest) !== verified.serialization) return error("NONCANONICAL_MANIFEST");
    if (input.serialization !== verified.serialization) return error("MANIFEST_SERIALIZATION_MISMATCH");
    if (input.hash !== verified.hash) return error("MANIFEST_HASH_MISMATCH");
    return null;
  } catch {
    return error("MALFORMED_MANIFEST"); // Never echo source/validation/exception text.
  }
}
function validateDefinition(definition: CandidateDefinition): boolean {
  try {
    if (!isResearchData(definition)) return false;
    return serializeResearch(definition) === serializeResearch(defineCandidate(definition.modelFamily, definition.candidateVersion));
  } catch { return false; }
}
export type CandidateOutput = {
  frameworkVersion: typeof frameworkVersion;
  outputVersion: typeof outputVersion;
  status: "research_only";
  candidateId: CandidateDefinition["candidateId"];
  candidateVersion: string;
  modelFamily: CandidateDefinition["modelFamily"];
  parameters: CandidateDefinition["parameters"];
  generation: ManifestGeneration;
  normalizationVersion: 1;
  explanationContract: CandidateDefinition["explanationContract"];
  body: SemanticBody;
};

function evaluateVerified(input: CandidateInput, definition: CandidateDefinition): CandidateOutput | ResearchError {
  let raw: unknown;
  try {
    // Isolated frozen JSON copies prevent one implementation mutating the next.
    raw = evaluateCandidateSemantics(freezeResearch(JSON.parse(input.serialization)), freezeResearch(JSON.parse(serializeResearch(definition))));
    if (!isResearchData(raw)) return error("INVALID_CANDIDATE_OUTPUT");
  } catch { return error("CANDIDATE_EXECUTION_ERROR"); }
  const parsed = semanticBodySchema.safeParse(raw);
  if (!parsed.success) return error("INVALID_CANDIDATE_OUTPUT");
  const body = parsed.data;
  // Enforce structural and accounting invariants in addition to strict fields.
  if (body.physicalDomains.some((domain, index) => domain.domain !== physicalDomains[index]) ||
    body.domains.some((domain, index) => domain.domain !== semanticDomains[index] ||
    domain.explanationRef !== domain.domain ||
    domain.coverage.supportedRecords + domain.coverage.withheldRecords !== domain.coverage.inspectedRecords ||
    (domain.state === "conditional" && (domain.coverage.supportedRecords === 0 || domain.coverage.withheldRecords !== 0)) ||
    (domain.state === "partial" && (domain.coverage.supportedRecords === 0 || domain.coverage.withheldRecords === 0)) ||
    (domain.state === "abstained") !== (domain.value.kind === "withheld")) ||
    serializeResearch(body.coverage.conditionalDomains) !== serializeResearch(body.domains.filter((d) => d.state !== "abstained").map((d) => d.domain)) ||
    serializeResearch(body.coverage.withheldDomains) !== serializeResearch(body.domains.filter((d) => d.state === "abstained").map((d) => d.domain)) ||
    (body.state === "abstained") !== (body.coverage.conditionalDomains.length === 0)) return error("INVALID_CANDIDATE_OUTPUT");
  return {
    frameworkVersion, outputVersion, status: "research_only",
    candidateId: definition.candidateId, candidateVersion: definition.candidateVersion,
    modelFamily: definition.modelFamily, parameters: definition.parameters,
    generation: { ...input.manifest.generation }, normalizationVersion: 1,
    explanationContract: definition.explanationContract, body,
  };
}
export function runCandidate(input: CandidateInput, definition: CandidateDefinition, expectedGeneration: ManifestGeneration): CandidateOutput | ResearchError {
  const invalid = verifyCandidateInput(input, expectedGeneration);
  if (invalid) return invalid;
  if (!validateDefinition(definition)) return error("INVALID_CANDIDATE_DEFINITION");
  return evaluateVerified(input, definition);
}
function candidateRef(output: CandidateOutput) {
  return { candidateId: output.candidateId, candidateVersion: output.candidateVersion };
}
function differences(left: CandidateOutput, right: CandidateOutput) {
  const structuralDifferences = semanticDomains.filter((_, index) => {
    const a = left.body.domains[index]; const b = right.body.domains[index];
    return serializeResearch({ state: a.state, value: a.value, coverage: a.coverage }) !==
      serializeResearch({ state: b.state, value: b.value, coverage: b.coverage });
  });
  const reasonCodeDifferences = semanticDomains.flatMap((domain, index) => {
    const a = left.body.domains[index].reasons; const b = right.body.domains[index].reasons;
    const leftOnly = a.filter((code) => !b.includes(code)); const rightOnly = b.filter((code) => !a.includes(code));
    return leftOnly.length || rightOnly.length ? [{ domain, leftOnly, rightOnly }] : [];
  });
  const abstentionDifferences = semanticDomains.filter((_, index) =>
    (left.body.domains[index].state === "abstained") !== (right.body.domains[index].state === "abstained"));
  return {
    left: candidateRef(left), right: candidateRef(right),
    versionDifference: left.candidateVersion !== right.candidateVersion,
    structuralDifferences, reasonCodeDifferences, abstentionDifferences,
    disagreement: structuralDifferences.length > 0 || reasonCodeDifferences.length > 0 || abstentionDifferences.length > 0,
  };
}
export type ComparisonResult = {
  frameworkVersion: typeof frameworkVersion; status: "research_only";
  inputVerification: "identical_hash_serialization_generation_normalization";
  candidateOutputs: CandidateOutput[];
  disagreementReport: ReturnType<typeof differences>[];
  sensitivityDifferences: { state: "NOT_RUN"; reason: "REQUIRES_SEPARATE_CONTROLLED_VARIATION_RUNS" };
  selection: "NO_RANKING_OR_WINNER";
};
export type CandidateAssignment = { input: CandidateInput; candidate: CandidateDefinition };

/** For independently prepared assignments: verify ALL input identities FIRST. */
export function compareCandidateInputs(assignments: readonly CandidateAssignment[], expectedGeneration: ManifestGeneration): ComparisonResult | ResearchError {
  if (assignments.length < 2) return error("TWO_CANDIDATES_REQUIRED");
  const first = assignments[0].input;
  for (const { input, candidate } of assignments) {
    const invalid = verifyCandidateInput(input, expectedGeneration);
    if (invalid) return invalid;
    if (input.hash !== first.hash || input.serialization !== first.serialization ||
      serializeResearch(input.manifest.generation) !== serializeResearch(first.manifest.generation) ||
      input.manifest.normalization.version !== first.manifest.normalization.version) return error("INPUT_IDENTITY_MISMATCH");
    if (!validateDefinition(candidate)) return error("INVALID_CANDIDATE_DEFINITION");
  }
  const ordered = [...assignments].sort((a, b) => {
    const left = `${a.candidate.candidateId}@${a.candidate.candidateVersion}`;
    const right = `${b.candidate.candidateId}@${b.candidate.candidateVersion}`;
    return left < right ? -1 : left > right ? 1 : 0;
  });
  const identities = ordered.map(({ candidate }) => `${candidate.candidateId}@${candidate.candidateVersion}`);
  if (new Set(identities).size !== identities.length) return error("DUPLICATE_CANDIDATE");
  const outputs: CandidateOutput[] = [];
  for (const { input, candidate } of ordered) {
    const output = evaluateVerified(input, candidate);
    if (output.status === "research_error") return output; // no partial comparison masquerades as success
    outputs.push(output);
  }
  return {
    frameworkVersion, status: "research_only", inputVerification: "identical_hash_serialization_generation_normalization",
    candidateOutputs: outputs,
    disagreementReport: outputs.flatMap((left, index) => outputs.slice(index + 1).map((right) => differences(left, right))),
    sensitivityDifferences: { state: "NOT_RUN", reason: "REQUIRES_SEPARATE_CONTROLLED_VARIATION_RUNS" },
    selection: "NO_RANKING_OR_WINNER",
  };
}
export function runCandidateComparison(input: CandidateInput, candidates: readonly CandidateDefinition[], expectedGeneration: ManifestGeneration) {
  return compareCandidateInputs(candidates.map((candidate) => ({ input, candidate })), expectedGeneration);
}

export type ControlledVariation = "mileage" | "evidence" | "components" | "eligibility" | "configuration" | "scope";
/** Different manifests are NEVER an ordinary comparison. One declared top-level
 * coordinate may vary, with all remaining coordinates byte-equivalent. */
export function runControlledSensitivity(baseline: CandidateInput, variation: CandidateInput,
  candidates: readonly CandidateDefinition[], expectedGeneration: ManifestGeneration, changedCoordinate: ControlledVariation) {
  for (const input of [baseline, variation]) {
    const invalid = verifyCandidateInput(input, expectedGeneration);
    if (invalid) return invalid;
  }
  if (!["mileage", "evidence", "components", "eligibility", "configuration", "scope"].includes(changedCoordinate)) return error("INVALID_CONTROLLED_VARIATION");
  const omit = (input: CandidateInput) => Object.fromEntries(Object.entries(input.manifest).filter(([key]) => key !== changedCoordinate));
  if (baseline.serialization === variation.serialization || serializeResearch(omit(baseline)) !== serializeResearch(omit(variation))) return error("INVALID_CONTROLLED_VARIATION");
  const baselineRun = runCandidateComparison(baseline, candidates, expectedGeneration);
  if (baselineRun.status === "research_error") return baselineRun;
  const variationRun = runCandidateComparison(variation, candidates, expectedGeneration);
  if (variationRun.status === "research_error") return variationRun;
  return {
    frameworkVersion, status: "research_only" as const, kind: "separate_controlled_variation_runs" as const,
    changedCoordinate, inputIdentity: "DIFFERENT_BY_DESIGN_NOT_A_SAME_INPUT_COMPARISON" as const,
    baselineRun, variationRun,
    sensitivityDifferences: baselineRun.candidateOutputs.map((output, index) => differences(output, variationRun.candidateOutputs[index])),
    selection: "NO_RANKING_OR_WINNER" as const,
  };
}

/** Complete captures are caller-owned in memory. Report only coordinates of
 * first divergence, never private bytes. A null means exact full-array equality. */
export function firstResearchDivergence(before: readonly string[], after: readonly string[]) {
  for (let fixtureIndex = 0; fixtureIndex < Math.max(before.length, after.length); fixtureIndex++) {
    const left = before[fixtureIndex]; const right = after[fixtureIndex];
    if (left === right) continue;
    let characterOffset = 0;
    if (left !== undefined && right !== undefined) {
      while (characterOffset < Math.min(left.length, right.length) && left[characterOffset] === right[characterOffset]) characterOffset++;
    }
    return { fixtureIndex, characterOffset, kind: left === undefined || right === undefined ? "capture_length" as const : "output_bytes" as const };
  }
  return null;
}