import { expect, it } from "vitest";
import { evaluateUsageEvidence } from "../lib/usageEvidenceBoundary";
import { routePoints, usageFixture, type UsageFixture } from "./usageEvidenceFixtures";
it("measures actual tiny 100 1000 10000-point and dense workloads, never substitutes rejection timing", () => {
  const workloads: [string, number, (f: UsageFixture) => void][] = [
    ["tiny", 1, (f) => { f.sources[0].points = [...routePoints(1)]; }], ["points100", 1, (f) => { f.sources[0].points = [...routePoints(100)]; }],
    ["points1000", 1, (f) => { f.sources[0].points = [...routePoints(1000)]; }],
    ["points10000", 1, (f) => { f.sources[0].points = [...routePoints(10000)]; }],
    ["telemetryHeavy", 1, (f) => { const s = f.sources[0]; s.samples = [...routePoints(10000)].map((p, i) => ({
      id: `sample-${i}`, observedAt: p.timestamp, measurement: { type: "rpm", unit: "rpm", value: String(i) },
    })); }],
    ["environmentDense", 1, (f) => { const s = f.sources[0]; f.sources = Array.from({ length: 256 }, (_, i) => ({
      ...structuredClone(s), id: `environment-${i}`, recordId: `env-${i}`, class: "ambient_temperature",
      collection: "unsupported_capture", measurement: { type: "ambient_temperature", value: String(i), unit: "K" },
    })); f.request.requests = f.sources.map((s) => ({ key: s.id, class: s.class, sourceRefs: [s.id], status: "available" })); }],
    ["conflictHeavy", 1, (f) => { const s = f.sources[0]; f.sources = Array.from({ length: 256 }, (_, i) => ({
      ...structuredClone(s), id: `source-${i}`, recordId: `record-${i}`, measurement: { type: "distance", value: String(i), unit: "km" },
    })); f.request.requests[0].sourceRefs = [f.sources[0].id]; }],
    ["repeated", 100, (f) => { f.sources[0].points = [...routePoints(100)]; }],
  ];
  const results = [];
  for (const [name, repetitions, prepare] of workloads) {
    const generationStart = performance.now(), f = usageFixture(); prepare(f);
    const generationMs = performance.now() - generationStart;
    const start = performance.now(), cpu = process.cpuUsage(), memory = process.memoryUsage();
    let result: ReturnType<typeof evaluateUsageEvidence> | undefined;
    for (let i = 0; i < repetitions; i++) result = evaluateUsageEvidence(f.input, f.request, f.sources);
    const used = process.cpuUsage(cpu), after = process.memoryUsage();
    expect(result!.physicalValue).toBeNull();
    expect(JSON.stringify(result)).not.toContain("latitude");
    if (name.startsWith("points") || name === "tiny" || name === "repeated")
      expect(result!.assessments[0].metadataEligible).toBe(true);
    if (name === "conflictHeavy") expect(result!.assessments[0].reasons).toContain("SOURCE_VALUE_CONFLICT");
    if (name === "environmentDense") expect(result!.assessments.every((a) => !a.metadataEligible)).toBe(true);
    results.push({ name, points: f.sources.reduce((n, s) => n + s.points.length, 0),
      samples: f.sources.reduce((n, s) => n + s.samples.length, 0), sources: f.sources.length, repetitions, generationMs,
      wallMs: performance.now() - start, cpuUserUs: used.user, cpuSystemUs: used.system,
      heapDeltaBytes: after.heapUsed - memory.heapUsed, rssBytes: after.rss });
  }
  expect(results.find((r) => r.name === "points10000")?.points).toBe(10000);
  console.info("D06_PERFORMANCE", JSON.stringify(results));
}, 120000);