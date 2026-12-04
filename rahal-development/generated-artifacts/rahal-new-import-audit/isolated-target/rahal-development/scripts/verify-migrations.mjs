import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const migrationDir = path.resolve("lib/db/migrations");
const journalPath = path.join(migrationDir, "meta", "_journal.json");
const entries = JSON.parse(await readFile(journalPath, "utf8")).entries;
const sqlFiles = (await readdir(migrationDir))
  .filter((name) => name.endsWith(".sql"))
  .sort();
const journalFiles = entries.map((entry) => `${entry.tag}.sql`).sort();

const missing = journalFiles.filter((name) => !sqlFiles.includes(name));
const unjournaled = sqlFiles.filter((name) => !journalFiles.includes(name));
if (missing.length || unjournaled.length) {
  console.error("Migration SQL and Drizzle journal do not match.");
  if (missing.length) console.error(`Missing SQL: ${missing.join(", ")}`);
  if (unjournaled.length) console.error(`Unjournaled SQL: ${unjournaled.join(", ")}`);
  process.exit(1);
}

const hashes = await Promise.all(
  sqlFiles.map(async (name) => {
    const bytes = await readFile(path.join(migrationDir, name));
    return `${name}:${createHash("sha256").update(bytes).digest("hex")}`;
  }),
);

console.log(`Verified ${sqlFiles.length} ordered, journaled migrations.`);
console.log(createHash("sha256").update(hashes.join("\n")).digest("hex"));