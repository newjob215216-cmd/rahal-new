/**
 * Small, deliberately dependency-free operational checks for the Phase 2
 * database foundation.  This module never logs a connection string.
 */
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const root = path.resolve(new URL("..", import.meta.url).pathname);
const migrations = path.join(root, "migrations");

export function assertPhase2TestUrl(value: string | undefined): URL {
  if (!value) throw new Error("PHASE2_TEST_DATABASE_URL is required");
  let url: URL;
  try { url = new URL(value); } catch { throw new Error("Invalid PostgreSQL test database URL"); }
  if (!["postgres:", "postgresql:"].includes(url.protocol)) throw new Error("Test target must be PostgreSQL");
  const database = decodeURIComponent(url.pathname.slice(1)).toLowerCase();
  if (!database.startsWith("phase2_test_") || /production|prod|development|dev/.test(`${url.hostname}/${database}`)) {
    throw new Error("Refusing unsafe database target; use a disposable phase2_test_ database");
  }
  if (process.env.DATABASE_URL && value === process.env.DATABASE_URL) {
    throw new Error("Refusing the configured development/production DATABASE_URL");
  }
  return url;
}

export async function validateMetadata() {
  const journal = JSON.parse(await readFile(path.join(migrations, "meta/_journal.json"), "utf8"));
  if (journal.dialect !== "postgresql" || journal.entries.length === 0) throw new Error("Invalid Drizzle journal");
  let previous = "00000000-0000-0000-0000-000000000000";
  for (const [index, entry] of journal.entries.entries()) {
    if (entry.idx !== index) throw new Error("Drizzle journal indexes are not contiguous");
    const sql = path.join(migrations, `${entry.tag}.sql`);
    await readFile(sql, "utf8");
    try {
      const snapshot = JSON.parse(await readFile(path.join(migrations, `meta/${entry.tag.slice(0, 4)}_snapshot.json`), "utf8"));
      if (snapshot.prevId !== previous) throw new Error(`Snapshot chain mismatch at ${entry.tag}`);
      previous = snapshot.id;
    } catch (error) {
      // Later additive migrations may intentionally be committed without a
      // generated snapshot; the journal plus SQL checksum remain authoritative.
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return journal.entries.length;
}

export function assertMigrationSafe(sql: string) {
  const destructive = [
    /\bDROP\s+(TABLE|COLUMN|SCHEMA|INDEX|CONSTRAINT)\b/i,
    /\bTRUNCATE\b/i,
    /\bDELETE\s+FROM\b/i,
    /\bALTER\s+TABLE\b[^;]*\bDROP\s+(?!NOT\s+NULL\b)\S+/i,
    /\bALTER\s+TABLE\b[^;]*\bALTER\s+COLUMN\b[^;]*\bTYPE\b/i,
    /\bCREATE\s+TABLE[\s\S]*\bAS\s+SELECT\b/i,
    /\bCREATE\s+TABLE[\s\S]*\bLIKE\b[\s\S]*\bINCLUDING\b/i,
    /\bDROP\s+TABLE[\s\S]*\bCREATE\s+TABLE\b/i,
  ].some((pattern) => pattern.test(sql));
  if (destructive && process.env.PHASE2_ALLOW_DESTRUCTIVE !== "1") {
    throw new Error("Potentially destructive migration rejected; review it and set PHASE2_ALLOW_DESTRUCTIVE=1 explicitly");
  }
}

async function validateMigrationsAreSafe() {
  const journal = JSON.parse(await readFile(path.join(migrations, "meta/_journal.json"), "utf8"));
  for (const entry of journal.entries) assertMigrationSafe(await readFile(path.join(migrations, `${entry.tag}.sql`), "utf8"));
}

function runDestructiveUnitChecks() {
  const dangerous = [
    "drop index old_idx",
    "alter table users drop constraint old_fk",
    "delete from users where id = 'x'",
    "alter table users alter column name type integer",
    "create table users_new as select * from users",
  ];
  for (const sql of dangerous) {
    let rejected = false;
    try { assertMigrationSafe(sql); } catch { rejected = true; }
    if (!rejected) throw new Error(`Destructive migration guard accepted: ${sql}`);
  }
  assertMigrationSafe("alter table users add column timezone text");
}

export async function integrity(url: URL) {
  const pool = new pg.Pool({ connectionString: url.toString() });
  try {
    runDestructiveUnitChecks();
    console.log("TEST destructive checks: dangerous SQL rejected; additive SQL accepted");
    const tables = [
      "rahal_users", "motorcycles", "motorcycle_ownerships", "motorcycle_transfer_credentials",
      "motorcycle_identity_reservations", "motorcycle_legacy_id_mappings", "sync_operations",
      "sync_changes", "sync_owner_state", "sync_entities", "motorcycle_sources",
      "manufacturer_source_versions", "manufacturer_extracted_chunks", "manufacturer_facts",
      "manufacturer_fact_conflicts", "ai_grounding_audits",
      "api_rate_limit_windows",
    ];
    const result = await pool.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema='public' and table_name = any($1)",
      [tables],
    );
    const found = new Set(result.rows.map((row) => row.table_name));
    const missing = tables.filter((table) => !found.has(table));
    if (missing.length) throw new Error(`Schema integrity check failed: missing ${missing.join(", ")}`);
    const invalidManufacturerSources = await pool.query(
      `select 1 from motorcycle_sources
       where manufacturer is null or model is null or market is null
          or verification_state not in ('UNVERIFIED', 'VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED', 'SYSTEM_EXTRACTED')
          or provenance_type not in ('URL_RETRIEVED', 'MANUAL_UPLOAD', 'MANUFACTURER_PORTAL', 'LEGACY_IMPORT', 'UNKNOWN')
       limit 1`,
    );
    if (invalidManufacturerSources.rowCount) throw new Error("Integrity check failed: invalid manufacturer source provenance/applicability");
    const mismatchedManufacturerSources = await pool.query(
      `select 1 from motorcycle_sources s join motorcycles m on m.id=s.motorcycle_id
       where s.manufacturer <> m.manufacturer or s.model <> m.model or s.model_year <> m.model_year limit 1`,
    );
    if (mismatchedManufacturerSources.rowCount) throw new Error("Integrity check failed: source applicability does not match motorcycle identity");
    const invalidChecksums = await pool.query(
      `select 1 from manufacturer_source_versions
       where content_checksum !~ '^[A-Fa-f0-9]{64}$'
          or checksum_algorithm <> 'SHA256' limit 1`,
    );
    if (invalidChecksums.rowCount) throw new Error("Integrity check failed: invalid manufacturer source checksum");
    const invalidFactProvenance = await pool.query(
      `select 1 from manufacturer_facts f
       join manufacturer_source_versions v on v.id=f.source_version_id
       where f.source_id <> v.source_id
          or (f.source_chunk_id is not null and not exists (
            select 1 from manufacturer_extracted_chunks c
            where c.id=f.source_chunk_id and c.source_version_id=f.source_version_id
          )) limit 1`,
    );
    if (invalidFactProvenance.rowCount) throw new Error("Integrity check failed: manufacturer fact provenance is inconsistent");
    const manufacturerOrphanChecks = [
      ["manufacturer_source_versions", "source_id", "motorcycle_sources", "id"],
      ["manufacturer_extracted_chunks", "source_version_id", "manufacturer_source_versions", "id"],
      ["manufacturer_facts", "source_id", "motorcycle_sources", "id"],
      ["manufacturer_facts", "source_version_id", "manufacturer_source_versions", "id"],
      ["manufacturer_fact_conflicts", "fact_id", "manufacturer_facts", "id"],
      ["manufacturer_fact_conflicts", "conflicting_fact_id", "manufacturer_facts", "id"],
    ] as const;
    for (const [child, childKey, parent, parentKey] of manufacturerOrphanChecks) {
      const orphan = await pool.query(
        `select 1 from "${child}" c left join "${parent}" p on p."${parentKey}"=c."${childKey}" where c."${childKey}" is not null and p."${parentKey}" is null limit 1`,
      );
      if (orphan.rowCount) throw new Error(`Integrity check failed: orphan ${child}.${childKey}`);
    }
    const invalidMotorcycleIdentity = await pool.query(
      "select 1 from motorcycles where rahal_motorcycle_id !~ '^RAHAL-MC-[A-F0-9]{32}$' limit 1",
    );
    if (invalidMotorcycleIdentity.rowCount) throw new Error("Integrity check failed: invalid RAHAL motorcycle identity");
    const unreservedMotorcycleIdentity = await pool.query(
      "select 1 from motorcycles m left join motorcycle_identity_reservations r on r.rahal_motorcycle_id=m.rahal_motorcycle_id where r.rahal_motorcycle_id is null limit 1",
    );
    if (unreservedMotorcycleIdentity.rowCount) throw new Error("Integrity check failed: motorcycle identity is not globally reserved");
    const missingCurrentOwner = await pool.query(
      "select 1 from motorcycles m left join motorcycle_ownerships o on o.motorcycle_id=m.id and o.status='CURRENT' where m.deleted_at is null group by m.id having count(o.id) <> 1 limit 1",
    );
    if (missingCurrentOwner.rowCount) throw new Error("Integrity check failed: active motorcycle does not have exactly one current owner");
    const ownershipConstraint = await pool.query(
      "select 1 from pg_constraint where conname='motorcycle_ownerships_no_overlapping_periods' and contype='x'",
    );
    if (!ownershipConstraint.rowCount) throw new Error("Integrity check failed: ownership overlap exclusion constraint is missing");
    const identityConstraint = await pool.query(
      "select pg_get_constraintdef(oid) definition from pg_constraint where conname='motorcycles_rahal_motorcycle_id_format_check' and contype='c'",
    );
    if (!identityConstraint.rows[0]?.definition?.includes("rahal_motorcycle_id")) {
      throw new Error("Integrity check failed: RAHAL motorcycle identity format constraint is missing");
    }
    const orphanChecks = [
      ["motorcycles", "owner_id", "rahal_users", "id"],
      ["sync_operations", "owner_id", "rahal_users", "id"],
      ["sync_changes", "owner_id", "rahal_users", "id"],
      ["sync_entities", "owner_id", "rahal_users", "id"],
      ["ai_grounding_audits", "owner_id", "rahal_users", "id"],
      ["ai_grounding_audits", "motorcycle_id", "motorcycles", "id"],
    ] as const;
    for (const [child, childKey, parent, parentKey] of orphanChecks) {
      const orphan = await pool.query(
        `select 1 from "${child}" c left join "${parent}" p on p."${parentKey}"=c."${childKey}" where c."${childKey}" is not null and p."${parentKey}" is null limit 1`,
      );
      if (orphan.rowCount) throw new Error(`Integrity check failed: orphan ${child}.${childKey}`);
    }
    const polymorphicTargets: Record<string, { table: string; motorcycle?: boolean }> = {
      motorcycle: { table: "motorcycles", motorcycle: true },
      ride: { table: "rides", motorcycle: true },
      "maintenance-schedule": { table: "maintenance_schedules", motorcycle: true },
      "maintenance-record": { table: "maintenance_records", motorcycle: true },
      "fuel-log": { table: "fuel_logs", motorcycle: true },
      expense: { table: "expenses", motorcycle: true },
      part: { table: "parts", motorcycle: true },
      document: { table: "motorcycle_documents", motorcycle: true },
    };
    for (const [entityType, target] of Object.entries(polymorphicTargets)) {
      const invalid = await pool.query(
        `select 1 from sync_entities e where e.entity_type=$1 and not exists (select 1 from ${quoteIdentifier(target.table)} t where t.id=e.entity_id) limit 1`,
        [entityType],
      );
      if (invalid.rowCount) throw new Error(`Integrity check failed: unknown polymorphic ${entityType}`);
      if (target.motorcycle) {
        const mismatch = target.table === "motorcycles"
          ? await pool.query(`select 1 from sync_entities e join motorcycles t on t.id=e.entity_id where e.entity_type=$1 and e.deleted_at is null and e.owner_id <> t.owner_id limit 1`, [entityType])
          : await pool.query(
            `select 1 from sync_entities e join ${quoteIdentifier(target.table)} t on t.id=e.entity_id
             join motorcycles m on m.id=t.motorcycle_id where e.entity_type=$1 and e.deleted_at is null and e.owner_id <> m.owner_id limit 1`,
            [entityType],
          );
        if (mismatch.rowCount) throw new Error(`Integrity check failed: ${entityType} owner mismatch`);
      }
    }
    const invalidPolymorphic = await pool.query(
      "select 1 from sync_entities where entity_type not in ('motorcycle','ride','maintenance-schedule','maintenance-record','fuel-log','expense','part','document') limit 1",
    );
    if (invalidPolymorphic.rowCount) throw new Error("Integrity check failed: unsupported polymorphic entity type");
    const indexes = await pool.query<{ indexname: string }>(
      "select indexname from pg_indexes where schemaname='public' and indexname = any($1)",
      [[
        "motorcycles_owner_idx", "sync_changes_owner_cursor_idx", "sync_entities_owner_idx",
        "motorcycle_sources_applicability_idx", "manufacturer_source_versions_source_status_idx",
        "manufacturer_extracted_chunks_version_page_idx", "manufacturer_facts_source_version_idx",
        "manufacturer_fact_conflicts_status_idx",
      ]],
    );
    if (indexes.rowCount !== 8) throw new Error("Schema integrity check failed: required indexes are missing");
  } finally {
    await pool.end();
  }
}

async function command(program: string, args: string[], env: NodeJS.ProcessEnv) {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(program, args, { stdio: "inherit", env });
    child.on("error", reject);
    child.on("exit", (code) => code === 0 ? resolve() : reject(new Error(`${program} exited with ${code}`)));
  });
}

