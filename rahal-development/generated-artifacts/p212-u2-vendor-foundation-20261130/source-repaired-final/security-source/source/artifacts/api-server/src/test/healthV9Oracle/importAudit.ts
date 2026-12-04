import { readFileSync, readdirSync, realpathSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const builtins: Record<string, string[]> = {
  "assertions.ts": ["node:assert/strict"],
  "generator.ts": ["node:crypto"],
  "identity.ts": ["node:crypto"],
  "isolation.ts": ["node:worker_threads"],
  "sutCompiler.ts": ["node:fs", "typescript"],
  "databaseBoundary.test.ts": ["node:http", "node:crypto", "pino-http", "express", "../phase1Harness",
    "../../lib/healthEngine", "../../routes/healthIntelligence", "../../app", "@workspace/db"],
  "importAudit.ts": ["node:fs", "node:path", "typescript"],
  "currentOperationExpected.ts": ["node:assert"],
  "currentOperationHarness.ts": ["node:crypto", "node:fs", "node:path", "node:url", "node:child_process", "node:assert"],
  "currentOperationHarness.test.ts": ["node:fs", "node:crypto"],
  "currentOperationDriver.test.ts": ["node:crypto", "node:fs",
    "../../../../../docs/health-v9-native-qualification/extended-fixture"],
  "currentOperationDriver.config.ts": ["../../../../../docs/health-v9-native-qualification/native.vitest.config"],
};
const forbiddenNames = new Set(["require", "createRequire", "eval", "Function", "globalThis", "process", "fetch"]);
/**
 * Closed local graph, including type-only edges, re-exports and unreferenced modules.
 * Only the audit tool can import TypeScript; only test drivers can import Vitest.
 * Node builtins and those two existing development tools are explicit trust roots.
 */
export function auditSources(sources: Readonly<Record<string, string>>): { modules: string[]; edges: string[] } {
  const edges: string[] = [];
  const localEdges = new Map<string, string[]>();
  function dependency(file: string, specifier: string) {
    if (file === "currentOperationDriver.test.ts" && specifier.startsWith("./"))
      throw new Error("EXPECTED_RESULT_IN_SUT_DRIVER");
    if (specifier.startsWith("./") && !specifier.slice(2).includes("/") && !specifier.includes("\\")) {
      const target = specifier.slice(2).replace(/\.js$/, "").replace(/\.ts$/, "") + ".ts";
      localEdges.set(file, [...(localEdges.get(file) ?? []), target]);
      if (target === "sutCompiler.ts" && file !== "isolation.ts" && !file.endsWith(".test.ts")) {
        throw new Error(`SUT_TOOLING_LEAK:${file}`);
      }
      if (!Object.hasOwn(sources, target)) throw new Error(`MISSING_LOCAL_DEPENDENCY:${file}:${specifier}`);
      if (!file.endsWith(".test.ts") && (target.endsWith(".test.ts") ||
          (target === "importAudit.ts" && file !== "currentOperationHarness.ts"))) {
        throw new Error(`TOOLING_LEAK:${file}:${target}`);
      }
      edges.push(`${file} -> ${target}`);
      return;
    }
    const allowed = [...(builtins[file] ?? []), ...(file.endsWith(".test.ts") ? ["vitest", "node:url"] : [])];
    if (file === "mappingBoundary.test.ts" && specifier === "pino-http") {
      edges.push(`${file} -> pino-http [SUT logging type augmentation only]`);
      return;
    }
    if (file === "mappingBoundary.test.ts" && specifier === "../../routes/healthIntelligence") {
      edges.push(`${file} -> ${specifier} [SUT-only adapter; calculator and dependencies mocked]`);
      return;
    }
    if (!allowed.includes(specifier)) throw new Error(`FORBIDDEN_DEPENDENCY:${file}:${specifier}`);
    edges.push(`${file} -> ${specifier} [trusted platform/tooling]`);
  }
  for (const [file, text] of Object.entries(sources)) {
    if (!/^[A-Za-z0-9_.-]+\.ts$/.test(file)) throw new Error(`UNSUPPORTED_MODULE:${file}`);
    const parsed = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    function visit(node: ts.Node) {
      if (ts.isElementAccessExpression(node) && ts.isStringLiteral(node.argumentExpression) &&
          ["constructor", "__proto__", "prototype"].includes(node.argumentExpression.text)) {
        throw new Error(`COMPUTED_ESCAPE:${file}`);
      }
      if (ts.isPropertyAccessExpression(node) && ["constructor", "__proto__"].includes(node.name.text)) {
        throw new Error(`PROPERTY_ESCAPE:${file}`);
      }
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "readFileSync") {
        // Only the reviewed auditDirectory local-file read is permitted.
        // This is a narrow syntax safeguard, not a filesystem security sandbox.
        const argument = node.arguments[0];
        const sutRead = file === "sutCompiler.ts" && argument && ts.isNewExpression(argument) &&
          ts.isIdentifier(argument.expression) && argument.expression.text === "URL" &&
          argument.arguments?.[0] && ts.isStringLiteral(argument.arguments[0]) &&
          argument.arguments[0].text === "../../lib/healthEngine.ts";
        const g49Read = ["currentOperationHarness.ts", "currentOperationHarness.test.ts"].includes(file);
        if (!sutRead && !g49Read && (file !== "importAudit.ts" || !argument || !ts.isIdentifier(argument) || argument.text !== "full")) {
          throw new Error(`FILESYSTEM_READ_ESCAPE:${file}`);
        }
      }
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
        if (!ts.isStringLiteral(node.moduleSpecifier)) throw new Error(`NONLITERAL_IMPORT:${file}`);
        dependency(file, node.moduleSpecifier.text);
      }
      if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
        dependency(file, node.argument.literal.text);
      }
      if (ts.isImportEqualsDeclaration(node) ||
          (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)) {
        if (file === "databaseBoundary.test.ts" && ts.isCallExpression(node) &&
            node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0])) {
          dependency(file, node.arguments[0].text);
        } else throw new Error(`DYNAMIC_LOADING:${file}`);
      }
      const fixedWorkerOption = file === "isolation.ts" && ts.isIdentifier(node) && node.text === "eval" &&
        ts.isPropertyAssignment(node.parent) && node.parent.name === node && node.parent.initializer.kind === ts.SyntaxKind.TrueKeyword;
      const testHttp = file === "databaseBoundary.test.ts" && ts.isIdentifier(node) && node.text === "fetch";
      const g49Platform = ["currentOperationHarness.ts", "currentOperationDriver.test.ts", "currentOperationHarness.test.ts"].includes(file)
        && ts.isIdentifier(node) && ["process", "fetch"].includes(node.text);
      if (ts.isIdentifier(node) && forbiddenNames.has(node.text) && !fixedWorkerOption && !testHttp && !g49Platform) {
        throw new Error(`FORBIDDEN_ESCAPE:${file}:${node.text}`);
      }
      ts.forEachChild(node, visit);
    }
    visit(parsed);
    for (const reference of [...parsed.referencedFiles, ...parsed.typeReferenceDirectives]) {
      throw new Error(`REFERENCE_ESCAPE:${file}:${reference.fileName}`);
    }
  }
  for (const root of ["numerical.ts", "vectors.ts", "identity.ts", "identityProjection.ts", "fullIdentityFixture.ts", "contract.ts", "sourceAdmission.ts", "currentOperationExpected.ts"]) {
    const visited = new Set<string>();
    const walk = (name: string) => {
      if (visited.has(name)) return;
      visited.add(name);
      if (["sutCompiler.ts", "isolation.ts", "importAudit.ts", "currentOperationHarness.ts",
        "currentOperationDriver.test.ts", "currentOperationDriver.config.ts"].includes(name)) throw new Error(`REFERENCE_SUT_LEAK:${root}:${name}`);
      (localEdges.get(name) ?? []).forEach(walk);
    };
    if (Object.hasOwn(sources, root)) walk(root);
  }
  return { modules: Object.keys(sources).sort(), edges: edges.sort() };
}
export function auditDirectory(directory: string) {
  const root = realpathSync(directory);
  const sources: Record<string, string> = {};
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || entry.isDirectory()) throw new Error(`UNSUPPORTED_TREE_ENTRY:${entry.name}`);
    if (entry.name.endsWith(".md") || entry.name === "tsconfig.json") continue;
    if (!entry.name.endsWith(".ts")) throw new Error(`UNSUPPORTED_TREE_FILE:${entry.name}`);
    const full = join(root, entry.name);
    if (realpathSync(full) !== full) throw new Error(`SYMLINK_ESCAPE:${entry.name}`);
    sources[entry.name] = readFileSync(full, "utf8");
  }
  return auditSources(sources);
}