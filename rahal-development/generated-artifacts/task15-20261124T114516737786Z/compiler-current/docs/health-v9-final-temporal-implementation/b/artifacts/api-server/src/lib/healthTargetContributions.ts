/**
 * Pure internal research admission, NOT an authorization or physical evaluator.
 * Caller supplies an already authorized canonical envelope and explicit trusted
 * declarations. There is no production binding/permission constructor or plugin.
 * Only evidence-quality metadata can be admitted, never a target value.
 */
import { z } from "zod";
import { manifestInputSchema, manifestMeasurementSchema, type ManifestGeneration } from "./canonicalHealthInputManifest";
import { verifyCandidateInput, serializeResearch, type CandidateInput } from "./candidateModelFramework";
import { freezeResearch } from "./candidateSemanticModels";
import {
  contributionSemantics, dependencyClasses, domainDefinitions, sourceClasses,
  targetDefinitions, type TargetDefinition, type DomainDefinition, type TargetFamily,
} from "./healthTargetDefinitions";

const ref = z.string().min(1).max(256);
const sourceSchema = z.object({
  collection: z.enum(["components", "maintenance", "evidence", "observations", "history"]),
  recordId: ref, sourceClass: z.enum(sourceClasses),
}).strict();
export const contributionDeclarationSchema = z.object({
  contributionId: ref,
  contributionVersion: z.literal("contribution/1"),
  targetId: ref, targetVersion: ref, domainId: ref, domainVersion: ref,
  reviewFamilyId: ref,
  manifestIdentity: z.object({ hash: ref, manifestVersion: z.literal("canonical-health-input/1") }).strict(),
  generation: manifestInputSchema.shape.generation,
  context: z.object({
    motorcycleId: ref, configuration: manifestInputSchema.shape.configuration,
    scope: manifestInputSchema.shape.scope, effectiveAt: manifestInputSchema.shape.effectiveAt,
  }).strict(),
  source: sourceSchema,
  evidenceMeasurementState: z.object({
    measurement: z.union([manifestMeasurementSchema, z.literal("not_available")]),
    evidenceAuthority: z.literal("not_established"),
  }).strict(),
  eligibilityDecision: manifestInputSchema.shape.eligibility,
  lineage: z.object({ sourceIdentity: ref.nullable(), claimIdentity: ref.nullable() }).strict(),
  role: z.enum(["primary", "supporting", "contextual", "duplicate", "derived_nonprimary", "excluded"]),
  primaryAttribution: ref.nullable(),
  assertion: z.enum(["recorded_metadata", "completion_recorded", "unknown"]),
  declarationBasis: z.literal("TRUSTED_INTERNAL_REVIEW_ONLY_NOT_AUTHORITY"),
}).strict();
export type ContributionDeclaration = z.infer<typeof contributionDeclarationSchema>;
export const dependencyDeclarationSchema = z.object({
  contributionId: ref, classification: z.enum(dependencyClasses),
  dependsOn: z.array(ref),
}).strict();
export type DependencyDeclaration = z.infer<typeof dependencyDeclarationSchema>;
export type TargetEvaluationRequest = {
  definitions: readonly TargetDefinition[];
  domains: readonly DomainDefinition[];
  semantics: typeof contributionSemantics;
  contributions: readonly ContributionDeclaration[];
  dependencies: readonly DependencyDeclaration[];
};
const requestSchema = z.object({
  definitions: z.array(z.unknown()), domains: z.array(z.unknown()), semantics: z.unknown(),
  contributions: z.array(contributionDeclarationSchema), dependencies: z.array(dependencyDeclarationSchema),
}).strict();
export const targetReasonCodes = [
  "INVALID_DECLARATIONS", "INVALID_DEFINITION_REGISTRY", "INVALID_MANIFEST",
  "MANIFEST_IDENTITY_MISMATCH", "GENERATION_MISMATCH", "CONTEXT_MISMATCH",
  "MISSING_REQUIRED_INPUT", "UNKNOWN_INPUT", "NULL_INPUT", "UNAVAILABLE_INPUT", "UNSUPPORTED_INPUT",
  "UNSUPPORTED_DOMAIN", "UNAPPROVED_DOMAIN_MAPPING", "TARGET_NOT_VALIDATED",
  "SOURCE_CLASS_NOT_ALLOWED", "SOURCE_CLASS_MISMATCH", "SOURCE_REFERENCE_MISSING",
  "SOURCE_VARIANTS_UNRESOLVED", "STATE_MISMATCH", "UNRESOLVED_CONFLICT",
  "ELIGIBILITY_UNDECIDED", "INELIGIBLE_INPUT", "NOT_APPLICABLE", "CONTRADICTORY_INPUT",
  "DEPENDENCY_REFERENCE_MISSING", "DEPENDENCY_CYCLE", "INVALID_DEPENDENCY_DECLARATION",
  "UNKNOWN_DEPENDENCE", "DEPENDENT_SUPPORT_WITHHELD", "LINEAGE_NOT_ESTABLISHED",
  "PRIMARY_ATTRIBUTION_INVALID", "NONINDEPENDENT_PRIMARY", "DUPLICATE_SUPPORT",
  "SUPPORTING_ONLY", "CONTEXT_ONLY", "DERIVED_NONPRIMARY", "EXCLUDED_DECLARATION",
  "METADATA_ADMITTED_NOT_CONDITION", "NO_DECLARED_CONTRIBUTION",
] as const;
export type TargetReason = typeof targetReasonCodes[number];
type Disposition = "primary_metadata" | "supporting" | "contextual" | "duplicate" | "derived_nonprimary" | "excluded";
export type ContributionAssessment = {
  explanationRef: string; target: TargetFamily; domain: string;
  targetVersion: "target/1"; domainVersion: "domain/1" | "unsupported";
  primaryAttributionRef: string | null;
  disposition: Disposition; dependency: DependencyDeclaration["classification"];
  reasons: TargetReason[]; physicalContribution: false; independenceBenefit: false;
};
export type TargetEvaluation = {
  status: "research_only" | "research_error"; architectureVersion: "target-architecture/1";
  validationStatus: "NOT_VALIDATED"; contributionVersion: "contribution/1";
  reasons: TargetReason[]; contributions: ContributionAssessment[];
  targets: { targetId: string; targetVersion: string; targetFamily: TargetFamily;
    state: "abstained"; value: null; reasons: TargetReason[] }[];
  physicalCondition: "NOT_ESTABLISHED"; productionEligibility: "NOT_ESTABLISHED";
};
const unique = (codes: readonly TargetReason[]): TargetReason[] => [...new Set(codes)].sort();
const equal = (a: unknown, b: unknown) => serializeResearch(a) === serializeResearch(b);
/** Descriptors first: reject accessors/callbacks, hidden fields, cycles and
 * dropped JSON values before validation can read them. No arbitrary execution. */
