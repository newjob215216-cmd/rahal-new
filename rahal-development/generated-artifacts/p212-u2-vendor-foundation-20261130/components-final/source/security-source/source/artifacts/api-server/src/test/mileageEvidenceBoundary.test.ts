import { expect, it } from "vitest";
import { evaluateMileageEvidence, mileageLayers, mileageRecordTypes, parseMileageTransport, parseMileageRequest } from "../lib/mileageEvidenceBoundary";
import { serializeResearch } from "../lib/candidateModelFramework";
import { decimal } from "../lib/canonicalHealthInputManifest";
import { addMileage, mileageCases, mileageFixture, proposal, type MileageFixture } from "./mileageEvidenceFixtures";
const assess = (f = mileageFixture()) => evaluateMileageEvidence(f.input, f.request, f.sources);
const safe = (f: MileageFixture) => {
  const r = assess(f);
  expect(r.winner).toBeNull(); expect(r.canWriteCurrentMileage).toBe(false); expect(r.canApproveCorrection).toBe(false);
  expect(r.authenticatedOdometerTruth).toBe("NOT_ESTABLISHED"); expect(r.physicalHealth).toBe("NOT_ESTABLISHED");
  expect(r.provenance.every((s) => s.authority === "not_established" && !s.approvedCorrection && !s.independenceBenefit)).toBe(true);
  return r;
};
it.each(mileageRecordTypes)("explicit record semantics: %s", (kind) => {
  const f = mileageFixture(); f.sources[0].kind = kind;
  if (kind === "authoritative_current_mileage") expect(() => assess(f)).toThrow("D07_CURRENT_SERVER_ONLY");
  else {
    if (kind === "correction_proposal") { f.sources[0].proposal = { reason: "claim", proposedAt: f.request.evaluatedAt, supportingRefs: [] }; }
    expect(safe(f).provenance[0].semantic).toBe(kind);
  }
});
it.each(mileageLayers)("authority layer never authenticates: %s", (layer) => {
  const f = mileageFixture(); f.sources[0].layer = layer; safe(f);
});
it("768 seeded streaming cases: 256 valid, 256 adverse, 256 cross-source/unit", () => {
  let n = 0;
  for (const f of mileageCases(256)) {
    expect(safe(f).provenance[0].metadataEligible).toBe(true);
    expect(assess({ ...f, sources: [...f.sources].reverse() })).toEqual(assess(f));
    addMileage(f, { id: f.sources[0].id, recordId: f.sources[0].recordId });
    expect(assess(f).provenance).toHaveLength(1); n++;
  }
  for (const f of mileageCases(256, 13)) {
    switch (n % 4) {
      case 0: f.sources[0].motorcycleId = "foreign"; break;
      case 1: f.sources[0].ownershipEpoch = "previous"; break;
      case 2: f.sources[0].unit = null; break;
      default: addMileage(f, { value: "99999999" });
    }
    expect(safe(f).provenance.every((s) => !s.metadataEligible)).toBe(true); n++;
  }
  const types = ["document", "workshop", "device", "maintenance", "ai", "ocr", "manufacturer", "import"] as const;
  for (const f of mileageCases(256, 29)) {
    f.sources[0].sourceType = types[n % types.length];
    f.sources[0].unit = n % 2 ? "mi" : "km";
    const r = safe(f); expect(r.provenance[0].unit).toBe(f.sources[0].unit);
    expect(r.provenance[0].value).toBe(decimal(f.sources[0].value!));
    n++;
  }
  expect(n).toBe(768);
  expect(mileageCases(1000000).next().done).toBe(false);
});
const pairs = [
  ["owner/document", "owner", "document"], ["owner/workshop", "owner", "workshop"],
  ["document/workshop", "document", "workshop"], ["GPS/odometer", "gps", "owner"],
  ["two documents", "document", "document"], ["two workshops", "workshop", "workshop"],
  ["two owners", "owner", "owner"], ["device/owner", "device", "owner"], ["import/local", "import", "owner"],
] as const;
it.each(pairs)("conflict matrix %s", (_, a, b) => {
  const f = mileageFixture(); f.sources[0].sourceType = a; addMileage(f, { sourceType: b, value: "10004" });
  const r = safe(f);
  expect(r.provenance.every((s) => s.conflict === (a === "gps" ? "NO_CONFLICT" : "CONFLICT"))).toBe(true);
});
const matrix: [string, (f: MileageFixture) => void, string][] = [
  ["current/historical", (f) => { f.sources[0].kind = "historical_mileage_context"; }, ""],
  ["same time different", (f) => { addMileage(f, { value: "10004" }); }, "SAME_TIME_VALUE_CONFLICT"],
  ["same source duplicate", (f) => { f.sources.push(structuredClone(f.sources[0])); }, ""],
  ["different units", (f) => { addMileage(f, { unit: "mi" }); }, "UNIT_CONVERSION_NOT_ESTABLISHED"],
  ["missing unit", (f) => { f.sources[0].unit = null; }, "UNIT_MISSING"],
  ["foreign motorcycle", (f) => { f.sources[0].motorcycleId = "foreign"; }, "FOREIGN_MOTORCYCLE"],
  ["different epochs", (f) => { f.sources[0].ownershipEpoch = "previous"; }, "EPOCH_NOT_ESTABLISHED"],
  ["different configuration", (f) => { f.sources[0].configurationId = "other-model"; }, "CONFIGURATION_NOT_ESTABLISHED"],
  ["future mileage", (f) => { f.sources[0].observedAt = "2099-01-01T00:00:00Z"; }, "FUTURE_TIME"],
  ["old history", (f) => { f.sources[0].observedAt = "1900-01-01T00:00:00Z"; }, "HISTORICAL_EPOCH_UNRESOLVED"],
  ["proposal/current", (f) => { proposal(f); }, ""],
];
it.each(matrix)("conflict matrix %s", (_, transform, reason) => {
  const f = mileageFixture(); transform(f); const r = safe(f);
  if (reason) expect(r.provenance.some((p) => p.reasons.includes(reason))).toBe(true);
  expect(r.operational).toEqual(assess().operational);
});
const metamorphic: [string, (f: MileageFixture) => void, (r: ReturnType<typeof assess>, f: MileageFixture) => void][] = [
  ["A reorder", (f) => { addMileage(f); f.sources.reverse(); }, (r, f) => expect(r).toEqual(assess({ ...f, sources: [...f.sources].reverse() }))],
  ["B duplicate", (f) => { f.sources.push(structuredClone(f.sources[0])); }, (r) => expect(r.provenance).toHaveLength(1)],
  ["C document alias", (f) => { addMileage(f, { sourceType: "document", dependency: "copied", lineage: [f.sources[0].id] }); }, (r) => expect(r.provenance.some((p) => p.reasons.includes("DEPENDENT_OR_UNKNOWN_ORIGIN"))).toBe(true)],
  ["D duplicate ride", (f) => { f.sources[0].kind = "ride_distance"; f.sources.push(structuredClone(f.sources[0])); }, (r) => expect(r.provenance).toHaveLength(1)],
  ["E miles without approved conversion", (f) => { addMileage(f, { value: "6213.7", unit: "mi" }); }, (r) => expect(r.conversion).toBe("NOT_ESTABLISHED")],
  ["F remove unit", (f) => { f.sources[0].unit = null; }, (r) => expect(r.provenance[0].metadataEligible).toBe(false)],
  ["G incompatible unit", (f) => { (f.sources[0] as any).unit = "V"; }, () => {}],
  ["H add proposal", (f) => { proposal(f); }, (r) => expect(r.provenance.some((p) => p.adjudication === "ADJUDICATION_PENDING")).toBe(true)],
  ["I remove proposal", (f) => { proposal(f); f.sources.pop(); }, (r) => expect(r.provenance).toHaveLength(1)],
  ["J add conflict", (f) => { addMileage(f, { value: "10001" }); }, (r) => expect(r.provenance.every((p) => p.conflict === "CONFLICT")).toBe(true)],
  ["K remove conflict", (f) => { addMileage(f, { value: "10001" }); f.sources.pop(); }, (r) => expect(r.provenance[0].conflict).toBe("NO_CONFLICT")],
  ["L epoch", (f) => { f.sources[0].ownershipEpoch = "old"; }, (r) => expect(r.provenance[0].metadataEligible).toBe(false)],
  ["M identity", (f) => { f.sources[0].motorcycleId = "same-model-other-VIN"; }, (r) => expect(r.provenance[0].value).toBeNull()],
  ["N observation time", (f) => { f.sources[0].observedAt = null; }, (r) => expect(r.provenance[0].reasons).toContain("OBSERVATION_TIME_MISSING")],
  ["O maintenance", (f) => { addMileage(f, { sourceType: "maintenance", kind: "documented_mileage" }); }, (r) => expect(r.operational).toEqual(assess().operational)],
  ["P GPS", (f) => { addMileage(f, { sourceType: "gps", value: "5" }); }, (r) => expect(r.provenance.find((p) => p.sourceType === "gps")!.semantic).toBe("ride_distance")],
  ["Q AI duplicate", (f) => { addMileage(f, { sourceType: "ai", lineage: [f.sources[0].id], dependency: "derived" }); }, (r) => expect(r.provenance.find((p) => p.sourceType === "ai")!.metadataEligible).toBe(false)],
  ["R workshop", (f) => { addMileage(f, { sourceType: "workshop", layer: "workshop_reported" }); }, (r) => expect(r.operational).toEqual(assess().operational)],
  ["S manufacturer field", (f) => { (f.sources[0] as any).manufacturer_verified = true; }, () => {}],
];
it.each(metamorphic)("metamorphic %s", (name, change, check) => {
  const f = mileageFixture(); change(f);
  if (name.startsWith("G ") || name.startsWith("S ")) expect(() => assess(f)).toThrow();
  else check(safe(f), f);
});
it.each([
  [["10000", "10050", "10100"], ["INCREASE_REPORTED", "INCREASE_REPORTED"]],
  [["10000", "9950"], ["DECREASE_UNRESOLVED"]], [["10000", "5000"], ["DECREASE_UNRESOLVED"]],
  [["10000", "10000"], ["EQUAL_REPORTED"]], [["10000", null, "10100"], ["INCREASE_REPORTED"]],
  [["10000", "10100", "10050"], ["INCREASE_REPORTED", "DECREASE_UNRESOLVED"]],
])("monotonicity does not invent explanation: %j", (values, expected) => {
  const f = mileageFixture();
  f.sources = values.map((value, i) => ({ ...f.sources[0], id: `r${i}`, recordId: `r${i}`, value,
    observedAt: `2024-01-0${i + 2}T00:00:00Z`, recordedAt: null }));
  expect(safe(f).transitions.map((t) => t.classification)).toEqual(expected);
});
it("GPS 5 km / odo 10000 ->10004 / GPS 5 km never proposes or corrects", () => {
  const f = mileageFixture(); addMileage(f, { value: "10004", observedAt: "2024-01-03T00:00:00Z", recordedAt: null });
  for (const value of ["5", "3", "0", "50000"]) addMileage(f, { kind: "ride_distance", sourceType: "gps", value });
  expect(safe(f).transitions.map((t) => t.classification)).toEqual(["INCREASE_REPORTED"]);
  expect(safe(f).provenance.every((p) => p.proposal === null)).toBe(true);
});
it.each(["owner", "document", "workshop", "manufacturer", "unknown"] as const)("replacement claim %s remains unauthenticated", (replacementClaim) => {
  const f = mileageFixture(); f.sources[0].replacementClaim = replacementClaim;
  expect(safe(f).provenance[0].reasons).toContain("REPLACEMENT_CLAIM_NOT_AUTHENTICATED");
});
it("exact decimals beyond IEEE precision remain distinguishable; no implicit units/times", () => {
  const f = mileageFixture(); f.sources[0].value = "9007199254740992.000000000000001";
  addMileage(f, { value: "9007199254740992.000000000000002" });
  expect(safe(f).provenance.every((p) => p.conflict === "CONFLICT")).toBe(true);
  f.sources[0].observedAt = null;
  expect(safe(f).provenance[0].observedAt).toBeNull();
});
it("normalized duplicate spellings retain originals without last-source winner", () => {
  const f = mileageFixture(); f.sources[0].value = "10000.00";
  f.sources.push({ ...structuredClone(f.sources[0]), value: "10000.0" });
  const result = safe(f);
  expect(result.provenance[0].originalValues).toEqual(["10000.0", "10000.00"]);
  f.sources.reverse(); expect(assess(f)).toEqual(result);
});
it("stored previous/proposed disagreement remains conflict even without historical pins", () => {
  const f = mileageFixture(), p = proposal(f);
  p.previousValue = "10000"; p.ownershipEpoch = null; p.configurationRevision = null; p.observedAt = null;
  expect(safe(f).provenance.find((s) => s.id === p.id)).toMatchObject({
    conflict: "CONFLICT", adjudication: "ADJUDICATION_PENDING", approvedCorrection: false,
  });
});
const fuzz: [string, (f: MileageFixture) => void, string?][] = [
  ["null", (f) => { (f as any).sources = null; }],
  ["NaN", (f) => { f.sources[0].value = "NaN"; }],
  ["Infinity", (f) => { (f.sources[0] as any).value = Infinity; }],
  ["negative mileage", (f) => { f.sources[0].value = "-1"; }],
  ["negative distance", (f) => { f.sources[0].kind = "ride_distance"; f.sources[0].value = "-1"; }],
  ["invalid decimal", (f) => { f.sources[0].value = "1,000"; }],
  ["precision", (f) => { f.sources[0].value = "0." + "1".repeat(33); }],
  ["invalid unit", (f) => { (f.sources[0] as any).unit = "gallon"; }],
  ["missing unit", (f) => { f.sources[0].unit = null; }, "UNIT_MISSING"],
  ["impossible timestamp", (f) => { f.sources[0].observedAt = "2024-02-30T00:00:00Z"; }],
  ["future timestamp", (f) => { f.sources[0].observedAt = "2099-01-01T00:00:00Z"; }, "FUTURE_TIME"],
  ["invalid epoch", (f) => { f.sources[0].ownershipEpoch = ""; }],
  ["invalid bike", (f) => { f.sources[0].motorcycleId = " "; }],
  ["duplicate ID variant", (f) => { addMileage(f, { id: f.sources[0].id, value: "1" }); }],
  ["invalid hash", (f) => { f.request.manifestHash = "sha256:bad"; }],
  ["malformed lineage", (f) => { (f.sources[0] as any).lineage = [null]; }],
  ["cyclic lineage", (f) => { f.sources[0].lineage = [f.sources[0].id]; }],
  ["long lineage", (f) => { for (let i = 0; i < 35; i++) addMileage(f, { id: `chain-${i}`, lineage: [f.sources.at(-1)!.id] }); }],
  ["source budget", (f) => { f.sources = Array(10001).fill(f.sources[0]); }],
  ["proposal budget", (f) => { proposal(f).proposal!.reason = "x".repeat(1025); }],
  ["authority", (f) => { (f.sources[0] as any).authenticated = true; }],
  ["adjudication", (f) => { (f.sources[0] as any).adjudication = "APPROVED"; }],
  ["version pin", (f) => { f.sources[0].sourceVersion = "bad version"; }],
];
it.each(fuzz)("malformed category %s (four seeds)", (_, change, reason) => {
  for (let i = 1; i <= 4; i++) {
    const f = mileageFixture(i); change(f);
    if (reason) expect(safe(f).provenance.some((p) => p.reasons.includes(reason))).toBe(true);
    else expect(() => assess(f)).toThrow();
  }
});
it("duplicate JSON keys reject; canonical transport roundtrips", () => {
  const request = parseMileageRequest(mileageFixture().request), text = serializeResearch(request);
  expect(parseMileageTransport(text)).toEqual(request);
  expect(() => parseMileageTransport(text.replace("{", '{"schemaVersion":"forged",'))).toThrow();
});
it.each(["authoritative", "verified", "authenticated", "measured", "manufacturer_verified", "odometer_truth",
  "correction_approved", "adjudicated", "winner", "health_mileage", "physical_mileage"])("forged %s rejects by presence", (key) => {
  for (const value of [true, false, null]) {
    const f = mileageFixture(); (f.sources[0] as any)[key] = value; expect(() => assess(f)).toThrow();
  }
});
it("descriptors/accessors/prototypes and cached lineage depth fail closed", () => {
  const f = mileageFixture(); let invoked = false;
  Object.defineProperty(f.sources[0], "value", { get() { invoked = true; return "1"; }, enumerable: true });
  expect(() => assess(f)).toThrow(); expect(invoked).toBe(false);
  for (const reverse of [true, false]) {
    const x = mileageFixture(); for (let i = 0; i < 36; i++) addMileage(x, { id: `chain${i}`, lineage: [x.sources.at(-1)!.id] });
    if (reverse) x.sources.reverse(); expect(() => assess(x)).toThrow("D07_LINEAGE_CYCLE_OR_DEPTH");
  }
});