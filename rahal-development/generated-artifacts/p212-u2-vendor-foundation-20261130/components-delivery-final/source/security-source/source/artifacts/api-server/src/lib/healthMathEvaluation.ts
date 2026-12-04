/** Internal research only. Not an importer or public/export interface. */
import { z } from "zod";
import { freezeResearch, physicalDomains } from "./candidateSemanticModels";
import { serializeResearch, verifyCandidateInput, type CandidateInput } from "./candidateModelFramework";
import { evaluateTargetContributions, type TargetEvaluationRequest } from "./healthTargetContributions";
import { referenceDataOnly } from "./healthReferenceContract";
import { mathDefinitions, mathParameters, mathTarget, type MathDefinition, type MathFamily } from "./healthMathDefinitions";
import { add, divide, minimum, multiply, parseRational, rational, type Rational } from "./healthMathRational";
import type { ManifestGeneration } from "./canonicalHealthInputManifest";

const bindingSchema = z.object({
  domain: z.enum(physicalDomains), coordinate: z.enum(["left", "right"]),
  contributionId: z.string().min(1).max(256),
}).strict();
export type MathBinding = z.infer<typeof bindingSchema>;
export type MathInput = { input: CandidateInput; request: TargetEvaluationRequest;
  generation: ManifestGeneration; bindings: MathBinding[] };
const requestSchema = z.object({
  input: z.unknown(), request: z.unknown(), generation: z.unknown(), bindings: z.array(bindingSchema).max(14),
}).strict();
const unique = (values: string[]) => [...new Set(values)].sort();
const error = () => ({ status: "research_error" as const, code: "INVALID_MATH_CONTRACT", abstained: true });

/** Canonical timestamps retain their microseconds. Date is only an exact calendar
 * decoder for integer seconds, not a clock and not a floating accumulator. */
function microseconds(text: string): bigint {
  const match = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)\.(\d{6})Z$/.exec(text);
  if (!match) throw new Error("TIMESTAMP_FORMAT");
  const ms = Date.parse(`${match[1]}Z`);
  if (!Number.isSafeInteger(ms)) throw new Error("TIMESTAMP_RANGE");
  return BigInt(ms) * 1000n + BigInt(match[2]);
}

export type Coordinate = { name: "left" | "right"; value: Rational | null;
  reasons: string[]; explanationRefs: string[]; boundedAbsence: boolean };
export type DomainMath = { domain: typeof physicalDomains[number]; domainVersion: "domain/1";
  semanticState: "defined" | "abstained"; abstained: boolean; value: Rational | null;
  enclosure: { lower: Rational; upper: Rational } | null;
  reasons: string[]; coordinates: Coordinate[]; uncertainty: "UNKNOWN_PHYSICAL_UNCERTAINTY";
  explanationRef: string };

/** Equations are deliberately explicit, including the supported zero case. */
export function calculateMetadataFunctional(family: MathFamily, a: Rational, b: Rational): Rational {
  if (!mathDefinitions.some((d) => d.modelFamily === family)) throw new Error("INVALID_MATH_FAMILY");
  for (const value of [a, b]) {
    if (!referenceDataOnly(value) || Object.keys(value).sort().join(",") !== "denominator,numerator")
      throw new Error("INVALID_RATIONAL");
    parseRational(value);
    if (BigInt(value.numerator) > BigInt(value.denominator)) throw new Error("COORDINATE_BOUND");
  }
  const count = rational(BigInt(mathParameters.entries[1].default));
  switch (family) {
    case "conservative_evidence_aggregate": return minimum(a, b);
    case "domain_conditional_aggregate":
      return a.numerator === "0" || b.numerator === "0" ? rational(0n)
        : divide(multiply(count, multiply(a, b)), add(a, b));
    case "bounded_partial_aggregate": return divide(add(a, b), count);
    case "abstention_first_aggregate": return multiply(a, b);
  }
}

export function evaluateMath(raw: MathInput, definition: MathDefinition) {
  try {
    if (!referenceDataOnly(raw) || !referenceDataOnly(definition) || !requestSchema.safeParse(raw).success ||
      !mathDefinitions.some((d) => serializeResearch(d) === serializeResearch(definition)) ||
      verifyCandidateInput(raw.input, raw.generation)) return error();
    return evaluateFrozen(raw, definition);
  } catch { return error(); }
}

