import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const root = process.cwd();
const out = path.join(root, "generated-artifacts/stabilization-reconciliation-20261125/historical");
const files = execFileSync("git", ["--no-optional-locks", "ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const fileSet = new Set(files);
const historical = file => file.startsWith("docs/") || file.includes("/test-results/") ||
  /(?:^|\/)(?:evidence|archive|archives|historical)(?:\/|$)/.test(file);
const corpus = files.filter(historical);
const corpusSet = new Set(corpus);
const sourcePattern = /\.(?:[cm]?[jt]sx?|py|sh|[ch](?:pp|c)?|sql)$/;
const staticEdges = [];
const literalEdges = [];
const unresolved = [];
const directoryRefs = [];
const hashes = new Map();
const contents = new Map();
const incoming = new Map();
const adjacency = new Map();
const hash = data => createHash("sha256").update(data).digest("hex");
function resolveRelative(from, specifier) {
  const clean = specifier.split(/[?#]/)[0];
  if (!clean.startsWith(".") && !clean.startsWith("/")) return undefined;
  const base = path.posix.normalize(clean.startsWith("/") ? path.relative(root, clean) :
    path.posix.join(path.posix.dirname(from), clean));
  const withoutJs = base.replace(/\.[cm]?js$/, "");
  return [base, base + ".ts", base + ".tsx", base + ".d.ts", base + ".js", base + ".mjs",
    base + "/index.ts", base + "/index.tsx", base + "/index.js", base + ".json",
    withoutJs + ".ts", withoutJs + ".tsx"].find(candidate => fileSet.has(candidate));
}
function addEdge(from, to, kind, line) {
  const edge = { from, to, kind, line };
  (kind === "literal-path-reference" ? literalEdges : staticEdges).push(edge);
  if (!incoming.has(to)) incoming.set(to, []);
  incoming.get(to).push(edge);
  if (kind !== "literal-path-reference") {
    if (!adjacency.has(from)) adjacency.set(from, new Set());
    adjacency.get(from).add(to);
  }
}
for (const file of files) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile()) continue;
  if (/(?:^|\/)(?:\.env(?:\..*)?|\.npmrc|[^/]*\.(?:pem|key|p12))$/.test(file)) continue;
  const data = fs.readFileSync(file);
  hashes.set(file, hash(data));
  if (data.includes(0)) continue;
  const text = data.toString("utf8");
  if (sourcePattern.test(file)) contents.set(file, text);
  const matches = text.matchAll(/(?:docs|artifacts|lib|scripts)\/[a-zA-Z0-9_.\/-]+/g);
  const seen = new Set();
  for (const match of matches) {
    const target = match[0].replace(/[./]+$/, "");
    if (seen.has(target)) continue;
    seen.add(target);
    if (corpusSet.has(target)) {
      addEdge(file, target, "literal-path-reference", text.slice(0, match.index).split("\n").length);
    } else if (target.startsWith("docs/") && corpus.some(candidate => candidate.startsWith(target + "/"))) {
      directoryRefs.push({ from: file, directory: target, kind: "directory-mention-not-an-execution-proof" });
    }
  }
  if (!/\.[cm]?[jt]sx?$/.test(file)) continue;
  const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false);
  function visit(node) {
    let specifier;
    let kind;
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      specifier = node.moduleSpecifier; kind = "static-module";
    } else if (ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
       (ts.isIdentifier(node.expression) && node.expression.text === "require"))) {
      specifier = node.arguments[0]; kind = "dynamic-import-or-require";
    } else if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "URL") {
      specifier = node.arguments?.[0]; kind = "url-source-reference";
    }
    if (specifier) {
      const line = tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;
      if (ts.isStringLiteralLike(specifier)) {
        const target = resolveRelative(file, specifier.text);
        if (target) addEdge(file, target, kind, line);
        else if (specifier.text.startsWith(".") || specifier.text.startsWith("@workspace/")) {
          unresolved.push({ from: file, line, specifier: specifier.text,
            reason: "missing relative target or context-dependent workspace/qualification alias" });
        }
      } else {
        unresolved.push({ from: file, line, kind, reason: "computed reference needs semantic review" });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}
const historicalEntries = [
  "artifacts/api-server/src/test/healthV9Oracle/currentOperationDriver.config.ts",
  "artifacts/api-server/src/test/healthV9Oracle/currentOperationDriver.test.ts",
];
const qualification = new Set();
const queue = [...historicalEntries];
while (queue.length) {
  const current = queue.shift();
  if (qualification.has(current)) continue;
  qualification.add(current);
  queue.push(...(adjacency.get(current) ?? []));
}
const currentByHash = new Map();
for (const [file, text] of contents) {
  if (historical(file)) continue;
  const value = hashes.get(file);
  if (!currentByHash.has(value)) currentByHash.set(value, []);
  currentByHash.get(value).push(file);
}
const rows = corpus.map(file => {
  const source = sourcePattern.test(file);
  const references = incoming.get(file) ?? [];
  const namespaceReferences = directoryRefs.filter(ref => file.startsWith(ref.directory + "/"));
  const duplicate = source ? (currentByHash.get(hashes.get(file)) ?? []) : [];
  const category = source && (qualification.has(file) ||
    file.startsWith("docs/health-v9-native-qualification/")) ? "C" : "D";
  return {
    file, category, bytes: fs.statSync(file).size, sha256: hashes.get(file),
    basis: category === "C" ? "historical qualification dependency or retained qualification harness" :
      "documentary/frozen snapshot/receipt provenance; no accepted retirement established",
    literal_or_module_references: references,
    directory_reference_sources: [...new Set(namespaceReferences.map(ref => ref.from))],
    statically_reached_from_current_historical_driver: qualification.has(file),
    byte_identical_current_source_candidates: duplicate,
    replacement_coverage: duplicate.length ? "exact file bytes only; import context, accepted supersession and qualification/evidence replacement not proven" : "not proven",
    retirement: "RETAINED",
    deletion_authorized_by_this_inventory: false,
  };
});
const duplicateRows = rows.filter(row => row.byte_identical_current_source_candidates.length);
const consumerFiles = new Set([...staticEdges, ...literalEdges]
  .filter(edge => corpusSet.has(edge.to) && !historical(edge.from)).map(edge => edge.from));
const consumers = [...consumerFiles].sort().map(file => ({
  file, category: historicalEntries.includes(file) ? "C" :
    /(?:\/test\/|\/tests\/|\.test\.|\.spec\.)/.test(file) ? "B" :
    sourcePattern.test(file) ? "A" : "D",
  basis: historicalEntries.includes(file) ? "explicit historical qualification entry point" :
    sourcePattern.test(file) ? "current source/tooling consumer; source role, not proof of runtime execution" :
      "configuration, governance or evidence reference",
}));
const summary = {
  source_commit: execFileSync("git", ["--no-optional-locks", "rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  tracked_files: files.length, corpus_definition: "all tracked docs/, test-results/, evidence/archive/historical path components",
  inventory_count: rows.length, docs_count: rows.filter(row => row.file.startsWith("docs/")).length,
  health_docs_count: rows.filter(row => row.file.startsWith("docs/health")).length,
  health_documentary_source_count: rows.filter(row => row.file.startsWith("docs/health") && sourcePattern.test(row.file)).length,
  classifications: Object.fromEntries(["A", "B", "C", "D", "E", "F"].map(category => [category, rows.filter(row => row.category === category).length])),
  classifications_note: "A/B active consumers are inventoried separately. E/F require accepted coverage/retirement proof; absence of static imports is insufficient.",
  active_consumers: consumers, exact_duplicate_source_candidates: duplicateRows.length,
  static_reference_edges: staticEdges.length, literal_reference_edges: literalEdges.length,
  context_dependent_or_computed_references: unresolved.length,
  retired_files: [], consolidated_files: [], applied_retirement_diff: "none",
  limitations: [
    "Computed paths, workspace aliases and external/manual qualification invocations cannot be proven absent by static search.",
    "Literal/directory mentions are documentary references, not proof of runtime use.",
    "Source equality does not establish identical dependency context or an accepted qualification replacement.",
    "No F/obsolete or E/fully superseded classification is inferred merely from an unreferenced path.",
    "No frozen source, receipt, evidence manifest or historical path was deleted or rewritten.",
  ],
};
for (const [name, value] of Object.entries({
  "HISTORICAL_FILE_INVENTORY.json": rows,
  "HISTORICAL_REFERENCE_GRAPH.json": { staticEdges, literalEdges, directoryRefs, unresolved },
  "EXACT_DUPLICATE_CANDIDATES.json": duplicateRows,
  "HISTORICAL_INVENTORY_SUMMARY.json": summary,
})) fs.writeFileSync(path.join(out, name), JSON.stringify(value, null, 2) + "\n");
const csv = [["file", "category", "sha256", "bytes", "static_qualification_dependency", "references", "exact_current_duplicates", "disposition"],
  ...rows.map(row => [row.file, row.category, row.sha256, row.bytes,
    row.statically_reached_from_current_historical_driver, row.literal_or_module_references.length,
    row.byte_identical_current_source_candidates.join(";"), row.retirement])];
fs.writeFileSync(path.join(out, "HISTORICAL_FILE_INVENTORY.csv"),
  csv.map(row => row.map(value => '"' + String(value ?? "").replaceAll('"', '""') + '"').join(",")).join("\n") + "\n");
console.log(JSON.stringify({ ...summary, active_consumers: consumers.length }, null, 2));
