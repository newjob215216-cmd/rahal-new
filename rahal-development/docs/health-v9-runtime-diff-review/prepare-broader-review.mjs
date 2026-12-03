// Review artifacts only. Never writes a production path or opens a database.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";

const review = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(review, "../..");
const staging = path.join(review, ".staging");
const originals = new Map();
const proposals = new Map();
async function original(file) {
  const value = await fs.readFile(path.join(root, file), "utf8");
  originals.set(file, value);
  return value;
}
function replace(value, before, after) {
  if (value.split(before).length !== 2) throw new Error("Ambiguous/missing review anchor: " + before.slice(0, 70));
  return value.replace(before, () => after);
}
function propose(file, value) { proposals.set(file, value.endsWith("\n") ? value : value + "\n"); }
async function writeReview(file, value) {
  const destination = path.resolve(review, file);
  if (!destination.startsWith(review + path.sep)) throw new Error("Write outside review directory");
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, value);
}

const schemaPath = "artifacts/api-server/src/lib/canonicalHealthIdentitySchema.ts";
let schema = await original(schemaPath);
schema = replace(schema, "const decodedDate = z.date().transform(d => Date.prototype.toISOString.call(d));",
`const decodedDate = z.date().transform(d => Date.prototype.toISOString.call(d));

/** Proposed known ISO raw-query boundary; validation never rewrites the value.
 * Other DateStyle outputs, infinity, BC/expanded years, unsupported offsets and
 * nonfinite application dates deny eligibility. Caller must prove actual query
 * provenance: this shape is not an authorization/admission certificate.
 */
function validPostgresQueryTimestamp(value: string): boolean {
  const m = /^(\\d{4})-(\\d{2})-(\\d{2}) (\\d{2}):(\\d{2}):(\\d{2})(?:\\.(\\d{1,6}))?([+-])(\\d{2})(?::(\\d{2})(?::(\\d{2}))?)?$/.exec(value);
  if (!m) return false;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]
    && hour < 24 && minute < 60 && second < 60
    && Number(m[9]) < 24 && Number(m[10] ?? "0") < 60 && Number(m[11] ?? "0") < 60
    && Number.isFinite(Date.parse(value));
}
const postgresQueryTimestamp = <P extends "motorcycle_ownerships.started_at" | "maintenance_records.completed_at">(sourcePath: P) => object({
  kind: z.literal("postgres-query-text"),
  path: z.literal(sourcePath),
  value: text.refine(validPostgresQueryTimestamp, "Unsupported raw-query timestamp"),
});
const ownershipQueryTimestamp = postgresQueryTimestamp("motorcycle_ownerships.started_at");
const completionQueryTimestamp = postgresQueryTimestamp("maintenance_records.completed_at");
export type PostgresQueryTimestamp = z.input<typeof ownershipQueryTimestamp> | z.input<typeof completionQueryTimestamp>;
export function isPostgresQueryTimestamp(value: unknown, sourcePath: PostgresQueryTimestamp["path"]): value is PostgresQueryTimestamp {
  return value !== null && typeof value === "object" && !(value instanceof Date)
    && (value as PostgresQueryTimestamp).kind === "postgres-query-text"
    && (value as PostgresQueryTimestamp).path === sourcePath;
}`);
schema = replace(schema, "completedMileage: integer, completedAt: capturedDate, verification: maybeText,",
  "completedMileage: integer, completedAt: z.union([capturedDate, completionQueryTimestamp]), verification: maybeText,");
schema = replace(schema, "ownership: object({ epoch: text, startedAt: decodedDate }),",
  "ownership: object({ epoch: text, startedAt: z.union([decodedDate, ownershipQueryTimestamp]) }),");
schema = replace(schema, "recordedAt: z.union([decodedDate, capturedDate]).optional(), recordedMileage: number.optional(),",
  "recordedAt: z.union([decodedDate, capturedDate, completionQueryTimestamp]).optional(), recordedMileage: number.optional(),");
