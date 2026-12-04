import { describe, expect, it } from "vitest";
import { manufacturerMetadata } from "./manufacturerMetadata";

describe("manufacturer metadata", () => {
  it("returns structured country metadata for known manufacturers", () => {
    expect(manufacturerMetadata("CFMOTO")).toEqual({
      countryCode: "CN",
      countryName: "China",
      flag: "🇨🇳",
    });
    expect(manufacturerMetadata("BMW Motorrad")?.countryCode).toBe("DE");
  });

  it("does not guess unknown manufacturer countries", () => {
    expect(manufacturerMetadata("Unknown Motorcycle Works")).toBeNull();
  });
});