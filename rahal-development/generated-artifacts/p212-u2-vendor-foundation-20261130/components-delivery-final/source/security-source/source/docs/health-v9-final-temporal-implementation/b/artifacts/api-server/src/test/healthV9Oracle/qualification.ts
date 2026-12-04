import { insist, unique } from "./assertions";
import { capture } from "./baseline";
import { runIsolatedQualification, requireIsolationPass, type IsolationPlan } from "./isolation";
import type { RunStatus } from "./supervisor";

/** Trusted driver creates the immutable plan; workers never receive this session. */
export function qualificationSession(cases: readonly IsolationPlan[], requiredIds: readonly string[], timeoutMs = 1500) {
  const captured = capture({ cases, requiredIds }, 0);
  const plan = captured.read();
  unique(plan.cases.map(c => c.caseId), "QUALIFICATION_CASE_IDS");
  unique(plan.requiredIds, "QUALIFICATION_REQUIRED_IDS");
  insist(plan.cases.length > 0 && plan.requiredIds.length > 0, "EMPTY_QUALIFICATION");
  insist(plan.cases.length === plan.requiredIds.length &&
    plan.requiredIds.every(id => plan.cases.some(c => c.caseId === id)), "INCOMPLETE_QUALIFICATION_PLAN");
  let generation = 0;
  const issued = new WeakMap<object, { generation: number; status: RunStatus }>();
  return Object.freeze({
    async run() {
      const runGeneration = ++generation;
      const observations: Awaited<ReturnType<typeof runIsolatedQualification>>[] = [];
      let infrastructureFailure = false;
      for (const item of captured.read().cases) {
        try {
          const result = await runIsolatedQualification(item, timeoutMs);
          if (result.status === "PASSED") requireIsolationPass(result, result.run);
          observations.push(result);
        } catch { infrastructureFailure = true; }
      }
      const statuses = observations.map(r => r.status);
      const status: RunStatus = infrastructureFailure || statuses.includes("INFRASTRUCTURE_FAILED") ? "INFRASTRUCTURE_FAILED" :
        statuses.includes("FAILED") ? "FAILED" :
        observations.length !== plan.cases.length || statuses.includes("BLOCKED") ? "BLOCKED" :
        statuses.includes("SKIPPED") ? "SKIPPED" : "PASSED";
      const receipt = Object.freeze({ scope: "DECLARED_ORACLE_OPERATIONS_ONLY" as const,
        generation: runGeneration, status, cases: Object.freeze(observations) });
      issued.set(receipt, { generation: runGeneration, status });
      return receipt;
    },
    requirePass(receipt: unknown) {
      insist(typeof receipt === "object" && receipt !== null, "UNTRUSTED_QUALIFICATION");
      const proof = issued.get(receipt);
      insist(proof && proof.generation === generation, "STALE_OR_FORGED_QUALIFICATION");
      insist(proof.status === "PASSED", `QUALIFICATION_NOT_PASS:${proof.status}`);
    },
  });
}