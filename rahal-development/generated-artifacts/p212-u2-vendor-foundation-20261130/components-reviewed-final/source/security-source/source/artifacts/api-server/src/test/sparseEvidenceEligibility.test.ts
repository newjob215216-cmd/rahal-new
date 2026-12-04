import { expect, it } from "vitest";
import { canonicalSparseRequest, deserializeSparseRequest, evaluateSparseEligibility } from "../lib/sparseEvidenceEligibility";
import { canonicalCausalGraph, causalRulePin, createCausalRuleRegistry, evaluateCausalGraph } from "../lib/incidentCausalBoundary";
import { targetDefinitions } from "../lib/healthTargetDefinitions";
import { addSparseAlias, assessSparse, reviseSparse, sparseCases, sparseFixture, useSparseSource, type SparseFixture } from "./sparseEvidenceFixtures";
import { controlledRawCase } from "./controlledVerificationCohort";

const eligible = (f: SparseFixture) => assessSparse(f).eligibility.decision === "eligible";
const changeStatus = (status: SparseFixture["request"]["requirements"][number]["status"]) => (f: SparseFixture) => {
  f.request.requirements[0].status = status;
};
const physical = (f: SparseFixture) => { f.request.targetId = "review_target:observed_condition"; };
const noSource = (f: SparseFixture) => { for (const q of f.request.requirements) q.sourceRefs = []; };
const sourceClass = (f: SparseFixture, source: typeof f.graph.incidents[0]["source"]["sourceClass"]) => {
  f.graph.nodes[0].source!.sourceClass = source; f.graph.incidents[0].source.sourceClass = source;
};
type MatrixCase = [string, (f: SparseFixture) => void, boolean];
const matrix: MatrixCase[] = [
  ["01 zero evidence", noSource, false],
  ["02 one unscoped record", (f) => { f.request.bindings[0].property = "other"; }, false],
  ["03 valid scoped metadata record", () => {}, true],
  ["04 irrelevant evidence noninterference", (f) => { addSparseAlias(f, "unknown", false); }, true],
  ["05 duplicate same record", (f) => { addSparseAlias(f); }, true],
  ["06 derived duplicate", (f) => { addSparseAlias(f, "derived"); }, true],
  ["07 unknown dependence additional alias", (f) => { addSparseAlias(f, "unknown"); }, true],
  ["08 relevant conflicting addition", (f) => { addSparseAlias(f).conflict = "unresolved"; }, false],
  ["09 all unauthorized", (f) => { f.graph.nodes[0].scope.epoch = "foreign"; }, false],
  ["10 stale", changeStatus("stale"), false],
  ["11 unsupported component", (f) => { f.request.component!.profileId = "unsupported"; }, false],
  ["12 unsupported configuration", (f) => reviseSparse(f, (r) => { r.configuration.support = { state: "present", value: "unsupported" }; }), false],
  ["13 missing configuration revision", (f) => reviseSparse(f, (r) => { r.configuration.revision = { state: "missing" }; }), false],
  ["14 missing configuration dimension", (f) => reviseSparse(f, (r) => { r.configuration.market = { state: "missing" }; }), false],
  ["15 unknown configuration dimension", (f) => reviseSparse(f, (r) => { r.configuration.variant = { state: "unknown" }; }), false],
  ["16 owner claim only is not physical", physical, false],
  ["17 workshop label not physical authority", (f) => { physical(f); reviseSparse(f, (r) => { r.components[0].provenance = { state: "present", value: "WORKSHOP_VERIFIED" }; }); }, false],
  ["18 manufacturer label not authority", (f) => { physical(f); reviseSparse(f, (r) => { r.components[0].provenance = { state: "present", value: "MANUFACTURER_VERIFIED" }; }); }, false],
  ["19 OCR only", (f) => sourceClass(f, "ai_ocr_extraction"), false],
  ["20 AI derived only", (f) => { const n = addSparseAlias(f, "derived"); for (const q of f.request.requirements) q.sourceRefs = [n.id]; }, false],
  ["21 maintenance only not condition", (f) => { useSparseSource(f, "maintenance"); physical(f); f.graph.incidents[0].eventType = "maintenance"; }, false],
  ["22 incident only not condition", (f) => { useSparseSource(f, "history"); physical(f); }, false],
  ["23 repair only not causality", (f) => { useSparseSource(f, "maintenance"); f.request.requirements[0].role = "causal_proof"; f.graph.incidents[0].eventType = "repair"; }, false],
  ["24 replacement not physical health", (f) => { useSparseSource(f, "maintenance"); physical(f); f.graph.incidents[0].eventType = "replacement"; }, false],
  ["25 inspection label not measurement", (f) => { useSparseSource(f, "observations"); physical(f); f.graph.incidents[0].eventType = "inspection"; }, false],
  ["26 unauthenticated measurement", (f) => { f.request.requirements[0].role = "authenticated_measurement"; }, false],
  ["27 observation without measurement", (f) => { useSparseSource(f, "observations"); physical(f); }, false],
  ["28 measurement wrong subject", (f) => { f.request.requirements[0].role = "authenticated_measurement"; f.request.bindings[0].componentId = "other"; }, false],
  ["29 wrong domain", (f) => { f.request.bindings[0].domainId = f.request.domainId === "fluids" ? "brakes" : "fluids"; }, false],
  ["30 partial property coverage", (f) => { f.request.property = "brake_fluid_condition"; }, false],
  ["31 cross component", (f) => { f.request.bindings[0].componentId = "neighbor"; }, false],
  ["32 cross domain", (f) => { f.request.domainId = f.request.domainId === "fluids" ? "brakes" : "fluids"; }, false],
  ["33 foreign motorcycle node", (f) => { f.graph.nodes[0].scope.motorcycleId = "foreign"; }, false],
  ["34 cross epoch", (f) => { f.graph.nodes[0].scope.epoch = "expired"; }, false],
  ["35 revoked access declaration", changeStatus("unauthorized"), false],
  ["36 previous owner evidence", (f) => { f.graph.nodes[0].scope.epoch = "previous"; }, false],
  ["37 future effective event", (f) => { f.graph.nodes[0].times.effectiveAt = "2025-01-01T00:00:00Z"; }, false],
  ["38 removed lifecycle", (f) => { reviseSparse(f, (r) => { r.components[0].state = { state: "present", value: "REMOVED" }; }); f.request.component!.lifecycle = "REMOVED"; }, false],
  ["39 conflicting configuration", (f) => { f.request.configuration.revision = { state: "present", value: "other" }; }, false],
  ["40 conflicting component", changeStatus("contradictory"), false],
  ["41 measurement adjudication disagreement", (f) => reviseSparse(f, (r) => { r.components[0].measurement.states.conflicted = true; }), false],
  ["42 source identity conflict", (f) => { f.graph.conflicts.push({ id: "conflict", subjectRef: f.graph.nodes[0].id,
    competingRefs: f.graph.nodes.map((n) => n.id), authority: "not_established", resolution: "unresolved" }); }, false],
  ["43 authority conflict", changeStatus("conflicting"), false],
  ["44 no incident not healthy", (f) => { physical(f); noSource(f); }, false],
  ["45 component not whole motorcycle", (f) => { f.request.targetId = "review_target:overall_condition_target"; }, false],
  ["46 maintenance completion not condition", (f) => { f.request.requirements[0].role = "completion_rule"; }, false],
  ["47 repair not causal proof", (f) => { f.request.requirements[0].role = "causal_proof"; }, false],
  ["48 document not measurement", (f) => { useSparseSource(f, "evidence"); f.request.requirements[0].role = "authenticated_measurement"; }, false],
  ["49 catalog not installation", (f) => { f.request.requirements[0].role = "installed_state"; }, false],
  ["50 AI not authority", (f) => { sourceClass(f, "ai_ocr_extraction"); f.request.requirements[0].role = "authenticated_measurement"; }, false],
];
it.each(matrix)("%s", (_name, change, expected) => {
  const f = sparseFixture(); change(f);
  const result = assessSparse(f);
  expect(result.eligibility.decision === "eligible").toBe(expected);
  expect(result).toMatchObject({ physicalValue: null, physicalCondition: "NOT_ESTABLISHED", physicalAuthority: "NOT_ESTABLISHED",
    overallPhysicalPolicy: "NOT_ESTABLISHED", productionEligibility: "NOT_ESTABLISHED", independenceBenefit: false });
});
it("preserves all absence and adverse statuses as structured reasons, not null", () => {
  for (const status of ["missing", "unknown", "unavailable", "unsupported", "contradictory", "unauthorized", "stale", "conflicting"] as const) {
    const f = sparseFixture(); changeStatus(status)(f);
    const result = assessSparse(f);
    expect(result.requirements[0].declaredStatus).toBe(status);
    expect(result.requirements[0].reasons).toContain(`${status.toUpperCase()}_INPUT`);
    expect(result.eligibility.states.eligible).toBe(false);
  }
});
it("ten target definitions retain distinct requirements; only permitted metadata prerequisites can pass", () => {
  for (const target of targetDefinitions) {
    const f = sparseFixture(); f.request.targetId = target.targetId;
    expect(eligible(f)).toBe(target.admissionRule === "metadata_only");
    expect(assessSparse(f).contribution.targets.every((t) => t.value === null)).toBe(true);
  }
});
it("optional unavailability does not block but cannot replace mandatory requirement roles", () => {
  const f = sparseFixture();
  f.request.requirements.push({ ...f.request.requirements[0], key: "optional", necessity: "optional", status: "unavailable" });
  expect(eligible(f)).toBe(true);
  f.request.requirements[0].necessity = "optional";
  expect(eligible(f)).toBe(false);
});
it("all saved dimensions require presence; matching unknown never establishes exactness", () => {
  for (const dimension of ["manufacturer", "model", "modelYear", "engineSize", "market", "variant", "language"] as const) {
    const f = sparseFixture(); reviseSparse(f, (raw) => { raw.configuration[dimension] = { state: "unknown" }; });
    expect(eligible(f), dimension).toBe(false);
  }
});
it("unsupported freshness, absent profile pins, unknown domain and not applicable remain explicit", () => {
  const f = sparseFixture(); f.request.freshnessPolicy = "unsupported";
  expect(assessSparse(f).reasons).toContainEqual({ requirement: "scope", code: "UNSUPPORTED_FRESHNESS_POLICY" });
  expect(eligible(f)).toBe(false);
  const absent = sparseFixture(); absent.request.component!.profileVersion = null; expect(eligible(absent)).toBe(false);
  const domain = sparseFixture(); domain.request.domainId = null; expect(eligible(domain)).toBe(false);
  const na = sparseFixture(); na.request.applicability = "not_applicable";
  expect(assessSparse(na).eligibility.decision).toBe("not_applicable");
});
it("256 seeded valid/near-valid and 256 sparse/invalid fixtures, not exhaustive fuzzing", () => {
  let valid = 0, invalid = 0;
  for (const { ordinal, fixture: f } of sparseCases(256)) {
    expect(eligible(f), `valid:${ordinal}`).toBe(true); valid++;
    const reordered = structuredClone(f);
    reordered.graph.nodes.reverse(); reordered.request.bindings.reverse(); reordered.request.requirements.reverse();
    expect(assessSparse(reordered).eligibility).toEqual(assessSparse(f).eligibility);
    const bad = structuredClone(f);
    // Invalid matrix transformations address one sole source. Remove generated
    // extra aliases first; a still-valid scoped alias is not missing coverage.
    bad.graph.nodes = bad.graph.nodes.slice(0, 2);
    bad.request.bindings = bad.request.bindings.slice(0, 1);
    for (const q of bad.request.requirements) q.sourceRefs = [bad.graph.nodes[0].id];
    matrix.filter((m) => !m[2])[ordinal % matrix.filter((m) => !m[2]).length][1](bad);
    expect(eligible(bad), `invalid:${ordinal}`).toBe(false); invalid++;
  }
  expect({ valid, invalid }).toEqual({ valid: 256, invalid: 256 });
  expect([...sparseCases(2)].map((f) => f.fixture.input.hash)).toEqual([...sparseCases(2)].map((f) => f.fixture.input.hash));
});
const metamorphics: MatrixCase[] = [
  ["A reorder sources", (f) => { for (const q of f.request.requirements) q.sourceRefs.reverse(); f.request.bindings.reverse(); }, true],
  ["B reorder graph nodes", (f) => { f.graph.nodes.reverse(); }, true],
  ["C duplicate source", (f) => { addSparseAlias(f); }, true],
  ["D alias source", (f) => { addSparseAlias(f, "independent"); }, true],
  ["E irrelevant evidence", (f) => { addSparseAlias(f, "unknown", false).conflict = "unresolved"; }, true],
  ["F remove required evidence", noSource, false],
  ["G replace source with summary", (f) => { const n = addSparseAlias(f, "derived"); for (const q of f.request.requirements) q.sourceRefs = [n.id]; }, false],
  ["H add conflicting evidence", (f) => { addSparseAlias(f).conflict = "unresolved"; }, false],
  ["I known dimension to unknown", (f) => reviseSparse(f, (r) => { r.configuration.market = { state: "unknown" }; }), false],
  ["J change configuration revision", (f) => { f.request.configuration.revision = { state: "present", value: "2" }; }, false],
  ["K change ownership epoch", (f) => { f.graph.nodes[0].scope.epoch = "other"; }, false],
  ["L change lifecycle", (f) => { f.request.component!.lifecycle = "REMOVED"; }, false],
  ["M owner to AI", (f) => sourceClass(f, "ai_ocr_extraction"), false],
  ["N maintenance without physical observation", (f) => { physical(f); f.graph.incidents[0].eventType = "maintenance"; }, false],
  ["O repair without causal evidence", (f) => { f.request.requirements[0].role = "causal_proof"; }, false],
  ["P catalog without installation", (f) => { f.request.requirements[0].role = "installed_state"; }, false],
];
it.each(metamorphics)("metamorphic %s", (_name, change, expected) => {
  const f = sparseFixture(); addSparseAlias(f); expect(eligible(f)).toBe(true);
  change(f); expect(eligible(f)).toBe(expected); expect(assessSparse(f).independenceBenefit).toBe(false);
});
it("canonical serialization rejects duplicate JSON keys, accessors, cycles and hidden descriptors without executing", () => {
  const f = sparseFixture(), c = canonicalSparseRequest(f.request);
  expect(deserializeSparseRequest(c.serialization)).toEqual(c.request);
  expect(() => deserializeSparseRequest(c.serialization.replace('{"', '{"schemaVersion":"health-eligibility-d05/1","'))).toThrow();
  let calls = 0;
  const bad = structuredClone(f.request);
  Object.defineProperty(bad, "eligibility", { enumerable: true, get() { calls++; return true; } });
  expect(() => canonicalSparseRequest(bad)).toThrow(); expect(calls).toBe(0);
  const cycle: any = structuredClone(f.request); cycle.self = cycle; expect(() => canonicalSparseRequest(cycle)).toThrow();
  const hidden = structuredClone(f.request); Object.defineProperty(hidden, "verified", { value: true });
  expect(() => canonicalSparseRequest(hidden)).toThrow();
});
it("AI/OCR authority injection strictly rejects eleven fields with true false and null at three envelopes (99)", () => {
  for (const key of ["authenticated", "verified", "authoritative", "measured", "manufacturer_verified", "installed",
    "exact_configuration", "causal", "health_value", "eligibility", "primary"])
    for (const value of [true, false, null]) for (const where of ["root", "requirement", "binding"]) {
      const f = sparseFixture();
      const obj = where === "root" ? f.request : where === "requirement" ? f.request.requirements[0] : f.request.bindings[0];
      (obj as any)[key] = value; expect(() => canonicalSparseRequest(f.request)).toThrow();
    }
});
const corruptions: [string, (f: any) => void][] = [
  ["version", (f) => { f.request.schemaVersion = "health-eligibility-d05/2"; }],
  ["duplicate ids", (f) => { f.request.requirements.push(f.request.requirements[0]); }],
  ["missing ids", (f) => { delete f.request.requirements[0].key; }],
  ["timestamp", (f) => { f.graph.evaluatedAt = "2024-02-31T00:00:00Z"; }],
  ["lifecycle", (f) => { f.request.component.lifecycle = "RESURRECTED"; }],
  ["configuration", (f) => { f.request.configuration.market = null; }],
  ["component", (f) => { f.request.component.instanceId = ""; }],
  ["target", (f) => { f.request.targetId = "health"; }],
  ["domain", (f) => { f.request.domainId = "whole"; }],
  ["authority", (f) => { f.graph.nodes[0].authority = "verified"; }],
  ["epoch ambiguity", (f) => { f.graph.scope.epoch = ["old", "new"]; }],
  ["recursive dependencies", (f) => { f.graph.nodes[1].dependsOn.push(f.graph.nodes[1].id); }],
  ["depth", (f) => {
    for (let n = 0; n < 34; n++) { const node = structuredClone(f.graph.nodes[1]); node.id = `depth:${n}`;
      node.kind = "derived_interpretation"; node.dependsOn = [n ? `depth:${n - 1}` : f.graph.nodes[0].id]; f.graph.nodes.push(node); }
  }],
  ["nodes", (f) => { for (let n = 0; n < 129; n++) f.graph.nodes.push({ ...f.graph.nodes[0], id: `many:${n}` }); }],
  ["forged field", (f) => { f.request.authenticated = true; }],
  ["enum", (f) => { f.request.requirements[0].status = "healthy"; }],
  ["hash", (f) => { f.request.manifestHash = "sha256:bad"; }],
  ["pin version", (f) => { f.graph.findings[0].rule.version = -1; }],
  ["malformed lineage", (f) => { f.graph.nodes[0].lineage.sourceIdentity = {}; }],
  ["dangling binding", (f) => { f.request.bindings[0].nodeId = "none"; }],
  ["string budget", (f) => { f.request.property = "x".repeat(300000); }],
];
it("bounded malformed categories: 21 corruptions x 16 rounds = 336 fail-closed cases", () => {
  let count = 0;
  for (let round = 0; round < 16; round++) for (const [name, corrupt] of corruptions) {
    const f = sparseFixture(round); corrupt(f);
    expect(() => assessSparse(f), name).toThrow(); count++;
  }
  expect(count).toBe(336);
});
it("pinned D04 rule cannot be substituted by current version or a corrupt semantic hash", () => {
  const f = sparseFixture(), second = structuredClone(f.rule); second.version = 2; second.status = "unsupported";
  const original = assessSparse(f);
  expect(evaluateSparseEligibility(f.input, f.request, f.graph, createCausalRuleRegistry([f.rule, second])).causal).toEqual(original.causal);
  f.graph.findings[0].rule.hash = "0".repeat(64);
  expect(assessSparse(f).causal.findings[0].applicability).toBe("unsupported");
  expect(assessSparse(f).physicalValue).toBeNull();
  expect(canonicalCausalGraph(f.graph).hash).not.toBe(original.graphHash);
});
it("D04 and canonical measurement conflicts remain explicit rather than selecting a newer source", () => {
  const f = sparseFixture(); const n = addSparseAlias(f); n.times.recordedAt = "2024-01-31T00:00:00Z"; n.conflict = "unresolved";
  expect(assessSparse(f).eligibility.states.unresolved_conflict).toBe(true);
  expect(assessSparse(f).causal.findings[0].decision).toBe("ABSTAIN");
});
it("unscoped motorcycle conflict cannot populate all component domains", () => {
  const f = sparseFixture();
  reviseSparse(f, (r) => { r.eligibility.states.unresolved_conflict = true; });
  expect(eligible(f)).toBe(true);
});
it("invalid component profile version cannot match another invalid saved version", () => {
  const f = sparseFixture();
  reviseSparse(f, (r) => { r.components[0].immutableProfileVersion = { state: "present", value: "0" }; });
  f.request.component!.profileVersion = "0";
  expect(eligible(f)).toBe(false);
});
it("the existing 100 pinned controlled catalog contexts do not manufacture configuration revisions or physical eligibility", () => {
  for (let ordinal = 0; ordinal < 100; ordinal++) {
    const controlled = controlledRawCase(ordinal), f = sparseFixture(ordinal);
    reviseSparse(f, (raw) => {
      raw.configuration = controlled.configuration; raw.components[0].configurationId = controlled.configuration.id;
    });
    expect(eligible(f)).toBe(false);
    expect(assessSparse(f).reasons).toContainEqual({ requirement: "configuration.revision", code: "UNAVAILABLE_INPUT" });
  }
});
it("temporal precision, unknown effective time, unsupported freshness and impossible lifecycle fail closed", () => {
  const microsecond = sparseFixture(); microsecond.graph.nodes[0].times.recordedAt = "2024-02-01T00:00:00.000001Z";
  expect(assessSparse(microsecond).eligibility.states.stale_input).toBe(true);
  const unknown = sparseFixture(); unknown.graph.nodes[0].times.effectiveAt = null;
  expect(eligible(unknown)).toBe(false);
  const impossible = sparseFixture(); reviseSparse(impossible, (raw) => {
    raw.components[0].installedAt = { state: "present", value: "2024-01-20T00:00:00Z" };
    raw.components[0].removedAt = { state: "present", value: "2024-01-10T00:00:00Z" };
  });
  expect(() => assessSparse(impossible)).toThrow("D05_IMPOSSIBLE_LIFECYCLE");
});
it("source kinds remain separate: maintenance and mileage metadata can qualify; documents and history lack captured epochs", () => {
  for (const collection of ["maintenance", "observations", "evidence", "history"] as const) {
    const f = sparseFixture(); useSparseSource(f, collection);
    expect(eligible(f)).toBe(collection === "maintenance" || collection === "observations");
    if (collection === "evidence" || collection === "history")
      expect(assessSparse(f).requirements[0].reasons).toContain("UNKNOWN_CAPTURED_EPOCH");
    expect(assessSparse(f).physicalMeasurement).toBe(false);
  }
});
it("canonical duplicate rows do not add support; adverse same-ID variants do not choose a winner", () => {
  const f = sparseFixture(); useSparseSource(f, "observations");
  const before = assessSparse(f);
  reviseSparse(f, (raw) => { raw.observations.push(structuredClone(raw.observations[0])); });
  expect(assessSparse(f).eligibility).toEqual(before.eligibility);
  reviseSparse(f, (raw) => { raw.observations.push({ ...structuredClone(raw.observations[0]), value: { state: "present", value: "101" } }); });
  expect(assessSparse(f).eligibility.states.unresolved_conflict).toBe(true);
});
it("source-version, expired/mixed epoch and orphaned history retain explicit blockers", () => {
  const missing = sparseFixture(); useSparseSource(missing, "maintenance");
  reviseSparse(missing, (r) => { r.maintenance[0].sourceVersion = { state: "unavailable", reason: "not_recorded" }; });
  expect(assessSparse(missing).requirements[0].reasons).toContain("UNAVAILABLE_SOURCE_VERSION");
  for (const epoch of [{ state: "missing" as const }, { state: "present" as const, value: "expired" }]) {
    const f = sparseFixture(); useSparseSource(f, "observations");
    reviseSparse(f, (r) => { r.observations[0].ownershipEpoch = epoch; });
    expect(assessSparse(f).eligibility.states.unauthorized_input).toBe(true);
  }
});
it("a scoped pinned D04 structural relevance requirement can pass without authorizing causal proof", () => {
  const f = sparseFixture(), findingId = f.graph.findings[0].id;
  f.request.bindings.push({ ...f.request.bindings[0], nodeId: findingId });
  f.request.requirements.push({ key: "causal_structure", role: "causal_relevance", necessity: "required",
    status: "available", sourceRefs: [findingId] });
  expect(eligible(f)).toBe(true);
  expect(assessSparse(f).causalProof).toBe(false);
  addSparseAlias(f, "unknown"); addSparseAlias(f, "derived");
  expect(eligible(f)).toBe(true);
  expect(assessSparse(f).scopedCausal[0].assessment.findings[0].applicability).toBe("applicable");
  f.graph.findings[0].rule.hash = "0".repeat(64);
  expect(eligible(f)).toBe(false);
});
it("D04 canonical envelope serialization is not a single semantic text field", () => {
  const f = sparseFixture(); useSparseSource(f, "maintenance");
  reviseSparse(f, (raw) => {
    for (let n = 0; n < 24; n++) raw.maintenance.push({ ...structuredClone(raw.maintenance[0]), id: `dense:${n}` });
  });
  expect(f.input.serialization.length).toBeGreaterThan(16384);
  expect(evaluateCausalGraph(f.input, f.graph, createCausalRuleRegistry([f.rule])).physicalCondition).toBe("NOT_ESTABLISHED");
  expect(eligible(f)).toBe(true);
});
it("canonical envelope inspection rejects executable fields, UTF8 resource overflow and hash/serialization forgery", () => {
  for (const field of ["manifest", "serialization", "hash"]) {
    const f = sparseFixture(); let calls = 0;
    Object.defineProperty(f.input, field, { enumerable: true, get() { calls++; throw new Error("EXECUTED"); } });
    expect(() => assessSparse(f)).toThrow("CANONICAL_ENVELOPE_EXECUTABLE"); expect(calls).toBe(0);
  }
  const bytes = sparseFixture(); bytes.input.serialization = "é".repeat(131073);
  expect(() => assessSparse(bytes)).toThrow("CANONICAL_SERIALIZATION_BUDGET");
  const hash = sparseFixture(); hash.input.hash = hash.input.hash.replace(/.$/, hash.input.hash.endsWith("0") ? "1" : "0");
  expect(() => assessSparse(hash)).toThrow("D05_INVALID_MANIFEST");
  const text = sparseFixture(); text.input.serialization += " ";
  expect(() => assessSparse(text)).toThrow("D05_INVALID_MANIFEST");
  const hidden = sparseFixture(); Object.defineProperty(hidden.input, "verified", { value: true });
  expect(() => assessSparse(hidden)).toThrow("CANONICAL_ENVELOPE_FIELDS");
});