function dataOnly(value: unknown, ancestors = new Set<object>()): boolean {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (!value || typeof value !== "object" || ancestors.has(value)) return false;
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) return false;
  const next = new Set(ancestors).add(value);
  if (Array.isArray(value) && Object.keys(value).length !== value.length) return false;
  return Reflect.ownKeys(value).every((key) => {
    if (Array.isArray(value) && key === "length") return true;
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    return typeof key === "string" && d.enumerable && "value" in d && dataOnly(d.value, next);
  });
}
function result(contributions: ContributionAssessment[], reasons: TargetReason[], error = false): TargetEvaluation {
  return {
    status: error ? "research_error" : "research_only", architectureVersion: "target-architecture/1",
    validationStatus: "NOT_VALIDATED", contributionVersion: "contribution/1", reasons: unique(reasons), contributions,
    targets: targetDefinitions.map((target) => ({
      targetId: target.targetId, targetVersion: target.targetVersion, targetFamily: target.targetFamily,
      state: "abstained", value: null,
      reasons: unique(["TARGET_NOT_VALIDATED", ...reasons, ...contributions.filter((c) => c.target === target.targetFamily).flatMap((c) => c.reasons)]),
    })),
    physicalCondition: "NOT_ESTABLISHED", productionEligibility: "NOT_ESTABLISHED",
  };
}
function cellReasons(cell: { state: string }): TargetReason[] {
  switch (cell.state) {
    case "present": return [];
    case "unknown": return ["UNKNOWN_INPUT"];
    case "missing": return ["MISSING_REQUIRED_INPUT"];
    case "null": return ["NULL_INPUT"];
    case "unsupported": return ["UNSUPPORTED_INPUT"];
    default: return ["UNAVAILABLE_INPUT"];
  }
}
function eligibilityReasons(e: ContributionDeclaration["eligibilityDecision"]): TargetReason[] {
  const codes: TargetReason[] = [];
  if (e.decision === "ineligible") codes.push("INELIGIBLE_INPUT");
  if (e.decision === "not_applicable" || e.states.not_applicable) codes.push("NOT_APPLICABLE");
  if (e.decision === "undecided" || e.states.eligible !== true ||
    Object.values(e.states).includes(null) || Object.values(e.requirementPolicy).includes("not_established") ||
    e.undecidedReasons.length) codes.push("ELIGIBILITY_UNDECIDED");
  if (e.states.unresolved_conflict || e.blockingStates.includes("unresolved_conflict")) codes.push("UNRESOLVED_CONFLICT");
  if (e.states.contradictory_input || e.blockingStates.includes("contradictory_input")) codes.push("CONTRADICTORY_INPUT");
  if (e.blockingStates.length || Object.entries(e.states).some(([k, v]) => k !== "eligible" && v === true)) codes.push("INELIGIBLE_INPUT");
  return codes;
}

