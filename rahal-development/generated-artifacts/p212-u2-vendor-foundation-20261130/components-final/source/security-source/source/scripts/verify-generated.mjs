import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { validateOpenApi } from "./validate-openapi.mjs";

export const generatedPaths = ["lib/api-client-react/src/generated", "lib/api-zod/src/generated"];

export function snapshot(root) {
  const files = new Map();
  for (const relative of generatedPaths) {
    const visit = (path) => {
      if (!existsSync(join(root, path))) return;
      if (lstatSync(join(root, path)).isSymbolicLink()) throw new Error(`Unexpected generated symlink: ${path}`);
      if (lstatSync(join(root, path)).isDirectory()) {
        for (const name of readdirSync(join(root, path)).sort()) visit(join(path, name));
      } else {
        files.set(path, createHash("sha256").update(readFileSync(join(root, path))).digest("hex"));
      }
    };
    visit(relative);
  }
  return files;
}

export function compare(expected, actual) {
  return {
    missing: [...expected.keys()].filter((p) => !actual.has(p)),
    extra: [...actual.keys()].filter((p) => !expected.has(p)),
    changed: [...expected.keys()].filter((p) => actual.has(p) && expected.get(p) !== actual.get(p)),
  };
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed (exit ${result.status}, signal ${result.signal})`);
}

/** Never run a generator or its repair hooks against the caller's checkout. */
export async function verifyGenerated(root, { validate = validateOpenApi, generate } = {}) {
  const before = snapshot(root);
  const scratch = mkdtempSync(join(tmpdir(), "rahal-generated-"));
  try {
    for (const name of ["api-spec", "api-client-react", "api-zod"]) {
      const source = join(root, "lib", name);
      cpSync(source, join(scratch, "lib", name), {
        recursive: true,
        filter: (path) => !["node_modules", "generated", "dist"].includes(path.split("/").at(-1)),
      });
      // Dependencies are read-only inputs. Generator outputs are all real scratch directories.
      if (existsSync(join(source, "node_modules"))) {
        symlinkSync(join(source, "node_modules"), join(scratch, "lib", name, "node_modules"), "dir");
      }
    }
    for (const path of ["package.json", "pnpm-workspace.yaml", "tsconfig.base.json", ".prettierrc", ".prettierrc.json"]) {
      if (existsSync(join(root, path))) cpSync(join(root, path), join(scratch, path));
    }
    if (existsSync(join(root, "node_modules"))) symlinkSync(join(root, "node_modules"), join(scratch, "node_modules"), "dir");
    for (const path of generatedPaths) mkdirSync(join(scratch, path), { recursive: true });
    // Validate the copied input BEFORE Orval is allowed to clean even temporary output.
    await validate(join(scratch, "lib/api-spec/openapi.yaml"), root);
    if (generate) await generate(scratch);
    else {
      run(join(root, "lib/api-spec/node_modules/.bin/orval"), ["--config", "./orval.config.ts"], join(scratch, "lib/api-spec"));
      run(process.execPath, ["./repair-zod3.mjs"], join(scratch, "lib/api-spec"));
    }
    const differences = compare(before, snapshot(scratch));
    if (Object.values(differences).some((paths) => paths.length)) {
      throw new Error(`Generated API output differs from the checked-in baseline:\n${JSON.stringify(differences, null, 2)}`);
    }
    console.log("Generated API clients and validators match the checked-in OpenAPI source.");
    return differences;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
    if (Object.values(compare(before, snapshot(root))).some((paths) => paths.length)) {
      throw new Error("Generated source preservation failed: the checkout changed");
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const git = ["--no-optional-locks", "-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false"];
  // A dirty generated baseline must not disguise a stale committed output.
  const diff = spawnSync("git", [...git, "diff", "--quiet", "HEAD", "--", ...generatedPaths], { cwd: root });
  const tracked = spawnSync("git", [...git, "ls-tree", "-r", "--name-only", "HEAD", "--", ...generatedPaths], { cwd: root, encoding: "utf8" });
  const names = new Set(tracked.stdout?.trim().split("\n").filter(Boolean));
  if (diff.status !== 0 || tracked.status !== 0 || [...snapshot(root).keys()].some((path) => !names.has(path))) {
    console.error("Generated baseline differs from committed HEAD; verification will not rewrite it.");
    process.exitCode = 1;
  } else verifyGenerated(root).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
