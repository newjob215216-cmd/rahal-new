import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { DELETION_CONFIRMATION, DELETION_DISCLOSURE_VERSION } from "../lib/accountDeletion";
import { deletionIdentity } from "../lib/accountDeletionIdentity";

type Response = { status: number; body: any };
let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
let server: Server;
let call: (method: string, path: string, body?: unknown, user?: string) => Promise<Response>;
let sql: (text: string, values?: unknown[]) => Promise<any[]>;
let sequence = 0;

describe("Phase 8 real PostgreSQL complete motorcycle history A-AJ", () => {
  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body, user = "phase8-owner-a") => {
      const headers: Record<string, string> = user ? fixture.auth(user) : {};
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    };
    for (const user of ["phase8-owner-a", "phase8-owner-b", "phase8-delete-owner"]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@phase8.invalid` }, user)).status).toBe(200);
    }
  });

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  async function bike(user = "phase8-owner-a") {
    sequence += 1;
    const id = `phase8-bike-${sequence}`;
    const result = await call("POST", "/motorcycles", {
      ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb500-2020", model: "CB500" }), id, engineSize: "500 cc", currentMileage: 2000,
    }, user);
    expect(result, JSON.stringify(result.body)).toMatchObject({ status: 201 });
    return { id, ...result.body };
  }

  async function manual(motorcycleId: string, body: Record<string, unknown>, user = "phase8-owner-a") {
    const result = await call("POST", `/motorcycles/${motorcycleId}/history/events`, {
      operationId: randomUUID(), eventType: "NOTE", title: "History note", description: "Owner-provided history", ...body,
    }, user);
    expect(result, JSON.stringify(result.body)).toMatchObject({ status: 201 });
    return result.body.event;
  }

  async function sourceRows(motorcycleId: string) {
    const maintenanceId = randomUUID();
    const rideId = randomUUID();
    const fuelId = randomUUID();
    const expenseId = randomUUID();
    const partId = randomUUID();
    const documentId = randomUUID();
    await sql(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,provider_name,verification,parts_used,cost,notes,receipt_url,performed_work)
      values ($1,$2,1000,'2024-01-03T00:00:00Z','Verified Workshop','workshop_verified','["Oil filter"]','120.50','Phase 7 completion','/objects/p8-receipt.pdf','Oil and filter')`,
    [maintenanceId, motorcycleId]);
    await sql(`insert into rides
      (id,motorcycle_id,started_at,ended_at,distance_km,duration_seconds,start_location,end_location)
      values ($1,$2,'2024-01-04T10:00:00Z','2024-01-04T11:00:00Z','42.5',3600,'{"name":"Start"}','{"name":"End"}')`,
    [rideId, motorcycleId]);
    await sql(`insert into fuel_logs
      (id,motorcycle_id,liters,price,mileage,fuel_type,recorded_at)
      values ($1,$2,'12.50','30.00',1100,'95','2024-01-05T00:00:00Z')`,
    [fuelId, motorcycleId]);
    await sql(`insert into expenses
      (id,motorcycle_id,category,amount,mileage,description,occurred_at)
      values ($1,$2,'accessories','50.00',1150,'Top box','2024-01-06T00:00:00Z')`,
    [expenseId, motorcycleId]);
    await sql(`insert into parts
      (id,motorcycle_id,name,brand,part_number,installed_at,installed_mileage,price,notes)
      values ($1,$2,'Brake pad','Honda','BP-1','2024-01-07T00:00:00Z',1200,'80.00','Front')`,
    [partId, motorcycleId]);
    await sql(`insert into motorcycle_documents
      (id,motorcycle_id,document_type,name,storage_key,mime_type,is_private)
      values ($1,$2,'RECEIPT','Private receipt','/objects/p8-private.pdf','application/pdf',true)`,
    [documentId, motorcycleId]);
    return { maintenanceId, rideId, fuelId, expenseId, partId, documentId };
  }

  it("AA verifies the documented POST route is /history/events, not /history", async () => {
    const { id } = await bike();
    expect((await call("POST", `/motorcycles/${id}/history`, {
      operationId: "wrong-history-post", eventType: "NOTE", title: "Wrong", description: "Wrong",
    })).status).toBe(404);
    expect((await manual(id, { operationId: "correct-history-post" })).eventId).toMatch(/^h_[a-f0-9]{32}$/);
  });

  it("A-F creates and retrieves events, preserves missing values, and orders dates/mileage/ties deterministically", async () => {
    const { id } = await bike();
    const first = await manual(id, { eventAt: null, mileage: null, title: "Undated note" });
    expect(first).toMatchObject({
      eventType: "NOTE", sourceType: "MANUAL_HISTORY", eventAt: null, mileage: null, provenance: "OWNER_REPORTED",
    });
    const detail = await call("GET", `/motorcycles/${id}/history/events/${first.eventId}`);
    expect(detail).toMatchObject({ status: 200, body: { eventId: first.eventId, title: "Undated note" } });
    const datedLow = await manual(id, { eventAt: "2024-01-10T00:00:00.000Z", mileage: 100 });
    const datedHigh = await manual(id, { eventAt: "2024-01-10T00:00:00.000Z", mileage: 200 });
    const tiedA = await manual(id, { eventAt: "2024-01-11T00:00:00.000Z", mileage: 300 });
    const tiedB = await manual(id, { eventAt: "2024-01-11T00:00:00.000Z", mileage: 300 });
    const page1 = await call("GET", `/motorcycles/${id}/history?eventType=NOTE&pageSize=100`);
    const page2 = await call("GET", `/motorcycles/${id}/history?eventType=NOTE&pageSize=100`);
    expect(page1.status).toBe(200);
    expect(page1.body.events.map((event: any) => event.eventId)).toEqual(page2.body.events.map((event: any) => event.eventId));
    const ids = page1.body.events.map((event: any) => event.eventId);
    expect(ids.indexOf(tiedA.eventId)).not.toBe(ids.indexOf(tiedB.eventId));
    expect(ids.indexOf(datedHigh.eventId)).toBeLessThan(ids.indexOf(datedLow.eventId)); // E mileage tie-break
    expect(ids.at(-1)).toBe(first.eventId); // F incomplete events sort after known events
    const missingDescription = await call("POST", `/motorcycles/${id}/history/events`, {
      operationId: "missing-description", eventType: "NOTE", title: "Missing description",
    });
    expect(missingDescription.status).toBe(400);
    expect((await call("POST", `/motorcycles/${id}/history/events`, {
      operationId: "missing-title", eventType: "NOTE", description: "Description",
    })).status).toBe(400);
  });

  it("G-M integrates every authoritative source exactly once and provides a bounded summary", async () => {
    const { id } = await bike();
    const source = await sourceRows(id);
    const created = await manual(id, { eventType: "DAMAGE", eventAt: "2024-01-08T00:00:00Z", mileage: 1250, title: "Scratch" });
    const response = await call("GET", `/motorcycles/${id}/history?pageSize=100`);
    expect(response.status).toBe(200);
    const events = response.body.events;
    const stableId = (sourceType: string, id: string) => `h_${createHash("md5").update(`${sourceType}:${id}`).digest("hex")}`;
    expect([
      stableId("MAINTENANCE", source.maintenanceId), stableId("RIDE", source.rideId),
      stableId("FUEL", source.fuelId), stableId("EXPENSE", source.expenseId),
      stableId("PART", source.partId), stableId("DOCUMENT", source.documentId), created.eventId,
    ].every((eventId) => events.some((event: any) => event.eventId === eventId))).toBe(true);
    expect(events.map((event: any) => event.eventType)).toEqual(expect.arrayContaining([
      "MAINTENANCE", "RIDE", "FUEL", "EXPENSE", "PART", "DOCUMENT", "OWNERSHIP", "DAMAGE",
    ]));
    expect(events.find((event: any) => event.eventId === stableId("MAINTENANCE", source.maintenanceId))).toMatchObject({
      provenance: "WORKSHOP_VERIFIED", details: expect.objectContaining({ performedWork: "Oil and filter", providerName: "Verified Workshop" }),
    });
    expect(events.find((event: any) => event.eventId === stableId("RIDE", source.rideId))).toMatchObject({
      provenance: "SYSTEM_GENERATED", details: expect.objectContaining({ distanceKm: 42.5, durationSeconds: 3600 }),
    });
    expect(events.find((event: any) => event.eventId === stableId("FUEL", source.fuelId))).toMatchObject({
      provenance: "OWNER_REPORTED", details: expect.objectContaining({ liters: 12.5, fuelType: "95" }),
    });
    expect(events.find((event: any) => event.eventId === stableId("EXPENSE", source.expenseId))).toMatchObject({ eventType: "EXPENSE", mileage: 1150 });
    expect(events.find((event: any) => event.eventId === stableId("PART", source.partId))).toMatchObject({ eventType: "PART", mileage: 1200 });
    const documentEvent = events.find((event: any) => event.eventId === stableId("DOCUMENT", source.documentId));
    expect(documentEvent).toMatchObject({ eventType: "DOCUMENT", provenance: "OWNER_REPORTED" });
    expect(documentEvent.details.storageKey).toBeUndefined(); // private object references never become public history data
    expect(events.filter((event: any) => event.eventType === "OWNERSHIP")).toHaveLength(1);
    expect(events.every((event: any) => !JSON.stringify(event).includes("manufacturer"))).toBe(true); // manufacturer facts are not events
    const summary = await call("GET", `/motorcycles/${id}/history/summary`);
    expect(summary).toMatchObject({
      status: 200,
      body: { counts: expect.objectContaining({ MAINTENANCE: 1, RIDE: 1, FUEL: 1, EXPENSE: 1, PART: 1, DOCUMENT: 1, OWNERSHIP: 1, DAMAGE: 1 }) },
    });
    expect(summary.body.latestKnownMileage).toBe(1250);
  });

  it("N-P preserves provenance distinctions and enforces document, motorcycle, and previous-owner privacy", async () => {
    const sourceBike = await bike();
    const source = await sourceRows(sourceBike.id);
    const ownerEvent = await manual(sourceBike.id, { eventType: "INCIDENT", title: "Owner report" });
    const ownerPage = await call("GET", `/motorcycles/${sourceBike.id}/history`);
    expect(ownerPage.body.events.find((event: any) => event.eventId === ownerEvent.eventId).provenance).toBe("OWNER_REPORTED");
    expect(ownerPage.body.events.find((event: any) => event.eventId === `h_${createHash("md5").update(`MAINTENANCE:${source.maintenanceId}`).digest("hex")}`).provenance).toBe("WORKSHOP_VERIFIED");
    expect((await call("GET", `/motorcycles/${sourceBike.id}/history`, undefined, "phase8-owner-b")).status).toBe(404);
    expect((await call("GET", `/motorcycles/${sourceBike.id}/history/events/${ownerEvent.eventId}`, undefined, "phase8-owner-b")).status).toBe(404);
    expect((await call("GET", "/storage/objects/phase8-private.pdf", undefined, "phase8-owner-b")).status).toBe(404);
    expect((await call("GET", "/storage/objects/phase8-private.pdf", undefined, "phase8-owner-a")).status).toBe(404); // object absent, auth is not bypassed
    const credential = await call("POST", `/motorcycles/${sourceBike.id}/transfer-credentials`, { operationId: "phase8-transfer", expiresInMinutes: 30 });
    expect(credential.status).toBe(201);
    expect(credential.body.credential).not.toBeUndefined();
    const validated = await call("POST", "/ownership/transfers/validate", { credential: credential.body.credential }, "phase8-owner-b");
    expect(validated.status).toBe(200);
    const oldPullBefore = await call("GET", "/sync/pull?cursor=0", undefined, "phase8-owner-a");
    const transferred = await call("POST", `/ownership/transfers/${credential.body.credentialId}/confirm`, {
      credential: credential.body.credential, operationId: "phase8-transfer-confirm",
    }, "phase8-owner-b");
    expect(transferred).toMatchObject({ status: 200, body: { motorcycle: { rahalMotorcycleId: sourceBike.rahalMotorcycleId } } });
    const newOwnerHistory = await call("GET", `/motorcycles/${sourceBike.id}/history`, undefined, "phase8-owner-b");
    expect(newOwnerHistory.status).toBe(200);
    expect(newOwnerHistory.body.events.filter((event: any) => event.eventType === "OWNERSHIP")).toHaveLength(2);
    expect(JSON.stringify(newOwnerHistory.body)).not.toContain("phase8-owner-a");
    const oldPullAfter = await call("GET", `/sync/pull?cursor=${oldPullBefore.body.cursor}`, undefined, "phase8-owner-a");
    const newPull = await call("GET", "/sync/pull?cursor=0", undefined, "phase8-owner-b");
    expect(oldPullAfter.body.changes).toEqual(expect.arrayContaining([expect.objectContaining({ entityType: "history-event", operation: "delete" })]));
    expect(newPull.body.changes).toEqual(expect.arrayContaining([expect.objectContaining({ entityType: "history-event", operation: "upsert" })]));
    expect(JSON.stringify(newPull.body)).not.toContain("createdBy");
    expect(JSON.stringify(newPull.body)).not.toContain("attachmentObjectPaths");
    expect((await call("GET", `/motorcycles/${sourceBike.id}/history`, undefined, "phase8-owner-a")).status).toBe(404);
    const audit = await sql("select action, after from audit_logs where motorcycle_id = $1 order by created_at", [sourceBike.id]);
    expect(audit.map((row) => row.action)).toEqual(expect.arrayContaining(["TRANSFER_CREDENTIAL_CREATED", "OWNERSHIP_TRANSFER_COMPLETED", "OWNERSHIP_ACCEPTED"]));
    expect(JSON.stringify(audit)).not.toContain(credential.body.credential);
  });

  it("Q-T paginates and filters a large history without N+1 queries or unbounded pages", async () => {
    const { id } = await bike();
    await sql(`insert into motorcycle_history_events
      (id,motorcycle_id,event_type,event_at,mileage,title,description,provenance,created_by,operation_id,operation_hash)
      select 'phase8-large-' || g::text,$1,'NOTE','2024-02-01T00:00:00Z'::timestamptz,1000 + g,'Large ' || g,'Large history row','OWNER_REPORTED',$2,'large-' || g,'hash-' || g
      from generate_series(1,120) g`, [id, "phase8-owner-a"]);
    const { pool } = await import("@workspace/db");
    const poolAny = pool as any;
    const originalQuery = poolAny.query;
    let queryCount = 0;
    poolAny.query = function countedQuery(...args: any[]) { queryCount += 1; return originalQuery.apply(this, args); };
    let response: Response;
    try {
      response = await call("GET", `/motorcycles/${id}/history?pageSize=100&eventType=NOTE&minMileage=1050&maxMileage=1060`);
    } finally {
      poolAny.query = originalQuery;
    }
    expect(response.status).toBe(200);
    expect(response.body.events.length).toBe(11);
    expect(response.body.events.every((event: any) => event.eventType === "NOTE" && event.mileage >= 1050 && event.mileage <= 1060)).toBe(true);
    expect(queryCount).toBeLessThanOrEqual(5);
    const bounded = await call("GET", `/motorcycles/${id}/history?pageSize=100`);
    expect(bounded.body.events).toHaveLength(100);
    expect(bounded.body.nextCursor).not.toBeNull();
    expect((await call("GET", `/motorcycles/${id}/history?pageSize=101`)).status).toBe(400);
    expect((await call("GET", `/motorcycles/${id}/history?dateFrom=2025-01-01&dateTo=2024-01-01`)).status).toBe(400);
    const second = await call("GET", `/motorcycles/${id}/history?pageSize=100&cursor=${encodeURIComponent(bounded.body.nextCursor)}`);
    expect(second.status).toBe(200);
    expect(new Set(second.body.events.map((event: any) => event.eventId)).size).toBe(second.body.events.length);
  });

  it("U-Z is idempotent under retries/concurrency, records corrections, and rejects stale or conflicting writes", async () => {
    const { id } = await bike();
    const body = { operationId: "phase8-idempotent", eventType: "NOTE", title: "Retry", description: "Same request" };
    const [first, concurrent] = await Promise.all([
      call("POST", `/motorcycles/${id}/history/events`, body),
      call("POST", `/motorcycles/${id}/history/events`, body),
    ]);
    expect([first.status, concurrent.status].sort()).toEqual([200, 201]);
    expect(first.body.event.eventId).toBe(concurrent.body.event.eventId);
    expect((await sql("select count(*)::int as n from motorcycle_history_events where motorcycle_id=$1 and operation_id=$2", [id, body.operationId]))[0].n).toBe(1);
    const conflict = await call("POST", `/motorcycles/${id}/history/events`, { ...body, title: "Changed" });
    expect(conflict).toMatchObject({ status: 409, body: { code: "IDEMPOTENCY_HASH_MISMATCH" } });
    const original = first.body.event;
    const correction = await call("POST", `/motorcycles/${id}/history/events/${original.eventId}/correction`, {
      operationId: "phase8-correction", expectedRevision: 1, eventType: "NOTE", eventAt: null, mileage: 99, title: "Corrected", description: "Corrected mileage", correctionReason: "Device typo",
    });
    expect(correction).toMatchObject({ status: 201, body: { event: { title: "Corrected", mileage: 99 } } });
    const current = await call("GET", `/motorcycles/${id}/history?eventType=NOTE`);
    expect(current.body.events.some((event: any) => event.eventId === original.eventId)).toBe(false);
    expect(current.body.events.some((event: any) => event.eventId === correction.body.event.eventId)).toBe(true);
    const retained = await sql("select correction_of, correction_reason from motorcycle_history_events where operation_id='phase8-correction'");
    expect(retained[0].correction_of).not.toBeNull();
    expect(retained[0].correction_reason).toBe("Device typo");
    const stale = await call("POST", "/sync/mutate", {
      operationId: "phase8-stale-history", entityType: "motorcycle", entityId: id,
      clearEpoch: 0, expectedRevision: 99, data: { nickname: "stale" },
    });
    expect(stale.status).toBe(409);
  });

  it("AA-AD preserves account deletion rules, tombstones, sync convergence, and audit records", async () => {
    const { id } = await bike("phase8-delete-owner");
    const source = await manual(id, { title: "Sync note" }, "phase8-delete-owner");
    const sync = await call("POST", "/sync/mutate", {
      operationId: "phase8-sync-note", entityType: "history-event", entityId: randomUUID(), motorcycleId: id, clearEpoch: 0,
      data: { eventType: "NOTE", title: "Synced note", description: "Outbox note" },
    }, "phase8-delete-owner");
    expect(sync.status).toBe(409);
    expect(sync.body.code).toBe("HISTORY_EVENT_SYNC_REJECTED");
    const retainedId = (await sql("select id from motorcycle_history_events where motorcycle_id=$1 order by created_at desc limit 1", [id]))[0].id;
    const cleared = await call("POST", "/sync/clear", { operationId: "phase8-clear" }, "phase8-delete-owner");
    expect(cleared.status).toBe(200);
    expect((await call("GET", `/motorcycles/${id}/history`, undefined, "phase8-delete-owner")).status).toBe(404);
    expect((await sql("select deleted_at from sync_entities where owner_id=$1 and entity_id=$2", ["phase8-delete-owner", retainedId]))[0].deleted_at).not.toBeNull();
    const verify = vi.spyOn(deletionIdentity, "verify").mockReturnValue(true);
    const revoke = vi.spyOn(deletionIdentity, "revokeBefore").mockResolvedValue();
    try {
      const deletion = await call("POST", "/account/deletion", {
        confirmation: DELETION_CONFIRMATION, disclosureVersion: DELETION_DISCLOSURE_VERSION,
      }, "phase8-delete-owner");
      expect(deletion).toMatchObject({ status: 202, body: { request: {
        lifecycleState: "DELETION_PENDING", deletionComplete: false, canCancel: true,
      } } });
    } finally { verify.mockRestore(); revoke.mockRestore(); }
    expect(await sql("select id from motorcycle_history_events where id=$1", [retainedId])).toEqual([{ id: retainedId }]);
    expect(source.eventId).toBeTruthy();
    const audit = await sql("select action, user_id, motorcycle_id from audit_logs where motorcycle_id=$1", [id]);
    expect(audit.some((row) => row.action === "history.created" && row.user_id === "phase8-delete-owner")).toBe(true);
  });

  it("AE, AG, AH, AI, AJ preserves corrections, permanent identity, manufacturer facts, maintenance intelligence, and excludes later-phase APIs", async () => {
    const { id, rahalMotorcycleId } = await bike();
    const beforeFacts = (await sql("select count(*)::int as n from manufacturer_facts"))[0].n;
    const beforeMaintenance = await call("GET", `/motorcycles/${id}/maintenance`);
    await sourceRows(id);
    await manual(id, { title: "Phase 8 event" });
    const afterMaintenance = await call("GET", `/motorcycles/${id}/maintenance`);
    expect(afterMaintenance.body.knowledgeStatus).toBe(beforeMaintenance.body.knowledgeStatus);
    expect(afterMaintenance.body.items).toEqual(beforeMaintenance.body.items);
    expect((await sql("select count(*)::int as n from manufacturer_facts"))[0].n).toBe(beforeFacts);
    expect((await call("GET", `/motorcycles/${id}`)).body.rahalMotorcycleId).toBe(rahalMotorcycleId);
    const history = await call("GET", `/motorcycles/${id}/history`);
    expect(history.status).toBe(200);
    expect(history.body.healthScore).toBeUndefined();
    expect(history.body.passport).toBeUndefined();
    expect((await call("GET", `/motorcycles/${id}/history`, undefined, "")).status).toBe(401); // AF no public history
    expect((await call("GET", `/motorcycles/${id}/health`, undefined, "")).status).toBe(401); // no public Health Score route
    const healthz = await call("GET", "/healthz", undefined, "");
    expect(healthz).toMatchObject({ status: 200, body: { status: expect.any(String) } });
    expect(healthz.body.healthScore).toBeUndefined(); // existing liveness is not Phase 9 intelligence
    expect((await call("GET", `/passport/${rahalMotorcycleId}`, undefined, "")).status).toBe(404); // AJ no passport
  });
});