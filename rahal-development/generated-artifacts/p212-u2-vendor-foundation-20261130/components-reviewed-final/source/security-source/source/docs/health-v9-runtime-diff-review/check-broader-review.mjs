// Static review only: overlay proposed source in memory; never import/run it.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const review = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(review, "../..");
const api = path.join(root, "artifacts/api-server");
const require = createRequire(path.join(api, "package.json"));
const { build } = require("esbuild");
const ts = require("typescript");
const manifest = JSON.parse(fs.readFileSync(path.join(review, "broader-manifest.json"), "utf8"));
const overlay = new Map(manifest.files.filter(file => file.file.endsWith(".ts")).map(file => [
  path.join(root, file.file), fs.readFileSync(path.join(review, ".staging/b", file.file), "utf8"),
]));
const result = await build({
  entryPoints: [...overlay.keys()], bundle: true, platform: "node", format: "esm",
  packages: "external", write: false, outdir: path.join(review, ".syntax-only"),
  plugins: [{
    name: "review-only-source-overlay",
    setup(builder) {
      builder.onResolve({ filter: /.*/ }, args => {
        const resolved = args.kind === "entry-point" ? path.resolve(args.path)
          : args.path.startsWith(".") ? path.resolve(args.resolveDir, args.path) : null;
        if (!resolved) return;
        const candidate = [resolved, resolved + ".ts"].find(file => overlay.has(file));
        if (candidate) return { path: candidate, namespace: "review-overlay" };
      });
      builder.onLoad({ filter: /.*/, namespace: "review-overlay" }, args => ({
        contents: overlay.get(args.path), loader: "ts", resolveDir: path.dirname(args.path),
      }));
    },
  }],
});
const base = ts.readConfigFile(path.join(root, "tsconfig.base.json"), ts.sys.readFile);
if (base.error) throw new Error(ts.flattenDiagnosticMessageText(base.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent(base.config, ts.sys, root);
const nodeTypeRoot = path.dirname(path.dirname(require.resolve("@types/node/package.json")));
const pinoPackageFile = require.resolve("pino-http/package.json");
const pinoPackage = JSON.parse(fs.readFileSync(pinoPackageFile, "utf8"));
const pinoTypes = path.resolve(path.dirname(pinoPackageFile), pinoPackage.types ?? pinoPackage.typings ?? "index.d.ts");
const options = { ...parsed.options, noEmit: true, incremental: false, types: ["node"], typeRoots: [nodeTypeRoot], rootDir: root };
const host = ts.createCompilerHost(options);
const read = host.readFile.bind(host);
const exists = host.fileExists.bind(host);
host.readFile = file => overlay.get(path.resolve(file)) ?? read(file);
host.fileExists = file => overlay.has(path.resolve(file)) || exists(file);
host.getSourceFile = (file, target) => {
  const text = host.readFile(file);
  return text === undefined ? undefined : ts.createSourceFile(file, text, target, true);
};
// Match the API's installed Node types and existing pino-http augmentation;
// importing/evaluating app.ts is neither necessary nor permitted by this check.
const program = ts.createProgram([...overlay.keys(), pinoTypes], options, host);
const all = ts.getPreEmitDiagnostics(program);
const proposed = all.filter(diagnostic => diagnostic.file && overlay.has(path.resolve(diagnostic.file.fileName)));
const global = all.filter(diagnostic => !diagnostic.file);
const relevant = [...proposed, ...global];
if (relevant.length) console.error(ts.formatDiagnosticsWithColorAndContext(relevant, {
  getCurrentDirectory: () => root, getCanonicalFileName: file => file, getNewLine: () => "\n",
}));
const evidence = {
  status: relevant.length ? "STATIC PROPOSAL DIAGNOSTICS" : "STATIC PROPOSED FILES CHECKED",
  proposedTypeScriptFiles: overlay.size, syntaxOutputs: result.outputFiles.length,
  proposedFileDiagnostics: proposed.length, globalDiagnostics: global.length,
  otherSourceDiagnostics: all.length - relevant.length,
  compiler: ts.version, noEmit: true, sourceExecuted: false, databaseOpened: false,
  limitation: "Proposed-file overlay check only; not a complete API/mobile typecheck or runtime/campaign PASS",
};
const evidencePath = path.join(review, "static-check.json");
if (fs.existsSync(evidencePath) && !fs.existsSync(path.join(review, "static-initial-check.json"))) {
  fs.copyFileSync(evidencePath, path.join(review, "static-initial-check.json"));
}
fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + "\n");
console.log(JSON.stringify(evidence));
if (relevant.length) process.exitCode = 1;
