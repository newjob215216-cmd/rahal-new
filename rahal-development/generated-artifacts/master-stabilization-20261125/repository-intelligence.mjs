import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const out = path.join(root, "generated-artifacts/master-stabilization-20261125/repository-intelligence");
fs.mkdirSync(out);
const read = file => JSON.parse(fs.readFileSync(file, "utf8"));
const baseline = read("generated-artifacts/master-stabilization-20261125/baseline/UMBRELLA_BASELINE.json");
const manifest = read("generated-artifacts/master-stabilization-20261125/baseline/source-union.json");
const graphRoot = "generated-artifacts/stabilization-reconciliation-20261125/historical/";
const graph = read(graphRoot + "HISTORICAL_REFERENCE_GRAPH.json");
const summary = read(graphRoot + "HISTORICAL_INVENTORY_SUMMARY.json");
if (summary.source_commit !== baseline.inputs.head) throw Error("Static graph source identity differs");
const git = args => execFileSync("git", ["--no-optional-locks", "-c", "core.fsmonitor=false",
  "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false", ...args], { encoding: "utf8" });
if (git(["diff", "--name-only", "HEAD"]).trim()) throw Error("Tracked source changed during graph reuse");
const tracked = git(["ls-files", "-z"]).split("\0").filter(Boolean);
const fileSet = new Set(tracked);
const allPaths = [...new Set([...tracked, ...Object.keys(manifest)])].sort();
const incoming = new Map(), outgoing = new Map(), literal = new Map(), unresolved = new Map();
const add = (map, key, value) => { if (!map.has(key)) map.set(key, []); map.get(key).push(value); };
for (const e of graph.staticEdges) { add(incoming, e.to, e); add(outgoing, e.from, e); }
for (const e of graph.literalEdges) add(literal, e.to, e);
for (const e of graph.unresolved) add(unresolved, e.from, e);
const commandRefs = new Map();
for (const file of tracked.filter(p => p.endsWith("package.json") && manifest[p]?.kind === "file")) {
  const pkg = read(file);
  for (const [name, command] of Object.entries(pkg.scripts ?? {})) {
    for (const match of String(command).matchAll(/(?:^|\s)([a-zA-Z0-9_./-]+\.(?:[cm]?[jt]sx?|py|sh))(?=\s|$)/g)) {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), match[1]));
      if (fileSet.has(target)) add(commandRefs, target, { file, script: name, command });
    }
  }
}
const roots = new Set([
  "artifacts/api-server/src/index.ts", "artifacts/api-server/src/app.ts",
  "artifacts/rahal/app/_layout.tsx", "artifacts/rahal-control-center/src/main.tsx",
  ...commandRefs.keys(),
]);
const active = new Set();
const queue = [...roots];
while (queue.length) {
  const current = queue.shift();
  if (active.has(current)) continue;
  active.add(current);
  queue.push(...(outgoing.get(current) ?? []).map(e => e.to));
}
const candidates = new Map(read(graphRoot + "EXACT_DUPLICATE_CANDIDATES.json").map(r => [r.file, r]));
const archival = new Map(read(graphRoot + "HISTORICAL_FILE_INVENTORY.json").map(r => [r.file, r]));
const testPattern = /(?:\/test\/|\/tests\/|\.test\.|\.spec\.)/;
const nativePattern = /(?:native-qualification|Native-Qualification|Native-Requalification|qualification.*\.node|p212|rawEvidence\/persistence)/i;
const sourcePattern = /\.[cm]?[jt]sx?$/;
function role(file) {
  if (/^(?:\.agents|\.github)\/skills\//.test(file)) return "skill";
  if (/^lib\/(?:api-client-react|api-zod)\/src\/generated\//.test(file)) return "generated_client";
  if (nativePattern.test(file) && testPattern.test(file)) return "native_qualification_test";
  if (/(?:fixture|Harness|__fixtures__)/i.test(file)) return "fixture";
  if (/^docs\/.*\.[cm]?[jt]sx?$/.test(file)) return testPattern.test(file) ? "historical_test" : "archived_source";
  if (/^(?:Phase-|\.qualification\/)/.test(file)) return testPattern.test(file) ? "native_qualification_test" : "historical_evidence_or_tool";
  if (testPattern.test(file)) return "current_test";
  if (/^(?:scripts\/|.*\/scripts\/)/.test(file)) return "script";
  if (/\.md$|\.txt$|^docs\//.test(file)) return "documentation";
  if (/^artifacts\/|^lib\//.test(file) && sourcePattern.test(file)) return "application_source";
  return "configuration_asset_or_other";
}
function exportsAndImports(file) {
  if (!sourcePattern.test(file) || manifest[file]?.kind !== "file") return null;
  const text = fs.readFileSync(file, "utf8");
  const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const imports = [], exports = [];
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier) imports.push({
        specifier: node.moduleSpecifier.text,
        typeOnly: Boolean(node.isTypeOnly || node.importClause?.isTypeOnly),
        line: tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1,
      });
    }
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === "require"))) {
      imports.push({
        specifier: node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])
          ? node.arguments[0].text : null,
        expression: node.arguments[0]?.getText(tree), dynamic: true,
        line: tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1,
      });
    }
    if (node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
      if (node.name) exports.push(node.name.getText(tree));
      else if (ts.isVariableStatement(node)) exports.push(...node.declarationList.declarations.map(d => d.name.getText(tree)));
      else if (node.modifiers.some(m => m.kind === ts.SyntaxKind.DefaultKeyword)) exports.push("default");
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  const comment = text.match(/^\s*(\/\*\*[\s\S]*?\*\/|\/\/[^\n]*)/);
  return { imports, exports: [...new Set(exports)], leadingSourceComment: comment?.[1] ?? null };
}
function consumers(file) {
  const found = new Set();
  const queue = (incoming.get(file) ?? []).map(e => e.from);
  while (queue.length) {
    const from = queue.shift();
    if (from === file || found.has(from)) continue;
    found.add(from);
    queue.push(...(incoming.get(from) ?? []).map(e => e.from));
  }
  return [...found].sort();
}
const rows = allPaths.map(file => {
  const metadata = manifest[file];
  const responsibility = role(file);
  const transitive = consumers(file);
  const frozen = file.startsWith("docs/health-v9-final-temporal-implementation/") ||
    file.startsWith("docs/health-v9-native-qualification/");
  const classification = [];
  if (frozen || archival.get(file)?.category === "C") classification.push("ARCHIVED_REQUIRED");
  if (active.has(file) || responsibility === "skill") classification.push("VERIFIED_ACTIVE");
  if (candidates.has(file)) classification.push("VERIFIED_DUPLICATE");
  if (file.endsWith("health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts"))
    classification.push("BROKEN");
  if (!classification.length) classification.push(
    !incoming.has(file) && !commandRefs.has(file) && sourcePattern.test(file) &&
      !testPattern.test(file) && !file.includes("/app/") ? "UNUSED_CANDIDATE" : "NEEDS_INVESTIGATION");
  return {
    file, tracked: fileSet.has(file), metadata: metadata ?? { excludedFromContentInspection: true },
    responsibility, responsibilityBasis: "Path/discovery role plus actual parsed imports/exports/comments; not a completed manual behavioral review",
    classifications: classification,
    syntax: exportsAndImports(file),
    directResolvedImports: outgoing.get(file) ?? [],
    directStaticConsumers: incoming.get(file) ?? [], transitiveStaticConsumers: transitive,
    contextDependentReferences: unresolved.get(file) ?? [],
    literalReferences: literal.get(file) ?? [],
    packageScriptReferences: commandRefs.get(file) ?? [],
    ciReferences: [...(literal.get(file) ?? []), ...(incoming.get(file) ?? [])]
      .filter(e => e.from.startsWith(".github/") || e.from.startsWith("scripts/ci/")),
    ownership: responsibility === "generated_client"
      ? "Generated from lib/api-spec/openapi.yaml using lib/api-spec/orval.config.ts; scratch regeneration enforced by scripts/verify-generated.mjs"
      : responsibility === "skill" && file.startsWith(".github/")
        ? "Generated exact canonical mirror; do not edit independently"
        : frozen ? "Frozen qualification source/evidence; separate Owner permission required for changes" : "Manual or unverified; generator ownership not established by this inventory",
    qualificationDependencies: {
      staticallyReachedByHistoricalDriver: archival.get(file)?.statically_reached_from_current_historical_driver ?? false,
      consumers: transitive.filter(p => nativePattern.test(p)),
      runtimeExecuted: false,
    },
    runtimeRelevance: active.has(file)
      ? "Reachable from explicit current entry/script root in static graph; includes type-only edges, not proof of runtime execution"
      : "NOT VERIFIED: dynamic discovery, aliases or external invocation may apply",
    replacement: candidates.get(file)?.byte_identical_current_source_candidates ?? [],
    replacementEquivalence: "NOT VERIFIED: byte equivalence, when listed, does not establish runtime/configuration/coverage/evidence equivalence",
    coverage: { staticallyReferencingTestFiles: transitive.filter(p => testPattern.test(p)),
      interpretation: "Source dependency coverage candidates, not measured line coverage or a test-pass claim" },
    safeDeletion: false,
    deletionDisposition: "NOT VERIFIED: no migrated consumers plus independently equivalent replacement/evidence contract proven",
  };
});
fs.writeFileSync(path.join(out, "COMPLETE_INVENTORY.json"), JSON.stringify({
  sourceCommit: baseline.inputs.head, sourceTree: baseline.inputs.tree,
  sourceManifestFingerprint: baseline.fingerprint,
  graphReusedFromSameTrackedSource: graphRoot,
  limitations: [
    "Inventory includes all tracked paths and eligible untracked source; excluded/sensitive content is not opened.",
    "Responsibilities and classifications are evidence-limited static findings, not a claim of exhaustive manual behavioral review.",
    "Static transitive consumers include type-only edges. Workspace aliases/computed imports/external invocation remain explicit unknowns.",
    "UNUSED_CANDIDATE is not proven unused. VERIFIED_DUPLICATE means rechecked exact file bytes, not replacement equivalence.",
    "No file is marked safe to delete and no rename or replacement is applied.",
  ], rows,
}, null, 2) + "\n", { flag: "wx" });
const counts = {};
for (const row of rows) counts[row.responsibility] = (counts[row.responsibility] ?? 0) + 1;
const classifications = {};
for (const row of rows) for (const c of row.classifications) classifications[c] = (classifications[c] ?? 0) + 1;
const csv = [
  ["file", "role", "classifications", "direct_imports", "transitive_consumers", "script_references", "safe_deletion"],
  ...rows.map(r => [r.file, r.responsibility, r.classifications.join(";"),
    r.directResolvedImports.length, r.transitiveStaticConsumers.length, r.packageScriptReferences.length, false]),
].map(row => row.map(value => JSON.stringify(String(value))).join(",")).join("\n") + "\n";
fs.writeFileSync(path.join(out, "COMPLETE_INVENTORY.csv"), csv, { flag: "wx" });
const result = { totalPaths: rows.length, trackedPaths: tracked.length, eligibleManifestPaths: Object.keys(manifest).length,
  counts, classifications, safeDeletions: 0, appliedRenames: 0, frozenSourceChanges: 0 };
fs.writeFileSync(path.join(out, "SUMMARY.json"), JSON.stringify(result, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify(result, null, 2));
