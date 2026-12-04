/**
 * D05 research-only prerequisite adapter. NOT a permission constructor, physical
 * model, adjudicator or production eligibility policy. The existing evaluator
 * alone decides eligibility; this adapter supplies explicitly scoped metadata
 * requirements and retains richer absence/provenance diagnostics.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { assertProfileData, assertCanonicalEnvelopeData, profileReference as ref, profileVersion } from "./componentProfilePrimitives";
import { serializeResearch, verifyCandidateInput, type CandidateInput } from "./candidateModelFramework";
import { freezeResearch } from "./candidateSemanticModels";
import { instant, manifestInputSchema } from "./canonicalHealthInputManifest";
import { evaluateHealthEligibility, type EligibilityInput } from "./healthEligibility";
import { contributionDeclarationSchema, evaluateTargetContributions, type ContributionDeclaration } from "./healthTargetContributions";
import { contributionSemantics, domainDefinitions, targetDefinitions } from "./healthTargetDefinitions";
import { analyzeCausalDependencies, canonicalCausalGraph, evaluateCausalGraph, incidentSchema,
  type CausalRuleRegistry, type CausalNode } from "./incidentCausalBoundary";

const target = ref.refine((s) => targetDefinitions.some((t) => t.targetId === s), "UNKNOWN_TARGET");
const domain = ref.refine((s) => domainDefinitions.some((d) => d.domainId === s), "UNKNOWN_DOMAIN");
export const requirementRoles = ["scoped_source_metadata", "authority_limitations", "causal_relevance",
  "authenticated_measurement", "profile_semantics", "installed_state", "causal_proof",
  "completion_rule", "validated_model"] as const;
const status = z.enum(["available", "missing", "unknown", "unavailable", "unsupported",
  "stale", "unauthorized", "contradictory", "conflicting"]);
const requestSchema = z.object({
  schemaVersion: z.literal("health-eligibility-d05/1"),
  manifestHash: z.string().regex(/^sha256:canonical-health-input\/1:[a-f0-9]{64}$/),
  targetId: target, domainId: domain.nullable(), property: ref,
  component: incidentSchema.shape.component,
  configuration: manifestInputSchema.shape.configuration,
  applicability: z.enum(["applicable", "not_applicable", "unknown"]),
  freshnessPolicy: z.enum(["snapshot_metadata", "unsupported"]),
  requirements: z.array(z.object({
    key: ref, role: z.enum(requirementRoles), necessity: z.enum(["required", "optional"]),
    status, sourceRefs: z.array(ref).max(128),
  }).strict()).max(32),
  bindings: z.array(z.object({
    nodeId: ref, domainId: domain, componentId: ref, property: ref,
    role: contributionDeclarationSchema.shape.role,
  }).strict()).max(128),
}).strict();
export type SparseEligibilityRequest = z.infer<typeof requestSchema>;
type Reason = { requirement: string; code: string };
const same = (a: unknown, b: unknown) => serializeResearch(a) === serializeResearch(b);
const unique = (a: string[]) => [...new Set(a)].sort();
const assertUnique = (a: string[]) => { if (new Set(a).size !== a.length) throw new Error("D05_DUPLICATE_REFERENCE"); };
export function canonicalSparseRequest(value: unknown) {
  assertProfileData(value);
  const request = requestSchema.parse(value);
  assertUnique(request.requirements.map((r) => r.key));
  assertUnique(request.bindings.map((r) => r.nodeId));
  request.requirements.sort((a, b) => a.key.localeCompare(b.key, "en"));
  request.bindings.sort((a, b) => a.nodeId.localeCompare(b.nodeId, "en"));
  for (const r of request.requirements) { assertUnique(r.sourceRefs); r.sourceRefs.sort(); }
  const serialization = serializeResearch(request);
  return freezeResearch({ request, serialization, hash: createHash("sha256").update(serialization).digest("hex") });
}
export function deserializeSparseRequest(text: string) {
  if (text.length > 262144) throw new Error("D05_SERIALIZATION_BUDGET");
  const result = canonicalSparseRequest(JSON.parse(text));
  if (result.serialization !== text) throw new Error("D05_NONCANONICAL_SERIALIZATION");
  return result.request;
}
const metadataRoles = new Set<string>(["scoped_source_metadata", "authority_limitations"]);
const semantics = {
  authorityRule: "d05:authorized_canonical_metadata_NOT_physical_authority/1",
  sufficiencyRule: "d05:exact_scoped_source_metadata_NOT_condition/1",
  freshnessRule: "d05:recorded_snapshot_NOT_physical_freshness/1",
};

export function evaluateSparseEligibility(input: CandidateInput, value: unknown, graphValue: unknown, registry: CausalRuleRegistry) {
  assertCanonicalEnvelopeData(input);
  if (verifyCandidateInput(input, input.manifest.generation)) throw new Error("D05_INVALID_MANIFEST");
  const { request: r, hash: requestHash } = canonicalSparseRequest(value);
  const { graph: g } = canonicalCausalGraph(graphValue);
  if (r.manifestHash !== input.hash || g.manifestHash !== input.hash) throw new Error("D05_MANIFEST_IDENTITY_MISMATCH");
  const m = input.manifest;
  // D04 remains the causal interpreter, including semantic pins and conflicts.
  const causal = evaluateCausalGraph(input, g, registry);
  const analysis = analyzeCausalDependencies(g);
  const nodes = new Map(g.nodes.map((n) => [n.id, n]));
  for (const b of r.bindings) if (!nodes.has(b.nodeId)) throw new Error("D05_BINDING_NODE_MISSING");
  for (const requirement of r.requirements)
    if (requirement.sourceRefs.some((id) => !r.bindings.some((b) => b.nodeId === id))) throw new Error("D05_REQUIREMENT_BINDING_MISSING");
  const definition = targetDefinitions.find((t) => t.targetId === r.targetId)!;
  const reasons: Reason[] = [];
  const reason = (key: string, code: string) => reasons.push({ requirement: key, code });
  const scopeCodes: string[] = [];
  const cellCode = (cell: { state: string }) => cell.state === "present" ? null : `${cell.state.toUpperCase()}_INPUT`;
  for (const [key, cell] of Object.entries(m.configuration)) {
    if (typeof cell === "object") {
      const code = cellCode(cell);
      if (code) { reason(`configuration.${key}`, code); scopeCodes.push(code); }
    }
  }
  if (!same(r.configuration, m.configuration)) { reason("configuration", "CONFIGURATION_MISMATCH"); scopeCodes.push("CONFIGURATION_MISMATCH"); }
  if (m.configuration.support.state === "present" && m.configuration.support.value !== "supported")
    scopeCodes.push("UNSUPPORTED_CONFIGURATION");
  if (!r.domainId) scopeCodes.push("UNKNOWN_DOMAIN");
  const component = r.component && m.components.find((c) => c.id === r.component!.instanceId);
  const val = (c: { state: string; value?: string }) => c.state === "present" ? c.value ?? null : null;
  if (!component || !r.component) scopeCodes.push("UNSUPPORTED_COMPONENT");
  else {
    for (const [key, cell] of Object.entries({ type: component.typeId, profile: component.profileId,
      profileVersion: component.immutableProfileVersion, slot: component.slot, lifecycle: component.state })) {
      const code = cellCode(cell); if (code) { reason(`component.${key}`, code); scopeCodes.push(code); }
    }
    if (!r.component.profileId || !r.component.profileVersion || !profileVersion.safeParse(Number(r.component.profileVersion)).success ||
      val(component.typeId) !== r.component.typeId || val(component.profileId) !== r.component.profileId ||
      val(component.immutableProfileVersion) !== r.component.profileVersion || val(component.slot) !== r.component.slot ||
      val(component.state) !== r.component.lifecycle || !same(component.configurationId, m.configuration.id) ||
      !domainDefinitions.find((d) => d.domainId === r.domainId)?.includedComponentFamilies.includes(r.component.familyId))
      scopeCodes.push("UNSUPPORTED_COMPONENT");
    if (r.component.lifecycle !== "CURRENT") scopeCodes.push("STALE_INPUT");
    if (component.fitment.state === "present" && ["INCOMPATIBLE", "NOT_APPLICABLE"].includes(component.fitment.value))
      scopeCodes.push("UNSUPPORTED_COMPONENT");
    if (component.installedAt.state === "present" && component.removedAt.state === "present" &&
      instant(component.installedAt.value) > instant(component.removedAt.value)) throw new Error("D05_IMPOSSIBLE_LIFECYCLE");
    for (const time of [component.installedAt, component.removedAt])
      if (time.state === "present" && instant(time.value) > instant(g.evaluatedAt)) scopeCodes.push("STALE_INPUT");
  }
  if (m.scope.epoch.state !== "present") scopeCodes.push("UNAUTHORIZED_INPUT");
  if (m.scope.startedAt.state !== "present") scopeCodes.push("UNKNOWN_EPOCH_TIME");
  else if (instant(m.scope.startedAt.value) > instant(g.evaluatedAt)) scopeCodes.push("STALE_INPUT");
  if (m.effectiveAt.state !== "present") scopeCodes.push("UNKNOWN_SNAPSHOT_TIME");
  else if (instant(m.effectiveAt.value) > instant(g.evaluatedAt)) scopeCodes.push("STALE_INPUT");
  if (r.freshnessPolicy === "unsupported") scopeCodes.push("UNSUPPORTED_FRESHNESS_POLICY");
  for (const code of unique(scopeCodes)) reason("scope", code);
  const matching = r.bindings.filter((b) => b.domainId === r.domainId &&
    b.componentId === r.component?.instanceId && b.property === r.property);
  const relevant = new Set(matching.map((b) => b.nodeId));
  const ancestors = new Set<string>();
  const visit = (id: string) => { if (ancestors.has(id)) return; ancestors.add(id); for (const p of analysis.parents.get(id)!) visit(p); };
  for (const id of relevant) visit(id);
  const hasConflict = (n: CausalNode) => {
    const f = g.findings.find((f) => f.id === n.id), i = g.incidents.find((i) => i.originatingEvent === n.id);
    return n.conflict === "unresolved" || f?.conflict === "unresolved" || f?.uncertainty === "conflicted" ||
      i?.conflict === "unresolved" || i?.status === "disputed" ||
      g.conflicts.some((c) => c.subjectRef === n.id || c.competingRefs.includes(n.id)) ||
      g.edges.some((e) => e.to === n.id && e.relationship === "conflicting_causal_claim");
  };
  const sourceCodes = (n: CausalNode): string[] => {
    const codes: string[] = [];
    if (n.scope.motorcycleId !== m.motorcycle.id || m.scope.epoch.state !== "present" || n.scope.epoch !== m.scope.epoch.value)
      codes.push("UNAUTHORIZED_INPUT");
    if (!same(n.scope.configuration, m.configuration)) codes.push("CONFIGURATION_MISMATCH");
    if (hasConflict(n)) codes.push("CONFLICTING_INPUT");
    if (n.freshness === "stale") codes.push("STALE_INPUT");
    if (n.freshness === "unknown") codes.push("UNKNOWN_FRESHNESS");
    if (n.dependency === "unknown") codes.push("UNKNOWN_DEPENDENCE");
    if (n.dependency === "derived" || !n.source) codes.push("DERIVED_NOT_INDEPENDENT");
    if (!n.lineage.sourceIdentity || !n.lineage.claimIdentity) codes.push("UNKNOWN_LINEAGE");
    if (Object.values(n.times).some((t) => t !== null && instant(t) > instant(g.evaluatedAt))) codes.push("STALE_INPUT");
    if (!n.times.effectiveAt) codes.push("UNKNOWN_EFFECTIVE_TIME");
    if (m.scope.startedAt.state === "present" && n.times.effectiveAt &&
      instant(n.times.effectiveAt) < instant(m.scope.startedAt.value)) codes.push("UNAUTHORIZED_INPUT");
    if (n.source) {
      const expected = { components: "component_record", maintenance: "maintenance_record", evidence: "document_metadata",
        observations: "mileage_observation", history: "history_report" };
      const kinds = { components: "event", maintenance: "event", history: "event", evidence: "evidence", observations: "observation" };
      if (n.kind !== kinds[n.source.collection]) codes.push("UNSUPPORTED_SOURCE_KIND");
      if (n.source.sourceClass !== expected[n.source.collection]) codes.push("UNSUPPORTED_SOURCE");
      if (n.source.sourceClass === "ai_ocr_extraction") codes.push("UNAUTHORIZED_INPUT");
      const rows = m[n.source.collection].filter((row) => row.id === n.source!.recordId);
      if (!rows.length) codes.push("MISSING_INPUT");
      if (rows.length > 1) codes.push("CONFLICTING_INPUT");
      for (const row of rows) {
        if (n.source.collection === "components" && row.id !== r.component?.instanceId) codes.push("SUBJECT_MISMATCH");
        const provenance = cellCode(row.provenance); if (provenance) codes.push(provenance);
        if ("ownershipEpoch" in row && (row.ownershipEpoch.state !== "present" || !same(row.ownershipEpoch, m.scope.epoch)))
          codes.push("UNAUTHORIZED_INPUT");
        if (n.source.collection === "evidence" || n.source.collection === "history") codes.push("UNKNOWN_CAPTURED_EPOCH");
        if ("measurement" in row && row.measurement.states.conflicted) codes.push("CONFLICTING_INPUT");
        if ("eligibility" in row) {
          if (row.eligibility.states.unresolved_conflict) codes.push("CONFLICTING_INPUT");
          if (row.eligibility.states.contradictory_input) codes.push("CONTRADICTORY_INPUT");
          if (row.eligibility.states.unauthorized_input) codes.push("UNAUTHORIZED_INPUT");
        }
        for (const key of ["recordedAt", "effectiveAt", "completedAt", "createdAt"] as const)
          if (key in row) {
            const cell = (row as unknown as Record<string, { state: string; value: string }>)[key];
            if (cell.state !== "present") codes.push(`${cell.state.toUpperCase()}_TIME`);
            else if (instant(cell.value) > instant(g.evaluatedAt)) codes.push("STALE_INPUT");
          }
        if ("sourceVersion" in row && row.sourceVersion.state !== "present") codes.push("UNAVAILABLE_SOURCE_VERSION");
      }
    }
    return unique(codes);
  };
  // Only contradictions/conflicts propagate from extra representations to a
  // valid origin. Missing/derived/unknown aliases cannot lower its authority.
  // No representative is chosen to resolve an adverse assertion.
  const relevantAdverse = unique([...ancestors].flatMap((id) => sourceCodes(nodes.get(id)!))
    .filter((c) => ["CONFLICTING_INPUT", "CONTRADICTORY_INPUT"].includes(c)));
  const supportMemo = new Map<string, string[]>();
  const supportCodes = (n: CausalNode): string[] => {
    if (supportMemo.has(n.id)) return supportMemo.get(n.id)!;
    const codes = unique([...sourceCodes(n), ...[...analysis.parents.get(n.id)!].flatMap((id) => supportCodes(nodes.get(id)!))]);
    supportMemo.set(n.id, codes);
    return codes;
  };
  // Reuse D04 for the requested finding's dependency closure. The full graph is
  // still validated/evaluated above. Unrequested dependent representations do
  // not reverse-poison an origin; all relevant conflicts are retained separately.
  const scopedCausal = new Map<string, ReturnType<typeof evaluateCausalGraph>>();
  const scopedFinding = (id: string) => {
    if (!g.findings.some((f) => f.id === id)) return undefined;
    if (!scopedCausal.has(id)) {
      const keep = new Set<string>();
      const gather = (key: string) => { if (keep.has(key)) return; keep.add(key); for (const p of analysis.parents.get(key)!) gather(p); };
      gather(id);
      for (let pass = 0; pass <= g.nodes.length; pass++) {
        const before = keep.size;
        for (const f of g.findings.filter((f) => keep.has(f.id)))
          gather(g.incidents.find((i) => i.id === f.incidentId)!.originatingEvent);
        for (const c of g.conflicts) if ([c.subjectRef, ...c.competingRefs].some((key) => keep.has(key)))
          for (const key of [c.subjectRef, ...c.competingRefs]) gather(key);
        if (keep.size === before) break;
      }
      const findings = g.findings.filter((f) => keep.has(f.id));
      const scoped = { ...g, nodes: g.nodes.filter((n) => keep.has(n.id)), findings,
        edges: g.edges.filter((e) => keep.has(e.from) && keep.has(e.to)),
        conflicts: g.conflicts.filter((c) => keep.has(c.subjectRef)),
        incidents: g.incidents.filter((i) => findings.some((f) => f.incidentId === i.id)).map((i) => ({
          ...i, findingRefs: i.findingRefs.filter((key) => keep.has(key)),
          evidenceRefs: i.evidenceRefs.filter((key) => keep.has(key)), observationRefs: i.observationRefs.filter((key) => keep.has(key)),
        })),
      };
      scopedCausal.set(id, evaluateCausalGraph(input, scoped, registry));
    }
    return scopedCausal.get(id)!.findings.find((f) => f.findingId === id);
  };
  // Motorcycle-level disagreement has no automatic property/domain attribution.
  // The unchanged contribution evaluator still consumes the original flag.
  const facts: EligibilityInput[] = [];
  const requirements = r.requirements.filter((q) => q.necessity === "required");
  // The existing ontology permits metadata admission ONLY for evidence quality.
  // Additional caller requirements can restrict, never erase these prerequisites.
  const requiredRoles = ["scoped_source_metadata", "authority_limitations"];
  const missingRoles = requiredRoles.filter((role) => !requirements.some((q) => q.role === role));
  for (const role of missingRoles) reason("policy", `MISSING_ROLE:${role}`);
  const physicalPolicyMissing = definition.admissionRule !== "metadata_only";
  if (physicalPolicyMissing) reason("policy", "TARGET_POLICY_NOT_ESTABLISHED");
  const admitted = new Map<string, CausalNode>();
  const summaries = r.requirements.map((q) => {
    const codes = [...scopeCodes, ...relevantAdverse];
    if (q.status !== "available") codes.push(`${q.status.toUpperCase()}_INPUT`);
    const candidates = q.sourceRefs.filter((id) => relevant.has(id)).map((id) => nodes.get(id)!);
    const sourceCandidates = q.role === "causal_relevance" ? candidates.flatMap((n) => {
      const assessed = scopedFinding(n.id), finding = g.findings.find((f) => f.id === n.id);
      const binding = matching.find((b) => b.nodeId === n.id)!;
      if (["excluded", "contextual"].includes(binding.role) || assessed?.applicability !== "applicable" ||
        !assessed.targetIds.includes(r.targetId) || assessed.role === "excluded" ||
        !same(finding?.component, r.component) || finding?.domainId !== r.domainId) return [];
      const support = new Set<string>();
      const gather = (id: string) => { if (support.has(id)) return; support.add(id); for (const p of analysis.parents.get(id)!) gather(p); };
      gather(n.id);
      return [...support].map((id) => nodes.get(id)!).filter((s) => s.source !== null);
    }) : candidates;
    const usable = sourceCandidates.filter((n) => {
      if (q.role === "causal_relevance") return !supportCodes(n).length;
      const binding = matching.find((b) => b.nodeId === n.id)!;
      return !["excluded", "contextual", "derived_nonprimary"].includes(binding.role) &&
        !supportCodes(n).length && n.source !== null;
    });
    if (!candidates.length) codes.push("MISSING_INPUT");
    else if (!usable.length) codes.push(...candidates.flatMap(supportCodes), "INSUFFICIENT_INPUT");
    if (!metadataRoles.has(q.role)) {
      if (q.role === "causal_relevance") {
        if (!usable.length) codes.push("UNAVAILABLE_CAUSAL_RELEVANCE");
      } else if (q.role === "profile_semantics" || q.role === "validated_model")
        codes.push(`UNAVAILABLE_${q.role.toUpperCase()}`);
    }
    if (q.role === "authenticated_measurement") codes.push("DOCUMENT_NOT_MEASUREMENT");
    if (q.role === "installed_state") codes.push("CATALOG_NOT_INSTALLATION");
    if (q.role === "causal_proof") codes.push("REPAIR_NOT_CAUSAL_PROOF");
    if (q.role === "completion_rule") codes.push("MAINTENANCE_NOT_CONDITION");
    const uniqueCodes = unique(codes);
    for (const code of uniqueCodes) reason(q.key, code);
    for (const n of usable) if (q.necessity === "required" && !uniqueCodes.length)
      if (!admitted.has(`${n.source!.collection}/${n.source!.recordId}`))
        admitted.set(`${n.source!.collection}/${n.source!.recordId}`, n);
    if (q.necessity === "required") {
      const fact: EligibilityInput = {
        key: q.key, ...semantics,
        presence: uniqueCodes.includes("MISSING_INPUT") ? "missing" : uniqueCodes.includes("UNKNOWN_INPUT") ? "unknown" : "present",
        authorization: uniqueCodes.includes("UNAUTHORIZED_INPUT") ? "unauthorized" : "authorized",
        ownershipScope: "authorized",
        evidence: usable.map((n) => ({ identity: `${n.source!.collection}/${n.source!.recordId}`, authority: "established" as const })),
        sufficiency: uniqueCodes.length ? "insufficient" : "sufficient",
        freshness: uniqueCodes.includes("STALE_INPUT") ? "stale" : uniqueCodes.includes("UNSUPPORTED_FRESHNESS_POLICY") ? "unknown" : "current",
        assessedAsOf: g.evaluatedAt,
        coherence: uniqueCodes.includes("CONTRADICTORY_INPUT") ? "contradictory" : "coherent",
        coherenceBasis: "canonical_and_declared_metadata/1",
        conflict: uniqueCodes.includes("CONFLICTING_INPUT") ? "unresolved" : "none",
        conflictBasis: "existing_adjudication_and_d04/1",
      };
      facts.push(fact);
    }
    return { key: q.key, role: q.role, necessity: q.necessity, declaredStatus: q.status,
      sufficiency: uniqueCodes.length ? "insufficient_evidence" : "sufficient_evidence", reasons: uniqueCodes };
  });
  const policyKey = "d05:target_policy";
  const contractRequirements = [...requirements.map((q) => ({ key: q.key, ...semantics, freshnessRequirement: "required" as const })),
    { key: policyKey, ...semantics, freshnessRequirement: "not_required" as const }];
  facts.push({ key: policyKey, ...semantics, presence: "present", authorization: "authorized", ownershipScope: "authorized",
    evidence: [{ identity: definition.targetId, authority: physicalPolicyMissing ? "unknown" : "established" }],
    sufficiency: missingRoles.length || physicalPolicyMissing ? "insufficient" : "sufficient", freshness: "not_required",
    assessedAsOf: g.evaluatedAt, coherence: "coherent", coherenceBasis: "immutable_target_registry",
    conflict: "none", conflictBasis: "immutable_target_registry" });
  const eligibility = evaluateHealthEligibility({
    scope: "component", contract: { definition: "explicit_semantic_contract", reference: "health-eligibility-d05/1:metadata_only",
      requirements: contractRequirements },
    applicability: r.applicability === "applicable" && (scopeCodes.includes("CONFIGURATION_MISMATCH") || !r.domainId) ? "unknown" : r.applicability,
    configuration: scopeCodes.includes("UNSUPPORTED_CONFIGURATION") ? "unsupported" : scopeCodes.some((s) =>
      ["MISSING_INPUT", "UNKNOWN_INPUT", "UNAVAILABLE_INPUT", "NULL_INPUT", "UNSUPPORTED_INPUT"].includes(s)) ? "unknown" : "supported",
    component: scopeCodes.includes("UNSUPPORTED_COMPONENT") ? "unsupported" : "supported",
    configurationRevision: val(m.configuration.revision), mileageContext: "metadata_only_no_mileage_authority",
    calculationGeneration: serializeResearch(m.generation), asOf: g.evaluatedAt, inputs: facts,
  });
  // Consume contribution admission unchanged, with ORIGINAL canonical eligibility.
  // D05 metadata eligibility does not overwrite the canonical production gate.
  const declarations: ContributionDeclaration[] = [...admitted.values()].map((n, index): ContributionDeclaration => {
    const row = m[n.source!.collection].find((r) => r.id === n.source!.recordId)!;
    return { contributionId: `d05:${index}`, contributionVersion: "contribution/1", targetId: r.targetId,
      targetVersion: definition.targetVersion, domainId: r.domainId!, domainVersion: "domain/1",
      reviewFamilyId: r.component!.familyId, manifestIdentity: { hash: input.hash, manifestVersion: m.manifestVersion },
      generation: m.generation, context: { motorcycleId: m.motorcycle.id, configuration: m.configuration, scope: m.scope, effectiveAt: m.effectiveAt },
      source: n.source!, evidenceMeasurementState: { measurement: "measurement" in row ? row.measurement : "not_available",
        evidenceAuthority: "not_established" }, eligibilityDecision: "eligibility" in row ? row.eligibility : m.eligibility,
      lineage: n.lineage, role: "contextual", primaryAttribution: null, assertion: "recorded_metadata",
      declarationBasis: "TRUSTED_INTERNAL_REVIEW_ONLY_NOT_AUTHORITY" };
  }).sort((a, b) => serializeResearch(a.source).localeCompare(serializeResearch(b.source), "en"));
  const contribution = evaluateTargetContributions(input, {
    definitions: targetDefinitions, domains: domainDefinitions, semantics: contributionSemantics, contributions: declarations,
    dependencies: declarations.map((d) => ({ contributionId: d.contributionId, classification: "unknown", dependsOn: [] })),
  }, m.generation);
  return freezeResearch({
    schemaVersion: "health-eligibility-d05/1", requestHash, graphHash: causal.graphHash,
    targetId: r.targetId, domainId: r.domainId, property: r.property, eligibility, requirements: summaries,
    reasons: [...new Map(reasons.map((r) => [serializeResearch(r), r])).values()].sort((a, b) => serializeResearch(a).localeCompare(serializeResearch(b), "en")),
    contribution, causal, scopedCausal: [...scopedCausal].sort(([a], [b]) => a.localeCompare(b, "en"))
      .map(([findingId, assessment]) => ({ findingId, assessment })),
    independenceBenefit: false, physicalAuthority: "NOT_ESTABLISHED",
    physicalMeasurement: false, installed: false, causalProof: false, physicalValue: null,
    physicalCondition: "NOT_ESTABLISHED", overallPhysicalPolicy: "NOT_ESTABLISHED", productionEligibility: "NOT_ESTABLISHED",
  });
}