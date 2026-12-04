import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { serializeResearch } from "../lib/candidateModelFramework";
import { decimal } from "../lib/canonicalHealthInputManifest";
import { add, divide, multiply, parseRational, rational } from "../lib/healthMathRational";
import { compareResearch, executeResearch, prepareResearchCalibration, lockResearchProtocol,
  verifyResearchLock, evaluateLockedResearch, verifyCalibrationSerialization } from "../lib/healthResearchGovernance";
import { assertResearchData, createResearchLeakageIndex, researchIdentityKinds, type ResearchRow } from "../lib/healthResearchLeakage";
import { modelSelection, streamResearch } from "../lib/healthResearchGovernance";
import { generateTargetContributionFixtures } from "./targetContributionFixtures";
import { researchFixture, completeResearchFixture, compareEntries, rows, researchRow, reviseResearch, withReference, withBoundaries, pinVariations } from "./healthResearchFixtures";

it("runs the four existing frozen candidates on exactly one input without authority promotion", () => {
  const r = compareResearch(compareEntries());
  expect(r.status).toBe("comparable"); expect(r.results).toHaveLength(4);
  expect(new Set(r.results.map(x => x.inputIdentity)).size).toBe(1);
  for (const result of r.results) {
    expect(result.physicalValue).toBeNull(); expect(result.abstained).toBe(true);
    expect(result.gate).toMatchObject({ execution: "EXECUTED_RESEARCH_ONLY", calibration: "CALIBRATION_REQUIRED",
      validation: "VALIDATION_REQUIRED", heldOut: "HELD_OUT_REQUIRED", scientificAuthority: "SCIENTIFIC_AUTHORITY_NOT_ESTABLISHED",
      productionAuthorization: "PRODUCTION_AUTHORIZATION_NOT_ESTABLISHED" });
    expect(result.uncertainty.confidenceProbability).toBeNull();
    expect(result.sample.status).toBe("SAMPLE_SUFFICIENCY_NOT_ESTABLISHED");
  }
  expect(r.selection.preferredCandidate).toBeNull(); expect(r.selection.metricRanking).toBeNull();
});
it.each(pinVariations)("rejects differing comparison pin %s", (key, value) => {
  const entries = compareEntries(); (entries[1].request.pins as any)[key] = value;
  expect(() => compareResearch(entries)).toThrow();
});
it.each(["manifest", "hash", "serialization", "contributions", "exclusions", "reference", "metric", "uncertainty"] as const)(
  "rejects differing same-input %s", field => {
    const entries = compareEntries();
    const e = entries[1];
    if (field === "manifest") e.input.manifest.motorcycle.id = "different";
    if (field === "hash") e.input.hash += "0";
    if (field === "serialization") e.input.serialization += " ";
    if (field === "contributions") (e.request.targetRequest as any).contributions.push({});
    if (field === "exclusions") e.request.exclusions.push({ rowId: rows(e)[0].id, reason: "posthoc" });
    if (field === "reference") withReference(e);
    if (field === "metric") e.request.metric = { version: "research-metric/1", kind: "absolute_error", applicability: "PHYSICAL_REFERENCE_REQUIRED" };
    if (field === "uncertainty") (e.request.uncertainty as any).confidence = 0.9;
    expect(() => compareResearch(entries)).toThrow();
  });