schema = replace(schema, "export const captureProofSchema = object({", "const decodedCaptureProofSchema = object({");
schema = replace(schema, "export type IdentityCaptureProof = z.input<typeof captureProofSchema>;",
`const rawQueryCaptureProofSchema = object({
  admission: z.literal("proven"), lineage: z.literal("proven"),
  authorization: z.literal("established"), execution: z.literal("complete"),
  sourceBoundary: z.literal("health-v9-raw-query-text-1"),
  decoder: z.literal("drizzle-orm@0.45.2/pg@8.22.0:raw-query-text"),
  isoDateStyle: z.literal("established"),
  ownershipTimestampSource: z.literal("postgres-query-text"),
  completionTimestampSources: z.record(text, z.enum(["postgres-query-text", "json-string"])),
  evidenceTimestampSources: z.array(z.enum(["decoded-date", "json-string", "postgres-query-text", "absent"])),
});
export const captureProofSchema = z.discriminatedUnion("sourceBoundary", [
  decodedCaptureProofSchema, rawQueryCaptureProofSchema,
]);
export type IdentityCaptureProof = z.input<typeof captureProofSchema>;`);
propose(schemaPath, schema);

const identityPath = "artifacts/api-server/src/lib/canonicalHealthIdentity.ts";
let identity = await original(identityPath);
identity = replace(identity, "import { captureProofSchema, identitySchema, type AdmittedHealthIdentity, type IdentityCaptureProof }",
  "import { captureProofSchema, identitySchema, isPostgresQueryTimestamp, type AdmittedHealthIdentity, type IdentityCaptureProof }");
identity = replace(identity, '  if (capture.evidenceTimestampSources.length !== material.safeEvidence.length)',
`  const rawQuery = capture.sourceBoundary === "health-v9-raw-query-text-1";
  if (rawQuery
    ? !isPostgresQueryTimestamp(material.ownership.startedAt, "motorcycle_ownerships.started_at")
    : !(material.ownership.startedAt instanceof Date)) throw new Error("Ownership timestamp source boundary mismatch");
  const inputCompletions = [
    ...(material.maintenance.history ?? []),
    ...material.maintenance.items.flatMap(i => i.lastCompletion ? [i.lastCompletion] : []),
    ...(material.maintenance.nextMaintenance?.lastCompletion ? [material.maintenance.nextMaintenance.lastCompletion] : []),
  ];
  if (capture.sourceBoundary === "health-v9-raw-query-text-1") {
    const ids = new Set(inputCompletions.map(c => c.id));
    const proofIds = Object.keys(capture.completionTimestampSources);
    if (proofIds.length !== ids.size || proofIds.some(id => !ids.has(id))) throw new Error("Incomplete completion source proof");
    for (const completion of inputCompletions) {
      const source = capture.completionTimestampSources[completion.id];
      if (source === "postgres-query-text"
        ? !isPostgresQueryTimestamp(completion.completedAt, "maintenance_records.completed_at")
        : typeof completion.completedAt !== "string") throw new Error("Completion timestamp source boundary mismatch");
    }
  } else if (inputCompletions.some(c => typeof c.completedAt !== "string")) {
    throw new Error("Decoded producer cannot claim raw-query completion cells");
  }
  if (capture.evidenceTimestampSources.length !== material.safeEvidence.length)`);
identity = replace(identity, '(source === "decoded-date" ? !(e.recordedAt instanceof Date) : typeof e.recordedAt !== "string")',
`(source === "decoded-date" ? !(e.recordedAt instanceof Date)
        : source === "postgres-query-text"
          ? !rawQuery || !isPostgresQueryTimestamp(e.recordedAt, "maintenance_records.completed_at")
          : typeof e.recordedAt !== "string")`);
propose(identityPath, identity);

const dbSchemaPath = "lib/db/src/schema/rahal.ts";
let dbSchema = await original(dbSchemaPath);
dbSchema = replace(dbSchema,
  '  inputFingerprint: text("input_fingerprint").notNull(),',
  '  inputFingerprint: text("input_fingerprint").notNull(),\n  identityFormat: text("identity_format").notNull(),');
dbSchema = replace(dbSchema,
  '  uniqueIndex("health_snapshots_input_unique").on(table.motorcycleId, table.calculationVersion, table.inputFingerprint),',
`  uniqueIndex("health_snapshots_legacy_input_unique").on(table.motorcycleId, table.calculationVersion, table.inputFingerprint).where(sql\`\${table.identityFormat} = 'LEGACY'\`),
  uniqueIndex("health_snapshots_canonical_input_unique").on(table.motorcycleId, table.ownershipEpoch, table.calculationVersion, table.identityFormat, table.inputFingerprint).where(sql\`\${table.identityFormat} = 'health-v9-option-b-1'\`),
  check("health_snapshots_identity_format_check", sql\`\${table.identityFormat} in ('LEGACY','health-v9-option-b-1')\`),
  check("health_snapshots_canonical_identity_check", sql\`\${table.identityFormat} <> 'health-v9-option-b-1' or (\${table.calculationVersion} = '9.0.0' and \${table.inputFingerprint} ~ '^[0-9a-f]{64}$')\`),`);
