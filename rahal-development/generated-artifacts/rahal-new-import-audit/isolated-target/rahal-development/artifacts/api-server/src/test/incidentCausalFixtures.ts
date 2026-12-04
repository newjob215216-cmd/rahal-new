/** Deterministic synthetic STRUCTURAL graphs only; never production fixtures. */
import { canonicalizeHealthInputs, valueCell } from "../lib/canonicalHealthInputManifest";
import { syntheticManifestInput } from "./canonicalManifestFixture";
import { causalRulePin, type CausalGraph, type CausalRule } from "../lib/incidentCausalBoundary";
import { domainDefinitions, targetDefinitions } from "../lib/healthTargetDefinitions";

export function causalFixture(seed = 1) {
  const raw = syntheticManifestInput(seed);
  raw.configuration.revision = valueCell("1");
  raw.configuration.support = valueCell("supported");
  raw.configuration.engineSize = valueCell("SYNTHETIC_ENGINE_IDENTIFIER");
  raw.configuration.market = valueCell("SYNTHETIC_MARKET");
  raw.configuration.variant = valueCell("SYNTHETIC_VARIANT");
  raw.configuration.language = valueCell("SYNTHETIC_LANGUAGE");
  raw.components[0].state = valueCell("CURRENT");
  const input = canonicalizeHealthInputs(raw);
  const m = input.manifest, c = m.components[0];
  const scope = { motorcycleId: m.motorcycle.id, epoch: `SEMANTIC_TEST_ONLY:${seed}:epoch`, configuration: m.configuration };
  const component = { instanceId: c.id, typeId: `SEMANTIC_TEST_ONLY:${seed}:type`,
    profileId: `SEMANTIC_TEST_ONLY:${seed}:profile`, profileVersion: "1", slot: "test-slot",
    familyId: "review_family:brake_friction", lifecycle: "CURRENT" as const };
  const times = { eventAt: "2024-01-01T00:00:00Z", observedAt: null, evidenceCreatedAt: null,
    recordedAt: "2024-01-02T00:00:00Z", effectiveAt: "2024-01-01T00:00:00Z" };
  const source = { collection: "components" as const, recordId: c.id, sourceClass: "component_record" as const };
  const rule: CausalRule = {
    schemaVersion: "causal-rule/1", id: "review-rule:record-relevance", version: 1, family: "relevance",
    domainId: "brakes", familyId: component.familyId, configuration: m.configuration, lifecycle: ["CURRENT"],
    requiredKinds: ["event"], requiredEvidence: "record_reference", requiredAuthority: "metadata_only",
    prohibitedAssumptions: ["no_physical_promotion", "no_causal_promotion"], outputType: "target_relevance",
    targetIds: ["review_target:evidence_quality"], limitations: ["NOT_VALIDATED"], status: "internal_review", authority: "not_established",
  };
  const graph: CausalGraph = {
    schemaVersion: "causal-graph/1", manifestHash: input.hash, scope, evaluatedAt: "2024-02-01T00:00:00Z",
    incidents: [{
      schemaVersion: "incident/1", id: c.id, scope, component, domainId: "brakes", originatingEvent: c.id,
      observationRefs: [], evidenceRefs: [], findingRefs: [`${c.id}:finding`], times, status: "recorded",
      eventType: "inspection", source, authority: "not_established", conflict: "none_reported",
      derivation: "reported", applicability: "applicable",
    }],
    findings: [{
      schemaVersion: "finding/1", id: `${c.id}:finding`, incidentId: c.id, scope, component, type: "observation",
      domainId: "brakes", supportingRefs: [c.id], derivation: "reported", authority: "not_established",
      verification: "not_established", conflict: "none_reported", uncertainty: "unknown", rule: causalRulePin(rule),
      targetIds: rule.targetIds, role: "supporting", applicability: "applicable",
    }],
    nodes: [
      { id: c.id, kind: "event", scope, source, lineage: { sourceIdentity: c.id, claimIdentity: `${c.id}:claim` },
        dependency: "independent", dependsOn: [], authority: "not_established", conflict: "none_reported", times, freshness: "current" },
      { id: `${c.id}:finding`, kind: "finding", scope, source: null, lineage: { sourceIdentity: null, claimIdentity: null },
        dependency: "dependent", dependsOn: [c.id], authority: "not_established", conflict: "none_reported", times, freshness: "current" },
    ],
    edges: [{ from: c.id, to: `${c.id}:finding`, relationship: "source_claim" }],
    conflicts: [],
  };
  return JSON.parse(JSON.stringify({ input, graph, rule })) as { input: typeof input; graph: CausalGraph; rule: CausalRule };
}
/** Batches, not fixtures on disk; memory does not scale with total count. */
export function* causalBatches(count: number, seed = 20261002, batchSize = 32) {
  if (!Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(seed) || seed < 0 ||
    !Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 128) throw new Error("GENERATOR_BUDGET");
  let state = seed >>> 0;
  for (let offset = 0; offset < count; offset += batchSize) {
    const batch = [];
    for (let at = offset; at < Math.min(count, offset + batchSize); at++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const fixture = causalFixture(state);
      fixture.graph.incidents[0].eventType = (["maintenance", "repair", "replacement", "inspection", "failure"] as const)[state % 5];
      fixture.graph.edges[0].relationship = (["temporal_association", "source_claim", "observed_association", "causal_unknown"] as const)[state % 4];
      fixture.graph.nodes[1].dependency = (["dependent", "derived", "corroborating", "duplicate"] as const)[state % 4];
      const domain = domainDefinitions[state % domainDefinitions.length];
      fixture.rule.domainId = domain.domainId; fixture.rule.familyId = domain.includedComponentFamilies[0];
      fixture.rule.version = 1 + state % 3;
      fixture.rule.targetIds = [targetDefinitions[state % targetDefinitions.length].targetId];
      for (const row of [...fixture.graph.incidents, ...fixture.graph.findings]) {
        row.domainId = domain.domainId; row.component!.familyId = fixture.rule.familyId;
      }
      fixture.graph.findings[0].targetIds = fixture.rule.targetIds;
      fixture.graph.findings[0].rule = causalRulePin(fixture.rule);
      for (let alias = 0; alias < state % 4; alias++) {
        const copy = structuredClone(fixture.graph.nodes[0]);
        copy.id += `:alias:${alias}`; copy.dependency = "duplicate"; copy.dependsOn = [fixture.graph.nodes[0].id];
        fixture.graph.nodes.push(copy); fixture.graph.nodes[1].dependsOn.push(copy.id);
      }
      for (let depth = 0; depth < (state >>> 4) % 3; depth++) {
        fixture.graph.nodes.push({ ...structuredClone(fixture.graph.nodes[1]), id: `interpretation:${depth}`,
          kind: "derived_interpretation", dependency: "derived",
          dependsOn: [depth ? `interpretation:${depth - 1}` : fixture.graph.nodes[1].id] });
      }
      batch.push(fixture);
    }
    yield batch;
  }
}