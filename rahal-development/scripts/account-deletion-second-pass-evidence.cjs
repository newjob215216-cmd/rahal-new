// Read-only hashes of source and historical evidence; outputs only into this pass.
const fs = require("node:fs");
const cp = require("node:child_process");
const crypto = require("node:crypto");
const dir = "generated-artifacts/account-deletion-second-pass";
const hash = path => crypto.createHash("sha256").update(fs.readFileSync(path)).digest("hex");
const walk = path => !fs.existsSync(path) ? [] : fs.readdirSync(path, { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(`${path}/${e.name}`) : [`${path}/${e.name}`]);
const baselinePath = `${dir}/baseline.json`;
fs.mkdirSync(dir, { recursive: true });
if (process.argv[2] === "baseline") {
  if (fs.existsSync(baselinePath)) throw new Error("Refusing to overwrite baseline");
  const paths = [...new Set([
    ...cp.execSync("git ls-files -z").toString().split("\0").filter(Boolean),
    ...walk("generated-artifacts/account-deletion-corrections"),
    ...walk("generated-artifacts/account-deletion-review"),
  ])].filter(p => fs.existsSync(p) && fs.statSync(p).isFile());
  fs.writeFileSync(baselinePath, JSON.stringify(Object.fromEntries(paths.map(p => [p, hash(p)])), null, 2));
  console.log(JSON.stringify({ capturedFiles: paths.length }));
} else {
  const baseline = JSON.parse(fs.readFileSync(baselinePath));
  const changed = Object.entries(baseline).filter(([p, h]) => !fs.existsSync(p) || hash(p) !== h).map(([p]) => p);
  const protectedPath = p => /health|odometer|scannerConsent|scannerUploadAcceptance|privateObjectCleanup|maintenanceEngine|maintenanceCommand/i.test(p) ||
    /^lib\/db\/migrations\//.test(p) || p.startsWith("generated-artifacts/account-deletion-") ||
    /^docs\/account-deletion-(?!second-pass)/.test(p);
  const original = JSON.parse(fs.readFileSync("generated-artifacts/account-deletion-corrections/baseline.json"));
  const originalProtected = Object.entries(original).filter(([p]) => protectedPath(p));
  const result = {
    baselineFiles: Object.keys(baseline).length, changed,
    created: cp.execSync("git ls-files --others --exclude-standard -z").toString().split("\0").filter(Boolean),
    protectedFailures: changed.filter(protectedPath),
    originalProtected: originalProtected.map(([path, sha256]) => ({
      path, sha256, same: fs.existsSync(path) && hash(path) === sha256,
    })),
  };
  // Historical first-pass authorized differences are disclosed, not rewritten.
  result.originalProtectedDifferences = result.originalProtected.filter(x => !x.same);
  result.generatedFiles = walk(dir).filter(p => !/\/integrity\.(json|log|exit)$/.test(p))
    .map(path => ({ path, bytes: fs.statSync(path).size, sha256: hash(path) }));
  fs.writeFileSync(`${dir}/integrity.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  if (result.protectedFailures.length) process.exitCode = 1;
}
