import assert from "node:assert/strict";
import test from "node:test";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { appendHistoryOperation, historyOutboxKey, readHistoryOutbox, type HistoryOperation } from "@workspace/history-sync";
import { replayHistoryOutbox, sendHistoryOperation, quarantineTransferredHistoryOperations } from "./historySync.ts";
import { setSyncUserId } from "./syncIdentity.ts";
import { assertEvidenceAuthorityInput } from "../../api-server/src/lib/evidenceAuthority.ts";

// The real durable journal and mobile command sender are under test. Transport
// only injects wire responses/failures; it does NOT implement auth or receipts.
// Real authorization/receipt transactions are covered in the companion API suite.
function installStore(user: string) {
  const values = new Map<string, string>();
  AsyncStorage.getItem = async (key) => values.get(key) ?? null;
  AsyncStorage.setItem = async (key, value) => { values.set(key, value); };
  AsyncStorage.removeItem = async (key) => { values.delete(key); };
  setSyncUserId(user);
  return values;
}

function schedule(id: string, motorcycleId = "controlled-bike", isVerified = false): HistoryOperation {
  return {
    kind: "maintenance-schedule", id, operationId: `${id}-op`, clearEpoch: 3, expectedRevision: 4,
    value: { id, motorcycleId, name: "Oil", mileageInterval: 5000, isVerified,
      evidenceAuthority: { verification: "verified" }, manifest: {}, canonicalHash: "cached-only" },
  };
}
function record(id: string, scheduleId = "controlled-schedule"): HistoryOperation {
  return {
    kind: "maintenance-record", id, operationId: `${id}-op`, clearEpoch: 3,
    value: { id, motorcycleId: "controlled-bike", scheduleId, completedMileage: 1000,
      completedAt: "2024-01-31T19:00:00-05:00", workshop: "Owner workshop", parts: ["Filter"],
      verification: "owner_recorded", evidenceTier: "VERIFIED_OCR", healthEligibility: { decision: "undecided" },
      measurementAdjudication: {}, notes: "Owner report, not verified physical condition" },
  };
}

for (const isVerified of [false, true]) {
test(`out-of-order legacy isVerified=${isVerified} entries reconcile through actual mobile commands and evidence guard`, async () => {
  const user = `controlled-order-${isVerified}`;
  installStore(user);
  await appendHistoryOperation(AsyncStorage, user, record("controlled-record"));
  await appendHistoryOperation(AsyncStorage, user, schedule("controlled-schedule", "controlled-bike", isVerified));
  await appendHistoryOperation(AsyncStorage, user, schedule("controlled-schedule", "controlled-bike", isVerified));
  const persisted = await readHistoryOutbox(AsyncStorage, user);
  assert.equal(persisted.length, 2);
  assert.equal(persisted.find((item) => item.kind === "maintenance-schedule")?.operationId, "controlled-schedule-op");
  assert.equal((persisted.find((item) => item.kind === "maintenance-schedule")?.value as any).isVerified, isVerified);
  const sent: any[] = [];
  let failRecord = true;
  const transport = async (url: string, options: any) => {
    assert.equal(url, "/api/sync/mutate");
    const body = JSON.parse(options.body);
    // Reuse the production guard, not a permissive imitation. Persisted
    // presentation metadata must be omitted before this command boundary.
    assertEvidenceAuthorityInput(body);
    assertEvidenceAuthorityInput(body.data);
    sent.push(body);
    if (body.entityType === "maintenance-record" && failRecord) {
      failRecord = false;
      throw new Error("Injected response loss");
    }
    return { revision: 5 };
  };
  const pending = await replayHistoryOutbox(user, { transport: transport as any });
  assert.deepEqual(sent.map((body) => body.entityType), ["maintenance-schedule", "maintenance-record"]);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].operationId, "controlled-record-op");
  assert.equal(pending[0].blocked, undefined);
  assert.deepEqual(await replayHistoryOutbox(user, { transport: transport as any }), []);
  assert.deepEqual(sent[2], sent[1], "lost response retries exactly the serialized command");
  assert.deepEqual(sent[0], {
    operationId: "controlled-schedule-op", entityType: "maintenance-schedule", entityId: "controlled-schedule",
    motorcycleId: "controlled-bike", clearEpoch: 3, expectedRevision: 4,
    data: { id: "controlled-schedule", motorcycleId: "controlled-bike", name: "Oil", mileageInterval: 5000 },
  });
  assert.deepEqual(sent[1].data, {
    id: "controlled-record", motorcycleId: "controlled-bike", scheduleId: "controlled-schedule",
    completedMileage: 1000, completedAt: "2024-01-31T19:00:00-05:00",
    providerName: "Owner workshop", partsUsed: ["Filter"], verification: "owner_recorded",
    notes: "Owner report, not verified physical condition",
  });
  assert.equal(sent[1].clearEpoch, 3);
});
}