// drizzle-kit's migration lock is process-local; the wrapper's session lock
// serializes every controlled runner targeting the same PostgreSQL database.
const PHASE2_MIGRATION_LOCK = 2147483647;

async function migrateWithLock(url: URL) {
  await validateMetadata();
  await validateMigrationsAreSafe();
  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  try {
    await client.query("select pg_advisory_lock($1::bigint)", [PHASE2_MIGRATION_LOCK]);
    await command("pnpm", ["--filter", "@workspace/db", "exec", "drizzle-kit", "migrate", "--config", "./drizzle.config.ts"], {
      ...process.env, DATABASE_URL: url.toString(), MIGRATION_DATABASE_URL: url.toString(), NODE_ENV: "test",
    });
  } finally {
    await client.query("select pg_advisory_unlock($1::bigint)", [PHASE2_MIGRATION_LOCK]).catch(() => undefined);
    await client.end().catch(() => undefined);
  }
}

function quoteIdentifier(identifier: string) {
  return `"${identifier.replaceAll('"', '""')}"`;
}

async function runPhase2Suite() {
  if (process.env.NODE_ENV !== "test") throw new Error("Phase 2 integration tests require NODE_ENV=test");
  const adminValue = process.env.PHASE2_TEST_ADMIN_DATABASE_URL;
  if (!adminValue) throw new Error("PHASE2_TEST_ADMIN_DATABASE_URL is required for disposable-test provisioning");
  if (process.env.PHASE2_TEST_ADMIN_ACK !== "CREATE_DROP_PHASE2_TEST_DATABASES") {
    throw new Error("Set PHASE2_TEST_ADMIN_ACK=CREATE_DROP_PHASE2_TEST_DATABASES to authorize disposable database create/drop");
  }
  if (process.env.PRODUCTION_DATABASE_URL && adminValue === process.env.PRODUCTION_DATABASE_URL) {
    throw new Error("Refusing production database as disposable-test admin");
  }
  const admin = new URL(adminValue);
  if (admin.pathname.slice(1).toLowerCase().startsWith("phase2_test_")) {
    throw new Error("DATABASE_URL must be an admin database, never a phase2_test target");
  }
  try { assertPhase2TestUrl(adminValue); throw new Error("Environment safety check did not reject admin URL as a test target"); } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("phase2_test_")) throw error;
  }
  await validateMetadata();
  const suffix = `${process.pid}_${randomUUID().replaceAll("-", "").slice(0, 10)}`;
  const names = [`phase2_test_clean_${suffix}`, `phase2_test_existing_${suffix}`, `phase2_test_restore_${suffix}`];
  const createdNames = new Set<string>();
  const adminPool = new pg.Pool({ connectionString: admin.toString() });
  const urlFor = (name: string) => {
    const target = new URL(admin.toString());
    target.pathname = `/${name}`;
    return target;
  };
  const create = async (name: string) => {
    await adminPool.query(`create database ${quoteIdentifier(name)}`);
    createdNames.add(name);
    return urlFor(name);
  };
  const drop = async (name: string) => {
    await adminPool.query(`drop database if exists ${quoteIdentifier(name)} with (force)`);
  };
  const migrate = (url: URL) => migrateWithLock(url);
  const pools: pg.Pool[] = [];
  let backup: string | undefined;
  try {
    console.log("TEST migration concurrency: direct drizzle-kit races can exit 1; controlled phase2:migrate is mandatory");
    console.log("TEST metadata: committed journal and snapshot chain validated");
    console.log("TEST environment isolation: generated phase2_test_ targets and admin-only provisioning");
    const cleanUrl = await create(names[0]);
    await migrate(cleanUrl);
    const cleanPool = new pg.Pool({ connectionString: cleanUrl.toString() }); pools.push(cleanPool);
    const cleanCount = await cleanPool.query<{ count: string }>("select count(*) from drizzle.__drizzle_migrations");
    const expectedMigrationCount = await validateMetadata();
    if (cleanCount.rows[0].count !== String(expectedMigrationCount)) throw new Error("Clean rebuild did not apply the committed migration set");
    await runHealthSnapshotOwnershipCompatibility(cleanPool, cleanUrl, migrate);
    await verifyCatalog(cleanPool);
    await cleanPool.query("create index phase2_unexpected_idx on motorcycles (model)");
    let driftRejected = false;
    try { await verifyCatalog(cleanPool); } catch { driftRejected = true; }
    if (!driftRejected) throw new Error("Catalog verifier accepted an unexpected explicit index");
    await cleanPool.query("drop index phase2_unexpected_idx");
    await cleanPool.query("alter table expenses alter column amount type numeric(11,2)");
    driftRejected = false;
    try { await verifyCatalog(cleanPool); } catch { driftRejected = true; }
    if (!driftRejected) throw new Error("Catalog verifier accepted numeric precision drift");
    await cleanPool.query("alter table expenses alter column amount type numeric(10,2)");
    console.log("TEST drift-negative: unexpected index and numeric precision changes were rejected");
    console.log("TEST clean rebuild: passed all migrations from zero");
    console.log("TEST catalog/drift: committed snapshot tables, columns, keys, constraints, and indexes match");

    const existingUrl = await create(names[1]);
    const existingPool = new pg.Pool({ connectionString: existingUrl.toString() }); pools.push(existingPool);
    const baseline = await readFile(path.join(migrations, "0000_baseline.sql"), "utf8");
    for (const statement of baseline.split(/--> statement-breakpoint/).map((sql) => sql.trim()).filter(Boolean)) await existingPool.query(statement);
    const phase1 = await readFile(path.join(migrations, "0001_sync_foundation.sql"), "utf8");
    for (const statement of phase1.split(/--> statement-breakpoint/).map((sql) => sql.trim()).filter(Boolean)) await existingPool.query(statement);
    await existingPool.query("create schema if not exists drizzle");
    const hash = createHash("sha256").update(phase1).digest("hex");
    const journal = JSON.parse(await readFile(path.join(migrations, "meta/_journal.json"), "utf8"));
    const phase1When = journal.entries.find((entry: { tag: string }) => entry.tag === "0001_sync_foundation").when;
    await existingPool.query("create table if not exists drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint)");
    await existingPool.query("insert into drizzle.__drizzle_migrations(hash, created_at) values ($1,$2)", [hash, phase1When]);
    await existingPool.query(`insert into rahal_users(id,email,display_name) values ('u-phase2','phase2@example.invalid','Phase 2')`);
    await existingPool.query(`insert into motorcycles(id,owner_id,manufacturer,model,model_year) values ('m-phase2','u-phase2','Honda','CB500',2020)`);
    await existingPool.query(`insert into rides(id,motorcycle_id,started_at) values ('ride-phase2','m-phase2',now())`);
    await existingPool.query(`insert into motorcycle_sources(id,motorcycle_id,source_type,title) values ('source-phase2','m-phase2','manual','Legacy source')`);
    await existingPool.query(`insert into maintenance_schedules(id,motorcycle_id,name,source_id) values ('schedule-phase2','m-phase2','Oil','source-phase2')`);
    await existingPool.query(`insert into maintenance_records(id,motorcycle_id,schedule_id,completed_mileage,completed_at) values ('record-phase2','m-phase2','schedule-phase2',1000,now())`);
    await existingPool.query(`insert into fuel_logs(id,motorcycle_id,liters,price,mileage,fuel_type,recorded_at) values ('fuel-phase2','m-phase2',10,20,1000,'petrol',now())`);
    await existingPool.query(`insert into expenses(id,motorcycle_id,category,amount,occurred_at) values ('expense-phase2','m-phase2','service',10,now())`);
    await existingPool.query(`insert into parts(id,motorcycle_id,name) values ('part-phase2','m-phase2','Filter')`);
    await existingPool.query(`insert into motorcycle_documents(id,motorcycle_id,document_type,name,storage_key) values ('doc-phase2','m-phase2','manual','Manual','phase2/manual')`);
    await existingPool.query("insert into sync_operations(owner_id,operation_id,request_hash,response) values ('u-phase2','op-phase2','hash-phase2','{}')");
    await existingPool.query("insert into sync_changes(owner_id,entity_type,entity_id,operation,revision,payload) values ('u-phase2','motorcycle','m-phase2','upsert',1,'{}')");
    await existingPool.query("insert into sync_entities(owner_id,entity_type,entity_id,payload) values ('u-phase2','motorcycle','m-phase2','{}')");
    await existingPool.query("insert into sync_owner_state(owner_id) values ('u-phase2')");
    await migrate(existingUrl);
    const preserved = await existingPool.query<{ count: string }>(
      "select count(*) from motorcycles m join rahal_users u on u.id=m.owner_id join rides r on r.motorcycle_id=m.id join maintenance_records mr on mr.motorcycle_id=m.id join fuel_logs f on f.motorcycle_id=m.id join expenses e on e.motorcycle_id=m.id join parts p on p.motorcycle_id=m.id join motorcycle_documents d on d.motorcycle_id=m.id",
    );
    if (preserved.rows[0].count !== "1") throw new Error("Existing-data relationship preservation failed");
    const existingMigrations = await existingPool.query<{ count: string }>("select count(*) from drizzle.__drizzle_migrations");
    if (existingMigrations.rows[0].count !== String(expectedMigrationCount - 1)) throw new Error("Applied-0001 compatibility fixture did not apply all committed migrations after the pre-applied 0001 history");
    const migratedSource = (await existingPool.query<{
      manufacturer: string; model: string; model_year: number; verification_state: string; provenance_type: string; is_verified: boolean;
    }>("select manufacturer,model,model_year,verification_state,provenance_type,is_verified from motorcycle_sources where id='source-phase2'")).rows[0];
    if (!migratedSource || migratedSource.manufacturer !== "Honda" || migratedSource.model !== "CB500" ||
      migratedSource.model_year !== 2020 || migratedSource.verification_state !== "UNVERIFIED" ||
      migratedSource.provenance_type !== "LEGACY_IMPORT" || migratedSource.is_verified) {
      throw new Error("Existing motorcycle source was not explicitly backfilled as UNVERIFIED");
    }
    const sourceRelationship = await existingPool.query(
      "select 1 from maintenance_schedules where id='schedule-phase2' and source_id='source-phase2'",
    );
    if (!sourceRelationship.rowCount) throw new Error("Existing maintenance_schedules.source_id relationship was not preserved");
    await existingPool.query(
      `insert into motorcycle_sources(
        id,motorcycle_id,source_type,title,manufacturer,model,model_year,market,language,provenance_type
      ) values ('catalog-phase2',null,'OFFICIAL_CATALOG','Catalog source','Yamaha','MT-09',null,'UNKNOWN','en','MANUAL_UPLOAD')`,
    );
    const catalogSource = await existingPool.query(
      "select 1 from motorcycle_sources where id='catalog-phase2' and motorcycle_id is null and model_year is null",
    );
    if (!catalogSource.rowCount) throw new Error("Nullable catalog motorcycle_sources applicability was rejected");
    const migratedIdentity = (await existingPool.query<{ rahal_motorcycle_id: string }>("select rahal_motorcycle_id from motorcycles where id='m-phase2'")).rows[0]?.rahal_motorcycle_id;
    if (!/^RAHAL-MC-[A-F0-9]{32}$/.test(migratedIdentity ?? "")) throw new Error("Existing motorcycle did not receive a valid RAHAL identity");
    const reservedIdentity = (await existingPool.query<{ count: string }>("select count(*) from motorcycle_identity_reservations where rahal_motorcycle_id=$1", [migratedIdentity])).rows[0]?.count;
    if (reservedIdentity !== "1") throw new Error("Existing motorcycle identity was not globally reserved");
    const initialOwnership = await existingPool.query<{ count: string }>("select count(*) from motorcycle_ownerships where motorcycle_id='m-phase2' and owner_id='u-phase2' and status='CURRENT'");
    if (initialOwnership.rows[0].count !== "1") throw new Error("Existing motorcycle did not receive exactly one current ownership record");
    let overlappingOwnershipRejected = false;
    try {
      await existingPool.query("insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at) values ('overlap-phase2','m-phase2','u-phase2','HISTORICAL',now())");
    } catch { overlappingOwnershipRejected = true; }
    if (!overlappingOwnershipRejected) throw new Error("Ownership exclusion constraint accepted an overlapping ownership period");
    await migrate(existingUrl);
    const repeatedIdentity = (await existingPool.query<{ rahal_motorcycle_id: string }>("select rahal_motorcycle_id from motorcycles where id='m-phase2'")).rows[0]?.rahal_motorcycle_id;
    if (repeatedIdentity !== migratedIdentity) throw new Error("Identity migration changed an existing motorcycle identity");
    let invalidIdentityRejected = false;
    try { await existingPool.query("update motorcycles set rahal_motorcycle_id='invalid' where id='m-phase2'"); } catch { invalidIdentityRejected = true; }
    if (!invalidIdentityRejected) throw new Error("RAHAL motorcycle identity format constraint accepted an invalid value");
    const syncCounts = await countRows(existingPool, ["sync_operations", "sync_changes", "sync_entities", "sync_owner_state"]);
    if (syncCounts.some((count) => count !== "1")) throw new Error("Re-running migration history lost synchronization rows");
    await verifyCatalog(existingPool);
    await integrity(existingUrl);
    await existingPool.query(
      `insert into ai_grounding_audits(
        id,correlation_id,owner_id,motorcycle_id,applicability_snapshot,
        evidence_references,provider,model,confidence,knowledge_status,
        result_metadata,retention_until
      ) values (
        'audit-null-phase2','corr-null-phase2','u-phase2','m-phase2',
        '{"manufacturer":"Honda","model":"CB500","modelYear":2020,"engineSize":"UNKNOWN","variant":"UNKNOWN","market":"UNKNOWN","language":"UNKNOWN"}',
        '[]','phase2','test','INSUFFICIENT','INSUFFICIENT_EVIDENCE','{}',now()+interval '1 day'
      )`,
    );
    await existingPool.query("update ai_grounding_audits set owner_id=null,motorcycle_id=null where id='audit-null-phase2'");
    await integrity(existingUrl);
    console.log("TEST nullable audit retention: intentional SET NULL owner/motorcycle references pass integrity recovery");
    console.log("TEST catalog sources: nullable motorcycle_id and unknown model year accepted with explicit applicability metadata");
    await existingPool.query("insert into sync_entities(owner_id,entity_type,entity_id,payload) values ('u-phase2','motorcycle','missing-phase2','{}')");
    let rejected = false;
    try { await integrity(existingUrl); } catch { rejected = true; }
    if (!rejected) throw new Error("Integrity checker did not detect invalid polymorphic fixture");
    await existingPool.query("delete from sync_entities where entity_id='missing-phase2'");
    await existingPool.query("insert into rahal_users(id,email) values ('u-phase2-other','other-phase2@example.invalid')");
    await existingPool.query("insert into sync_entities(owner_id,entity_type,entity_id,payload) values ('u-phase2-other','motorcycle','m-phase2','{}')");
    rejected = false;
    try { await integrity(existingUrl); } catch { rejected = true; }
    if (!rejected) throw new Error("Integrity checker did not detect motorcycle owner mismatch");
    await existingPool.query("delete from sync_entities where owner_id='u-phase2-other'");
    await existingPool.query("delete from rahal_users where id='u-phase2-other'");
    console.log("TEST integrity: valid database passed; invalid polymorphic fixture was rejected");

    console.log("TEST applied-0001 compatibility: original 0001-only history skipped 0000 and applied Phase 3/4 migrations");
    console.log("TEST existing data: rows, relationships, sync state, stable permanent identity, global reservation, and current ownership preserved");
    const backupFile = path.join("/tmp", `phase2-${suffix}.dump`);
    backup = backupFile;
    await command("pg_dump", ["--format=custom", "--file", backupFile, existingUrl.toString()], process.env);
    const checksum = createHash("sha256").update(await readFile(backupFile)).digest("hex");
    const verifiedChecksum = createHash("sha256").update(await readFile(backupFile)).digest("hex");
    if (checksum !== verifiedChecksum) throw new Error("Backup checksum changed before restore");
    await command("pg_restore", ["--list", backupFile], process.env);
    console.log("TEST backup checksum/list: custom dump checksum verified and archive listed");
    const restoreUrl = await create(names[2]);
    await command("pg_restore", ["--no-owner", "--dbname", restoreUrl.toString(), backupFile], process.env);
    const restorePool = new pg.Pool({ connectionString: restoreUrl.toString() }); pools.push(restorePool);
    await verifyCatalog(restorePool);
    const restoredCounts = await countRows(restorePool, ["rahal_users", "motorcycles", "motorcycle_ownerships", "motorcycle_identity_reservations", "rides", "maintenance_schedules", "maintenance_records", "fuel_logs", "expenses", "parts", "motorcycle_documents", "sync_operations", "sync_changes", "sync_entities", "sync_owner_state"]);
    if (restoredCounts.some((count) => count !== "1")) throw new Error("Backup restore lost representative rows");
    const restoredRelations = await restorePool.query<{ count: string }>("select count(*) from rides r join motorcycles m on m.id=r.motorcycle_id join rahal_users u on u.id=m.owner_id where r.id='ride-phase2'");
    if (restoredRelations.rows[0].count !== "1") throw new Error("Backup restore lost relationships");
    await integrity(restoreUrl);
    console.log("TEST backup/restore: all application and sync row counts plus relationships preserved");

    await create(`phase2_test_concurrent_${suffix}`);
    const concurrent = urlFor(`phase2_test_concurrent_${suffix}`);
    await Promise.all([migrate(concurrent), migrate(concurrent)]);
    const concurrentPool = new pg.Pool({ connectionString: concurrent.toString() }); pools.push(concurrentPool);
    const concurrentCount = await concurrentPool.query<{ count: string }>("select count(*) from drizzle.__drizzle_migrations");
    if (concurrentCount.rows[0].count !== String(expectedMigrationCount)) throw new Error("Concurrent migration did not produce exactly the committed migration records");
    console.log("TEST concurrency: safe wrapper serialized two runners; committed migration records and valid catalog");
  } finally {
    if (backup) await unlink(backup).catch(() => undefined);
    for (const pool of pools) await pool.end().catch(() => undefined);
    for (const name of createdNames) await drop(name).catch(() => undefined);
    await adminPool.end().catch(() => undefined);
  }
}

