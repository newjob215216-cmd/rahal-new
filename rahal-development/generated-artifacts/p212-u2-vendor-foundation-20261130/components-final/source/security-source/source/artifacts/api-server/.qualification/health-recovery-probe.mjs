// Disposable qualification only. Not imported by production or normal discovery.
// Reuse reviewed fixture/loader plumbing without editing the original runner.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

let source = await readFile(new URL("./runtime-closure.mjs", import.meta.url), "utf8");
function replaceOnce(before, after) {
  assert.equal(source.split(before).length, 2, "Runner anchor changed; refuse adaptation");
  source = source.replace(before, after);
}
replaceOnce("docs/health-runtime-closure-evidence", "docs/health-recovery-probe-evidence");
replaceOnce('scenario: "RC-INDEX-01"', 'scenario: "RECOVERY-ISOLATED-01"');
replaceOnce("phase1_test_closure_", "phase1_test_recovery_");
replaceOnce('async function protect(c, owner, bike) {',
  'let lockBudget;\nasync function protect(c, owner, bike) {');
replaceOnce('await q(c, "BEGIN ISOLATION LEVEL READ COMMITTED");',
  'await q(c, "BEGIN ISOLATION LEVEL READ COMMITTED");\n' +
  'if (lockBudget !== undefined) await q(c, "select set_config(\'lock_timeout\', $1, true)", [lockBudget + "ms"]);');
replaceOnce("loadCalculation as qualificationLoad, persisted as qualificationPersisted",
  "loadCalculation as qualificationLoad, persisted as qualificationPersisted, calculateAndPersistUnshared as qualificationActualOperation");
replaceOnce('outfile: path.resolve(".qualification/captured.mjs")',
  'outfile: path.resolve(".qualification/recovery-captured.mjs")');
replaceOnce('modules = await import("./captured.mjs");',
  'modules = await import(new URL("file:" + path.resolve(".qualification/recovery-captured.mjs")).href);');
const start = source.indexOf("  // Completed REINDEX");
const end = source.indexOf("\n} catch (e) {", start);
assert(start > 0 && end > start, "Scenario anchors changed");
source = source.slice(0, start) + `
  const probe = await import(new URL("file:" + path.resolve(".qualification/health-recovery-scenarios.mjs")).href);
  await probe.run({
    q, protect, observe, setup, writer, health, observer, modules, evidence, owner, bike, drizzle,
    setBudget(value) { lockBudget = value; },
  });
  evidence.status = "PRODUCT DEFECT — FROZEN RUNTIME FRESHNESS ATTACK SURVIVES; STOP";
  process.exitCode = 1;
` + source.slice(end);
// Node evaluates this adapter from the API package for package-local resolution.
const result = spawnSync(process.execPath, ["--input-type=module"], {
  cwd: process.cwd(), input: source, encoding: "utf8",
  stdio: ["pipe", "pipe", "pipe"], timeout: 120_000, maxBuffer: 4 * 1024 * 1024,
});
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.error) {
  // Do not claim cleanup when the outer containment limit terminated the child.
  console.error("Probe containment failed; inspect only its owned disposable database.");
}
console.log(JSON.stringify({
  runnerExit: result.status, runnerSignal: result.signal, runnerCompleted: !result.error,
  qualificationPass: false,
}));
process.exitCode = result.status ?? 1;