import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { createManifestReadContext, loadCanonicalHealthInputManifest } from "../lib/canonicalHealthInputLoader";
import { requestHash } from "../lib/syncPrimitives";

// Bounded software verification only. All SQL targets the disposable harness DB;
// fixture evidence is not an independent verifier or physical ground truth.
describe("controlled continuation: lifecycle, replay and authority", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, body?: unknown, user?: string) => Promise<{ status: number; body: any }>;
  let sql: (query: string, values?: unknown[]) => Promise<any[]>;
  const owner = "controlled-owner";
  const recipient = "controlled-recipient";
  const context = createManifestReadContext(
    { purpose: "internal_boundary", implementation: "canonical-current-read", version: "1" },
    new Date("2024-06-01T00:00:00Z"),
  );

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (query, values) => (await pool.query(query, values)).rows;
    const { default: app } = await import("../app");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body, user = owner) => {
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method,
        headers: { ...(user ? fixture.auth(user) : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    };
    for (const user of [owner, recipient]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user)).status).toBe(200);
    }
    await sql("insert into component_types(id,type_key,display_name) values ('controlled-type','controlled.test','Test-only component')");
  }, 120_000);

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  async function bike(id: string) {
    const result = await call("POST", "/motorcycles", catalogMotorcycle({ id, currentMileage: 1000 }));
    expect(result.status, JSON.stringify(result.body)).toBe(201);
    return result.body;
  }
  async function manifest(id: string, user = owner) {
    const { db } = await import("@workspace/db");
    return loadCanonicalHealthInputManifest(db, user, id, context);
  }
  const component = (extra = {}) => ({
    componentTypeId: "controlled-type", slotKey: "test-slot", partNumber: "TEST-1",
    oemClassification: "UNKNOWN", fitmentStatus: "UNCONFIRMED", fitmentProvenance: "OWNER_REPORTED",
    source: "PRIVATE_CONTROLLED_SOURCE", serialNumber: "PRIVATE_CONTROLLED_SERIAL", ...extra,
  });
  const schedule = (id: string, motorcycleId: string) => ({
    operationId: `${id}-create`, entityType: "maintenance-schedule", entityId: id, motorcycleId,
    clearEpoch: 0, data: { name: "Test owner schedule", mileageInterval: 5000 },
  });

  it("keeps equal/increased/decreased reports and correction proposals separate from current mileage", async () => {
    const created = await bike("controlled-mileage");
    const before = await sql("select current_mileage,revision from motorcycles where id=$1", [created.id]);
    for (const [index, mileage] of [1000, 1000.1, 100000, 900].entries()) {
      const command = { operationId: `controlled-report-${index}`, mileage, source: "MANUAL_ENTRY" };
      const first = await call("POST", `/motorcycles/${created.id}/mileage-events`, command);
      expect(first.status).toBe(201);
      expect(first.body.odometerAuthority).toMatchObject({
        semantic: "reported_mileage", verification: "unverified", authority: "not_established",
      });
      expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, command)).body).toEqual(first.body);
    }
    const eventRows = await sql("select * from motorcycle_mileage_events where motorcycle_id=$1 order by id", [created.id]);
    const proposal = { operationId: "controlled-rollback", previousMileage: 1000, correctedMileage: 800, reason: "PRIVATE_CONTROLLED_REASON" };
    const pending = await call("POST", `/motorcycles/${created.id}/mileage-corrections`, proposal);
    expect(pending).toMatchObject({ status: 201, body: {
      status: "PENDING", odometerAuthority: { semantic: "correction_proposal", authority: "not_established" },
      healthEligibility: { decision: "undecided", productionFormula: "not_established" },
    } });
    expect((await call("POST", `/motorcycles/${created.id}/mileage-corrections`, proposal)).body).toEqual(pending.body);
    expect(await call("POST", `/motorcycles/${created.id}/mileage-corrections`, { ...proposal, status: "APPROVED" }))
      .toMatchObject({ status: 403, body: { code: "ODOMETER_AUTHORITY_FORBIDDEN" } });
    expect(await sql("select current_mileage,revision from motorcycles where id=$1", [created.id])).toEqual(before);
    expect(await sql("select * from motorcycle_mileage_events where motorcycle_id=$1 order by id", [created.id])).toEqual(eventRows);
    const current = await manifest(created.id);
    expect(await manifest(created.id)).toEqual(current);
    expect(current?.manifest.observations.some((row) => row.kind === "mileage_correction")).toBe(true);
    expect(JSON.stringify(current)).not.toContain("PRIVATE_CONTROLLED_REASON");
  });

  it("inserts historical maintenance and late evidence without rewriting prior records or promoting verification", async () => {
    const created = await bike("controlled-late-history");
    const parent = schedule("controlled-history-schedule", created.id);
    expect((await call("POST", "/sync/mutate", parent)).status).toBe(200);
    const record = (id: string, completedAt: string, mileage: number) => ({
      operationId: `${id}-create`, entityType: "maintenance-record", entityId: id,
      motorcycleId: created.id, clearEpoch: 0,
      data: { scheduleId: parent.entityId, completedAt, completedMileage: mileage, notes: "PRIVATE_CONTROLLED_MAINTENANCE" },
    });
    const recent = record("controlled-recent", "2024-03-01T00:00:00Z", 1000);
    expect((await call("POST", "/sync/mutate", recent)).status).toBe(200);
    const rows = await sql("select * from maintenance_records where id=$1", [recent.entityId]);
    const initial = await manifest(created.id);
    // Arrival order differs from event time, including a timezone-equivalent day.
    expect((await call("POST", "/sync/mutate", record("controlled-historical", "2024-01-31T19:00:00-05:00", 800))).status).toBe(200);
    await sql(`insert into motorcycle_evidence (id,motorcycle_id,owner_id,evidence_type,source,confidence,created_by)
      values ('controlled-late-document',$1,$2,'DOCUMENT_PROVIDED','PRIVATE_CONTROLLED_DOCUMENT','LOW',$2)`, [created.id, owner]);
    const late = await call("POST", `/motorcycles/${created.id}/mileage-events`, {
      operationId: "controlled-late-observation", mileage: 800, source: "DOCUMENTED", provenance: "DOCUMENT_PROVIDED",
      evidenceId: "controlled-late-document",
    });
    expect(late).toMatchObject({ status: 201, body: { odometerAuthority: {
      semantic: "observed_mileage", verification: "unverified", authority: "not_established",
    } } });
    expect(await sql("select * from maintenance_records where id=$1", [recent.entityId])).toEqual(rows);
    expect((await call("POST", "/sync/mutate", recent)).status).toBe(200);
    expect(await sql("select * from maintenance_records where id=$1", [recent.entityId])).toEqual(rows);
    const historical = await sql("select completed_at from maintenance_records where id='controlled-historical'");
    expect(historical[0].completed_at.toISOString()).toBe("2024-02-01T00:00:00.000Z");
    const updated = await manifest(created.id);
    expect(updated?.hash).not.toBe(initial?.hash);
    expect(await manifest(created.id)).toEqual(updated);
    expect(JSON.stringify(updated)).not.toMatch(/PRIVATE_CONTROLLED/);
    expect(Number((await call("GET", `/motorcycles/${created.id}`)).body.currentMileage)).toBe(1000);
    // This is a current-read manifest with a fixed evaluation context, not an
    // invented historical-as-of API or a reinterpretation of V9 snapshots.
  });

  it("replaces components once, rejects stale commands, and isolates transferred ownership epochs", async () => {
    const created = await bike("controlled-components");
    await sql(`insert into motorcycle_evidence (id,motorcycle_id,owner_id,evidence_type,source,confidence,created_by)
      values ('controlled-component-document',$1,$2,'DOCUMENT_PROVIDED','PRIVATE_CONTROLLED_EVIDENCE','LOW',$2)`, [created.id, owner]);
    const staged = await call("POST", `/motorcycles/${created.id}/components`, {
      operationId: "controlled-stage", component: component({ evidenceIds: ["controlled-component-document"] }),
    });
    expect(staged.status).toBe(201);
    const activated = await call("POST", `/motorcycles/${created.id}/components/${staged.body.id}/activate`, {
      operationId: "controlled-activate", expectedRevision: 1, effectiveAt: "2024-02-01T00:00:00Z", mileage: 900,
    });
    expect(activated.status, JSON.stringify(activated.body)).toBe(200);
    const priorTransitions = await sql("select * from component_transitions where component_instance_id=$1 order by sequence_number", [staged.body.id]);
    const replacement = {
      operationId: "controlled-replace", expectedRevision: 2, effectiveAt: "2024-03-01T00:00:00Z", mileage: 1000,
      component: component({ partNumber: "TEST-2" }),
    };
    const replaced = await call("POST", `/motorcycles/${created.id}/components/${staged.body.id}/replace`, replacement);
    expect(replaced.status, JSON.stringify(replaced.body)).toBe(200);
    expect(replaced.body).toMatchObject({ removedComponent: { state: "REMOVED" }, component: { state: "CURRENT", part_number: "TEST-2" } });
    const beforeReplay = await manifest(created.id);
    expect(beforeReplay?.manifest.evidenceLinks).toHaveLength(1);
    expect(beforeReplay?.manifest.evidence.some((row) => row.id === "controlled-component-document")).toBe(true);
    expect((await call("POST", `/motorcycles/${created.id}/components/${staged.body.id}/replace`, replacement)).body.idempotent).toBe(true);
    expect(await manifest(created.id)).toEqual(beforeReplay);
    expect((await call("POST", `/motorcycles/${created.id}/components/${replaced.body.component.id}/remove`, {
      operationId: "controlled-stale-remove", expectedRevision: 1, mileage: 1000,
    })).status).toBe(409);
    expect((await sql("select * from component_transitions where component_instance_id=$1 order by sequence_number", [staged.body.id])).slice(0, 2)).toEqual(priorTransitions);
    const issued = await call("POST", `/motorcycles/${created.id}/transfer-credentials`, { operationId: "controlled-transfer" });
    expect(issued.status).toBe(201);
    expect((await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, {
      operationId: "controlled-accept", credential: issued.body.credential,
    }, recipient)).status).toBe(200);
    expect(await manifest(created.id)).toBeNull();
    expect((await call("POST", `/motorcycles/${created.id}/components/${staged.body.id}/replace`, replacement)).status).toBe(404);
    expect(await call("POST", "/sync/mutate", schedule("controlled-stale-owner-offline", created.id)))
      .toMatchObject({ status: 409, body: { code: "NOT_FOUND" } });
    expect(await sql("select id from maintenance_schedules where id='controlled-stale-owner-offline'")).toEqual([]);
    const transferred = await manifest(created.id, recipient);
    expect(transferred?.manifest.scope.epoch).not.toEqual(beforeReplay?.manifest.scope.epoch);
    expect(transferred?.manifest.evidence).toEqual([]);
    expect(transferred?.manifest.evidenceLinks).toEqual([]);
    for (const path of ["components", `components/${staged.body.id}`, "history?eventType=COMPONENT"]) {
      expect((await call("GET", `/motorcycles/${created.id}/${path}`)).status).toBe(404);
      const view = await call("GET", `/motorcycles/${created.id}/${path}`, undefined, recipient);
      expect(view.status).toBe(200);
      expect(JSON.stringify(view.body)).not.toMatch(/PRIVATE_CONTROLLED|controlled-owner/);
    }
    expect(JSON.stringify(transferred)).not.toMatch(/PRIVATE_CONTROLLED|controlled-owner/);
  });

  it("serializes duplicate sync writes, retains receipt identity and rejects stale revisions", async () => {
    const created = await bike("controlled-replay");
    const command = schedule("controlled-replay-schedule", created.id);
    const results = await Promise.all([call("POST", "/sync/mutate", command), call("POST", "/sync/mutate", command)]);
    expect(results.map((result) => result.status)).toEqual([200, 200]);
    expect(results[1].body).toEqual(results[0].body);
    const saved = await sql("select * from maintenance_schedules where id=$1", [command.entityId]);
    // Represents replay after a committed acknowledgement was lost, not a
    // simulated server receipt implementation.
    expect((await call("POST", "/sync/mutate", JSON.parse(JSON.stringify(command)))).body).toEqual(results[0].body);
    expect(await call("POST", "/sync/mutate", { ...command, data: { name: "Different payload" } }))
      .toMatchObject({ status: 409, body: { code: "IDEMPOTENCY_HASH_MISMATCH" } });
    expect((await call("POST", "/sync/mutate", {
      ...command, operationId: "controlled-update-sync", expectedRevision: 1, data: { name: "Updated owner schedule" },
    })).status).toBe(200);
    const updated = await sql("select * from maintenance_schedules where id=$1", [command.entityId]);
    expect(updated).not.toEqual(saved);
    expect(await call("POST", "/sync/mutate", { ...command, operationId: "controlled-stale-sync", expectedRevision: 1 }))
      .toMatchObject({ status: 409, body: { code: "REVISION_CONFLICT" } });
    expect(await sql("select * from maintenance_schedules where id=$1", [command.entityId])).toEqual(updated);
    expect((await sql("select count(*)::int as count from sync_operations where owner_id=$1 and operation_id=$2", [owner, command.operationId]))[0].count).toBe(1);
  });

  it("default-denies anonymous, foreign-owner and explicit authority commands without writes", async () => {
    const created = await bike("controlled-deny");
    const before = await manifest(created.id);
    expect((await call("GET", `/motorcycles/${created.id}`, undefined, "")).status).toBe(401);
    expect((await call("GET", `/motorcycles/${created.id}`, undefined, recipient)).status).toBe(404);
    expect(await manifest(created.id, recipient)).toBeNull();
    const command = schedule("controlled-forbidden-schedule", created.id);
    for (const data of [
      { isVerified: false },
      { adjudicationStatus: "APPROVED" }, { healthEligibility: { decision: "eligible" } },
      { manifest: {}, canonicalHash: "forged" },
    ]) {
      expect((await call("POST", "/sync/mutate", { ...command, data: { ...command.data, ...data } })).status).toBe(403);
    }
    expect(await call("POST", `/motorcycles/${created.id}/components`, {
      operationId: "controlled-forged-fitment", component: component({ fitmentProvenance: "MANUFACTURER_VERIFIED" }),
    })).toMatchObject({ status: 403, body: { code: "COMPONENT_VERIFICATION_FORBIDDEN" } });
    expect(await manifest(created.id)).toEqual(before);
    expect(await sql("select id from maintenance_schedules where id=$1", [command.entityId])).toEqual([]);
    expect(await sql("select operation_id from sync_operations where owner_id=$1 and operation_id=$2", [owner, command.operationId])).toEqual([]);
  });

  it("explicitly rejects evidenceAuthority on schedule sync rather than silently dropping an authority attempt", async () => {
    const created = await bike("controlled-evidence-deny");
    const command = schedule("controlled-evidence-forgery", created.id);
    const result = await call("POST", "/sync/mutate", {
      ...command, data: { ...command.data, evidenceAuthority: { status: "verified" } },
    });
    // Deliberately an ordinary assertion, not an expected-failure exemption:
    // an ignored explicit authority command still violates default-deny.
    const rows = await sql("select id from maintenance_schedules where id=$1", [command.entityId]);
    const receipts = await sql("select operation_id from sync_operations where owner_id=$1 and operation_id=$2", [owner, command.operationId]);
    expect({ status: result.status, writeCount: rows.length, receiptCount: receipts.length },
      "schedule sync must reject explicit evidence authority before committing a receipt")
      .toEqual({ status: 403, writeCount: 0, receiptCount: 0 });
  });

  it.each(["motorcycle", "maintenance-schedule", "ride", "fuel-log", "expense", "part", "history-event"])(
    "rejects explicit evidence authority in %s sync envelopes and data, including deletes",
    async (entityType) => {
      for (const operation of ["upsert", "delete"]) {
        for (const placement of ["envelope", "data"]) {
          const operationId = `controlled-authority-${entityType}-${operation}-${placement}`;
          const command = {
            operationId, entityType, entityId: operationId, motorcycleId: "controlled-evidence-deny",
            clearEpoch: 0, operation,
            ...(placement === "envelope" ? { evidenceAuthority: null } : { data: { evidenceAuthority: false } }),
          };
          expect(await call("POST", "/sync/mutate", command))
            .toMatchObject({ status: 403, body: { code: "EVIDENCE_AUTHORITY_FORBIDDEN" } });
          expect(await sql("select operation_id from sync_operations where owner_id=$1 and operation_id=$2", [owner, operationId])).toEqual([]);
          expect(await sql("select entity_id from sync_entities where owner_id=$1 and entity_id=$2", [owner, operationId])).toEqual([]);
        }
      }
    },
  );

  it("rejects authority before old receipt replay without changing canonical hashes, valid receipts or legacy rows", async () => {
    const created = await bike("controlled-authority-receipt");
    const command = schedule("controlled-canonical-schedule", created.id);
    const first = await call("POST", "/sync/mutate", command);
    expect(first.status).toBe(200);
    const canonical = await sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [owner, command.operationId]);
    expect(canonical[0].request_hash).toBe(requestHash(command));
    const forged = { ...command, data: { ...command.data, evidenceAuthority: {} } };
    expect(await call("POST", "/sync/mutate", forged))
      .toMatchObject({ status: 403, body: { code: "EVIDENCE_AUTHORITY_FORBIDDEN" } });
    expect((await call("POST", "/sync/mutate", command)).body).toEqual(first.body);
    expect(await call("POST", "/sync/mutate", { ...command, data: { ...command.data, name: "Changed business command" } }))
      .toMatchObject({ status: 409, body: { code: "IDEMPOTENCY_HASH_MISMATCH" } });
    expect(await sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [owner, command.operationId])).toEqual(canonical);

    // A disposable fixture represents a receipt accepted before this guard.
    // Its hash/response remain untouched; neither replay nor clean serialization
    // may turn it into an acknowledgement for a different durable command.
    const legacy = { ...forged, operationId: "controlled-legacy-authority-receipt" };
    await sql("insert into sync_operations(owner_id,operation_id,request_hash,status,response) values($1,$2,$3,'applied',$4::jsonb)",
      [owner, legacy.operationId, requestHash(legacy), JSON.stringify(first.body)]);
    const previous = await sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [owner, legacy.operationId]);
    const scheduleRows = await sql("select * from maintenance_schedules where id=$1", [command.entityId]);
    expect(await call("POST", "/sync/mutate", legacy))
      .toMatchObject({ status: 403, body: { code: "EVIDENCE_AUTHORITY_FORBIDDEN" } });
    expect(await call("POST", "/sync/mutate", { ...command, operationId: legacy.operationId }))
      .toMatchObject({ status: 409, body: { code: "IDEMPOTENCY_HASH_MISMATCH" } });
    expect(await sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [owner, legacy.operationId])).toEqual(previous);
    expect(await sql("select * from maintenance_schedules where id=$1", [command.entityId])).toEqual(scheduleRows);
  });

  it("rejects an offline operation from an earlier garage clear epoch", async () => {
    const created = await bike("controlled-cleared-epoch");
    expect((await call("POST", "/sync/clear", { operationId: "controlled-clear" })).status).toBe(200);
    expect(await call("POST", "/sync/mutate", schedule("controlled-offline-after-clear", created.id)))
      .toMatchObject({ status: 409, body: { code: "CLEAR_EPOCH_CONFLICT" } });
    expect(await sql("select id from maintenance_schedules where id='controlled-offline-after-clear'")).toEqual([]);
  });
});