propose(dbSchemaPath, dbSchema);

propose("lib/db/migrations/0064_health_identity_format_additive.sql",
`-- REVIEW ONLY. Additive LEGACY-only phase; do not activate canonical writers.
-- Operator must bound migration lock waits using separately qualified policy.
-- No UPDATE, backfill, fingerprint rewrite or immutable-trigger change.
ALTER TABLE public.health_snapshots
  ADD COLUMN identity_format text NOT NULL DEFAULT 'LEGACY';
ALTER TABLE public.health_snapshots
  ADD CONSTRAINT health_snapshots_identity_format_check
    CHECK (identity_format IN ('LEGACY','health-v9-option-b-1')),
  ADD CONSTRAINT health_snapshots_canonical_identity_check
    CHECK (identity_format <> 'health-v9-option-b-1'
      OR (calculation_version = '9.0.0' AND input_fingerprint ~ '^[0-9a-f]{64}$'));
`);
propose("lib/db/migrations/0065_health_identity_format_cutover.sql",
`-- REVIEW ONLY. Separate operator-controlled cutover, NOT the additive batch.
-- Requires evidenced exclusion/drain of ALL old binaries and a compatible
-- rollback binary. Shared postgres credentials and a custom flag are NOT proof.
-- Operator must provide the separately qualified lock/statement budget.
-- No CONCURRENTLY: the approved cutover is one transactional unit.
CREATE UNIQUE INDEX health_snapshots_legacy_input_unique
  ON public.health_snapshots (motorcycle_id,calculation_version,input_fingerprint)
  WHERE identity_format = 'LEGACY';
CREATE UNIQUE INDEX health_snapshots_canonical_input_unique
  ON public.health_snapshots
    (motorcycle_id,ownership_epoch,calculation_version,identity_format,input_fingerprint)
  WHERE identity_format = 'health-v9-option-b-1';
DROP INDEX public.health_snapshots_input_unique;
ALTER TABLE public.health_snapshots ALTER COLUMN identity_format DROP DEFAULT;
`);

const routePath = "artifacts/api-server/src/routes/healthIntelligence.ts";
let route = await original(routePath);
route = replace(route,
  "and input_fingerprint=${inputFingerprint} limit 1",
  "and identity_format='LEGACY' and input_fingerprint=${inputFingerprint} limit 1");
route = replace(route, "calculation_version,input_fingerprint,calculated_at,",
  "calculation_version,identity_format,input_fingerprint,calculated_at,");
route = replace(route, "${HEALTH_CALCULATION_VERSION},${loaded.inputFingerprint},${result.calculatedAt}",
  "${HEALTH_CALCULATION_VERSION},'LEGACY',${loaded.inputFingerprint},${result.calculatedAt}");
route = replace(route, "on conflict (motorcycle_id,calculation_version,input_fingerprint) do nothing returning *",
  "on conflict (motorcycle_id,calculation_version,input_fingerprint) where identity_format='LEGACY' do nothing returning *");
route = replace(route,
  "where motorcycle_id=${motorcycleId} and calculation_version=${HEALTH_CALCULATION_VERSION} and input_fingerprint=${loaded.inputFingerprint} limit 1",
  "where motorcycle_id=${motorcycleId} and ownership_epoch=${loaded.ownership.id} and calculation_version=${HEALTH_CALCULATION_VERSION} and identity_format='LEGACY' and input_fingerprint=${loaded.inputFingerprint} limit 1");
propose(routePath, route);

