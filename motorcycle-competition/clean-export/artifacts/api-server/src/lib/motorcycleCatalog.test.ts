import { describe, expect, it } from "vitest";
import { configurationKey, publicProfile } from "../routes/motorcycleCatalog";

describe("motorcycle knowledge catalog safety boundary", () => {
  it("resolves exact identity dimensions and preserves explicit unknowns", () => {
    expect(configurationKey("Honda", "Gold Wing", 2025, "UNKNOWN", "US"))
      .toBe("honda|gold wing|2025|unknown|us");
    expect(configurationKey("Honda", "Gold Wing", 2024, "UNKNOWN", "US"))
      .not.toBe(configurationKey("Honda", "Gold Wing", 2025, "UNKNOWN", "US"));
    expect(configurationKey("Honda", "Gold Wing", 2025, "Tour", "US"))
      .not.toBe(configurationKey("Honda", "Gold Wing", 2025, "UNKNOWN", "US"));
  });

  it("never exposes pending, stale, or unsupported profile facts", () => {
    expect(publicProfile({ id: "pending", status: "PENDING", facts: { oil: "x" } })).toBeNull();
    expect(publicProfile({ id: "stale", status: "STALE", facts: { oil: "x" } })).toBeNull();
    expect(publicProfile({ id: "verified", status: "VERIFIED", facts: { oil: "x" } })).toMatchObject({ id: "verified", facts: { oil: "x" } });
  });
});