import { describe, expect, it } from "vitest";
import { evaluateUsageEvidence, inspectUsageBulk, parseUsageTransport, usageClasses, usageStatuses } from "../lib/usageEvidenceBoundary";
import { serializeResearch } from "../lib/candidateModelFramework";
import { MAX_ROUTE_POINTS } from "../lib/privateHistory";
import { routePoints, usageCases, usageFixture, type UsageFixture } from "./usageEvidenceFixtures";
const run = (f = usageFixture()) => evaluateUsageEvidence(f.input, f.request, f.sources);
const abstains = (f: UsageFixture) => expect(run(f).assessments[0].metadataEligible).toBe(false);
function boundary(result: ReturnType<typeof run>) {
  expect(result.physicalCondition).toBe("NOT_ESTABLISHED");
  expect(result.physicalValue).toBeNull(); expect(result.wear).toBeNull();
  expect(result.brakeCondition).toBeNull(); expect(result.engineCondition).toBeNull();
  expect(result.domainContributions).toEqual([]);
  expect(result.productionEligibility).toBe("NOT_ESTABLISHED");
  expect(result.assessments.every((a) => !a.independenceBenefit)).toBe(true);
  expect(result.provenance.every((p) => p.authority === "not_established" && p.verification === "unverified")).toBe(true);
  expect(result.telemetryAbsence).toBe("unknown"); expect(result.routeAbsence).toBe("unknown");
}
function alias(f: UsageFixture) {
  f.sources.push({ ...structuredClone(f.sources[0]), id: "alias", lineage: [f.sources[0].id], dependency: "copied" });
}
describe("D06 structural evidence and provenance", () => {
  it("admits recorded metadata without physical authority; exposes all nineteen classes", () => {
    const r = run(); expect(r.assessments[0].metadataEligible).toBe(true); boundary(r);
    expect(r.classes).toHaveLength(19); expect(r.provenance[0].calibration).toBe("unknown");
    expect(r.classes.find((c) => c.class === "engine_telemetry")?.support).toBe("unsupported");
  });
  it.each(usageClasses)("class %s has explicit context-only or unsupported semantics", (c) => {
    const f = usageFixture(); f.sources[0].class = c; f.sources[0].measurement = null;
    f.request.requests[0].class = c; boundary(run(f));
    if (run(f).classes.find((s) => s.class === c)?.support === "unsupported") abstains(f);
  });
  it.each(usageStatuses)("preserves %s without negative evidence", (status) => {
    const f = usageFixture(); f.request.requests[0].status = status;
    expect(run(f).assessments[0].declaredStatus).toBe(status);
    if (status !== "available") abstains(f); boundary(run(f));
  });
  it.each(["device_observed", "app_reported", "provider_imported", "owner_entered", "ocr_extracted", "ai_derived", "external_record"] as const)(
    "retains %s source kind without authentication", (kind) => {
      const f = usageFixture(); f.sources[0].sourceKind = kind; const r = run(f);
      expect(r.provenance[0].sourceKind).toBe(kind); boundary(r);
      expect(r.provenance[0].representation).toBe(kind === "owner_entered" ? "reported_claim" :
        ["ocr_extracted", "ai_derived"].includes(kind) ? "derived_interpretation" : "recorded_report");
    });
  it.each(["exact", "approximate", "delayed", "unknown", "redacted"] as const)("never discloses %s location", (precision) => {
    const f = usageFixture(); f.sources[0].precision = precision; f.sources[0].points = [...routePoints(3)];
    const text = JSON.stringify(run(f)); expect(text).not.toContain("latitude"); expect(text).not.toContain("longitude");
    expect(text).not.toContain('"points"'); expect(text).not.toContain('"samples"');
  });
  it.each(["home_private", "owner_private", "deleted", "revoked", "passport", "unknown"] as const)("privacy %s cannot disclose route", (privacy) => {
    const f = usageFixture(); f.sources[0].privacy = privacy; f.sources[0].points = [...routePoints(2)];
    expect(JSON.stringify(run(f))).not.toContain("latitude");
    if (!["home_private", "owner_private"].includes(privacy)) abstains(f);
  });
  it("has exact decimal equality, not binary float or numeric-unit guessing", () => {
    const f = usageFixture(); f.sources[0].measurement!.value = "0001.23400";
    f.sources.push({ ...structuredClone(f.sources[0]), id: "second", measurement: { type: "distance", value: "1.234", unit: "km" } });
    expect(run(f).provenance.every((p) => !p.reasons.includes("SOURCE_VALUE_CONFLICT"))).toBe(true);
    f.sources[1].measurement!.value = "1.23400000000000000000000001";
    expect(run(f).provenance.every((p) => p.reasons.includes("SOURCE_VALUE_CONFLICT"))).toBe(true);
  });
  it("separates current odometer and GPS distance greater/less without winner or writes", () => {
    for (const value of ["0", "0.001", "99999999999999999999"]) {
      const f = usageFixture(), before = serializeResearch(f.input); f.sources[0].measurement!.value = value;
      const r = run(f); expect(r.odometer.authority).toBe("application_current_value");
      expect(r.rideDistanceAuthority.semantic).toBe("ride_distance");
      expect(r.rideDistanceAuthority.authority).toBe("not_established");
      expect(serializeResearch(f.input)).toBe(before); boundary(r);
    }
  });
  it("canonical mileage source cannot be relabeled ride distance", () => {
    const f = usageFixture(); f.sources[0].collection = "canonical_observation"; abstains(f);
    expect(run(f).provenance[0].reasons).toContain("ODOMETER_NOT_RIDE_DISTANCE");
  });
  it("does not attribute ambient weather altitude rain or highway exposure to domains", () => {
    for (const c of ["ambient_temperature", "weather_context", "elevation", "road_surface_context", "gps_derived_context"] as const) {
      const f = usageFixture(); f.sources[0].class = c; f.sources[0].measurement = null; f.request.requests[0].class = c; boundary(run(f));
    }
  });
  it("empty telemetry/routes/failure history establishes neither normal nor absence of exposure", () => {
    const f = usageFixture(); f.sources = []; boundary(run(f)); abstains(f);
  });
  it("unknown ancestry withholds independence and invalid origins cannot be laundered", () => {
    const f = usageFixture(); alias(f); f.sources[0].ownershipEpoch = "old"; f.request.requests[0].sourceRefs = ["alias"];
    expect(run(f).assessments[0].reasons).toContain("EPOCH_NOT_ESTABLISHED"); abstains(f);
  });
  it("provider/device/source versions preserved but not promoted", () => {
    const f = usageFixture(); Object.assign(f.sources[0], { providerId: "provider-a", deviceId: "device-a", sourceVersion: "revision-2" });
    const r = run(f); expect(r.provenance[0]).toMatchObject({ providerId: "provider-a", deviceId: "device-a", sourceVersion: "revision-2" }); boundary(r);
  });
});
describe("D06 time and conflict distinctions", () => {
  it("clock drift is explicit; recordedAt never substitutes for observedAt", () => {
    const f = usageFixture(); f.sources[0].observedAt = null; abstains(f);
    expect(run(f).provenance[0].observedAt).toBeNull();
    f.sources[0].observedAt = "2024-01-03T00:00:00Z";
    f.sources[0].endedAt = "2024-01-03T01:00:00Z";
    expect(run(f).assessments[0].reasons).toContain("CLOCK_ORDER_CONTRADICTION");
  });
  it("late arriving observations preserve both coordinates without freshness thresholds", () => {
    const f = usageFixture(); f.sources[0].recordedAt = "2024-05-01T00:00:00Z";
    expect(run(f).assessments[0].metadataEligible).toBe(true);
    expect(run(f).provenance[0].observedAt).toBe("2024-01-02T00:00:00.000000Z");
  });
  it("microsecond future observation, acquisition, record, effective and end each abstain", () => {
    for (const key of ["observedAt", "acquiredAt", "recordedAt", "effectiveAt", "endedAt"] as const) {
      const f = usageFixture(); f.sources[0][key] = "2024-06-01T00:00:00.000001Z";
      if (key === "observedAt") f.sources[0].endedAt = null;
      abstains(f); expect(run(f).assessments[0].reasons).toContain("FUTURE_TIME");
    }
  });
  it("negative interval rejects; zero and extremely long declared duration invent no tolerance", () => {
    const f = usageFixture(); f.sources[0].endedAt = "2024-01-01T00:00:00Z"; expect(() => run(f)).toThrow("D06_NEGATIVE_INTERVAL");
    for (const value of ["0", "1000000000000000000000000000"]) {
      const g = usageFixture(); g.sources[0].class = "duration"; g.request.requests[0].class = "duration";
      g.sources[0].measurement = { type: "duration", value, unit: "s" };
      expect(run(g).assessments[0].metadataEligible).toBe(true); boundary(run(g));
    }
  });
  it("overlapping recorded intervals are not a new adjudication policy", () => {
    const f = usageFixture(); f.sources.push({ ...structuredClone(f.sources[0]), id: "overlap",
      observedAt: "2024-01-02T00:30:00Z", endedAt: "2024-01-02T01:30:00Z" });
    expect(run(f).assessments[0].metadataEligible).toBe(true);
  });
  it.each(["owner_entered", "device_observed", "provider_imported", "external_record"] as const)(
    "same-time conflicting %s values retain both sources and no winner", (kind) => {
      const f = usageFixture(); f.sources.push({ ...structuredClone(f.sources[0]), id: "conflict", sourceKind: kind,
        deviceId: "device-b", providerId: "provider-b", sourceVersion: "other-version",
        measurement: { type: "distance", value: "2", unit: "km" } });
      const r = run(f); expect(r.provenance).toHaveLength(2);
      expect(r.provenance.every((p) => p.reasons.includes("SOURCE_VALUE_CONFLICT"))).toBe(true); abstains(f);
    });
  it("different timestamps do not fabricate contradictory measurements", () => {
    const f = usageFixture(); f.sources.push({ ...structuredClone(f.sources[0]), id: "later",
      observedAt: "2024-01-02T00:01:00Z", measurement: { type: "distance", value: "2", unit: "km" } });
    expect(run(f).provenance.every((p) => !p.reasons.includes("SOURCE_VALUE_CONFLICT"))).toBe(true);
  });
  it("two traces disagree and provider metadata conflict are separately diagnosed", () => {
    const f = usageFixture(); f.sources[0].points = [...routePoints(1)];
    f.sources.push({ ...structuredClone(f.sources[0]), id: "second", sourceVersion: "other", providerId: "other-provider",
      points: [{ latitude: 10, longitude: 20, timestamp: f.sources[0].observedAt }] });
    const r = run(f);
    expect(r.provenance.every((p) => p.reasons.includes("SOURCE_METADATA_CONFLICT") && p.reasons.includes("GPS_TRACE_CONFLICT"))).toBe(true);
    expect(r.assessments[0].metadataEligible).toBe(false);
  });
  it("zero interval valid; missing route is not recorded route or no exposure", () => {
    const f = usageFixture(); f.sources[0].endedAt = f.sources[0].observedAt;
    expect(run(f).assessments[0].metadataEligible).toBe(true);
    f.sources[0].class = "route"; f.sources[0].measurement = null; f.request.requests[0].class = "route";
    expect(run(f).assessments[0].reasons).toContain("ROUTE_MISSING"); boundary(run(f));
  });
  it("conflicting GPS trace positions at duplicate timestamp abstain without route output", () => {
    const f = usageFixture(); f.sources[0].points = [...routePoints(1), { latitude: 1, longitude: 1, timestamp: "2024-01-02T00:00:00Z" }];
    expect(run(f).assessments[0].reasons).toContain("GPS_TRACE_CONFLICT");
  });
  it("duplicate sample IDs with different values and equal-time different IDs distinguish conflicts", () => {
    const f = usageFixture(), s = f.sources[0]; const v = { id: "sample", observedAt: s.observedAt, measurement: s.measurement! };
    s.samples = [v, { ...v, measurement: { ...v.measurement, value: "2" } }];
    expect(run(f).assessments[0].reasons).toEqual(expect.arrayContaining(["DUPLICATE_SAMPLE_CONFLICT", "SAME_TIME_VALUE_CONFLICT"]));
    s.samples[1].id = "different";
    expect(run(f).assessments[0].reasons).not.toContain("DUPLICATE_SAMPLE_CONFLICT");
    expect(run(f).assessments[0].reasons).toContain("SAME_TIME_VALUE_CONFLICT");
  });
  it("cross-epoch interval and revised configuration withhold, never copy current pins", () => {
    const f = usageFixture(); f.sources[0].configurationRevision = "revision-during-ride"; abstains(f);
    f.sources[0].observedAt = "1900-01-01T00:00:00Z";
    expect(run(f).assessments[0].reasons).toContain("CROSS_EPOCH_INTERVAL");
  });
});
describe("D06 seeded streaming properties", () => {
  it("256 valid and 256 invalid/sparse/conflicting seeded cases; order/aliases/domain/epoch/physical invariants", () => {
    let valid = 0, invalid = 0;
    const changes: ((f: UsageFixture) => void)[] = [
      (f) => { f.sources[0].ownershipEpoch = "previous"; },
      (f) => { f.sources[0].motorcycleId = "foreign"; },
      (f) => { f.sources[0].measurement!.unit = null; },
      (f) => { f.sources[0].observedAt = null; },
      (f) => { f.sources[0].recordedAt = "2099-01-01T00:00:00Z"; },
      (f) => { f.sources[0].conflict = "conflicting"; },
      (f) => { f.sources = []; },
      (f) => { f.sources[0].privacy = "revoked"; },
    ];
    for (const f of usageCases(256)) {
      expect(run(f).assessments[0].metadataEligible).toBe(true); boundary(run(f)); valid++;
      alias(f); const expected = run(f).assessments; f.sources.reverse();
      expect(run(f).assessments).toEqual(expected);
      f.sources.reverse(); changes[invalid % changes.length](f); abstains(f); boundary(run(f)); invalid++;
    }
    expect({ valid, invalid }).toEqual({ valid: 256, invalid: 256 });
  });
  it("million-coordinate generators are lazy; only bounded prefix is consumed", () => {
    const generator = routePoints(1000001); expect(generator.next().value).toMatchObject({ latitude: 0, longitude: 0 });
    const cases = usageCases(1000001); expect(cases.next().value?.sources).toHaveLength(1);
  });
  it("256 additional valid-schema seeded usage/environment/telemetry records span all 19 classes without physical promotion", () => {
    let i = 0; const classes = new Set<string>();
    for (const f of usageCases(256, 20261007)) {
      const c = usageClasses[i++ % usageClasses.length]; classes.add(c);
      f.sources[0].class = c; f.request.requests[0].class = c; f.sources[0].measurement = null;
      if (c === "route") f.sources[0].points = [...routePoints(3)];
      const mappings = { distance: ["distance", "km"], duration: ["duration", "s"], speed_observation: ["speed", "km/h"],
        elevation: ["elevation", "m"], ambient_temperature: ["ambient_temperature", "K"],
        engine_telemetry: ["rpm", "rpm"], battery_telemetry: ["voltage", "V"], tire_pressure_telemetry: ["pressure", "Pa"] } as const;
      if (c in mappings) {
        const [type, unit] = mappings[c as keyof typeof mappings]; f.sources[0].measurement = { type, unit, value: String(i) };
      }
      if (["ambient_temperature", "weather_context", "external_environmental_record"].includes(c)) {
        f.sources[0].collection = "unsupported_capture"; f.sources[0].sourceKind = "external_record";
      } else if (c.endsWith("_telemetry")) {
        f.sources[0].collection = "unsupported_capture"; f.sources[0].sourceKind = "device_observed";
      }
      const r = run(f); boundary(r);
      if (r.classes.find((s) => s.class === c)!.support === "unsupported") expect(r.assessments[0].metadataEligible).toBe(false);
      const before = r.assessments; f.sources.reverse(); expect(run(f).assessments).toEqual(before);
    }
    expect(i).toBe(256); expect(classes.size).toBe(19);
  });
});
const metamorphics: [string, (f: UsageFixture) => void, "preserve" | "abstain" | "throw"][] = [
  ["A reorder telemetry samples", (f) => { const s = f.sources[0]; s.samples = [1, 2].map((n) => ({ id: `s${n}`, observedAt: s.observedAt, measurement: s.measurement! })).reverse(); }, "preserve"],
  ["B reorder route points", (f) => { f.sources[0].points = [...routePoints(4)].reverse(); }, "preserve"],
  ["C duplicate same sample", (f) => { const s = f.sources[0], sample = { id: "same", observedAt: s.observedAt, measurement: s.measurement! }; s.samples = [sample, sample]; }, "preserve"],
  ["D duplicate same ride", (f) => { f.sources.push(structuredClone(f.sources[0])); }, "preserve"],
  ["E derived summary of existing route", (f) => { alias(f); f.sources[1].sourceKind = "ai_derived"; f.sources[1].class = "derived_usage_interpretation"; }, "preserve"],
  ["F owner report to AI summary", (f) => { f.sources[0].sourceKind = "ai_derived"; }, "abstain"],
  ["G remove calibration metadata", (f) => { f.sources[0].calibration = "unknown"; }, "preserve"],
  ["H remove units", (f) => { f.sources[0].measurement!.unit = null; }, "abstain"],
  ["I incompatible units", (f) => { f.sources[0].measurement!.unit = "V"; }, "throw"],
  ["J change ownership epoch", (f) => { f.sources[0].ownershipEpoch = "other"; }, "abstain"],
  ["K move observation time", (f) => { f.sources[0].observedAt = "2099-01-01T00:00:00Z"; f.sources[0].endedAt = null; }, "abstain"],
  ["L add unrelated environmental data", (f) => { alias(f); f.sources[1].class = "weather_context"; f.sources[1].measurement = null; }, "preserve"],
  ["M add route without sensor", (f) => { f.sources[0].points = [...routePoints(10)]; }, "preserve"],
  ["N add weather without mechanical measurement", (f) => { alias(f); f.sources[1].class = "ambient_temperature"; f.sources[1].measurement = null; }, "preserve"],
  ["O forged mechanical-looking field", (f) => { Object.assign(f.sources[0], { health_value: 90 }); }, "throw"],
  ["P conflicting telemetry source", (f) => { f.sources.push({ ...structuredClone(f.sources[0]), id: "conflict", measurement: { type: "distance", value: "2", unit: "km" } }); }, "abstain"],
];
describe("D06 all sixteen metamorphics", () => {
  it.each(metamorphics)("%s", (_name, change, expected) => {
    const f = usageFixture(); const before = run(f); change(f);
    if (expected === "throw") expect(() => run(f)).toThrow();
    else { const result = run(f); boundary(result); expect(result.assessments[0].metadataEligible).toBe(expected === "preserve");
      if (expected === "preserve") expect(result.assessments).toEqual(before.assessments); }
  });
});
const corruptions: [string, (f: UsageFixture) => void, "throw" | "abstain" | "dedup"][] = [
  ["malformed timestamps", (f) => { f.sources[0].observedAt = "2024-02-30T00:00:00Z"; }, "throw"],
  ["invalid time zones", (f) => { f.sources[0].observedAt = "2024-01-02T00:00:00+99:99"; }, "throw"],
  ["negative distance", (f) => { f.sources[0].measurement!.value = "-1"; }, "throw"],
  ["negative duration", (f) => { f.sources[0].measurement = { type: "duration", value: "-1", unit: "s" }; }, "throw"],
  ["impossible coordinates", (f) => { f.sources[0].points = [{ latitude: Infinity, longitude: 0, timestamp: null }]; }, "throw"],
  ["invalid latitude longitude", (f) => { f.sources[0].points = [{ latitude: 91, longitude: 181, timestamp: null }]; }, "throw"],
  ["duplicate points", (f) => { const p = [...routePoints(1)][0]; f.sources[0].points = [p, p]; }, "dedup"],
  ["huge routes", (f) => { f.sources[0].points = [...routePoints(MAX_ROUTE_POINTS + 1)]; }, "throw"],
  ["huge telemetry streams", (f) => { f.sources[0].samples = Array(10001).fill({ id: "s", observedAt: null, measurement: f.sources[0].measurement }); }, "throw"],
  ["malformed device IDs", (f) => { f.sources[0].deviceId = "../../ device"; }, "throw"],
  ["invalid units", (f) => { f.sources[0].measurement!.unit = "volts" as any; }, "throw"],
  ["unsupported units", (f) => { f.sources[0].measurement!.unit = "mph" as any; }, "throw"],
  ["null units", (f) => { f.sources[0].measurement!.unit = null; }, "abstain"],
  ["duplicate sample IDs", (f) => { const s = f.sources[0]; s.samples = ["1", "2"].map((value) => ({ id: "s", observedAt: s.observedAt, measurement: { ...s.measurement!, value } })); }, "abstain"],
  ["invalid source lineage", (f) => { f.sources[0].lineage = ["missing"]; }, "throw"],
  ["forged authority fields", (f) => { Object.assign(f.sources[0], { physical_truth: true }); }, "throw"],
  ["invalid ownership epochs", (f) => { f.sources[0].ownershipEpoch = "" ; }, "throw"],
  ["invalid component references", (f) => { Object.assign(f.request.requests[0], { componentId: "foreign" }); }, "throw"],
  ["malformed measurement types", (f) => { f.sources[0].measurement!.type = "engine_wear" as any; }, "throw"],
  ["broken hashes", (f) => { f.request.manifestHash = "broken"; }, "throw"],
  ["duplicate JSON keys", (f) => { parseUsageTransport(serializeResearch(f.request).replace('"schemaVersion":', '"schemaVersion":"health-usage-d06/1","schemaVersion":')); }, "throw"],
  ["cyclic dependency", (f) => { f.sources[0].lineage = [f.sources[0].id]; }, "throw"],
  ["excessive depth", (f) => { let deep: any = {}; for (let i = 0; i < 40; i++) deep = { deep }; Object.assign(f.sources[0], { deep }); }, "throw"],
  ["excessive nodes", (f) => { f.sources = Array(257).fill(f.sources[0]); }, "throw"],
  ["enormous strings", (f) => { f.sources[0].providerId = "x".repeat(16385); }, "throw"],
  ["invalid provider versions", (f) => { f.sources[0].sourceVersion = "bad version!"; }, "throw"],
];
describe("D06 all twenty-six malformed categories", () => {
  it.each(corruptions)("%s", (_name, change, expected) => {
    // Deterministic repeated input diversity, not coverage-guided fuzzing.
    for (let seed = 1; seed <= 4; seed++) {
      const f = usageFixture(seed);
      if (expected === "throw") expect(() => { change(f); run(f); }).toThrow();
      else { change(f); boundary(run(f)); expect(run(f).assessments[0].metadataEligible).toBe(expected === "dedup"); }
    }
  });
  it("strict authority fields reject true false null at every source envelope", () => {
    for (const key of ["manufacturer", "calibrated", "verified", "authoritative", "measured", "physical_truth",
      "exact_sensor", "engine_sensor", "brake_sensor", "tire_sensor", "health_value", "causal"])
      for (const value of [true, false, null]) {
        const f = usageFixture(); Object.assign(f.sources[0], { [key]: value }); expect(() => run(f)).toThrow();
      }
  });
  it("descriptor-first inspection rejects hidden/accessor/prototype/cycle and sparse arrays without invoking accessors", () => {
    let calls = 0; const f = usageFixture();
    Object.defineProperty(f.sources[0], "deviceId", { enumerable: true, get: () => { calls++; return "forged"; } });
    expect(() => run(f)).toThrow(); expect(calls).toBe(0);
    for (const bad of [Object.create({}), [, 1], Object.defineProperty({}, "x", { value: true }), { x: undefined }])
      expect(() => inspectUsageBulk(bad)).toThrow();
    const cyclic: any = {}; cyclic.self = cyclic; expect(() => inspectUsageBulk(cyclic)).toThrow();
  });
  it("lineage depth limit cannot be bypassed by presenting ancestors before descendants", () => {
    const f = usageFixture(), root = f.sources[0];
    f.sources = Array.from({ length: 36 }, (_, i) => ({ ...structuredClone(root), id: `chain-${i}`,
      lineage: i ? [`chain-${i - 1}`] : [], dependency: i ? "derived" : "original_record" }));
    expect(() => run(f)).toThrow("D06_LINEAGE_CYCLE_OR_DEPTH");
    f.sources.reverse(); expect(() => run(f)).toThrow("D06_LINEAGE_CYCLE_OR_DEPTH");
  });
  it("the existing maximum legitimate route is bounded separately from D04/D05 semantic graph budgets", () => {
    const f = usageFixture(); f.sources[0].points = [...routePoints(MAX_ROUTE_POINTS)];
    expect(run(f).assessments[0].metadataEligible).toBe(true); boundary(run(f));
  });
  it("canonical request and manifest bytes verified, not repaired", () => {
    const f = usageFixture(); expect(parseUsageTransport(serializeResearch({ ...f.request, evaluatedAt: "2024-06-01T00:00:00.000000Z" }))).toBeDefined();
    expect(() => parseUsageTransport(JSON.stringify(f.request))).toThrow();
    f.input.serialization += " "; expect(() => run(f)).toThrow();
  });
  it("response set ordering uses canonical code-unit order, not host locale collation", () => {
    const f = usageFixture(), source = f.sources[0];
    f.sources = [{ ...source, id: "a" }, { ...source, id: "A" }];
    f.request.requests = f.sources.map((s) => ({ key: s.id, class: s.class, sourceRefs: [s.id], status: "available" }));
    const r = run(f);
    expect(r.assessments.map((a) => a.key)).toEqual(["A", "a"]);
    expect(r.provenance.map((p) => p.sourceId)).toEqual(["A", "a"]);
  });
});