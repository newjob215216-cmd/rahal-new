import { usageFixture } from "./usageEvidenceFixtures";
import { canonicalizeHealthInputs } from "../lib/canonicalHealthInputManifest";
import type { MileageRequest, MileageSource } from "../lib/mileageEvidenceBoundary";

/** Synthetic structural evidence, not authenticated motorcycle specifications. */
export function mileageFixture(seed = 1) {
  const prior = usageFixture(seed);
  const { manifestVersion: _v, normalization: _n, replay: _r, ...raw } = structuredClone(prior.input.manifest);
  raw.effectiveAt = { state: "present", value: "2024-06-01T00:00:00Z" };
  prior.input = canonicalizeHealthInputs(raw);
  const m = prior.input.manifest, s = prior.sources[0];
  const source: MileageSource = {
    id: `mileage-${seed}`, recordId: `record-${seed}`, kind: "reported_mileage", layer: "owner_reported", sourceType: "owner",
    motorcycleId: m.motorcycle.id, ownershipEpoch: s.ownershipEpoch, configurationId: s.configurationId,
    configurationRevision: s.configurationRevision, componentId: null, value: "10000", previousValue: null, unit: "km",
    eventAt: "2024-01-02T00:00:00Z", observedAt: "2024-01-02T00:00:00Z",
    recordedAt: "2024-01-02T01:00:00Z", effectiveAt: null,
    documentId: null, rideId: null, deviceId: null, providerId: null, sourceVersion: "synthetic-v1",
    extraction: "reported", privacy: "owner_private", lineage: [], dependency: "original",
    replacementClaim: "none", proposal: null,
  };
  const request: MileageRequest = { schemaVersion: "health-mileage-d07/1", manifestHash: prior.input.hash,
    evaluatedAt: m.effectiveAt.state === "present" ? m.effectiveAt.value : "" };
  return { input: prior.input, request, sources: [source], prior };
}
export type MileageFixture = ReturnType<typeof mileageFixture>;
export function* mileageCases(count: number, seed = 20261007): Generator<MileageFixture> {
  if (!Number.isSafeInteger(count) || count < 0) throw new Error("INVALID_COUNT");
  let state = seed >>> 0;
  for (let i = 0; i < count; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const f = mileageFixture(state);
    f.sources[0].value = `${state % 100000}.${String(i % 1000).padStart(3, "0")}`;
    yield f;
  }
}
export function addMileage(f: MileageFixture, change: Partial<MileageSource> = {}) {
  const source = { ...structuredClone(f.sources[0]), id: `other-${f.sources.length}`, recordId: `other-${f.sources.length}`, ...change };
  f.sources.push(source); return source;
}
export function proposal(f: MileageFixture) {
  return addMileage(f, { kind: "correction_proposal", layer: "correction_proposal", value: "999",
    proposal: { reason: "Test-only claimed transcription correction", proposedAt: "2024-01-03T00:00:00Z",
      supportingRefs: [f.sources[0].id] } });
}