/** Synthetic structure only; controlled generator and D04 foundation reused. */
import { causalFixture } from "./incidentCausalFixtures";
import { controlledGeneratedCases } from "./controlledVerificationRegistry";
import { canonicalizeHealthInputs, type ManifestInput } from "../lib/canonicalHealthInputManifest";
import { causalRulePin, createCausalRuleRegistry } from "../lib/incidentCausalBoundary";
import { evaluateSparseEligibility, type SparseEligibilityRequest } from "../lib/sparseEvidenceEligibility";
import { domainDefinitions } from "../lib/healthTargetDefinitions";

export function sparseFixture(seed = 1) {
  const f = causalFixture(seed);
  const request: SparseEligibilityRequest = {
    schemaVersion: "health-eligibility-d05/1", manifestHash: f.input.hash,
    targetId: "review_target:evidence_quality", domainId: "brakes", property: "recorded_component_metadata",
    component: structuredClone(f.graph.findings[0].component), configuration: structuredClone(f.input.manifest.configuration),
    applicability: "applicable", freshnessPolicy: "snapshot_metadata",
    requirements: ["scoped_source_metadata", "authority_limitations"].map((role, index) => ({
      key: `required:${index}`, role: role as "scoped_source_metadata" | "authority_limitations", necessity: "required",
      status: "available", sourceRefs: [f.graph.nodes[0].id],
    })),
    bindings: [{ nodeId: f.graph.nodes[0].id, domainId: "brakes", componentId: f.input.manifest.components[0].id,
      property: "recorded_component_metadata", role: "supporting" }],
  };
  return { ...f, request };
}
export type SparseFixture = ReturnType<typeof sparseFixture>;
export function assessSparse(f: SparseFixture) {
  return evaluateSparseEligibility(f.input, f.request, f.graph, createCausalRuleRegistry([f.rule]));
}
export function reviseSparse(f: SparseFixture, change: (raw: ManifestInput) => void) {
  const { manifestVersion: _a, normalization: _b, replay: _c, ...raw } = structuredClone(f.input.manifest);
  change(raw);
  f.input = canonicalizeHealthInputs(raw);
  f.graph.manifestHash = f.input.hash; f.request.manifestHash = f.input.hash;
  f.request.configuration = structuredClone(f.input.manifest.configuration);
  for (const scope of [f.graph.scope, ...f.graph.nodes.map((n) => n.scope),
    ...f.graph.incidents.map((i) => i.scope), ...f.graph.findings.map((n) => n.scope)])
    scope.configuration = structuredClone(f.input.manifest.configuration);
  f.rule.configuration = structuredClone(f.input.manifest.configuration);
  f.graph.findings[0].rule = causalRulePin(f.rule);
}
export function addSparseAlias(f: SparseFixture, dependency: "duplicate" | "derived" | "unknown" | "independent" = "duplicate", relevant = true) {
  const node = structuredClone(f.graph.nodes[0]);
  node.id += `:alias:${f.graph.nodes.length}`;
  node.dependency = dependency;
  node.dependsOn = dependency === "independent" || dependency === "unknown" ? [] : [f.graph.nodes[0].id];
  if (dependency === "derived") { node.kind = "derived_interpretation"; node.source = null; }
  f.graph.nodes.push(node);
  f.request.bindings.push({ ...f.request.bindings[0], nodeId: node.id,
    property: relevant ? f.request.property : "other_property" });
  if (relevant) for (const q of f.request.requirements) q.sourceRefs.push(node.id);
  return node;
}
/** Real canonical source shapes, not source labels on a component row. */
export function useSparseSource(f: SparseFixture, collection: "maintenance" | "history" | "evidence" | "observations") {
  const id = `${f.graph.nodes[0].id}:${collection}`;
  reviseSparse(f, (raw) => {
    const cell = <T>(value: T) => ({ state: "present" as const, value });
    const semantic = { measurement: structuredClone(raw.components[0].measurement), eligibility: structuredClone(raw.components[0].eligibility) };
    if (collection === "maintenance") raw.maintenance.push({
      id, ruleId: cell("synthetic-obligation"), scheduleId: cell("synthetic-schedule"), completedMileage: cell("0"),
      completedAt: cell("2024-01-01T00:00:00Z"), verification: cell("owner_recorded"), provenance: cell("OWNER_REPORTED"),
      evidenceTier: cell("SELF_REPORTED"), ownershipEpoch: structuredClone(raw.scope.epoch), sourceVersion: cell("1"),
      privateWork: { state: "unavailable", reason: "privacy_excluded" }, ...semantic,
    });
    if (collection === "history") raw.history.push({
      id, eventType: cell("INCIDENT"), effectiveAt: cell("2024-01-01T00:00:00Z"), mileage: cell("0"),
      provenance: cell("OWNER_REPORTED"), revision: cell("1"), details: { state: "unavailable", reason: "privacy_excluded" },
    });
    if (collection === "evidence") raw.evidence.push({
      id, kind: "document", provenance: cell("DOCUMENT_PROVIDED"), createdAt: cell("2024-01-01T00:00:00Z"),
      availability: "authorized_row_only", authority: "not_established", contents: { state: "unavailable", reason: "privacy_excluded" },
    });
    if (collection === "observations") raw.observations.push({
      id, kind: "mileage_event", value: cell("100"), previousValue: cell("0"), source: cell("MANUAL_ENTRY"),
      provenance: cell("OWNER_REPORTED"), recordedAt: cell("2024-01-02T00:00:00Z"), effectiveAt: cell("2024-01-01T00:00:00Z"),
      ownershipEpoch: structuredClone(raw.scope.epoch), evidenceId: { state: "missing" }, ...semantic,
    });
  });
  const sourceClass = { maintenance: "maintenance_record", history: "history_report", evidence: "document_metadata",
    observations: "mileage_observation" } as const;
  const source = { collection, recordId: id, sourceClass: sourceClass[collection] };
  if (collection === "maintenance" || collection === "history") {
    f.graph.nodes[0].source = source; f.graph.incidents[0].source = source;
  } else {
    const node = structuredClone(f.graph.nodes[0]); node.id = id; node.source = source;
    node.kind = collection === "evidence" ? "evidence" : "observation";
    node.lineage = { sourceIdentity: id, claimIdentity: `${id}:claim` };
    f.graph.nodes.push(node);
    f.graph.edges.push({ from: id, to: f.graph.findings[0].id, relationship: "source_claim" });
    f.graph.nodes[1].dependsOn.push(id); f.graph.findings[0].supportingRefs.push(id);
    if (collection === "evidence") f.graph.incidents[0].evidenceRefs.push(id);
    else f.graph.incidents[0].observationRefs.push(id);
    f.request.bindings[0].nodeId = id;
    for (const q of f.request.requirements) q.sourceRefs = [id];
  }
}
export function* sparseCases(count: number, seed = 20261005) {
  for (const entry of controlledGeneratedCases(seed, count)) {
    const f = sparseFixture(entry.token);
    const domain = domainDefinitions[entry.token % domainDefinitions.length];
    f.rule.domainId = domain.domainId; f.rule.familyId = domain.includedComponentFamilies[0];
    f.request.domainId = domain.domainId; f.request.component!.familyId = f.rule.familyId;
    for (const row of [...f.graph.incidents, ...f.graph.findings]) {
      row.domainId = domain.domainId; row.component!.familyId = f.rule.familyId;
    }
    f.request.bindings[0].domainId = domain.domainId;
    f.graph.findings[0].rule = causalRulePin(f.rule);
    for (let n = 0; n < entry.token % 4; n++) addSparseAlias(f, (["duplicate", "derived", "unknown"] as const)[n]);
    yield { ordinal: entry.ordinal, fixture: f };
  }
}