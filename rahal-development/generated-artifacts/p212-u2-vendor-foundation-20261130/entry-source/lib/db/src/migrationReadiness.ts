import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

type Queryable = {
  query<T extends Record<string, unknown>>(text: string, values?: unknown[]): Promise<{ rows: T[] }>;
};

export type MigrationManifest = {
  count: number;
  hashes: string[];
  head: string;
};

const migrationDirectories = [
  path.dirname(fileURLToPath(new URL("./migrations/_journal.json", import.meta.url))),
  path.dirname(fileURLToPath(new URL("../migrations/_journal.json", import.meta.url))),
  path.resolve(process.cwd(), "lib/db/migrations"),
  path.resolve(process.cwd(), "../../lib/db/migrations"),
];

async function readMigrationFile(name: string): Promise<string> {
  let lastError: unknown;
  for (const directory of migrationDirectories) {
    try {
      return await readFile(path.join(directory, name), "utf8");
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

export async function committedMigrationManifest(): Promise<MigrationManifest> {
  const journal = JSON.parse(await readMigrationFile("meta/_journal.json")) as {
    dialect?: string;
    entries?: Array<{ tag?: string }>;
  };
  if (journal.dialect !== "postgresql" || !Array.isArray(journal.entries) || journal.entries.length === 0) {
    throw new Error("Invalid migration journal");
  }
  const hashes: string[] = [];
  for (const entry of journal.entries) {
    if (typeof entry.tag !== "string" || !/^\d{4}_[a-z0-9_]+$/.test(entry.tag)) throw new Error("Invalid migration tag");
    const sql = await readMigrationFile(`${entry.tag}.sql`);
    hashes.push(createHash("sha256").update(sql).digest("hex"));
  }
  return { count: hashes.length, hashes, head: hashes.at(-1)! };
}

export async function migrationReady(queryable: Queryable): Promise<boolean> {
  const expected = await committedMigrationManifest();
  const applied = await queryable.query<{ hash: string }>(
    "select hash from drizzle.__drizzle_migrations order by created_at asc, id asc",
  );
  // Readiness proves that the deployed database reached the exact committed
  // migration head. Historical ledgers can legitimately retain an older hash
  // when a legacy migration was repaired after an environment applied it; CI
  // owns migration-file immutability, while runtime readiness owns head/count.
  return applied.rows.length === expected.count &&
    applied.rows.at(-1)?.hash === expected.head;
}