function evaluateFrozen(raw: MathInput, definition: MathDefinition) {
  // Preserve canonical insertion order, never sorted-object reconstruction here.
  const experiment: MathInput = freezeResearch(JSON.parse(JSON.stringify(raw)));
  const assessment = evaluateTargetContributions(experiment.input, experiment.request, experiment.generation);
  if (assessment.status === "research_error") return error();
  const keys = experiment.bindings.map((b) => `${b.domain}:${b.coordinate}`);
  if (new Set(keys).size !== keys.length ||
    new Set(experiment.bindings.map((b) => b.contributionId)).size !== keys.length) return error();
  const declarations = [...new Map(experiment.request.contributions.map((c) => [serializeResearch(c), c])).values()]
    .sort((a, b) => a.contributionId < b.contributionId ? -1 : a.contributionId > b.contributionId ? 1 : 0);
  if (experiment.bindings.some((b) => !declarations.some((d) => d.contributionId === b.contributionId))) return error();
  const domains: DomainMath[] = physicalDomains.map((domain) => {
    const coordinates: Coordinate[] = mathTarget.requiredCoordinates.map((name) => {
      const binding = experiment.bindings.find((b) => b.domain === domain && b.coordinate === name);
      if (!binding) return { name, value: null, reasons: ["MISSING_DECLARED_COORDINATE"], explanationRefs: [], boundedAbsence: false };
      const index = declarations.findIndex((d) => d.contributionId === binding.contributionId);
      const declaration = declarations[index]; const admitted = assessment.contributions[index];
      const why = admitted.reasons.filter((r) => r !== "METADATA_ADMITTED_NOT_CONDITION");
      if (declaration.domainId !== domain || declaration.targetId !== "review_target:evidence_quality" ||
        declaration.source.collection !== "components") why.push("SOURCE_CLASS_MISMATCH");
      if (admitted.disposition !== "primary_metadata" && !why.length) why.push("NO_DECLARED_CONTRIBUTION");
      const ref = [admitted.explanationRef];
      if (why.length) return { name, value: null, reasons: unique(why), explanationRefs: ref, boundedAbsence: false };
      const row = experiment.input.manifest.components.find((c) => c.id === declaration.source.recordId)!;
      const start = row.installedAt; const end = experiment.input.manifest.effectiveAt;
      if (start.state !== "present" || end.state !== "present") {
        const states = [start, end].filter((c) => c.state !== "present").map((c) => c.state);
        return { name, value: null, reasons: unique(states.map((state) => `INTERVAL_${state.toUpperCase()}`)),
          explanationRefs: ref, boundedAbsence: states.every((state) => ["missing", "unknown", "null", "unavailable"].includes(state)) };
      }
      const elapsed = microseconds(end.value) - microseconds(start.value);
      if (elapsed < 0n) return { name, value: null, reasons: ["NEGATIVE_RECORDED_INTERVAL"], explanationRefs: ref, boundedAbsence: false };
      return { name, value: rational(elapsed, elapsed + BigInt(mathParameters.entries[0].default)),
        reasons: [], explanationRefs: ref, boundedAbsence: false };
    });
    const [a, b] = coordinates;
    const complete = a.value !== null && b.value !== null;
    const value = complete ? calculateMetadataFunctional(definition.modelFamily, a.value!, b.value!) : null;
    let enclosure = value ? { lower: value, upper: value } : null;
    // A missing timestamp can produce an outer arithmetic enclosure, NOT a point.
    // Unknown dependency/conflict/eligibility/unsupported never gets an enclosure.
    if (!complete && definition.modelFamily === "bounded_partial_aggregate" &&
      coordinates.some((c) => c.value !== null) && coordinates.every((c) => c.value !== null || c.boundedAbsence)) {
      const known = coordinates.reduce((sum, c) => c.value ? add(sum, c.value) : sum,
        rational(BigInt(mathParameters.entries[2].default)));
      const count = rational(BigInt(mathParameters.entries[1].default));
      const upper = rational(BigInt(mathParameters.entries[3].default));
      enclosure = { lower: divide(known, count), upper: divide(add(known, upper), count) };
    }
    return { domain, domainVersion: "domain/1", semanticState: complete ? "defined" : "abstained",
      abstained: !complete, value, enclosure, coordinates,
      reasons: unique(["NOT_PHYSICAL_CONDITION", ...coordinates.flatMap((c) => c.reasons),
        ...(enclosure && !complete ? ["ALGEBRAIC_ENCLOSURE_NOT_ESTIMATE"] : [])]),
      uncertainty: "UNKNOWN_PHYSICAL_UNCERTAINTY", explanationRef: `metadata:${domain}` };
  });
  return freezeResearch({
    status: "research_only" as const, candidateId: definition.candidateId, candidateVersion: definition.candidateVersion,
    modelFamily: definition.modelFamily, parameterVersion: definition.parameterVersion,
    targetId: mathTarget.targetId, targetVersion: mathTarget.targetVersion, domains,
    physicalTargets: assessment.targets, contributionSummary: assessment.contributions,
    physicalDomains: physicalDomains.map((domain) => ({ domain, domainVersion: "domain/1",
      value: null, state: "abstained", reason: "DOMAIN_MAPPING_AND_CONDITION_MODEL_NOT_ESTABLISHED" })),
    physicalCondition: "NOT_ESTABLISHED", maintenanceCompliance: "SEPARATE_UNESTABLISHED_TARGET",
    evidenceQuality: "METADATA_ADMISSION_NOT_RATING", evidenceCoverage: "NO_APPROVED_PREREQUISITE_METRIC",
    independenceBenefit: false, selection: "NO_RANKING_OR_WINNER",
  });
}
export type MathOutput = Extract<ReturnType<typeof evaluateMath>, { status: "research_only" }>;