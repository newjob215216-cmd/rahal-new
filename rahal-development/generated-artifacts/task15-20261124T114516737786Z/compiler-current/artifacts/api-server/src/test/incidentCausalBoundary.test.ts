import { describe, expect, it } from "vitest";
import {
  analyzeCausalDependencies, applicabilityStates, canonicalCausalGraph, causalMeaning, causalRelationships,
  causalRulePin, createCausalRuleRegistry, deserializeCausalGraph, evaluateCausalGraph,
  incidentSchema, findingSchema, parseCausalGraph, parseCausalRule,
} from "../lib/incidentCausalBoundary";
import { causalBatches, causalFixture } from "./incidentCausalFixtures";
import { canonicalizeHealthInputs } from "../lib/canonicalHealthInputManifest";
import { serializeResearch } from "../lib/candidateModelFramework";
import { targetDefinitions } from "../lib/healthTargetDefinitions";

type Fixture = ReturnType<typeof causalFixture>;
const evaluate = (f: Fixture) => evaluateCausalGraph(f.input, f.graph, createCausalRuleRegistry([f.rule]));
const first = (f: Fixture) => evaluate(f).findings[0];
const mutate = (fn: (f: Fixture) => void) => { const f = causalFixture(); fn(f); return f; };
const rejected = (fn: (f: Fixture) => void) => expect(() => parseCausalGraph(mutate(fn).graph)).toThrow();

