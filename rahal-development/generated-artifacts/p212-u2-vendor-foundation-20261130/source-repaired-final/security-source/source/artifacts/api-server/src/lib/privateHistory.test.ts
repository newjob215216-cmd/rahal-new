import { describe, expect, it, vi } from "vitest";
// app's parser exports must be testable without inheriting a real database URL.
// No connection or query may occur in this private HTTP/unit fixture.
vi.mock("../../../../lib/db/src/databaseConfig", () => ({
  resolveDatabaseConfig: () => ({ connectionString: "postgresql://127.0.0.1:1/forbidden_unit_connection" }),
}));
vi.mock("pg", () => {
  class Pool {
    on() { return this; }
    query(): never { throw new Error("Database query forbidden in private history unit tests"); }
    connect(): never { throw new Error("Database connection forbidden in private history unit tests"); }
    async end() {}
  }
  return { default: { Pool }, Pool };
});
import express from "express";
import { configureHistoryBodyParsing, historyPayloadErrorHandler } from "../app";
import {
  createRideOnce,
  findOwnedMotorcycle,
  normalizeResourceDates,
  runValidatedResourceTransaction,
  validateMigrationReferences,
  accountDeletePlan,
  runAccountDeletePlan,
  motorcycleDeletePlan,
  privateAttachmentClaimPath,
} from "./privateHistory";
import { canonicalJson, isSyncEntityType, requestHash, nextTombstoneRevision, planSyncFields } from "./syncPrimitives";
import {
  ensureMigrationSnapshot,
  keepMigrationSnapshot,
  readMigrationSnapshot,
  retireMigrationSnapshot,
  legacyMigrationClaimKey,
  buildStagedMigration,
  canRetireStagedMigration,
  mapMaintenanceRecordFields,
  mapRemoteMotorcycleFields,
  maintenanceCompletionOperations,
  readScopedHistoryState,
  writeScopedHistoryState,
  type PersistenceStore,
} from "@workspace/history-sync";
import {
  appendHistoryOperation,
  drainHistoryOutbox,
  historyOutboxKey,
  historyOutboxVersionKey,
  recoverPendingRides,
  reconcilePendingRidesWithRemote,
  permanentHistoryError,
  readHistoryOutbox,
} from "@workspace/history-sync";

