import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { ReplayHarness, comparePair, json, status } from "./replayPresentationHarness";
import { HarnessBlocked } from "./replayPresentationReset";

const provider = vi.hoisted(() => ({ constructions: 0 }));
vi.mock("../lib/storage/r2Adapter", () => ({
  R2ObjectStorageAdapter: class {
    constructor() { provider.constructions++; throw new Error("Storage access forbidden in harness validation"); }
  },
}));
const h = new ReplayHarness();
const directory = "test-results/replay-presentation/harness-recovery";
h.evidenceOutput = directory;
const evidence: any = { result: "HARNESS_BLOCKED", semanticScenariosExecuted: [], checks: [] };
function record(name: string, details: any) { evidence.checks.push({ name, details: json(details) }); }
const nativeFetch = globalThis.fetch;
beforeAll(async () => {
  mkdirSync(directory, { recursive: true });
  // Every external fetch is denied, not just object-storage calls.
  vi.stubGlobal("fetch", async (url: any, options: any) => {
    const target = new URL(typeof url === "string" ? url : url.url ?? String(url));
    if (target.hostname !== "127.0.0.1") throw new Error("HARNESS_BLOCKED: external network forbidden");
    return nativeFetch(url, options);
  });
  await h.start();
});
afterAll(async () => {
  evidence.providerConstructions = provider.constructions;
  evidence.events = h.events;
  writeFileSync(`${directory}/validation.json`, JSON.stringify(evidence, null, 2));
  await h.stop();
  vi.unstubAllGlobals();
});

