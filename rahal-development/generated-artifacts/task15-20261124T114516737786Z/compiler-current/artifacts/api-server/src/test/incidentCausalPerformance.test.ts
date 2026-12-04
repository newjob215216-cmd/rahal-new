import { expect, it } from "vitest";
import { causalBatches } from "./incidentCausalFixtures";
import { analyzeCausalDependencies, canonicalCausalGraph, createCausalRuleRegistry, evaluateCausalGraph } from "../lib/incidentCausalBoundary";
import { serializeResearch } from "../lib/candidateModelFramework";

it("measures bounded generation, canonicalization, dependency, rule and serialization stages without omitting safety checks", () => {
  const stages: Record<string, { calls: number; wallMs: number; cpuUserUs: number; cpuSystemUs: number; heapDeltaBytes: number; rssBytes: number }> = {};
  function measure<T>(name: string, work: () => T): T {
    const wall = performance.now(), cpu = process.cpuUsage(), mem = process.memoryUsage();
    const result = work(), usage = process.cpuUsage(cpu), after = process.memoryUsage();
    const stage = stages[name] ??= { calls: 0, wallMs: 0, cpuUserUs: 0, cpuSystemUs: 0, heapDeltaBytes: 0, rssBytes: 0 };
    stage.calls++; stage.wallMs += performance.now() - wall; stage.cpuUserUs += usage.user; stage.cpuSystemUs += usage.system;
    stage.heapDeltaBytes += after.heapUsed - mem.heapUsed; stage.rssBytes = Math.max(stage.rssBytes, after.rss);
    return result;
  }
  const iterator = causalBatches(128, 20261002, 16);
  for (;;) {
    const next = measure("generation", () => iterator.next());
    if (next.done) break;
    expect(next.value.length).toBeLessThanOrEqual(16);
    for (const f of next.value) {
      const canonical = measure("canonicalization", () => canonicalCausalGraph(f.graph));
      measure("dependency_analysis", () => analyzeCausalDependencies(canonical.graph));
      const registry = createCausalRuleRegistry([f.rule]);
      const result = measure("rule_evaluation", () => evaluateCausalGraph(f.input, f.graph, registry));
      measure("serialization", () => serializeResearch(result));
      expect(result.findings[0].decision).toBe("STRUCTURAL_RELEVANCE");
    }
  }
  expect(stages.rule_evaluation.calls).toBe(128);
  console.info("D04_PERFORMANCE", JSON.stringify({ seed: 20261002, graphs: 128, batchSize: 16, stages }));
});