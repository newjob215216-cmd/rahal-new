import { describe, expect, it } from "vitest";
import { supervise, requireSupervisedPass } from "./supervisor";
import { coverageContract } from "./coverage";
import { manifest } from "./generator";
const plan = () => [{ id: "unit-a", assertions: [{ id: "answer", expected: 42 }] }];
describe("supervised operation accounting", () => {
  it("records dispatch and assertion execution; rejects fabricated and replayed receipts", async () => {
    const result = await supervise(plan(), { "unit-a": sink => sink.observe("answer", 42) });
    expect(() => requireSupervisedPass(result, result.run)).toThrow("IN_PROCESS_QUALIFICATION_DISABLED");
    expect(result.events.map(e => e.kind)).toEqual(["PLANNED", "STARTED", "ASSERTION_EXECUTED", "PASSED"]);
    expect(() => requireSupervisedPass({ ...result }, result.run)).toThrow("IN_PROCESS_QUALIFICATION_DISABLED");
    expect(() => requireSupervisedPass(result, "other-run")).toThrow("IN_PROCESS_QUALIFICATION_DISABLED");
  });
  it("kills missing dispatch and fabricated worker completion", async () => {
    const alternatives: Parameters<typeof supervise>[1][] = [{}, { "unit-a": () => { return; } }];
    for (const workers of alternatives) {
      const result = await supervise(plan(), workers);
      expect(result.status).toBe("BLOCKED");
      expect(() => requireSupervisedPass(result, result.run)).toThrow("IN_PROCESS_QUALIFICATION_DISABLED");
    }
  });
  it("kills incorrect calculation dispatched through the worker", async () => {
    const result = await supervise(plan(), { "unit-a": sink => sink.observe("answer", 41) });
    expect(result.status).toBe("FAILED");
    expect(() => requireSupervisedPass(result, result.run)).toThrow("IN_PROCESS_QUALIFICATION_DISABLED");
  });
  it("preserves runner failure after assertions and timeout", async () => {
    const crash = await supervise(plan(), { "unit-a": sink => { sink.observe("answer", 42); throw Error("runner failure"); } });
    expect(crash.status).toBe("INFRASTRUCTURE_FAILED");
    const timed = await supervise(plan(), { "unit-a": () => new Promise(() => {}) }, 5);
    expect(timed.status).toBe("INFRASTRUCTURE_FAILED");
  });
  it("cannot hide an explicitly recorded infrastructure failure or duplicate assertion", async () => {
    const bad = await supervise(plan(), { "unit-a": sink => { sink.infrastructure("failed transport"); sink.observe("answer", 42); } });
    expect(bad.status).toBe("INFRASTRUCTURE_FAILED");
    const duplicate = await supervise(plan(), { "unit-a": sink => { sink.observe("answer", 42); sink.observe("answer", 42); } });
    expect(duplicate.status).toBe("FAILED");
  });
});
describe("generic coverage qualification — no population allocation", () => {
  const requirements = { count: 2, values: { channel: { left: 1, right: 1 } },
    interactions: [{ channel: "left" }], mandatoryIds: ["unit-a", "unit-b"], pairedExceptions: [] as [string, string][] };
  const cases = () => [{ id: "unit-a", coordinate: "left:0", dimensions: { channel: "left" }, specification: "first" },
    { id: "unit-b", coordinate: "right:0", dimensions: { channel: "right" }, specification: "second" }];
  it("accepts the control and kills omission from both plan and results", () => {
    const check = coverageContract(requirements); check(cases());
    expect(() => check(cases().slice(1))).toThrow("COVERAGE_COUNT");
  });
  it("kills coordinate reuse, missing interactions, imbalance and duplicate specifications", () => {
    const check = coverageContract(requirements);
    const duplicate = cases(); duplicate[1].coordinate = duplicate[0].coordinate;
    expect(() => check(duplicate)).toThrow("COVERAGE_COORDINATES");
    const identical = cases(); identical[1].specification = identical[0].specification;
    expect(() => check(identical)).toThrow("DUPLICATE_SPECIFICATION");
    const bias = cases(); bias[1].dimensions.channel = "left";
    expect(() => check(bias)).toThrow("COVERAGE_BALANCE");
    expect(() => coverageContract({ ...requirements, interactions: [{ channel: "absent" }] })(cases())).toThrow("MISSING_INTERACTION");
    expect(() => manifest([{ id: "x", dimension: "control", ordinal: 0 },
      { id: "y", dimension: "control", ordinal: 0 }])).toThrow("DRAW_COORDINATE_REUSE");
  });
});