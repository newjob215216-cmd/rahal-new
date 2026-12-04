import { describe, expect, it } from "vitest";
import { assertRideTransition, isRideTrashRestoreEligible, validateRecordedAt } from "./rideState";

describe("ride state machine", () => {
  it("accepts only strict lifecycle transitions", () => {
    expect(() => assertRideTransition("ACTIVE", "PAUSED")).not.toThrow();
    expect(() => assertRideTransition("PAUSED", "ACTIVE")).not.toThrow();
    expect(() => assertRideTransition("ACTIVE", "SAVED")).toThrow(/Invalid ride transition/);
    expect(() => assertRideTransition("STOPPING", "SAVED")).not.toThrow();
    expect(() => assertRideTransition("DISCARDED", "STOPPING")).not.toThrow();
    expect(() => assertRideTransition("DISCARDED", "ACTIVE")).toThrow(/Invalid ride transition/);
  });
  it("bounds offline command timestamps against server time", () => {
    const now = Date.parse("2026-01-01T00:00:00.000Z");
    expect(validateRecordedAt("2025-12-15T00:00:00.000Z", now)).toBeInstanceOf(Date);
    expect(() => validateRecordedAt("2025-11-01T00:00:00.000Z", now)).toThrow(/offline replay window/);
    expect(() => validateRecordedAt("2026-01-01T00:06:00.000Z", now)).toThrow(/offline replay window/);
  });
  it("bounds offline Trash RESTORE by its server retention interval and receipt grace", () => {
    const deletedAt = new Date("2026-01-01T00:00:00.000Z");
    const purgeAt = new Date("2026-01-08T00:00:00.000Z");
    const receiptGraceEnd = new Date("2026-01-15T00:00:00.000Z");

    expect(isRideTrashRestoreEligible(deletedAt, deletedAt, purgeAt, receiptGraceEnd)).toBe(true);
    expect(isRideTrashRestoreEligible(purgeAt, deletedAt, purgeAt, receiptGraceEnd)).toBe(false);
    expect(isRideTrashRestoreEligible(new Date(deletedAt.getTime() - 1), deletedAt, purgeAt, receiptGraceEnd)).toBe(false);
    expect(isRideTrashRestoreEligible(
      deletedAt,
      deletedAt,
      purgeAt,
      new Date(receiptGraceEnd.getTime() + 1),
    )).toBe(false);
  });
});