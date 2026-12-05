// Narrow accidental-secret check, not a historical/full security certification.
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureScanner } from "../../rahal-development/scripts/security/install-gitleaks.mjs";
import { scan } from "../../rahal-development/scripts/security/secret-preflight.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const output = path.join(root, "generated-artifacts");
await mkdir(output, { recursive: true });
const scratch = await mkdtemp(path.join(output, "handoff-secret-scan-"));
try {
  const inputs = path.join(scratch, "inputs");
  await mkdir(inputs);
  const git = args => execFileSync("git", args, {
    cwd: root, encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: process.env.HOME },
  }).split("\0").filter(Boolean);
  const files = [...new Set([
    ...git(["diff", "--name-only", "-z", "9dc3d2528491836f2ec71f1d002fb62ec2042126"]),
    ...git(["ls-files", "--others", "--exclude-standard", "-z"]),
  ])];
  for (const file of files) {
    await mkdir(path.dirname(path.join(inputs, file)), { recursive: true });
    await cp(path.join(root, file), path.join(inputs, file));
  }
  for (const [name, source] of [
    ["frontend-export", "motorcycle-competition/artifacts/rahal/dist"],
    ["api-output", "rahal-development/.development-output/api"],
  ]) {
    await cp(path.join(root, source), path.join(inputs, name), {
      recursive: true, filter: source => path.basename(source) !== "node_modules",
    });
  }
  const bin = await ensureScanner();
  const result = scan(bin, "dir", inputs, scratch);
  const findings = [];
  for (const finding of result.rows) {
    const file = path.relative(inputs, finding.file);
    assertInputPath(file);
    const line = (await readFile(finding.file, "utf8")).split("\n")[finding.line - 1];
    const span = line?.slice(finding.startColumn - 1, finding.endColumn);
    let classification = "UNREVIEWED";
    let reason = "";
    if (span && finding.line === finding.endLine) {
      const digest = createHash("sha256").update(span).digest("hex");
      if (finding.rule === "generic-api-key" &&
          span.includes("pk_test_aGFuZG9mZi5leGFtcGxlJA==")) {
        // Remove only the explicitly synthetic public key, then scan the entire
        // remaining matched span. Never suppress a line or generic credential rule.
        const residual = span.replaceAll("pk_test_aGFuZG9mZi5leGFtcGxlJA==", "");
        if (scan(bin, "stdin", null, scratch, { input: residual + "\n" }).rows.length === 0) {
          classification = "REVIEWED_NON_SECRET";
          reason = "Synthetic public build key encoding handoff.example$, residual matched span rescanned";
        }
      } else if (finding.rule === "rahal-quoted-credential" &&
          (file.startsWith("frontend-export/") || file === "scripts/handoff/secret-scan.mjs") &&
          [
            "763049a43fb8e6eda544a34cc9b840e4c8ab6a61c5c2002e6172ec0d8eaec971",
            "a2a4c0a0278b2d8b3b03eedabf80bbc44d517ef6f7b8e01a6de5afe561bdbec5",
          ].includes(digest) &&
          /AccessToken="access_token"/.test(line) && /RefreshToken="refresh_token"/.test(line)) {
        classification = "REVIEWED_NON_SECRET";
        reason = "Exact reviewed OAuth enum identifier span, not a token value";
      }
    }
    findings.push({ ...finding, file, fingerprint: `${file}:${finding.rule}:${finding.line}`,
      classification, reason });
  }
  const unreviewed = findings.filter(f => f.classification === "UNREVIEWED").length;
  // Existing metadata-only report template excludes matched secret values.
  const report = {
    scanner: "gitleaks 8.26.0", scope: "Outgoing worktree files plus fresh API/web output; dependency link excluded",
    excluded: "Unchanged historical source/archives, Git history, installed dependencies; not a full repository certification",
    outgoingFiles: files.sort(), findings,
    rawExit: result.exit, unreviewed, exit: unreviewed ? 1 : 0,
  };
  await writeFile(path.join(output, "secret-scan.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ scanner: report.scanner, outgoingFiles: files.length,
    rawFindings: findings.length, reviewedNonSecrets: findings.length - unreviewed,
    unreviewed, rawExit: result.exit, exit: report.exit }));
  process.exitCode = report.exit;
} finally {
  await rm(scratch, { recursive: true, force: true });
}

function assertInputPath(file) {
  if (file.startsWith("..") || path.isAbsolute(file)) throw new Error("SCAN_PATH_REFUSED");
}
