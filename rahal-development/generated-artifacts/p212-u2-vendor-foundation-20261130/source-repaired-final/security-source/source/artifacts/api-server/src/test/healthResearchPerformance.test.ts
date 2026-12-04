import { performance } from "node:perf_hooks";
import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { serializeResearch } from "../lib/candidateModelFramework";
import { prepareResearchCalibration, streamResearch } from "../lib/healthResearchGovernance";
import { createResearchLeakageIndex } from "../lib/healthResearchLeakage";
import { researchCases, researchFixture, researchRow } from "./healthResearchFixtures";

it("measures 10000 streamed research cases and separate calibration/split/leakage/metric/serialization work twice", async () => {
  const measurements = [];
  for (let repeat = 0; repeat < 2; repeat++) {
    const start = performance.now(), cpu = process.cpuUsage(), before = process.memoryUsage();
    let caseCount = 0, serializedBytes = 0, serializationMs = 0, metricMs = 0;
    const digest = createHash("sha256");
    let final: unknown;
    for (const item of streamResearch(researchCases(10000, 20261008))) {
      if (item.kind === "final_leakage") { final = item.cumulativeLeakage; continue; }
      const t = performance.now();
      expect(item.result.metric.abstainedCases).toBe(1); expect(item.result.physicalValue).toBeNull();
      metricMs += performance.now() - t;
      const s = performance.now(), bytes = serializeResearch(item.result);
      serializedBytes += Buffer.byteLength(bytes); digest.update(bytes);
      serializationMs += performance.now() - s; caseCount++;
      if (caseCount % 100 === 0) await new Promise<void>(resolve => setImmediate(resolve));
    }
    expect(caseCount).toBe(10000);
    expect(final).toMatchObject({ status: "STRUCTURAL_ONLY", rows: 10000 });
    const executeMs = performance.now() - start;
    const calibrationStart = performance.now(); let calibrationBytes = 0;
    for (let i = 0; i < 10000; i++) {
      calibrationBytes += prepareResearchCalibration(researchFixture(i)).serialization.length;
      if (i % 100 === 0) await new Promise<void>(resolve => setImmediate(resolve));
    }
    const calibrationMs = performance.now() - calibrationStart;
    const leakageStart = performance.now(), graph = createResearchLeakageIndex("2024-06-01T00:00:00Z");
    for (let i = 0; i < 10000; i++) graph.add(researchRow(i));
    expect(graph.finish().status).toBe("STRUCTURAL_ONLY");
    const leakageMs = performance.now() - leakageStart;
    const splitStart = performance.now(); expect(graph.partition(77)).toHaveLength(10000);
    const splitMs = performance.now() - splitStart;
    const after = process.memoryUsage(), used = process.cpuUsage(cpu);
    measurements.push({ repeat, cases: caseCount, executeMs, calibrationMs, leakageMs, splitMs,
      metricMs, serializationMs, serializedBytes, calibrationBytes, digest: digest.digest("hex"),
      cpuUserMs: used.user / 1000, cpuSystemMs: used.system / 1000,
      heapBefore: before.heapUsed, heapAfter: after.heapUsed, rssBefore: before.rss, rssAfter: after.rss });
  }
  expect(measurements[0].digest).toBe(measurements[1].digest);
  console.info("D08_PERFORMANCE", JSON.stringify(measurements));
// Workload and digest assertions are unchanged. The adversarial boundary guards
// add real work; allow reporting headroom beyond the observed ~291-second run.
}, 420000);
