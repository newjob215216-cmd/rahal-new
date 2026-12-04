import { sparseFixture } from "./sparseEvidenceFixtures";
import { type UsageRequest, type UsageSource } from "../lib/usageEvidenceBoundary";

/** Synthetic structural fixtures only, never manufacturer/physical data. */
export function usageFixture(seed = 1) {
  const prior = sparseFixture(seed), m = prior.input.manifest;
  const source: UsageSource = {
    id: `d06-${seed}`, collection: "ride", recordId: `ride-${seed}`, motorcycleId: m.motorcycle.id,
    ownershipEpoch: m.scope.epoch.state === "present" ? m.scope.epoch.value : null,
    configurationId: m.configuration.id.state === "present" ? m.configuration.id.value : null,
    configurationRevision: m.configuration.revision.state === "present" ? m.configuration.revision.value : null,
    sourceKind: "app_reported", providerId: null, deviceId: null, sourceVersion: "test-only-1",
    acquiredAt: "2024-01-02T00:00:00Z", observedAt: "2024-01-02T00:00:00Z",
    recordedAt: "2024-01-02T01:00:00Z", effectiveAt: "2024-01-02T00:00:00Z", endedAt: "2024-01-02T01:00:00Z",
    calibration: "unknown", precision: "exact", privacy: "owner_private", lineage: [], dependency: "original_record",
    conflict: "none_recorded", class: "distance", measurement: { type: "distance", value: "1.234", unit: "km" },
    points: [], samples: [],
  };
  const request: UsageRequest = {
    schemaVersion: "health-usage-d06/1", manifestHash: prior.input.hash, evaluatedAt: "2024-06-01T00:00:00Z",
    requests: [{ key: "usage", class: "distance", sourceRefs: [source.id], status: "available" }],
  };
  return { input: prior.input, request, sources: [source], prior };
}
export type UsageFixture = ReturnType<typeof usageFixture>;
export function* usageCases(count: number, seed = 20261006): Generator<UsageFixture> {
  if (!Number.isSafeInteger(count) || count < 0) throw new Error("INVALID_COUNT");
  let state = seed >>> 0;
  for (let i = 0; i < count; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const f = usageFixture(state);
    f.sources[0].measurement!.value = `${state % 100000}.${String(i % 1000).padStart(3, "0")}`;
    yield f;
  }
}
/** O(1) resident generation; consumers choose their bounded chunk size. */
export function* routePoints(count: number) {
  if (!Number.isSafeInteger(count) || count < 0) throw new Error("INVALID_COUNT");
  for (let i = 0; i < count; i++) yield {
    latitude: (i % 100) / 100, longitude: (i % 200) / 100,
    timestamp: new Date(Date.UTC(2024, 0, 2) + i).toISOString(),
  };
}