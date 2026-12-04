/**
 * Explicit development-only catalog capture. Never called by fixture replay.
 * Reads allowlisted public catalog tables in one read-only snapshot; no migration,
 * motorcycle/user lookup, credentials, or database error detail is exported.
 */
import pg from "pg";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

if (process.env.NODE_ENV !== "development" || process.env.CAPTURE_PUBLIC_CATALOG !== "1")
  throw new Error("EXPLICIT_DEVELOPMENT_CATALOG_CAPTURE_REQUIRED");
let url;
try { url = new URL(process.env.DATABASE_URL ?? ""); }
catch { throw new Error("INVALID_CATALOG_DATABASE_CONFIGURATION"); }
if (!["postgres:", "postgresql:"].includes(url.protocol) ||
    /prod/i.test(`${url.hostname}/${url.pathname}`)) throw new Error("UNSAFE_CATALOG_DATABASE");
const client = new pg.Client({ connectionString: url.toString() });
let queries = 0;
const query = async (text, values) => { queries++; return client.query(text, values); };
try {
  await client.connect();
  await query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const availability = (await query(`SELECT
    (SELECT count(*)::int FROM public.motorcycle_configurations) AS configurations,
    (SELECT count(*)::int FROM public.motorcycle_configurations WHERE supported) AS supported,
    (SELECT count(DISTINCT normalized_key)::int FROM public.motorcycle_configurations) AS distinct_keys,
    (SELECT count(*)::int FROM public.configuration_component_profiles) AS component_assignments,
    (SELECT count(*)::int FROM public.motorcycle_knowledge_profiles) AS knowledge_profiles,
    (SELECT count(*)::int FROM public.motorcycle_configuration_specs WHERE verification_status='UNAVAILABLE' AND specs='{}'::jsonb) AS empty_unavailable_specs
  `)).rows[0];
  const records = (await query(`WITH ranked AS (
    SELECT id,manufacturer,model,model_year,engine_size,variant,market,language,normalized_key,supported,
      row_number() OVER (PARTITION BY manufacturer,model,variant ORDER BY model_year,id COLLATE "C") AS pick_round
    FROM public.motorcycle_configurations WHERE supported
  ) SELECT id,manufacturer,model,model_year,engine_size,variant,market,language,normalized_key,supported
    FROM ranked ORDER BY pick_round,normalized_key COLLATE "C",id COLLATE "C" LIMIT 100`)).rows;
  if (records.length !== 100 || new Set(records.map((r) => r.id)).size !== 100)
    throw new Error("INSUFFICIENT_DISTINCT_CATALOG_CONFIGURATIONS");
  const links = (await query(`SELECT configuration_id,source_id
    FROM public.motorcycle_configuration_sources WHERE configuration_id=ANY($1::text[])
    ORDER BY configuration_id COLLATE "C",source_id COLLATE "C"`, [records.map((r) => r.id)])).rows;
  const sources = (await query(`SELECT id,provider,source_version,status,license_status,limitations
    FROM public.catalog_sources WHERE id=ANY($1::text[]) ORDER BY id COLLATE "C"`,
  [[...new Set(links.map((r) => r.source_id))]])).rows;
  if (records.some((r) => !links.some((l) => l.configuration_id === r.id)))
    throw new Error("MISSING_CATALOG_PROVENANCE");
  await query("ROLLBACK");
  const payload = { selectionPolicy: "model-variant-round-robin/1", availability, records, links, sources };
  const snapshot = {
    version: "controlled-public-catalog/1",
    capture: { capturedAt: new Date().toISOString(), codeCommit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
      origin: "DEVELOPMENT_DATABASE_READ_ONLY_PUBLIC_CATALOG", queries,
      contentHashAlgorithm: "SHA256_JSON_PAYLOAD_INSERTION_ORDER",
      contentHash: createHash("sha256").update(JSON.stringify(payload)).digest("hex") },
    payload,
    limitations: ["INTERNALLY_CURATED_NOT_OEM_AUTHORITY", "NO_CONFIGURATION_GENERATION",
      "NO_FITMENT_OR_INSTALLATION_AUTHORITY", "NO_PRIVATE_RECORDS", "CAPTURE_DATE_IS_NOT_EVALUATION_TIME"],
  };
  writeFileSync(new URL("./controlledCatalogSnapshot.json", import.meta.url), JSON.stringify(snapshot, null, 2) + "\n");
  console.log(JSON.stringify({ records: records.length, availability, queries, contentHash: snapshot.capture.contentHash }));
} catch {
  throw new Error("PUBLIC_CATALOG_CAPTURE_FAILED_NO_DATABASE_DETAILS_EXPORTED");
} finally {
  await client.end();
}