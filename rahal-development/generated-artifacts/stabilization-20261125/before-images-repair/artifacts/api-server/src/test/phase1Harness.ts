/**
 * Phase 1 integration-test fixture.
 *
 * The fixture derives a disposable phase1_test_* database from DATABASE_URL,
 * creates and drops it through PostgreSQL, and creates the full schema with
 * Drizzle. No development/production data, database behavior, or sync logic is
 * mocked.
 */
import { createHmac, randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
// The API package intentionally keeps pg a runtime-only test dependency; the
// workspace does not expose its optional @types/pg transitive dependency.
// @ts-expect-error pg has no package-local declaration in this fixture.
import pg from "pg";

export const TEST_CATALOG = {
  id: "test-catalog-honda-cb-2020",
  manufacturer: "Honda",
  model: "CB",
  modelYear: 2020,
  variant: "UNKNOWN",
  market: "UNKNOWN",
} as const;

export function catalogMotorcycle(overrides: Record<string, unknown> = {}) {
  return { configurationId: TEST_CATALOG.id, ...TEST_CATALOG, ...overrides };
}

function assertSafeDatabase(url: string) {
  if (process.env.NODE_ENV !== "test") throw new Error("Phase 1 integration tests require NODE_ENV=test");
  if (!url) throw new Error("DATABASE_URL is required for disposable Phase 1 integration tests");
  const parsed = new URL(url);
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) throw new Error("Phase 1 integration tests require PostgreSQL");
  const name = `${parsed.hostname}/${parsed.pathname}`.toLowerCase();
  if (/production|prod/.test(name)) throw new Error("Refusing a production PostgreSQL database");
}