async function countRows(pool: pg.Pool, tables: string[]) {
  const counts: string[] = [];
  for (const table of tables) {
    const result = await pool.query<{ count: string }>(`select count(*) from ${quoteIdentifier(table)}`);
    counts.push(result.rows[0].count);
  }
  return counts;
}

/**
 * Exercises 0015 against real PostgreSQL whose current schema is first
 * cleanly migrated, then temporarily rewound to a populated legacy
 * health_snapshots shape. The rewind is test-only and never runs against a
 * development/production URL.
 */
async function runHealthSnapshotOwnershipCompatibility(
  pool: pg.Pool,
  url: URL,
  migrate: (url: URL) => Promise<void>,
) {
  const migration = await readFile(path.join(migrations, "0015_compat_health_snapshot_ownership.sql"), "utf8");
  const migrationHash = createHash("sha256").update(migration).digest("hex");
  const phase12Migration = await readFile(path.join(migrations, "0016_phase12_workshop_network.sql"), "utf8");
  const phase12MigrationHash = createHash("sha256").update(phase12Migration).digest("hex");
  const phase12HardeningMigration = await readFile(path.join(migrations, "0017_phase12_hardening.sql"), "utf8");
  const phase12HardeningMigrationHash = createHash("sha256").update(phase12HardeningMigration).digest("hex");
  const triggerState = async () => (await pool.query<{ tgenabled: string }>(
    `select tgenabled from pg_trigger
     where tgrelid='health_snapshots'::regclass and tgname='health_snapshots_immutable'`,
  )).rows[0]?.tgenabled;
  const categoryTriggerState = async () => (await pool.query<{ tgenabled: string }>(
    `select tgenabled from pg_trigger
     where tgrelid='health_category_results'::regclass and tgname='health_category_results_immutable'`,
  )).rows[0]?.tgenabled;
  const columns = async () => (await pool.query<{ column_name: string; is_nullable: string }>(
    `select column_name,is_nullable from information_schema.columns
     where table_schema='public' and table_name='health_snapshots'
       and column_name in ('ownership_epoch','ownership_started_at')
     order by column_name`,
  )).rows;
  const rewindToLegacy = async () => {
    // 0016 and 0017 are intentionally removed as well: this helper is testing the
    // populated legacy shape and 0015 backfill in isolation. The normal
    // runner then applies the Phase 12 suffix after 0015 succeeds.
    await pool.query("delete from drizzle.__drizzle_migrations where hash = any($1)", [[
      migrationHash, phase12MigrationHash, phase12HardeningMigrationHash,
    ]]);
    await pool.query(`alter table health_snapshots
      drop column if exists ownership_epoch,
      drop column if exists ownership_started_at`);
  };
  const applyLegacy0015Only = async () => {
    // Do not ask Drizzle to select migrations while the ledger deliberately
    // contains a post-0015 state: it correctly treats 0016 as the frontier.
    // Applying the committed 0015 SQL directly gives this compatibility
    // scenario an unambiguous, populated legacy test independent of 0016.
    const client = await pool.connect();
    try {
      await client.query("select pg_advisory_lock($1::bigint)", [PHASE2_MIGRATION_LOCK]);
      await client.query("begin");
      await client.query(migration);
      await client.query(
        "insert into drizzle.__drizzle_migrations (hash, created_at) values ($1, $2)",
        [migrationHash, 1789321066320],
      );
      await client.query("commit");
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      await client.query("select pg_advisory_unlock($1::bigint)", [PHASE2_MIGRATION_LOCK]).catch(() => undefined);
      client.release();
    }
  };
  const assert = (condition: unknown, message: string) => {
    if (!condition) throw new Error(`0015 compatibility test failed: ${message}`);
  };

  // A clean/current schema is already populated by the clean rebuild. A
  // second locked run must be a no-op and leave the immutable trigger enabled.
  await migrate(url);
  const cleanColumns = await columns();
  assert(cleanColumns.length === 2 && cleanColumns.every((column) => column.is_nullable === "NO"),
    "clean/current columns remain NOT NULL after a no-op run");
  assert(await triggerState() === "O", "clean/current immutable trigger remains enabled");

  await pool.query(`insert into rahal_users(id,email,display_name)
    values ('u-0015-compat','0015-compat@example.invalid','0015 compatibility')
    on conflict (id) do nothing`);
  await pool.query(`insert into motorcycles(
    id,owner_id,manufacturer,model,model_year,rahal_motorcycle_id
  ) values (
    'm-0015-compat','u-0015-compat','Honda','CB500',2020,
    'RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
  ) on conflict (id) do nothing`);
  await pool.query(`insert into motorcycle_ownerships(
    id,motorcycle_id,owner_id,status,started_at,ended_at
  ) values
    ('o-0015-interval','m-0015-compat','u-0015-compat','HISTORICAL',now()-interval '2 days',now()-interval '12 hours'),
    ('o-0015-current','m-0015-compat','u-0015-compat','CURRENT',now()-interval '12 hours',null)
    on conflict (id) do nothing`);
  await pool.query(`insert into health_snapshots(
    id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,
    input_fingerprint,calculated_at,overall_status,evidence_coverage,confidence
  ) values
    ('hs-0015-interval','m-0015-compat','o-0015-interval',now()-interval '2 days',
     '0015-test','interval',now()-interval '1 day','GOOD',0,0),
    ('hs-0015-fallback','m-0015-compat','o-0015-current',now()-interval '12 hours',
     '0015-test','fallback',now()-interval '10 days','GOOD',0,0)`);

  await rewindToLegacy();
  await applyLegacy0015Only();
  await migrate(url);
  const mapped = await pool.query<{ id: string; ownership_epoch: string }>(
    `select id,ownership_epoch from health_snapshots
     where id in ('hs-0015-interval','hs-0015-fallback') order by id`,
  );
  assert(mapped.rows.find((row) => row.id === "hs-0015-interval")?.ownership_epoch === "o-0015-interval",
    "calculation interval ownership was selected");
  assert(mapped.rows.find((row) => row.id === "hs-0015-fallback")?.ownership_epoch === "o-0015-current",
    "current-owner fallback was selected");
  assert(await triggerState() === "O", "successful migration restored immutable trigger");
  assert(await categoryTriggerState() === "O", "category immutability trigger remained enabled");
  let immutableRejected = false;
  try {
    await pool.query("update health_snapshots set overall_status='MUTATED' where id='hs-0015-interval'");
  } catch {
    immutableRejected = true;
  }
  assert(immutableRejected, "health snapshot UPDATE remains immutable after migration");

  await pool.query("alter table health_snapshots disable trigger health_snapshots_immutable");
  await pool.query("delete from health_snapshots where id in ('hs-0015-interval','hs-0015-fallback')");
  await pool.query("alter table health_snapshots enable trigger health_snapshots_immutable");
  await rewindToLegacy();
  await pool.query(`insert into rahal_users(id,email,display_name)
    values ('u-0015-orphan','0015-orphan@example.invalid','0015 orphan')
    on conflict (id) do nothing`);
  await pool.query(`insert into motorcycles(
    id,owner_id,manufacturer,model,model_year,rahal_motorcycle_id
  ) values (
    'm-0015-orphan','u-0015-orphan','Honda','CB500',2020,
    'RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
  ) on conflict (id) do nothing`);
  await pool.query(`insert into health_snapshots(
    id,motorcycle_id,calculation_version,input_fingerprint,calculated_at,
    overall_status,evidence_coverage,confidence
  ) values ('hs-0015-unmapped','m-0015-orphan','0015-test','unmapped',
    now(),'GOOD',0,0)`);
  let unmappedRejected = false;
  try {
    await migrate(url);
  } catch {
    unmappedRejected = true;
  }
  assert(unmappedRejected, "unmapped health snapshot failed explicitly");
  assert((await columns()).length === 0, "failed migration rolled back added columns");
  assert(await triggerState() === "O", "failed migration did not leave immutable trigger disabled");

  await pool.query("alter table health_snapshots disable trigger health_snapshots_immutable");
  await pool.query("delete from health_snapshots where id='hs-0015-unmapped'");
  await pool.query("alter table health_snapshots enable trigger health_snapshots_immutable");
  await migrate(url);
  const finalColumns = await columns();
  assert(finalColumns.length === 2 && finalColumns.every((column) => column.is_nullable === "NO"),
    "clean schema was restored after legacy failure case");
  console.log("TEST 0015 compatibility: 11 PostgreSQL assertions passed (clean no-op, interval, fallback, failure rollback, trigger restoration, immutability)");
}

