import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { runBoundaries, validationInputs } from "../../artifacts/api-server/scripts/typecheck.mjs";

const root = process.cwd();
const out = path.join(root, "generated-artifacts/master-stabilization-20261125/historical-study-v2");
fs.mkdirSync(out);
const api = path.join(root, "artifacts/api-server");
const fixture = path.join(root, "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts");
const config = ts.readConfigFile(path.join(api, "tsconfig.json"), ts.sys.readFile);
if (config.error) throw Error("Invalid API compiler input");
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, api);
if (parsed.errors.length) throw Error("Invalid compiler options");
const inputs = validationInputs(parsed.fileNames);
const apiRequire = createRequire(path.join(api, "scripts/typecheck.mjs"));
const metadata = Object.fromEntries(["typescript", "pg", "@types/pg"].map(name => {
  const resolved = apiRequire.resolve(`${name}/package.json`);
  return [name, { version: apiRequire(resolved).version, resolved: fs.realpathSync(resolved) }];
}));
const records = [];
runBoundaries("historical", inputs, {
  ...parsed.options, rootDir: root, noEmit: true, incremental: false,
  tsBuildInfoFile: undefined, allowImportingTsExtensions: true,
}, (name, roots, options) => {
  for (const variant of ["installed-types-control", "typed-compatibility-declaration", "untyped-runtime-resolution-negative-control"]) {
    const host = ts.createCompilerHost(options);
    host.getCurrentDirectory = () => api;
    const dependencyAnchor = path.join(api, "__historical_dependencies__.ts");
    const pgResolutions = [];
    const shim = path.join(out, "typed-pg-compatibility.d.ts");
    if (variant === "typed-compatibility-declaration") {
      const pgDeclaration = path.join(path.dirname(apiRequire.resolve("@types/pg/package.json")), "index.d.ts");
      if (!fs.existsSync(pgDeclaration)) throw Error("Missing installed pg declaration");
      fs.writeFileSync(shim, `export * from ${JSON.stringify(pgDeclaration)};\nimport * as pg from ${JSON.stringify(pgDeclaration)};\nexport default pg;\n`, { flag: "wx" });
    }
    host.resolveModuleNames = (names, containingFile) => names.map(specifier => {
      let resolved = ts.resolveModuleName(specifier, containingFile, options, host).resolvedModule;
      if (!resolved && !specifier.startsWith(".") && !path.isAbsolute(specifier)) {
        resolved = ts.resolveModuleName(specifier, dependencyAnchor, options, host).resolvedModule ??
          ts.resolveModuleName(specifier, path.join(root, "lib/db/__dependencies__.ts"), options, host).resolvedModule;
      }
      if (specifier === "pg") {
        const original = resolved?.resolvedFileName;
        if (containingFile === fixture && variant === "typed-compatibility-declaration") {
          resolved = { resolvedFileName: shim, extension: ts.Extension.Dts, isExternalLibraryImport: true };
        }
        if (containingFile === fixture && variant === "untyped-runtime-resolution-negative-control") {
          // Deliberately invalid remedy: demonstrate why forcing the existing
          // directive to consume TS7016 would merely discard available types.
          // This host exists only in scratch; never installed in source.
          resolved = { resolvedFileName: apiRequire.resolve("pg"), extension: ts.Extension.Js, isExternalLibraryImport: true };
        }
        pgResolutions.push({ containingFile: path.relative(root, containingFile),
          originalDeclaration: original, selected: resolved?.resolvedFileName });
      }
      return resolved;
    });
    const program = ts.createProgram(roots, options, host);
    const diagnostics = ts.getPreEmitDiagnostics(program);
    const diagnosticRows = diagnostics.map(d => ({
      code: d.code, file: d.file && path.relative(root, d.file.fileName),
      line: d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : undefined,
      message: ts.flattenDiagnosticMessageText(d.messageText, "\n"),
    }));
    const row = { variant, roots: roots.map(p => path.relative(root, p)),
      diagnostics: diagnosticRows, pgResolutions,
      disposition: variant === "untyped-runtime-resolution-negative-control"
        ? "REJECTED: per-file withholding of available declarations consumes the stale pragma; diagnostic manipulation, not an accepted historical-context proof"
        : "FAIL: fully typed pg remains valid and frozen @ts-expect-error remains unused" };
    records.push(row);
    fs.writeFileSync(path.join(out, `${variant}.json`), JSON.stringify(row, null, 2) + "\n", { flag: "wx" });
    console.log(JSON.stringify({ variant, diagnostics: diagnosticRows, disposition: row.disposition }));
  }
  return 0; // The study records diagnostic outcomes; it is not a passing typecheck.
});
fs.writeFileSync(path.join(out, "STUDY.json"), JSON.stringify({
  node: process.version, packages: metadata, importChain: [
    "artifacts/api-server/src/test/healthV9Oracle/currentOperationDriver.test.ts:4",
    "docs/health-v9-native-qualification/extended-fixture.ts:5",
    "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts:13-14",
  ],
  variants: records,
  result: "BLOCKED: no accepted repair proved without changing frozen source, hiding diagnostics, or a verified equivalent historical context",
  qualificationExecuted: false, databaseOpened: false, sourceFilesModified: false,
}, null, 2) + "\n", { flag: "wx" });
