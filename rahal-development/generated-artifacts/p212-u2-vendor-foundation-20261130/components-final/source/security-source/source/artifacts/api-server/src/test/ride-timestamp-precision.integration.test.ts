import { createServer, type Server } from "node:http";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { appendHistoryOperation, readHistoryOutbox } from "@workspace/history-sync";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { createManifestReadContext } from "../lib/canonicalHealthInputLoader";
import { loadMileageEvidence } from "../lib/mileageEvidenceProjection";
import { instant } from "../lib/canonicalHealthInputManifest";

let fixture: Awaited<ReturnType<typeof createPhase1Database>>, server: Server;
let sql: (text: string, values?: unknown[]) => Promise<any[]>;
let call: (method: string, path: string, body?: unknown, user?: string) => Promise<{ status: number; body: any }>;
const owner = "precision-owner", recipient = "precision-recipient";
const context = () => createManifestReadContext({ purpose: "internal_boundary", implementation: "d071", version: "1" }, new Date("2026-10-02T23:00:00Z"));
const command = (id: string, command: string, extra: Record<string, unknown> = {}) => ({
  clientRideId: id, command, operationId: `${id}-${command}`, recordedAt: new Date().toISOString(), ...extra,
});
beforeAll(async () => {
  fixture = await createPhase1Database();
  const { pool } = await import("@workspace/db"); sql = async (text, values) => (await pool.query(text, values)).rows;
  const { default: app } = await import("../app");
  server = createServer(app).listen(0); await new Promise<void>((done) => server.once("listening", done));
  const port = (server.address() as { port: number }).port;
  call = async (method, path, body, user = owner) => {
    const r = await fetch(`http://127.0.0.1:${port}/api${path}`, { method,
      headers: { ...fixture.auth(user), "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  for (const user of [owner, recipient])
    expect((await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user)).status).toBe(200);
}, 120000);
beforeEach(() => {
  // Only the wall clock is controlled; HTTP, PostgreSQL and timers remain real.
  vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-10-01T10:02:00.123Z"));
});
afterEach(() => vi.useRealTimers());
afterAll(async () => {
  if (server?.listening) await new Promise<void>((done) => server.close(() => done()));
  await fixture?.destroy();
});
async function bike(id: string, epoch = "2026-10-01T10:00:00.012Z") {
  const created = await call("POST", "/motorcycles", catalogMotorcycle({ id, currentMileage: 10000 }));
  expect(created.status, JSON.stringify(created.body)).toBe(201);
  // Establish an exact adversarial epoch in the disposable fixture only.
  await sql("update motorcycle_ownerships set started_at=$2 where motorcycle_id=$1 and status='CURRENT'", [id, epoch]);
  return id;
}
async function save(id: string, motorcycleId: string, startedAt?: string, user = owner) {
  const start = await call("POST", "/ride/state", command(id, "START", {
    motorcycleId, ...(startedAt === undefined ? {} : { startedAt }),
  }), user);
  expect(start.status, JSON.stringify(start.body)).toBe(200);
  expect((await call("POST", "/ride/state", command(id, "STOP"), user)).status).toBe(200);
  const request = command(id, "SAVE");
  const saved = await call("POST", "/ride/state", request, user);
  expect(saved.status, JSON.stringify(saved.body)).toBe(200);
  return { start, saved, request };
}
for (const [name, epoch, start, included] of [
  ["A .012 epoch / .013 START", "00.012000", "00.013000", true],
  ["B .999 epoch / next second", "00.999000", "01.000000", true],
  ["C exact epoch start", "00.012000", "00.012000", true],
  ["D one microsecond before", "00.012000", "00.011999", false],
  ["E one microsecond after", "00.012000", "00.012001", true],
] as const) {
  it(`${name}: exact SQL ownership boundary, no tolerance`, async () => {
    const key = name[0], id = `precision-${key}`, at = `2026-10-01T10:00:${start}Z`;
    await bike(id, `2026-10-01T10:00:${epoch}Z`);
    const { start: response, saved } = await save(id, id, at);
    expect(instant(response.body.session.startedAt)).toBe(at);
    expect(instant(saved.body.officialRide.startedAt)).toBe(at);
    const stored = (await sql("select started_at::text from rides where id=$1", [id]))[0];
    expect(instant(stored.started_at)).toBe(at);
    const { db } = await import("@workspace/db");
    const view = await loadMileageEvidence(db, owner, id, context());
    const row = view!.assessment.provenance.find((s) => s.rideId === id);
    expect(!!row).toBe(included);
    if (row) expect(row.eventAt).toBe(at);
    expect((await sql("select current_mileage::text from motorcycles where id=$1", [id]))[0].current_mileage).toBe("10000.000");
    // B is later than .999, NOT a new ownership epoch merely because seconds
    // ticked. Only an actual transfer closes/replaces an ownership interval.
  });
}
it("F omitted START: .013 survives START → SAVE → DB → canonical/D06/D07", async () => {
  const id = await bike("precision-default");
  vi.setSystemTime(new Date("2026-10-01T10:00:00.013Z"));
  const { start, saved } = await save(id, id);
  expect(start.body.session.startedAt).toBe("2026-10-01T10:00:00.013Z");
  expect(saved.body.officialRide.startedAt).toBe(start.body.session.startedAt);
  const { db } = await import("@workspace/db");
  const view = await loadMileageEvidence(db, owner, id, context());
  expect(view!.assessment.provenance.find((p) => p.rideId === id)!.eventAt).toBe("2026-10-01T10:00:00.013000Z");
  expect(view!.usage).not.toBeNull();
});
it("G persisted shared outbox + production mobile serializer + real sync preserve microseconds and receipt replay", async () => {
  const motorcycleId = await bike("precision-offline"), id = "offline-micro";
  const storage = new Map<string, string>();
  const store = { getItem: async (k: string) => storage.get(k) ?? null, setItem: async (k: string, v: string) => { storage.set(k, v); } };
  const at = "2026-10-01T10:00:00.012001Z";
  await appendHistoryOperation(store, owner, { kind: "ride", id, value: {
    id, motorcycleId, startedAt: at, endedAt: "2026-10-01T10:00:01.012999Z", distanceKm: 0, durationSeconds: 1, route: [],
  } });
  const operation = (await readHistoryOutbox(store, owner))[0];
  expect((operation.value as any).startedAt).toBe(at);
  const bundle = await build({ entryPoints: [resolve("../rahal/lib/rideOutbox.ts")], bundle: true,
    write: false, platform: "node", format: "cjs" });
  const module = { exports: {} as any };
  new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), module, module.exports);
  const request = JSON.parse(module.exports.serializeRideOperation(operation).options.body);
  expect(request.data.startedAt).toBe(at);
  const first = await call("POST", "/sync/mutate", request);
  expect(first.status, JSON.stringify(first.body)).toBe(200);
  const receipt = await sql("select request_hash,response from sync_operations where owner_id=$1 and operation_id=$2", [owner, operation.operationId]);
  expect((await call("POST", "/sync/mutate", request)).body).toEqual(first.body);
  expect(await sql("select request_hash,response from sync_operations where owner_id=$1 and operation_id=$2", [owner, operation.operationId])).toEqual(receipt);
  expect(instant((await sql("select started_at::text from rides where id=$1", [id]))[0].started_at)).toBe(at);
  // Same stable clientRequestId under a new transport entity/operation: exercise
  // the existing semantic duplicate guard, not an update requiring a revision.
  const duplicate = await call("POST", "/sync/mutate", {
    ...request, entityId: "offline-micro-transport-retry", operationId: "offline-micro-second-operation",
  });
  expect(duplicate.status, JSON.stringify(duplicate.body)).toBe(200);
  expect(duplicate.body.entity.id).toBe(id);
  expect((await sql("select count(*)::int n from rides where motorcycle_id=$1", [motorcycleId]))[0].n).toBe(1);
});
it("H START and SAVE receipt replay preserve exact event time, request hash and stored response", async () => {
  const id = await bike("precision-receipt"), at = "2026-10-01T10:00:00.012001Z";
  const request = command(id, "START", { motorcycleId: id, startedAt: at });
  const first = await call("POST", "/ride/state", request);
  expect(first.status).toBe(200); expect(first.body.session.startedAt).toBe(at);
  const receipt = await sql("select request_hash,response from sync_operations where operation_id=$1", [request.operationId]);
  expect((await call("POST", "/ride/state", request)).body).toEqual(first.body);
  expect(await sql("select request_hash,response from sync_operations where operation_id=$1", [request.operationId])).toEqual(receipt);
  expect((await call("POST", "/ride/state", { ...request, startedAt: "2026-10-01T10:00:00.012002Z" })).status).toBe(409);
  expect((await call("POST", "/ride/state", command(id, "STOP"))).status).toBe(200);
  const saveRequest = command(id, "SAVE"), saved = await call("POST", "/ride/state", saveRequest);
  expect(saved.status).toBe(200); expect(saved.body.officialRide.startedAt).toBe(at);
  expect((await call("POST", "/ride/state", saveRequest)).body).toEqual(saved.body);
});
it("I active ride retains exact start until transfer applies existing private-session removal", async () => {
  // Transfer expiry is constrained against DB receipt time, so do not freeze its
  // application clock earlier than PostgreSQL's real clock.
  vi.useRealTimers();
  const id = await bike("precision-transfer"), at = "2026-10-01T10:00:00.012001Z";
  expect((await call("POST", "/ride/state", command(id, "START", { motorcycleId: id, startedAt: at }))).status).toBe(200);
  expect(instant((await sql("select started_at::text from ride_sessions where client_ride_id=$1", [id]))[0].started_at)).toBe(at);
  const issued = await call("POST", `/motorcycles/${id}/transfer-credentials`, { operationId: "precision-transfer-issue", expiresInMinutes: 30 });
  expect(issued.status).toBe(201);
  expect((await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, {
    credential: issued.body.credential, operationId: "precision-transfer-confirm",
  }, recipient)).status).toBe(200);
  expect(await sql("select started_at::text from ride_sessions where client_ride_id=$1", [id])).toEqual([]);
});
it("J previous owner cannot STOP/SAVE or load after transfer", async () => {
  const { db } = await import("@workspace/db"), id = "precision-transfer";
  for (const action of ["STOP", "SAVE"])
    expect((await call("POST", "/ride/state", command(id, action))).status).toBe(404);
  expect(await loadMileageEvidence(db, owner, id, context())).toBeNull();
});
it("K current owner retains access; exact new-epoch ride is included, old active ride is not", async () => {
  const { db } = await import("@workspace/db"), motorcycleId = "precision-transfer";
  const epoch = instant((await sql("select started_at::text from motorcycle_ownerships where motorcycle_id=$1 and status='CURRENT'", [motorcycleId]))[0].started_at);
  vi.setSystemTime(new Date(Date.parse(epoch) + 1000));
  await save("precision-new-owner", motorcycleId, epoch, recipient);
  const view = await loadMileageEvidence(db, recipient, motorcycleId, context());
  expect(view!.assessment.provenance.some((s) => s.rideId === "precision-new-owner")).toBe(true);
  expect(view!.assessment.provenance.some((s) => s.rideId === motorcycleId)).toBe(false);
});
it("L future-time protection remains exact in START and D07", async () => {
  const id = await bike("precision-future");
  const denied = await call("POST", "/ride/state", command(id, "START", { motorcycleId: id, startedAt: "2026-10-01T10:07:00.123001Z" }));
  expect(denied.status).toBe(400);
  expect(denied.body.error).toContain("offline replay window");
  await save(id, id, "2026-10-01T10:00:00.012001Z");
  const { db } = await import("@workspace/db");
  const view = await loadMileageEvidence(db, owner, id,
    createManifestReadContext({ purpose: "internal_boundary", implementation: "d071", version: "1" }, new Date("2026-10-01T10:00:00.012Z")));
  const row = view!.assessment.provenance.find((s) => s.rideId === id)!;
  expect(row.reasons).toContain("FUTURE_TIME"); expect(row.metadataEligible).toBe(false);
});
it("M invalid/too-old START and unsupported precision do not broaden ingress", async () => {
  const id = await bike("precision-invalid");
  for (const [i, startedAt] of ["bad", "2020-01-01T00:00:00Z", "2026-10-01T10:00:00.0120001Z"].entries()) {
    expect((await call("POST", "/ride/state", command(`${id}-${i}`, "START", { motorcycleId: id, startedAt }))).status).toBe(400);
  }
  expect((await sql("select count(*)::int n from ride_sessions where motorcycle_id=$1", [id]))[0].n).toBe(0);
});

