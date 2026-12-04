import { Worker } from "node:worker_threads";
import { assertExact, insist } from "./assertions";
import { capture } from "./baseline";
import { compiledHealth, type Mutation } from "./sutCompiler";
import type { Input } from "./contract";
import type { RunStatus } from "./supervisor";

type Fault = "none" | "loop" | "exit" | "fabricate" | "skip" | "timeout" | "throw" | "after-result-exit" | "missing" | "blocked";
export interface IsolationPlan { caseId: string; arguments: [number, number]; expected: unknown; fault: Fault;
  healthInput?: Input; mutation?: Mutation }
// Fixed, reviewed operation registry. Scenario input is data, never executable code.
const program = `
const {parentPort, workerData} = require("node:worker_threads");
const {fault, arguments: args, caseId} = workerData;
const send = (kind, value) => parentPort.postMessage({caseId, kind, value});
if (fault === "fabricate") { send("OBSERVED", 42); }
else if (fault === "skip") { send("SKIPPED", "explicit qualification skip"); }
else if (fault === "blocked") { send("BLOCKED", "required operation unavailable"); }
else if (fault === "missing") { send("COMPLETED"); }
else {
  send("DISPATCHED", workerData.healthInput ? "health-v9:calculate/1" : "qualification:add/1");
  if (fault === "loop") { while (true) {} }
  if (fault === "exit") process.exit(9);
  if (fault === "throw") throw new Error("injected worker failure");
  if (fault === "timeout") { setInterval(() => {}, 1000); }
  else {
    send("OBSERVED", workerData.healthInput
      ? health({...workerData.healthInput, asOf: new Date(workerData.healthInput.asOf)})
      : args[0] + args[1]);
    send("COMPLETED");
    if (fault === "after-result-exit") process.exit(8);
  }
}
`;
const issued = new WeakMap<object, string>();
let runSequence = 0;
export async function runIsolatedQualification(plan: IsolationPlan, timeoutMs = 300) {
  const immutable = capture(plan, 0).read();
  insist(Number.isFinite(timeoutMs) && timeoutMs > 0, "ISOLATION_TIMEOUT");
  insist(["none", "loop", "exit", "fabricate", "skip", "timeout", "throw", "after-result-exit", "missing", "blocked"].includes(immutable.fault), "ISOLATION_FAULT");
  insist(immutable.caseId.length > 0 && immutable.arguments.length === 2 &&
    immutable.arguments.every(Number.isFinite), "ISOLATION_DOMAIN");
  const source = immutable.healthInput ? "const health = (() => {const exports = {};\n" +
    compiledHealth(immutable.mutation) + "\nreturn exports.calculateHealth;})();\n" + program : program;
  const run = `isolation:${++runSequence}`;
  const events = ["PLANNED"];
  let dispatched = false, observed = false, complete = false;
  let status: RunStatus = "BLOCKED";
  await new Promise<void>((resolve) => {
    const worker = new Worker(source, { eval: true, workerData: {
      caseId: immutable.caseId, arguments: immutable.arguments, fault: immutable.fault,
      ...(immutable.healthInput ? { healthInput: immutable.healthInput } : {}),
    }, env: {} });
    let timer: ReturnType<typeof setTimeout>;
    const failInfrastructure = () => { status = "INFRASTRUCTURE_FAILED"; };
    // Deadline includes startup. A blocked child cannot prevent this parent timer.
    timer = setTimeout(() => { failInfrastructure(); events.push("TIMEOUT"); void worker.terminate(); }, timeoutMs);
    worker.on("online", () => events.push("STARTED"));
    worker.on("error", () => { failInfrastructure(); events.push("WORKER_ERROR"); });
    worker.on("message", (message: { caseId: string; kind: string; value?: unknown }) => {
      if (status === "INFRASTRUCTURE_FAILED" || status === "FAILED") {
        // Node may deliver an error before an already-posted dispatch message.
        // Preserve that diagnostic without restoring acceptance or running any
        // comparison after terminal failure.
        if (message.caseId === immutable.caseId && message.kind === "DISPATCHED" && !dispatched) {
          dispatched = true; events.push("DISPATCHED");
        }
        return;
      }
      if (message.caseId !== immutable.caseId) { status = "FAILED"; return; }
      events.push(message.kind);
      if (message.kind === "SKIPPED" && !dispatched && !observed) { status = "SKIPPED"; return; }
      if (message.kind === "BLOCKED" && !dispatched && !observed) { status = "BLOCKED"; return; }
      if (message.kind === "DISPATCHED" && !dispatched &&
          message.value === (immutable.healthInput ? "health-v9:calculate/1" : "qualification:add/1")) {
        dispatched = true; return;
      }
      if (message.kind === "OBSERVED" && dispatched && !observed && !complete) {
        observed = true; events.push("ASSERTION_EXECUTED");
        try { assertExact(immutable.expected, message.value); } catch { status = "FAILED"; }
        return;
      }
      if (message.kind === "COMPLETED" && dispatched && observed && !complete) { complete = true; return; }
      status = "FAILED";
    });
    worker.on("exit", code => {
      clearTimeout(timer); events.push(`EXIT:${code}`);
      if (code !== 0) failInfrastructure();
      else if (status !== "FAILED" && status !== "SKIPPED" && status !== "INFRASTRUCTURE_FAILED") {
        status = dispatched && observed && complete ? "PASSED" : "BLOCKED";
      }
      resolve();
    });
  });
  const result = Object.freeze({ scope: "ISOLATION_QUALIFICATION_ONLY" as const, run, caseId: immutable.caseId,
    status: status as RunStatus, events: Object.freeze(events) });
  issued.set(result, run);
  return result;
}
export function requireIsolationPass(value: Awaited<ReturnType<typeof runIsolatedQualification>>, run: string) {
  insist(issued.get(value) === run, "FORGED_ISOLATION_RECEIPT");
  insist(value.status === "PASSED", `ISOLATION_NOT_PASS:${value.status}`);
}