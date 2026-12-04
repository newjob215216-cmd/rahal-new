import { describe, expect, it } from "vitest";
import { assertIdentity, canonicalBytes, legacyIdentity, optionBIdentity, type IdentitySource } from "./identity";
const source = (): IdentitySource => ({
  motorcycleId: "identity-fixture-symbol",
  revision: 1, mileage: "1000.000", epoch: "A1", startedAt: "2025-01-01T00:00:00.000Z", asOf: "2026-01-01T00:00:00.000Z",
  maintenance: { status: "INSUFFICIENT_EVIDENCE", knowledgeStatus: "INSUFFICIENT_EVIDENCE",
    currentMileage: 1000, items: [], breakIn: { active: false }, warningThresholds: [] },
  evidence: [{ id: "one", category: "service_history", provenance: "DOCUMENT_VERIFIED", health: 80,
    recordedAt: "2025-12-01T00:00:00.000Z" }], history: [],
});
describe("separate frozen V9 and restricted Option B identity tracks", () => {
  it("pins independent byte fragments, numeric encodings and ordering", () => {
    expect(canonicalBytes({ z: -0, a: 1, "10": "ten", "2": "two" })).toBe(
      '{"10":"ten","2":"two","a":"f64:3ff0000000000000","z":"f64:8000000000000000"}');
    expect(canonicalBytes({ text: "a\nb", values: [null, true, "01"] })).toBe('{"text":"a\\nb","values":[null,true,"01"]}');
    expect(optionBIdentity(source(), ["json"]).material.motorcycle.currentMileage).toBe("milli-km:1000000");
    expect(optionBIdentity(source(), ["json"]).bytes.startsWith("RAHAL\0HEALTH-SNAPSHOT-IDENTITY\0health-v9-option-b-1\0")).toBe(true);
  });
  it("characterizes revision without silently fixing frozen V9", () => {
    const a = source(), b = { ...a, revision: 2 };
    expect(legacyIdentity(a).digest).not.toBe(legacyIdentity(b).digest);
    expect(optionBIdentity(a, ["json"])).toEqual(optionBIdentity(b, ["json"]));
  });
  it("kills stale digests and wrong epoch, including return to the same owner", () => {
    const original = optionBIdentity(source(), ["json"]);
    for (const epoch of ["B1", "A2"]) {
      const changed = optionBIdentity({ ...source(), epoch }, ["json"]);
      expect(changed.digest).not.toBe(original.digest);
      expect(() => assertIdentity(changed, { ...changed, digest: original.digest })).toThrow("STALE_DIGEST");
    }
  });
  it("preserves bucket boundaries without equating full calculation times", () => {
    const a = optionBIdentity({ ...source(), asOf: "2026-01-01T00:14:59.999Z" }, ["json"]);
    const b = optionBIdentity({ ...source(), asOf: "2026-01-01T00:15:00.000Z" }, ["json"]);
    const c = optionBIdentity({ ...source(), asOf: "2026-01-01T00:15:00.001Z" }, ["json"]);
    expect(a.digest).not.toBe(b.digest); expect(b.digest).toBe(c.digest);
  });
  it("preserves authoritative source order and raw JSON timestamp distinctions", () => {
    const a = source(); a.evidence.push({ ...a.evidence[0], id: "two" });
    const b = { ...a, evidence: [...a.evidence].reverse() };
    expect(optionBIdentity(a, ["json", "json"]).digest).not.toBe(optionBIdentity(b, ["json", "json"]).digest);
    const raw = source(); raw.evidence[0].recordedAt = "2025-12-01T03:00:00.000+03:00";
    expect(optionBIdentity(raw, ["json"]).digest).not.toBe(optionBIdentity(source(), ["json"]).digest);
    expect(optionBIdentity(raw, ["decoded"]).digest).toBe(optionBIdentity(source(), ["decoded"]).digest);
  });
  it("refuses unknown item projection, timestamp proof gaps and unsafe encodings", () => {
    const value = source(); value.maintenance.items = [{ calculationMetadata: { opaque: true } }];
    expect(() => optionBIdentity(value, ["json"])).toThrow("PROJECTION_KEYS");
    expect(() => optionBIdentity(source(), [])).toThrow("TIMESTAMP_SOURCE_PROOF");
    expect(() => canonicalBytes({ bad: NaN })).toThrow("IDENTITY_NUMBER");
    expect(() => canonicalBytes({ bad: "\ud800" })).toThrow("UNPAIRED_SURROGATE");
    expect(() => canonicalBytes({ bad: undefined })).toThrow("IDENTITY_TYPE");
  });
});