import { verifyFocusedHealthIsolation } from "./helpers/focusedHealthIsolation";
import { describe, expect, it } from "vitest";
import { hydrateHealthCache, type HealthCacheState } from "../../../rahal/lib/healthPhase9";

describe("Health V9 cache hydration (database-free)", () => {
  it("enforces shared I/O isolation even when forbidden exceptions are caught", verifyFocusedHealthIsolation);

  it("cannot expose another motorcycle's snapshot through a JSON prototype key", () => {
    const raw = JSON.parse(`{
      "__proto__": {
        "snapshot": null, "cachedAt": "2026-10-12T00:00:00.000Z", "stale": false,
        "bike-b": {
          "snapshot": {"motorcycleId": "bike-a"},
          "cachedAt": "2026-10-12T00:00:00.000Z", "stale": false
        }
      }
    }`) as Record<string, HealthCacheState>;
    const before = JSON.stringify(raw);
    const hydrated = hydrateHealthCache(raw);
    expect(hydrated["bike-b"]).toBeUndefined();
    expect(Object.getPrototypeOf(hydrated)).toBe(Object.prototype);
    expect(Object.prototype.hasOwnProperty.call(hydrated, "__proto__")).toBe(true);
    expect(hydrated["__proto__"].stale).toBe(true);
    expect(JSON.stringify(raw)).toBe(before);
  });

  it("retains matching/null cells as stale and rejects mismatches and inherited entries", () => {
    const raw = JSON.parse(`{
      "bike-a": {
        "snapshot": {"motorcycleId": "bike-a"}, "cachedAt": "saved", "stale": false
      },
      "bike-b": {
        "snapshot": {"motorcycleId": "bike-a"}, "cachedAt": "wrong", "stale": false
      },
      "empty": {"snapshot": null, "cachedAt": "empty", "stale": false}
    }`) as Record<string, HealthCacheState>;
    Object.setPrototypeOf(raw, {
      inherited: { snapshot: null, cachedAt: "inherited", stale: false },
    });
    const hydrated = hydrateHealthCache(raw);
    expect(Object.keys(hydrated).sort()).toEqual(["bike-a", "empty"]);
    expect(hydrated["bike-a"]).toEqual({ ...raw["bike-a"], stale: true });
    expect(hydrated.empty).toEqual({ ...raw.empty, stale: true });
    expect(hydrated["bike-b"]).toBeUndefined();
    expect(hydrated.inherited).toBeUndefined();
    expect(raw["bike-a"].stale).toBe(false);
    expect(Object.getPrototypeOf(hydrated)).toBe(Object.prototype);
  });
});