/** No raw identities, hashes, source artifacts or validation exception text
 * leave the evaluator. Declarations remain a sensitive INTERNAL input ledger.
 * Caller cannot approve physical authority: the immutable registry forbids it. */
export function evaluateTargetContributions(input: CandidateInput, request: TargetEvaluationRequest,
  expectedGeneration: ManifestGeneration): TargetEvaluation {
  try {
    if (!dataOnly(request)) return result([], ["INVALID_DECLARATIONS"], true);
    const parsed = requestSchema.safeParse(request);
    if (!parsed.success) return result([], ["INVALID_DECLARATIONS"], true);
    if (!equal(request.definitions, targetDefinitions) || !equal(request.domains, domainDefinitions) ||
      !equal(request.semantics, contributionSemantics)) return result([], ["INVALID_DEFINITION_REGISTRY"], true);
    if (!dataOnly(input) || !dataOnly(expectedGeneration) || verifyCandidateInput(input, expectedGeneration))
      return result([], ["INVALID_MANIFEST"], true);
    const m = input.manifest;
    // Exact repeats coalesce. Different variants of one ID fail closed, not first/last wins.
    const records = [...new Map(parsed.data.contributions.map((d) => [serializeResearch(d), d])).values()]
      .sort((a, b) => a.contributionId < b.contributionId ? -1 : a.contributionId > b.contributionId ? 1 : 0);
    if (new Set(records.map((d) => d.contributionId)).size !== records.length)
      return result([], ["INVALID_DECLARATIONS"], true);
    if (records.some((d) => !targetDefinitions.some((t) => t.targetId === d.targetId)))
      return result([], ["INVALID_DEFINITION_REGISTRY"], true);
    if (!records.length) return result([], ["NO_DECLARED_CONTRIBUTION"]);
    const dependencies = [...new Map(parsed.data.dependencies.map((d) => [serializeResearch(d), d])).values()];
    if (dependencies.length !== records.length || new Set(dependencies.map((d) => d.contributionId)).size !== records.length ||
      dependencies.some((d) => !records.some((r) => r.contributionId === d.contributionId)))
      return result([], ["INVALID_DEPENDENCY_DECLARATION"], true);
    const byId = new Map(records.map((d, i) => [d.contributionId, i]));
    const dep = records.map((d) => dependencies.find((x) => x.contributionId === d.contributionId)!);
    const problems: TargetReason[][] = records.map(() => []);
    for (let i = 0; i < records.length; i++) {
      const d = records[i]; const p = problems[i];
      const t = targetDefinitions.find((x) => x.targetId === d.targetId);
      const domain = domainDefinitions.find((x) => x.domainId === d.domainId);
      if (!t || d.targetVersion !== t.targetVersion || d.domainVersion !== domain?.domainVersion) {
        p.push(!domain ? "UNSUPPORTED_DOMAIN" : "INVALID_DEFINITION_REGISTRY");
      }
      if (!domain || !domain.includedComponentFamilies.includes(d.reviewFamilyId)) p.push("UNSUPPORTED_DOMAIN");
      if (!equal(d.manifestIdentity, { hash: input.hash, manifestVersion: m.manifestVersion })) p.push("MANIFEST_IDENTITY_MISMATCH");
      if (!equal(d.generation, m.generation)) p.push("GENERATION_MISMATCH");
      if (!equal(d.context, { motorcycleId: m.motorcycle.id, configuration: m.configuration, scope: m.scope, effectiveAt: m.effectiveAt }))
        p.push("CONTEXT_MISMATCH");
      p.push(...[m.configuration.id, m.configuration.revision, m.configuration.support, m.scope.epoch, m.effectiveAt].flatMap(cellReasons));
      if (m.configuration.support.state === "present" && m.configuration.support.value !== "supported") p.push("UNSUPPORTED_INPUT");
      p.push(...eligibilityReasons(m.eligibility));
      const rows = m[d.source.collection].filter((row) => row.id === d.source.recordId);
      if (!rows.length) p.push("SOURCE_REFERENCE_MISSING");
      if (rows.length > 1) p.push("SOURCE_VARIANTS_UNRESOLVED");
      const expectedSource = { components: "component_record", maintenance: "maintenance_record", evidence: "document_metadata",
        observations: "mileage_observation", history: "history_report" } as const;
      // OCR and GPS are not manifest mechanical measurements; their attempted
      // promotion fails source binding as well as target evidence restrictions.
      if (d.source.sourceClass !== expectedSource[d.source.collection]) p.push("SOURCE_CLASS_MISMATCH");
      if (!t?.allowedEvidenceTypes.includes(d.source.sourceClass)) p.push("SOURCE_CLASS_NOT_ALLOWED");
      for (const row of rows) {
        const measurement = "measurement" in row ? row.measurement : "not_available";
        const eligibility = "eligibility" in row ? row.eligibility : m.eligibility;
        if (!equal(d.evidenceMeasurementState, { measurement, evidenceAuthority: "not_established" }) ||
          !equal(d.eligibilityDecision, eligibility)) p.push("STATE_MISMATCH");
        p.push(...eligibilityReasons(eligibility));
        p.push(...cellReasons(row.provenance));
        if (typeof measurement !== "string" && measurement.states.conflicted) p.push("UNRESOLVED_CONFLICT");
        if ("configurationId" in row) {
          p.push(...[row.configurationId, row.typeId, row.slot, row.profileId, row.immutableProfileVersion, row.state, row.fitment].flatMap(cellReasons));
          if (!equal(row.configurationId, m.configuration.id)) p.push("CONTEXT_MISMATCH");
          if (row.state.state === "present" && row.state.value !== "CURRENT" ||
            row.fitment.state === "present" && row.fitment.value !== "CONFIRMED") p.push("INELIGIBLE_INPUT");
        }
        if ("ownershipEpoch" in row) {
          p.push(...cellReasons(row.ownershipEpoch));
          if (!equal(row.ownershipEpoch, m.scope.epoch)) p.push("CONTEXT_MISMATCH");
        }
        if ("ruleId" in row) p.push(...[row.ruleId, row.completedAt, row.completedMileage, row.ownershipEpoch, row.sourceVersion].flatMap(cellReasons));
        if ("createdAt" in row) p.push(...[row.provenance, row.createdAt].flatMap(cellReasons));
        if ("recordedAt" in row) p.push(...[row.recordedAt, row.effectiveAt, row.source].flatMap(cellReasons));
        if ("eventType" in row) p.push(...[row.eventType, row.effectiveAt, row.revision].flatMap(cellReasons));
      }
      if (d.assertion === "unknown") p.push("UNKNOWN_INPUT");
      if (d.assertion === "completion_recorded" && d.source.collection !== "maintenance") p.push("CONTRADICTORY_INPUT");
      if (!d.lineage.sourceIdentity || !d.lineage.claimIdentity) p.push("LINEAGE_NOT_ESTABLISHED");
      if (!d.primaryAttribution || !byId.has(d.primaryAttribution)) p.push("PRIMARY_ATTRIBUTION_INVALID");
      if (dep[i].classification === "unknown") p.push("UNKNOWN_DEPENDENCE");
      if (new Set(dep[i].dependsOn).size !== dep[i].dependsOn.length ||
        dep[i].classification === "independent" && dep[i].dependsOn.length ||
        !["independent", "unknown"].includes(dep[i].classification) && !dep[i].dependsOn.length)
        p.push("INVALID_DEPENDENCY_DECLARATION");
      if (dep[i].dependsOn.some((id) => !byId.has(id))) p.push("DEPENDENCY_REFERENCE_MISSING");
      if (d.role === "primary" && dep[i].classification !== "independent") p.push("NONINDEPENDENT_PRIMARY");
      if (d.role === "derived_nonprimary" && dep[i].classification !== "derived" ||
        d.role === "duplicate" && dep[i].classification !== "duplicate" ||
        d.role === "supporting" && !["corroborating", "dependent"].includes(dep[i].classification))
        p.push("INVALID_DEPENDENCY_DECLARATION");
      if (t?.admissionRule !== "metadata_only") p.push("TARGET_NOT_VALIDATED");
      if (t && ["observed_condition", "predicted_wear", "safety_finding", "overall_condition_target"].includes(t.targetFamily))
        p.push("UNAPPROVED_DOMAIN_MAPPING");
    }
    // Cycle check includes all dependency classes: none can conceal a cycle.
    const visit = (index: number, path: number[]): void => {
      if (path.includes(index)) { for (const at of path) problems[at].push("DEPENDENCY_CYCLE"); return; }
      for (const id of dep[index].dependsOn) { const next = byId.get(id); if (next !== undefined) visit(next, [...path, index]); }
    };
    records.forEach((_, i) => visit(i, []));
    // Transitive same-support groups across domains, IDs AND targets. Row reuse
    // cannot evade conservation merely by inventing new claim/source aliases.
    const related = (a: ContributionDeclaration, b: ContributionDeclaration) =>
      a.source.collection === b.source.collection && a.source.recordId === b.source.recordId ||
      a.lineage.sourceIdentity !== null && a.lineage.sourceIdentity === b.lineage.sourceIdentity ||
      a.lineage.claimIdentity !== null && a.lineage.claimIdentity === b.lineage.claimIdentity;
    const groups: number[][] = [];
    for (let i = 0; i < records.length; i++) {
      const matching = groups.filter((g) => g.some((j) => related(records[i], records[j])));
      const merged = [i, ...matching.flat()];
      for (const g of matching) groups.splice(groups.indexOf(g), 1);
      groups.push(merged);
    }
    for (const group of groups) {
      const primaryIds = new Set(group.map((i) => records[i].primaryAttribution));
      const primaryIndex = byId.get(records[group[0]].primaryAttribution ?? "");
      if (primaryIds.size !== 1 || primaryIndex === undefined || !group.includes(primaryIndex) ||
        records[primaryIndex].role !== "primary" || records[primaryIndex].primaryAttribution !== records[primaryIndex].contributionId)
        for (const i of group) problems[i].push("PRIMARY_ATTRIBUTION_INVALID");
      // Different representations of the same scoped claim cannot select a
      // favorable assertion. Distinct claims from one source still share support.
      for (const i of group) for (const j of group) {
        if (records[i].lineage.claimIdentity === records[j].lineage.claimIdentity &&
          records[i].assertion !== records[j].assertion) problems[i].push("UNRESOLVED_CONFLICT");
      }
    }
    // Propagate adverse support-group and ancestor states to a fixed point.
    // Never remove a blocker or let a favorable variant/derived child escape it.
    let changed = true;
    while (changed) {
      changed = false;
      const add = (i: number, codes: TargetReason[]) => {
        const next = unique([...problems[i], ...codes]);
        if (next.length !== unique(problems[i]).length) changed = true;
        problems[i] = next;
      };
      for (const group of groups) {
        const codes = unique(group.flatMap((i) => problems[i]));
        for (const i of group) add(i, codes);
      }
      dep.forEach((d, i) => {
        for (const id of d.dependsOn) {
          const parent = byId.get(id);
          if (parent !== undefined && problems[parent].length) add(i, [...problems[parent], "DEPENDENT_SUPPORT_WITHHELD"]);
        }
      });
    }
    const assessments: ContributionAssessment[] = records.map((d, i) => {
      let disposition: Disposition = "excluded";
      const reasons = [...problems[i]];
      if (!reasons.length) {
        if (d.role === "primary" && d.primaryAttribution === d.contributionId) {
          disposition = "primary_metadata"; reasons.push("METADATA_ADMITTED_NOT_CONDITION");
        } else if (d.role === "excluded") reasons.push("EXCLUDED_DECLARATION");
        else if (d.role === "derived_nonprimary") { disposition = "derived_nonprimary"; reasons.push("DERIVED_NONPRIMARY"); }
        else if (d.role === "supporting") { disposition = "supporting"; reasons.push("SUPPORTING_ONLY"); }
        else if (d.role === "contextual") { disposition = "contextual"; reasons.push("CONTEXT_ONLY"); }
        else { disposition = "duplicate"; reasons.push("DUPLICATE_SUPPORT"); }
      }
      return {
        explanationRef: `contribution:${i}`, target: targetDefinitions.find((t) => t.targetId === d.targetId)!.targetFamily,
        domain: domainDefinitions.find((x) => x.domainId === d.domainId)?.domainId ?? "unsupported",
        targetVersion: "target/1", domainVersion: domainDefinitions.some((x) => x.domainId === d.domainId) ? "domain/1" : "unsupported",
        primaryAttributionRef: d.primaryAttribution !== null && byId.has(d.primaryAttribution)
          ? `contribution:${byId.get(d.primaryAttribution)}` : null,
        disposition, dependency: dep[i].classification, reasons: unique(reasons),
        physicalContribution: false, independenceBenefit: false,
      };
    });
    return freezeResearch(result(assessments, []));
  } catch {
    return result([], ["INVALID_DECLARATIONS"], true);
  }
}