it.each(researchIdentityKinds)("blocks cross-role shared %s", kind => {
  const f = researchFixture(); const other = researchRow(2, "HELD_OUT");
  other.identities[kind] = rows(f)[0].identities[kind]; rows(f).push(other);
  const r = executeResearch(f);
  expect(r.status).toBe("LEAKAGE_DETECTED"); expect(r.leakage.codes).toContain("CALIBRATION_LEAKAGE");
  expect(r.leakage.codes).toContain("HELD_OUT_LEAKAGE");
});
it("blocks multi-hop dependency leakage, dangling references and cycles", () => {
  const f = researchFixture(), b = researchRow(2), c = researchRow(3, "HELD_OUT");
  b.dependency = c.dependency = "dependent"; b.dependsOn = [rows(f)[0].id]; c.dependsOn = [b.id];
  rows(f).push(b, c);
  expect(executeResearch(f).leakage.codes).toContain("TRANSITIVE_SPLIT_LEAKAGE");
  rows(f)[0].dependsOn = [c.id]; rows(f)[0].dependency = "dependent";
  expect(executeResearch(f).leakage.codes).toContain("DEPENDENCY_CYCLE_OR_MISSING");
  c.dependsOn = ["absent"];
  expect(executeResearch(f).leakage.codes).toContain("DEPENDENCY_REFERENCE_MISSING");
});
it("reference and input ledgers cannot hide shared physical-event leakage in separate graphs", () => {
  const f = researchFixture(), ref = withReference(f);
  ref.validationRole.role = "HELD_OUT"; rows(f)[0].identities.physicalEvent = ref.eventIdentity;
  expect(executeResearch(f).leakage.codes).toContain("PHYSICAL_EVENT_LEAKAGE");
});
it("requires D04/D06/D07 evaluation coordinates to match the original pinned manifest", () => {
  const f = withBoundaries();
  (f.request.boundary.mileage!.request as any).evaluatedAt = "2099-01-01T00:00:00Z";
  expect(() => executeResearch(f)).toThrow("D08_BOUNDARY_TIME_MISMATCH");
});
it.each(["maintenance", "repair", "failure", "owner", "configuration", "component_revision", "mileage", "telemetry"] as const)(
  "future %s cannot enter historical input", kind => {
    const f = researchFixture(); rows(f)[0].evidenceKind = kind; rows(f)[0].availableAt = "2099-01-01T00:00:00Z";
    expect(executeResearch(f).status).toBe("LEAKAGE_DETECTED");
    expect(executeResearch(f).reasons).toContain("FUTURE_EVIDENCE");
  });
it("scans canonical future evidence even when omitted from caller ledger, including microseconds", () => {
  const f = researchFixture();
  reviseResearch(f, raw => raw.evidence.push({ id: "future", kind: "document", provenance: { state: "present", value: "DOCUMENT_PROVIDED" },
    createdAt: { state: "present", value: "2024-06-01T00:00:00.000001Z" }, availability: "authorized_row_only",
    authority: "not_established", contents: { state: "unavailable", reason: "privacy_excluded" } }));
  expect(executeResearch(f).reasons).toContain("FUTURE_MANIFEST_EVIDENCE");
});
it("post-outcome and unavailable historical configuration pins fail closed", () => {
  const f = researchFixture(); rows(f)[0].outcomeAt = "2024-01-02T00:00:00Z";
  rows(f)[0].configurationAvailableAt = null;
  expect(executeResearch(f).reasons).toEqual(expect.arrayContaining(["POST_OUTCOME_EVIDENCE", "HISTORICAL_CONFIGURATION_PIN_MISSING"]));
});
it("calibration serializes identically, validates every artifact pin and never claims fitting", () => {
  const f = researchFixture(); withReference(f);
  const a = prepareResearchCalibration(f), b = prepareResearchCalibration(structuredClone(f));
  expect(a.serialization).toBe(b.serialization); expect(a.hash).toBe(b.hash);
  expect(a.artifact.status).toBe("RESEARCH_ARTIFACT_ONLY_NOT_FITTED");
  expect(verifyCalibrationSerialization(serializeResearch(a))).toEqual(a);
  const forged = structuredClone(a); (forged.artifact.gate as any).calibration = "CALIBRATED";
  expect(() => verifyCalibrationSerialization(serializeResearch(forged))).toThrow();
});
it.each(["VALIDATION", "HELD_OUT", "AUDIT_ONLY"] as const)("calibration refuses %s role", role => {
  const f = researchFixture(); rows(f)[0].role = role;
  expect(() => prepareResearchCalibration(f)).toThrow("D08_CALIBRATION_ROLE_VIOLATION");
});
it.each(["parameters", "features", "thresholds", "exclusions", "references", "metric", "rows", "pins"] as const)(
  "held-out lock rejects post-hoc change of %s", field => {
    const f = researchFixture(); rows(f)[0].role = "HELD_OUT";
    const lock = lockResearchProtocol(f);
    expect(evaluateLockedResearch(lock, f, "HELD_OUT").gate.heldOutCompletion).toBe("HELD_OUT_NOT_COMPLETED");
    const changed = structuredClone(f); (changed.request as any)[field] = { forged: true };
    expect(() => verifyResearchLock(lock, changed)).toThrow("D08_POSTHOC_CHANGE_REJECTED");
  });
