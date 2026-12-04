import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync, readdirSync, realpathSync, existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const sha256 = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const manifest = JSON.parse(readFileSync(new URL("./baseline.json", import.meta.url), "utf8"));
const workspaceRequire = createRequire(new URL("../../../lib/db/package.json", import.meta.url));

/** Hash all executable JS distributions and JSON, excluding nested node_modules. */
export function packageTree(root: string) {
  const rows: [string, string][] = [];
  const walk = (directory: string) => {
    for (const item of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, item.name);
      if (item.isSymbolicLink()) throw Error("Baseline refuses package-internal symlinks");
      if (item.isDirectory() && item.name !== "node_modules") walk(path);
      else if (item.isFile() && /\.(?:js|mjs|cjs|json)$/.test(item.name))
        rows.push([relative(root, path).replaceAll("\\", "/"), sha256(readFileSync(path))]);
    }
  };
  walk(root);
  rows.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  return { sourceFiles: rows.length, treeSha256: sha256(JSON.stringify(rows)) };
}

export function assertPackageMatches(expected: { name: string; version: string; sourceFiles: number; treeSha256: string },
  actual: { name: string; version: string; sourceFiles: number; treeSha256: string }) {
  if (actual.name !== expected.name || actual.version !== expected.version ||
      actual.sourceFiles !== expected.sourceFiles || actual.treeSha256 !== expected.treeSha256)
    throw Error(`Unreviewed dependency baseline: ${expected.name}`);
}

export function verifyBaseline() {
  if (process.version !== manifest.node) throw Error("Unreviewed Node version");
  const pgRoot = dirname(realpathSync(workspaceRequire.resolve("pg/package.json")));
  const pgRequire = createRequire(join(pgRoot, "package.json"));
  const roots = new Map<string, string>();
  for (const expected of manifest.packages) {
    let root = expected.name === "pg" ? pgRoot :
      dirname(realpathSync(pgRequire.resolve(expected.name)));
    // pg-protocol's entrypoint is in dist/, not its package root.
    while (!existsSync(join(root, "package.json"))) {
      const parent = dirname(root);
      if (parent === root) throw Error("Resolved package root absent");
      root = parent;
    }
    const actual = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    const tree = packageTree(root);
    assertPackageMatches(expected, { ...actual, ...tree });
    roots.set(expected.name, root);
  }
  // No DB bootstrap, connection, SQL or credentials are accessed here.
  return Object.freeze({
    manifestSha256: sha256(readFileSync(fileURLToPath(new URL("./baseline.json", import.meta.url)))),
    pg: pgRequire(join(pgRoot, "lib/index.js")) as any,
    pool: pgRequire(join(roots.get("pg-pool")!, "index.js")) as any,
  });
}
