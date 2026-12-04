// Static resolution only. Does not import pg or open a connection.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { createHash } from "node:crypto";

const root = process.cwd(), api = path.join(root, "artifacts/api-server");
const config = ts.readConfigFile(path.join(api, "tsconfig.json"), ts.sys.readFile);
if (config.error) throw Error("API configuration error");
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, api);
if (parsed.errors.length) throw Error("API configuration diagnostics");
const fixture = path.join(root, "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts");
const attempts = [fixture, path.join(api, "__historical_dependencies__.ts"),
  path.join(root, "lib/db/__dependencies__.ts")];
const resolution = [];
for (const anchor of attempts) {
  const value = ts.resolveModuleName("pg", anchor, parsed.options, ts.sys).resolvedModule;
  resolution.push({anchor: path.relative(root, anchor), resolved: value ? {
    file: path.relative(root, value.resolvedFileName), packageId: value.packageId,
    extension: value.extension,
    sha256: createHash("sha256").update(fs.readFileSync(value.resolvedFileName)).digest("hex"),
  } : null});
  if (value) break;
}
if (!resolution.at(-1).resolved || !resolution.at(-1).resolved.file.includes("@types/pg/")) {
  throw Error("Expected actual installed PostgreSQL declaration resolution");
}
console.log(JSON.stringify({typescript: ts.version, resolution,
  resolutionPolicyChanged: false, pgImportedOrExecuted: false}, null, 2));
