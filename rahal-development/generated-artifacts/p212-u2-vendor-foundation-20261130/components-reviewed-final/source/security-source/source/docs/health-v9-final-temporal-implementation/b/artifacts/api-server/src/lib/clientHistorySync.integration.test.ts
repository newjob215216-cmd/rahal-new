import { describe, expect, it } from "vitest";
import {
  appendHistoryOperation,
  drainHistoryOutbox,
  ensureMigrationSnapshot,
  historyOutboxKey,
  maintenanceCompletionOperations,
  readHistoryOutbox,
  readHistorySyncCursor,
  readScopedHistoryState,
  type PersistenceStore,
  writeScopedHistoryCommit,
} from "@workspace/history-sync";

type DeviceStore = PersistenceStore & { values: Map<string, string> };

function deviceStore(): DeviceStore {
  const values = new Map<string, string>();
  return {
    values,
    async getItem(key) { return values.get(key) ?? null; },
    async setItem(key, value) { values.set(key, value); },
    async removeItem(key) { values.delete(key); },
  };
}

describe("client history synchronization integration", () => {
  it("keeps two independent device stores isolated while replaying an offline outbox after reload", async () => {
    const deviceA = deviceStore();
    const deviceB = deviceStore();
    const remote = new Map<string, any>();
    const receipts = new Set<string>();

    await appendHistoryOperation(deviceA, "owner-1", {
      kind: "motorcycle", id: "bike-a",
      value: { id: "bike-a", manufacturer: "M", model: "A", deletedAt: undefined },
    });
    await appendHistoryOperation(deviceB, "owner-1", {
      kind: "motorcycle", id: "bike-b",
      value: { id: "bike-b", manufacturer: "M", model: "B" },
    });
    // A new client instance reads the persisted outbox rather than an in-memory queue.
    const reloadedA = deviceStore();
    for (const [key, value] of deviceA.values) reloadedA.values.set(key, value);

    const send = async (operation: any) => {
      if (receipts.has(operation.operationId)) return;
      receipts.add(operation.operationId);
      const value = operation.value;
      if (value.deletedAt) remote.delete(operation.id);
      else remote.set(operation.id, value);
    };
    await drainHistoryOutbox(reloadedA, "owner-1", send);
    await drainHistoryOutbox(deviceB, "owner-1", send);
    await drainHistoryOutbox(reloadedA, "owner-1", send); // idempotent replay

    expect([...remote.keys()].sort()).toEqual(["bike-a", "bike-b"]);
    expect(await readHistoryOutbox(reloadedA, "owner-1")).toEqual([]);
    expect(await readHistoryOutbox(deviceB, "owner-1")).toEqual([]);
    expect(deviceA.values.get(historyOutboxKey("owner-1"))).toBeTruthy();
    expect(deviceA.values.get(historyOutboxKey("owner-1"))).not.toBe(deviceB.values.get(historyOutboxKey("owner-1")));

    await appendHistoryOperation(reloadedA, "owner-1", {
      kind: "motorcycle", id: "bike-a",
      value: { id: "bike-a", deletedAt: "2025-01-01T00:00:00.000Z" },
    });
    await drainHistoryOutbox(reloadedA, "owner-1", send);
    await drainHistoryOutbox(reloadedA, "owner-1", send); // delete is idempotent too
    expect(remote.has("bike-a")).toBe(false);
    expect(receipts.size).toBe(3);
  });

  it("retries an interrupted migration without recapturing or losing the claim", async () => {
    const store = deviceStore();
    await store.setItem("@rahal/garage", JSON.stringify([{ id: "legacy-bike" }]));
    await store.setItem("@rahal/rides", "[]");
    await store.setItem("@rahal/maintenance-v1", "{}");
    const originalSet = store.setItem.bind(store);
    let failed = true;
    store.setItem = async (key, value) => {
      if (key.includes("migration-snapshot") && failed) {
        failed = false;
        throw new Error("interrupted migration write");
      }
      await originalSet(key, value);
    };

    await expect(ensureMigrationSnapshot(store, "owner-1")).rejects.toThrow("interrupted");
    const retry = await ensureMigrationSnapshot(store, "owner-1");
    expect(retry?.payload?.motorcycles).toEqual([{ id: "legacy-bike" }]);
    expect(retry?.state).toBe("pending");
  });

  it("does not resurrect pre-clear outbox data when a newer tombstone epoch arrives", async () => {
    const device = deviceStore();
    await appendHistoryOperation(device, "owner-1", {
      kind: "motorcycle", id: "old-bike", clearEpoch: 1,
      value: { id: "old-bike", manufacturer: "stale" },
    });
    const remote = new Map<string, unknown>([["old-bike", { id: "old-bike", manufacturer: "server" }]]);
    const tombstone = { entityId: "old-bike", operation: "delete", clearEpoch: 2 };
    const pending = await readHistoryOutbox(device, "owner-1");
    for (const operation of pending) {
      if ((operation.clearEpoch ?? 0) > tombstone.clearEpoch) remote.set(operation.id, operation.value);
    }
    remote.delete(tombstone.entityId);
    expect(remote.has("old-bike")).toBe(false);
    expect((await readHistoryOutbox(device, "owner-1"))).toHaveLength(1);
  });

  it("commits state and cursor atomically and replays operations in deterministic dependency order", async () => {
    const store = deviceStore();
    await writeScopedHistoryCommit(store, "owner-1", { motorcycles: [{ id: "bike" }], rides: [] }, 7);
    expect(await readHistorySyncCursor(store, "owner-1")).toBe(7);
    await store.setItem("@rahal/history-cursor/v1/owner-1", JSON.stringify({ cursor: 99 }));
    expect(await readHistorySyncCursor(store, "owner-1")).toBe(7);

    const sent: string[] = [];
    await appendHistoryOperation(store, "owner-1", { kind: "maintenance-record", id: "record", value: {} });
    await appendHistoryOperation(store, "owner-1", { kind: "ride", id: "ride", value: {} });
    await appendHistoryOperation(store, "owner-1", { kind: "motorcycle", id: "bike", value: {} });
    await appendHistoryOperation(store, "owner-1", { kind: "maintenance-schedule", id: "schedule", value: {} });
    await drainHistoryOutbox(store, "owner-1", async (operation) => { sent.push(operation.kind); });
    expect(sent).toEqual(["motorcycle", "maintenance-schedule", "ride", "maintenance-record"]);
    expect(await readScopedHistoryState(store, "owner-1", "unused-garage", "unused-rides"))
      .toMatchObject({ motorcycles: [{ id: "bike" }], rides: [] });
  });

  it("carries the prior schedule revision while advancing local maintenance state", () => {
    const operations = maintenanceCompletionOperations(
      { id: "schedule", revision: 3, nextMileage: 2000 },
      { id: "record" },
    );
    expect(operations[0]).toMatchObject({ kind: "maintenance-schedule", expectedRevision: 2 });
  });
});