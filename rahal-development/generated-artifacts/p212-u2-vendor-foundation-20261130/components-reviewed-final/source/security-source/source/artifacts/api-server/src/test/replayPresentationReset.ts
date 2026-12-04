import { execFileSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";

export class HarnessBlocked extends Error {
  readonly classification = "HARNESS_BLOCKED";
  constructor(message: string, readonly cause?: unknown) {
    super(`HARNESS_BLOCKED: ${message}`); this.name = "HarnessBlocked";
  }
}
export type FixtureCheckpoint = {
  dump: Buffer;
  tables: string[];
  schema: any[];
  migrations: any[];
  rows: Record<string, any[]>;
  sequences: Record<string, any[]>;
};
const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;
const required = ["motorcycles", "motorcycle_ownerships", "motorcycle_configurations",
  "motorcycle_configuration_sources", "catalog_sources", "rahal_users", "health_snapshots",
  "health_category_results", "motorcycle_documents", "maintenance_records"];

/** Only public fixture data is mutable; drizzle metadata is observed, never reset. */
export class ReplayReset {
  poisoned = false;
  constructor(readonly pool: any, readonly url: string, readonly migrationReady: (pool: any) => Promise<boolean>) {}
  guard() { if (this.poisoned) throw new HarnessBlocked("fixture invalidated; dependent setup/HTTP execution aborted"); }
  async verifyDatabase(client = this.pool) {
    const name = (await client.query("select current_database() as name")).rows[0].name;
    const target = new URL(this.url);
    if (!name.startsWith("phase1_test_replay_") || target.hostname !== "127.0.0.1" || target.port !== "55439") {
      throw new HarnessBlocked("reset refused outside private disposable database");
    }
  }
  async schema(client = this.pool) {
    return (await client.query(`select table_schema,table_name,column_name,ordinal_position,data_type,is_nullable,column_default
      from information_schema.columns where table_schema in ('public','drizzle')
      order by table_schema,table_name,ordinal_position`)).rows;
  }
  async migrations(client = this.pool) {
    return (await client.query("select * from drizzle.__drizzle_migrations order by id")).rows;
  }
  async verifyReady(client = this.pool) {
    await this.verifyDatabase(client);
    if (!await this.migrationReady(client)) throw new HarnessBlocked("HARNESS_SETUP_FAILURE: schema/migration readiness failed");
    const names = (await client.query("select tablename from pg_tables where schemaname='public'")).rows.map((r: any) => r.tablename);
    for (const table of required) if (!names.includes(table)) throw new HarnessBlocked(`HARNESS_SETUP_FAILURE: missing public.${table}`);
  }
  async verifyCatalog(client = this.pool) {
    const rows = (await client.query(`select c.id from public.motorcycle_configurations c
      join public.motorcycle_configuration_sources l on l.configuration_id=c.id
      join public.catalog_sources s on s.id=l.source_id
      where c.id='test-catalog-honda-cb-2020' and c.supported=true
        and c.manufacturer='Honda' and c.model='CB' and c.model_year=2020
        and c.variant='UNKNOWN' and c.market='UNKNOWN' and s.id='test-catalog-source'`)).rows;
    if (rows.length !== 1) throw new HarnessBlocked("HARNESS_SETUP_FAILURE: supported catalog fixture/source link missing; no business request permitted");
  }
  async capture(client = this.pool): Promise<Omit<FixtureCheckpoint, "dump">> {
    const tables = (await client.query("select tablename from pg_tables where schemaname='public' order by tablename")).rows.map((r: any) => r.tablename);
    const rows: Record<string, any[]> = {}, sequences: Record<string, any[]> = {};
    for (const table of tables) rows[table] = (await client.query(`select * from public.${quoted(table)} order by to_jsonb(${quoted(table)})::text`)).rows;
    const seqs = (await client.query("select sequencename from pg_sequences where schemaname='public' order by sequencename")).rows;
    for (const seq of seqs) sequences[seq.sequencename] = (await client.query(`select last_value,is_called from public.${quoted(seq.sequencename)}`)).rows;
    return { tables, rows, sequences, schema: await this.schema(client), migrations: await this.migrations(client) };
  }
  async checkpoint(): Promise<FixtureCheckpoint> {
    this.guard();
    try {
      await this.verifyReady(); await this.verifyCatalog();
      const state = await this.capture();
      const dump = execFileSync("pg_dump", ["--dbname", this.url, "--schema=public", "--data-only", "--format=custom", "--inserts"], { maxBuffer: 64 * 1024 * 1024 });
      return { ...state, dump };
    } catch (error) { this.poisoned = true; throw new HarnessBlocked("checkpoint/setup verification failed", error); }
  }
  async restore(checkpoint: FixtureCheckpoint, fault?: "after-truncate" | "after-load") {
    this.guard();
    const client = await this.pool.connect();
    let began = false;
    try {
      await this.verifyReady(client);
      if (!isDeepStrictEqual(await this.migrations(client), checkpoint.migrations) ||
          !isDeepStrictEqual(await this.schema(client), checkpoint.schema)) {
        throw new HarnessBlocked("schema/migration state changed since checkpoint");
      }
      // Convert the scoped archive to SQL before mutation; errors are fatal.
      const generated = execFileSync("pg_restore", ["--file=-", "--schema=public", "--data-only", "--no-owner", "--no-privileges"], {
        input: checkpoint.dump, encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
      });
      // pg_dump psql restrict markers and session SETs are not fixture data.
      // Retain every INSERT, sequence setval and constraint error unchanged.
      const sql = generated.split("\n").filter(line =>
        !/^\\(?:un)?restrict\b/.test(line) && !/^SET /.test(line) &&
        !/^SELECT pg_catalog\.set_config\('search_path'/.test(line)).join("\n");
      if (/^\\/m.test(sql)) throw new HarnessBlocked("unexpected psql-only command in fixture archive");
      await client.query("BEGIN");
      began = true;
      await client.query(`TRUNCATE ${checkpoint.tables.map(t => `public.${quoted(t)}`).join(",")} RESTART IDENTITY CASCADE`);
      if (fault === "after-truncate") throw new Error("intentional test-only reset failure after truncate");
      await client.query(sql);
      if (fault === "after-load") throw new Error("intentional test-only reset failure after fixture load");
      await this.verifyReady(client); await this.verifyCatalog(client);
      if (!isDeepStrictEqual(await this.capture(client), {
        tables: checkpoint.tables, rows: checkpoint.rows, sequences: checkpoint.sequences,
        schema: checkpoint.schema, migrations: checkpoint.migrations,
      })) throw new HarnessBlocked("restored fixture differs from exact checkpoint");
      await client.query("COMMIT"); began = false;
    } catch (error) {
      this.poisoned = true;
      if (began) await client.query("ROLLBACK");
      throw new HarnessBlocked("atomic restore failed; all dependent scenarios blocked", error);
    } finally { client.release(); }
  }
}