it("microsecond event codecs retain discard audit precision and exact saved-ride deletion ordering", async () => {
  const motorcycleId = await bike("precision-trash"), id = "precision-discard", at = "2026-10-01T10:00:00.012001Z";
  expect((await call("POST", "/ride/state", command(id, "START", { motorcycleId, startedAt: at }))).status).toBe(200);
  expect((await call("POST", "/ride/state", command(id, "STOP"))).status).toBe(200);
  expect((await call("POST", "/ride/state", command(id, "DISCARD"))).status).toBe(200);
  vi.setSystemTime(new Date("2026-10-01T10:02:11.123Z"));
  const { reconcileExpiredRideDiscards } = await import("../routes/ride");
  expect(await reconcileExpiredRideDiscards()).toBe(1);
  expect(instant((await sql("select started_at::text from ride_attempt_audit where client_ride_id=$1", [id]))[0].started_at)).toBe(at);
  expect((await call("POST", "/ride/state", command("precision-delete", "START", { motorcycleId, startedAt: at }))).status).toBe(200);
  expect((await call("POST", "/ride/state", command("precision-delete", "STOP"))).status).toBe(200);
  const reversed = await call("POST", "/ride/state", command("precision-delete", "SAVE", {
    ride: { endedAt: "2026-10-01T10:00:00.012000Z" },
  }));
  expect(reversed.status).toBe(400); expect(reversed.body.error).toBe("endedAt must not be before startedAt");
  const saved = await call("POST", "/ride/state", command("precision-delete", "SAVE", {
    ride: { endedAt: "2026-10-01T10:02:11.123001Z" },
  }));
  expect(saved.status).toBe(200);
  expect(saved.body.officialRide.endedAt).toBe("2026-10-01T10:02:11.123001Z");
  const premature = await call("POST", "/ride/state", command("precision-delete", "DELETE_SAVED", {
    recordedAt: "2026-10-01T10:02:11.123Z",
  }));
  expect(premature.status).toBe(409); expect(premature.body.code).toBe("INVALID_RIDE_TIMESTAMP");
  expect((await sql("select deleted_at from rides where id='precision-delete'"))[0].deleted_at).toBeNull();
});

