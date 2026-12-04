import { expect, it } from "vitest";
import { evaluateMileageEvidence } from "../lib/mileageEvidenceBoundary";
import { mileageFixture, type MileageFixture } from "./mileageEvidenceFixtures";
it("measures real 1/100/1000/10000 sources, conflicts, proposals, duplicates, history and repeats", () => {
  const measurements: Record<string, string | number>[] = [];
  function measure(name: string, size: number, change: (f: MileageFixture) => void = () => {}, repeats = 1) {
    const generation = performance.now(), f = mileageFixture();
    f.sources = Array.from({ length: size }, (_, i) => ({
      ...structuredClone(f.sources[0]), id: `source-${i}`, recordId: `record-${i}`, value: String(i),
    }));
    change(f);
    const generationMs = performance.now() - generation;
    const start = performance.now(), cpu = process.cpuUsage(), memory = process.memoryUsage();
    let result: ReturnType<typeof evaluateMileageEvidence> | undefined;
    for (let i = 0; i < repeats; i++) result = evaluateMileageEvidence(f.input, f.request, f.sources);
    const used = process.cpuUsage(cpu);
    expect(result!.provenance.length).toBeGreaterThan(0);
    expect(result!.canWriteCurrentMileage).toBe(false);
    expect(result!.winner).toBeNull();
    measurements.push({ name, size, repeats, generationMs, wallMs: performance.now() - start,
      cpuUserUs: used.user, cpuSystemUs: used.system, heapDeltaBytes: process.memoryUsage().heapUsed - memory.heapUsed,
      rssBytes: process.memoryUsage().rss, emitted: result!.provenance.length, transitions: result!.transitions.length });
  }
  for (const n of [1, 100, 1000, 10000]) measure(`sources-${n}`, n);
  measure("conflict-heavy", 10000);
  measure("proposal-heavy", 10000, (f) => {
    for (const s of f.sources) { s.kind = "correction_proposal"; s.proposal = {
      reason: "Test-only correction claim", proposedAt: "2024-01-02T00:00:00Z", supportingRefs: [] }; }
  });
  measure("duplicate-heavy", 10000, (f) => { f.sources.fill(f.sources[0]); });
  measure("historical-chain", 10000, (f) => {
    f.sources.forEach((s, i) => { s.observedAt = new Date(Date.UTC(2024, 0, 2) + i * 1000).toISOString(); s.recordedAt = null; });
  });
  measure("repeat-100", 100, () => {}, 100);
  console.info("D07_PERFORMANCE", JSON.stringify(measurements));
  const f = mileageFixture(); f.sources = Array(10001).fill(f.sources[0]);
  expect(() => evaluateMileageEvidence(f.input, f.request, f.sources)).toThrow("D07_SOURCE_BUDGET");
}, 120000);