function memoryStore(seed: Record<string, string> = {}): PersistenceStore & { values: Map<string, string> } {
  const values = new Map(Object.entries(seed));
  return {
    values,
    async getItem(key) { return values.get(key) ?? null; },
    async setItem(key, value) { values.set(key, value); },
    async removeItem(key) { values.delete(key); },
  };
}
async function withHistoryHttpApp(work: (baseUrl: string, counts: { rides: number; migrations: number }) => Promise<void>) {
  const app = express();
  const counts = { rides: 0, migrations: 0 };
  configureHistoryBodyParsing(app);
  app.post("/rides", (_req, res) => { counts.rides++; res.status(201).json({ ok: true }); });
  app.post("/migrate", (_req, res) => { counts.migrations++; res.status(200).json({ ok: true }); });
  app.use(historyPayloadErrorHandler);
  const server = await new Promise<import("node:http").Server>((resolve) => {
    const value = app.listen(0, "127.0.0.1", () => resolve(value));
  });
  try {
    const address = server.address();
    await work(`http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`, counts);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

describe("bounded history HTTP parsing", () => {
  it("accepts multi-hour-sized ride and migration JSON above Express's old 100kb default, and rejects over-bound bodies", async () => {
    await withHistoryHttpApp(async (baseUrl, counts) => {
      const largeRoute = Array.from({ length: 2_500 }, (_, index) => ({ latitude: index, longitude: index, accuracy: 1, timestamp: index, padding: "x".repeat(30) }));
      const ride = await fetch(`${baseUrl}/rides`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ route: largeRoute }) });
      const migration = await fetch(`${baseUrl}/migrate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ rides: largeRoute }) });
      expect(ride.status).toBe(201);
      expect(migration.status).toBe(200);
      expect(counts).toEqual({ rides: 1, migrations: 1 });
      const tooLarge = await fetch(`${baseUrl}/rides`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ route: "x".repeat(10 * 1024 * 1024 + 1) }) });
      expect(tooLarge.status).toBe(413);
      await expect(tooLarge.json()).resolves.toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
    });
  });
});

describe("immutable legacy migration snapshot", () => {
  it("captures once, remains available after keep-for-now, then retires payload after migration", async () => {
    const store = memoryStore({
      "@rahal/garage": JSON.stringify([{ id: "bike-original" }]),
      "@rahal/rides": JSON.stringify([{ id: "ride-original" }]),
      "@rahal/maintenance-v1": JSON.stringify({ schedules: [{ id: "schedule-1" }], records: [] }),
    });
    const first = await ensureMigrationSnapshot(store, "user-1", new Date("2025-01-01T00:00:00Z"));
    store.values.set("@rahal/garage", JSON.stringify([{ id: "later-mutation" }]));
    const second = await ensureMigrationSnapshot(store, "user-1", new Date("2026-01-01T00:00:00Z"));
    expect(second).toEqual(first);
    expect(second!.payload?.motorcycles).toEqual([{ id: "bike-original" }]);

    const kept = await keepMigrationSnapshot(store, "user-1");
    expect(kept?.state).toBe("keep_for_now");
    expect(kept?.payload?.rides).toHaveLength(1);

    const migrated = await retireMigrationSnapshot(store, "user-1");
    expect(migrated).toMatchObject({ version: 1, userId: "user-1", state: "migrated" });
    expect(migrated).not.toHaveProperty("payload");
    expect((await readMigrationSnapshot(store, "user-1"))?.state).toBe("migrated");
  });
  it("globally retires A's legacy payload so B cannot snapshot it after migration", async () => {
    const store = memoryStore({ "@rahal/garage": JSON.stringify([{ id: "a-bike" }]), "@rahal/rides": "[]", "@rahal/maintenance-v1": "{}" });
    expect(await ensureMigrationSnapshot(store, "A")).toMatchObject({ userId: "A" });
    await retireMigrationSnapshot(store, "A");
    expect(await ensureMigrationSnapshot(store, "B")).toBeNull();
    expect(store.values.get("@rahal/garage")).toBeUndefined();
    expect(store.values.get(legacyMigrationClaimKey)).toContain('"migrated"');
  });
  it("keeps A's legacy snapshot private across account switches until A migrates", async () => {
    const store = memoryStore({ "@rahal/garage": JSON.stringify([{ id: "a-bike" }]), "@rahal/rides": "[]", "@rahal/maintenance-v1": "{}" });
    const first = await ensureMigrationSnapshot(store, "A");
    await keepMigrationSnapshot(store, "A");
    expect(await ensureMigrationSnapshot(store, "B")).toBeNull();
    expect(await ensureMigrationSnapshot(store, "A")).toMatchObject({ state: "keep_for_now", payload: first?.payload });
    await retireMigrationSnapshot(store, "A");
    expect(await ensureMigrationSnapshot(store, "B")).toBeNull();
  });
  it("preserves only A's pending snapshot through A-B-A switching", async () => {
    const store = memoryStore({ "@rahal/garage": JSON.stringify([{ id: "a-bike" }]), "@rahal/rides": "[]", "@rahal/maintenance-v1": "{}" });
    const a = await ensureMigrationSnapshot(store, "A");
    expect(await ensureMigrationSnapshot(store, "B")).toBeNull();
    expect(await ensureMigrationSnapshot(store, "A")).toEqual(a);
    expect(await readMigrationSnapshot(store, "B")).toBeNull();
  });
  it("serializes simultaneous first claims so exactly one account owns legacy data", async () => {
    const store = memoryStore({ "@rahal/garage": JSON.stringify([{ id: "bike" }]), "@rahal/rides": "[]", "@rahal/maintenance-v1": "{}" });
    const [a, b] = await Promise.all([ensureMigrationSnapshot(store, "A"), ensureMigrationSnapshot(store, "B")]);
    expect([a, b].filter(Boolean)).toHaveLength(1);
    const owner = JSON.parse(store.values.get(legacyMigrationClaimKey)!);
    expect(owner.ownerUserId).toBe(a ? "A" : "B");
  });
  it("keeps local attachment URIs pending and forbids retirement until staged", async () => {
    const snapshot = {
      version: 1 as const, userId: "user-1", state: "pending" as const, capturedAt: "2025-01-01T00:00:00Z",
      payload: { motorcycles: [{ id: "bike-1", imageUri: "file:///bike.jpg" }], rides: [], schedules: [], records: [] },
    };
    const pending = buildStagedMigration(snapshot, {});
    expect(pending.pending[0]).toMatchObject({ uri: "file:///bike.jpg", motorcycleId: "bike-1" });
    expect(pending.payload.motorcycles[0]).not.toHaveProperty("imageUri");
    expect(canRetireStagedMigration(pending, true)).toBe(false);
    const staged = buildStagedMigration(snapshot, { "motorcycle:bike-1:image": { objectPath: "/objects/claimed", expiresAt: "2030-01-01T00:00:00Z" } }, new Date("2029-01-01T00:00:00Z"));
    expect(staged.payload.motorcycles[0]).toMatchObject({ imageUrl: "/objects/claimed" });
    expect(canRetireStagedMigration(staged, true)).toBe(true);
  });
  it("expires staged claims so retry uploads a replacement", () => {
    const snapshot = {
      version: 1 as const, userId: "u", state: "pending" as const, capturedAt: "x",
      payload: { motorcycles: [{ id: "b", imageUri: "file:///bike.jpg" }], rides: [], schedules: [], records: [] },
    };
    const result = buildStagedMigration(snapshot, {
      "motorcycle:b:image": { objectPath: "/objects/expired", expiresAt: "2025-01-01T00:00:00Z" },
    }, new Date("2025-01-02T00:00:00Z"));
    expect(result.ready).toBe(false);
    expect(result.pending).toHaveLength(1);
    expect(result.payload.motorcycles[0]).not.toHaveProperty("imageUrl");
  });
});

describe("durable history outbox", () => {
  it("reuses an operation ID only for an identical retry payload", async () => {
    const store = memoryStore();
    const first = await appendHistoryOperation(store, "user-id", { kind: "ride", id: "ride-id", value: { distanceKm: 1 }, clearEpoch: 2 });
    const retry = await appendHistoryOperation(store, "user-id", { kind: "ride", id: "ride-id", value: { distanceKm: 1 }, clearEpoch: 2 });
    expect(retry[0].operationId).toBe(first[0].operationId);
    const changed = await appendHistoryOperation(store, "user-id", { kind: "ride", id: "ride-id", value: { distanceKm: 2 }, clearEpoch: 2 });
    expect(changed[0].operationId).not.toBe(first[0].operationId);
    expect(changed[0].revision).toBe(3);
  });
  it("does not let an old completion acknowledge a changed replacement", async () => {
    const store = memoryStore();
    await appendHistoryOperation(store, "user-id", { kind: "ride", id: "ride-id", value: { generation: 1 } });
    let release!: () => void;
    let started!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const entered = new Promise<void>((resolve) => { started = resolve; });
    const drain = drainHistoryOutbox(store, "user-id", async (operation) => {
      started();
      await gate;
      return operation;
    });
    await entered;
    await appendHistoryOperation(store, "user-id", { kind: "ride", id: "ride-id", value: { generation: 2 } });
    release();
    await drain;
    const pending = await readHistoryOutbox(store, "user-id");
    expect(pending).toHaveLength(1);
    expect((pending[0].value as any).generation).toBe(2);
  });
  it("dedupes stable operation identities and drain removes only successful operations", async () => {
    const store = memoryStore();
    await appendHistoryOperation(store, "user-1", { kind: "ride", id: "ride-1", value: { attempt: 1 } });
    await appendHistoryOperation(store, "user-1", { kind: "ride", id: "ride-1", value: { attempt: 2 } });
    await appendHistoryOperation(store, "user-1", { kind: "maintenance-record", id: "record-1", value: {} });
    const attempted: string[] = [];
    const remaining = await drainHistoryOutbox(store, "user-1", async (operation) => {
      attempted.push(operation.id);
      if (operation.id === "record-1") throw new Error("offline");
    });
    expect(attempted).toEqual(["ride-1", "record-1"]);
    expect(remaining.map((item) => item.id)).toEqual(["record-1"]);
    expect(JSON.parse(store.values.get(historyOutboxKey("user-1"))!)).toEqual(remaining);
  });
  it("preserves an append that happens while a drain is sending", async () => {
    const store = memoryStore();
    await appendHistoryOperation(store, "user-1", { kind: "ride", id: "ride-1", value: {} });
    let release!: () => void;
    let started!: () => void;
    const sending = new Promise<void>((resolve) => { started = resolve; });
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const draining = drainHistoryOutbox(store, "user-1", async () => { started(); await gate; });
    await sending;
    await appendHistoryOperation(store, "user-1", { kind: "ride", id: "ride-during-drain", value: {} });
    release();
    const remaining = await draining;
    expect(remaining.map((item) => item.id)).toEqual(["ride-during-drain"]);
  });

  it("aborts replay without acknowledging when identity changes", async () => {
    const store = memoryStore();
    await appendHistoryOperation(store, "owner-a", { kind: "ride", id: "ride-1", value: {} });
    await appendHistoryOperation(store, "owner-a", { kind: "ride", id: "ride-2", value: {} });
    let identity = "owner-a";
    const sent: string[] = [];
    const remaining = await drainHistoryOutbox(store, "owner-a", async (operation) => {
      sent.push(operation.id);
      identity = "owner-b";
    }, () => identity === "owner-a");
    expect(sent).toEqual(["ride-1"]);
    expect(remaining.map((item) => item.id)).toEqual(["ride-1", "ride-2"]);
  });
  it("serializes overlapping drains and a same-ID re-enqueue survives the old acknowledgement", async () => {
    const store = memoryStore();
    await appendHistoryOperation(store, "user-1", { kind: "ride", id: "same", value: { generation: 1 } });
    let release!: () => void;
    let started!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const sending = new Promise<void>((resolve) => { started = resolve; });
    const first = drainHistoryOutbox(store, "user-1", async () => { started(); await gate; });
    await sending;
    const second = drainHistoryOutbox(store, "user-1", async () => { throw new Error("offline"); });
    await appendHistoryOperation(store, "user-1", { kind: "ride", id: "same", value: { generation: 2 } });
    release();
    await Promise.all([first, second]);
    const queued = JSON.parse(store.values.get(historyOutboxKey("user-1"))!) as Array<any>;
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ id: "same", revision: 2, value: { generation: 2 } });
    expect(Number(store.values.get(historyOutboxVersionKey("user-1")))).toBe(2);
    await appendHistoryOperation(store, "user-1", { kind: "ride", id: "same", value: { generation: 3 } });
    const newest = JSON.parse(store.values.get(historyOutboxKey("user-1"))!) as Array<any>;
    expect(newest[0]).toMatchObject({ id: "same", revision: 3, value: { generation: 3 } });
  });

  it("recovers a write-ahead pending ride and adds mileage only when absent remotely", () => {
    const pending = [{ kind: "ride" as const, id: "ride-pending", value: { id: "ride-pending", motorcycleId: "bike-1", distanceKm: 12 } }];
    const recovered = recoverPendingRides([{ id: "bike-1", mileage: 100 }], [], pending);
    expect(recovered.rides).toHaveLength(1);
    expect(recovered.motorcycles[0].mileage).toBe(112);
    const acknowledged = recoverPendingRides([{ id: "bike-1", mileage: 112 }], [{ id: "ride-pending", motorcycleId: "bike-1", distanceKm: 12 }], pending);
    expect(acknowledged.motorcycles[0].mileage).toBe(112);
  });
  it("recovers both split-cache crash states exactly once with the ride mileage journal", () => {
    const pending = [{
      kind: "ride" as const, id: "ride-pending",
      value: { id: "ride-pending", motorcycleId: "bike-1", distanceKm: 12, mileageBefore: 100, mileageAfter: 112 },
    }];
    const ride = { id: "ride-pending", motorcycleId: "bike-1", distanceKm: 12 };
    const rideCacheOnly = recoverPendingRides([{ id: "bike-1", mileage: 100 }], [ride], pending);
    expect(rideCacheOnly.motorcycles[0].mileage).toBe(112);
    expect(rideCacheOnly.rides).toHaveLength(1);
    const mileageCacheOnly = recoverPendingRides([{ id: "bike-1", mileage: 112 }], [], pending);
    expect(mileageCacheOnly.motorcycles[0].mileage).toBe(112);
    expect(mileageCacheOnly.rides).toHaveLength(1);
  });
  it("reconciles pending rides from server mileage without applying the local journal baseline", () => {
    const pending = [{
      kind: "ride" as const, id: "ride-pending",
      value: { id: "ride-pending", motorcycleId: "bike-1", distanceKm: 12, mileageBefore: 100, mileageAfter: 112 },
    }];
    const absent = reconcilePendingRidesWithRemote([{ id: "bike-1", mileage: 200 }], [], pending);
    expect(absent.motorcycles[0].mileage).toBe(212);
    expect(absent.rides).toHaveLength(1);
    const present = reconcilePendingRidesWithRemote(
      [{ id: "bike-1", mileage: 200 }],
      [{ id: "ride-pending", motorcycleId: "bike-1", distanceKm: 12 }],
      pending,
    );
    expect(present.motorcycles[0].mileage).toBe(200);
    expect(present.rides).toHaveLength(1);
  });
  it("migrates split scoped caches into one authoritative atomic history snapshot", async () => {
    const store = memoryStore({
      "garage/u": JSON.stringify([{ id: "b", mileage: 100 }]),
      "rides/u": JSON.stringify([]),
    });
    const migrated = await readScopedHistoryState<any, any>(store, "u-atomic", "garage/u", "rides/u");
    await writeScopedHistoryState(store, "u-atomic", { motorcycles: migrated.motorcycles, rides: [{ id: "r" }] });
    store.values.set("garage/u", JSON.stringify([{ id: "b", mileage: 999 }]));
    expect(await readScopedHistoryState<any, any>(store, "u-atomic", "garage/u", "rides/u"))
      .toEqual({ motorcycles: [{ id: "b", mileage: 100 }], rides: [{ id: "r" }] });
  });
  it("continues a staged receipt in the same drain and acknowledges its replacement revision", async () => {
    const store = memoryStore();
    await appendHistoryOperation(store, "u", { kind: "maintenance-record", id: "r", value: { receiptUri: "file:///r.jpg" } });
    let uploads = 0; let writes = 0;
    const remaining = await drainHistoryOutbox(store, "u", async (operation) => {
      let current = operation;
      if (!(operation.value as any).receiptUrl) {
        uploads++;
        const entries = await appendHistoryOperation(store, "u", {
          ...operation, value: { ...(operation.value as any), receiptUrl: "/objects/r", receiptClaimExpiresAt: "2030-01-01T00:00:00Z" },
        });
        current = entries.find((item) => item.kind === operation.kind && item.id === operation.id)!;
      }
      writes++;
      return current;
    });
    expect({ uploads, writes }).toEqual({ uploads: 1, writes: 1 });
    expect(remaining).toEqual([]);
  });
  it("retains the staged receipt revision after a genuine record-write failure", async () => {
    const store = memoryStore();
    await appendHistoryOperation(store, "u-fail", { kind: "maintenance-record", id: "r", value: { receiptUri: "file:///r.jpg" } });
    const remaining = await drainHistoryOutbox(store, "u-fail", async (operation) => {
      await appendHistoryOperation(store, "u-fail", { ...operation, value: { ...(operation.value as any), receiptUrl: "/objects/r" } });
      throw new Error("offline");
    });
    expect(remaining).toHaveLength(1);
    expect((remaining[0].value as any).receiptUrl).toBe("/objects/r");
  });
  it("marks a 413 outbox rejection blocked instead of retrying it forever", async () => {
    const store = memoryStore();
    await appendHistoryOperation(store, "u-413", { kind: "ride", id: "large", value: {} });
    let sends = 0;
    const rejected = Object.assign(new Error("payload too large"), { status: 413 });
    await drainHistoryOutbox(store, "u-413", async () => { sends++; throw rejected; });
    const blocked = await readHistoryOutbox(store, "u-413");
    expect(blocked[0].blocked).toMatchObject({ code: "HTTP_413" });
    await drainHistoryOutbox(store, "u-413", async () => { sends++; });
    expect(sends).toBe(1);
    expect(permanentHistoryError(rejected)).toMatchObject({ code: "HTTP_413" });
  });
  it("does not send stale cached schedules, while explicit completion sends parent before record", async () => {
    const store = memoryStore();
    const sent: string[] = [];
    await drainHistoryOutbox(store, "u-schedule", async (operation) => { sent.push(operation.kind); });
    expect(sent).toEqual([]);
    for (const operation of maintenanceCompletionOperations(
      { id: "s", motorcycleId: "b", isVerified: false },
      { id: "r", motorcycleId: "b", scheduleId: "s" },
    )) await appendHistoryOperation(store, "u-schedule", operation);
    await drainHistoryOutbox(store, "u-schedule", async (operation) => { sent.push(operation.kind); });
    expect(sent).toEqual(["maintenance-schedule", "maintenance-record"]);
  });
});

describe("private history services", () => {
  it("hashes nested objects independent of insertion order", () => {
    expect(canonicalJson({ a: { y: 2, x: 1 } })).toBe(canonicalJson({ a: { x: 1, y: 2 } }));
    expect(requestHash({ a: { x: 1 } })).not.toBe(requestHash({ a: { x: 2 } }));
  });
  it("exposes only the synchronized entity whitelist", () => {
    expect(isSyncEntityType("ride")).toBe(true);
    expect(isSyncEntityType("usersTable")).toBe(false);
  });
  it("maps child mutations to approved fields and plans monotonic tombstones", () => {
    expect(planSyncFields("ride", { distanceKm: 4, ownerId: "attacker", secret: true })).toEqual({ distanceKm: 4 });
    expect(nextTombstoneRevision(7)).toBe(8);
    expect(nextTombstoneRevision(undefined)).toBe(1);
  });
  it("attachment claim failure rolls back the resource write while success commits and consumes", async () => {
    let database = { resources: 0, claims: 1 };
    const transaction = async (work: (tx: typeof database) => Promise<number>) => {
      const staged = { ...database };
      const result = await work(staged);
      database = staged;
      return result;
    };
    await expect(runValidatedResourceTransaction({
      transaction,
      validate: async () => "/objects/receipt",
      write: async (tx) => ++tx.resources,
      consumeClaim: async () => false,
    })).rejects.toThrow("claim");
    expect(database).toEqual({ resources: 0, claims: 1 });

    await runValidatedResourceTransaction({
      transaction,
      validate: async () => "/objects/receipt",
      write: async (tx) => ++tx.resources,
      consumeClaim: async (tx) => { tx.claims--; return true; },
    });
    expect(database).toEqual({ resources: 1, claims: 0 });
  });

  it("duplicate ride service replay increments mileage only for the first insert", async () => {
    let persisted: { id: string } | null = null;
    let mileage = 100;
    const save = () => createRideOnce({
      insert: async () => persisted ? null : (persisted = { id: "ride-1" }),
      findDuplicate: async () => persisted!,
      incrementMileage: async () => { mileage += 12.5; },
    });
    expect((await save()).duplicate).toBe(false);
    expect((await save()).duplicate).toBe(true);
    expect(mileage).toBe(112.5);
  });

  it("owner-scoped motorcycle service denies a row belonging to another owner", async () => {
    const denied = await findOwnedMotorcycle("owner-a", async () => ({ id: "bike-1", ownerId: "owner-b" }));
    const allowed = await findOwnedMotorcycle("owner-a", async () => ({ id: "bike-1", ownerId: "owner-a" }));
    expect(denied).toBeNull();
    expect(allowed).toMatchObject({ id: "bike-1", ownerId: "owner-a" });
  });
  it("private motorcycle image policy blocks changed-path bypass but permits unchanged image", () => {
    expect(privateAttachmentClaimPath("/objects/current", "/objects/current")).toBeNull();
    expect(privateAttachmentClaimPath("/objects/current", "/objects/new")).toBe("/objects/new");
    expect(() => privateAttachmentClaimPath(null, "https://attacker.invalid/image")).toThrow("upload claim");
  });
  it("round-trip mappers preserve permanent motorcycle identity, image, and maintenance workshop fields", () => {
    expect(mapRemoteMotorcycleFields({
      id: "b", rahalMotorcycleId: "RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      manufacturer: "M", model: "X", modelYear: 2024, currentMileage: "12",
    }, "data:image/png;base64,x"))
      .toMatchObject({ imageUri: "data:image/png;base64,x", mileage: 12, rahalMotorcycleId: "RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" });
    expect(mapMaintenanceRecordFields({ id: "r", providerName: "Workshop", partsUsed: ["filter"], receiptUrl: "/objects/r" }))
      .toMatchObject({ workshop: "Workshop", parts: ["filter"], receiptUri: "/objects/r" });
  });

  it("normalizes OpenAPI ISO timestamps to Dates while preserving null", () => {
    const ride = normalizeResourceDates("rides", {
      startedAt: "2025-04-03T12:30:00.000Z", endedAt: null,
    });
    const maintenance = normalizeResourceDates("maintenance-schedules", {
      lastCompletedAt: "2025-01-02T00:00:00Z", nextAt: null,
    });
    expect(ride.startedAt).toEqual(new Date("2025-04-03T12:30:00.000Z"));
    expect(ride.endedAt).toBeNull();
    expect(maintenance.lastCompletedAt).toBeInstanceOf(Date);
    expect(maintenance.nextAt).toBeNull();
  });

  it("migration policy rejects cross-motorcycle schedule references", () => {
    expect(() => validateMigrationReferences({
      ownerId: "owner-a",
      motorcycles: [
        { id: "bike-a", ownerId: "owner-a" },
        { id: "bike-b", ownerId: "owner-a" },
      ],
      schedules: [{ id: "schedule-a", motorcycleId: "bike-a" }],
      records: [{ motorcycleId: "bike-b", scheduleId: "schedule-a" }],
    })).toThrow("schedule mismatch");
    expect(() => validateMigrationReferences({
      ownerId: "owner-a",
      motorcycles: [{ id: "bike-a", ownerId: "owner-b" }],
      schedules: [],
      records: [],
    })).toThrow("owner mismatch");
  });

  it("account deletion plan used by the route removes claims before motorcycles and user", async () => {
    expect(accountDeletePlan).toContain("uploadClaims");
    expect(accountDeletePlan.indexOf("uploadClaims")).toBeLessThan(accountDeletePlan.indexOf("motorcycles"));
    expect(accountDeletePlan.at(-1)).toBe("user");
    const called: string[] = [];
    await runAccountDeletePlan({
      uploadClaims: async () => { called.push("claims"); },
      motorcycles: async () => { called.push("motorcycles"); },
      user: async () => { called.push("user"); },
    });
    expect(called).toEqual(["claims", "motorcycles", "user"]);
  });
  it("single motorcycle deletion plan includes every child and claims before parent", () => {
    expect(motorcycleDeletePlan).toEqual([
      "auditLogs", "documents", "parts", "expenses", "fuelLogs", "rides",
      "maintenanceRecords", "maintenanceSchedules", "motorcycleSources",
      "evidenceLinks", "mileageCorrections", "mileageEvents", "profileChangeEvents", "evidence", "assets",
      "uploadClaims", "motorcycles",
    ]);
    expect(motorcycleDeletePlan.indexOf("uploadClaims")).toBeLessThan(motorcycleDeletePlan.indexOf("motorcycles"));
  });
});