const policyPath = "docs/health-v9-source-timestamp-fidelity-adjudication.md";
let policy = await original(policyPath);
const sectionStart = policy.indexOf("## 13. Selected policy or blockers");
const sectionEnd = policy.indexOf("## 14. Implementation boundary", sectionStart);
if (sectionStart < 0 || sectionEnd < sectionStart) throw new Error("Policy section anchors changed");
policy = policy.slice(0, sectionStart) + `## 13. Selected policy or blockers

**PROPOSED AMENDMENT — REVIEW ONLY, not activated**

This corrects the direct-query premise in the historical sections above. The
observed Drizzle raw-query producer emits timestamp strings, not the default-pg
decoded Dates assumed there. Prior decoder experiments remain historical
evidence; they do not prove the actual production-query boundary.

1. Ownership.startedAt captures the exact query-returned string in a tagged
   postgres-query-text cell for motorcycle_ownerships.started_at.
2. Direct-service evidence captures the exact string for
   maintenance_records.completed_at. Preserve SQL-selected identities/order.
3. Current raw-query completion/history and completion-derived evidence use
   that same column-specific tag. Genuine JSON producer strings remain their
   original admitted JSON strings, not inferred from Date.parse success.
4. No source value is converted, trimmed, padded, timezone-normalized, truncated
   or rewritten. Database rendering is not the original rider's offset spelling.
5. Numerical V9 parsing remains unchanged. Equal parsed milliseconds do not
   establish identity equivalence. Derived ISO milliseconds/bucket stay unchanged.
6. Candidate eligibility supports only actual known ISO timestamptz output:
   years 0001–9999, valid calendar/time/offset fields, at most six fraction digits,
   and finite Node Date parsing without altering the captured string. Infinity,
   BC/expanded years, unsupported DateStyle/offset forms or unknown provenance
   deny canonical proof; no repair or alternative decoder fallback.
7. The new raw-query source contract explicitly binds the installed
   drizzle-orm 0.45.2 / pg 8.22.0 producer, known ISO rendering and exact path.
   Caller proof additionally covers every completion ID and ordered evidence
   timestamp source. Proof literals declare preconditions; they do not establish
   them. A future trusted loader must verify them before constructing cells.
8. Existing decoded-Date fixtures retain their actual finite decoded boundary;
   their old wire bytes are not relabeled as live-query proof. The two source
   kinds remain distinguishable. The reserved identity format is not activated.
9. Metadata dueDate admission/quarantine and derived output contracts remain
   unchanged. Preserve all original metadata/lineage and raw historical roots.
10. No legacy-to-canonical bridge, historical rewrite, numerical scoring change,
    automatic retry or persistence fallback is authorized by this amendment.

The tagged shape, exceptional eligibility and producer contract require separate
review/authorization and cross-runtime qualification before implementation.

` + policy.slice(sectionEnd);
propose(policyPath, policy);

propose("artifacts/api-server/src/lib/healthFreshness.ts", await fs.readFile(path.join(review, "healthFreshness.ts"), "utf8"));
propose("artifacts/api-server/src/lib/healthCanonicalSnapshotStore.ts", await fs.readFile(path.join(review, "healthCanonicalSnapshotStore.ts"), "utf8"));

const manifest = { status: "REVIEW ONLY — UNAPPLIED — NOT COMPLETE RUNTIME FIX", files: [] };
let combined = "";
for (const [file, value] of proposals) {
  const before = originals.get(file);
  await writeReview(".staging/b/" + file, value);
  if (before !== undefined) await writeReview(".staging/a/" + file, before);
  const diff = spawnSync("git", ["-c", "color.ui=false", "diff", "--no-index", "--no-prefix", "--no-renames", "--",
    before === undefined ? "/dev/null" : "a/" + file, "b/" + file],
    { cwd: staging, encoding: "utf8", maxBuffer: 2 * 1024 * 1024 });
  if (diff.status !== 1 || diff.error) throw new Error("Expected exact nonempty diff: " + file);
  const output = before === undefined
    ? diff.stdout.replace("diff --git /dev/null b/" + file, "diff --git a/" + file + " b/" + file)
    : diff.stdout;
  combined += output;
  manifest.files.push({
    file, kind: before === undefined ? "addition" : "modification",
    originalSha256: before === undefined ? null : createHash("sha256").update(before).digest("hex"),
    proposedSha256: createHash("sha256").update(value).digest("hex"),
  });
}
await writeReview("broader-prerequisites.patch", combined);
await writeReview("broader-manifest.json", JSON.stringify(manifest, null, 2) + "\n");
for (const [file, before] of originals) {
  if (await fs.readFile(path.join(root, file), "utf8") !== before) throw new Error("Protected source changed: " + file);
}
for (const file of proposals.keys()) {
  if (!originals.has(file)) {
    try { await fs.access(path.join(root, file)); throw new Error("Unexpected production addition: " + file); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
  }
}
console.log(JSON.stringify({ generatedFiles: proposals.size, protectedSourcesUnchanged: true,
  productionAdditions: 0, databaseOpened: false, applied: false }));
