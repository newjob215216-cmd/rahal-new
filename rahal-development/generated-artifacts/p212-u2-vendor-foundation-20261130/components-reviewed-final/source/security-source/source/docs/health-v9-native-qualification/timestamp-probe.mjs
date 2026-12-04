import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(new URL("../../artifacts/api-server/package.json", import.meta.url));
const pg = require("pg");
const pgRequire = createRequire(require.resolve("pg"));
const types = pgRequire("pg-types");
const url = new URL(process.env.DATABASE_URL ?? "");
assert.equal(url.hostname, "127.0.0.1");
assert.equal(url.pathname, "/postgres");
assert.equal(process.env.NODE_ENV, "test");
const pool = new pg.Pool({ connectionString: url.toString(), max: 1 });
const evidence = { classification: "NATIVE DECODER PROBE ONLY", checks: [], stagedMigrationsApplied: false };
try {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL timezone = 'UTC'");
    await client.query("SET LOCAL datestyle = 'ISO, MDY'");
    await client.query("SET LOCAL statement_timeout = '2s'");
    const profile = (await client.query("select version() as version, current_setting('TimeZone') as zone, current_setting('DateStyle') as style")).rows[0];
    assert.equal(profile.zone, "UTC");
    assert.equal(profile.style, "ISO, MDY");
    evidence.profile = profile;
    evidence.driverVersion = require("pg/package.json").version;
    evidence.pgTypesVersion = pgRequire("pg-types/package.json").version;
    evidence.postgresDateVersion = createRequire(pgRequire.resolve("pg-types"))("postgres-date/package.json").version;
    assert.equal(evidence.pgTypesVersion, "2.2.0");
    assert.equal(evidence.postgresDateVersion, "1.0.7");
    const result = await client.query(`select
      '2025-12-01 00:00:00.123456+00'::timestamptz as direct,
      jsonb_build_object('recordedAt','2025-12-01 00:00:00.123456+00'::timestamptz) as json_origin,
      '2025-12-01 03:00:00.123456+03'::timestamptz as offset_direct,
      'infinity'::timestamptz as nonfinite,
      '0001-01-01 BC'::timestamptz as bc`);
    const row = result.rows[0];
    assert.equal(result.fields.find(f => f.name === "direct").dataTypeID, 1184);
    assert.equal(result.fields.find(f => f.name === "json_origin").dataTypeID, 3802);
    assert(row.direct instanceof Date && Number.isFinite(row.direct.getTime()));
    assert.equal(row.direct.toISOString(), "2025-12-01T00:00:00.123Z");
    assert.equal(row.offset_direct.getTime(), row.direct.getTime());
    assert.equal(row.json_origin.recordedAt, "2025-12-01T00:00:00.123456+00:00");
    assert.equal(typeof row.json_origin.recordedAt, "string");
    assert.equal(Number.isFinite(row.nonfinite), false);
    assert(row.bc instanceof Date && Number.isFinite(row.bc.getTime()));
    assert.equal(types.getTypeParser(1184, "text")("2025-12-01 00:00:00.123456+00").getTime(), row.direct.getTime());
    evidence.checks = ["UTC/ISO MDY session profile", "installed decoder versions", "native OID descriptors",
      "finite direct Date with millisecond semantics", "equivalent offset direct instant",
      "exact JSON-origin timestamp string with microseconds", "nonfinite native value",
      "BC decoded Date is finite (does not prove Health admission)", "installed parser matches native decoded instant"];
    evidence.observations = { direct: row.direct.toISOString(), jsonOrigin: row.json_origin.recordedAt,
      bc: row.bc.toISOString(), nonfinite: String(row.nonfinite) };
    await client.query("ROLLBACK");
    evidence.rolledBack = true;
  } finally { client.release(); }
  console.log(JSON.stringify(evidence, null, 2));
} finally { await pool.end(); }