it("forged lock cannot authorize held-out evaluation or calibration reuse", () => {
  const f = researchFixture();
  expect(() => verifyResearchLock({ version: "research-lock/1" }, f)).toThrow();
  const lock = lockResearchProtocol(f);
  expect(() => evaluateLockedResearch(lock, f, "VALIDATION")).toThrow("D08_VALIDATION_ROLE_VIOLATION");
});
it("reuses the real D01–D07 boundary adapters without changing their authority", () => {
  const r = executeResearch(withBoundaries());
  expect(r.boundaries.sparse).not.toBeNull(); expect(r.boundaries.usage).not.toBeNull(); expect(r.boundaries.mileage).not.toBeNull();
  expect(r.boundaries.mileage!.authenticatedOdometerTruth).toBe("NOT_ESTABLISHED");
  expect(r.gate.scientificAuthority).toBe("SCIENTIFIC_AUTHORITY_NOT_ESTABLISHED");
});

describe("deterministic generated properties: 256 separately reported cases per stratum", () => {
  for (let n = 0; n < 256; n++) {
    it(`complete synthetic ${n}`, () => {
      const f = completeResearchFixture(1000 + n);
      const a = compareResearch(compareEntries(f)), b = compareResearch(compareEntries(f));
      expect(serializeResearch(a)).toBe(serializeResearch(b));
      expect(a.results.every(r => r.abstained && r.physicalValue === null)).toBe(true);
      expect(a.results[0].candidate).toMatchObject({ body: { state: "conditional" } });
      expect(a.selection.status).toBe("MODEL_SELECTION_NOT_ESTABLISHED");
      expect(prepareResearchCalibration(f).serialization).toBe(prepareResearchCalibration(f).serialization);
    });
    it(`sparse/adverse ${n}`, () => {
      const f = researchFixture(2000 + n);
      reviseResearch(f, raw => {
        raw.configuration.support = { state: n % 2 ? "missing" : "unsupported" };
        if (n % 3 === 0) raw.components = [];
        raw.mileage.value = { state: n % 2 ? "unknown" : "missing" };
      });
      rows(f)[0].anomaly = n % 2 ? "conflicting" : "suspicious";
      const r = executeResearch(f); expect(r.abstained).toBe(true); expect(r.physicalValue).toBeNull();
      expect(r.metric.abstainedCases).toBe(1);
    });
    it(`leakage ${n}`, () => {
      const f = researchFixture(3000 + n), extra = researchRow(4000 + n, "HELD_OUT");
      const k = researchIdentityKinds[n % researchIdentityKinds.length]; extra.identities[k] = rows(f)[0].identities[k];
      rows(f).push(extra); expect(executeResearch(f).status).toBe("LEAKAGE_DETECTED");
      rows(f).reverse(); expect(executeResearch(f).status).toBe("LEAKAGE_DETECTED");
    });
    it(`split/partition ${n}`, () => {
      const input = [researchRow(5000 + n), researchRow(6000 + n)];
      input[1].identities.receipt = input[0].identities.receipt;
      const a = createResearchLeakageIndex("2024-06-01T00:00:00Z"), b = createResearchLeakageIndex("2024-06-01T00:00:00Z");
      input.forEach(a.add); input.reverse().forEach(b.add);
      expect(a.partition(n)).toEqual(b.partition(n));
      expect(new Set(a.partition(n).map(x => x.role)).size).toBe(1);
    });
  }
});

