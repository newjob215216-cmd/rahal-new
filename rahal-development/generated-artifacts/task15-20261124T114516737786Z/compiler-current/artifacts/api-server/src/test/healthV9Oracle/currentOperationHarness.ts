import { createHash, randomUUID } from "node:crypto";
import { readFileSync, readdirSync, realpathSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { deepStrictEqual, strictEqual } from "node:assert";
import { expectedPristine, numericalProjection, evaluationTime } from "./currentOperationExpected";
import { auditDirectory } from "./importAudit";

const directory = dirname(fileURLToPath(import.meta.url));
const root = fileURLToPath(new URL("../../../../../", import.meta.url));
export const inventoryPath = ".local/health-runtime-evidence/g49/G49-health-operation-scope-v1.json";
export const inventoryHash = "4e0910d71c9e4bb1bcae486ae1e1f24c43285defa5f8c3650bc490287ec08d67";
const candidatePrefix = "docs/health-v9-final-temporal-implementation/b/";
const candidateReference = ".local/health-runtime-evidence/g11-short-socket-full-campaign/before.json";
const candidateReferenceHash = "c4ec04748cf0c4a2ab996ce2b4ee7e8e0d6882a2f1ae18534f393bec3b301204";
const approved = ["health.current", "health.recalculate", "health.history"];
const sha = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
export function verifyCandidateReferenceBytes(bytes: Buffer) {
  strictEqual(sha(bytes), candidateReferenceHash, "CANDIDATE_REFERENCE");
  return JSON.parse(bytes.toString()).tracked as Record<string, string>;
}
export function verifyCandidateSourceBytes(bytes: Buffer, expectedDigest: string) {
  strictEqual(sha(bytes), expectedDigest, "CANDIDATE_MISMATCH");
}
function frozen<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.values(value).forEach(frozen); Object.freeze(value);
  }
  return value;
}
function canonical(value: any): any {
  return Array.isArray(value) ? value.map(canonical) : value && typeof value === "object"
    ? Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])])) : value;
}
export function verifyInventoryBytes(bytes: Buffer) {
  const value = JSON.parse(bytes.toString("utf8"));
  strictEqual(value.inventoryId, "G49-health-operation-scope-v1", "INVENTORY_ID");
  strictEqual(value.version, 1, "INVENTORY_VERSION");
  strictEqual(bytes.toString("utf8"), JSON.stringify(canonical(value), null, 2) + "\n", "INVENTORY_CANONICAL_BYTES");
  strictEqual(sha(bytes), inventoryHash, "INVENTORY_HASH");
  deepStrictEqual(value.operations.map((o: any) => o.id), approved, "APPROVED_OPERATIONS");
  return frozen(value);
}
export type Declaration = { caseId: string; operation: string; variant: string };
// All six current variants belong to ONE approved operation. No caller dispatch.
export const currentOperationPlan: readonly Declaration[] = frozen([
  { caseId: "current:get", operation: "health.current", variant: "get" },
  { caseId: "current:categories", operation: "health.current", variant: "categories" },
  { caseId: "current:explanation", operation: "health.current", variant: "explanation" },
  { caseId: "current:head", operation: "health.current", variant: "head" },
  { caseId: "current:head-categories", operation: "health.current", variant: "head-categories" },
  { caseId: "current:head-explanation", operation: "health.current", variant: "head-explanation" },
  { caseId: "recalculate:post", operation: "health.recalculate", variant: "post" },
  { caseId: "history:get", operation: "health.history", variant: "get" },
]);
export function validateDeclarations(input: readonly Declaration[]) {
  strictEqual(Array.isArray(input), true, "PLAN_ARRAY");
  // Inspect data descriptors BEFORE cloning: callbacks/accessors/extra authority
  // fields are not accepted, even if JSON serialization would erase them.
  const result = input.map(item => {
    deepStrictEqual(Reflect.ownKeys(item).sort(), ["caseId", "operation", "variant"], "PLAN_FIELDS");
    for (const field of Object.values(Object.getOwnPropertyDescriptors(item)))
      strictEqual("value" in field && typeof field.value === "string", true, "PLAN_DATA_ONLY");
    return { caseId: item.caseId, operation: item.operation, variant: item.variant };
  });
  strictEqual(new Set(result.map(x => x.caseId)).size, result.length, "DUPLICATE_CASE");
  strictEqual(result.length, currentOperationPlan.length, "INCOMPLETE_PLAN");
  for (const item of result)
    deepStrictEqual(item, currentOperationPlan.find(x => x.caseId === item.caseId), "OPERATION_CASE_MAPPING");
  return frozen(result);
}
function verifiedApplicability() {
  const inventory = verifyInventoryBytes(readFileSync(join(root, inventoryPath)));
  const bytes = readFileSync(join(root, candidateReference));
  const tracked = verifyCandidateReferenceBytes(bytes);
  const paths = Object.keys(tracked).filter(p => p.startsWith(candidatePrefix)).sort();
  strictEqual(paths.length, 350, "CANDIDATE_MEMBERSHIP");
  // Also pin the pre-existing runner/adapter used to execute this candidate.
  paths.push("docs/health-v9-native-qualification/extended-fixture.ts",
    "docs/health-v9-native-qualification/native.vitest.config.ts",
    "docs/health-v9-native-qualification/db-adapter.ts");
  for (const path of paths) {
    strictEqual(realpathSync(join(root, path)), join(root, path), "CANDIDATE_SYMLINK");
    verifyCandidateSourceBytes(readFileSync(join(root, path)), tracked[path]);
  }
  const approval = inventory.approval;
  strictEqual(sha(readFileSync(join(root, approval.reference))), approval.referenceSha256, "APPROVAL_REFERENCE");
  auditDirectory(directory);
  const oracle = readdirSync(directory).filter(f => f.endsWith(".ts") || f === "tsconfig.json").sort()
    .map(f => [f, sha(readFileSync(join(directory, f)))]);
  return frozen({ inventory, candidateIdentity: candidateReferenceHash,
    oracleIdentity: sha(JSON.stringify(oracle)), inventoryIdentity: inventoryHash });
}
export type Terminal = "PASSED" | "FAILED" | "BLOCKED" | "SKIPPED" | "INFRASTRUCTURE_FAILED";
export function terminalStatus(statuses: readonly Terminal[], runnerSuccessful: boolean): Terminal {
  if (!runnerSuccessful || statuses.includes("INFRASTRUCTURE_FAILED")) return "INFRASTRUCTURE_FAILED";
  if (statuses.includes("FAILED")) return "FAILED";
  if (statuses.length !== currentOperationPlan.length || statuses.includes("BLOCKED")) return "BLOCKED";
  if (statuses.includes("SKIPPED")) return "SKIPPED";
  return statuses.every(s => s === "PASSED") ? "PASSED" : "FAILED";
}
export function validateCorrespondence(rows: any[]) {
  strictEqual(rows.length, currentOperationPlan.length, "INCOMPLETE_AGGREGATE");
  strictEqual(new Set(rows.map(x => x.caseId)).size, rows.length, "DUPLICATE_TERMINAL");
  rows.forEach(row => {
    const declaration = currentOperationPlan.find(p => p.caseId === row.caseId);
    strictEqual(!!declaration, true, "UNDECLARED_OPERATION");
    strictEqual(row.operation, declaration!.operation, "WRONG_OPERATION_CASE");
    strictEqual(row.variant, declaration!.variant, "WRONG_VARIANT");
  });
}
function compare(row: any, bike: string, comparisonStarted: () => void = () => {}) {
  strictEqual(row.status, 200, "HTTP_STATUS");
  strictEqual(row.executed, true, "NOT_EXECUTED");
  strictEqual(row.admitted, true, "NOT_ADMITTED");
  strictEqual(row.observed, true, "NOT_OBSERVED");
  const history = row.operation === "health.history";
  deepStrictEqual(row.phases, history ? ["history"] : ["capture", "current"], "EXECUTION_BOUNDARY");
  comparisonStarted();
  deepStrictEqual(row.counts, { roots: 1, categories: 10 }, "PERSISTED_ACCOUNTING");
  if (row.variant.startsWith("head")) { strictEqual(row.body, "", "HEAD_BODY"); return; }
  const body = history ? row.body.snapshots[0] : row.body;
  strictEqual(row.body.motorcycleId, bike, "SUBJECT");
  if (history) strictEqual(row.body.snapshots.length, 1, "HISTORY_COUNT");
  strictEqual(body.calculationVersion, "9.0.0", "VERSION");
  strictEqual(body.calculatedAt, evaluationTime, "INSTANT");
  strictEqual(body.resultKind, "STORED", "RESULT_KIND");
  const expected = expectedPristine();
  if (row.variant === "explanation") {
    for (const key of ["overallScore", "overallStatus", "confidence", "evidenceCoverage"] as const)
      deepStrictEqual(body[key], expected[key], key);
    deepStrictEqual([...body.categoriesNeedingAttention].sort(), Object.keys(expected.categories).sort(), "ATTENTION");
  } else {
    deepStrictEqual(numericalProjection(body, row.variant === "categories"),
      row.variant === "categories" ? { categories: expected.categories } : expected, "INDEPENDENT_NUMERICAL_COMPARISON");
  }
}
// Exported validators issue NO credentials. Only the private spawned-run path
// below can populate the session's receipt authority maps.
export function validateObservedCase(row: any, bike: string) { compare(row, bike); }
export function currentOperationSession(declarations: readonly Declaration[] = currentOperationPlan) {
  const plan = validateDeclarations(declarations);
  const applicability = verifiedApplicability();
  const session = randomUUID();
  let generation = 0, running = false;
  const receipts = new WeakMap<object, any>(), cases = new WeakMap<object, any>();
  const currentBinding = () => {
    const now = verifiedApplicability();
    deepStrictEqual(now, applicability, "APPLICABILITY_CHANGED");
    return { candidateIdentity: now.candidateIdentity, oracleIdentity: now.oracleIdentity,
      inventoryIdentity: now.inventoryIdentity };
  };
  function authenticated(receipt: any, requested?: any) {
    const proof = receipt && receipts.get(receipt);
    strictEqual(!!proof, true, "FORGED_FOREIGN_OR_HISTORICAL_RECEIPT");
    strictEqual(proof.generation, generation, "STALE_GENERATION");
    deepStrictEqual(currentBinding(), proof.applicability, "APPLICABILITY");
    strictEqual(sha(process.env.G49_LOCAL_DATABASE_URL ?? ""), receipt.binding.environmentIdentity, "ENVIRONMENT_CHANGED");
    for (const [path, digest] of Object.entries(proof.evidence) as [string, string][])
      strictEqual(sha(readFileSync(path)), digest, "EVIDENCE_CHANGED");
    if (requested) deepStrictEqual(requested, receipt.binding, "WRONG_APPLICABILITY_BINDING");
    return proof;
  }
  async function execute(negativeControl = false) {
      strictEqual(running, false, "SESSION_ALREADY_RUNNING");
      currentBinding();
      // A caller cannot select a URL, handler, observation, expected result, or
      // worker through a scenario. Only this local disposable endpoint is used.
      const database = process.env.G49_LOCAL_DATABASE_URL;
      if (!database) throw Error("G49_LOCAL_DATABASE_REQUIRED");
      const endpoint = new URL(database);
      strictEqual(endpoint.hostname, "127.0.0.1", "LOCAL_DATABASE_ONLY");
      strictEqual(endpoint.port, "55444", "RETAINED_PRIVATE_ADAPTER_PORT");
      strictEqual(endpoint.password, "", "DISPOSABLE_TRUST_AUTH_ONLY");
      strictEqual(endpoint.pathname, "/postgres", "DISPOSABLE_ADMIN_DATABASE");
      running = true;
      const g = ++generation, run = randomUUID();
      const output = join(root, ".local/health-runtime-evidence/g49/runs", run);
      mkdirSync(output, { recursive: true, mode: 0o700 });
      const evidencePath = join(output, "observations.json"), runnerPath = join(output, "runner.json");
      const command = ["exec", "vitest", "run", "--no-cache", "--config",
        join(directory, "currentOperationDriver.config.ts"), "--reporter=json", "--outputFile", runnerPath];
      writeFileSync(join(output, "command.json"), JSON.stringify({ command: ["pnpm", ...command], session, run, generation: g }));
      let raw: any, exit: number | null = null, signal: string | null = null, log = "", error = "";
      const environmentIdentity = sha(database);
      try {
        await new Promise<void>(resolve => {
          const child = spawn("pnpm", command, {
            cwd: join(root, "artifacts/api-server"), detached: true,
            env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "test",
              CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
              CLERK_PUBLISHABLE_KEY: process.env.CLERK_PUBLISHABLE_KEY,
              DATABASE_URL: database, G49_RUN: run, G49_SESSION: session,
              G49_GENERATION: String(g), G49_EVIDENCE: evidencePath,
              G49_NEGATIVE_CONTROL: negativeControl ? "nonzero-after-observation" : "" },
            stdio: ["ignore", "pipe", "pipe"],
          });
          const timer = setTimeout(() => { try { process.kill(-child.pid!, "SIGKILL"); } catch {} }, 180_000);
          child.stdout.on("data", b => { log += b.toString(); });
          child.stderr.on("data", b => { error += b.toString(); });
          child.on("error", e => { error += String(e); });
          child.on("close", (code, sig) => { clearTimeout(timer); exit = code; signal = sig; resolve(); });
        });
        writeFileSync(join(output, "stdout.log"), log);
        writeFileSync(join(output, "stderr.log"), error);
        const terminalPath = join(output, "terminal.json");
        writeFileSync(terminalPath, JSON.stringify({ exit, signal }));
        const evidence: Record<string, string> = { [terminalPath]: sha(readFileSync(terminalPath)) };
        let runnerSuccessful = false, negativeDetected = false;
        try {
          const runnerBytes = readFileSync(runnerPath), observationBytes = readFileSync(evidencePath);
          const runner = JSON.parse(runnerBytes.toString()); raw = JSON.parse(observationBytes.toString());
          evidence[runnerPath] = sha(runnerBytes); evidence[evidencePath] = sha(observationBytes);
          runnerSuccessful = exit === 0 && signal === null && runner.success === true &&
            runner.numPassedTests === 1 && runner.numFailedTests === 0 &&
            runner.numPendingTests === 0 && runner.numTodoTests === 0;
          negativeDetected = negativeControl && exit === 1 && signal === null &&
            runner.numFailedTests === 1 && runner.testResults.some((file: any) =>
              file.assertionResults.some((test: any) => test.failureMessages.some((message: string) =>
                message.includes("G49_NEGATIVE_NONZERO_AFTER_OBSERVATION"))));
          strictEqual(raw.run, run, "RUN_ID");
          strictEqual(raw.session, session, "SESSION_ID");
          strictEqual(raw.generation, g, "GENERATION_ID");
          strictEqual(raw.environmentIdentity, environmentIdentity, "ENVIRONMENT_ID");
          strictEqual(/^phase1_test_/.test(raw.database), true, "DISPOSABLE_EVIDENCE");
          validateCorrespondence(raw.rows);
        } catch { runnerSuccessful = false; raw = undefined; }
        const observations = plan.map(declaration => {
          const matches = raw?.rows?.filter((x: any) => x.caseId === declaration.caseId) ?? [];
          const row = matches.length === 1 ? matches[0] : undefined;
          let status: Terminal = row ? "FAILED" : "BLOCKED", reason = row ? "" : "MISSING", compared = false;
          if (row) try {
            deepStrictEqual({ caseId: row.caseId, operation: row.operation, variant: row.variant }, declaration);
            compare(row, raw.bike, () => { compared = true; }); status = "PASSED";
          } catch (e) { reason = String(e); }
          return frozen({ ...declaration, status, reason,
            admitted: row?.admitted === true, executed: row?.executed === true,
            observed: row?.observed === true, compared,
            terminallyAccounted: true });
        });
        const status = terminalStatus(observations.map(x => x.status), runnerSuccessful);
        currentBinding(); // fail closed on any mid-run inventory/candidate/oracle edit
        const binding = frozen({ ...currentBinding(), session, run, generation: g,
          environmentIdentity, evidenceIdentity: sha(JSON.stringify(evidence)) });
        const authoritativeCases = observations.map(row => {
          const receipt = frozen({ ...row, binding, receipted: runnerSuccessful && row.status === "PASSED" });
          if (receipt.receipted) cases.set(receipt, { generation: g, binding });
          return receipt;
        });
        const receipt = frozen({ scope: "DECLARED_ORACLE_OPERATIONS_ONLY", status, binding,
          approvedOperations: [...approved], declaredOperations: [...new Set(plan.map(x => x.operation))],
          operationAccounting: Object.fromEntries(
            (["admitted", "executed", "observed", "compared", "terminallyAccounted", "receipted"] as const)
              .map(stage => [stage, approved.filter(operation => {
                const required = authoritativeCases.filter(row => row.operation === operation);
                return required.length > 0 && required.every(row => row[stage]);
              })])),
          cases: authoritativeCases, runnerSuccessful, evidenceDirectory: output });
        receipts.set(receipt, { generation: g, applicability: currentBinding(), evidence, status });
        writeFileSync(join(output, "receipt-diagnostic.json"), JSON.stringify(receipt, null, 2));
        if (negativeControl) {
          // Detection never enters ordinary acceptance authority.
          receipts.delete(receipt);
          strictEqual(negativeDetected && status === "INFRASTRUCTURE_FAILED" &&
            observations.every(row => row.status === "PASSED") &&
            authoritativeCases.every(row => !row.receipted), true, "NEGATIVE_CONTROL_NOT_DEMONSTRATED");
          return frozen({ kind: "NEGATIVE_CONTROL_DETECTION" as const,
            control: "nonzero-after-observation", ordinaryOperationReceipt: false,
            binding, evidenceDirectory: output });
        }
        return receipt;
      } finally { running = false; }
  }
  return Object.freeze({
    inventory: applicability.inventory, plan,
    invalidate() { generation++; },
    run: () => execute(false),
    runNegativeControl: () => execute(true),
    requirePass(receipt: any, requestedBinding?: any) {
      const proof = authenticated(receipt, requestedBinding);
      strictEqual(proof.status, "PASSED", `G49_NOT_PASS:${proof.status}`);
      validateCorrespondence(receipt.cases);
      for (const row of receipt.cases) {
        const proof = cases.get(row);
        strictEqual(!!proof && proof.generation === generation, true, "CASE_RECEIPT_AUTHORITY");
        deepStrictEqual(proof.binding, receipt.binding, "CASE_BINDING");
        strictEqual(row.receipted, true, "UNRECEIPTED");
      }
    },
  });
}
