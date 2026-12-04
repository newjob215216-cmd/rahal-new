/**
 * D04 INTERNAL structural interpretation, not a production truth or permission
 * constructor. Invoke only with an authorized canonical input. No persisted
 * incidents, public command, physical model, or historical re-evaluation.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { assertProfileData, assertCanonicalEnvelopeData, profileReference as ref, profileVersion } from "./componentProfilePrimitives";
import { serializeResearch, verifyCandidateInput, type CandidateInput } from "./candidateModelFramework";
import { freezeResearch } from "./candidateSemanticModels";
import { manifestInputSchema } from "./canonicalHealthInputManifest";
import { contributionDeclarationSchema } from "./healthTargetContributions";
import { dependencyClasses, domainDefinitions, targetDefinitions } from "./healthTargetDefinitions";

export const applicabilityStates = ["applicable", "not_applicable", "unknown_applicability", "unsupported",
  "insufficient_input", "conflicting_input", "unauthorized_input", "stale_input"] as const;
export const causalRelationships = ["temporal_association", "source_claim", "documented_cause", "observed_association",
  "derived_relation", "supported_causal_relation", "unsupported_causal_relation", "causal_unknown", "conflicting_causal_claim"] as const;
const timestamp = z.string().datetime({ offset: true });
const domain = ref.refine((s) => domainDefinitions.some((d) => d.domainId === s), "UNKNOWN_DOMAIN");
const target = ref.refine((s) => targetDefinitions.some((t) => t.targetId === s), "UNKNOWN_TARGET");
const family = ref.refine((s) => domainDefinitions.some((d) => d.includedComponentFamilies.includes(s)), "UNKNOWN_FAMILY");
const scopeSchema = z.object({
  motorcycleId: ref, epoch: ref.nullable(), configuration: manifestInputSchema.shape.configuration,
}).strict();
const componentSchema = z.object({
  instanceId: ref, typeId: ref, profileId: ref.nullable(), profileVersion: ref.nullable(),
  slot: ref, familyId: family, lifecycle: z.enum(["STAGED", "CURRENT", "REMOVED"]),
}).strict();
const authority = z.literal("not_established");
const conflict = z.enum(["none_reported", "unresolved"]);
const derivation = z.enum(["directly_observed", "documented", "measured", "reported", "inferred", "derived", "unresolved"]);
const times = z.object({
  eventAt: timestamp.nullable(), observedAt: timestamp.nullable(), evidenceCreatedAt: timestamp.nullable(),
  recordedAt: timestamp, effectiveAt: timestamp.nullable(),
}).strict();
const sourceSchema = contributionDeclarationSchema.shape.source;
const lineageSchema = contributionDeclarationSchema.shape.lineage;
const rulePinSchema = z.object({ id: ref, version: profileVersion, hash: z.string().regex(/^[a-f0-9]{64}$/) }).strict();

export const incidentSchema = z.object({
  schemaVersion: z.literal("incident/1"), id: ref, scope: scopeSchema,
  component: componentSchema.nullable(), domainId: domain.nullable(),
  originatingEvent: ref, observationRefs: z.array(ref).max(128), evidenceRefs: z.array(ref).max(128),
  findingRefs: z.array(ref).max(128), times, status: z.enum(["recorded", "disputed", "withdrawn"]),
  eventType: z.enum(["maintenance", "failure", "repair", "replacement", "inspection", "unresolved"]),
  source: sourceSchema, authority, conflict, derivation,
  applicability: z.enum(applicabilityStates),
}).strict();
export const findingSchema = z.object({
  schemaVersion: z.literal("finding/1"), id: ref, incidentId: ref, scope: scopeSchema,
  type: z.enum(["observation", "maintenance", "repair", "failure", "replacement", "safety", "unresolved"]),
  component: componentSchema.nullable(), domainId: domain.nullable(), supportingRefs: z.array(ref).max(128),
  derivation, authority, verification: z.literal("not_established"), conflict,
  uncertainty: z.enum(["unknown", "limited", "conflicted"]), rule: rulePinSchema,
  targetIds: z.array(target).max(10), role: contributionDeclarationSchema.shape.role,
  applicability: z.enum(applicabilityStates),
}).strict();
export const causalRuleSchema = z.object({
  schemaVersion: z.literal("causal-rule/1"), id: ref, version: profileVersion,
  family: z.enum(["relevance", "classification", "evidence_requirement"]),
  domainId: domain, familyId: family, configuration: manifestInputSchema.shape.configuration,
  lifecycle: z.array(z.enum(["STAGED", "CURRENT", "REMOVED"])).min(1).max(3),
  requiredKinds: z.array(z.enum(["event", "observation", "evidence", "measurement"])).min(1).max(4),
  requiredEvidence: z.enum(["record_reference", "authenticated_measurement"]),
  requiredAuthority: z.enum(["metadata_only", "physical_authority"]),
  prohibitedAssumptions: z.tuple([z.literal("no_physical_promotion"), z.literal("no_causal_promotion")]),
  outputType: z.enum(["target_relevance", "classification", "more_evidence_required"]),
  targetIds: z.array(target).min(1).max(10), limitations: z.array(ref).min(1).max(16),
  status: z.enum(["internal_review", "unsupported"]), authority,
}).strict();
const nodeSchema = z.object({
  id: ref, kind: z.enum(["event", "observation", "evidence", "measurement", "finding", "rule_result", "target_relevance", "derived_interpretation"]),
  scope: scopeSchema, source: sourceSchema.nullable(), lineage: lineageSchema,
  dependency: z.enum(dependencyClasses), dependsOn: z.array(ref).max(128), authority, conflict,
  times, freshness: z.enum(["current", "stale", "unknown"]),
}).strict();
const edgeSchema = z.object({ from: ref, to: ref, relationship: z.enum(causalRelationships) }).strict();
const conflictSchema = z.object({
  id: ref, subjectRef: ref, competingRefs: z.array(ref).min(2).max(128),
  authority, resolution: z.literal("unresolved"),
}).strict();
const graphSchema = z.object({
  schemaVersion: z.literal("causal-graph/1"), manifestHash: z.string().regex(/^sha256:canonical-health-input\/1:[a-f0-9]{64}$/),
  scope: scopeSchema, evaluatedAt: timestamp,
  incidents: z.array(incidentSchema).max(64), findings: z.array(findingSchema).max(128),
  nodes: z.array(nodeSchema).max(128), edges: z.array(edgeSchema).max(512),
  conflicts: z.array(conflictSchema).max(128),
}).strict();
export type CausalRule = z.infer<typeof causalRuleSchema>;
export type CausalGraph = z.infer<typeof graphSchema>;
export type CausalNode = z.infer<typeof nodeSchema>;
export type CausalFinding = z.infer<typeof findingSchema>;
export type Applicability = typeof applicabilityStates[number];
const same = (a: unknown, b: unknown) => serializeResearch(a) === serializeResearch(b);
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const sorted = <T extends { id: string }>(items: T[]) => items.sort((a, b) => a.id.localeCompare(b.id, "en"));
const unique = (items: string[]) => [...new Set(items)].sort();
function assertUnique(items: string[]) {
  if (new Set(items).size !== items.length) throw new Error("DUPLICATE_ID_OR_REFERENCE");
}
export function parseCausalRule(value: unknown): CausalRule {
  assertProfileData(value);
  const r = causalRuleSchema.parse(value);
  if (!domainDefinitions.find((d) => d.domainId === r.domainId)!.includedComponentFamilies.includes(r.familyId))
    throw new Error("FAMILY_DOMAIN_MISMATCH");
  for (const a of [r.targetIds, r.requiredKinds, r.lifecycle, r.limitations]) assertUnique(a);
  return freezeResearch(r);
}
export function causalRulePin(value: unknown) {
  const r = parseCausalRule(value);
  return { id: r.id, version: r.version, hash: hash(serializeResearch(r)) };
}
export function createCausalRuleRegistry(values: readonly unknown[]) {
  if (values.length > 128) throw new Error("RULE_BUDGET");
  const records = values.map((v) => { const rule = parseCausalRule(v); return { rule, pin: causalRulePin(rule) }; });
  assertUnique(records.map((r) => `${r.pin.id}/${r.pin.version}`));
  return Object.freeze({
    resolve(value: unknown): CausalRule | null {
      assertProfileData(value);
      const pin = rulePinSchema.parse(value);
      return records.find((r) => r.pin.id === pin.id && r.pin.version === pin.version && r.pin.hash === pin.hash)?.rule ?? null;
    },
  });
}
export type CausalRuleRegistry = ReturnType<typeof createCausalRuleRegistry>;
/** DFS memoization is bounded O(V+E); edges and explicit dependencies share one
 * cycle/depth check. No path enumeration or recursion over unchecked graphs. */
