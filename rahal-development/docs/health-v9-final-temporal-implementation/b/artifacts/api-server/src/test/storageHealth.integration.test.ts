import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { Readable } from "node:stream";
import { mkdir, writeFile } from "node:fs/promises";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import * as health from "../lib/healthEngine";
import * as maintenance from "../routes/maintenance";

const provider = vi.hoisted(() => ({
  objects: new Map<string, { generation: string; body: string; mime: string }>(),
  n: 0, fault: "", deletes: 0,
}));
// Only the external adapter is replaced. Routes, storage service, transactions,
// cleanup worker, maintenance loader and calculator execute unchanged.
vi.mock("../lib/storage/replitAdapter", () => ({
  ReplitObjectStorageAdapter: class {
    async uploadUrl() {
      if (provider.fault === "sign") throw new Error("provider signing unavailable");
      const objectPath = `/objects/uploads/staging-${++provider.n}`;
      return { objectPath, uploadURL: `https://provider.test.invalid/${provider.n}` };
    }
    async file(path: string) {
      if (provider.fault === "metadata") throw new Error("provider metadata unavailable");
      const captured = provider.objects.get(path);
      if (!captured) throw new Error("Object not found");
      const generation = captured.generation;
      return {
        async getMetadata() {
          const row = provider.objects.get(path);
          if (!row || row.generation !== generation) throw new Error("stale generation");
          return [{ generation, size: row.body.length, contentType: row.mime }];
        },
        createReadStream() { return Readable.from([Buffer.from(captured.body)]); },
      };
    }
    async seal(path: string, generation: string) {
      if (provider.fault === "copy") throw new Error("copy failed");
      const row = provider.objects.get(path);
      if (!row || row.generation !== generation || provider.fault === "stale") throw new Error("stale generation");
      const objectPath = `/objects/uploads/sealed-${++provider.n}`;
      const next = String(++provider.n);
      provider.objects.set(objectPath, { ...row, generation: next });
      if (provider.fault === "after-copy") throw new Error("provider failed after copy");
      return { objectPath, generation: next };
    }
    async delete(path: string) {
      provider.deletes++;
      if (provider.fault === "delete") throw new Error("provider delete unavailable");
      provider.objects.delete(path);
    }
  },
}));

