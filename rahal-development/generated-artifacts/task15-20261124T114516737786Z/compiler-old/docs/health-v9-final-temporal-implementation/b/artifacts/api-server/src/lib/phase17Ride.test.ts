import { describe, expect, it } from "vitest";
import {
  isFinalizedRide,
  ridePayloadHash,
  shouldApplyRideMileage,
  validateRidePayload,
} from "./privateHistory";

const valid = {
  startedAt: new Date("2025-01-01T00:00:00Z"),
  endedAt: new Date("2025-01-01T01:00:00Z"),
  distanceKm: 12,
  durationSeconds: 3600,
  clientRequestId: "ride-request-1",
  route: [
    { latitude: 31.95, longitude: 35.91, timestamp: "2025-01-01T00:00:00Z" },
    { latitude: 31.96, longitude: 35.92, timestamp: "2025-01-01T00:01:00Z" },
  ],
};

describe("Phase 17 ride contract", () => {
  it("accepts valid GPS points and rejects out-of-bounds coordinates", () => {
    expect(() => validateRidePayload(valid)).not.toThrow();
    expect(() => validateRidePayload({
      ...valid,
      route: [{ latitude: 31.95, longitude: 35.91, accuracy: null, speed: null, timestamp: "2025-01-01T00:00:00Z" }],
    })).not.toThrow();
    expect(() => validateRidePayload({ ...valid, route: [{ latitude: 91, longitude: 0 }] })).toThrow("latitude");
    expect(() => validateRidePayload({ ...valid, route: [{ latitude: 0, longitude: 181 }] })).toThrow("longitude");
  });

  it("rejects malformed, non-finite, and non-monotonic route telemetry", () => {
    expect(() => validateRidePayload({ ...valid, route: [{ latitude: 0, longitude: 0, timestamp: "not-a-date" }] })).toThrow("timestamp");
    expect(() => validateRidePayload({
      ...valid,
      route: [
        { latitude: 0, longitude: 0, timestamp: "2025-01-01T00:02:00Z" },
        { latitude: 0, longitude: 0, timestamp: "2025-01-01T00:01:00Z" },
      ],
    })).toThrow("non-decreasing");
    expect(() => validateRidePayload({ ...valid, distanceKm: Number.POSITIVE_INFINITY })).toThrow("distanceKm");
  });

  it("uses the same semantic hash for date and numeric codecs", () => {
    expect(ridePayloadHash(valid)).toBe(ridePayloadHash({
      ...valid,
      distanceKm: "12.0",
      startedAt: new Date(valid.startedAt),
      endedAt: new Date(valid.endedAt!),
      syncStatus: "synced",
    }));
  });

  it("only applies mileage when an active ride becomes finalized", () => {
    expect(isFinalizedRide({ syncStatus: "active" })).toBe(false);
    expect(shouldApplyRideMileage(true, 12, null, { syncStatus: "active" })).toBe(false);
    expect(shouldApplyRideMileage(false, 12, { syncStatus: "active" }, valid)).toBe(true);
    expect(shouldApplyRideMileage(false, 12, valid, valid)).toBe(false);
    expect(shouldApplyRideMileage(true, 12, null, { ...valid, endedAt: undefined, syncStatus: "active" })).toBe(false);
  });
});