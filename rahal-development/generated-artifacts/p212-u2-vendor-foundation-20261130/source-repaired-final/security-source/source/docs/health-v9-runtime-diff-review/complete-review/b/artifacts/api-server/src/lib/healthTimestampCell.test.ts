import { describe, expect, it } from "vitest";
import { captureTimestampCell } from "./healthTimestampCell";

describe("proposed producer-specific representation domains", () => {
  it("preserves raw query microseconds without creating a Date", () => {
    const original = "2026-10-05 00:36:49.123456+00";
    const cell = captureTimestampCell("service-select", "sql-timestamptz-text", original);
    expect(cell.original).toBe(original);
    expect(cell.numericalValue()).toBe(original);
  });
  it.each(["numeric-anchor-json", "legacy-anchor-json"] as const)(
    "preserves the JSON producer %s", producer => {
      const original = "2026-10-05T00:36:49.123456+00:00";
      const cell = captureTimestampCell(producer, "postgres-json-timestamptz", original);
      expect(cell.original).toBe(original);
      expect(cell.numericalValue()).toBe(original);
    },
  );
  it("keeps synthetic and genuine JSON origins distinct for identical text", () => {
    const original = "1970-01-01T00:00:00.000Z";
    const synthetic = captureTimestampCell("no-anchor-summary", "synthetic-summary-iso", original);
    const json = captureTimestampCell("legacy-anchor-json", "postgres-json-timestamptz", original);
    expect(synthetic.origin).not.toBe(json.origin);
    expect(synthetic.original).toBe(json.original);
  });
  it("detaches a real decoded fixture Date without relabeling a string", () => {
    const date = new Date(0);
    const cell = captureTimestampCell("decoded-fixture", "decoded-date-fixture", date);
    date.setTime(100);
    expect((cell.numericalValue() as Date).getTime()).toBe(0);
    expect(() => captureTimestampCell("decoded-fixture", "decoded-date-fixture",
      "1970-01-01T00:00:00.000Z")).toThrow();
  });
  it("rejects source relabeling and unsupported values", () => {
    expect(() => captureTimestampCell("numeric-anchor-json", "sql-timestamptz-text",
      "2026-10-05 00:36:49+00")).toThrow("Timestamp producer mismatch");
    for (const value of ["infinity", "2026-02-30 00:00:00+00", "05/10/2026"]) {
      expect(() => captureTimestampCell("service-select", "sql-timestamptz-text", value))
        .toThrow("Unsupported timestamp");
    }
    expect(() => captureTimestampCell("no-anchor-summary", "synthetic-summary-iso",
      "1970-01-01T00:00:01.000Z")).toThrow();
  });
});
