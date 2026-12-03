import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const generatedPaths = [
  "lib/api-client-react/src/generated",
  "lib/api-zod/src/generated",
];

function generatedSnapshot() {
  const files = [];
  for (const root of generatedPaths) {
    const visit = (directory) => {
      for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const file = join(directory, entry.name);
        if (entry.isDirectory()) visit(file);
        else if (entry.isFile()) files.push([file, createHash("sha256").update(readFileSync(file)).digest("hex")]);
      }
    };
    visit(root);
  }
  return JSON.stringify(files);
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: "inherit",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const before = generatedSnapshot();
run("pnpm", ["--filter", "@workspace/api-spec", "run", "codegen"]);
const after = generatedSnapshot();

if (before !== after) {
  console.error(
    "\nGenerated API output was stale in the working tree. Codegen changed generated files; review and keep the regenerated output, then rerun this check.",
  );
  process.exit(1);
}

console.log("Generated API clients and validators match the OpenAPI source.");