import { assertExact, insist, unique } from "./assertions";
import { capture } from "./baseline";
export type RunStatus = "PASSED" | "FAILED" | "BLOCKED" | "SKIPPED" | "INFRASTRUCTURE_FAILED";
export interface PlannedAssertion { id: string; expected: unknown }
export interface PlannedExecution { id: string; assertions: PlannedAssertion[] }
export interface ExecutionSink { observe(id: string, value: unknown): void; infrastructure(message: string): void }
type Worker = (sink: ExecutionSink) => Promise<void> | void;
const receipts = new WeakMap<object, { run: string; status: RunStatus; cases: number }>();
let sequence = 0;
/** In-process supervisor, NOT process/crash isolation. Worker cannot mint receipts. */
export async function supervise(plan: readonly PlannedExecution[], workers: Readonly<Record<string, Worker>>,
  timeoutMs = 1000) {
  const declared = capture(plan, 0).read();
  unique(declared.map(c => c.id), "PLAN_IDS");
  insist(declared.length > 0 && Number.isFinite(timeoutMs) && timeoutMs > 0, "RUN_DOMAIN");
  const run = `oracle-run:${++sequence}`;
  const events: { run: string; caseId: string; kind: string; assertion?: string }[] = [];
  const statuses: RunStatus[] = [];
  for (const item of declared) {
    unique(item.assertions.map(a => a.id), "ASSERTION_IDS");
    insist(item.assertions.length > 0, "EMPTY_ASSERTION_PLAN");
    const event = (kind: string, assertion?: string) => events.push({ run, caseId: item.id, kind, ...(assertion ? { assertion } : {}) });
    event("PLANNED");
    const worker = workers[item.id];
    if (!worker) { event("BLOCKED"); statuses.push("BLOCKED"); continue; }
    event("STARTED");
    const seen = new Set<string>();
    let closed = false, failed = false, infrastructure = false;
    const sink: ExecutionSink = Object.freeze({
      observe(id: string, observed: unknown) {
        if (closed) return;
        const expected = item.assertions.find(a => a.id === id);
        if (!expected || seen.has(id)) { failed = true; event("FAILED_ASSERTION", id); return; }
        seen.add(id);
        event("ASSERTION_EXECUTED", id);
        try { assertExact(expected.expected, observed); }
        catch { failed = true; event("FAILED_ASSERTION", id); }
      },
      infrastructure(_message: string) { if (!closed) { infrastructure = true; event("INFRASTRUCTURE_FAILED"); } },
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.resolve().then(() => worker(sink)),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("TIMEOUT")), timeoutMs); }),
      ]);
    } catch { infrastructure = true; event("INFRASTRUCTURE_FAILED"); }
    finally { if (timer) clearTimeout(timer); closed = true; }
    const status: RunStatus = infrastructure ? "INFRASTRUCTURE_FAILED" : failed ? "FAILED" :
      seen.size !== item.assertions.length ? "BLOCKED" : "PASSED";
    statuses.push(status); event(status);
  }
  const status = statuses.includes("INFRASTRUCTURE_FAILED") ? "INFRASTRUCTURE_FAILED" :
    statuses.includes("FAILED") ? "FAILED" : statuses.includes("BLOCKED") ? "BLOCKED" : "PASSED";
  const result = Object.freeze({ run, status, events: Object.freeze(events.map(e => Object.freeze(e))) });
  receipts.set(result, { run, status, cases: declared.length });
  return result;
}
export function requireSupervisedPass(result: unknown, run: string): void {
  throw new Error("IN_PROCESS_QUALIFICATION_DISABLED");
}