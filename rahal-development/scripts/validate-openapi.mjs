import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Use exactly Orval's installed parser/validator, not another validator version.
export async function validateOpenApi(path, root) {
  const specRequire = createRequire(resolve(root, "lib/api-spec/package.json"));
  const orvalRequire = createRequire(specRequire.resolve("orval"));
  const yaml = orvalRequire("js-yaml");
  const { validate } = await import(pathToFileURL(orvalRequire.resolve("@scalar/openapi-parser")).href);
  const document = yaml.load(readFileSync(path, "utf8"));
  const visit = (value) => {
    if (!value || typeof value !== "object") return;
    if ("$ref" in value && (typeof value.$ref !== "string" || !value.$ref.startsWith("#/"))) {
      throw new Error("OpenAPI verification refuses external references; no network resolution is authorized");
    }
    for (const child of Object.values(value)) visit(child);
  };
  visit(document);
  const { valid, errors } = await validate(document);
  if (!valid) throw new Error(`OpenAPI spec validation failed:\n${JSON.stringify(errors, null, 2)}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  validateOpenApi(process.argv[2] ?? resolve(root, "lib/api-spec/openapi.yaml"), root).then(
    () => console.log("OpenAPI validation passed (Orval parser; local references only)."),
    (error) => { console.error(error.message); process.exitCode = 1; },
  );
}
