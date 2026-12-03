import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { createHash } from "node:crypto";
import { catalogMotorcycle, createPhase1Database, TEST_CATALOG } from "./phase1Harness";
import {
  appendHistoryOperation,
  drainHistoryOutbox,
  readHistoryOutbox,
  type PersistenceStore,
} from "@workspace/history-sync";
import { RAHAL_MOTORCYCLE_ID_PATTERN, insertMotorcycleWithIdentity } from "../lib/motorcycleIdentity";

type Response = { status: number; body: any };
let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
let server: Server | undefined;
let call: (method: string, path: string, body?: unknown, user?: string) => Promise<Response>;
let sql: (text: string, values?: unknown[]) => Promise<any[]>;
const knowledgeOperator = "phase5-knowledge-operator";
let previousKnowledgeOperators: string | undefined;

type DeviceStore = PersistenceStore & { values: Map<string, string> };
function deviceStore(seed?: Map<string, string>): DeviceStore {
  const values = new Map(seed);
  return {
    values,
    async getItem(key) { return values.get(key) ?? null; },
    async setItem(key, value) { values.set(key, value); },
    async removeItem(key) { values.delete(key); },
  };
}

describe("Phase 1 real PostgreSQL API", () => {
  beforeAll(async () => {
    try {
      previousKnowledgeOperators = process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS;
      process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS = knowledgeOperator;
      fixture = await createPhase1Database();
      const { pool } = await import("@workspace/db");
      sql = async (text, values) => (await pool.query(text, values)).rows;
      const { default: app } = await import("../app");
      const { createServer } = await import("node:http");
      server = createServer(app).listen(0);
      await new Promise<void>((resolve) => server!.once("listening", () => resolve()));
      const port = (server!.address() as { port: number }).port;
      call = async (method, path, body, user = "phase1-owner-a") => {
        const headers: Record<string, string> = user ? fixture.auth(user) : {};
        if (body !== undefined) headers["content-type"] = "application/json";
        const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
          method, headers, body: body === undefined ? undefined : JSON.stringify(body),
        });
        return { status: response.status, body: await response.json().catch(() => null) };
      };
    } catch (error) {
      await fixture?.destroy();
      if (previousKnowledgeOperators === undefined) delete process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS;
      else process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS = previousKnowledgeOperators;
      throw error;
    }
  });
  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server!.close(() => resolve()));
    await fixture?.destroy();
    if (previousKnowledgeOperators === undefined) delete process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS;
    else process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS = previousKnowledgeOperators;
  });

  async function bootstrap(user: string) {
    const result = await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user);
    expect(result, JSON.stringify(result.body)).toMatchObject({ status: 200 });
  }
  async function bike(user: string, id: string) {
    const result = await call("POST", "/motorcycles", catalogMotorcycle({ id }), user);
    expect(result.status).toBe(201);
    expect(result.body.rahalMotorcycleId).toMatch(RAHAL_MOTORCYCLE_ID_PATTERN);
    return result.body;
  }

  async function operatorBootstrap() {
    await bootstrap(knowledgeOperator);
  }

  it("preserves a verified Unicode display name on bootstrap remount", async () => {
    const user = "account-bootstrap-display-name";
    const first = await call("POST", "/account/bootstrap", {
      email: `${user}@example.test`,
      fullName: "نور İstanbul",
    }, user);
    expect(first.status).toBe(200);

    // A root remount can legitimately have no Clerk first/last-name fields.
    const remount = await call("POST", "/account/bootstrap", {
      email: `${user}@example.test`,
    }, user);
    expect(remount.status).toBe(200);
    const rows = await sql("select display_name from rahal_users where id = $1", [user]);
    expect(rows[0]?.display_name).toBe("نور İstanbul");
  });

  function checksum(content: string) {
    return createHash("sha256").update(content, "utf8").digest("hex");
  }

  it("bootstraps one empty garage state idempotently and rejects invalid authentication", async () => {
    const user = "bootstrap-owner";
    const first = await call("POST", "/account/bootstrap", {
      email: "BOOTSTRAP@example.test",
      fullName: "Bootstrap Owner",
      preferredLocale: "fr",
    }, user);
    expect(first).toMatchObject({
      status: 200,
      body: {
        userId: user,
        migratedMotorcycles: 0,
        migrationStatus: "ready",
        preferredLocale: "fr",
      },
    });

    const repeated = await call("POST", "/account/bootstrap", {
      email: "bootstrap@example.test",
      fullName: "Updated Owner",
    }, user);
    expect(repeated).toMatchObject({ status: 200, body: { preferredLocale: "fr" } });
    expect((await sql("select count(*)::int as n from rahal_users where id = $1", [user]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from sync_owner_state where owner_id = $1", [user]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from motorcycles where owner_id = $1", [user]))[0].n).toBe(0);

    expect(await call("POST", "/account/bootstrap", { email: "nobody@example.test" }, ""))
      .toMatchObject({ status: 401, body: { code: "AUTHENTICATION_REQUIRED" } });
    expect(await call("POST", "/account/bootstrap", { email: "not-an-email" }, user))
      .toMatchObject({ status: 400, body: { code: "INVALID_ACCOUNT_PROFILE" } });
  });

  async function source(operationId: string, content: string, extra: Record<string, unknown> = {}) {
    const result = await call("POST", "/knowledge/sources", {
      operationId, sourceType: "OWNER_MANUAL", provenanceType: "MANUAL_UPLOAD",
      manufacturer: "Honda", model: "CB", modelYear: 2020, title: `Phase 5 ${operationId}`,
      market: "UNKNOWN", language: "UNKNOWN", variant: "UNKNOWN", content,
      ...extra,
    }, knowledgeOperator);
    expect(result, JSON.stringify(result.body)).toMatchObject({ status: 201 });
    return result.body;
  }

  it("creates a baseline pull, updates with revisions, rejects stale update/delete, and tombstones", async () => {
    const user = "crud-owner";
    await bootstrap(user);
    const created = await bike(user, "crud-bike");
    const baseline = await call("GET", "/sync/pull?cursor=0", undefined, user);
    expect(baseline.body.changes).toEqual(expect.arrayContaining([expect.objectContaining({ entityId: "crud-bike", operation: "upsert", revision: created.revision })]));
    const updated = await call("POST", "/sync/mutate", {
      operationId: "crud-update", entityType: "motorcycle", entityId: "crud-bike", clearEpoch: 0,
      expectedRevision: created.revision, data: { manufacturer: "Honda", model: "CB", modelYear: 2020, nickname: "new" },
    }, user);
    expect(updated.status).toBe(200);
    expect(updated.body.entity.rahalMotorcycleId).toBe(created.rahalMotorcycleId);
    const staleSync = await call("POST", "/sync/mutate", {
      operationId: "crud-stale-sync", entityType: "motorcycle", entityId: "crud-bike", clearEpoch: 0,
      expectedRevision: created.revision, data: { manufacturer: "Honda", model: "CB", modelYear: 2020, nickname: "stale" },
    }, user);
    expect(staleSync).toMatchObject({ status: 409, body: { code: "REVISION_CONFLICT" } });
    const staleLegacy = await call("PATCH", "/motorcycles/crud-bike", { expectedRevision: created.revision, nickname: "stale-legacy" }, user);
    expect(staleLegacy).toMatchObject({ status: 409, body: { code: "REVISION_CONFLICT" } });
    const legacy = await call("PATCH", "/motorcycles/crud-bike", { expectedRevision: updated.body.revision, nickname: "legacy" }, user);
    expect(legacy.status).toBe(200);
    expect((await call("POST", "/sync/mutate", {
      operationId: "crud-child", entityType: "maintenance-schedule", entityId: "crud-child",
      motorcycleId: "crud-bike", clearEpoch: 0, data: { name: "Service" },
    }, user)).status).toBe(200);
    expect((await call("POST", "/sync/mutate", {
      operationId: "crud-delete", entityType: "motorcycle", entityId: "crud-bike", clearEpoch: 0,
      expectedRevision: legacy.body.revision, operation: "delete",
    }, user)).status).toBe(200);
    expect((await call("PATCH", "/motorcycles/crud-bike", { nickname: "resurrect" }, user)).status).toBe(404);
    expect((await call("DELETE", "/motorcycles/crud-bike", { expectedRevision: legacy.body.revision }, user)).status).toBe(409);
    const tombstone = await sql("select deleted_at from motorcycles where id = $1", ["crud-bike"]);
    expect(tombstone[0].deleted_at).not.toBeNull();
    expect((await sql("select rahal_motorcycle_id from motorcycles where id = $1", ["crud-bike"]))[0].rahal_motorcycle_id)
      .toBe(created.rahalMotorcycleId);
    const successor = await bike(user, "crud-bike-successor");
    expect(successor.rahalMotorcycleId).not.toBe(created.rahalMotorcycleId);
     expect((await sql("select deleted_at from sync_entities where owner_id = $1 and entity_id = $2", [user, "crud-child"]))[0].deleted_at).toBeNull();
     expect((await sql("select count(*)::int as n from maintenance_schedules where id = $1", ["crud-child"]))[0].n).toBe(1);
  });

  it("supports a recoverable 30-day trash lifecycle and guarded permanent purge", async () => {
    const user = "deletion-lifecycle-owner";
    await bootstrap(user);
    const created = await bike(user, "deletion-lifecycle-bike");
    const child = await call("POST", "/sync/mutate", {
      operationId: "deletion-lifecycle-child", entityType: "maintenance-schedule",
      entityId: "deletion-lifecycle-schedule", motorcycleId: "deletion-lifecycle-bike",
      clearEpoch: 0, data: { name: "Annual service" },
    }, user);
    expect(child.status).toBe(200);
    await sql("insert into motorcycle_history_events (id,motorcycle_id,event_type,event_at,title,description,attachment_object_paths,created_by,operation_id,operation_hash) values ($1,$2,'NOTE',now(),'Photo note','Private attachment',$3::jsonb,$4,$5,$6)",
      ["deletion-lifecycle-history", "deletion-lifecycle-bike", JSON.stringify(["private/deletion-lifecycle-history.jpg"]), user, "deletion-lifecycle-history-op", "deletion-lifecycle-history-hash"]);

    expect((await call("DELETE", "/motorcycles/deletion-lifecycle-bike", { expectedRevision: created.revision }, user)).status).toBe(204);
    const deleted = (await sql("select deleted_at, purge_at, revision from motorcycles where id=$1", ["deletion-lifecycle-bike"]))[0];
    expect(deleted.deleted_at).not.toBeNull();
    expect(deleted.purge_at).not.toBeNull();
    expect((await sql("select count(*)::int as n from maintenance_schedules where id=$1", ["deletion-lifecycle-schedule"]))[0].n).toBe(1);

    const recent = await call("GET", "/motorcycles/recently-deleted", undefined, user);
    expect(recent.status).toBe(200);
    expect(recent.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "deletion-lifecycle-bike", daysRemaining: expect.any(Number) }),
    ]));
    expect((await call("GET", "/motorcycles/deletion-lifecycle-bike", undefined, user)).status).toBe(404);

    await sql("delete from billing_subscriptions where user_id=$1", [user]);
    await sql("delete from billing_entitlements where user_id=$1 and kind='purchased_garage_slots'", [user]);
    const replacement = await bike(user, "deletion-lifecycle-replacement");
    const fullRestore = await call("POST", "/motorcycles/deletion-lifecycle-bike/restore", { expectedRevision: deleted.revision }, user);
    expect(fullRestore.status).toBe(409);
    expect(fullRestore.body).toMatchObject({ code: "GARAGE_CAPACITY_EXCEEDED" });
    expect((await call("DELETE", "/motorcycles/deletion-lifecycle-replacement", { expectedRevision: replacement.revision }, user)).status).toBe(204);

    const restored = await call("POST", "/motorcycles/deletion-lifecycle-bike/restore", { expectedRevision: deleted.revision }, user);
    expect(restored.status).toBe(200);
    expect(restored.body.deletedAt).toBeNull();
    expect((await call("GET", "/motorcycles/deletion-lifecycle-bike/maintenance-schedules", undefined, user)).status).toBe(200);
    const deviceA = await call("GET", "/sync/pull?cursor=0", undefined, user);
    const deviceB = await call("GET", "/sync/pull?cursor=0", undefined, user);
    for (const device of [deviceA, deviceB]) {
      expect(device.status).toBe(200);
      expect(device.body.changes).toEqual(expect.arrayContaining([
        expect.objectContaining({ entityId: "deletion-lifecycle-bike", operation: "upsert", payload: expect.objectContaining({ deletedAt: null }) }),
      ]));
    }

    expect((await call("DELETE", "/motorcycles/deletion-lifecycle-bike", { expectedRevision: restored.body.revision }, user)).status).toBe(204);
    const trashedAgain = (await sql("select revision from motorcycles where id=$1", ["deletion-lifecycle-bike"]))[0];
    expect((await call("DELETE", "/motorcycles/deletion-lifecycle-bike/permanent", { expectedRevision: trashedAgain.revision }, user)).status).toBe(400);
    expect((await call("DELETE", "/motorcycles/deletion-lifecycle-bike/permanent", { expectedRevision: trashedAgain.revision, confirmation: "DELETE" }, user)).status).toBe(204);
    expect((await sql("select count(*)::int as n from motorcycles where id=$1", ["deletion-lifecycle-bike"]))[0].n).toBe(0);
    expect((await sql("select count(*)::int as n from maintenance_schedules where id=$1", ["deletion-lifecycle-schedule"]))[0].n).toBe(0);
    expect((await sql("select count(*)::int as n from motorcycle_history_events where id=$1", ["deletion-lifecycle-history"]))[0].n).toBe(0);
    expect((await sql("select count(*)::int as n from motorcycle_identity_reservations where rahal_motorcycle_id=$1", [created.rahalMotorcycleId]))[0].n).toBe(1);
  });

  it("requires auth and isolates two owners across normal and sync routes", async () => {
    expect((await call("GET", "/motorcycles", undefined, "")).status).toBe(401);
    await bootstrap("owner-a");
    await bootstrap("owner-b");
    await bike("owner-a", "owner-a-bike");
    const otherOwnerBike = await bike("owner-b", "owner-b-bike");
    expect((await call("GET", "/motorcycles/owner-b-bike", undefined, "owner-a")).status).toBe(404);
    expect((await call("GET", `/motorcycles/${encodeURIComponent(otherOwnerBike.rahalMotorcycleId)}`, undefined, "owner-a")).status).toBe(404);
    expect((await call("PATCH", "/motorcycles/owner-b-bike", { nickname: "intrude" }, "owner-a")).status).toBe(404);
    expect((await call("DELETE", "/motorcycles/owner-b-bike", { expectedRevision: 1 }, "owner-a")).status).toBe(404);
    expect(await call("POST", "/sync/mutate", {
      operationId: "foreign", entityType: "motorcycle", entityId: "owner-b-bike", clearEpoch: 0,
      expectedRevision: 1, data: { manufacturer: "X", model: "X", modelYear: 1 },
    }, "owner-a")).toMatchObject({ status: 409, body: { code: "REVISION_CONFLICT" } });
    expect((await sql("select owner_id, nickname from motorcycles where id in ($1,$2) order by owner_id", ["owner-a-bike", "owner-b-bike"]))).toEqual([
      { owner_id: "owner-a", nickname: null }, { owner_id: "owner-b", nickname: null },
    ]);
  });

  it("does not let concurrent owners overwrite a colliding child ID", async () => {
    await bootstrap("collision-a");
    await bootstrap("collision-b");
    await bike("collision-a", "collision-bike-a");
    await bike("collision-b", "collision-bike-b");
    const [a, b] = await Promise.all([
      call("POST", "/sync/mutate", {
        operationId: "collision-a-op", entityType: "maintenance-schedule", entityId: "shared-child-id",
        motorcycleId: "collision-bike-a", clearEpoch: 0, data: { name: "Owner A" },
      }, "collision-a"),
      call("POST", "/sync/mutate", {
        operationId: "collision-b-op", entityType: "maintenance-schedule", entityId: "shared-child-id",
        motorcycleId: "collision-bike-b", clearEpoch: 0, data: { name: "Owner B" },
      }, "collision-b"),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const winner = a.status === 200
      ? { owner: "collision-a", bike: "collision-bike-a", name: "Owner A", loser: "collision-b" }
      : { owner: "collision-b", bike: "collision-bike-b", name: "Owner B", loser: "collision-a" };
    expect((await sql("select motorcycle_id, name from maintenance_schedules where id = $1", ["shared-child-id"]))[0])
      .toEqual({ motorcycle_id: winner.bike, name: winner.name });
    expect((await sql("select count(*)::int as n from sync_entities where owner_id = $1 and entity_id = $2", [winner.owner, "shared-child-id"]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from sync_entities where owner_id = $1 and entity_id = $2", [winner.loser, "shared-child-id"]))[0].n).toBe(0);
    expect((await sql("select count(*)::int as n from sync_operations where owner_id = $1 and operation_id = $2", [winner.loser, `${winner.loser}-op`]))[0].n).toBe(0);
  });

  it("assigns a permanent identity without trusting the client and never mutates it", async () => {
    const user = "identity-api-owner";
    await bootstrap(user);
    const requestedIdentity = "RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
    const create = {
      ...catalogMotorcycle(),
      operationId: "identity-api-create", rahalMotorcycleId: requestedIdentity,
    };
    const first = await call("POST", "/motorcycles", create, user);
    expect(first).toMatchObject({ status: 201 });
    expect(first.body).toMatchObject({
      engineSize: "UNKNOWN", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
    });
    expect(first.body.rahalMotorcycleId).toMatch(RAHAL_MOTORCYCLE_ID_PATTERN);
    expect(first.body.rahalMotorcycleId).not.toBe(requestedIdentity);
    const retry = await call("POST", "/motorcycles", create, user);
    expect(retry).toMatchObject({ status: 200, body: { rahalMotorcycleId: first.body.rahalMotorcycleId } });
    expect((await call("POST", "/motorcycles", { ...create, model: "CBR" }, user)).status).toBe(409);
    const identityUpdate = await call("PATCH", `/motorcycles/${first.body.id}`, {
      expectedRevision: first.body.revision, manufacturer: "Yamaha", model: "MT-07", modelYear: 2024,
      engineSize: "689 cc", currentMileage: 1234, nickname: "Updated", vin: "JYARM061000000000",
    }, user);
    expect(identityUpdate).toMatchObject({ status: 409, body: { code: "CATALOG_IDENTITY_IMMUTABLE" } });
    expect((await sql("select manufacturer, model, model_year, revision from motorcycles where id=$1", [first.body.id]))[0])
      .toEqual({ manufacturer: first.body.manufacturer, model: first.body.model, model_year: first.body.modelYear, revision: first.body.revision });
    expect((await sql("select count(*)::int as n from motorcycle_profile_change_events where motorcycle_id=$1", [first.body.id]))[0].n).toBe(0);
    const updated = await call("PATCH", `/motorcycles/${first.body.id}`, {
      expectedRevision: first.body.revision, nickname: "Updated", color: "blue",
      description: "Identity API test", vin: "JYARM061000000000", plateNumber: "ID-123",
    }, user);
    expect(updated).toMatchObject({
      status: 200,
      body: { rahalMotorcycleId: first.body.rahalMotorcycleId, revision: first.body.revision + 1, description: "Identity API test" },
    });
    expect(updated.body.manufacturer).toBe(first.body.manufacturer);
    expect(updated.body.model).toBe(first.body.model);
    expect(updated.body.modelYear).toBe(first.body.modelYear);
    expect((await sql("select count(*)::int as n from motorcycle_profile_change_events where motorcycle_id=$1", [first.body.id]))[0].n).toBe(5);
    expect((await sql("select count(*)::int as n, min(rahal_motorcycle_id) as rahal_motorcycle_id from motorcycles where id = $1", [first.body.id]))[0])
      .toEqual({ n: 1, rahal_motorcycle_id: first.body.rahalMotorcycleId });
    const listed = await call("GET", "/motorcycles", undefined, user);
    expect(listed.body).toEqual(expect.arrayContaining([expect.objectContaining({
      id: first.body.id, engineSize: "UNKNOWN", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
    })]));
    const legacyCompatible = await call("POST", "/motorcycles", {
      id: "identity-api-legacy-client",
      configurationId: TEST_CATALOG.id,
      manufacturer: TEST_CATALOG.manufacturer,
      model: TEST_CATALOG.model,
      modelYear: TEST_CATALOG.modelYear,
      engineSize: "500 cc",
      variant: TEST_CATALOG.variant,
      market: TEST_CATALOG.market,
    }, user);
    expect(legacyCompatible).toMatchObject({
      status: 201,
      body: { engineSize: "UNKNOWN", language: "UNKNOWN" },
    });
  });

  it("retries a generated identity collision without overwriting the original motorcycle", async () => {
    const user = "identity-collision-owner";
    await bootstrap(user);
    const existing = await bike(user, "identity-collision-existing");
    const { db, motorcyclesTable, motorcycleIdentityReservationsTable } = await import("@workspace/db");
    let calls = 0;
    const created = await db.transaction(async (tx) => insertMotorcycleWithIdentity({
      tx,
      tables: { motorcyclesTable, motorcycleIdentityReservationsTable },
      values: { id: "identity-collision-retry", ownerId: user, manufacturer: "Honda", model: "CB", modelYear: 2020 },
      identityGenerator: () => {
        calls += 1;
        return calls === 1 ? existing.rahalMotorcycleId : "RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB";
      },
    }));
    expect(calls).toBe(2);
    expect(created).toMatchObject({ created: true, row: { rahalMotorcycleId: "RAHAL-MC-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB" } });
    expect((await sql("select count(*)::int as n from motorcycles where rahal_motorcycle_id = $1", [existing.rahalMotorcycleId]))[0].n).toBe(1);
  });

  it("retains issued identities when ownership history blocks account erasure and never reuses them", async () => {
    const owner = "identity-erasure-owner";
    await bootstrap(owner);
    const original = await bike(owner, "identity-erasure-bike");
    expect(await call("DELETE", "/account", undefined, owner)).toMatchObject({
      status: 409, body: { code: "USE_ACCOUNT_DELETION_LIFECYCLE" },
    });
    expect((await sql("select count(*)::int as n from motorcycle_identity_reservations where rahal_motorcycle_id=$1", [original.rahalMotorcycleId]))[0].n).toBe(1);
    const nextOwner = "identity-erasure-next-owner";
    await bootstrap(nextOwner);
    const { db, motorcyclesTable, motorcycleIdentityReservationsTable } = await import("@workspace/db");
    let calls = 0;
    const replacement = await db.transaction(async (tx) => insertMotorcycleWithIdentity({
      tx,
      tables: { motorcyclesTable, motorcycleIdentityReservationsTable },
      values: { id: "identity-erasure-replacement", ownerId: nextOwner, manufacturer: "Honda", model: "CB", modelYear: 2020 },
      identityGenerator: () => {
        calls += 1;
        return calls === 1 ? original.rahalMotorcycleId : "RAHAL-MC-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC";
      },
    }));
    expect(replacement.row.rahalMotorcycleId).toBe("RAHAL-MC-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC");
    expect(calls).toBe(2);
  });

  it("maps legacy aliases to a canonical permanent identity across sync replay and devices", async () => {
    const user = "identity-sync-owner";
    await bootstrap(user);
    const mutation = {
      operationId: "identity-sync-create", entityType: "motorcycle", entityId: "legacy-device-a-key", clearEpoch: 0,
      data: catalogMotorcycle(),
    };
    const first = await call("POST", "/sync/mutate", mutation, user);
    const replay = await call("POST", "/sync/mutate", mutation, user);
    expect(first).toMatchObject({ status: 200 });
    expect(first.body.entity.rahalMotorcycleId).toMatch(RAHAL_MOTORCYCLE_ID_PATTERN);
    expect(first.body.entity.rahalMotorcycleId).not.toBe(mutation.entityId);
    expect(replay.body.entity.rahalMotorcycleId).toBe(first.body.entity.rahalMotorcycleId);
    const deviceB = await call("GET", "/motorcycles", undefined, user);
    expect(deviceB.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: mutation.entityId, rahalMotorcycleId: first.body.entity.rahalMotorcycleId }),
    ]));
    expect((await sql("select count(*)::int as n from motorcycles where id = $1", [mutation.entityId]))[0].n).toBe(1);
    const firstLegacy = await call("POST", "/account/migrate", {
      motorcycles: [{ id: "legacy-account-a", manufacturer: "Honda", model: "CB", modelYear: 2020 }],
    }, user);
    expect(firstLegacy).toMatchObject({ status: 200 });
    const canonical = firstLegacy.body.motorcycleMappings[0];
    expect(canonical.rahalMotorcycleId).toMatch(RAHAL_MOTORCYCLE_ID_PATTERN);
    const secondLegacy = await call("POST", "/account/migrate", {
      motorcycles: [{
        id: "legacy-account-b", rahalMotorcycleId: canonical.rahalMotorcycleId,
        manufacturer: "Honda", model: "CB", modelYear: 2020,
      }],
    }, user);
    expect(secondLegacy).toMatchObject({
      status: 200,
      body: { motorcycleMappings: [expect.objectContaining({ legacyMotorcycleId: "legacy-account-b", motorcycleId: canonical.motorcycleId, rahalMotorcycleId: canonical.rahalMotorcycleId })] },
    });
    expect((await sql("select count(*)::int as n from motorcycles where owner_id=$1 and rahal_motorcycle_id=$2", [user, canonical.rahalMotorcycleId]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from motorcycle_legacy_id_mappings where owner_id=$1 and motorcycle_id=$2", [user, canonical.motorcycleId]))[0].n).toBe(2);
  });

  it("is idempotent for duplicate mutation, rides, maintenance, and receipts", async () => {
    const user = "exactly-once";
    await bootstrap(user);
    await bike(user, "exact-bike");
    const normalRide = { id: "normal-ride", startedAt: "2024-01-01T00:00:00Z", distanceKm: "5.0", clientRequestId: "normal-client" };
    expect((await call("POST", "/motorcycles/exact-bike/rides", normalRide, user)).status).toBe(201);
    expect((await call("POST", "/motorcycles/exact-bike/rides", normalRide, user)).status).toBe(200);
    const ride = { operationId: "ride-once", entityType: "ride", entityId: "ride-once", motorcycleId: "exact-bike", clearEpoch: 0,
      data: { startedAt: "2024-01-01T00:00:00Z", distanceKm: "12.0", clientRequestId: "client-once" } };
    const firstRideSync = await call("POST", "/sync/mutate", ride, user);
    expect(firstRideSync.status).toBe(200);
    expect(firstRideSync.body.motorcycleRevision).toBe(3);
    const retriedRideSync = await call("POST", "/sync/mutate", ride, user);
    expect(retriedRideSync.status).toBe(200);
    expect(retriedRideSync.body.motorcycleRevision).toBe(3);
    expect((await sql("select count(*)::int as n from rides where motorcycle_id = $1", ["exact-bike"]))[0].n).toBe(2);
    expect(Number((await sql("select current_mileage from motorcycles where id = $1", ["exact-bike"]))[0].current_mileage)).toBe(17);
    const bikeSync = (await sql("select revision, payload from sync_entities where owner_id = $1 and entity_type = 'motorcycle' and entity_id = $2", [user, "exact-bike"]))[0];
    expect(bikeSync.revision).toBe(3);
    expect(Number(bikeSync.payload.currentMileage)).toBe(17);
    const maintenance = { operationId: "maintenance-once", entityType: "maintenance-schedule", entityId: "maintenance-once", motorcycleId: "exact-bike", clearEpoch: 0, data: { name: "Oil" } };
    expect((await call("POST", "/sync/mutate", maintenance, user)).status).toBe(200);
    expect((await call("POST", "/sync/mutate", maintenance, user)).status).toBe(200);
    expect((await sql("select count(*)::int as n from maintenance_schedules where id = $1", ["maintenance-once"]))[0].n).toBe(1);
    expect((await sql("select revision from sync_entities where owner_id = $1 and entity_id = $2", [user, "maintenance-once"]))[0].revision).toBe(1);
    const maintenanceRecord = {
      operationId: "maintenance-record-once", entityType: "maintenance-record",
      entityId: "maintenance-record-once", motorcycleId: "exact-bike", clearEpoch: 0,
      data: { scheduleId: "maintenance-once", completedMileage: 17, completedAt: "2024-01-02T00:00:00Z", notes: "done" },
    };
    expect((await call("POST", "/sync/mutate", maintenanceRecord, user)).status).toBe(200);
    expect((await call("POST", "/sync/mutate", maintenanceRecord, user)).status).toBe(200);
    expect((await sql("select count(*)::int as n from maintenance_records where id = $1", ["maintenance-record-once"]))[0].n).toBe(1);
    expect((await sql("select revision from sync_entities where owner_id = $1 and entity_id = $2", [user, "maintenance-record-once"]))[0].revision).toBe(1);
    expect((await sql("select name from maintenance_schedules where id = $1", ["maintenance-once"]))[0].name).toBe("Oil");
    const advanced = await call("POST", "/sync/mutate", {
      ...maintenance, operationId: "maintenance-advance", expectedRevision: 1,
      data: { name: "Oil", lastCompletedMileage: 17, nextMileage: 1017 },
    }, user);
    expect(advanced).toMatchObject({ status: 200, body: { revision: 2 } });
    const fetchedSchedules = await call("GET", "/motorcycles/exact-bike/maintenance-schedules", undefined, user);
    expect(fetchedSchedules.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "maintenance-once", revision: 2, lastCompletedMileage: 17, nextMileage: 1017 }),
    ]));
    const receipt = { operationId: "receipt", entityType: "motorcycle", entityId: "receipt-bike", clearEpoch: 0, data: catalogMotorcycle() };
    expect((await call("POST", "/sync/mutate", receipt, user)).status).toBe(200);
    expect((await call("POST", "/sync/mutate", receipt, user)).status).toBe(200);
    expect((await call("POST", "/sync/mutate", { ...receipt, data: { ...receipt.data, model: "Y" } }, user)).body.code).toBe("IDEMPOTENCY_HASH_MISMATCH");
    expect((await sql("select count(*)::int as n from sync_operations where owner_id = $1 and operation_id = $2", [user, "receipt"]))[0].n).toBe(1);
  });

  it("clears multiple entities, repeats safely, and supports post-clear create", async () => {
    const user = "clear-owner";
    await bootstrap(user);
    await bike(user, "clear-bike-1"); await bike(user, "clear-bike-2");
    await call("POST", "/sync/mutate", { operationId: "clear-child", entityType: "maintenance-schedule", entityId: "clear-child", motorcycleId: "clear-bike-1", clearEpoch: 0, data: { name: "Service" } }, user);
    const cleared = await call("POST", "/sync/clear", { operationId: "clear-1" }, user);
    expect(cleared.status).toBe(200);
    const repeated = await call("POST", "/sync/clear", { operationId: "clear-2" }, user);
    expect(repeated.status).toBe(200);
    expect((await call("POST", "/sync/mutate", { operationId: "clear-old", entityType: "motorcycle", entityId: "clear-bike-1", clearEpoch: 0, data: { manufacturer: "X", model: "X", modelYear: 1 } }, user)).body.code).toBe("CLEAR_EPOCH_CONFLICT");
    expect((await call("POST", "/sync/mutate", { operationId: "clear-new", entityType: "motorcycle", entityId: "clear-new", clearEpoch: repeated.body.clearEpoch, data: catalogMotorcycle() }, user)).status).toBe(200);
    expect((await sql("select count(*)::int as n from sync_changes where owner_id = $1 and operation = 'delete'", [user]))[0].n).toBeGreaterThanOrEqual(3);
  });

  it("returns only changes after a cursor and rejects invalid cursors", async () => {
    const user = "cursor-owner";
    await bootstrap(user);
    await bike(user, "cursor-bike");
    const first = await call("GET", "/sync/pull?cursor=0", undefined, user);
    const cursor = first.body.cursor;
    await bike(user, "cursor-bike-2");
    const later = await call("GET", `/sync/pull?cursor=${cursor}`, undefined, user);
    expect(later.body.changes.length).toBeGreaterThan(0);
    expect(later.body.changes.every((change: any) => change.cursor > cursor)).toBe(true);
    expect((await call("GET", "/sync/pull?cursor=-1", undefined, user)).status).toBe(400);
    expect((await call("GET", "/sync/pull?cursor=not-a-number", undefined, user)).status).toBe(400);
  });

  it("serializes concurrent updates and delete/update with consistent final state", async () => {
    const user = "race-owner";
    await bootstrap(user); await bike(user, "race-bike");
    const [a, b] = await Promise.all(["left", "right"].map((nickname) => call("POST", "/sync/mutate", {
      operationId: `race-${nickname}`, entityType: "motorcycle", entityId: "race-bike", clearEpoch: 0,
      expectedRevision: 1, data: { manufacturer: "Honda", model: "CB", modelYear: 2020, nickname },
    }, user)));
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const [deleted, update] = await Promise.all([
      call("POST", "/sync/mutate", { operationId: "race-delete", entityType: "motorcycle", entityId: "race-bike", clearEpoch: 0, expectedRevision: 2, operation: "delete" }, user),
      call("POST", "/sync/mutate", { operationId: "race-after", entityType: "motorcycle", entityId: "race-bike", clearEpoch: 0, expectedRevision: 2, data: { manufacturer: "Honda", model: "CB", modelYear: 2020, nickname: "after" } }, user),
    ]);
    expect([deleted.status, update.status].filter((status) => status === 200)).toHaveLength(1);
    const row = (await sql("select deleted_at, nickname, revision from motorcycles where id = $1", ["race-bike"]))[0];
    expect(row.revision).toBe(3);
    expect((await sql("select count(*)::int as n from sync_changes where owner_id = $1 and entity_id = $2", [user, "race-bike"]))[0].n).toBe(3);
    if (deleted.status === 200) expect(row.deleted_at).not.toBeNull();
    else expect(row.nickname).toBe("after");
  });

  it("synchronizes two independent device states and rejects a stale device", async () => {
    const user = "two-device-owner";
    await bootstrap(user);
    const clientA = { cursor: 0, entities: new Map<string, any>() };
    const clientB = { cursor: 0, entities: new Map<string, any>() };
    const pull = async (client: typeof clientA) => {
      const response = await call("GET", `/sync/pull?cursor=${client.cursor}`, undefined, user);
      expect(response.status).toBe(200);
      for (const change of response.body.changes) {
        if (change.operation === "delete") client.entities.delete(change.entityId);
        else client.entities.set(change.entityId, change.payload);
      }
      client.cursor = response.body.cursor;
    };
    const created = await call("POST", "/sync/mutate", {
      operationId: "device-a-create", entityType: "motorcycle", entityId: "device-bike",
      clearEpoch: 0, data: { ...catalogMotorcycle(), currentMileage: 0 },
    }, user);
    expect(created.status).toBe(200);
    await pull(clientB);
    expect(Number(clientB.entities.get("device-bike").currentMileage)).toBe(0);
    expect(clientB.entities.get("device-bike").rahalMotorcycleId).toBe(created.body.entity.rahalMotorcycleId);
    const updatedByB = await call("POST", "/sync/mutate", {
      operationId: "device-b-mileage", entityType: "motorcycle", entityId: "device-bike",
      clearEpoch: 0, expectedRevision: 1,
      data: { nickname: "Device B", color: "blue" },
    }, user);
    expect(updatedByB.status).toBe(200);
    await pull(clientA);
    expect(clientA.entities.get("device-bike")).toMatchObject({ nickname: "Device B", color: "blue" });
    expect(clientA.entities.get("device-bike").revision).toBe(2);
    const staleRevision = clientA.entities.get("device-bike").revision;
    const newerByB = await call("POST", "/sync/mutate", {
      operationId: "device-b-newer", entityType: "motorcycle", entityId: "device-bike",
      clearEpoch: 0, expectedRevision: staleRevision,
      data: { nickname: "Device B newer", color: "green" },
    }, user);
    expect(newerByB.status).toBe(200);
    const directMileageChange = await call("POST", "/sync/mutate", {
      operationId: "device-b-mileage-rejected", entityType: "motorcycle", entityId: "device-bike",
      clearEpoch: 0, expectedRevision: newerByB.body.revision,
      data: { currentMileage: 200 },
    }, user);
    expect(directMileageChange.status).toBe(409);
    expect(directMileageChange.body.code).toBe("PROFILE_FIELD_IMMUTABLE");
    const rejectedA = await call("POST", "/sync/mutate", {
      operationId: "device-a-stale", entityType: "motorcycle", entityId: "device-bike",
      clearEpoch: 0, expectedRevision: staleRevision,
      data: { nickname: "Device A stale", color: "red" },
    }, user);
    expect(rejectedA).toMatchObject({ status: 409, body: { code: "REVISION_CONFLICT" } });
    const deviceBike = (await sql("select nickname, color, current_mileage, revision from motorcycles where id = $1", ["device-bike"]))[0];
    expect(deviceBike).toMatchObject({ nickname: "Device B newer", color: "green", revision: 3 });
    expect(Number(deviceBike.current_mileage)).toBe(0);
    expect((await call("POST", "/sync/mutate", {
      operationId: "device-b-delete", entityType: "motorcycle", entityId: "device-bike",
      clearEpoch: 0, expectedRevision: newerByB.body.revision, operation: "delete",
    }, user)).status).toBe(200);
    await pull(clientA);
    expect(clientA.entities.has("device-bike")).toBe(false);
  });

  it("replays a reloaded offline outbox against the real API without duplicates, including delete", async () => {
    const user = "offline-owner";
    await bootstrap(user);
    const original = deviceStore();
    await appendHistoryOperation(original, user, {
      kind: "motorcycle", id: "offline-bike",
      value: { ...catalogMotorcycle(), id: "offline-bike" },
    });
    const persistedBeforeSend = new Map(original.values);
    const send = async (operation: any) => {
      const value = operation.value ?? {};
      const response = await call("POST", "/sync/mutate", {
        operationId: operation.operationId, entityType: "motorcycle", entityId: operation.id,
        operation: value.deletedAt ? "delete" : "upsert", clearEpoch: operation.clearEpoch ?? 0,
        expectedRevision: operation.expectedRevision,
        data: value.deletedAt ? undefined : value,
      }, user);
      if (response.status !== 200) throw new Error(JSON.stringify(response.body));
    };
    const reloaded = deviceStore(original.values);
    await drainHistoryOutbox(reloaded, user, send);
    expect(await readHistoryOutbox(reloaded, user)).toEqual([]);
    const replayAfterLostAck = deviceStore(persistedBeforeSend);
    await drainHistoryOutbox(replayAfterLostAck, user, send);
    expect((await sql("select count(*)::int as n from motorcycles where id = $1", ["offline-bike"]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from sync_changes where owner_id = $1 and entity_id = $2", [user, "offline-bike"]))[0].n).toBe(1);
    await appendHistoryOperation(reloaded, user, {
      kind: "motorcycle", id: "offline-bike", expectedRevision: 1,
      value: { id: "offline-bike", deletedAt: "2024-01-03T00:00:00Z" },
    });
    const reloadedDelete = deviceStore(reloaded.values);
    await drainHistoryOutbox(reloadedDelete, user, send);
    expect((await sql("select deleted_at from motorcycles where id = $1", ["offline-bike"]))[0].deleted_at).not.toBeNull();
  });

  it("retries an image continuation after committed-response loss without blocking or duplication", async () => {
    const user = "image-retry-owner";
    await bootstrap(user);
    const original = deviceStore();
    await appendHistoryOperation(original, user, {
      kind: "motorcycle", id: "image-bike",
       value: { ...catalogMotorcycle(), id: "image-bike", year: "2020", mileage: 0, imageUri: "file://bike.jpg" },
    });
    await drainHistoryOutbox(original, user, async (operation: any) => {
      const value = operation.value;
      const base = await call("POST", "/sync/mutate", {
        operationId: operation.operationId, entityType: "motorcycle", entityId: operation.id,
        clearEpoch: 0, data: {
          configurationId: value.configurationId, manufacturer: value.manufacturer, model: value.model,
          modelYear: Number(value.year), variant: value.variant, market: value.market, currentMileage: value.mileage,
        },
      }, user);
      expect(base.status).toBe(200);
      const expiresAt = "2099-01-01T00:00:00Z";
      await sql(`insert into private_upload_claims
        (id, owner_id, motorcycle_id, object_path, mime_type, declared_size, status, actual_size, detected_mime_type, completed_at, expires_at)
        values ($1,$2,$3,$4,$5,128,'COMPLETED',128,'image/jpeg',now(),$6)`, [
        "image-claim", user, "image-bike", "/objects/uploads/imagebikejpg", "image/jpeg", expiresAt,
      ]);
      await appendHistoryOperation(original, user, {
        ...operation, expectedRevision: base.body.revision,
        value: { ...value, imageUrl: "/objects/uploads/imagebikejpg", imageClaimId: "image-claim", imageClaimExpiresAt: expiresAt },
      });
      throw new Error("connection lost before continuation");
    });
    const continuation = deviceStore(original.values);
    let loseCommittedResponse = true;
    const sendContinuation = async (operation: any) => {
      const value = operation.value;
      const response = await call("POST", `/motorcycles/${operation.id}/photo`, {
        operationId: operation.operationId, claimId: value.imageClaimId,
        expectedRevision: operation.expectedRevision,
      }, user);
      expect(response.status).toBe(201);
      if (loseCommittedResponse) {
        loseCommittedResponse = false;
        throw new Error("response lost after commit");
      }
    };
    await drainHistoryOutbox(continuation, user, sendContinuation);
    expect(await readHistoryOutbox(continuation, user)).toHaveLength(1);
    const reloaded = deviceStore(continuation.values);
    await drainHistoryOutbox(reloaded, user, sendContinuation);
    expect(await readHistoryOutbox(reloaded, user)).toEqual([]);
    expect((await sql("select image_url, revision from motorcycles where id = $1", ["image-bike"]))[0])
      .toEqual({ image_url: "/objects/uploads/imagebikejpg", revision: 2 });
    expect((await sql("select count(*)::int as n from motorcycle_assets where owner_id = $1 and motorcycle_id = $2", [user, "image-bike"]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from motorcycle_profile_change_events where owner_id = $1 and motorcycle_id = $2 and field_name='photoAsset'", [user, "image-bike"]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from sync_changes where owner_id = $1 and entity_id = $2", [user, "image-bike"]))[0].n).toBe(2);
    expect((await sql("select consumed_at from private_upload_claims where id = $1", ["image-claim"]))[0].consumed_at).not.toBeNull();
  });

  it("retries interrupted local-to-cloud migration without duplicates or cloud overwrite", async () => {
    const user = "migration-retry-owner";
    await bootstrap(user);
    const motorcycle = { id: "local-bike", manufacturer: "Honda", model: "CB", year: "2020", mileage: 10, nickname: "local" };
    const first = await call("POST", "/account/migrate", { motorcycles: [motorcycle] }, user);
    expect(first.status).toBe(200);
    const cloudId = `${user}:local-bike`;
    const cloud = await call("PATCH", `/motorcycles/${encodeURIComponent(cloudId)}`, { expectedRevision: 1, nickname: "cloud-newer" }, user);
    expect(cloud.status).toBe(200);
    const fullPayload = {
      motorcycles: [{ ...motorcycle, nickname: "stale-local" }],
      schedules: [{ id: "local-schedule", motorcycleId: "local-bike", name: "Oil" }],
      records: [{ id: "local-record", motorcycleId: "local-bike", scheduleId: "local-schedule", completedMileage: 10, completedAt: "2024-01-01T00:00:00Z" }],
      rides: [{ id: "local-ride", motorcycleId: "local-bike", startedAt: "2024-01-01T00:00:00Z", distanceKm: 5 }],
    };
    expect((await call("POST", "/account/migrate", fullPayload, user)).status).toBe(200);
    expect((await call("POST", "/account/migrate", fullPayload, user)).status).toBe(200);
    const migratedBike = (await sql("select count(*)::int as n, max(nickname) as nickname, min(rahal_motorcycle_id) as rahal_motorcycle_id from motorcycles where id = $1", [cloudId]))[0];
    expect(migratedBike).toMatchObject({ n: 1, nickname: "cloud-newer" });
    expect(migratedBike.rahal_motorcycle_id).toMatch(RAHAL_MOTORCYCLE_ID_PATTERN);
    expect((await sql("select count(*)::int as n from rides where motorcycle_id = $1", [cloudId]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from maintenance_schedules where motorcycle_id = $1", [cloudId]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from maintenance_records where motorcycle_id = $1", [cloudId]))[0].n).toBe(1);
  });

  it("does not allow stale migration data to reappear after clear", async () => {
    const user = "cleared-migration-owner";
    await bootstrap(user);
    expect((await call("POST", "/sync/clear", { operationId: "clear-before-migration" }, user)).status).toBe(200);
    const migration = await call("POST", "/account/migrate", {
      motorcycles: [{ id: "stale-local-bike", manufacturer: "Honda", model: "CB", year: "2020", mileage: 1 }],
    }, user);
    expect(migration.status).toBe(409);
    expect((await sql("select count(*)::int as n from motorcycles where owner_id = $1", [user]))[0].n).toBe(0);
  });

  it("covers the real PostgreSQL ownership transfer lifecycle and retention guard", async () => {
    const source = "phase4-transfer-source";
    const recipient = "phase4-transfer-recipient";
    await bootstrap(source);
    await bootstrap(recipient);
    const created = await bike(source, "phase4-transfer-bike");
    const issued = await call("POST", `/motorcycles/${created.id}/transfer-credentials`, {
      operationId: "phase4-issue", expiresInMinutes: 60,
    }, source);
    expect(issued).toMatchObject({
      status: 201,
      body: { credentialAvailable: true, motorcycle: { id: created.id, rahalMotorcycleId: created.rahalMotorcycleId } },
    });
    const plaintext = issued.body.credential;
    expect(plaintext).toMatch(/^RAHAL-XFER-[A-Za-z0-9_-]{43}$/);
    const replay = await call("POST", `/motorcycles/${created.id}/transfer-credentials`, {
      operationId: "phase4-issue", expiresInMinutes: 60,
    }, source);
    expect(replay).toMatchObject({ status: 200, body: { credentialAvailable: false } });
    expect(replay.body.credential).toBeUndefined();

    const stored = (await sql("select credential_hash from motorcycle_transfer_credentials where id = $1", [issued.body.credentialId]))[0];
    expect(stored.credential_hash).not.toBe(plaintext);
    expect(stored.credential_hash).toMatch(/^[a-f0-9]{64}$/);
    const listed = await call("GET", `/motorcycles/${created.id}/transfer-credentials`, undefined, source);
    expect(listed.status).toBe(200);
    expect(JSON.stringify(listed.body)).not.toContain(plaintext);
    expect(JSON.stringify(listed.body)).not.toContain("credentialHash");

    expect(await call("POST", "/ownership/transfers/validate", { credential: plaintext }, source))
      .toMatchObject({ status: 409, body: { code: "TRANSFER_RECIPIENT_REQUIRED" } });
    expect(await call("POST", "/ownership/transfers/validate", { credential: plaintext }, recipient))
      .toMatchObject({ status: 200, body: { credentialId: issued.body.credentialId, motorcycle: { id: created.id } } });
    const confirmed = await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, {
      credential: plaintext, operationId: "phase4-confirm",
    }, recipient);
    expect(confirmed).toMatchObject({
      status: 200,
      body: { status: "COMPLETED", motorcycle: { id: created.id, rahalMotorcycleId: created.rahalMotorcycleId } },
    });
    expect((await call("GET", "/motorcycles", undefined, recipient)).body)
      .toEqual(expect.arrayContaining([expect.objectContaining({ id: created.id, rahalMotorcycleId: created.rahalMotorcycleId })]));
    expect(await call("POST", "/sync/mutate", {
      operationId: "phase4-stale-source", entityType: "motorcycle", entityId: created.id,
      clearEpoch: 0, expectedRevision: created.revision,
      data: { manufacturer: "Honda", model: "CB", modelYear: 2020, nickname: "stale" },
    }, source)).toMatchObject({ status: 409, body: { code: "REVISION_CONFLICT" } });

    expect((await sql("select count(*)::int as n from motorcycle_ownerships where motorcycle_id = $1", [created.id]))[0].n).toBe(2);
    expect((await sql("select count(*)::int as n from motorcycle_ownerships where motorcycle_id = $1 and status = 'HISTORICAL'", [created.id]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from motorcycle_ownerships where motorcycle_id = $1 and status = 'CURRENT' and owner_id = $2", [created.id, recipient]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from audit_logs where motorcycle_id = $1 and action in ('TRANSFER_CREDENTIAL_CREATED', 'OWNERSHIP_TRANSFER_COMPLETED', 'OWNERSHIP_ACCEPTED')", [created.id]))[0].n).toBe(3);
    expect((await call("DELETE", "/account", undefined, source)).body.code).toBe("USE_ACCOUNT_DELETION_LIFECYCLE");
    expect((await call("DELETE", "/account", undefined, recipient)).body.code).toBe("USE_ACCOUNT_DELETION_LIFECYCLE");
  });

  it("rejects revoked and expired transfer credentials", async () => {
    const source = "phase4-unavailable-source";
    const recipient = "phase4-unavailable-recipient";
    await bootstrap(source);
    await bootstrap(recipient);
    const revokedBike = await bike(source, "phase4-revoked-bike");
    const revoked = await call("POST", `/motorcycles/${revokedBike.id}/transfer-credentials`, {
      operationId: "phase4-revoke-issue", expiresInMinutes: 60,
    }, source);
    expect((await call("DELETE", `/motorcycles/${revokedBike.id}/transfer-credentials/${revoked.body.credentialId}`, {
      operationId: "phase4-revoke",
    }, source)).status).toBe(200);
    expect(await call("POST", "/ownership/transfers/validate", { credential: revoked.body.credential }, recipient))
      .toMatchObject({ status: 409, body: { code: "TRANSFER_CREDENTIAL_UNAVAILABLE" } });

    const expiredBike = await bike(source, "phase4-expired-bike");
    const expired = await call("POST", `/motorcycles/${expiredBike.id}/transfer-credentials`, {
      operationId: "phase4-expire-issue", expiresInMinutes: 5,
    }, source);
    await sql("update motorcycle_transfer_credentials set created_at = now() - interval '10 minutes', expires_at = now() - interval '1 minute' where id = $1", [expired.body.credentialId]);
    expect(await call("POST", "/ownership/transfers/validate", { credential: expired.body.credential }, recipient))
      .toMatchObject({ status: 409, body: { code: "TRANSFER_CREDENTIAL_UNAVAILABLE" } });
    expect((await call("GET", `/motorcycles/${expiredBike.id}/transfer-credentials`, undefined, source)).body)
      .toEqual(expect.arrayContaining([expect.objectContaining({ credentialId: expired.body.credentialId, status: "EXPIRED" })]));
  });

  it("allows exactly one competing recipient confirmation", async () => {
    const source = "phase4-race-source";
    const recipientA = "phase4-race-recipient-a";
    const recipientB = "phase4-race-recipient-b";
    await bootstrap(source);
    await bootstrap(recipientA);
    await bootstrap(recipientB);
    const created = await bike(source, "phase4-race-bike");
    const issued = await call("POST", `/motorcycles/${created.id}/transfer-credentials`, {
      operationId: "phase4-race-issue", expiresInMinutes: 60,
    }, source);
    const [a, b] = await Promise.all([recipientA, recipientB].map((user, index) => call(
      "POST", `/ownership/transfers/${issued.body.credentialId}/confirm`,
      { credential: issued.body.credential, operationId: `phase4-race-confirm-${index}` }, user,
    )));
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const winner = a.status === 200 ? recipientA : recipientB;
    expect((await sql("select owner_id from motorcycles where id = $1", [created.id]))[0].owner_id).toBe(winner);
    expect((await sql("select count(*)::int as n from motorcycle_ownerships where motorcycle_id = $1 and status = 'CURRENT'", [created.id]))[0].n).toBe(1);
  });

  it("creates operator knowledge with durable provenance and rejects ordinary-user mutation", async () => {
    await operatorBootstrap();
    await bootstrap("phase5-ordinary");
    const content = "Honda CB 2020 owner manual, page 14.";
    const created = await source("phase5-source-create", content, {
      documentIdentifier: "CB-2020-OM",
      publicationDate: "2020-02-01T00:00:00Z",
      retrievedAt: "2024-01-02T00:00:00Z",
      market: "US",
      language: "en",
      variant: "Standard",
    });
    expect(created).toMatchObject({
      sourceType: "OWNER_MANUAL", provenanceType: "MANUAL_UPLOAD",
      manufacturer: "Honda", model: "CB", modelYear: 2020,
      market: "US", language: "en", variant: "Standard",
      contentChecksum: checksum(content), checksumAlgorithm: "SHA256",
      documentIdentifier: "CB-2020-OM",
    });
    expect((await sql(
      "select provenance_type, content_checksum, checksum_algorithm, document_identifier from motorcycle_sources where id = $1",
      [created.id],
    ))[0]).toEqual({
      provenance_type: "MANUAL_UPLOAD", content_checksum: checksum(content),
      checksum_algorithm: "SHA256", document_identifier: "CB-2020-OM",
    });

    const duplicate = await call("POST", "/knowledge/sources", {
      operationId: "phase5-source-duplicate", sourceType: "OWNER_MANUAL",
      provenanceType: "MANUAL_UPLOAD", manufacturer: "Honda", model: "CB",
      modelYear: 2020, title: "Duplicate source", market: "US", language: "en",
      variant: "Standard", content,
    }, knowledgeOperator);
    expect(duplicate).toMatchObject({ status: 409, body: { code: "DUPLICATE_CONTENT" } });
    expect(await call("POST", "/knowledge/sources", {
      operationId: "phase5-ordinary-write", sourceType: "OWNER_MANUAL",
      provenanceType: "MANUAL_UPLOAD", manufacturer: "Honda", model: "CB",
      modelYear: 2020, title: "Denied", content: "ordinary user must not write",
    }, "phase5-ordinary")).toMatchObject({
      status: 403, body: { code: "KNOWLEDGE_OPERATOR_REQUIRED" },
    });
    expect(await call("PATCH", `/knowledge/sources/${created.id}`, {
      operationId: "phase5-ordinary-status", status: "RETIRED",
    }, "phase5-ordinary")).toMatchObject({
      status: 403, body: { code: "KNOWLEDGE_OPERATOR_REQUIRED" },
    });
  });

  it("returns only exact owner-scoped applicability across year, market, language, variant, and catalog links", async () => {
    await operatorBootstrap();
    await bootstrap("phase5-scope-a");
    await bootstrap("phase5-scope-b");
    const bikeA = await bike("phase5-scope-a", "phase5-scope-bike-a");
    const bikeB = await bike("phase5-scope-b", "phase5-scope-bike-b");
    const catalog = await source("phase5-scope-catalog", "catalog exact applicability", { market: "US", language: "en", variant: "Standard" });
    const wrongVariant = await source("phase5-scope-variant", "catalog wrong variant", { market: "US", language: "en", variant: "Touring" });
    const wrongMarket = await source("phase5-scope-market", "catalog wrong market", { market: "EU", language: "en", variant: "Standard" });
    const wrongLanguage = await source("phase5-scope-language", "catalog wrong language", { market: "US", language: "fr", variant: "Standard" });
    const wrongYear = await source("phase5-scope-year", "catalog wrong year", { modelYear: 2021 });
    const before = (await sql(
      "select manufacturer, model, model_year, current_mileage, nickname, vin from motorcycles where id = $1",
      [bikeA.id],
    ))[0];
    const linkedA = await source("phase5-scope-linked-a", "owner A linked source", { motorcycleId: bikeA.id });
    const linkedB = await source("phase5-scope-linked-b", "owner B linked source", { motorcycleId: bikeB.id });

    const listedA = await call(
      "GET",
      `/motorcycles/${bikeA.id}/manufacturer-sources`,
      undefined,
      "phase5-scope-a",
    );
    expect(listedA.status).toBe(200);
    expect(listedA.body.map((row: any) => row.id)).toContain(linkedA.id);
    expect(listedA.body.every((row: any) =>
      row.market === "UNKNOWN" && row.language === "UNKNOWN" && (row.variant ?? "UNKNOWN") === "UNKNOWN",
    )).toBe(true);
    expect(listedA.body.map((row: any) => row.id)).not.toEqual(expect.arrayContaining([
      wrongVariant.id, wrongMarket.id, wrongLanguage.id, wrongYear.id, linkedB.id,
    ]));
    const listedB = await call(
      "GET",
      `/motorcycles/${bikeB.id}/manufacturer-sources`,
      undefined,
      "phase5-scope-b",
    );
    expect(listedB.body.map((row: any) => row.id)).toContain(linkedB.id);
    expect(listedB.body.every((row: any) =>
      row.market === "UNKNOWN" && row.language === "UNKNOWN" && (row.variant ?? "UNKNOWN") === "UNKNOWN",
    )).toBe(true);
    expect(listedB.body.map((row: any) => row.id)).not.toContain(linkedA.id);
    expect((await call(
      "GET",
      `/motorcycles/${bikeA.id}/manufacturer-sources?market=US&language=en&variant=Standard`,
      undefined,
      "phase5-scope-a",
    )).body.map((row: any) => row.id)).toContain(catalog.id);
    expect((await call(
      "GET",
      `/motorcycles/${bikeA.id}/manufacturer-sources?market=US&language=en&variant=Standard`,
      undefined,
      "phase5-scope-a",
    )).body.every((row: any) =>
      row.market === "US" && row.language === "en" && row.variant === "Standard",
    )).toBe(true);
    expect(await call(
      "GET",
      `/motorcycles/${bikeA.id}/manufacturer-sources?market=US`,
      undefined,
      "phase5-scope-a",
    )).toMatchObject({ status: 400, body: { code: "INVALID_APPLICABILITY_CONTEXT" } });
    expect((await call("GET", `/knowledge/sources/${linkedB.id}`, undefined, knowledgeOperator)).status).toBe(404);
    expect((await call("GET", `/knowledge/sources/${catalog.id}`, undefined, knowledgeOperator)).status).toBe(200);
    expect((await sql(
      "select manufacturer, model, model_year, current_mileage, nickname, vin from motorcycles where id = $1",
      [bikeA.id],
    ))[0]).toEqual(before);
  });

  it("retains immutable source history and exposes lifecycle, citation, fact, conflict, and provenance reads", async () => {
    await operatorBootstrap();
    const sourceContent = "CB service interval: 6,000 km.";
    const created = await source("phase5-history-source", sourceContent, {
      verificationState: "VERIFIED", provenanceType: "URL_RETRIEVED", url: "https://example.test/history-source",
    });
    const version1 = await call("POST", `/knowledge/sources/${created.id}/versions`, {
      operationId: "phase5-history-version-1", content: sourceContent,
      effectiveAt: "2020-01-01T00:00:00Z", contentSizeBytes: sourceContent.length,
      verificationState: "VERIFIED",
    }, knowledgeOperator);
    expect(version1).toMatchObject({
      status: 201, body: { sourceId: created.id, versionNumber: 1, contentChecksum: checksum(sourceContent) },
    });
    expect(await call("POST", `/knowledge/sources/${created.id}/versions/${version1.body.id}/chunks`, {
      operationId: "phase5-history-child-trust-escalation", chunkIndex: 99, text: "untrusted official claim",
      verificationState: "OFFICIAL_SOURCE",
    }, knowledgeOperator)).toMatchObject({
      status: 400, body: { code: "INVALID_VERIFICATION_PROVENANCE" },
    });
    const version2Content = "CB service interval: 5,000 km.";
    const version2 = await call("POST", `/knowledge/sources/${created.id}/versions`, {
      operationId: "phase5-history-version-2", content: version2Content,
      effectiveAt: "2021-01-01T00:00:00Z", contentSizeBytes: version2Content.length,
    }, knowledgeOperator);
    expect(version2).toMatchObject({ status: 201, body: { sourceId: created.id, versionNumber: 2 } });
    expect(await call("POST", `/knowledge/sources/${created.id}/versions`, {
      operationId: "phase5-history-version-duplicate", content: version2Content,
    }, knowledgeOperator)).toMatchObject({ status: 409, body: { code: "DUPLICATE_CONTENT" } });

    const chunk = await call("POST", `/knowledge/sources/${created.id}/versions/${version1.body.id}/chunks`, {
      operationId: "phase5-history-chunk", chunkIndex: 0, text: "Service interval is 6,000 km.",
      heading: "Maintenance schedule", pageNumber: 14, startOffset: 120, endOffset: 150,
      verificationState: "SYSTEM_EXTRACTED",
    }, knowledgeOperator);
    expect(chunk).toMatchObject({
      status: 201,
      body: {
        sourceVersionId: version1.body.id, chunkIndex: 0, heading: "Maintenance schedule",
        pageNumber: 14, startOffset: 120, endOffset: 150, verificationState: "SYSTEM_EXTRACTED",
      },
    });
    const applicability = {
      manufacturer: "Honda", model: "CB", modelYear: 2020,
      engineSize: "UNKNOWN", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
    };
    const fact = await call("POST", `/knowledge/sources/${created.id}/versions/${version1.body.id}/facts`, {
      operationId: "phase5-history-fact", factType: "service_interval", applicability,
      valueNumeric: 6000, unit: "km", confidence: 0.98, sourceExcerpt: "Service interval is 6,000 km.",
      sourceChunkId: chunk.body.id, verificationState: "VERIFIED",
    }, knowledgeOperator);
    expect(fact).toMatchObject({
      status: 201,
      body: {
        sourceId: created.id, sourceVersionId: version1.body.id, sourceChunkId: chunk.body.id,
        valueNumeric: "6000.00000000", unit: "km", confidence: "0.9800", applicability,
        verificationState: "VERIFIED",
      },
    });
    const conflictingFact = await call("POST", `/knowledge/sources/${created.id}/versions/${version2.body.id}/facts`, {
      operationId: "phase5-history-conflicting-fact", factType: "service_interval",
      applicability, valueText: "5,000 km", unit: "km", confidence: 0.75,
      sourceExcerpt: "CB service interval: 5,000 km.",
    }, knowledgeOperator);
    expect(conflictingFact.status).toBe(201);
    const conflict = await call("POST", "/knowledge/conflicts", {
      operationId: "phase5-history-conflict", factId: fact.body.id,
      conflictingFactId: conflictingFact.body.id, conflictType: "VALUE_DISAGREEMENT",
      status: "OPEN", rationale: "Two retained manual versions disagree",
    }, knowledgeOperator);
    expect(conflict).toMatchObject({ status: 201, body: { factId: fact.body.id, conflictingFactId: conflictingFact.body.id, status: "OPEN" } });

    expect(await call("GET", `/knowledge/sources/${created.id}`, undefined, ""))
      .toMatchObject({ status: 401 });
    await bootstrap("phase5-history-reader");
    expect((await call("GET", `/knowledge/sources/${created.id}/provenance`, undefined, knowledgeOperator)).body)
      .toMatchObject({ source: expect.objectContaining({ id: created.id }), versions: expect.arrayContaining([
        expect.objectContaining({ id: version1.body.id, versionNumber: 1 }),
        expect.objectContaining({ id: version2.body.id, versionNumber: 2 }),
      ]) });
    expect((await call("GET", `/knowledge/sources/${created.id}/versions`, undefined, knowledgeOperator)).body).toHaveLength(2);
    expect((await call("GET", `/knowledge/sources/${created.id}/versions/${version1.body.id}`, undefined, knowledgeOperator)).body.id)
      .toBe(version1.body.id);
    expect((await call("GET", `/knowledge/sources/${created.id}/versions/${version1.body.id}/chunks`, undefined, knowledgeOperator)).body)
      .toEqual([expect.objectContaining({ id: chunk.body.id, pageNumber: 14 })]);
    expect((await call("GET", `/knowledge/sources/${created.id}/versions/${version1.body.id}/facts`, undefined, knowledgeOperator)).body)
      .toEqual([expect.objectContaining({ id: fact.body.id, sourceChunkId: chunk.body.id, unit: "km" })]);
    expect((await call("GET", `/knowledge/sources/${created.id}/conflicts`, undefined, knowledgeOperator)).body)
      .toEqual([expect.objectContaining({ factId: fact.body.id, conflictingFactId: conflictingFact.body.id })]);

    expect(await call("PATCH", `/knowledge/sources/${created.id}/versions/${version2.body.id}`, {
      operationId: "phase5-history-version-immutable", status: "SUPERSEDED",
      contentChecksum: checksum("must not overwrite"),
    }, knowledgeOperator)).toMatchObject({ status: 200, body: { status: "SUPERSEDED" } });
    expect((await call("GET", `/knowledge/sources/${created.id}/versions/${version2.body.id}`, undefined, knowledgeOperator)).body.contentChecksum)
      .toBe(checksum(version2Content));
    expect(await call("PATCH", `/knowledge/sources/${created.id}/versions/${version2.body.id}/status`, {
      operationId: "phase5-history-version-retire", status: "RETIRED",
    }, knowledgeOperator)).toMatchObject({ status: 200, body: { status: "RETIRED" } });
    expect(await call("PATCH", `/knowledge/sources/${created.id}/status`, {
      operationId: "phase5-history-source-retire", status: "SUPERSEDED",
    }, knowledgeOperator)).toMatchObject({ status: 200, body: { status: "SUPERSEDED" } });
    expect((await sql("select count(*)::int as n from manufacturer_source_versions where source_id = $1", [created.id]))[0].n).toBe(2);
  });

  it("rejects invalid metadata and direct PostgreSQL orphan/check violations without changing motorcycle fields", async () => {
    await operatorBootstrap();
    await bootstrap("phase5-constraint-owner");
    const ownedBike = await bike("phase5-constraint-owner", "phase5-constraint-bike");
    expect(await call("POST", "/knowledge/sources", {
      operationId: "phase5-invalid-provenance", sourceType: "OWNER_MANUAL",
      provenanceType: "URL_RETRIEVED", manufacturer: "Honda", model: "CB",
      modelYear: 2020, title: "Missing URL", content: "invalid provenance",
    }, knowledgeOperator)).toMatchObject({ status: 400, body: { code: "INVALID_PROVENANCE" } });
    expect(await call("POST", "/knowledge/sources", {
      operationId: "phase5-invalid-year", sourceType: "OWNER_MANUAL",
      provenanceType: "MANUAL_UPLOAD", manufacturer: "Honda", model: "CB",
      modelYear: 1884, title: "Invalid year", content: "invalid year",
    }, knowledgeOperator)).toMatchObject({ status: 400, body: { code: "INVALID_APPLICABILITY" } });
    expect(await call("POST", "/knowledge/sources", {
      operationId: "phase5-invalid-checksum", sourceType: "OWNER_MANUAL",
      provenanceType: "MANUAL_UPLOAD", manufacturer: "Honda", model: "CB",
      modelYear: 2020, title: "Checksum mismatch", content: "real content",
      contentChecksum: "0000000000000000000000000000000000000000000000000000000000000000",
    }, knowledgeOperator)).toMatchObject({ status: 400, body: { code: "CHECKSUM_MISMATCH" } });
    expect(await call("POST", "/knowledge/sources", {
      operationId: "phase5-invalid-source-type", sourceType: "NOT_A_SOURCE",
      provenanceType: "MANUAL_UPLOAD", manufacturer: "Honda", model: "CB",
      modelYear: 2020, title: "Invalid type", content: "invalid type",
    }, knowledgeOperator)).toMatchObject({ status: 400, body: { code: "INVALID_METADATA" } });
    expect(await call("POST", "/knowledge/sources", {
      operationId: "phase5-invalid-verification", sourceType: "OWNER_MANUAL",
      provenanceType: "MANUAL_UPLOAD", manufacturer: "Honda", model: "CB",
      modelYear: 2020, title: "Invalid verification", content: "invalid verification",
      verificationState: "NOT_A_STATE",
    }, knowledgeOperator)).toMatchObject({ status: 400, body: { code: "INVALID_METADATA" } });
    expect(await call("POST", "/knowledge/sources", {
      operationId: "phase5-invalid-verification-provenance", sourceType: "OWNER_MANUAL",
      provenanceType: "MANUAL_UPLOAD", manufacturer: "Honda", model: "CB",
      modelYear: 2020, title: "Invalid verified provenance", content: "invalid verified provenance",
      verificationState: "VERIFIED",
    }, knowledgeOperator)).toMatchObject({ status: 400, body: { code: "INVALID_VERIFICATION_PROVENANCE" } });
    expect(await call("POST", "/knowledge/sources", {
      operationId: "phase5-invalid-linked-applicability", sourceType: "OWNER_MANUAL",
      provenanceType: "MANUAL_UPLOAD", manufacturer: "Yamaha", model: "CB",
      modelYear: 2020, title: "Wrong linked identity", content: "wrong linked identity",
      motorcycleId: ownedBike.id,
    }, knowledgeOperator)).toMatchObject({ status: 400, body: { code: "INVALID_APPLICABILITY" } });

    const before = (await sql(
      "select manufacturer, model, model_year, engine_size, current_mileage, nickname, vin from motorcycles where id = $1",
      [ownedBike.id],
    ))[0];
    const valid = await source("phase5-constraint-valid", "valid source for constraints", { motorcycleId: ownedBike.id });
    const version = await call("POST", `/knowledge/sources/${valid.id}/versions`, {
      operationId: "phase5-constraint-version", content: "valid source for constraints",
    }, knowledgeOperator);
    expect(version.status).toBe(201);
    expect(await call("PATCH", `/knowledge/sources/${valid.id}`, {
      operationId: "phase5-invalid-status", status: "INVALID",
    }, knowledgeOperator)).toMatchObject({ status: 400, body: { code: "INVALID_METADATA" } });
    expect((await sql(
      "select manufacturer, model, model_year, engine_size, current_mileage, nickname, vin from motorcycles where id = $1",
      [ownedBike.id],
    ))[0]).toEqual(before);

    await expect(sql(
      "insert into manufacturer_source_versions (id, source_id, version_number, content_checksum) values ($1, $2, 1, $3)",
      ["phase5-orphan-version", "phase5-missing-source", checksum("orphan")],
    )).rejects.toThrow();
    await expect(sql(
      "insert into manufacturer_extracted_chunks (id, source_version_id, chunk_index, text) values ($1, $2, -1, 'bad')",
      ["phase5-invalid-chunk", version.body.id],
    )).rejects.toThrow();
    await expect(sql(
      "insert into manufacturer_facts (id, source_id, source_version_id, applicability) values ($1, $2, $3, $4)",
      ["phase5-invalid-fact", valid.id, version.body.id, JSON.stringify({})],
    )).rejects.toThrow();
    const factRow = await sql(
      "insert into manufacturer_facts (id, source_id, source_version_id, fact_type, applicability, value_text, evidence_layer, evidence_level) values ($1, $2, $3, 'x', $4, 'x', 'DOCUMENTARY', 'DOCUMENTARY') returning id",
      ["phase5-constraint-fact", valid.id, version.body.id, JSON.stringify({
        manufacturer: "Honda", model: "CB", modelYear: 2020,
        engineSize: "UNKNOWN", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
      })],
    );
    await expect(sql(
      "update motorcycle_sources set provenance_type = 'UNKNOWN', verification_state = 'UNVERIFIED' where id = $1",
      [valid.id],
    )).rejects.toThrow();
    await expect(sql("delete from motorcycle_sources where id = $1", [valid.id])).rejects.toThrow();
    await sql(
      `insert into motorcycle_sources
        (id, source_type, title, manufacturer, model, model_year, market, language, provenance_type, status, verification_state, is_verified)
       values ($1, 'UNKNOWN', 'Unknown-year legacy source', 'Honda', 'CB', null, 'UNKNOWN', 'UNKNOWN', 'UNKNOWN', 'ACTIVE', 'UNVERIFIED', false)`,
      ["phase5-null-year-source"],
    );
    await sql(
      "insert into manufacturer_source_versions (id, source_id, version_number, content_checksum) values ($1, $2, 1, $3)",
      ["phase5-null-year-version", "phase5-null-year-source", checksum("unknown-year")],
    );
    await expect(sql(
      "insert into manufacturer_facts (id, source_id, source_version_id, fact_type, applicability, value_text, evidence_layer, evidence_level) values ($1, $2, $3, 'x', $4, 'x', 'DOCUMENTARY', 'DOCUMENTARY') returning id",
      ["phase5-null-year-rejected", "phase5-null-year-source", "phase5-null-year-version", JSON.stringify({
        manufacturer: "Honda", model: "CB", modelYear: 2020,
        engineSize: "UNKNOWN", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
      })],
    )).rejects.toThrow();
    await expect(sql(
      "insert into manufacturer_facts (id, source_id, source_version_id, fact_type, applicability, value_text, evidence_layer, evidence_level) values ($1, $2, $3, 'x', $4, 'x', 'DOCUMENTARY', 'DOCUMENTARY') returning id",
      ["phase5-null-year-accepted", "phase5-null-year-source", "phase5-null-year-version", JSON.stringify({
        manufacturer: "Honda", model: "CB", modelYear: "UNKNOWN",
        engineSize: "UNKNOWN", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
      })],
    )).resolves.toHaveLength(1);
    await expect(sql(
      "insert into manufacturer_fact_conflicts (id, fact_id, conflicting_fact_id) values ($1, $2, $2)",
      ["phase5-self-conflict", factRow[0].id],
    )).rejects.toThrow();
  });
});