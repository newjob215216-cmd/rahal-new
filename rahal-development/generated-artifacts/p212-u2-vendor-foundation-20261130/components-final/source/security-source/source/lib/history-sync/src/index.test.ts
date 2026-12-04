import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  appendHistoryOperation,
  buildStagedMigration,
  historyOutboxKey,
  readHistoryOutbox,
  withHistoryAccountLock,
  type PersistenceStore,
  type LegacyHistory,
  type MigrationSnapshot,
} from "./index.ts";

class MemoryStore implements PersistenceStore {
  values = new Map<string, string>();
  async getItem(key: string) { return this.values.get(key) ?? null; }
  async setItem(key: string, value: string) { this.values.set(key, value); }
}

const operation = (value: unknown, operationId?: string) => ({
  kind: "motorcycle" as const, id: "bike-1", value, ...(operationId ? { operationId } : {}),
});

const migrationSnapshot = (payload: LegacyHistory): MigrationSnapshot => ({
  version: 1, userId: "owner", state: "pending", capturedAt: "2024-01-01T00:00:00Z", payload,
});

describe("legacy migration command builder", () => {
  for (const isVerified of [false, true]) {
    it(`does not submit schedule presentation isVerified=${isVerified}`, () => {
      const schedule = { id: "schedule", motorcycleId: "bike", name: "Oil", mileageInterval: 5000 };
      const snapshot = migrationSnapshot({ motorcycles: [], rides: [], records: [],
        schedules: [{ ...schedule, isVerified, sourceLabel: "Catalog", sourceUri: "https://example.test", revision: 2 }] });
      const before = JSON.stringify(snapshot);
      const staged = buildStagedMigration(snapshot, {});
      assert.deepEqual(staged.payload.schedules, [schedule]);
      assert.equal(staged.ready, true);
      assert.equal(JSON.stringify(snapshot), before);
    });
  }

  it("preserves every supported migration field and alias across all four collections", () => {
    const date = "2024-01-01T00:00:00Z";
    const payload: LegacyHistory = {
      motorcycles: [{ id: "bike", rahalMotorcycleId: "permanent-id", manufacturer: "Honda", model: "CB", year: "2020",
        engineSize: "500", mileage: 1234, nickname: "Local", imageUrl: "/objects/bike" }],
      rides: [{ id: "ride", motorcycleId: "bike", startedAt: date, endedAt: date, distanceKm: 0, durationSeconds: 0,
        averageSpeedKmh: 0, maxSpeedKmh: 0, route: [{ latitude: 24, longitude: 46, accuracy: null, timestamp: 1704067200000 }],
        startLocation: { latitude: 24, longitude: 46 }, endLocation: { latitude: 24, longitude: 46 }, clientRequestId: "old-ride" }],
      schedules: [{ id: "schedule", motorcycleId: "bike", name: "Oil", mileageInterval: 5000, timeIntervalDays: 365,
        nextMileage: 6000, lastCompletedMileage: 1000, lastCompletedAt: date, nextAt: date, reminderThresholds: [100, 500] }],
      records: [{ id: "record", motorcycleId: "bike", scheduleId: "schedule", completedMileage: 1000, completedAt: date,
        providerName: "Provider", workshop: "Legacy provider", partsUsed: ["filter"], parts: ["legacy filter"], oilType: "10W40",
        cost: 0, notes: "Owner note mentioning isVerified", receiptUrl: "/objects/receipt" }],
    };
    const decorated = Object.fromEntries(Object.entries(payload).map(([key, rows]) => [key, rows.map((row: object) => ({
      ...row, isVerified: true, odometerAuthority: { authority: "application_current_value" },
      measurementAdjudication: { states: { measured: false } }, adjudicationStatus: "PENDING",
      healthEligibility: { decision: "undecided" }, eligibilityOverride: false, sufficientEvidenceApproval: null,
      manifest: {}, canonicalHash: "cached-not-command", authorityState: null, calculationGeneration: "cached",
      evidenceAuthority: {}, evidenceTier: "VERIFIED_OCR", configurationTruth: {}, revision: 7, ownerId: "old-owner",
    }))])) as LegacyHistory;
    const snapshot = migrationSnapshot(decorated);
    const before = JSON.stringify(snapshot);
    const staged = buildStagedMigration(snapshot, {});
    assert.deepEqual(staged.payload, payload);
    assert.deepEqual(buildStagedMigration(snapshot, {}).payload, payload);
    assert.equal(JSON.stringify(snapshot), before);
    (staged.payload.rides[0] as any).route[0].latitude = 0;
    assert.equal(JSON.stringify(snapshot), before, "output must not share nested state with the local snapshot");
  });

  it("preserves private attachment aliases and stages local attachments without leaking local URIs", () => {
    const snapshot = migrationSnapshot({
      motorcycles: [{ id: "bike", imageUri: "file:///bike.jpg" }, { id: "private-bike", imageUri: "/objects/existing-bike" }],
      rides: [], schedules: [],
      records: [{ id: "receipt", motorcycleId: "bike", receiptUri: "file:///receipt.pdf" },
        { id: "private-receipt", motorcycleId: "private-bike", receiptUri: "/objects/existing-receipt" }],
    });
    const now = new Date("2024-01-01T00:00:00Z");
    const pending = buildStagedMigration(snapshot, {}, now);
    assert.equal(pending.pending.length, 2);
    assert.equal(pending.ready, false);
    assert.deepEqual(pending.payload.records[1], { id: "private-receipt", motorcycleId: "private-bike", receiptUrl: "/objects/existing-receipt" });
    const paths = {
      "motorcycle:bike:image": { objectPath: "/objects/new-bike", expiresAt: "2025-01-01T00:00:00Z" },
      "record:receipt:receipt": { objectPath: "/objects/new-receipt", expiresAt: "2025-01-01T00:00:00Z" },
    };
    const staged = buildStagedMigration(snapshot, paths, now);
    assert.equal(staged.ready, true);
    assert.deepEqual(staged.payload.motorcycles, [{ id: "bike", imageUrl: "/objects/new-bike" }, { id: "private-bike", imageUrl: "/objects/existing-bike" }]);
    assert.deepEqual(staged.payload.records[0], { id: "receipt", motorcycleId: "bike", receiptUrl: "/objects/new-receipt" });
    assert.doesNotMatch(JSON.stringify(staged.payload), /file:\/\/|receiptUri|imageUri/);
    const expired = buildStagedMigration(snapshot, paths, new Date("2026-01-01T00:00:00Z"));
    assert.equal(expired.ready, false);
    assert.deepEqual(expired.payload.records[0], { id: "receipt", motorcycleId: "bike" });
  });

  for (const collection of ["parts", "documents"] as const) {
    it(`does not silently retire unsupported nonempty ${collection}`, () => {
      const snapshot = migrationSnapshot({ motorcycles: [], rides: [], schedules: [], records: [], [collection]: [{ id: "retained" }] });
      const before = JSON.stringify(snapshot);
      assert.throws(() => buildStagedMigration(snapshot, {}), /cannot be migrated/);
      assert.equal(JSON.stringify(snapshot), before);
    });
  }
});

