import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  appendHistoryOperation,
  historyOutboxKey,
  readHistoryOutbox,
  withHistoryAccountLock,
  type PersistenceStore,
} from "./index.ts";

class MemoryStore implements PersistenceStore {
  values = new Map<string, string>();
  async getItem(key: string) { return this.values.get(key) ?? null; }
  async setItem(key: string, value: string) { this.values.set(key, value); }
}

const operation = (value: unknown, operationId?: string) => ({
  kind: "motorcycle" as const, id: "bike-1", value, ...(operationId ? { operationId } : {}),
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