for (const [name, site, replacement, id, shouldInclude] of [
  ["second_level_comparison", "r.started_at>=o.started_at", "date_trunc('second',r.started_at)>=date_trunc('second',o.started_at)", "precision-D", false],
  ["arbitrary_tolerance", "r.started_at>=o.started_at", "r.started_at>=o.started_at-interval '1 millisecond'", "precision-D", false],
  ["created_at_substitution", "eventAt: instant(row.started_at)", "eventAt: instant(row.created_at)", "precision-E", true],
] as const) {
  it(`kills actual isolated SQL/projection source mutation: ${name}`, async () => {
    const { db } = await import("@workspace/db");
    const originalPath = resolve("src/lib/mileageEvidenceProjection.ts"), original = readFileSync(originalPath, "utf8");
    const probe = async (load: typeof loadMileageEvidence, ctx: typeof createManifestReadContext) => {
      const result = await load(db, owner, id, ctx({ purpose: "internal_boundary", implementation: "d071", version: "1" }, new Date("2026-10-02T23:00:00Z")));
      const row = result!.assessment.provenance.find((s) => s.rideId === id);
      return shouldInclude ? row?.eventAt === "2026-10-01T10:00:00.012001Z" : !row;
    };
    expect(await probe(loadMileageEvidence, createManifestReadContext)).toBe(true);
    expect(original.split(site)).toHaveLength(2);
    let edits = 0;
    const bundle = await build({
      stdin: { contents: 'export {loadMileageEvidence} from "./mileageEvidenceProjection"; export {createManifestReadContext} from "./canonicalHealthInputLoader";',
        resolveDir: resolve("src/lib"), loader: "ts" },
      bundle: true, write: false, platform: "node", format: "cjs", target: "node22",
      packages: "external",
      plugins: [{ name: "isolated-epoch-mutant", setup(plugin) {
        plugin.onLoad({ filter: /mileageEvidenceProjection\.ts$/ }, () => { edits++; return { contents: original.replace(site, replacement), loader: "ts" }; });
      } }],
    });
    const module = { exports: {} as { loadMileageEvidence: typeof loadMileageEvidence; createManifestReadContext: typeof createManifestReadContext } };
    new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), module, module.exports);
    expect(edits).toBe(1);
    expect(await probe(module.exports.loadMileageEvidence, module.exports.createManifestReadContext)).toBe(false);
    expect(readFileSync(originalPath, "utf8")).toBe(original);
    console.info("D071_SOURCE_MUTANT", name, "baseline PASS; killed");
  }, 120000);
}