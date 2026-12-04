import { describe, expect, it } from "vitest";
import { runIsolatedQualification, requireIsolationPass, type IsolationPlan } from "./isolation";
import { requireQualificationPass } from "./accounting";
import { assertPersistence } from "./persistence";
import { requireSupervisedPass } from "./supervisor";
const plan = (fault: IsolationPlan["fault"]): IsolationPlan =>
  ({ caseId: "isolated-control", arguments: [19, 23], expected: 42, fault });
describe("real worker isolation and fail-closed old acceptance paths", () => {
  it("accepts only an authentic dispatched assertion after clean worker exit", async () => {
    const result = await runIsolatedQualification(plan("none"), 1500);
    requireIsolationPass(result, result.run);
    expect(result.events).toEqual(["PLANNED", "STARTED", "DISPATCHED", "OBSERVED", "ASSERTION_EXECUTED", "COMPLETED", "EXIT:0"]);
    expect(() => requireIsolationPass({ ...result }, result.run)).toThrow("FORGED_ISOLATION_RECEIPT");
    expect(() => requireIsolationPass(result, "another-run")).toThrow("FORGED_ISOLATION_RECEIPT");
  });
  it.each(["loop", "exit", "timeout", "throw", "after-result-exit"] as const)(
    "contains actual worker fault: %s", async fault => {
      const result = await runIsolatedQualification(plan(fault), 500);
      expect(result.status).toBe("INFRASTRUCTURE_FAILED");
      expect(result.events).toContain("DISPATCHED");
      expect(() => requireIsolationPass(result, result.run)).toThrow("ISOLATION_NOT_PASS");
    },
  );
  it.each(["fabricate", "missing"] as const)("rejects %s without valid operation dispatch", async fault => {
    const result = await runIsolatedQualification(plan(fault), 1500);
    expect(result.status).toBe("FAILED");
    expect(() => requireIsolationPass(result, result.run)).toThrow("ISOLATION_NOT_PASS");
  });
  it("records explicit skip without promoting it to PASS", async () => {
    const result = await runIsolatedQualification(plan("skip"), 1500);
    expect(result.status).toBe("SKIPPED");
    expect(() => requireIsolationPass(result, result.run)).toThrow("ISOLATION_NOT_PASS");
  });
  it("records an unavailable operation as BLOCKED rather than skipped or passed", async () => {
    const result = await runIsolatedQualification(plan("blocked"), 1500);
    expect(result.status).toBe("BLOCKED");
    expect(result.events).not.toContain("ASSERTION_EXECUTED");
    expect(() => requireIsolationPass(result, result.run)).toThrow("ISOLATION_NOT_PASS:BLOCKED");
  });
  it("performs the comparison in the parent, not the scenario", async () => {
    const result = await runIsolatedQualification({ ...plan("none"), expected: 43 }, 1500);
    expect(result.status).toBe("FAILED");
  });
  it.each(["forged result", "missing execution", "aliased baseline", "stale authorization",
    "incomplete assertions", "infrastructure failure"])("old public gates reject %s unconditionally", label => {
      const shared = { label };
      expect(() => requireQualificationPass(shared as never, [] as never)).toThrow("LEGACY_QUALIFICATION_DISABLED");
      expect(() => assertPersistence(shared as never, shared as never, shared as never, shared as never)).toThrow("LEGACY_PERSISTENCE_DISABLED");
      expect(() => requireSupervisedPass(shared, "forged")).toThrow("IN_PROCESS_QUALIFICATION_DISABLED");
    });
});