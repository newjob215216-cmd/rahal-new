import { describe, expect, it } from "vitest";
import { calculateHealth, type HealthEngineInput } from "../lib/healthEngine";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

describe("Frozen Health authority boundary", () => {
  const input: HealthEngineInput = {
    asOf: new Date("2026-01-01T00:00:00Z"), currentMileage: 1000,
    evidence: [{ id: "service", sourceKey: "service", category: "maintenance", provenance: "OWNER_REPORTED", health: 80 }],
  };
  it.each(["Base", "Crew", "Drive", "Apex", "Free", "Plus", "Pro"])("ignores commercial/explanation injection: %s", tier => {
    const expected = calculateHealth(input);
    expect(calculateHealth({ ...input, tier, overallScore: 100, aiResponse: { score: 100 }, calculationVersion: "10.0.0" } as HealthEngineInput)).toEqual(expected);
    expect(calculateHealth(input)).toEqual(expected);
  });
  it("preserves four frozen files and the authorized post-fix route hash", () => {
    for (const [file, hash] of [
      ["src/lib/healthEngine.ts", "38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b"],
      ["src/lib/healthEngine.test.ts", "ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2"],
      // Authorized surgical access/epoch fix; pre-fix hash is retained in the report.
      ["src/routes/healthIntelligence.ts", "226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de"],
      ["../rahal/context/HealthContext.tsx", "0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab"],
      ["../rahal/lib/healthPhase9.ts", "1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1"],
    ]) expect(createHash("sha256").update(readFileSync(file)).digest("hex")).toBe(hash);
  });
});