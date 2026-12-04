import { describe, expect, it } from "vitest";
import { optionBIdentity, canonicalBytes } from "./identity";
import { fullIdentitySource, fullGoldenCanonical } from "./fullIdentityFixture";
describe("nonempty admitted Option B envelope", () => {
  it.each(["2025-01-01", "2025-02-30T00:00:00Z", "2025-01-01T24:00:00Z"])(
    "rejects a consumed date outside the admitted date-time domain: %s", value => {
      const source = fullIdentitySource();
      (source.maintenance.history as any[])[0].calculationMetadata.interval.dueDate = { state: "value", value };
      expect(() => optionBIdentity(source, ["json"])).toThrow("PROJECTION_DATE_TIME");
    });
  it("matches independently authored full bytes and independently hashed golden preimage", () => {
    const result = optionBIdentity(fullIdentitySource(), ["json"]);
    expect(canonicalBytes(result.material)).toBe(fullGoldenCanonical);
    expect(result.bytes).toBe("RAHAL\0HEALTH-SNAPSHOT-IDENTITY\0health-v9-option-b-1\0" + fullGoldenCanonical);
    // Python hashlib over the hand-authored golden, never over serializer output.
    expect(result.digest).toBe("0d1469ee18af3414585283546d9555fde65e9fbcce99e8aeaabd02c96ff5ab91");
    expect(result.material.maintenance).toEqual(fullIdentitySource().maintenance);
  });
  it.each(["items", "history", "nextMaintenance", "warningThresholds", "conflicts", "discrepancies"])(
    "does not erase %s to obtain an eligible envelope", key => {
      const source = fullIdentitySource();
      const original = optionBIdentity(source, ["json"]).digest;
      delete source.maintenance[key];
      if (["items", "warningThresholds"].includes(key)) expect(() => optionBIdentity(source, ["json"])).toThrow();
      else expect(optionBIdentity(source, ["json"]).digest).not.toBe(original);
    },
  );
  it("distinguishes absent, null anchor outcomes and source timestamp spellings", () => {
    const a = fullIdentitySource(), b = fullIdentitySource();
    const history = b.maintenance.history as any[];
    history[0].calculationMetadata.interval.dueDate.state = "null";
    expect(optionBIdentity(a, ["json"]).digest).not.toBe(optionBIdentity(b, ["json"]).digest);
    history[0].completedAt = "2025-12-01T03:00:00.123456+03:00";
    expect(optionBIdentity(a, ["json"]).digest).not.toBe(optionBIdentity(b, ["json"]).digest);
  });
  it("retains duplicate items and rejects unclassified metadata without dropping it", () => {
    const source = fullIdentitySource();
    expect((optionBIdentity(source, ["json"]).material.maintenance.items as unknown[]).length).toBe(2);
    (source.maintenance.history as any[])[0].calculationMetadata.opaque = { unknown: true };
    expect(() => optionBIdentity(source, ["json"])).toThrow("PROJECTION_KEYS");
  });
});