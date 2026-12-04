// Compile-only source verification. Never imports or executes either fixture.
import fs from "node:fs";
import ts from "typescript";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const out = "generated-artifacts/historical-provenance-20261125";
const manifest = JSON.parse(fs.readFileSync("docs/engineering/HISTORICAL_HEALTH_SOURCE_PROVENANCE.json", "utf8"));
const sha = value => createHash("sha256").update(value).digest("hex");
const original = fs.readFileSync(`${out}/historical-original/phase1Harness.ts`);
const current = fs.readFileSync(manifest.source_path);
const annotation = "// @ts-expect-error pg has no package-local declaration in this fixture.\n";
if (original.toString().split(annotation).length !== 2 ||
    !current.equals(Buffer.from(original.toString().replace(annotation, "")))) {
  throw Error("Diff is not exactly the approved one-line deletion");
}
if (sha(original) !== manifest.original_frozen.sha256 ||
    sha(current) !== manifest.approved_maintained_descendant.sha256) {
  throw Error("Source identity mismatch");
}
if (ts.version !== manifest.compiler_context.typescript_version) {
  throw Error("Compiler version differs from the previously verified context");
}
const contextInputs = {
  "artifacts/api-server/scripts/typecheck.mjs": "typecheck_script_sha256",
  "artifacts/api-server/tsconfig.json": "api_tsconfig_sha256",
  "artifacts/api-server/scripts/qualificationDb.d.ts": "qualification_db_declaration_sha256",
  "pnpm-lock.yaml": "pnpm_lockfile_sha256",
};
const historicalParts = [0, 1].map(i => JSON.parse(fs.readFileSync(
  `generated-artifacts/approved-historical-annotation-20261125/after/source-part-${i}.json`, "utf8")));
const priorFiles = Object.assign({}, ...historicalParts.map(p => p.files));
const context = {};
for (const [file, key] of Object.entries(contextInputs)) {
  const actual = sha(fs.readFileSync(file));
  if (actual !== manifest.compiler_context[key] || priorFiles[file]?.sha256 !== actual) {
    throw Error(`Compiler input no longer matches prior evidence: ${file}`);
  }
  context[file] = actual;
}
const emit = source => ts.transpileModule(source.toString(), { compilerOptions: {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
  removeComments: true, sourceMap: false,
} }).outputText;
const originalJs = emit(original), currentJs = emit(current);
if (originalJs !== currentJs ||
    sha(currentJs) !== manifest.runtime_code_equivalence.comment_free_emitted_javascript_sha256) {
  throw Error("Emitted JavaScript equivalence failed");
}
const sourceCommit = execFileSync("git", ["--no-optional-locks", "show",
  `${manifest.approved_maintained_descendant.observed_existing_source_commit}:${manifest.source_path}`]);
const parentSource = execFileSync("git", ["--no-optional-locks", "show",
  `${manifest.approved_maintained_descendant.observed_source_commit_parent}:${manifest.source_path}`]);
if (!sourceCommit.equals(current) || !parentSource.equals(original)) {
  throw Error("Observed Git descendant bindings do not match the approved source pair");
}
const receipt = {
  exactApprovedOneLineDeletion: true, allOtherFixtureBytesUnchanged: true,
  originalSha256: sha(original), descendantSha256: sha(current),
  compiler: ts.version, compilerContextMatchesPriorReceipt: context,
  commentFreeEmittedJavaScriptEqual: true, emittedJavaScriptSha256: sha(currentJs),
  gitOriginalAndDescendantBindingsVerified: true,
  fixtureExecuted: false, databaseOpened: false, qualificationExecuted: false,
};
fs.writeFileSync(`${out}/SOURCE_VERIFICATION.json`, JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify(receipt, null, 2));