export async function createPhase1Database(options: { enforceBillingCapacity?: boolean } = {}) {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  assertSafeDatabase(originalDatabaseUrl ?? "");
  const configured = new URL(originalDatabaseUrl!);
  // Connect to the maintenance database, not the configured application
  // database. This lets the suite provision and destroy its own target
  // without ever reading application data.
  const adminUrl = new URL(configured);
  adminUrl.pathname = "/postgres";
  const databaseName = `phase1_test_${process.pid}_${randomBytes(8).toString("hex")}`;
  const adminPool = new pg.Pool({ connectionString: adminUrl.toString() });
  try {
    await adminPool.query(`CREATE DATABASE "${databaseName}"`);
  } catch (error) {
    await adminPool.end();
    throw error;
  }
  const databaseUrl = new URL(configured);
  databaseUrl.pathname = `/${databaseName}`;
  // Apply the committed migration chain to the disposable database. This
  // intentionally exercises the same additive SQL used in deployments.
  const migrateSchema = () => execFileSync("pnpm", ["--filter", "@workspace/db", "run", "db:migrate"], {
    env: { ...process.env, NODE_ENV: "test", DATABASE_URL: databaseUrl.toString(), MIGRATION_DATABASE_URL: databaseUrl.toString() },
    stdio: "inherit",
  });
  try {
    migrateSchema();
    // Reapplying committed migrations must be a safe no-op.
    migrateSchema();
    {
      const fixturePool = new pg.Pool({ connectionString: databaseUrl.toString() });
      try {
        await fixturePool.query(`
          INSERT INTO catalog_sources (id,name,url,retrieved_at,limitations,provider,status)
          VALUES ('test-catalog-source','Phase integration catalog','https://test.invalid/catalog',now(),
            'Test-only canonical fixture; not manufacturer verified','TEST','IMPORTED')
          ON CONFLICT (id) DO NOTHING;
          INSERT INTO motorcycle_configurations
            (id,manufacturer,model,model_year,variant,market,normalized_key,supported)
          VALUES
            ('test-catalog-honda-cb-2020','Honda','CB',2020,'UNKNOWN','UNKNOWN','honda|cb|2020|unknown|unknown',true),
            ('test-catalog-honda-cb-2024','Honda','CB',2024,'UNKNOWN','UNKNOWN','honda|cb|2024|unknown|unknown',true),
            ('test-catalog-honda-cb500-2020','Honda','CB500',2020,'UNKNOWN','UNKNOWN','honda|cb500|2020|unknown|unknown',true),
            ('test-catalog-known-honda-2024','KnownHonda','KnownModel',2024,'ABS','US','knownhonda|knownmodel|2024|abs|us',true),
            ('test-catalog-no-evidence-2020','NoEvidence','CB500',2020,'UNKNOWN','UNKNOWN','noevidence|cb500|2020|unknown|unknown',true),
            ('test-catalog-html-honda-2020','<Honda>','CB"><script>alert(1)</script>',2020,'UNKNOWN','UNKNOWN','<honda>|cb"><script>alert(1)</script>|2020|unknown|unknown',true),
            ('test-catalog-honda-test-2024','Honda','Test',2024,'UNKNOWN','UNKNOWN','honda|test|2024|unknown|unknown',true),
            ('test-catalog-yamaha-test-2024','Yamaha','Test',2024,'UNKNOWN','UNKNOWN','yamaha|test|2024|unknown|unknown',true)
          ON CONFLICT (id) DO NOTHING;
          INSERT INTO motorcycle_configuration_sources (configuration_id,source_id)
          VALUES ('test-catalog-honda-cb-2020','test-catalog-source'),
                 ('test-catalog-honda-cb-2024','test-catalog-source'),
                 ('test-catalog-honda-cb500-2020','test-catalog-source'),
                 ('test-catalog-known-honda-2024','test-catalog-source'),
                 ('test-catalog-no-evidence-2020','test-catalog-source'),
                 ('test-catalog-html-honda-2020','test-catalog-source'),
                 ('test-catalog-honda-test-2024','test-catalog-source'),
                 ('test-catalog-yamaha-test-2024','test-catalog-source')
          ON CONFLICT DO NOTHING;
        `);
        if (!options.enforceBillingCapacity) await fixturePool.query(`
          CREATE OR REPLACE FUNCTION phase14_legacy_test_capacity()
          RETURNS trigger LANGUAGE plpgsql AS $$
          BEGIN
            INSERT INTO billing_entitlements (
              id, user_id, kind, source_type, source_id, quantity, status
            ) VALUES (
              'legacy-test-capacity:' || NEW.id,
              NEW.id,
              'purchased_garage_slots',
              'SYSTEM',
              NEW.id,
              1000,
              'ACTIVE'
            ) ON CONFLICT DO NOTHING;
            RETURN NEW;
          END
          $$;
          CREATE TRIGGER phase14_legacy_test_capacity_after_user
          AFTER INSERT ON rahal_users
          FOR EACH ROW EXECUTE FUNCTION phase14_legacy_test_capacity();
        `);
      } finally {
        await fixturePool.end();
      }
    }
  } catch (error) {
    await adminPool.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
    await adminPool.end();
    throw error;
  }
  process.env.DATABASE_URL = databaseUrl.toString();
  const originalAuthSecret = process.env.PHASE1_TEST_AUTH_SECRET;
  process.env.PHASE1_TEST_AUTH_SECRET = originalAuthSecret ?? randomBytes(32).toString("hex");
  let destroyed = false;

  return {
    schema: "public",
    databaseUrl: databaseUrl.toString(),
    auth(userId: string) {
      const signature = createHmac("sha256", process.env.PHASE1_TEST_AUTH_SECRET!).update(userId).digest("hex");
      return { "x-phase1-test-user": userId, "x-phase1-test-signature": signature };
    },
    async destroy() {
      if (destroyed) return;
      destroyed = true;
      const { pool } = await import("@workspace/db");
      await pool.end();
      await adminPool.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
      await adminPool.end();
      if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = originalDatabaseUrl;
      if (originalAuthSecret === undefined) delete process.env.PHASE1_TEST_AUTH_SECRET;
      else process.env.PHASE1_TEST_AUTH_SECRET = originalAuthSecret;
    },
  };
}