describe("durable history journal", () => {
  it("keeps the receipt for an identical retry", async () => {
    const store = new MemoryStore();
    const first = await appendHistoryOperation(store, "a", operation({ mileage: 1 }));
    const second = await appendHistoryOperation(store, "a", operation({ mileage: 1 }));
    assert.equal(first[0].operationId, second[0].operationId);
  });

  it("rotates the receipt when the payload changes", async () => {
    const store = new MemoryStore();
    const first = await appendHistoryOperation(store, "a", operation({ mileage: 1 }));
    const second = await appendHistoryOperation(store, "a", operation({ mileage: 2 }));
    assert.notEqual(first[0].operationId, second[0].operationId);
  });

  it("retains the same receipt for a lost acknowledgement retry", async () => {
    const store = new MemoryStore();
    const first = await appendHistoryOperation(store, "a", operation({ mileage: 1 }));
    // A request that reached the server but whose response was lost remains
    // pending; replaying the exact request must use its original receipt.
    const retry = await appendHistoryOperation(store, "a", operation({ mileage: 1 }));
    assert.equal(retry[0].operationId, first[0].operationId);
    assert.equal((await readHistoryOutbox(store, "a")).length, 1);
  });

  it("reports malformed outbox data without discarding it", async () => {
    const store = new MemoryStore();
    const key = historyOutboxKey("a");
    await store.setItem(key, "{bad json");
    await assert.rejects(readHistoryOutbox(store, "a"), /outbox is corrupted/);
    assert.equal(await store.getItem(key), "{bad json");
  });

  it("serializes account work and permits journal calls without deadlock", async () => {
    const store = new MemoryStore();
    const order: string[] = [];
    const first = withHistoryAccountLock("a", async () => {
      order.push("first");
      await appendHistoryOperation(store, "a", operation({ mileage: 1 }));
      await new Promise((resolve) => setTimeout(resolve, 5));
      order.push("first-done");
    });
    const second = withHistoryAccountLock("a", async () => {
      order.push("second");
      await appendHistoryOperation(store, "a", operation({ mileage: 2 }));
    });
    await Promise.all([first, second]);
    assert.deepEqual(order, ["first", "first-done", "second"]);
    const pending = await readHistoryOutbox(store, "a");
    assert.equal((pending[0].value as any).mileage, 2);
  });

  it("orders pull-like reconciliation before an enqueue", async () => {
    const store = new MemoryStore();
    const order: string[] = [];
    await Promise.all([
      withHistoryAccountLock("a", async () => { order.push("pull"); await new Promise(r => setTimeout(r, 2)); }),
      withHistoryAccountLock("a", async () => { order.push("enqueue"); await appendHistoryOperation(store, "a", operation({ mileage: 3 })); }),
    ]);
    assert.deepEqual(order, ["pull", "enqueue"]);
  });

  it("orders clear-like commit before a subsequent cache commit", async () => {
    const order: string[] = [];
    await Promise.all([
      withHistoryAccountLock("a", async () => { order.push("clear"); }),
      withHistoryAccountLock("a", async () => { order.push("commit"); }),
    ]);
    assert.deepEqual(order, ["clear", "commit"]);
  });

  it("preserves independent ride and garage mutations", async () => {
    const store = new MemoryStore();
    await Promise.all([
      withHistoryAccountLock("a", () => appendHistoryOperation(store, "a", { kind: "motorcycle", id: "bike", value: { mileage: 11 } })),
      withHistoryAccountLock("a", () => appendHistoryOperation(store, "a", { kind: "ride", id: "ride", value: { motorcycleId: "bike", distanceKm: 1 } })),
    ]);
    const entries = await readHistoryOutbox(store, "a");
    assert.deepEqual(entries.map(e => e.kind).sort(), ["motorcycle", "ride"]);
  });
});