describe("D04 required contract categories (48–50 have dedicated suites)", () => {
  it("01 incident schema validation", () => {
    expect(incidentSchema.parse(causalFixture().graph.incidents[0]).schemaVersion).toBe("incident/1");
    rejected((f) => { (f.graph.incidents[0] as any).verified = true; });
    rejected((f) => { (f.graph.incidents[0] as any).id = null; });
  });
  it("02 finding schema validation", () => {
    expect(findingSchema.parse(causalFixture().graph.findings[0]).authority).toBe("not_established");
    rejected((f) => { (f.graph.findings[0] as any).physicalValue = 72; });
  });
  it("03 rule schema validation", () => {
    expect(parseCausalRule(causalFixture().rule).outputType).toBe("target_relevance");
    expect(() => parseCausalRule({ ...causalFixture().rule, coefficient: "1" })).toThrow();
  });
  it("04 version validation", () => {
    for (const v of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, null, "latest"])
      expect(() => parseCausalRule({ ...causalFixture().rule, version: v })).toThrow();
    rejected((f) => { (f.graph as any).schemaVersion = "causal-graph/2"; });
  });
  it("05 all eight applicability states have distinct functional outcomes", () => {
    for (const state of applicabilityStates) {
      const f = mutate((f) => { f.graph.findings[0].applicability = state; });
      expect(first(f).applicability).toBe(state);
      expect(first(f).decision).toBe(state === "applicable" ? "STRUCTURAL_RELEVANCE" : "ABSTAIN");
    }
  });
  it("06 unknown applicability is neither yes nor no", () => {
    expect(first(mutate((f) => { f.graph.findings[0].domainId = null; }))).toMatchObject({
      applicability: "unknown_applicability", decision: "ABSTAIN", targetIds: [],
    });
  });
  it("07 exact configuration applicability without fallback", () => {
    expect(first(causalFixture()).applicability).toBe("applicable");
    const f = mutate((f) => { f.rule.configuration.market = { state: "present", value: "OTHER" }; });
    f.graph.findings[0].rule = causalRulePin(f.rule);
    expect(first(f).applicability).toBe("not_applicable");
  });
  it("08 component applicability uses instance/type/profile/slot pins", () => {
    for (const field of ["instanceId", "typeId", "profileId", "profileVersion", "slot"] as const) {
      const f = mutate((f) => { f.graph.findings[0].component![field] = "other"; });
      expect(first(f).applicability).toBe("not_applicable");
    }
  });
  it("09 domain mapping requires declared supported family, not keywords", () => {
    expect(() => parseCausalRule({ ...causalFixture().rule, domainId: "fluids" })).toThrow("FAMILY_DOMAIN_MISMATCH");
    rejected((f) => { f.graph.findings[0].domainId = "brake noise keywords"; });
  });
  it("10 event is not a finding", () => {
    rejected((f) => { f.graph.incidents[0].originatingEvent = f.graph.findings[0].id; });
  });
  it("11 evidence is not a finding", () => {
    rejected((f) => { f.graph.incidents[0].evidenceRefs = [f.graph.findings[0].id]; });
    rejected((f) => { f.graph.nodes[1].source = f.graph.nodes[0].source; });
  });
  it("12 measurement is not a finding and rules cannot create measurements", () => {
    const f = mutate((f) => { f.graph.nodes[0].kind = "measurement"; });
    expect(() => evaluate(f)).toThrow("EVENT_REFERENCE_REQUIRED");
    expect(first(causalFixture()).physicalMeasurement).toBe(false);
    expect(() => parseCausalRule({ ...f.rule, outputType: "measurement" })).toThrow();
    expect(first(mutate((f) => { f.graph.findings[0].derivation = "measured"; })).applicability).toBe("unsupported");
  });
  it("13 causal relationship typing is explicit", () => {
    for (const relationship of causalRelationships) {
      const f = mutate((f) => { f.graph.edges[0].relationship = relationship; });
      if (["supported_causal_relation", "documented_cause"].includes(relationship)) expect(() => parseCausalGraph(f.graph)).toThrow();
      else expect(parseCausalGraph(f.graph).edges[0].relationship).toBe(relationship);
    }
    rejected((f) => { (f.graph.edges[0] as any).relationship = "relatedTo"; });
  });
  it("14 temporal versus causal distinction survives changed event times", () => {
    const f = mutate((f) => { f.graph.edges[0].relationship = "temporal_association"; });
    expect(causalMeaning("temporal_association")).toBe("not_causal_proof");
    const before = first(f);
    f.graph.nodes[0].times.eventAt = "2023-01-01T00:00:00Z";
    expect(first(f)).toEqual(before);
  });
  it("15 causal graph cycles reject", () => {
    rejected((f) => { f.graph.edges.push({ from: f.graph.nodes[1].id, to: f.graph.nodes[1].id, relationship: "derived_relation" }); });
  });
  it("16 dependency cycles reject", () => {
    rejected((f) => { f.graph.nodes[0].dependency = "dependent"; f.graph.nodes[0].dependsOn = [f.graph.nodes[1].id]; });
  });
  it("17 derived findings never independent", () => {
    const f = mutate((f) => { f.graph.nodes[1].dependency = "derived"; });
    expect(first(f)).toMatchObject({ role: "derived_nonprimary", independenceBenefit: false });
    rejected((f) => { f.graph.nodes[1].dependency = "independent"; f.graph.nodes[1].dependsOn = []; });
  });
  it("18 dependent findings retain ancestor lineage", () => {
    const f = causalFixture();
    expect(first(f).sourceRoots).toContain(`claim:${f.graph.nodes[0].lineage.claimIdentity}`);
    expect(first(f)).toMatchObject({ role: "supporting", dependency: "dependent", independenceBenefit: false });
  });
  it("19 corroboration is supporting not independent authority", () => {
    const f = mutate((f) => { f.graph.nodes[1].dependency = "corroborating"; });
    expect(first(f)).toMatchObject({ role: "supporting", dependency: "corroborating", independenceBenefit: false });
  });
  it("20 duplicate evidence retains same underlying support", () => {
    const f = causalFixture();
    const duplicate = structuredClone(f.graph.nodes[0]);
    duplicate.id += ":copy"; duplicate.dependency = "duplicate"; duplicate.dependsOn = [f.graph.nodes[0].id];
    f.graph.nodes.push(duplicate);
    f.graph.nodes[1].dependsOn.push(duplicate.id);
    expect(analyzeCausalDependencies(parseCausalGraph(f.graph)).groups).toHaveLength(1);
    expect(first(f).sourceRoots).toEqual(first(causalFixture()).sourceRoots);
    f.graph.nodes[1].dependency = "duplicate";
    expect(first(f).role).toBe("duplicate");
  });
  it("21 unknown dependence cannot create independence", () => {
    expect(first(mutate((f) => { f.graph.nodes[1].dependency = "unknown"; }))).toMatchObject({
      decision: "ABSTAIN", applicability: "unknown_applicability", independenceBenefit: false,
    });
  });
  it("22 conflicting claims block all transitive same-source aliases", () => {
    const f = mutate((f) => { f.graph.nodes[0].conflict = "unresolved"; });
    expect(first(f).applicability).toBe("conflicting_input");
    expect(first(mutate((f) => { f.graph.edges[0].relationship = "conflicting_causal_claim"; })).decision).toBe("ABSTAIN");
    const explicit = causalFixture(), competing = structuredClone(explicit.graph.nodes[0]);
    competing.id += ":competing"; competing.lineage.claimIdentity += ":competing";
    explicit.graph.nodes.push(competing);
    explicit.graph.conflicts.push({ id: "conflict:1", subjectRef: explicit.graph.findings[0].id,
      competingRefs: [explicit.graph.nodes[0].id, competing.id], resolution: "unresolved", authority: "not_established" });
    expect(first(explicit).applicability).toBe("conflicting_input");
    expect(() => parseCausalGraph({ ...explicit.graph, conflicts: [{ ...explicit.graph.conflicts[0], resolution: "owner_wins" }] })).toThrow();
  });
  it("23 maintenance remains separate from physical condition", () => {
    const f = mutate((f) => { f.graph.incidents[0].eventType = "maintenance"; f.graph.findings[0].type = "maintenance"; });
    expect(evaluate(f).physicalCondition).toBe("NOT_ESTABLISHED");
    expect(first(f).reasons).toContain("MAINTENANCE_NOT_CONDITION");
    expect(first(f).physicalValue).toBeNull();
  });
  it("24 repair and failure do not prove causes", () => {
    for (const eventType of ["repair", "failure"] as const) {
      const f = mutate((f) => { f.graph.incidents[0].eventType = eventType; });
      expect(first(f).reasons).toContain("CAUSAL_AUTHORITY_NOT_ESTABLISHED");
      if (eventType === "repair") expect(first(f).reasons).toContain("REPAIR_NOT_CAUSE");
    }
  });
  it("25 replacement does not prove failure", () => {
    expect(first(mutate((f) => { f.graph.incidents[0].eventType = "replacement"; })).reasons).toContain("REPLACEMENT_NOT_FAILURE");
  });
  it("26 safety finding is not numeric and absence never means safe", () => {
    const f = mutate((f) => { f.graph.findings[0].type = "safety"; });
    expect(evaluate(f).safety).toBe("NOT_ESTABLISHED");
    expect(first(f).physicalValue).toBeNull();
  });
  it("27 all ten existing targets can be relevant without values", () => {
    for (const target of targetDefinitions) {
      const f = causalFixture(); f.rule.targetIds = [target.targetId];
      f.graph.findings[0].rule = causalRulePin(f.rule); f.graph.findings[0].targetIds = [target.targetId];
      expect(first(f)).toMatchObject({ targetIds: [target.targetId], physicalValue: null, authority: "not_established" });
    }
  });
  it("28 contribution role is never ignored", () => {
    for (const role of ["excluded", "contextual", "duplicate", "derived_nonprimary"] as const)
      expect(first(mutate((f) => { f.graph.findings[0].role = role; })).role).toBe(role);
  });
  it("29 source/claim transitive double-count conservation", () => {
    const f = causalFixture();
    const second = structuredClone(f.graph.nodes[1]); second.id += ":derived";
    second.kind = "derived_interpretation"; second.dependency = "derived"; second.dependsOn = [f.graph.nodes[1].id];
    f.graph.nodes.push(second);
    const a = analyzeCausalDependencies(parseCausalGraph(f.graph));
    expect(a.groups).toHaveLength(1);
    expect(a.roots.get(second.id)).toEqual(a.roots.get(f.graph.nodes[0].id));
  });
  it("30 AI promotion rejected, not silently stripped", () => {
    expect(first(mutate((f) => {
      f.graph.nodes[0].source!.sourceClass = "ai_ocr_extraction"; f.graph.incidents[0].source.sourceClass = "ai_ocr_extraction";
    })).applicability).toBe("unauthorized_input");
    rejected((f) => { (f.graph.nodes[0] as any).authenticated = true; });
  });
  it("31 all forged authority keys rejected in incident, finding, rule, node", () => {
    for (const key of ["verified", "authoritative", "causal", "manufacturer_verified", "measurement_authority",
      "installed", "authenticated", "health_usable", "primary", "independent"]) {
      for (const value of [true, false, null]) {
        for (const collection of ["nodes", "incidents", "findings"] as const)
          rejected((f) => { (f.graph[collection][0] as any)[key] = value; });
        expect(() => parseCausalRule({ ...causalFixture().rule, [key]: value })).toThrow();
      }
    }
    expect(first(causalFixture()).authority).toBe("not_established");
    expect(first(causalFixture()).installed).toBe(false);
  });
  it("32 configuration mismatch cannot fallback", () => {
    const f = causalFixture(); f.rule.configuration.id = { state: "present", value: "other" };
    f.graph.findings[0].rule = causalRulePin(f.rule);
    expect(first(f).applicability).toBe("not_applicable");
  });
  it("33 component mismatch cannot infer vague identity", () => {
    expect(first(mutate((f) => { f.graph.findings[0].component!.instanceId = "owner-says-brakes"; })).applicability).toBe("not_applicable");
  });
  it("34 lifecycle mismatch cannot promote installation", () => {
    const f = causalFixture(); f.rule.lifecycle = ["REMOVED"]; f.graph.findings[0].rule = causalRulePin(f.rule);
    expect(first(f).applicability).toBe("not_applicable");
    expect(first(f).installed).toBe(false);
  });
  it("35 ownership epoch and motorcycle isolation", () => {
    for (const field of ["epoch", "motorcycleId"] as const) {
      const f = mutate((f) => { f.graph.nodes[0].scope = { ...f.graph.nodes[0].scope, [field]: "other" }; });
      expect(first(f).applicability).toBe("unauthorized_input");
    }
    expect(() => evaluate(mutate((f) => { f.graph.scope.epoch = "old"; }))).toThrow("GRAPH_SCOPE_MISMATCH");
  });
  it("36 historical rule content/version cannot be replaced by latest", () => {
    const f = causalFixture(), v2 = structuredClone(f.rule); v2.version = 2; v2.status = "unsupported";
    const registry = createCausalRuleRegistry([f.rule, v2]);
    const before = evaluateCausalGraph(f.input, f.graph, registry);
    f.rule.status = "unsupported";
    expect(evaluateCausalGraph(f.input, f.graph, registry)).toEqual(before);
    expect(registry.resolve({ ...f.graph.findings[0].rule, version: 2 })).toBeNull();
    expect(() => createCausalRuleRegistry([v2, v2])).toThrow();
    f.graph.findings[0].rule = causalRulePin(v2);
    expect(evaluateCausalGraph(f.input, f.graph, registry).findings[0].applicability).toBe("unsupported");
  });
  it("37 late evidence preserves event time and cannot affect past evaluation", () => {
    const f = causalFixture(); f.graph.nodes[0].times.evidenceCreatedAt = "2024-03-01T00:00:00Z";
    expect(first(f).applicability).toBe("stale_input");
    expect(f.graph.nodes[0].times.eventAt).toBe("2024-01-01T00:00:00Z");
    f.graph.evaluatedAt = "2024-04-01T00:00:00Z";
    expect(first(f).applicability).toBe("applicable");
  });
  it("38 out-of-order independent inputs retain interpretation", () => {
    const f = causalFixture(), before = evaluate(f);
    f.graph.nodes.reverse(); f.graph.edges.reverse();
    expect(evaluate(f)).toEqual(before);
  });
  it("39 missing input does not increase authority", () => {
    const f = causalFixture(); f.graph.findings[0].supportingRefs = [];
    expect(first(f)).toMatchObject({ applicability: "insufficient_input", authority: "not_established", physicalValue: null });
    f.graph.findings[0].supportingRefs = [f.graph.nodes[0].id];
    f.rule.requiredKinds.push("evidence"); f.graph.findings[0].rule = causalRulePin(f.rule);
    expect(first(f).applicability).toBe("insufficient_input");
  });
  it("40 unsupported input and physical authority rules abstain", () => {
    for (const field of ["status", "requiredAuthority", "requiredEvidence"] as const) {
      const f = causalFixture();
      if (field === "status") f.rule.status = "unsupported";
      if (field === "requiredAuthority") f.rule.requiredAuthority = "physical_authority";
      if (field === "requiredEvidence") f.rule.requiredEvidence = "authenticated_measurement";
      f.graph.findings[0].rule = causalRulePin(f.rule);
      expect(first(f).applicability).toBe("unsupported");
    }
  });
  it("41 unauthorized input cannot bind absent manifest record", () => {
    const f = causalFixture(); f.graph.nodes[0].source!.recordId = "foreign";
    f.graph.incidents[0].source.recordId = "foreign";
    expect(first(f).applicability).toBe("insufficient_input");
    f.graph.manifestHash = `sha256:canonical-health-input/1:${"0".repeat(64)}`;
    expect(() => evaluate(f)).toThrow("MANIFEST_IDENTITY_MISMATCH");
  });
  it("42 stale input cannot apply", () => {
    expect(first(mutate((f) => { f.graph.nodes[0].freshness = "stale"; })).applicability).toBe("stale_input");
  });
  it("43 deterministic serialization roundtrips strictly", () => {
    const c = canonicalCausalGraph(causalFixture().graph);
    expect(canonicalCausalGraph(deserializeCausalGraph(c.serialization))).toEqual(c);
    expect(() => deserializeCausalGraph(c.serialization.replace('"schemaVersion":"causal-graph/1"', '"schemaVersion":"causal-graph/1","schemaVersion":"causal-graph/1"'))).toThrow();
  });
  it("44 canonical identity is order-invariant but time- and version-sensitive", () => {
    const f = causalFixture(), c = canonicalCausalGraph(f.graph);
    f.graph.nodes.reverse(); expect(canonicalCausalGraph(f.graph).hash).toBe(c.hash);
    f.graph.incidents[0].times.eventAt = "2023-01-01T00:00:00Z";
    expect(canonicalCausalGraph(f.graph).hash).not.toBe(c.hash);
  });
  it("45 deterministic bounded property generator, 256 accepted graphs and adverse transformations", () => {
    let count = 0;
    for (const batch of causalBatches(256)) for (const f of batch) {
      const before = evaluate(f), canonical = canonicalCausalGraph(f.graph);
      expect(before.findings[0].decision).toBe("STRUCTURAL_RELEVANCE");
      expect(before.findings[0].independenceBenefit).toBe(false);
      expect(before.findings[0].authority).toBe("not_established");
      f.graph.nodes.reverse();
      expect(canonicalCausalGraph(f.graph).hash).toBe(canonical.hash);
      expect(evaluate(f)).toEqual(before);
      expect(canonicalCausalGraph(deserializeCausalGraph(canonical.serialization)).hash).toBe(canonical.hash);
      const finding = f.graph.nodes.find((n) => n.kind === "finding")!;
      finding.dependency = "unknown"; expect(first(f).decision).toBe("ABSTAIN");
      finding.dependency = "derived"; expect(first(f).independenceBenefit).toBe(false);
      f.graph.findings[0].supportingRefs = []; expect(first(f).decision).toBe("ABSTAIN");
      count++;
    }
    expect(count).toBe(256);
    expect([...causalBatches(3, 42, 1)].flat().map((f) => f.input.hash))
      .toEqual([...causalBatches(3, 42, 3)].flat().map((f) => f.input.hash));
  });
  it("46 bounded malformed fuzzing: 19 categories × 16 rounds, plus gadgets", () => {
    const corruptions: ((f: Fixture) => void)[] = [
      (f) => { delete (f.graph.nodes[0] as any).id; },
      (f) => { f.graph.nodes.push(structuredClone(f.graph.nodes[0])); },
      (f) => { (f.graph.edges[0] as any).relationship = "relatedTo"; },
      (f) => { (f.graph.findings[0] as any).schemaVersion = "finding/999"; },
      (f) => { (f.graph.nodes[0] as any).authority = null; },
      (f) => { (f.graph.nodes[0] as any).authority = ["owner", "manufacturer"]; },
      (f) => { f.graph.nodes[1].dependsOn.push(f.graph.nodes[1].id); },
      (f) => { for (let i = 0; i < 34; i++) f.graph.nodes.push({ ...structuredClone(f.graph.nodes[1]),
        id: `depth:${i}`, kind: "derived_interpretation", dependsOn: [i ? `depth:${i - 1}` : f.graph.nodes[1].id] }); },
      (f) => { for (let i = 0; i < 129; i++) f.graph.nodes.push({ ...structuredClone(f.graph.nodes[0]), id: `node:${i}` }); },
      (f) => { f.graph.nodes[0].times.eventAt = "not-a-date"; },
      (f) => { (f.graph.scope as any).configuration = "name"; },
      (f) => { (f.graph.findings[0] as any).component = { model: "vague" }; },
      (f) => { f.graph.findings[0].domainId = "unknown"; },
      (f) => { f.graph.findings[0].targetIds = ["score"]; },
      (f) => { f.graph.findings[0].rule.version = 0; },
      (f) => { (f.graph.findings[0] as any).role = "physical"; },
      (f) => { f.graph.nodes[1].dependsOn = ["absent"]; },
      (f) => { f.graph.nodes[1].dependsOn.push(f.graph.nodes[1].dependsOn[0]); },
      (f) => { (f.graph as any).schemaVersion = null; },
    ];
    for (let round = 0; round < 16; round++) for (const corrupt of corruptions) {
      const f = causalFixture(round); corrupt(f); expect(() => parseCausalGraph(f.graph)).toThrow();
    }
    let invoked = false;
    const f = causalFixture(); Object.defineProperty(f.graph, "gadget", { enumerable: true, get() { invoked = true; return 1; } });
    expect(() => parseCausalGraph(f.graph)).toThrow(); expect(invoked).toBe(false);
    expect(() => deserializeCausalGraph("{")).toThrow();
  });
  it("47 metamorphic irrelevant metadata cannot enter mechanical semantics", () => {
    const f = causalFixture(), before = first(f);
    // Explanation/social data are outside this strict mechanical contract.
    for (const metadata of [{ gps: "private" }, { aiExplanation: "healthy" }, { socialScore: 1 }])
      expect(() => evaluateCausalGraph(f.input, { ...f.graph, ...metadata }, createCausalRuleRegistry([f.rule]))).toThrow();
    expect(first(f)).toEqual(before);
    const changed = structuredClone(f.input.manifest);
    changed.components[0].state = { state: "present", value: "REMOVED" };
    const { manifestVersion: _version, normalization: _normalization, replay: _replay, ...raw } = changed;
    const canonical = canonicalizeHealthInputs(raw);
    const other = { ...f, input: canonical, graph: { ...f.graph, manifestHash: canonical.hash } };
    expect(first(other).applicability).toBe("not_applicable");
    expect(serializeResearch(first(f))).not.toContain("private");
  });
  it("transitive rule blockers cannot escape through a second finding or interpretation", () => {
    const f = causalFixture(), child = structuredClone(f.graph.findings[0]);
    child.id += ":child"; child.supportingRefs = [f.graph.findings[0].id];
    const node = structuredClone(f.graph.nodes[1]); node.id = child.id; node.dependsOn = child.supportingRefs; node.dependency = "derived";
    f.graph.nodes.push(node); f.graph.findings.push(child); f.graph.incidents[0].findingRefs.push(child.id);
    f.graph.edges.push({ from: f.graph.findings[0].id, to: child.id, relationship: "derived_relation" });
    f.graph.findings[0].rule = { ...f.graph.findings[0].rule, version: 99 };
    expect(evaluate(f).findings.map((r) => r.applicability)).toEqual(["unsupported", "unsupported"]);
    expect(evaluate(f).findings.every((r) => !r.independenceBenefit)).toBe(true);
  });
  it("independent disjoint branches and unrelated evidence reorder without contaminating findings", () => {
    const a = causalFixture(), b = causalFixture(2);
    const { manifestVersion: _v, normalization: _n, replay: _r, ...raw } = structuredClone(a.input.manifest);
    const second = structuredClone(raw.components[0]); second.id = b.graph.nodes[0].id; raw.components.push(second);
    const input = canonicalizeHealthInputs(raw), scope = a.graph.scope;
    b.rule.configuration = input.manifest.configuration;
    for (const node of b.graph.nodes) node.scope = scope;
    for (const row of [...b.graph.incidents, ...b.graph.findings]) {
      row.scope = scope; row.component = { ...a.graph.findings[0].component!, instanceId: second.id };
    }
    b.graph.findings[0].rule = causalRulePin(a.rule);
    const graph = { ...a.graph, manifestHash: input.hash, nodes: [...a.graph.nodes, ...b.graph.nodes],
      incidents: [...a.graph.incidents, ...b.graph.incidents], findings: [...a.graph.findings, ...b.graph.findings],
      edges: [...a.graph.edges, ...b.graph.edges] };
    const registry = createCausalRuleRegistry([a.rule]);
    const before = evaluateCausalGraph(input, graph, registry);
    expect(before.findings.every((r) => r.applicability === "applicable")).toBe(true);
    expect(analyzeCausalDependencies(parseCausalGraph(graph)).groups).toHaveLength(2);
    graph.nodes.reverse(); graph.findings.reverse(); graph.incidents.reverse();
    expect(evaluateCausalGraph(input, graph, registry)).toEqual(before);
    graph.nodes.find((n) => n.id === b.graph.nodes[0].id)!.conflict = "unresolved";
    const after = evaluateCausalGraph(input, graph, registry);
    expect(after.findings.find((r) => r.findingId === a.graph.findings[0].id)).toEqual(before.findings[0]);
    expect(after.findings.find((r) => r.findingId === b.graph.findings[0].id)!.applicability).toBe("conflicting_input");
  });
  it("unknown saved configuration dimensions cannot become exact applicability by matching another unknown", () => {
    for (const field of ["manufacturer", "model", "modelYear", "engineSize", "market", "variant", "language"] as const) {
      const f = causalFixture();
      const { manifestVersion: _v, normalization: _n, replay: _r, ...raw } = structuredClone(f.input.manifest);
      raw.configuration[field] = { state: "unknown" };
      f.input = canonicalizeHealthInputs(raw); f.graph.manifestHash = f.input.hash;
      f.graph.scope.configuration = f.input.manifest.configuration;
      for (const row of [...f.graph.nodes, ...f.graph.findings, ...f.graph.incidents]) row.scope.configuration = f.input.manifest.configuration;
      f.rule.configuration = f.input.manifest.configuration; f.graph.findings[0].rule = causalRulePin(f.rule);
      expect(first(f).applicability, field).toBe("unknown_applicability");
    }
  });
});