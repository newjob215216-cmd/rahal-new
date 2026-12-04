import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, expect, it } from "vitest";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { createManifestReadContext, loadCanonicalHealthInputManifest } from "../lib/canonicalHealthInputLoader";
import { loadMileageEvidence } from "../lib/mileageEvidenceProjection";
import { executeResearch, lockResearchProtocol, verifyResearchLock } from "../lib/healthResearchGovernance";
import { researchFixture } from "./healthResearchFixtures";
let fixture: Awaited<ReturnType<typeof createPhase1Database>>, server: Server;
let sql: (text: string, values?: unknown[]) => Promise<any[]>;
let call: (method: string, path: string, body?: unknown, user?: string) => Promise<{ status: number; body: any }>;
const owner = "d08-owner", other = "d08-other", bike = "d08-bike";
const context = () => createManifestReadContext({ purpose: "internal_boundary", implementation: "d08-research", version: "1" }, new Date());
beforeAll(async () => {
  fixture = await createPhase1Database();
  const { pool } = await import("@workspace/db"); sql = async (text, values) => (await pool.query(text, values)).rows;
  const { default: app } = await import("../app");
  server = createServer(app).listen(0); await new Promise<void>(done => server.once("listening", done));
  const port = (server.address() as { port: number }).port;
  call = async (method, path, body, user = owner) => {
    const r = await fetch(`http://127.0.0.1:${port}/api${path}`, { method,
      headers: { ...fixture.auth(user), "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  for (const user of [owner, other]) expect((await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user)).status).toBe(200);
  expect((await call("POST", "/motorcycles", catalogMotorcycle({ id: bike, currentMileage: 10000 }))).status).toBe(201);
}, 120000);
afterAll(async () => {
  if (server?.listening) await new Promise<void>((resolve, reject) => server.close(e => e ? reject(e) : resolve()));
  if (fixture) await fixture.destroy();
});
async function entry() {
  const { db } = await import("@workspace/db");
  const input = await loadCanonicalHealthInputManifest(db, owner, bike, context());
  expect(input).not.toBeNull(); const f = researchFixture();
  f.input = input!; f.request.manifestHash = input!.hash;
  f.request.pins.evaluatedAt = input!.manifest.effectiveAt.state === "present" ? input!.manifest.effectiveAt.value : "";
  f.request.rows = []; return f;
}
it("authorized SQL manifest executes research only; no writes or synthetic reference substitution", async () => {
  expect((await call("GET", `/motorcycles/${bike}/health`)).status).toBe(200);
  const f = await entry(), before = await sql("select * from motorcycles where id=$1", [bike]);
  const protectedBefore = {
    snapshots: await sql("select * from health_snapshots order by id"),
    categories: await sql("select * from health_category_results order by id"),
    history: await sql("select * from motorcycle_history_events where motorcycle_id=$1 order by id", [bike]),
  };
  expect(protectedBefore.snapshots.length).toBeGreaterThan(0);
  expect(protectedBefore.categories.length).toBeGreaterThan(0);
  const r = executeResearch(f);
  expect(r.physicalValue).toBeNull(); expect(r.gate.referenceAuthority).toBe("REFERENCE_AUTHORITY_NOT_ESTABLISHED");
  expect(r.referenceAssessments).toEqual([]);
  expect(await sql("select * from motorcycles where id=$1", [bike])).toEqual(before);
  expect({
    snapshots: await sql("select * from health_snapshots order by id"),
    categories: await sql("select * from health_category_results order by id"),
    history: await sql("select * from motorcycle_history_events where motorcycle_id=$1 order by id", [bike]),
  }).toEqual(protectedBefore);
});
it("ownership authorization remains upstream; other account and forged context cannot load inputs", async () => {
  const { db } = await import("@workspace/db");
  expect(await loadCanonicalHealthInputManifest(db, other, bike, context())).toBeNull();
  await expect(loadCanonicalHealthInputManifest(db, owner, bike, { ...context() })).rejects.toThrow("Trusted server manifest context required");
  expect((await call("GET", `/motorcycles/${bike}/health`, undefined, other)).status).toBe(404);
});
it("future maintenance in real PostgreSQL is not admitted to historical prediction", async () => {
  const f = await entry();
  await sql("insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at) values('d08-future',$1,10001,'2099-01-01')", [bike]);
  const current = await entry(), r = executeResearch(current);
  expect(r.status).toBe("LEAKAGE_DETECTED"); expect(r.reasons).toContain("FUTURE_MANIFEST_EVIDENCE");
  expect(f.input.hash).not.toBe(current.input.hash);
  const lock = lockResearchProtocol(f);
  expect(() => verifyResearchLock(lock, current)).toThrow("D08_POSTHOC_CHANGE_REJECTED");
});
it("actual START STOP SAVE and D07 projection retain mileage semantics and precise timestamps", async () => {
  const at = new Date().toISOString(), ride = "d08-ride";
  for (const [command, extra] of [["START", { motorcycleId: bike, startedAt: at }],
    ["STOP", { distanceKm: 2, durationSeconds: 30 }], ["SAVE", {}]] as const) {
    expect((await call("POST", "/ride/state", { clientRideId: ride, command, operationId: `${ride}-${command}`,
      recordedAt: new Date().toISOString(), ...extra })).status).toBe(200);
  }
  const { db } = await import("@workspace/db");
  const mileage = await loadMileageEvidence(db, owner, bike, context());
  expect(mileage!.assessment.authenticatedOdometerTruth).toBe("NOT_ESTABLISHED");
  expect(mileage!.assessment.provenance.some(p => p.rideId === ride && p.semantic === "ride_distance")).toBe(true);
  const before = await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike]);
  executeResearch(await entry());
  expect(await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike])).toEqual(before);
  const time = await sql("select started_at from ride_sessions where client_ride_id=$1", [ride]);
  expect(new Date(time[0].started_at).toISOString()).toBe(at);
});
it("no new production V2 research endpoint exists", async () => {
  expect((await call("GET", "/health-v2/research")).status).toBe(404);
});
