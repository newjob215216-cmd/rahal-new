// Focused tooling checks. Never run the source-owning codegen script here:
// its clean:true output and subsequent recursive typecheck are broader.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

const root = fileURLToPath(new URL("../../", import.meta.url));
const work = path.join(root, "generated-artifacts/tooling");
await mkdir(work, { recursive: true });
const location = createRequire(path.join(root, "motorcycle-competition/lib/expo-location/package.json"));
const spec = createRequire(path.join(root, "motorcycle-competition/lib/api-spec/package.json"));
const expo = createRequire(location.resolve("expo-module-scripts/package.json"));
const orval = createRequire(spec.resolve("orval"));
const core = createRequire(orval.resolve("@orval/core"));
const tsjest = createRequire(expo.resolve("ts-jest"));
const typedoc = createRequire(expo.resolve("typedoc"));
for (const [name, require] of Object.entries({
  "Companion root": createRequire(path.join(root, "motorcycle-competition/package.json")),
  "Companion app": createRequire(path.join(root, "motorcycle-competition/artifacts/rahal/package.json")),
  "Development root": createRequire(path.join(root, "rahal-development/package.json")),
  "location / tsc launcher": location, "expo-module-scripts": expo,
  orval, "@orval/core": core, "ts-jest": tsjest, typedoc,
})) {
  console.log(name, "TypeScript", require("typescript/package.json").version);
}

const { createJiti } = orval("jiti");
const config = await createJiti(import.meta.url).import(
  path.join(root, "motorcycle-competition/lib/api-spec/orval.config.ts"), { default: true });
for (const [name, project] of Object.entries(config)) {
  project.input.target = path.join(root, "motorcycle-competition/lib/api-spec/openapi.yaml");
  project.output.workspace = path.join(work, name);
  project.output.prettier = false; // Formatting is not the compatibility target.
  project.output.tsconfig = path.join(root, "motorcycle-competition/tsconfig.json");
}
const { generate } = await import(pathToFileURL(spec.resolve("orval")));
for (const project of Object.values(config)) {
  await generate(project, root, { throwOnError: true });
}
console.log("Orval: actual local spec generated into ignored scratch only; repair/typecheck chain NOT RUN");

const source = "export function add(a: number, b: number): number { return a + b; }\n";
const file = path.join(work, "sample.ts");
await writeFile(file, source);
const transformer = expo("ts-jest").default.createTransformer({
  tsconfig: { target: "ES2020", module: "CommonJS", ignoreDeprecations: "6.0" },
  diagnostics: false,
});
const result = transformer.process(source, file, {
  config: { rootDir: work, globals: {} }, cacheFS: new Map(),
  instrument: false, supportsStaticESM: false,
});
assert.match(result.code, /exports\.add/);
console.log("ts-jest: TS fixture transformed; not a product Jest-suite pass");

const { Application } = await import(pathToFileURL(expo.resolve("typedoc")));
await writeFile(path.join(work, "tsconfig.json"), JSON.stringify({
  compilerOptions: { strict: true, skipLibCheck: true, types: [], ignoreDeprecations: "6.0" },
  files: ["sample.ts"],
}));
const app = await Application.bootstrap({
  entryPoints: [file], tsconfig: path.join(work, "tsconfig.json"),
});
assert.ok(await app.convert());
console.log("TypeDoc: TS fixture converted; not full application documentation");