const metamorphics: [string, (f: ReturnType<typeof researchFixture>) => void, string][] = [
  ["A reorder", f => { rows(f).push(researchRow(99)); rows(f).reverse(); }, "EXECUTED_RESEARCH_ONLY"],
  ["B duplicate source", f => rows(f).push(structuredClone(rows(f)[0])), "EXECUTED_RESEARCH_ONLY"],
  ["C derived duplicate", f => { const r = researchRow(99); r.dependency = "dependent"; r.dependsOn = [rows(f)[0].id]; rows(f).push(r); }, "EXECUTED_RESEARCH_ONLY"],
  ["D irrelevant evidence", f => rows(f).push(researchRow(99)), "EXECUTED_RESEARCH_ONLY"],
  ["E conflict", f => { rows(f)[0].anomaly = "conflicting"; }, "EXECUTED_RESEARCH_ONLY"],
  ["F missing evidence", f => { f.request.rows = []; }, "EXECUTED_RESEARCH_ONLY"],
  ["G after time", f => { rows(f)[0].availableAt = "2099-01-01T00:00:00Z"; }, "LEAKAGE_DETECTED"],
  ["H before time", f => { rows(f)[0].availableAt = "2024-01-02T00:00:00Z"; }, "EXECUTED_RESEARCH_ONLY"],
  ["I ownership epoch", f => reviseResearch(f, raw => { raw.scope.epoch = { state: "present", value: "other" }; }), "EXECUTED_RESEARCH_ONLY"],
  ["J configuration revision", f => reviseResearch(f, raw => { raw.configuration.revision = { state: "present", value: "2" }; }), "EXECUTED_RESEARCH_ONLY"],
  ["K candidate version", f => { f.candidateVersion = "2.0.0"; }, "REJECTED"],
  ["L calibration version", f => { (f.request.pins as any).calibrationVersion = "2"; }, "REJECTED"],
  ["M split changed", f => { f.request.pins.splitId = "other"; }, "EXECUTED_RESEARCH_ONLY"],
  ["N calibration holdout", f => { const r = researchRow(99, "HELD_OUT"); r.identities.physicalEvent = rows(f)[0].identities.physicalEvent; rows(f).push(r); }, "LEAKAGE_DETECTED"],
  ["O remove reference authority", f => { (withReference(f) as any).authority = null; }, "REJECTED"],
  ["P synthetic physical label", f => { withReference(f).value.physicalValue = 90 as any; }, "REJECTED"],
  ["Q metric change", f => { f.request.metric = { version: "research-metric/1", kind: "absolute_error", applicability: "PHYSICAL_REFERENCE_REQUIRED" }; }, "EXECUTED_RESEARCH_ONLY"],
  ["R uncertainty metadata", f => { (f.request.uncertainty as any).confidenceProbability = 0.85; }, "REJECTED"],
  ["S outlier retained", f => { rows(f)[0].anomaly = "suspicious"; }, "EXECUTED_RESEARCH_ONLY"],
  ["T remove holdout outlier", f => { f.request.rows = []; }, "LOCK_REJECTED"],
];
it.each(metamorphics)("metamorphic %s => %s", (_name, transform, expected) => {
  const f = researchFixture();
  if (_name.startsWith("T")) { rows(f)[0].role = "HELD_OUT"; rows(f)[0].anomaly = "suspicious"; }
  const before = executeResearch(f), lock = lockResearchProtocol(f);
  transform(f);
  if (expected === "REJECTED") expect(() => executeResearch(f)).toThrow();
  else if (expected === "LOCK_REJECTED") expect(() => verifyResearchLock(lock, f)).toThrow("D08_POSTHOC_CHANGE_REJECTED");
  else {
    const r = executeResearch(f); expect(r.status).toBe(expected); expect(r.physicalValue).toBeNull(); expect(r.abstained).toBe(true);
    if (_name.startsWith("Q")) expect(r.metric.status).toBe("NOT_EVALUABLE");
    if (_name.startsWith("E")) expect(r.metric.conflictingCases).toBe(1);
    if (/^[IJM]/.test(_name)) {
      expect(r.inputIdentity).not.toBe(before.inputIdentity);
      expect(() => verifyResearchLock(lock, f)).toThrow();
    }
  }
});