test("a crash at durable acknowledgement retains byte-identical operation identity for retry", async () => {
  const user = "controlled-ack-crash";
  const values = installStore(user);
  await appendHistoryOperation(AsyncStorage, user, record("ack-record"));
  const raw = values.get(historyOutboxKey(user));
  const normalWrite = AsyncStorage.setItem;
  let failAck = true;
  AsyncStorage.setItem = async (key, value) => {
    if (key === historyOutboxKey(user) && value === "[]" && failAck) {
      failAck = false;
      throw new Error("Injected storage failure before acknowledgement commit");
    }
    await normalWrite(key, value);
  };
  const wire: string[] = [];
  const transport = async (_url: string, options: any) => { wire.push(options.body); return { revision: 1 }; };
  const pending = await replayHistoryOutbox(user, { transport: transport as any });
  assert.equal(pending.length, 1);
  assert.equal(pending[0].blocked, undefined);
  assert.equal(values.get(historyOutboxKey(user)), raw);
  assert.deepEqual(await replayHistoryOutbox(user, { transport: transport as any }), []);
  assert.equal(wire.length, 2);
  assert.equal(wire[0], wire[1]);
});

test("permanent stale/server rejection blocks only that entry and never silently acknowledges or rotates it", async () => {
  const user = "controlled-rejected";
  installStore(user);
  await appendHistoryOperation(AsyncStorage, user, schedule("stale-schedule"));
  await appendHistoryOperation(AsyncStorage, user, schedule("valid-schedule", "another-bike"));
  const sent: string[] = [];
  const transport = async (_url: string, options: any) => {
    const body = JSON.parse(options.body);
    sent.push(body.operationId);
    if (body.entityId === "stale-schedule") throw Object.assign(new Error("Revision is stale"), {
      status: 409, data: { code: "REVISION_CONFLICT" },
    });
    return { revision: 5 };
  };
  const pending = await replayHistoryOutbox(user, { transport: transport as any });
  assert.equal(pending.length, 1);
  assert.equal(pending[0].operationId, "stale-schedule-op");
  assert.deepEqual(pending[0].blocked, { code: "HTTP_409", error: "Revision is stale" });
  assert.deepEqual(sent, ["stale-schedule-op", "valid-schedule-op"]);
  assert.deepEqual(await replayHistoryOutbox(user, { transport: transport as any }), pending);
  assert.equal(sent.length, 2, "blocked work is not automatically resubmitted");
});

test("identity changes in flight retain old-owner work without sending it under the new account", async () => {
  const user = "controlled-owner-before";
  installStore(user);
  await appendHistoryOperation(AsyncStorage, user, schedule("identity-first"));
  await appendHistoryOperation(AsyncStorage, user, record("identity-second"));
  const sent: string[] = [];
  const transport = async (_url: string, options: any) => {
    sent.push(JSON.parse(options.body).operationId);
    setSyncUserId("controlled-owner-after");
    return { revision: 5 };
  };
  const pending = await replayHistoryOutbox(user, { transport: transport as any });
  assert.equal(pending.length, 2, "even the successful in-flight response cannot acknowledge after identity changes");
  assert.deepEqual(sent, ["identity-first-op"]);
  assert.deepEqual(await replayHistoryOutbox(user, { transport: transport as any }), pending);
  assert.deepEqual(await readHistoryOutbox(AsyncStorage, "controlled-owner-after"), []);
  await assert.rejects(() => sendHistoryOperation(user, pending[0], transport as any), /Sync identity changed/);
  assert.equal(sent.length, 1);
});

test("transfer quarantine isolates the revoked motorcycle and does not replay previous-owner entries", async () => {
  const user = "controlled-transfer-mobile";
  const values = installStore(user);
  await appendHistoryOperation(AsyncStorage, user, schedule("transfer-schedule"));
  await appendHistoryOperation(AsyncStorage, user, record("transfer-record", "transfer-schedule"));
  await appendHistoryOperation(AsyncStorage, user, schedule("retained-schedule", "retained-bike"));
  await quarantineTransferredHistoryOperations(user, new Set(["controlled-bike"]));
  const quarantines = [...values.entries()].filter(([key]) => key.startsWith(`@rahal/history-quarantine/${user}/`));
  assert.equal(quarantines.length, 1);
  assert.deepEqual(JSON.parse(quarantines[0][1]).map((item: HistoryOperation) => item.operationId),
    ["transfer-schedule-op", "transfer-record-op"]);
  const sent: any[] = [];
  assert.deepEqual(await replayHistoryOutbox(user, { transport: (async (_url: string, options: any) => {
    sent.push(JSON.parse(options.body));
    return { revision: 5 };
  }) as any }), []);
  assert.deepEqual(sent.map((body) => body.motorcycleId), ["retained-bike"]);
  assert.equal(values.get(quarantines[0][0]), quarantines[0][1], "quarantined history remains intact");
});

test("corrupt persisted journal fails closed without transport or destructive repair", async () => {
  const user = "controlled-corrupt";
  const values = installStore(user);
  values.set(historyOutboxKey(user), "{partial");
  let sent = false;
  await assert.rejects(() => replayHistoryOutbox(user, { transport: (async () => { sent = true; }) as any }),
    /History outbox is corrupted/);
  assert.equal(sent, false);
  assert.equal(values.get(historyOutboxKey(user)), "{partial");
});