it("test infrastructure only: diagnose old scope, validate two resets and contain failure", async () => {
  try {
    // Reproduce the old reset with synthetic fixtures, not any R1–P6 scenario.
    await h.setup("HARNESS-diagnosis");
    const initial = await h.manifest("diagnosis-before-old-reset");
    status(initial.health, 200);
    const before = await h.reset.capture();
    const correct = await h.checkpoint();
    const legacyDump = execFileSync("pg_dump", ["--dbname", h.fixture.databaseUrl, "--data-only", "--format=custom"], { maxBuffer: 64 * 1024 * 1024 });
    const migrationTOC = execFileSync("pg_restore", ["--list"], { input: legacyDump, encoding: "utf8" })
      .split("\n").filter(line => /__drizzle_migrations/.test(line));
    await h.sql(`TRUNCATE ${correct.tables.map(t => `public."${t.replaceAll('"', '""')}"`).join(",")} RESTART IDENTITY CASCADE`);
    let failure: any;
    try { execFileSync("pg_restore", ["--dbname", h.fixture.databaseUrl, "--data-only", "--exit-on-error"], { input: legacyDump, stdio: ["pipe", "pipe", "pipe"] }); }
    catch (error: any) { failure = { message: error.message, stderr: error.stderr.toString(), status: error.status }; }
    expect(failure?.stderr).toContain('__drizzle_migrations_pkey');
    const after = await h.reset.capture();
    expect(after.migrations).toEqual(before.migrations);
    expect(after.schema).toEqual(before.schema);
    expect(after.rows.motorcycle_configurations).toHaveLength(0);
    expect(after.rows.motorcycles).toHaveLength(0);
    record("old-reset-diagnosis", { before, after, failure, migrationTOC,
      label: "controlled reproduction; historical destroyed database not claimed accessible" });
    await h.restore(correct);
    expect(await h.reset.capture()).toEqual(before);
    record("diagnostic-state-recovered", { exactCheckpointRestored: true, metadataUnmodified: true });

    const previousOwners: string[] = [h.owner, h.other];
    for (let attempt = 1; attempt <= 2; attempt++) {
      await h.setup(`HARNESS-reset-${attempt}`);
      await h.reset.verifyReady(); await h.reset.verifyCatalog();
      expect(await h.sql("select id from rahal_users where id=any($1::text[])", [previousOwners])).toHaveLength(0);
      const manifest = await h.manifest(`reset-${attempt}-fixtures`);
      status(manifest.health, 200); status(manifest.history, 200);
      expect(manifest.state.motorcycles).toHaveLength(1);
      expect(manifest.state.motorcycles[0].owner_id).toBe(h.owner);
      expect(manifest.state.motorcycle_ownerships.filter((row: any) => row.status === "CURRENT")).toHaveLength(1);
      expect(manifest.state.health_snapshots.length).toBeGreaterThan(0);
      expect(manifest.state.categories.length).toBeGreaterThan(0);
      expect(manifest.state.motorcycle_documents).toEqual([]);
      expect(manifest.inputs).not.toBeNull();
      const checkpoint = await h.checkpoint();
      await h.sql("update motorcycles set nickname='test-only dirty marker' where id=$1", [h.bike]);
      await h.restore(checkpoint);
      expect(await h.reset.capture()).toEqual({
        tables: checkpoint.tables, rows: checkpoint.rows, sequences: checkpoint.sequences,
        schema: checkpoint.schema, migrations: checkpoint.migrations,
      });
      record(`reset-attempt-${attempt}`, { schemaReady: true, catalogReady: true, motorcycleCreated: true,
        ownershipAndHealthReady: true, documentManifestReadable: true, exactBaselineRestored: true,
        noPreviousOwnerLeak: true, semanticTime: new Date().toISOString(), fixture: manifest });
      previousOwners.splice(0, previousOwners.length, h.owner, h.other);
      await h.restore(h.clean);
      expect((await h.sql("select count(*)::int as count from motorcycles"))[0].count).toBe(0);
      expect((await h.sql("select count(*)::int as count from health_snapshots"))[0].count).toBe(0);
      record(`teardown-${attempt}`, { motorcycles: 0, snapshots: 0, migrationRows: (await h.reset.migrations()).length });
    }

    // Independent phase *fixtures*, not create/update/delete business commands.
    for (const phase of ["create", "update", "delete"]) {
      await h.setup(`HARNESS-phase-${phase}`);
      if (phase !== "create") {
        await h.sql(`insert into maintenance_records
          (id,motorcycle_id,completed_mileage,completed_at,provider_name,notes)
          values ($1,$2,900,'2026-09-01T12:00:00Z','Owner','phase baseline')`, [`${h.bike}-legacy`, h.bike]);
      }
      const control = await h.manifest(`phase-${phase}-baseline`);
      status(control.health, 200);
      expect(control.state.maintenance_records).toHaveLength(phase === "create" ? 0 : 1);
      const checkpoint = await h.checkpoint();
      await h.sql("update motorcycles set nickname='independent phase dirty marker' where id=$1", [h.bike]);
      await h.restore(checkpoint);
      const restored = await h.manifest(`phase-${phase}-restored`);
      comparePair(control, restored, h.events);
      record(`phase-${phase}-infrastructure`, { independentlySeeded: true, C: "sync tables captured",
        A: "ownership/owner/access/revision rows captured", D: "target/parent rows captured",
        H: "inputs/maintenance/snapshot/category/history captured", comparisonExecuted: true,
        semanticQueryOrReplayOperationExecuted: false, control, restored });
    }

    // Mid-load failure rolls back even successful TRUNCATE + INSERT/sequence work.
    const checkpoint = await h.checkpoint();
    await h.sql("update motorcycles set nickname='pre-failure state must survive' where id=$1", [h.bike]);
    const dirty = await h.reset.capture();
    await expect(h.reset.restore(checkpoint, "after-load")).rejects.toBeInstanceOf(HarnessBlocked);
    expect(h.reset.poisoned).toBe(true);
    expect(await h.reset.capture()).toEqual(dirty);
    const eventsBefore = h.events.length;
    await expect(h.setup("HARNESS-forbidden-dependent")).rejects.toThrow("fixture invalidated");
    await expect(h.call("/motorcycles", "POST", {})).rejects.toThrow("fixture invalidated");
    expect(h.events.length).toBe(eventsBefore);
    record("intentional-reset-failure-containment", { injectedAfterLoad: true, exactPreFailureStateRetained: true,
      migrationMetadataRetained: true, dependentSetupAbortedBeforeHTTP: true, poisoned: true });
    expect(provider.constructions).toBe(0);
    evidence.result = "READY_FOR_BOUNDED_EXECUTION";
  } catch (error: any) {
    evidence.failure = { name: error.name, message: error.message, stack: error.stack };
    throw error; // One validation cycle only; no repair/rerun here.
  }
});