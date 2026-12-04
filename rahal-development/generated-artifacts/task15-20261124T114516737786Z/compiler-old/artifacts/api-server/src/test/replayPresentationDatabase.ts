import { createHmac, randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
// @ts-expect-error The API fixture has a runtime pg dependency without local declarations.
import pg from "pg";

/** Replay-only disposable setup. Unlike the legacy Phase 1 fixture, migrate once. */
export async function createReplayDatabase() {
  const configured = new URL(process.env.DATABASE_URL!);
  if (process.env.NODE_ENV !== "test" || configured.hostname !== "127.0.0.1" ||
      configured.port !== "55439" || configured.pathname !== "/postgres") {
    throw new Error("HARNESS_SETUP_FAILURE: private disposable cluster required");
  }
  const name = `phase1_test_replay_${process.pid}_${randomBytes(8).toString("hex")}`;
  const admin = new pg.Pool({ connectionString: configured.toString() });
  await admin.query(`CREATE DATABASE "${name}"`);
  const target = new URL(configured); target.pathname = `/${name}`;
  try {
    execFileSync("pnpm", ["--filter", "@workspace/db", "run", "db:migrate"], {
      env: { ...process.env, NODE_ENV: "test", DATABASE_URL: target.toString(), MIGRATION_DATABASE_URL: target.toString() }, stdio: "inherit",
    });
    const seed = new pg.Pool({ connectionString: target.toString() });
    try {
      await seed.query(`
        INSERT INTO catalog_sources (id,name,url,retrieved_at,limitations,provider,status)
        VALUES ('test-catalog-source','Replay harness catalog','https://test.invalid/catalog',now(),
          'Test-only canonical fixture; not manufacturer verified','TEST','IMPORTED');
        INSERT INTO motorcycle_configurations
          (id,manufacturer,model,model_year,variant,market,normalized_key,supported)
        VALUES ('test-catalog-honda-cb-2020','Honda','CB',2020,'UNKNOWN','UNKNOWN','honda|cb|2020|unknown|unknown',true);
        INSERT INTO motorcycle_configuration_sources (configuration_id,source_id)
        VALUES ('test-catalog-honda-cb-2020','test-catalog-source');
      `);
    } finally { await seed.end(); }
  } catch (error) {
    await admin.query(`DROP DATABASE "${name}"`);
    await admin.end();
    throw error;
  }
  process.env.DATABASE_URL = target.toString();
  process.env.PHASE1_TEST_AUTH_SECRET = randomBytes(32).toString("hex");
  let destroyed = false;
  return {
    databaseUrl: target.toString(), schema: "public", migrationInvocations: 1,
    auth(userId: string) {
      return { "x-phase1-test-user": userId,
        "x-phase1-test-signature": createHmac("sha256", process.env.PHASE1_TEST_AUTH_SECRET!).update(userId).digest("hex") };
    },
    async destroy() {
      if (destroyed) return;
      destroyed = true;
      const { pool } = await import("@workspace/db");
      await pool.end();
      await admin.query(`DROP DATABASE "${name}"`);
      await admin.end();
      process.env.DATABASE_URL = configured.toString();
      delete process.env.PHASE1_TEST_AUTH_SECRET;
    },
  };
}