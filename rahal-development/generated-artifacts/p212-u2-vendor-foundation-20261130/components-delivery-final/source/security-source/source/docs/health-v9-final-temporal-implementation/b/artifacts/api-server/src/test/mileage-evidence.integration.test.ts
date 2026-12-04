import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, expect, it } from "vitest";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { createManifestReadContext } from "../lib/canonicalHealthInputLoader";
import { loadMileageEvidence } from "../lib/mileageEvidenceProjection";
let fixture: Awaited<ReturnType<typeof createPhase1Database>>, server: Server;
let sql: (text: string, values?: unknown[]) => Promise<any[]>;
let call: (method: string, path: string, body?: unknown, user?: string) => Promise<{ status: number; body: any }>;
const owner = "d07-owner", recipient = "d07-recipient", other = "d07-other", bike = "d07-bike";
const context = () => createManifestReadContext({ purpose: "internal_boundary", implementation: "d07-read-only", version: "1" }, new Date());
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
  for (const user of [owner, recipient, other])
    expect((await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user)).status).toBe(200);
  expect((await call("POST", "/motorcycles", catalogMotorcycle({ id: bike, currentMileage: 10000 }))).status).toBe(201);
  expect((await call("POST", "/motorcycles", catalogMotorcycle({ id: "d07-other-bike" }), other)).status).toBe(201);
}, 120000);
afterAll(async () => {
  if (server?.listening) await new Promise<void>((done) => server.close(() => done()));
  await fixture?.destroy();
});
it("real owner event and correction APIs retain pending proposals and receipts without current mileage writes", async () => {
  const { db } = await import("@workspace/db");
  const before = await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike]);
  const report = { operationId: "d07-report", mileage: 10004, source: "DOCUMENTED", provenance: "DOCUMENT_PROVIDED" };
  const first = await call("POST", `/motorcycles/${bike}/mileage-events`, report);
  expect(first.status).toBe(201);
  expect((await call("POST", `/motorcycles/${bike}/mileage-events`, report)).body).toEqual(first.body);
  expect((await call("POST", `/motorcycles/${bike}/mileage-events`, { ...report, mileage: 10005 })).status).toBe(409);
  const proposal = { operationId: "d07-proposal", previousMileage: 10000, correctedMileage: 9950, reason: "PRIVATE_D07_PROPOSAL" };
  const pending = await call("POST", `/motorcycles/${bike}/mileage-corrections`, proposal);
  expect(pending.status).toBe(201); expect(pending.body.status).toBe("PENDING");
  expect((await call("POST", `/motorcycles/${bike}/mileage-corrections`, proposal)).body).toEqual(pending.body);
  expect((await call("POST", `/motorcycles/${bike}/mileage-corrections`, { ...proposal, correctedMileage: 9940 })).status).toBe(409);
  const result = await loadMileageEvidence(db, owner, bike, context());
  expect(result!.assessment.provenance.some((s) => s.proposal?.reason === "PRIVATE_D07_PROPOSAL")).toBe(true);
  expect(result!.assessment.provenance.every((s) => s.authority === "not_established" && !s.approvedCorrection &&
    s.observedAt === null && s.ownershipEpoch === null && s.configurationRevision === null)).toBe(true);
  expect(result!.assessment.operational.authority).toBe("application_current_value");
  expect(result!.usage!.assessment.physicalCondition).toBe("NOT_ESTABLISHED");
  expect(await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike])).toEqual(before);
  await expect(loadMileageEvidence(db, owner, bike, { ...context() })).rejects.toThrow("Trusted server manifest context required");
});
it("actual START/STOP/SAVE increments operational current once, D07 reads never increment or authenticate it", async () => {
  const { db } = await import("@workspace/db");
  expect((await call("POST", "/ride/state", command("d07-ride", "START", {
    motorcycleId: bike,
  }))).status).toBe(200);
  expect((await call("POST", "/ride/state", command("d07-ride", "STOP", { distanceKm: 5, durationSeconds: 30 }))).status).toBe(200);
  const request = command("d07-ride", "SAVE");
  expect((await call("POST", "/ride/state", request)).status).toBe(200);
  expect((await call("POST", "/ride/state", request)).status).toBe(200);
  const before = await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike]);
  expect(Number(before[0].current_mileage)).toBe(10005);
  for (let i = 0; i < 3; i++) {
    const result = await loadMileageEvidence(db, owner, bike, context());
    const ride = result!.assessment.provenance.find((s) => s.rideId === "d07-ride")!;
    expect(ride, JSON.stringify(await sql(`select r.id,r.started_at,r.ended_at,s.owner_id,s.state,o.started_at as epoch_start
      from rides r join ride_sessions s on s.client_ride_id=r.id join motorcycle_ownerships o on o.motorcycle_id=r.motorcycle_id
      where r.id='d07-ride'`))).toBeDefined();
    expect(ride.semantic).toBe("ride_distance"); expect(ride.value).toBe("5");
    expect(result!.assessment.authenticatedOdometerTruth).toBe("NOT_ESTABLISHED");
    expect(result!.assessment.winner).toBeNull();
  }
  expect(await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike])).toEqual(before);
});
it("all eleven unauthorized mileage authority names reject at existing real command ingress", async () => {
  for (const key of ["authoritative", "verified", "authenticated", "measured", "manufacturer_verified", "odometer_truth",
    "correction_approved", "adjudicated", "winner", "health_mileage", "physical_mileage"]) {
    for (const value of [true, false, null]) {
      const result = await call("POST", `/motorcycles/${bike}/mileage-events`, {
        operationId: `attack-${key}-${value}`, mileage: 1, [key]: value,
      });
      expect([400, 403], `${key}=${value}: ${result.status}`).toContain(result.status);
    }
  }
});
it("maintenance rows remain documentary context, deleted rides excluded, configuration changes cannot pin history", async () => {
  const { db } = await import("@workspace/db");
  await sql(`insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at)
    values ('d07-service',$1,9000,now())`, [bike]);
  const before = await sql("select * from maintenance_records where id='d07-service'");
  await sql("update motorcycle_configurations set language='FR' where id='test-catalog-honda-cb-2020'");
  const result = await loadMileageEvidence(db, owner, bike, context());
  expect(result!.assessment.provenance.find((p) => p.recordId === "d07-service")).toMatchObject({
    semantic: "documented_mileage", authority: "not_established", configurationId: null, configurationRevision: null,
  });
  expect(await sql("select * from maintenance_records where id='d07-service'")).toEqual(before);
  expect((await call("POST", "/ride/state", command("d07-ride", "DELETE_SAVED"))).status).toBe(200);
  expect((await loadMileageEvidence(db, owner, bike, context()))!.assessment.provenance.some((p) => p.rideId === "d07-ride")).toBe(false);
  expect(await loadMileageEvidence(db, other, bike, context())).toBeNull();
  expect(await loadMileageEvidence(db, owner, "d07-other-bike", context())).toBeNull();
});
it("active/public/expired/revoked Passport cannot disclose the private proposal ledger", async () => {
  const { db } = await import("@workspace/db");
  const share = await call("POST", `/motorcycles/${bike}/passport/shares`, {
    operationId: "d07-share", profile: "PASSPORT_BASIC", expiresInDays: 1,
    sections: { maintenance: false, parts: false, expenses: false, documents: false, damageIncidents: false,
      health: false, ownershipHistory: false, photos: false, selectedDocumentIds: [], selectedPhotoPaths: [] },
  });
  expect(share.status).toBe(201);
  const publicRead = await call("GET", `/passport/${share.body.token}`, undefined, other);
  expect(publicRead.status).toBe(200); expect(JSON.stringify(publicRead.body)).not.toContain("PRIVATE_D07_PROPOSAL");
  expect(JSON.stringify(publicRead.body)).not.toContain("health-mileage-d07");
  expect(await loadMileageEvidence(db, other, bike, context())).toBeNull();
  await sql("update motorcycle_passport_shares set created_at=now()-interval '1 day',expires_at=now()-interval '1 second' where id=$1", [share.body.shareId]);
  expect((await call("GET", `/passport/${share.body.token}`, undefined, other)).status).toBe(404);
  expect((await call("DELETE", `/motorcycles/${bike}/passport/shares/${share.body.shareId}`)).status).toBe(200);
  expect((await call("GET", `/passport/${share.body.token}`, undefined, other)).status).toBe(404);
});
it("oversize stored proposal text is rejected before private reason acquisition, not truncated or rewritten", async () => {
  const { db } = await import("@workspace/db");
  const created = await call("POST", `/motorcycles/${bike}/mileage-corrections`, {
    operationId: "d07-enormous-proposal", previousMileage: 10005, correctedMileage: 10004, reason: "x".repeat(1025),
  });
  expect(created.status).toBe(201);
  await expect(loadMileageEvidence(db, owner, bike, context())).rejects.toThrow("D07_PROPOSAL_TEXT_BUDGET");
  expect((await sql("select char_length(reason) n from motorcycle_mileage_corrections where id=$1", [created.body.id]))[0].n).toBe(1025);
  // Append-only proposal remains intact until the harness drops its disposable
  // database. The next test transfers ownership, withholding this old-owner row.
});
it("transfer during active ride prevents old owner and offline proposal replay from changing new scope", async () => {
  const { db } = await import("@workspace/db");
  const startedAt = new Date().toISOString();
  expect((await call("POST", "/ride/state", command("d07-active", "START", { motorcycleId: bike, startedAt }))).status).toBe(200);
  const issued = await call("POST", `/motorcycles/${bike}/transfer-credentials`, { operationId: "d07-transfer", expiresInMinutes: 30 });
  expect(issued.status).toBe(201);
  expect((await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, {
    credential: issued.body.credential, operationId: "d07-confirm",
  }, recipient)).status).toBe(200);
  expect(await loadMileageEvidence(db, owner, bike, context())).toBeNull();
  expect((await call("POST", `/motorcycles/${bike}/mileage-corrections`, {
    operationId: "old-offline", previousMileage: 10005, correctedMileage: 1, reason: "old owner",
  })).status).toBe(404);
  expect((await call("POST", "/ride/state", command("d07-active", "STOP"))).status).toBe(404);
  const current = await loadMileageEvidence(db, recipient, bike, context());
  expect(current!.assessment.provenance.some((p) => p.proposal !== null)).toBe(false);
  expect(JSON.stringify(current)).not.toContain("PRIVATE_D07_PROPOSAL");
  expect((await call("POST", `/motorcycles/${bike}/mileage-corrections`, {
    operationId: "new-offline", previousMileage: 10005, correctedMileage: 9990, reason: "new owner claim",
  }, recipient)).status).toBe(201);
  expect((await loadMileageEvidence(db, recipient, bike, context()))!.assessment.provenance.some((p) => p.adjudication === "ADJUDICATION_PENDING")).toBe(true);
  expect((await call("POST", "/ride/state", command("d07-span", "START", { motorcycleId: bike, startedAt }), recipient)).status).toBe(200);
  expect((await call("POST", "/ride/state", command("d07-span", "STOP"), recipient)).status).toBe(200);
  expect((await call("POST", "/ride/state", command("d07-span", "SAVE"), recipient)).status).toBe(200);
  expect((await loadMileageEvidence(db, recipient, bike, context()))!.assessment.provenance.some((p) => p.rideId === "d07-span")).toBe(false);
});