describe("Storage × Health noninterference — real HTTP and PostgreSQL", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let t: typeof import("@workspace/db");
  let storage: typeof import("../routes/storage");
  let cleanup: typeof import("../lib/privateObjectCleanup");
  let server: Server;
  let base: string;
  const owner = "storage-health-owner", bike = "storage-health-bike";
  const calculator = vi.spyOn(health, "calculateHealth");
  const loader = vi.spyOn(maintenance, "load");
  let canonical: any, result: any, inputs: any, maintenanceState: any;
  const evidence: unknown[] = [];
  async function http(path: string, body?: unknown) {
    const response = await fetch(`${base}/api${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { ...fixture.auth(owner), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }
  async function manifest() {
    const truth: Record<string, any> = {};
    for (const table of ["motorcycles", "motorcycle_ownerships", "maintenance_schedules", "maintenance_records", "motorcycle_history_events", "health_snapshots"]) {
      truth[table] = (await t.pool.query(`select * from ${table} where ${table === "motorcycles" ? "id" : "motorcycle_id"}=$1 order by id`, [bike])).rows;
    }
    truth.categories = (await t.pool.query("select * from health_category_results where snapshot_id in (select id from health_snapshots where motorcycle_id=$1) order by id", [bike])).rows;
    const references: Record<string, any> = {};
    for (const table of ["private_upload_claims", "motorcycle_documents", "motorcycle_assets", "parts"]) {
      references[table] = (await t.pool.query(`select * from ${table} where motorcycle_id=$1 order by id`, [bike])).rows;
    }
    references.cleanup = (await t.pool.query("select * from private_object_cleanup_jobs where owner_scope=$1 order by id", [owner])).rows;
    references.media = (await t.pool.query("select * from ai_media_requests where user_id=$1 order by id", [owner])).rows;
    references.profileChanges = (await t.pool.query("select * from motorcycle_profile_change_events where motorcycle_id=$1 order by id", [bike])).rows;
    return { truth, references };
  }
  async function unchanged(operation: () => Promise<void>) {
    const before = await manifest();
    expect(before.truth).toEqual(canonical);
    const count = calculator.mock.calls.length;
    await operation();
    expect(calculator.mock.calls.length).toBe(count); // no implicit Health dispatch
    const after = await manifest();
    expect(after.truth).toEqual(before.truth);
    for (const key of ["motorcycle_documents", "motorcycle_assets", "parts"]) {
      expect(after.references[key]).toEqual(before.references[key]);
    }
    // Only upload claims and cleanup receipts may change, asserted by each case.
    expect(await http(`/motorcycles/${bike}/health`)).toEqual(result);
    expect(calculator.mock.calls.at(-1)![0]).toEqual(inputs);
    expect(await loader.mock.results.at(-1)!.value).toEqual(maintenanceState);
    expect((await manifest()).truth).toEqual(before.truth);
    evidence.push({ test: expect.getState().currentTestName, before, after,
      calculatorInputBefore: inputs, calculatorInputAfter: calculator.mock.calls.at(-1)![0],
      maintenanceBefore: maintenanceState, maintenanceAfter: await loader.mock.results.at(-1)!.value,
      responseBefore: result, responseAfter: await http(`/motorcycles/${bike}/health`) });
  }
  async function ticket() {
    const r = await http("/storage/uploads/request-url", { motorcycleId: bike, name: "receipt.pdf", size: 4, contentType: "application/pdf" });
    expect(r.status).toBe(200);
    provider.objects.set(r.body.objectPath, { generation: String(++provider.n), body: "test", mime: "application/pdf" });
    return r.body.objectPath as string;
  }
  async function complete(path: string) { return http("/storage/uploads/complete", { objectPath: path }); }
  async function enqueue(path: string) {
    await t.db.transaction(tx => cleanup.enqueuePrivateObjectCleanup(tx, [path], {
      ownerScope: owner, objectType: "UPLOAD_STAGING", reason: "STORAGE_HEALTH_TEST",
    }));
  }
  async function job(path: string) {
    return (await t.pool.query("select * from private_object_cleanup_jobs where object_path=$1", [path])).rows[0];
  }
  beforeAll(async () => {
    fixture = await createPhase1Database();
    t = await import("@workspace/db");
    storage = await import("../routes/storage");
    cleanup = await import("../lib/privateObjectCleanup");
    const { default: app } = await import("../app");
    server = createServer(app).listen(0);
    await new Promise<void>(r => server.once("listening", r));
    base = `http://127.0.0.1:${(server.address() as any).port}`;
    expect((await http("/account/bootstrap", { email: "storage-health@example.invalid" })).status).toBe(200);
    expect((await http("/motorcycles", { ...catalogMotorcycle(), id: bike, currentMileage: 1000 })).status).toBe(201);
    expect((await http("/sync/mutate", {
      operationId: "storage-health-service", entityType: "maintenance-record", entityId: "storage-health-service", motorcycleId: bike,
      clearEpoch: 0, data: { completedMileage: 1000, completedAt: "2026-10-01T00:00:00Z", notes: "Service baseline" },
    })).status).toBe(200);
    const reference = "/objects/uploads/existing-receipt";
    provider.objects.set(reference, { generation: "1", body: "test", mime: "application/pdf" });
    await t.pool.query("update maintenance_records set receipt_url=$1 where id='storage-health-service'", [reference]);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date((await t.pool.query("select now() as now")).rows[0].now));
    result = await http(`/motorcycles/${bike}/health`);
    expect(result.status).toBe(200);
    inputs = structuredClone(calculator.mock.calls.at(-1)![0]);
    expect(inputs.evidence.length).toBeGreaterThan(0);
    maintenanceState = structuredClone(await loader.mock.results.at(-1)!.value);
    canonical = (await manifest()).truth;
    expect(canonical.health_snapshots).toHaveLength(1);
  });
  afterAll(async () => {
    await mkdir("../../docs/evidence", { recursive: true });
    await writeFile("../../docs/evidence/storage-health-manifests.json", JSON.stringify(evidence, null, 2));
    vi.useRealTimers(); vi.restoreAllMocks();
    if (server?.listening) await new Promise<void>(r => server.close(() => r()));
    await fixture?.destroy();
  });
  it("requests a generation/upload ticket and finalizes, then replays completion by claim ID", async () => {
    await unchanged(async () => {
      const path = await ticket();
      const done = await complete(path);
      expect(done.status).toBe(200);
      expect(done.body.status).toBe("COMPLETED");
      expect(done.body.objectPath).not.toBe(path);
      expect((await job(path)).status).toBe("PENDING");
      const row = (await t.pool.query("select * from private_upload_claims where id=$1", [done.body.claimId])).rows[0];
      expect(row.provider_generation).toBe(provider.objects.get(done.body.objectPath)!.generation);
      expect(await http("/storage/uploads/complete", { claimId: done.body.claimId })).toEqual(done);
    });
  });
  it.each(["sign", "metadata", "copy", "after-copy", "stale", "missing", "size", "mime"])("provider/finalization failure %s leaves Health unchanged and permits retry", async fault => {
    await unchanged(async () => {
      if (fault === "sign") {
        const before = (await manifest()).references.private_upload_claims;
        provider.fault = fault;
        try { expect((await http("/storage/uploads/request-url", { motorcycleId: bike, name: "x.pdf", size: 4, contentType: "application/pdf" })).status).toBe(503); }
        finally { provider.fault = ""; }
        expect((await manifest()).references.private_upload_claims).toEqual(before);
        await ticket(); return;
      }
      const path = await ticket();
      const before = (await manifest()).references.private_upload_claims;
      const count = provider.objects.size;
      if (fault === "missing") provider.objects.delete(path);
      if (fault === "size") provider.objects.get(path)!.body = "wrong";
      if (fault === "mime") provider.objects.get(path)!.mime = "text/html";
      provider.fault = fault;
      try { expect((await complete(path)).status).toBe(["size", "mime"].includes(fault) ? 409 : 503); }
      finally { provider.fault = ""; }
      expect((await manifest()).references.private_upload_claims).toEqual(before);
      if (fault === "after-copy") expect(provider.objects.size).toBe(count + 1); // real rollback cannot undo provider copy
      provider.objects.set(path, { generation: String(++provider.n), body: "test", mime: "application/pdf" });
      expect((await complete(path)).status).toBe(200);
    });
  });
  it("rejects missing/noncanonical completion without creating a claim", async () => {
    await unchanged(async () => {
      const before = (await manifest()).references;
      expect((await complete("/objects/uploads/absent")).status).toBe(409);
      expect((await complete("/objects/../outside")).status).toBe(409);
      expect((await http("/storage/uploads/complete", {})).status).toBe(400);
      expect((await manifest()).references).toEqual(before);
    });
  });
  it("staging replacement cannot replace sealed bytes; stale canonical generation is rejected", async () => {
    await unchanged(async () => {
      const path = await ticket();
      const done = await complete(path);
      expect(done.status).toBe(200);
      const sealed = provider.objects.get(done.body.objectPath)!;
      provider.objects.set(path, { generation: String(++provider.n), body: "evil", mime: "application/pdf" });
      expect(provider.objects.get(done.body.objectPath)).toEqual(sealed);
      const { ObjectStorageService } = await import("../lib/objectStorage");
      const service = new ObjectStorageService();
      expect(await (await service.stream(await service.file(done.body.objectPath, sealed.generation))).text()).toBe("test");
      provider.objects.set(done.body.objectPath, { ...sealed, generation: String(++provider.n), body: "evil" });
      await expect(service.file(done.body.objectPath, sealed.generation)).rejects.toThrow(/generation/);
    });
  });
  it("downloads referenced evidence through authenticated HTTP without recalculation", async () => {
    await unchanged(async () => {
      const response = await fetch(`${base}/api/storage/objects/uploads/existing-receipt`, { headers: fixture.auth(owner) });
      expect(response.status).toBe(200); expect(await response.text()).toBe("test");
    });
  });
  it("direct cleanup fails closed for usable claims, live references and untracked paths", async () => {
    await unchanged(async () => {
      const path = await ticket();
      await expect(storage.cleanupObject(path)).rejects.toThrow(/usable/);
      await enqueue("/objects/uploads/existing-receipt");
      await expect(storage.cleanupObject("/objects/uploads/existing-receipt")).rejects.toThrow(/referenced/);
      expect((await cleanup.reconcilePrivateObjectCleanup(t.db)).skipped).toBe(1);
      await expect(storage.cleanupObject("/objects/uploads/untracked")).rejects.toThrow(/tracked/);
      const deletes = provider.deletes;
      await storage.cleanupObject("/objects/../outside");
      expect(provider.deletes).toBe(deletes);
    });
  });
  it.each(["staging", "sealed"])("expired tracked %s deletion and already-missing deletion are idempotent", async mode => {
    await unchanged(async () => {
      let path = await ticket();
      if (mode === "sealed") {
        const done = await complete(path); expect(done.status).toBe(200); path = done.body.objectPath;
      }
      await t.pool.query("update private_upload_claims set expires_at=now()-interval '1 day' where object_path=$1", [path]);
      await storage.cleanupObject(path); expect(provider.objects.has(path)).toBe(false);
      await storage.cleanupObject(path);
    });
  });
  it("durable cleanup retries provider failure and recovers an expired worker lease", async () => {
    await unchanged(async () => {
      // Defer unrelated live-reference jobs so this batch has one eligible target.
      await t.pool.query("update private_object_cleanup_jobs set next_retry_at=now()+interval '1 day' where owner_scope=$1", [owner]);
      const path = "/objects/uploads/worker-retry";
      provider.objects.set(path, { generation: "1", body: "test", mime: "application/pdf" });
      await enqueue(path);
      provider.fault = "delete";
      try { expect((await cleanup.reconcilePrivateObjectCleanup(t.db)).failed).toBe(1); }
      finally { provider.fault = ""; }
      expect(await job(path)).toMatchObject({ status: "PENDING", attempts: 1, last_error: "DELETE_FAILED" });
      await t.pool.query("update private_object_cleanup_jobs set status='PROCESSING',lease_token='expired-test-lease',lease_until=now()-interval '1 minute' where object_path=$1", [path]);
      expect((await cleanup.reconcilePrivateObjectCleanup(t.db)).completed).toBe(1);
      expect(await job(path)).toMatchObject({ status: "COMPLETED", attempts: 2 });
      expect(provider.objects.has(path)).toBe(false);
      expect((await cleanup.reconcilePrivateObjectCleanup(t.db)).completed).toBe(0);
    });
  });
  it("cleanup preserves live evidence and records terminal exhaustion without deleting", async () => {
    await unchanged(async () => {
      const path = "/objects/uploads/existing-receipt";
      await t.pool.query("update private_object_cleanup_jobs set next_retry_at=now()-interval '1 minute',attempts=4 where object_path=$1", [path]);
      expect((await cleanup.reconcilePrivateObjectCleanup(t.db)).terminal).toBe(1);
      expect(await job(path)).toMatchObject({ status: "TERMINAL", last_error: "LIVE_REFERENCE" });
      expect(provider.objects.has(path)).toBe(true);
    });
  });
  it.each(["INSERT", "UPDATE"])("DB %s failure rolls back claims/cleanup after provider work without changing Health", async event => {
    await unchanged(async () => {
      const path = event === "UPDATE" ? await ticket() : null;
      const before = (await manifest()).references;
      await t.pool.query(`create function test_storage_claim_failure() returns trigger language plpgsql as
        $$ begin raise exception 'injected storage claim failure'; end $$`);
      await t.pool.query(`create trigger test_storage_claim_failure before ${event} on private_upload_claims
        for each row execute function test_storage_claim_failure()`);
      try {
        const failed = path ? await complete(path) : await http("/storage/uploads/request-url", {
          motorcycleId: bike, name: "x.pdf", size: 4, contentType: "application/pdf",
        });
        expect(failed.status).toBe(503);
        expect((await manifest()).references).toEqual(before);
      } finally {
        await t.pool.query("drop trigger test_storage_claim_failure on private_upload_claims");
        await t.pool.query("drop function test_storage_claim_failure()");
      }
      if (path) expect((await complete(path)).status).toBe(200);
      else await ticket();
    });
  });
  it("AI media cleanup retries real tracked deletion and records missing-object terminal failure", async () => {
    await unchanged(async () => {
      const path = await ticket();
      await t.pool.query("update private_upload_claims set expires_at=now()-interval '1 day' where object_path=$1", [path]);
      await t.pool.query(`insert into ai_media_requests(id,user_id,motorcycle_id,request_id,media_type,object_path,status,cleanup_status)
        values ('storage-media-clean',$1,$2,'storage-media-clean','IMAGE',$3,'FAILED','SCHEDULED')`, [owner, bike, path]);
      const { reconcileAiMediaCleanup } = await import("../lib/aiMediaCleanup");
      provider.fault = "delete";
      try { expect((await reconcileAiMediaCleanup(t)).failed).toBe(1); }
      finally { provider.fault = ""; }
      let row = (await t.pool.query("select * from ai_media_requests where id='storage-media-clean'")).rows[0];
      expect(row).toMatchObject({ cleanup_status: "SCHEDULED", cleanup_attempts: 1 });
      await t.pool.query("update ai_media_requests set cleanup_next_at=null where id='storage-media-clean'");
      expect((await reconcileAiMediaCleanup(t)).completed).toBe(1);
      expect(provider.objects.has(path)).toBe(false);
      expect((await reconcileAiMediaCleanup(t)).completed).toBe(0);
      await t.pool.query(`insert into ai_media_requests(id,user_id,motorcycle_id,request_id,media_type,status,cleanup_status,cleanup_attempts)
        values ('storage-media-missing',$1,$2,'storage-media-missing','IMAGE','FAILED','SCHEDULED',4)`, [owner, bike]);
      expect((await reconcileAiMediaCleanup(t)).failed).toBe(1);
      row = (await t.pool.query("select * from ai_media_requests where id='storage-media-missing'")).rows[0];
      expect(row).toMatchObject({ cleanup_status: "FAILED", cleanup_attempts: 5 });
    });
  });
  it("deduplicates cleanup scheduling, ignores invalid paths and records provider retry exhaustion", async () => {
    await unchanged(async () => {
      const path = "/objects/uploads/terminal-delete";
      await enqueue(path);
      await enqueue(path);
      await enqueue("/objects/../outside");
      expect((await t.pool.query("select id from private_object_cleanup_jobs where object_path=$1", [path])).rows).toHaveLength(1);
      expect(await job("/objects/../outside")).toBeUndefined();
      await t.pool.query("update private_object_cleanup_jobs set attempts=4 where object_path=$1", [path]);
      provider.fault = "delete";
      try { expect((await cleanup.reconcilePrivateObjectCleanup(t.db)).terminal).toBe(1); }
      finally { provider.fault = ""; }
      expect(await job(path)).toMatchObject({ status: "TERMINAL", attempts: 5, last_error: "DELETE_FAILED" });
    });
  });
  it("characterizes photo-reference revision/fingerprint changes while preserving Health evidence and historical rows", async () => {
    // This is a storage-reference domain operation, not a byte-storage primitive.
    // Explicit motorcycle revision changes are retained, never normalized away.
    for (const action of ["attach", "replace", "remove"]) {
      let claim: any;
      if (action !== "remove") {
        const request = await http("/storage/uploads/request-url", {
          motorcycleId: bike, name: "photo.png", size: 4, contentType: "image/png",
        });
        expect(request.status).toBe(200);
        provider.objects.set(request.body.objectPath, { generation: String(++provider.n), body: "test", mime: "image/png" });
        claim = await complete(request.body.objectPath);
        expect(claim.status).toBe(200);
      }
      const before = await manifest();
      const currentBike = before.truth.motorcycles[0];
      const count = calculator.mock.calls.length;
      const response = await fetch(`${base}/api/motorcycles/${bike}/photo`, {
        method: action === "remove" ? "DELETE" : "POST",
        headers: { ...fixture.auth(owner), "content-type": "application/json" },
        body: JSON.stringify({ operationId: `storage-photo-${action}`, expectedRevision: currentBike.revision,
          ...(claim ? { claimId: claim.body.claimId } : {}) }),
      });
      expect(response.status).toBe(action === "remove" ? 200 : 201);
      expect(calculator.mock.calls.length).toBe(count);
      const afterOperation = await manifest();
      expect(afterOperation.truth.motorcycles[0]).toEqual({
        ...currentBike, revision: currentBike.revision + 1,
        updated_at: new Date(), image_url: action === "remove" ? null : claim.body.objectPath,
      });
      for (const key of Object.keys(before.truth).filter(k => k !== "motorcycles")) {
        expect(afterOperation.truth[key]).toEqual(before.truth[key]);
      }
      expect(await http(`/motorcycles/${bike}/health`)).toEqual(result);
      expect(calculator.mock.calls.at(-1)![0]).toEqual(inputs);
      const afterHealth = await manifest();
      expect(afterHealth.truth.health_snapshots).toHaveLength(before.truth.health_snapshots.length + 1);
      for (const row of before.truth.health_snapshots) {
        expect(afterHealth.truth.health_snapshots.find((r: any) => r.id === row.id)).toEqual(row);
      }
      for (const row of before.truth.categories) {
        expect(afterHealth.truth.categories.find((r: any) => r.id === row.id)).toEqual(row);
      }
      expect(new Set(afterHealth.truth.health_snapshots.map((r: any) => r.input_fingerprint)).size).toBe(afterHealth.truth.health_snapshots.length);
      expect(afterHealth.truth.motorcycle_ownerships).toEqual(before.truth.motorcycle_ownerships);
      expect(afterHealth.truth.maintenance_records).toEqual(before.truth.maintenance_records);
      evidence.push({ test: `${expect.getState().currentTestName}: ${action}`, before, afterOperation, afterHealth,
        expectedRevisionDelta: 1, calculatorInputBefore: inputs, calculatorInputAfter: calculator.mock.calls.at(-1)![0],
        responseBefore: result, responseAfter: await http(`/motorcycles/${bike}/health`) });
    }
  });
});