const fuzz: [string, (f: ReturnType<typeof researchFixture>) => void][] = [
  ["registry", f => { f.candidateId = "PRODUCTION"; }], ["candidate config", f => { (f as any).candidateConfig = {}; }],
  ["package", f => { (f.request as any).calibrated = true; }], ["reference", f => { f.request.references = [{}]; }],
  ["split", f => { (rows(f)[0] as any).role = "PRODUCTION"; }], ["graph cycle", f => { const r: any = {}; r.self = r; f.request.rows = r; }],
  ["metric", f => { (f.request.metric as any).kind = "best"; }], ["parameter schema", f => { (f.request.pins as any).parameterSchema = null; }],
  ["uncertainty", f => { (f.request.uncertainty as any).predictionInterval = [0, 1]; }],
  ["id", f => { rows(f)[0].id = "x".repeat(257); }], ["version", f => { f.candidateVersion = "1"; }],
  ["hash", f => { f.request.manifestHash = "forged"; }], ["dataset", f => { f.request.pins.datasetId = ""; }],
  ["invalid role", f => { (rows(f)[0] as any).role = null; }], ["NaN", f => { f.request.pins.seed = NaN; }],
  ["Infinity", f => { f.request.pins.seed = Infinity; }], ["negative", f => { f.request.pins.seed = -1; }],
  ["huge dataset", f => { f.request.rows = Array.from({ length: 2049 }, (_, i) => researchRow(i)); }],
  ["forged validation", f => { (f.request as any).validated = true; }],
  ["forged calibration", f => { (f.request as any).calibrated = true; }],
  ["forged ground truth", f => { (withReference(f) as any).authority = "ESTABLISHED"; }],
  ["forged production", f => { (f.request as any).productionAuthorization = "PRODUCTION_AUTHORIZED"; }],
  ["getter", f => { Object.defineProperty(f.request, "rows", { enumerable: true, get() { throw new Error("GETTER_EXECUTED"); } }); }],
  ["undefined", f => { (f.request.pins as any).seed = undefined; }],
];
it.each(fuzz)("fuzz fails closed: %s", (_name, change) => {
  const f = researchFixture(); change(f); expect(() => executeResearch(f)).toThrow();
});
it("different duplicate variants are blocked, not silently deduplicated", () => {
  const f = researchFixture(), r = structuredClone(rows(f)[0]); r.anomaly = "suspicious"; rows(f).push(r);
  expect(executeResearch(f).leakage.codes).toContain("CONFLICTING_ROW");
});
it("partition refuses cyclic or unresolved graphs rather than issuing a usable split", () => {
  const graph = createResearchLeakageIndex("2024-06-01T00:00:00Z"), r = researchRow(1);
  r.dependency = "dependent"; r.dependsOn = [r.id]; graph.add(r);
  expect(() => graph.partition(1)).toThrow("D08_INVALID_PARTITION_GRAPH");
});
it("manifest conflicts and unsupported components survive research accounting", () => {
  const f = researchFixture();
  reviseResearch(f, raw => {
    raw.eligibility.states.unresolved_conflict = true;
    raw.eligibility.states.unsupported_component = true;
  });
  expect(executeResearch(f).metric).toMatchObject({ conflictingCases: 1, unsupportedCases: 1 });
});
it("exact arithmetic handles edge magnitudes, repeated operations, divide-zero and roundtrip", () => {
  expect(decimal("1e-128")).toBe("0." + "0".repeat(127) + "1");
  const a = rational(BigInt("9".repeat(200)), 1n); expect(parseRational(JSON.parse(JSON.stringify(a)))).toEqual(a);
  expect(() => multiply(a, a)).toThrow("RATIONAL_BOUND");
  expect(() => divide(rational(1n), rational(0n))).toThrow();
  expect(() => rational(-1n)).toThrow();
  for (const n of ["NaN", "Infinity", "1e999", "1e-999", "--2", "1/0", ""]) expect(() => decimal(n)).toThrow();
  let sum = rational(0n); for (let i = 0; i < 100; i++) sum = add(sum, rational(1n, 100n));
  expect(sum).toEqual(rational(1n));
  expect(decimal("9007199254740993")).toBe("9007199254740993");
});