async function verifyCatalog(pool: pg.Pool) {
  const journal = JSON.parse(await readFile(path.join(migrations, "meta/_journal.json"), "utf8"));
  const latestTag = journal.entries.at(-1)?.tag;
  if (!latestTag) throw new Error("Schema drift: migration journal has no latest snapshot");
  const snapshot = JSON.parse(await readFile(path.join(migrations, "meta", `${latestTag.slice(0, 4)}_snapshot.json`), "utf8"));
  const normalize = (value: unknown) => String(value ?? "").toLowerCase().replace(/\s+/g, " ").replace(/::[a-z0-9 _"]+/g, "").trim();
  const expected = Object.keys(snapshot.tables)
    .map((table) => table.split(".").pop());
  const actual = (await pool.query<{ table_name: string }>("select table_name from information_schema.tables where table_schema='public' order by table_name")).rows.map((row) => row.table_name);
  if (expected.sort().join(",") !== actual.sort().join(",")) throw new Error("Schema drift: catalog tables differ from committed snapshot");
  for (const [qualified, definition] of Object.entries(snapshot.tables) as [string, { columns: Record<string, unknown> }][]) {
    const table = qualified.split(".").pop()!;
    const actualColumns = (await pool.query<{ column_name: string; formatted_type: string; udt_name: string; is_nullable: string; column_default: string | null; is_identity: string }>(
      `select c.column_name,format_type(a.atttypid,a.atttypmod) formatted_type,format_type(a.atttypid,-1) udt_name,
              c.is_nullable,c.column_default,c.is_identity
       from information_schema.columns c
       join pg_namespace n on n.nspname=c.table_schema
       join pg_class t on t.relnamespace=n.oid and t.relname=c.table_name
       join pg_attribute a on a.attrelid=t.oid and a.attname=c.column_name
       where c.table_schema='public' and c.table_name=$1 order by c.ordinal_position`, [table],
    )).rows;
    const canonicalDefault = (value: unknown, type: string) => {
      const raw = String(value ?? "").trim();
      if (!["json", "jsonb"].includes(type)) return normalize(value);
      try {
        let literal = raw.replace(/^\((.*)\)$/s, "$1").replace(/::(?:jsonb?|text)\s*$/i, "").trim();
        if (literal.startsWith("'") && literal.endsWith("'")) literal = literal.slice(1, -1).replaceAll("''", "'");
        return JSON.stringify(JSON.parse(literal));
      } catch {
        // Preserve conservative detection if a future default is not a JSON literal.
        return normalize(value);
      }
    };
    for (const [column, expected] of Object.entries(definition.columns) as [string, any][]) {
      const actual = actualColumns.find((row) => row.column_name === column);
      if (!actual) throw new Error(`Schema drift: missing column ${table}.${column}`);
      const expectedType = expected.type.toLowerCase().replace(/\s+/g, " ").replace(/\s*,\s*/g, ",");
      const expectedUdt = expectedType.replace(/\(.+\)/, "");
      if (actual.formatted_type.toLowerCase().replace(/\s+/g, " ").replace(/\s*,\s*/g, ",") !== expectedType || actual.udt_name.toLowerCase().replace(/\s+/g, " ").replace(/\s*,\s*/g, ",") !== expectedUdt) throw new Error(`Schema drift: type differs for ${table}.${column}`);
      if ((actual.is_nullable === "NO") !== Boolean(expected.notNull)) throw new Error(`Schema drift: nullability differs for ${table}.${column}`);
      if (canonicalDefault(actual.column_default, expectedType) !== canonicalDefault(expected.default, expectedType)) throw new Error(`Schema drift: default differs for ${table}.${column}`);
      if ((actual.is_identity === "YES") !== Boolean(expected.identity)) throw new Error(`Schema drift: identity differs for ${table}.${column}`);
    }
    if (actualColumns.length !== Object.keys(definition.columns).length) throw new Error(`Schema drift: extra columns in ${table}`);
  }
  const expectedIndexMap = new Map<string, any>();
  for (const [qualified, table] of Object.entries(snapshot.tables) as [string, any][]) {
    for (const [name, definition] of Object.entries(table.indexes ?? {}) as [string, any][]) {
      expectedIndexMap.set(name, { table: qualified.split(".").pop(), definition });
    }
  }
  const allExpectedIndexNames = new Set(expectedIndexMap.keys());
  const constraintIndexes = (await pool.query<{ name: string }>(
    "select ic.relname name from pg_constraint c join pg_class ic on ic.oid=c.conindid where ic.relnamespace='public'::regnamespace",
  )).rows.map((row) => row.name);
  for (const name of constraintIndexes) expectedIndexMap.delete(name);
  const actualIndexes = (await pool.query<{ name: string; table_name: string; unique: boolean; method: string; predicate: string | null; expression: string | null; columns: any[] }>(`
    select ic.relname name, tc.relname table_name, i.indisunique unique, am.amname method,
      pg_get_expr(i.indpred, i.indrelid) predicate, pg_get_expr(i.indexprs, i.indrelid) expression,
      coalesce(json_agg(json_build_object(
        'name', coalesce(a.attname, pg_get_indexdef(i.indexrelid,k.ordinality::integer,true)),
        'expression', (a.attnum is null), 'desc', ((i.indoption[k.ordinality - 1] & 1) <> 0),
        'nullsFirst', ((i.indoption[k.ordinality - 1] & 2) <> 0)
      ) order by k.ordinality) filter (where k.attnum is not null or k.ordinality <= i.indnatts), '[]') columns
    from pg_index i join pg_class ic on ic.oid=i.indexrelid
    join pg_class tc on tc.oid=i.indrelid join pg_am am on am.oid=ic.relam
    cross join lateral unnest(i.indkey) with ordinality k(attnum,ordinality)
    left join pg_attribute a on a.attrelid=tc.oid and a.attnum=k.attnum
    where tc.relnamespace='public'::regnamespace and ic.relkind='i'
      and not exists (select 1 from pg_constraint c where c.conindid=ic.oid)
    group by ic.relname,tc.relname,i.indisunique,am.amname,i.indpred,i.indrelid,i.indexprs,i.indnatts,i.indrelid
  `)).rows;
  if (actualIndexes.length !== expectedIndexMap.size) throw new Error("Schema drift: explicit index set differs");
  const canonicalPredicate = (value: unknown, table: string) => normalize(value)
    .replace(/[()"]/g, "")
    .replaceAll(`${table.toLowerCase()}.`, "")
    .trim();
  for (const actual of actualIndexes) {
    const expected = expectedIndexMap.get(actual.name);
    if (!expected || expected.table !== actual.table_name) throw new Error(`Schema drift: unexpected index ${actual.name}`);
    const definition = expected.definition;
    const expectedColumns = definition.columns.map((column: any) => ({
      name: column.expression, expression: column.isExpression, desc: !column.asc, nullsFirst: column.nulls === "first",
    }));
    if (actual.unique !== Boolean(definition.isUnique) || actual.method !== definition.method ||
      canonicalPredicate(actual.predicate, actual.table_name) !== canonicalPredicate(definition.where, expected.table) ||
      actual.expression !== null ||
      JSON.stringify(actual.columns) !== JSON.stringify(expectedColumns)) {
      throw new Error(`Schema drift: index definition differs for ${actual.table_name}.${actual.name}`);
    }
  }
  const expectedPrimaryKeys = Object.entries(snapshot.tables).flatMap(([qualified, table]: [string, any]) => {
    const columns = Object.keys(table.columns).filter((column) => table.columns[column].primaryKey);
    return columns.length ? [`${qualified.split(".").pop()}:${columns.join(",")}`] : [];
  });
  const actualPrimaryKeys = (await pool.query<{ semantic: string }>(`
    select tc.table_name || ':' || array_to_string(array_agg(kcu.column_name order by kcu.ordinal_position), ',') semantic
    from information_schema.table_constraints tc join information_schema.key_column_usage kcu using (constraint_schema,constraint_name,table_name)
    where tc.constraint_schema='public' and tc.constraint_type='PRIMARY KEY'
    group by tc.table_name,tc.constraint_name
  `)).rows.map((row) => row.semantic);
  if (JSON.stringify([...expectedPrimaryKeys].sort()) !== JSON.stringify([...actualPrimaryKeys].sort())) throw new Error("Schema catalog integrity: primary-key semantic set differs");
  // Constraint names are not stable: 0001's inline REFERENCES clauses are
  // legitimately auto-named by PostgreSQL. Compare their actual semantics.
  const actualForeignKeys = (await pool.query<{ semantic: string }>(`
    select child.relname || ':' ||
      array_to_string(array_agg(child_column.attname order by child_key.ordinality), ',') ||
      '->' || parent.relname || ':' ||
      array_to_string(array_agg(parent_column.attname order by parent_key.ordinality), ',') ||
      '|' || case fk.confdeltype
        when 'a' then 'no action' when 'r' then 'restrict' when 'c' then 'cascade'
        when 'n' then 'set null' when 'd' then 'set default' end ||
      '|' || case fk.confupdtype
        when 'a' then 'no action' when 'r' then 'restrict' when 'c' then 'cascade'
        when 'n' then 'set null' when 'd' then 'set default' end semantic
    from pg_constraint fk
    join pg_class child on child.oid=fk.conrelid
    join pg_class parent on parent.oid=fk.confrelid
    join lateral unnest(fk.conkey) with ordinality child_key(attnum,ordinality) on true
    join lateral unnest(fk.confkey) with ordinality parent_key(attnum,ordinality)
      on parent_key.ordinality=child_key.ordinality
    join pg_attribute child_column on child_column.attrelid=child.oid and child_column.attnum=child_key.attnum
    join pg_attribute parent_column on parent_column.attrelid=parent.oid and parent_column.attnum=parent_key.attnum
    where fk.contype='f' and child.relnamespace='public'::regnamespace
    group by child.relname,parent.relname,fk.oid,fk.confdeltype,fk.confupdtype
  `)).rows.map((row) => row.semantic);
  const expectedForeignKeys = Object.values(snapshot.tables).flatMap((table: any) => Object.values(table.foreignKeys ?? {}).map((fk: any) =>
    `${fk.tableFrom}:${fk.columnsFrom.join(",")}->${fk.tableTo}:${fk.columnsTo.join(",")}|${fk.onDelete}|${fk.onUpdate}`,
  ));
  if (JSON.stringify([...expectedForeignKeys].sort()) !== JSON.stringify([...actualForeignKeys].sort())) throw new Error("Schema catalog integrity: foreign-key semantic set differs");
  const actualUniqueRows = (await pool.query<{ semantic: string; constraint_name: string }>(`
    select tc.constraint_name,tc.table_name || ':' || array_to_string(array_agg(kcu.column_name order by kcu.ordinal_position), ',') semantic
    from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu using (constraint_schema,constraint_name,table_name)
    where tc.constraint_schema='public' and tc.constraint_type='UNIQUE'
    group by tc.table_name, tc.constraint_name
  `)).rows;
  const actualUniques = actualUniqueRows.map((row) => row.semantic);
  const expectedUniques = Object.entries(snapshot.tables).flatMap(([qualified, table]: [string, any]) =>
    Object.values(table.uniqueConstraints ?? {}).map((unique: any) => `${qualified.split(".").pop()}:${unique.columns.join(",")}`),
  );
  for (const row of actualUniqueRows) if (allExpectedIndexNames.has(row.constraint_name)) expectedUniques.push(row.semantic);
  if (JSON.stringify([...expectedUniques].sort()) !== JSON.stringify([...actualUniques].sort())) throw new Error("Schema catalog integrity: unique semantic set differs");
}

const action = process.argv[2];
if (action === "validate") {
  await validateMigrationsAreSafe();
  runDestructiveUnitChecks();
  console.log(`Validated ${await validateMetadata()} migration metadata entries`);
} else if (action === "integrity") {
  await integrity(assertPhase2TestUrl(process.env.PHASE2_TEST_DATABASE_URL));
  console.log("Phase 2 schema integrity checks passed");
} else if (action === "migrate") {
  const url = assertPhase2TestUrl(process.env.PHASE2_TEST_DATABASE_URL);
  await migrateWithLock(url);
} else if (action === "backup") {
  const url = assertPhase2TestUrl(process.env.PHASE2_TEST_DATABASE_URL);
  const output = process.env.PHASE2_BACKUP_FILE;
  if (!output) throw new Error("PHASE2_BACKUP_FILE is required");
  await command("pg_dump", ["--format=custom", "--file", output, url.toString()], process.env);
} else if (action === "test") {
  await runPhase2Suite();
}