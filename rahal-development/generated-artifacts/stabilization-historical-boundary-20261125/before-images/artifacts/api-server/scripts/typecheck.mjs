import ts from "typescript";
import path from "node:path";
import { fileURLToPath } from "node:url";

const apiRoot = fileURLToPath(new URL("../", import.meta.url));
const workspaceRoot = path.resolve(apiRoot, "../..");
const historicalDrivers = [
  "src/test/healthV9Oracle/currentOperationDriver.config.ts",
  "src/test/healthV9Oracle/currentOperationDriver.test.ts",
].map(file => path.resolve(apiRoot, file));

export function compilationInputs(fileNames) {
  const historical = new Set(historicalDrivers);
  return {
    current: fileNames.filter(file => !historical.has(path.resolve(file))),
    historical: fileNames.filter(file => historical.has(path.resolve(file))),
  };
}

export function compileBoundary(name, fileNames, options, historical = false) {
  const host = ts.createCompilerHost(options);
  // Ambient type lookup must use the API package context even when a caller
  // invokes this module from the workspace root.
  host.getCurrentDirectory = () => apiRoot;
  if (historical) {
    // The archived tree intentionally has no node_modules. Use the same
    // installed dependency context as the native Vitest qualification driver,
    // without executing that driver or replacing its relative source imports.
    const dependencyAnchor = path.join(apiRoot, "__historical_dependencies__.ts");
    host.resolveModuleNames = (names, containingFile) => names.map(specifier => {
      const primary = ts.resolveModuleName(specifier, containingFile, options, host).resolvedModule;
      if (primary || specifier.startsWith(".") || path.isAbsolute(specifier)) return primary;
      return ts.resolveModuleName(specifier, dependencyAnchor, options, host).resolvedModule ??
        ts.resolveModuleName(specifier, path.join(workspaceRoot, "lib/db/__dependencies__.ts"), options, host).resolvedModule;
    });
  }
  const program = ts.createProgram(fileNames, options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  console.log(`[${name}] ${fileNames.length} root files; ${diagnostics.length} diagnostics`);
  if (diagnostics.length) console.log(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCurrentDirectory: () => apiRoot,
    getCanonicalFileName: file => file,
    getNewLine: () => "\n",
  }));
  return diagnostics.length;
}

export function main() {
  const configPath = path.join(apiRoot, "tsconfig.json");
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, apiRoot);
  if (parsed.errors.length) throw new Error(ts.formatDiagnostics(parsed.errors, {
    getCurrentDirectory: () => apiRoot,
    getCanonicalFileName: file => file,
    getNewLine: () => "\n",
  }));
  const inputs = compilationInputs(parsed.fileNames);
  if (inputs.historical.length !== historicalDrivers.length ||
      inputs.current.length + inputs.historical.length !== parsed.fileNames.length) {
    throw new Error("Typecheck boundary omitted an existing source input");
  }
  // This is a no-emit check; cross-package test imports must retain their real
  // source identity rather than pretending to be under the API output root.
  const options = { ...parsed.options, rootDir: workspaceRoot, noEmit: true,
    incremental: false, tsBuildInfoFile: undefined, allowImportingTsExtensions: true };
  const current = compileBoundary("application and current tests", inputs.current, options);
  const historical = compileBoundary("historical Health qualification", inputs.historical, {
    ...options,
    typeRoots: [
      path.join(apiRoot, "node_modules/@types"),
      path.join(workspaceRoot, "lib/db/node_modules/@types"),
      path.join(workspaceRoot, "node_modules/@types"),
    ],
    paths: {
      ...options.paths,
      "@workspace/db": [path.join(apiRoot, "scripts/qualificationDb.d.ts")],
      "@workspace/db/schema": [path.join(workspaceRoot,
        "docs/health-v9-final-temporal-implementation/b/lib/db/src/schema/rahal.ts")],
    },
  }, true);
  process.exitCode = current || historical ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
