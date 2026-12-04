import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import * as health from "../lib/healthEngine";

let fixture: Awaited<ReturnType<typeof createPhase1Database>>, server: Server;
let t: typeof import("@workspace/db"), base: string;
const bike = "photo-causal-bike", owner = "photo-causal-owner";
const calc = vi.spyOn(health, "calculateHealth");
const observations: any[] = [];
let sequence = 0;
let lastPhotoCommand: any;
async function call(path: string, method = "GET", body?: any) {
  const r = await fetch(`${base}/api${path}`, { method, headers: { ...fixture.auth(owner), "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  return { status: r.status, body: text ? JSON.parse(text) : null };
}
async function rows(table: string) {
  return (await t.pool.query(`select * from ${table} where ${table === "motorcycles" ? "id" : "motorcycle_id"}=$1 order by id`, [bike])).rows;
}
async function capture() {
  const response = await call(`/motorcycles/${bike}/health`);
  expect(response.status).toBe(200);
  const data: any = {};
  for (const table of ["motorcycles", "motorcycle_ownerships", "maintenance_records", "maintenance_schedules", "motorcycle_history_events", "health_snapshots", "motorcycle_assets", "motorcycle_profile_change_events", "private_upload_claims"]) data[table] = await rows(table);
  data.categories = (await t.pool.query("select * from health_category_results where snapshot_id in (select id from health_snapshots where motorcycle_id=$1) order by id", [bike])).rows;
  return { data, response, input: structuredClone(calc.mock.calls.at(-1)![0]) };
}
async function observe(name: string, operation: () => Promise<void>, sameInput: boolean, fingerprintChanged: boolean) {
  const before = await capture();
  const calls = calc.mock.calls.length;
  await operation();
  const during = calc.mock.calls.length - calls;
  const after = await capture();
  const newSnapshots = after.data.health_snapshots.filter((r: any) => !before.data.health_snapshots.some((b: any) => b.id === r.id));
  expect(during).toBe(0);
  expect(JSON.stringify(after.input) === JSON.stringify(before.input)).toBe(sameInput);
  expect(newSnapshots.length).toBe(fingerprintChanged ? 1 : 0);
  if (sameInput) expect(after.response).toEqual(before.response);
  for (const row of before.data.health_snapshots) expect(after.data.health_snapshots.find((r: any) => r.id === row.id)).toEqual(row);
  for (const row of before.data.categories) expect(after.data.categories.find((r: any) => r.id === row.id)).toEqual(row);
  observations.push({ name, before, after, calculatorCallsDuringOperation: during, calculatorCallsForAfterRead: calc.mock.calls.length - calls,
    newSnapshots, sameInput, sameResult: JSON.stringify(after.response) === JSON.stringify(before.response) });
  return { before, after };
}
async function photo(path: string) {
  const id = `photo-claim-${++sequence}`;
  await t.db.insert(t.uploadClaimsTable).values({ id, ownerId: owner, motorcycleId: bike, objectPath: path,
    mimeType: "image/png", declaredName: "equivalent.png", declaredSize: 4, actualSize: 4, detectedMimeType: "image/png",
    status: "COMPLETED", completedAt: new Date(), expiresAt: new Date(Date.now() + 900000), providerGeneration: "1",
    checksum: createHash("sha256").update("test").digest("hex") });
  const revision = (await rows("motorcycles"))[0].revision;
  lastPhotoCommand = { claimId: id, expectedRevision: revision, operationId: id };
  expect((await call(`/motorcycles/${bike}/photo`, "POST", lastPhotoCommand)).status).toBe(201);
}
beforeAll(async () => {
  fixture = await createPhase1Database(); t = await import("@workspace/db");
  const { default: app } = await import("../app");
  server = createServer(app).listen(0); await new Promise<void>(r => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
  expect((await call("/account/bootstrap", "POST", { email: "photo-causal@example.invalid" })).status).toBe(200);
  expect((await call("/motorcycles", "POST", { ...catalogMotorcycle(), id: bike, currentMileage: 1000 })).status).toBe(201);
  vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date());
});
afterAll(async () => {
  await mkdir("../../docs/evidence", { recursive: true });
  await writeFile("../../docs/evidence/photo-health-causal-manifests.json", JSON.stringify(observations, null, 2));
  vi.useRealTimers(); vi.restoreAllMocks();
  if (server?.listening) await new Promise<void>(r => server.close(() => r()));
  await fixture?.destroy();
});
it("no mutation: identical inputs and fingerprint converge", async () => {
  await observe("no change", async () => {}, true, false);
});
it("A: photo attach, equivalent reference replacement, removal and restoration preserve inputs but not identity", async () => {
  const path = "/objects/uploads/causal-equivalent";
  await observe("A attach", () => photo(path), true, true);
  const originalCommand = { ...lastPhotoCommand };
  await observe("A exact command replay", async () => {
    expect((await call(`/motorcycles/${bike}/photo`, "POST", originalCommand)).status).toBe(201);
  }, true, false);
  await observe("A same reference new command rejected", async () => {
    expect((await call(`/motorcycles/${bike}/photo`, "POST", { ...originalCommand,
      expectedRevision: (await rows("motorcycles"))[0].revision, operationId: "equivalent-reuse" })).status).toBe(409);
  }, true, false);
  await observe("A equivalent content new canonical reference", () => photo(`${path}-copy`), true, true);
  await observe("A remove", async () => {
    expect((await call(`/motorcycles/${bike}/photo`, "DELETE", { operationId: "causal-remove", expectedRevision: (await rows("motorcycles"))[0].revision })).status).toBe(200);
  }, true, true);
  await observe("A restore consumed original reference rejected", async () => {
    expect((await call(`/motorcycles/${bike}/photo`, "POST", { ...originalCommand,
      expectedRevision: (await rows("motorcycles"))[0].revision, operationId: "restore-original" })).status).toBe(409);
  }, true, false);
  await observe("A restore equivalent content with fresh canonical claim", () => photo(`${path}-restored`), true, true);
});
it("C: maintenance service creation changes genuine evidence and result", async () => {
  const { before, after } = await observe("C maintenance", async () => {
    expect((await call("/sync/mutate", "POST", { operationId: "causal-service", entityType: "maintenance-record",
      entityId: "causal-service", motorcycleId: bike, clearEpoch: 0,
      data: { completedMileage: 1000, completedAt: new Date().toISOString(), notes: "Recorded service" } })).status).toBe(200);
  }, false, true);
  expect(after.response).not.toEqual(before.response);
});
it("B: isolated saved verification evidence changes without a generic revision change", async () => {
  const { before, after } = await observe("B provenance-only DB control", async () => {
    await t.pool.query("update maintenance_records set verification='DOCUMENT_VERIFIED' where id='causal-service'");
  }, false, true);
  expect(after.data.motorcycles).toEqual(before.data.motorcycles);
  expect(after.response).not.toEqual(before.response);
});
it("D: isolated canonical mileage changes real inputs independently of generic revision", async () => {
  await observe("D mileage-only DB control", async () => {
    await t.pool.query("update motorcycles set current_mileage=12000 where id=$1", [bike]);
  }, false, true);
});
it("A positive-evidence control: photo replacement preserves nonempty verified Health evidence and result", async () => {
  const { before } = await observe("A photo with saved verified evidence", () => photo("/objects/uploads/causal-evidence-photo"), true, true);
  expect(before.input.evidence.some((e: any) => e.provenance === "DOCUMENT_VERIFIED")).toBe(true);
});
it("E: isolated current epoch boundary changes snapshot identity without changing calculator evidence", async () => {
  await observe("E epoch-only DB control", async () => {
    // Controlled DB fixture transition, not advertised as the transfer API.
    await t.db.transaction(async tx => {
      const { sql } = await import("drizzle-orm");
      await tx.execute(sql`update motorcycle_ownerships set status='HISTORICAL',ended_at=${new Date().toISOString()}::timestamptz where motorcycle_id=${bike} and status='CURRENT'`);
      await tx.insert(t.motorcycleOwnershipsTable).values({ id: "causal-next-epoch", motorcycleId: bike, ownerId: owner, status: "CURRENT", startedAt: new Date() });
    });
  }, true, true);
});
it("F: nickname-only profile change changes generic revision and fingerprint, not calculator inputs", async () => {
  await observe("F nickname", async () => {
    expect((await call(`/motorcycles/${bike}`, "PATCH", { nickname: "Cosmetic name", expectedRevision: (await rows("motorcycles"))[0].revision })).status).toBe(200);
  }, true, true);
});
it("counterfactual DB control: image reference alone without revision leaves snapshot identity stable", async () => {
  await observe("control image-only without revision", async () => {
    await t.pool.query("update motorcycles set image_url='/objects/uploads/counterfactual-image' where id=$1", [bike]);
  }, true, false);
});
it("counterfactual DB control: revision alone without photo/input changes creates another identity", async () => {
  await observe("control revision-only", async () => {
    await t.pool.query("update motorcycles set revision=revision+1 where id=$1", [bike]);
  }, true, true);
});