export function analyzeCausalDependencies(g: CausalGraph) {
  const nodes = new Map(g.nodes.map((n) => [n.id, n]));
  const parents = new Map(g.nodes.map((n) => [n.id, new Set(n.dependsOn)]));
  for (const e of g.edges) parents.get(e.to)!.add(e.from);
  const visiting = new Set<string>(), done = new Set<string>();
  const depth = new Map<string, number>(), roots = new Map<string, string[]>();
  function visit(id: string): void {
    if (visiting.has(id)) throw new Error("CAUSAL_DEPENDENCY_CYCLE");
    if (done.has(id)) return;
    visiting.add(id);
    let d = 1;
    const inherited: string[] = [];
    for (const parent of parents.get(id)!) {
      visit(parent); d = Math.max(d, 1 + depth.get(parent)!); inherited.push(...roots.get(parent)!);
    }
    if (d > 32) throw new Error("GRAPH_DEPTH_BUDGET");
    const n = nodes.get(id)!;
    const own = [n.source ? `row:${n.source.collection}/${n.source.recordId}` : null,
      n.lineage.sourceIdentity ? `source:${n.lineage.sourceIdentity}` : null,
      n.lineage.claimIdentity ? `claim:${n.lineage.claimIdentity}` : null].filter((s): s is string => s !== null);
    roots.set(id, unique([...own, ...inherited])); depth.set(id, d); visiting.delete(id); done.add(id);
  }
  for (const n of g.nodes) visit(n.id);
  // Union source/claim aliases transitively, including derived ancestor identity.
  const groups: string[][] = [];
  for (const n of g.nodes) {
    const matching = groups.filter((group) => group.some((id) => roots.get(id)!.some((r) => roots.get(n.id)!.includes(r))));
    const merged = unique([n.id, ...matching.flat()]);
    for (const group of matching) groups.splice(groups.indexOf(group), 1);
    groups.push(merged);
  }
  return { parents, roots, groups: groups.sort((a, b) => a[0].localeCompare(b[0], "en")) };
}
export function parseCausalGraph(value: unknown): CausalGraph {
  assertProfileData(value);
  const g = graphSchema.parse(value);
  assertUnique(g.nodes.map((n) => n.id)); assertUnique(g.incidents.map((n) => n.id));
  assertUnique(g.findings.map((n) => n.id)); assertUnique(g.edges.map(serializeResearch));
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  for (const n of g.nodes) {
    assertUnique(n.dependsOn);
    if (n.dependsOn.some((id) => !byId.has(id))) throw new Error("MISSING_DEPENDENCY");
    if (n.dependency === "independent" && n.dependsOn.length) throw new Error("DEPENDENT_NOT_INDEPENDENT");
    if (["derived", "dependent", "duplicate", "corroborating"].includes(n.dependency) && !n.dependsOn.length)
      throw new Error("MISSING_DEPENDENCY");
    const derivedKind = ["finding", "rule_result", "target_relevance", "derived_interpretation"].includes(n.kind);
    if (derivedKind && (n.source !== null || n.dependency === "independent")) throw new Error("DERIVED_NOT_EVIDENCE");
    if (!derivedKind && !n.source) throw new Error("MISSING_SOURCE");
  }
  for (const e of g.edges) {
    const from = byId.get(e.from), to = byId.get(e.to);
    if (!from || !to) throw new Error("MISSING_EDGE_NODE");
    if (!["finding", "target_relevance", "derived_interpretation"].includes(to.kind) ||
      !["event", "observation", "evidence", "measurement", "finding", "rule_result"].includes(from.kind))
      throw new Error("INVALID_EDGE_DIRECTION");
    if (e.relationship === "supported_causal_relation") throw new Error("CAUSAL_AUTHORITY_UNAVAILABLE");
    if (e.relationship === "documented_cause" && from.kind !== "evidence") throw new Error("DOCUMENT_REFERENCE_REQUIRED");
  }
  assertUnique(g.conflicts.map((c) => c.id));
  for (const c of g.conflicts) {
    assertUnique(c.competingRefs);
    if (![c.subjectRef, ...c.competingRefs].every((id) => byId.has(id))) throw new Error("MISSING_CONFLICT_REFERENCE");
  }
  for (const incident of g.incidents) {
    if (byId.get(incident.originatingEvent)?.kind !== "event") throw new Error("EVENT_REFERENCE_REQUIRED");
    if (!same(incident.source, byId.get(incident.originatingEvent)!.source)) throw new Error("INCIDENT_SOURCE_MISMATCH");
    for (const [refs, kind] of [[incident.observationRefs, "observation"], [incident.evidenceRefs, "evidence"]] as const) {
      assertUnique(refs);
      if (refs.some((id) => byId.get(id)?.kind !== kind)) throw new Error("TYPED_REFERENCE_REQUIRED");
    }
    assertUnique(incident.findingRefs);
    if (incident.findingRefs.some((id) => !g.findings.some((f) => f.id === id && f.incidentId === incident.id)))
      throw new Error("FINDING_REFERENCE_REQUIRED");
  }
  for (const f of g.findings) {
    const node = byId.get(f.id), incident = g.incidents.find((i) => i.id === f.incidentId);
    if (node?.kind !== "finding" || !incident?.findingRefs.includes(f.id)) throw new Error("FINDING_REFERENCE_REQUIRED");
    assertUnique(f.supportingRefs); assertUnique(f.targetIds);
    if (f.supportingRefs.some((id) => !byId.has(id) || !g.edges.some((e) => e.from === id && e.to === f.id)))
      throw new Error("SUPPORT_EDGE_REQUIRED");
    if (!same(f.scope, node.scope)) throw new Error("FINDING_NODE_SCOPE_MISMATCH");
  }
  analyzeCausalDependencies(g);
  return g;
}
export function canonicalCausalGraph(value: unknown) {
  const g = parseCausalGraph(value);
  sorted(g.nodes); sorted(g.findings); sorted(g.incidents); sorted(g.conflicts);
  for (const c of g.conflicts) c.competingRefs.sort();
  for (const n of g.nodes) n.dependsOn.sort();
  for (const f of g.findings) { f.supportingRefs.sort(); f.targetIds.sort(); }
  for (const i of g.incidents) { i.observationRefs.sort(); i.evidenceRefs.sort(); i.findingRefs.sort(); }
  g.edges.sort((a, b) => serializeResearch(a).localeCompare(serializeResearch(b), "en"));
  const serialization = serializeResearch(g);
  return freezeResearch({ graph: g, serialization, hash: hash(serialization) });
}
export function deserializeCausalGraph(text: string) {
  if (text.length > 262144) throw new Error("SERIALIZATION_BUDGET");
  const c = canonicalCausalGraph(JSON.parse(text));
  if (c.serialization !== text) throw new Error("NONCANONICAL_SERIALIZATION");
  return c.graph;
}
export function causalMeaning(relationship: typeof causalRelationships[number]) {
  return relationship === "supported_causal_relation" ? "requires_unavailable_authority" : "not_causal_proof";
}
export type FindingAssessment = {
  findingId: string; applicability: Applicability; decision: "STRUCTURAL_RELEVANCE" | "ABSTAIN";
  targetIds: string[]; role: CausalFinding["role"]; dependency: CausalNode["dependency"];
  sourceRoots: string[]; reasons: string[]; physicalValue: null; authority: "not_established";
  independenceBenefit: boolean; physicalMeasurement: boolean; installed: boolean;
};
/** This output is sensitive internal metadata, not an HTTP response. */
export function evaluateCausalGraph(input: CandidateInput, value: unknown, registry: CausalRuleRegistry) {
  const { graph: g, hash: graphHash } = canonicalCausalGraph(value);
  assertCanonicalEnvelopeData(input);
  if (verifyCandidateInput(input, input.manifest.generation)) throw new Error("INVALID_MANIFEST");
  if (g.manifestHash !== input.hash) throw new Error("MANIFEST_IDENTITY_MISMATCH");
  const m = input.manifest;
  const scope = { motorcycleId: m.motorcycle.id, epoch: m.scope.epoch.state === "present" ? m.scope.epoch.value : null,
    configuration: m.configuration };
  if (!same(g.scope, scope)) throw new Error("GRAPH_SCOPE_MISMATCH");
  const analysis = analyzeCausalDependencies(g), byId = new Map(g.nodes.map((n) => [n.id, n]));
  const sourceProblems = new Map<string, Applicability[]>();
  for (const n of g.nodes) {
    const problems: Applicability[] = [];
    if (n.scope.motorcycleId !== scope.motorcycleId || n.scope.epoch !== scope.epoch || !scope.epoch)
      problems.push("unauthorized_input");
    if (!same(n.scope.configuration, scope.configuration)) problems.push("not_applicable");
    if (n.conflict === "unresolved") problems.push("conflicting_input");
    const finding = g.findings.find((f) => f.id === n.id);
    const incident = finding ? g.incidents.find((i) => i.id === finding.incidentId) : undefined;
    if (finding?.conflict === "unresolved" || finding?.uncertainty === "conflicted" ||
      incident?.conflict === "unresolved" || incident?.status === "disputed" ||
      g.conflicts.some((c) => c.subjectRef === n.id || c.competingRefs.includes(n.id)) ||
      g.edges.some((e) => e.to === n.id && e.relationship === "conflicting_causal_claim"))
      problems.push("conflicting_input");
    if (finding && finding.applicability !== "applicable") problems.push(finding.applicability);
    if (incident && incident.applicability !== "applicable") problems.push(incident.applicability);
    if (n.freshness === "stale") problems.push("stale_input");
    if (n.freshness === "unknown") problems.push("unknown_applicability");
    if (n.dependency === "unknown" || n.source && (!n.lineage.sourceIdentity || !n.lineage.claimIdentity))
      problems.push("unknown_applicability");
    if (Date.parse(n.times.recordedAt) > Date.parse(g.evaluatedAt) ||
      [n.times.eventAt, n.times.observedAt, n.times.evidenceCreatedAt, n.times.effectiveAt]
        .some((t) => t !== null && Date.parse(t) > Date.parse(g.evaluatedAt))) problems.push("stale_input");
    if (n.source) {
      const rows = m[n.source.collection].filter((r) => r.id === n.source!.recordId);
      if (!rows.length) problems.push("insufficient_input");
      if (rows.length > 1) problems.push("conflicting_input");
      const classes = { components: "component_record", maintenance: "maintenance_record", evidence: "document_metadata",
        observations: "mileage_observation", history: "history_report" };
      if (n.source.sourceClass !== classes[n.source.collection]) problems.push("unsupported");
      if (n.source.sourceClass === "ai_ocr_extraction") problems.push("unauthorized_input");
      if (n.kind === "measurement") problems.push("unsupported");
      const kinds = { components: ["event"], maintenance: ["event"], history: ["event"],
        evidence: ["evidence"], observations: ["observation"] };
      if (!kinds[n.source.collection].includes(n.kind)) problems.push("unsupported");
      for (const row of rows) {
        if ("ownershipEpoch" in row && (row.ownershipEpoch.state !== "present" || row.ownershipEpoch.value !== scope.epoch))
          problems.push("unauthorized_input");
        if ("measurement" in row && row.measurement.states.conflicted) problems.push("conflicting_input");
        if ("eligibility" in row && row.eligibility.states.unresolved_conflict) problems.push("conflicting_input");
        // Canonical document/history identity lacks a captured ownership epoch.
        // A current authorized row is not proof of current-epoch observation.
        if (n.source.collection === "evidence" || n.source.collection === "history")
          problems.push("unknown_applicability");
      }
    }
    sourceProblems.set(n.id, problems);
  }
  // Propagation over both dependency edges and same-support groups until fixed
  // point. Finite state set × bounded nodes; no hidden transitive authority.
  for (let pass = 0; pass <= g.nodes.length; pass++) {
    let changed = false;
    for (const n of g.nodes) {
      const group = analysis.groups.find((ids) => ids.includes(n.id))!;
      const next = unique([...sourceProblems.get(n.id)!, ...[...analysis.parents.get(n.id)!, ...group]
        .flatMap((id) => sourceProblems.get(id)!)]) as Applicability[];
      if (next.length !== sourceProblems.get(n.id)!.length) changed = true;
      sourceProblems.set(n.id, next);
    }
    if (!changed) break;
  }
  const assessments: FindingAssessment[] = g.findings.map((f) => {
    const n = byId.get(f.id)!, incident = g.incidents.find((i) => i.id === f.incidentId)!;
    const rule = registry.resolve(f.rule), states = [...sourceProblems.get(f.id)!], reasons: string[] = [];
    if (!same(f.scope, scope) || !same(incident.scope, scope)) states.push("unauthorized_input");
    if (f.conflict === "unresolved" || incident.conflict === "unresolved" || f.uncertainty === "conflicted" ||
      incident.status === "disputed" || g.edges.some((e) => e.to === f.id && e.relationship === "conflicting_causal_claim"))
      states.push("conflicting_input");
    if (incident.status === "withdrawn") states.push("not_applicable");
    if (f.applicability !== "applicable") states.push(f.applicability);
    if (incident.applicability !== "applicable") states.push(incident.applicability);
    if (!rule || rule.status === "unsupported") states.push("unsupported");
    if (rule) {
      if (!same(rule.configuration, scope.configuration)) states.push("not_applicable");
      if ([scope.configuration.id, scope.configuration.revision, scope.configuration.manufacturer, scope.configuration.model,
        scope.configuration.modelYear, scope.configuration.engineSize, scope.configuration.market,
        scope.configuration.variant, scope.configuration.language, scope.configuration.support].some((cell) => cell.state !== "present"))
        states.push("unknown_applicability");
      if (scope.configuration.support.state === "present" && scope.configuration.support.value !== "supported")
        states.push("unsupported");
      if (!f.domainId || !f.component || !incident.domainId || !incident.component) states.push("unknown_applicability");
      else {
        if (rule.domainId !== f.domainId || rule.familyId !== f.component.familyId ||
          !same(incident.component, f.component) || incident.domainId !== f.domainId) states.push("not_applicable");
        if (!rule.lifecycle.includes(f.component.lifecycle)) states.push("not_applicable");
        const c = m.components.find((c) => c.id === f.component!.instanceId);
        const val = (cell: { state: string; value?: string }) => cell.state === "present" ? cell.value : null;
        if (!c || val(c.typeId) !== f.component.typeId || val(c.profileId) !== f.component.profileId ||
          val(c.immutableProfileVersion) !== f.component.profileVersion || val(c.slot) !== f.component.slot ||
          val(c.state) !== f.component.lifecycle || !same(c.configurationId, scope.configuration.id)) states.push("not_applicable");
      }
      const ancestors = new Set<string>();
      const gather = (id: string) => { if (ancestors.has(id)) return; ancestors.add(id); for (const p of analysis.parents.get(id)!) gather(p); };
      for (const id of f.supportingRefs) gather(id);
      if (rule.requiredKinds.some((kind) => ![...ancestors].some((id) => byId.get(id)!.kind === kind && byId.get(id)!.source)))
        states.push("insufficient_input");
      if (rule.requiredEvidence === "authenticated_measurement" || rule.requiredAuthority === "physical_authority") states.push("unsupported");
      if (f.targetIds.some((id) => !rule.targetIds.includes(id))) states.push("not_applicable");
      if (!f.supportingRefs.length) states.push("insufficient_input");
      if (f.derivation === "measured") states.push("unsupported");
      if (f.derivation === "directly_observed" && ![...ancestors].some((id) => byId.get(id)!.kind === "observation"))
        states.push("insufficient_input");
      if (f.derivation === "documented" && ![...ancestors].some((id) => byId.get(id)!.kind === "evidence"))
        states.push("insufficient_input");
    }
    // No same-source alias, unknown dependence, derivation or corroboration
    // earns independence. Existing architecture role vocabulary is preserved.
    let role = f.role;
    if (n.dependency === "derived" || f.derivation === "derived") role = "derived_nonprimary";
    else if (n.dependency === "duplicate") role = "duplicate";
    else if (["dependent", "corroborating"].includes(n.dependency)) role = "supporting";
    if (n.dependency === "unknown") { role = "contextual"; states.push("unknown_applicability"); }
    if (f.role === "duplicate") role = "duplicate";
    if (f.role === "derived_nonprimary") role = "derived_nonprimary";
    if (f.role === "excluded") role = "excluded";
    if (f.role === "contextual") role = "contextual";
    const priority: Applicability[] = ["unauthorized_input", "conflicting_input", "stale_input", "unsupported",
      "not_applicable", "insufficient_input", "unknown_applicability"];
    const applicability = priority.find((state) => states.includes(state)) ?? "applicable";
    reasons.push(...unique(states), "STRUCTURAL_ONLY_NOT_PHYSICAL", "CAUSAL_AUTHORITY_NOT_ESTABLISHED");
    if (incident.eventType === "repair") reasons.push("REPAIR_NOT_CAUSE");
    if (incident.eventType === "maintenance") reasons.push("MAINTENANCE_NOT_CONDITION");
    if (incident.eventType === "replacement") reasons.push("REPLACEMENT_NOT_FAILURE");
    return {
      findingId: f.id, applicability, decision: applicability === "applicable" ? "STRUCTURAL_RELEVANCE" : "ABSTAIN",
      targetIds: applicability === "applicable" ? [...f.targetIds] : [], role: applicability === "applicable" ? role : "excluded",
      dependency: n.dependency, sourceRoots: analysis.roots.get(f.id)!, reasons: unique(reasons), physicalValue: null,
      authority: "not_established", independenceBenefit: false, physicalMeasurement: false, installed: false,
    };
  });
  // Rule/subject blockers are discovered after raw support validation. They
  // must flow through dependent findings too, not just the original node flags.
  const blocked = new Map(g.nodes.map((n) => [n.id, new Set<Applicability>()]));
  for (const a of assessments) if (a.applicability !== "applicable") blocked.get(a.findingId)!.add(a.applicability);
  for (let pass = 0; pass <= g.nodes.length; pass++) {
    let changed = false;
    for (const n of g.nodes) {
      const own = blocked.get(n.id)!;
      const related = [...analysis.parents.get(n.id)!, ...analysis.groups.find((ids) => ids.includes(n.id))!];
      for (const id of related) for (const state of blocked.get(id)!) if (!own.has(state)) { own.add(state); changed = true; }
    }
    if (!changed) break;
  }
  for (const a of assessments) {
    const blockers = blocked.get(a.findingId)!;
    if (!blockers.size) continue;
    const priority: Applicability[] = ["unauthorized_input", "conflicting_input", "stale_input", "unsupported",
      "not_applicable", "insufficient_input", "unknown_applicability"];
    a.applicability = priority.find((state) => blockers.has(state))!;
    a.decision = "ABSTAIN"; a.targetIds = []; a.role = "excluded";
    a.reasons = unique([...a.reasons, ...blockers]);
  }
  return freezeResearch({ schemaVersion: "causal-assessment/1", graphHash, findings: assessments,
    physicalCondition: "NOT_ESTABLISHED", safety: "NOT_ESTABLISHED", productionEligibility: "NOT_ESTABLISHED" });
}