describe("adversarial engineering review regressions", () => {
  it("rejects custom array prototypes before inherited methods can execute", () => {
    const f = researchFixture(); let invoked = false;
    const proto = Object.create(Array.prototype);
    proto.map = function () { invoked = true; throw new Error("INHERITED_EXECUTION"); };
    Object.setPrototypeOf(f.request.rows, proto);
    expect(() => executeResearch(f)).toThrow("D08_INVALID_DATA");
    expect(invoked).toBe(false);
  });
  it("rejects proxies without invoking reflection or read traps", () => {
    let invoked = false;
    const f = new Proxy(researchFixture(), { ownKeys(target) { invoked = true; return Reflect.ownKeys(target); } });
    expect(() => executeResearch(f)).toThrow("D08_INVALID_DATA");
    expect(invoked).toBe(false);
  });
  it("stream validates a yielded entry before reading any getter", () => {
    const f = researchFixture(); let invoked = false;
    Object.defineProperty(f, "request", { enumerable: true, get() { invoked = true; throw new Error("GETTER"); } });
    expect(() => [...streamResearch([f])]).toThrow("D08_INVALID_DATA");
    expect(invoked).toBe(false);
  });
  it("bounds cumulative bytes rather than just individual strings", () => {
    expect(() => assertResearchData(Array(10).fill("x".repeat(1048576)))).toThrow("D08_RESOURCE_BUDGET");
  });
  it("normalizes dependency edge order without changing calibration identity", () => {
    const f = researchFixture(); rows(f).push(researchRow(2), researchRow(3));
    rows(f)[2].dependency = "dependent"; rows(f)[2].dependsOn = [rows(f)[0].id, rows(f)[1].id];
    const a = prepareResearchCalibration(f);
    rows(f)[2].dependsOn.reverse();
    expect(prepareResearchCalibration(f).serialization).toBe(a.serialization);
  });
  it("rejects availability preceding observation and post-outcome observation", () => {
    const f = researchFixture();
    rows(f)[0].observedAt = "2024-02-01T00:00:00Z";
    rows(f)[0].outcomeAt = "2024-01-15T00:00:00Z";
    expect(executeResearch(f).leakage.codes).toEqual(expect.arrayContaining(["CLOCK_ORDER_CONTRADICTION", "POST_OUTCOME_EVIDENCE"]));
  });
  it("index reference entry point rejects contradictory dependence even without orchestration", () => {
    const ref = withReference(researchFixture()); ref.dependency.classification = "dependent"; ref.dependency.references = [];
    const graph = createResearchLeakageIndex("2024-06-01T00:00:00Z"); graph.addReference(ref);
    expect(graph.finish().codes).toContain("INVALID_DEPENDENCY");
  });
  it("validation cannot be invoked with a runtime CALIBRATION role", () => {
    const f = researchFixture(), lock = lockResearchProtocol(f);
    expect(() => evaluateLockedResearch(lock, f, "CALIBRATION" as any)).toThrow("D08_VALIDATION_ROLE_VIOLATION");
  });
  it("model selection refuses forged outputs rather than treating arbitrary objects as results", () => {
    expect(() => modelSelection([{ status: "PRODUCTION_AUTHORIZED" }] as any)).toThrow("D08_UNTRUSTED_RESULT");
    const result = executeResearch(researchFixture());
    expect(() => modelSelection([structuredClone(result)])).toThrow("D08_UNTRUSTED_RESULT");
    expect(modelSelection([result]).status).toBe("MODEL_SELECTION_NOT_ESTABLISHED");
  });
  it("calibration does not freeze or otherwise mutate caller-owned input", () => {
    const f = researchFixture(), before = serializeResearch(f); prepareResearchCalibration(f);
    expect(serializeResearch(f)).toBe(before);
    expect(Object.isFrozen(f.input)).toBe(false);
  });
  it("sparse target and domain must match the D08 coordinate", () => {
    const f = withBoundaries(); (f.request.boundary.sparse!.request as any).targetId = "review_target:observed_condition";
    expect(() => executeResearch(f)).toThrow("D08_TARGET_MISMATCH");
  });
  it("future D06 raw source time cannot be hidden by an empty D08 ledger", () => {
    const f = withBoundaries(); f.request.rows = [];
    (f.request.boundary.usage!.sources as any[])[0].recordedAt = "2024-06-01T00:00:00.000001Z";
    expect(executeResearch(f).status).toBe("LEAKAGE_DETECTED");
  });
  it("stream retains known canonical motorcycle identity despite caller ledger aliases", () => {
    const a = researchFixture(1), b = researchFixture(2);
    b.input = structuredClone(a.input); b.request.manifestHash = b.input.hash;
    rows(b)[0].role = "HELD_OUT";
    const final = [...streamResearch([a, b])].at(-1)!;
    expect(final.kind === "final_leakage" && final.cumulativeLeakage?.codes).toContain("HELD_OUT_LEAKAGE");
  });
  it("target dependency traversal rejects combinatorial path expansion before the legacy evaluator", () => {
    const f = researchFixture();
    const request = f.request.targetRequest as any;
    const declaration = generateTargetContributionFixtures(7)[0].contributionDeclarations[0];
    request.contributions = Array.from({ length: 16 }, (_, i) => ({
      ...structuredClone(declaration), contributionId: `dep:${i}`,
      targetId: "review_target:evidence_quality", domainId: "brakes",
    }));
    request.dependencies = Array.from({ length: 16 }, (_, i) => ({
      contributionId: `dep:${i}`, classification: i ? "dependent" : "independent",
      dependsOn: Array.from({ length: i }, (_, j) => `dep:${j}`),
    }));
    expect(() => executeResearch(f)).toThrow("D08_CONTRIBUTION_WORK_BUDGET");
  });
  it("a failed graph addition poisons the handle rather than authorizing a partial graph", () => {
    const index = createResearchLeakageIndex("2024-06-01T00:00:00Z"); index.add(researchRow());
    expect(() => index.add({})).toThrow();
    expect(index.finish().status).toBe("LEAKAGE_DETECTED");
    expect(() => index.partition(1)).toThrow("D08_INVALID_PARTITION_GRAPH");
  });
  it("bounds repeated DAG aliases before recursive serialization and rejects cycles", () => {
    let dag: unknown = { leaf: true };
    for (let i = 0; i < 18; i++) dag = { left: dag, right: dag };
    expect(() => assertResearchData(dag)).toThrow("D08_RESOURCE_BUDGET");
    const cycle: any = {}; cycle.self = cycle;
    expect(() => assertResearchData(cycle)).toThrow("D08_INVALID_DATA");
    const shared = { leaf: true }; expect(() => assertResearchData([shared, shared])).not.toThrow();
  });
  it.each(["maintenance", "repair", "failure", "owner", "configuration", "component_revision", "mileage", "telemetry"] as const)(
    "precise evaluation boundary for %s preserves before/equal/after", kind => {
      for (const [at, status] of [
        ["2024-05-31T23:59:59.999999Z", "EXECUTED_RESEARCH_ONLY"],
        ["2024-06-01T00:00:00.000000Z", "EXECUTED_RESEARCH_ONLY"],
        ["2024-06-01T00:00:00.000001Z", "LEAKAGE_DETECTED"],
      ]) {
        const f = researchFixture(); rows(f)[0].evidenceKind = kind;
        rows(f)[0].observedAt = rows(f)[0].availableAt = at;
        expect(executeResearch(f).status).toBe(status);
        expect(executeResearch(JSON.parse(JSON.stringify(f))).status).toBe(status);
      }
    });
  it.each(["2024-02-30T00:00:00Z", "2024-01-01T24:00:00Z", "2024-01-01T00:00:00",
    "2024-01-01T00:00:00.1234567Z", null, new Date(), "NaN",
    "9999-12-31T23:59:59-01:00"])("rejects malformed or coerced time %s", value => {
    const f = researchFixture(); (rows(f)[0] as any).availableAt = value;
    expect(() => executeResearch(f)).toThrow();
  });
  it("timezone aliases normalize before hashing rather than changing identity", () => {
    const f = researchFixture(), g = structuredClone(f);
    rows(g)[0].availableAt = "2024-01-03T01:00:00+01:00";
    expect(prepareResearchCalibration(g).serialization).toBe(prepareResearchCalibration(f).serialization);
  });
  it("row order, identity key order and duplicates are canonical sets", () => {
    const f = researchFixture(); rows(f).push(researchRow(2));
    const a = prepareResearchCalibration(f);
    rows(f).reverse(); rows(f).push(structuredClone(rows(f)[0]));
    rows(f)[0].identities = Object.fromEntries(Object.entries(rows(f)[0].identities).reverse()) as any;
    expect(prepareResearchCalibration(f).serialization).toBe(a.serialization);
  });
  it("reference dependency edge ordering is canonical without deleting repeated edges", () => {
    const f = researchFixture(), base = withReference(f);
    const refs = Array.from({ length: 3 }, (_, i) =>
      JSON.parse(JSON.stringify(base).replace(/TEST_REFERENCE_ONLY:\d+:\d+:/g, `TEST_REFERENCE_ONLY:808:${i}:`)));
    refs[2].dependency = { classification: "dependent", references: [refs[0].referenceId, refs[1].referenceId] };
    f.request.references = refs;
    const artifact = prepareResearchCalibration(f);
    refs.reverse(); refs[0].dependency.references.reverse();
    expect(prepareResearchCalibration(f).serialization).toBe(artifact.serialization);
    refs[0].dependency.references.push(refs[0].dependency.references[0]);
    expect(() => prepareResearchCalibration(f)).toThrow("D08_CALIBRATION_LEAKAGE");
  });
  it("a favorable eligibility label cannot conceal contradictory canonical states", () => {
    const f = completeResearchFixture(77);
    expect(executeResearch(f).metric.eligibleCases).toBe(1);
    reviseResearch(f, m => { m.eligibility.states.contradictory_input = true; });
    expect(executeResearch(f).metric.eligibleCases).toBe(0);
  });
  it.each(["gate", "status", "parameters", "dataset", "split", "seed", "preprocessing", "software"] as const)(
    "rehashed forged calibration %s cannot pass exact reconstruction", key => {
      const p: any = JSON.parse(serializeResearch(prepareResearchCalibration(researchFixture())));
      if (key === "gate") p.artifact.gate.calibration = "CALIBRATED";
      if (key === "status") p.artifact.status = "PHYSICALLY_CALIBRATED";
      if (key === "parameters") p.artifact.parameterValues = [1];
      const field = { dataset: "datasetId", split: "splitId", seed: "seed", preprocessing: "preprocessing", software: "softwareVersion" } as const;
      if (key in field) p.artifact.pins[field[key as keyof typeof field]] = key === "seed" ? 999 : "altered";
      p.serialization = serializeResearch(p.artifact);
      p.hash = createHash("sha256").update(p.serialization).digest("hex");
      expect(() => verifyCalibrationSerialization(serializeResearch(p))).toThrow();
    });
  it("a consistently reauthored research artifact is not origin authentication or a held-out lock", () => {
    const f = researchFixture(), lock = lockResearchProtocol(f), original = prepareResearchCalibration(f);
    f.request.pins.seed = 99;
    const reauthored = prepareResearchCalibration(f);
    expect(reauthored.hash).not.toBe(original.hash);
    expect(verifyCalibrationSerialization(serializeResearch(reauthored)).artifact.gate.productionAuthorization)
      .toBe("PRODUCTION_AUTHORIZATION_NOT_ESTABLISHED");
    expect(() => verifyResearchLock(lock, f)).toThrow("D08_POSTHOC_CHANGE_REJECTED");
  });
  it.each(["candidateId", "candidateVersion", "manifestHash", "configuration", "target", "domain", "metric", "seed", "splitId", "references"] as const)(
    "locked protocol rejects a concrete post-lock %s mutation", key => {
      const f = researchFixture(); rows(f)[0].role = "HELD_OUT";
      const lock = lockResearchProtocol(f), g = structuredClone(f);
      if (key === "candidateId") g.candidateId = "research_abstention_heavy";
      else if (key === "candidateVersion") g.candidateVersion = "2.0.0";
      else if (key === "manifestHash") g.request.manifestHash += "0";
      else if (key === "configuration") reviseResearch(g, raw => { raw.configuration.revision = { state: "present", value: "99" }; });
      else if (key === "metric") g.request.metric = { version: "research-metric/1", kind: "absolute_error", applicability: "PHYSICAL_REFERENCE_REQUIRED" };
      else if (key === "references") withReference(g);
      else (g.request.pins as any)[key] = key === "seed" ? 999 : key === "target" ? "uncertainty" : key === "domain" ? "fluids" : "other";
      expect(() => verifyResearchLock(lock, g)).toThrow("D08_POSTHOC_CHANGE_REJECTED");
      expect(verifyResearchLock(lock, structuredClone(f))).toBe(true);
      expect(() => verifyResearchLock(structuredClone(lock), f)).toThrow("D08_POSTHOC_CHANGE_REJECTED");
    });
  it("simultaneous same-input runs are deterministic and different locks/indexes remain isolated", async () => {
    expect(Object.isFrozen(researchIdentityKinds)).toBe(true);
    expect(() => (researchIdentityKinds as any).pop()).toThrow();
    const f = researchFixture();
    const captures = await Promise.all(Array.from({ length: 8 }, async () => serializeResearch(executeResearch(structuredClone(f)))));
    expect(new Set(captures).size).toBe(1);
    const other = researchFixture(99), lock = lockResearchProtocol(f);
    expect(() => verifyResearchLock(lock, other)).toThrow();
    const a = createResearchLeakageIndex(f.request.pins.evaluatedAt), b = createResearchLeakageIndex(f.request.pins.evaluatedAt);
    a.add(researchRow()); b.add(researchRow(99));
    const repeated = researchRow(2, "HELD_OUT"); repeated.identities.motorcycle = researchRow().identities.motorcycle; a.add(repeated);
    expect(a.finish().status).toBe("LEAKAGE_DETECTED"); expect(b.finish().status).toBe("STRUCTURAL_ONLY");
  });
  it.each(["__proto__", "constructor", "prototype"])("rejects unexpected prototype-style field %s without changing prototypes", key => {
    const f = researchFixture();
    Object.defineProperty(f.request, key, { enumerable: true, value: { polluted: true } });
    expect(() => executeResearch(f)).toThrow();
    expect(Object.getPrototypeOf(f.request)).toBe(Object.prototype);
    expect(({} as any).polluted).toBeUndefined();
  });
});
