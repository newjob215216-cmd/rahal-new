// Scratch proposal only. Does not edit the frozen file or install a host hook.
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { runBoundaries, validationInputs } from "../../artifacts/api-server/scripts/typecheck.mjs";

const root = process.cwd(), api = path.join(root, "artifacts/api-server");
const out = path.join(root, "generated-artifacts/master-stabilization-20261125/annotation-proposal");
fs.mkdirSync(out);
const fixture = path.join(root, "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts");
const original = fs.readFileSync(fixture, "utf8");
const line = "// @ts-expect-error pg has no package-local declaration in this fixture.\n";
if (original.split(line).length !== 2) throw Error("Expected exactly one obsolete annotation");
const candidate = original.replace(line, "");
fs.writeFileSync(path.join(out, "FROZEN_BEFORE.txt"), original, { flag: "wx" });
fs.writeFileSync(path.join(out, "PROPOSED_ONLY_NOT_APPLIED.txt"), candidate, { flag: "wx" });
const hash = value => createHash("sha256").update(value).digest("hex");
const emit = value => ts.transpileModule(value, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    removeComments: true, sourceMap: false },
}).outputText;
const originalJs = emit(original), candidateJs = emit(candidate);
if (originalJs !== candidateJs) throw Error("Proposed comment removal changed emitted code");
const config = ts.readConfigFile(path.join(api, "tsconfig.json"), ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, api);
const results = [];
runBoundaries("historical", validationInputs(parsed.fileNames), {
  ...parsed.options, rootDir: root, noEmit: true, incremental: false,
  tsBuildInfoFile: undefined, allowImportingTsExtensions: true,
}, (name, roots, options) => {
  const host = ts.createCompilerHost(options);
  host.getCurrentDirectory = () => api;
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (file, version, ...args) => path.resolve(file) === fixture
    ? ts.createSourceFile(file, candidate, version, true)
    : getSourceFile(file, version, ...args);
  host.resolveModuleNames = (names, containingFile) => names.map(specifier => {
    const direct = ts.resolveModuleName(specifier, containingFile, options, host).resolvedModule;
    if (direct || specifier.startsWith(".") || path.isAbsolute(specifier)) return direct;
    return ts.resolveModuleName(specifier, path.join(api, "__historical_dependencies__.ts"), options, host).resolvedModule ??
      ts.resolveModuleName(specifier, path.join(root, "lib/db/__dependencies__.ts"), options, host).resolvedModule;
  });
  const program = ts.createProgram(roots, options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  results.push(...diagnostics.map(d => ({ code: d.code, message: ts.flattenDiagnosticMessageText(d.messageText, "\n") })));
  return diagnostics.length;
});
if (fs.readFileSync(fixture, "utf8") !== original) throw Error("Frozen source changed");
const result = {
  status: "PROPOSED ONLY / NOT APPLIED / OWNER APPROVAL REQUIRED",
  file: path.relative(root, fixture), originalSha256: hash(original),
  candidateSha256: hash(candidate), runtimeCodeSha256: hash(originalJs),
  commentFreeEmittedCodeEqual: true, prototypeDiagnostics: results,
  compiler: ts.version, frozenFileUnchanged: true,
  currentHistoricalDiagnosticStillApplicable: true,
  qualificationExecuted: false,
  consequence: "Applying this exact edit would change frozen source identity. Original failed receipts must remain historical; no qualification or U2 closure is implied.",
};
fs.writeFileSync(path.join(out, "PROPOSAL_EVIDENCE.json"), JSON.stringify(result, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify(result, null, 2));
