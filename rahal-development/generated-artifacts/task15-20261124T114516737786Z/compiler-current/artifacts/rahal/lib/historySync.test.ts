import assert from "node:assert/strict";
import test from "node:test";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { replayHistoryOutbox, sendHistoryOperation } from "./historySync.ts";
import { setSyncUserId } from "./syncIdentity.ts";
import { appendHistoryOperation, historyOutboxKey, readHistoryOutbox, type HistoryOperation } from "@workspace/history-sync";
import { assertOdometerAuthorityInput } from "../../api-server/src/lib/odometerAuthority.ts";
import { assertEvidenceAuthorityInput } from "../../api-server/src/lib/evidenceAuthority.ts";
import { requestHash } from "../../api-server/src/lib/syncPrimitives.ts";

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { "content-type": "application/json" },
});

function installStore() {
  const values = new Map<string, string>();
  (AsyncStorage as any).getItem = async (key: string) => values.get(key) ?? null;
  (AsyncStorage as any).setItem = async (key: string, value: string) => { values.set(key, value); };
  (AsyncStorage as any).removeItem = async (key: string) => { values.delete(key); };
  return values;
}

const bike = (value: any = {}) => ({
  kind: "motorcycle" as const, id: "bike-1", operationId: "base-op",
  value: { id: "bike-1", manufacturer: "A", model: "B", year: 2020, imageUri: "file:///bike.jpg", ...value },
});

test("motorcycle photo continuation completes claim, stages it, and attaches", async () => {
  installStore(); setSyncUserId("photo-owner");
  const oldFetch = globalThis.fetch;
  const calls: string[] = [];
  (globalThis as any).fetch = async (input: any) => {
    calls.push(String(input));
    if (String(input).startsWith("file:")) return new Response(new Blob(["x"], { type: "image/png" }));
    if (String(input).includes("request-url")) return json({ uploadURL: "https://upload", objectPath: "/objects/new", expiresAt: new Date(Date.now() + 60_000).toISOString() });
    if (String(input) === "https://upload") return new Response(null, { status: 200 });
    if (String(input).includes("complete")) return json({ claimId: "claim-1", objectPath: "/objects/new" });
    throw new Error(`unexpected fetch ${input}`);
  };
  const urls: string[] = [];
  const transport = async (url: string) => {
    urls.push(url);
    if (url === "/api/sync/mutate") return { revision: 3 };
    return { revision: 4 };
  };
  try {
    const result: any = await sendHistoryOperation("photo-owner", bike(), transport as any);
    assert.equal(result.value.revision, 4);
    assert.deepEqual(urls, ["/api/sync/mutate", "/api/motorcycles/bike-1/photo"]);
    assert.ok(calls.some((call) => call.includes("complete")));
  } finally { globalThis.fetch = oldFetch; }
});

test("photo attach retries the same operation after committed response loss without uploading", async () => {
  installStore(); setSyncUserId("replay-owner");
  const operation: any = bike({
    imageUri: "file:///bike.jpg", imageClaimId: "claim-1", imageObjectPath: "/objects/new",
    claimId: "claim-1", objectPath: "/objects/new", imageClaimExpiresAt: new Date(Date.now() - 1).toISOString(),
    imageExpectedRevision: 3, imageOperationId: "photo-op", imageReuploadAttempted: false,
  });
  let photos = 0;
  const transport = async (url: string) => {
    if (url.includes("/photo")) {
      photos++;
      if (photos === 1) { const error: any = new Error("network"); error.code = "NETWORK"; throw error; }
      return { revision: 4 };
    }
    throw new Error("base sync must not run");
  };
  await assert.rejects(() => sendHistoryOperation("replay-owner", operation, transport as any));
  const result: any = await sendHistoryOperation("replay-owner", operation, transport as any);
  assert.equal(result.value.revision, 4);
  assert.equal(photos, 2);
});

test("expired uncommitted claim uploads once with a new operation and rejects unknown MIME", async () => {
  installStore(); setSyncUserId("expired-owner");
  const oldFetch = globalThis.fetch; let uploads = 0;
  (globalThis as any).fetch = async (input: any) => {
    const url = String(input);
    if (url.startsWith("file:")) return new Response(new Blob(["x"], { type: "image/gif" }));
    if (url.includes("request-url")) { uploads++; return json({ uploadURL: "https://upload", objectPath: "/objects/retry", expiresAt: new Date(Date.now() + 60_000).toISOString() }); }
    throw new Error("unknown MIME must stop before PUT");
  };
  const operation: any = bike({
    imageClaimId: "expired", imageObjectPath: "/objects/old", claimId: "expired", objectPath: "/objects/old",
    imageClaimExpiresAt: new Date(Date.now() - 1).toISOString(), imageExpectedRevision: 3, imageOperationId: "old-photo",
  });
  try {
    const error: any = await sendHistoryOperation("expired-owner", operation, (async (url: string) => {
      if (url.includes("/photo")) { errorForInvalidClaim(); }
      throw new Error("base sync must not run");
    }) as any).catch((error) => error);
    assert.match(error.message, /unsupported image MIME/);
    assert.equal(uploads, 0);
  } finally { globalThis.fetch = oldFetch; }
});

test("expired photo claim recovers once with a fresh completed claim and stable revision", async () => {
  installStore(); setSyncUserId("expired-recovery-owner");
  const oldFetch = globalThis.fetch;
  let requests = 0;
  let puts = 0;
  let completions = 0;
  const photoBodies: any[] = [];
  (globalThis as any).fetch = async (input: any) => {
    const url = String(input);
    if (url.startsWith("file:")) return new Response(new Blob(["image"], { type: "image/jpeg" }));
    if (url.includes("request-url")) {
      requests++;
      return json({
        uploadURL: "https://upload-recovery",
        objectPath: "/objects/uploads/recovered-photo",
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      });
    }
    if (url === "https://upload-recovery") {
      puts++;
      return new Response(null, { status: 200 });
    }
    if (url.includes("complete")) {
      completions++;
      return json({ claimId: "fresh-claim", objectPath: "/objects/uploads/recovered-photo" });
    }
    throw new Error(`unexpected fetch ${url}`);
  };
  const operation: any = bike({
    imageClaimId: "expired-claim", imageObjectPath: "/objects/uploads/old-photo",
    imageClaimExpiresAt: new Date(Date.now() - 1).toISOString(),
    imageExpectedRevision: 3, imageOperationId: "old-operation",
  });
  try {
    const result: any = await sendHistoryOperation("expired-recovery-owner", operation, (async (
      url: string, options: any,
    ) => {
      assert.equal(url, "/api/motorcycles/bike-1/photo");
      const body = JSON.parse(options.body);
      photoBodies.push(body);
      if (body.claimId === "expired-claim") errorForInvalidClaim();
      assert.equal(body.claimId, "fresh-claim");
      return { revision: 4 };
    }) as any);
    assert.equal(result.value.revision, 4);
    assert.equal(result.value.imageClaimId, "fresh-claim");
    assert.equal(result.value.imageReuploadAttempted, true);
    assert.equal(requests, 1);
    assert.equal(puts, 1);
    assert.equal(completions, 1);
    assert.equal(photoBodies.length, 2);
    assert.deepEqual(photoBodies.map(({ expectedRevision }) => expectedRevision), [3, 3]);
    assert.notEqual(photoBodies[0].operationId, photoBodies[1].operationId);
    const alreadyRetried = bike({
      ...result.value,
      imageClaimExpiresAt: new Date(Date.now() - 1).toISOString(),
    });
    await assert.rejects(
      () => sendHistoryOperation("expired-recovery-owner", alreadyRetried, (async () => errorForInvalidClaim()) as any),
      /expired/,
    );
    assert.equal(requests, 1);
  } finally { globalThis.fetch = oldFetch; }
});

function errorForInvalidClaim(): never {
  const error: any = new Error("expired");
  error.data = { code: "UPLOAD_CLAIM_INVALID" };
  throw error;
}

test("ride operations retain their existing transport branch", async () => {
  setSyncUserId("ride-owner");
  let called = "";
  await sendHistoryOperation("ride-owner", { kind: "ride", id: "ride-1", value: {
    id: "ride-1", motorcycleId: "bike-1",
    startedAt: "2026-01-01T00:00:00Z", endedAt: "2026-01-01T00:10:00Z",
  } }, (async (url: string) => {
    called = url; return { motorcycleRevision: 2 };
  }) as any);
  assert.equal(called, "/api/sync/mutate");
});

// Exercise the real server authority checks before the receipt lookup, not a
// permissive transport mock. Receipt hashing is also the production function.
function guardedSyncTransport() {
  const receipts = new Map<string, { hash: string; response: { revision: number } }>();
  const calls: any[] = [];
  let writes = 0;
  let loseNextResponse = false;
  const transport = async (url: string, options: any) => {
    assert.equal(url, "/api/sync/mutate");
    const body = JSON.parse(options.body);
    calls.push(body);
    try {
      if (body.entityType === "maintenance-record") assertEvidenceAuthorityInput(body.data);
      assertOdometerAuthorityInput(body);
    } catch (error) { throw Object.assign(error as Error, { status: 403 }); }
    const hash = requestHash(body);
    const prior = receipts.get(body.operationId);
    if (prior) {
      if (prior.hash !== hash) throw Object.assign(new Error("Operation ID payload mismatch"), { status: 409 });
      return prior.response;
    }
    const response = { revision: Number(body.expectedRevision ?? 0) + 1 };
    receipts.set(body.operationId, { hash, response });
    writes++;
    if (loseNextResponse) { loseNextResponse = false; throw new Error("Lost acknowledgement"); }
    return response;
  };
  return { transport, receipts, calls, writes: () => writes, loseResponse: () => { loseNextResponse = true; } };
}

test("D07.1 production history sender preserves persisted millisecond/microsecond instants across lost acknowledgements", async () => {
  for (const [startedAt, expected] of [
    [Date.parse("2026-10-01T10:00:00.013Z"), "2026-10-01T10:00:00.013Z"],
    ["2026-10-01T12:00:00.012001+02:00", "2026-10-01T10:00:00.012001Z"],
    ["2026-10-01T10:00:00.999999Z", "2026-10-01T10:00:00.999999Z"],
  ] as const) {
    const store = installStore(), user = "precision-sender";
    setSyncUserId(user);
    await appendHistoryOperation(AsyncStorage, user, {
      kind: "ride", id: "precision-ride", operationId: "precision-send",
      value: { id: "precision-ride", motorcycleId: "bike", startedAt, endedAt: "2026-10-01T10:01:00.012999Z", route: [] },
    });
    assert.equal(JSON.parse(store.get(historyOutboxKey(user))!)[0].value.startedAt, startedAt);
    const server = guardedSyncTransport();
    server.loseResponse();
    assert.equal((await replayHistoryOutbox(user, { transport: server.transport as any })).length, 1);
    const receipt = structuredClone(server.receipts.get("precision-send"));
    assert.deepEqual(await replayHistoryOutbox(user, { transport: server.transport as any }), []);
    assert.equal(server.writes(), 1);
    assert.deepEqual(server.calls[0], server.calls[1]);
    assert.equal(server.calls[0].data.startedAt, expected);
    assert.equal(server.calls[0].data.endedAt, "2026-10-01T10:01:00.012999Z");
    assert.deepEqual(server.receipts.get("precision-send"), receipt);
  }
});

for (const isVerified of [false, true]) {
  for (const existingReceipt of [false, true]) {
    test(`persisted schedule isVerified=${isVerified} drains safely (existing receipt=${existingReceipt})`, async () => {
      const store = installStore();
      const user = `schedule-${isVerified}-${existingReceipt}`;
      setSyncUserId(user);
      const data = {
        id: "schedule-1", motorcycleId: "bike-1", name: "Oil", mileageInterval: 5000, timeIntervalDays: 365,
        lastCompletedMileage: 1000, lastCompletedAt: "2024-01-01T00:00:00Z", nextMileage: 6000,
        nextAt: "2025-01-01T00:00:00Z", sourceId: "owner-source", reminderThresholds: [100, 500],
      };
      await appendHistoryOperation(AsyncStorage, user, {
        kind: "maintenance-schedule", id: data.id, operationId: "durable-schedule-operation",
        clearEpoch: 3, expectedRevision: 4,
        value: { ...data, isVerified, sourceLabel: "Display label", sourceUri: "https://example.test",
          revision: 5, odometerAuthority: { authority: "application_current_value" }, evidenceAuthority: {},
          measurementAdjudication: { states: { measured: false } }, adjudicationStatus: "PENDING",
          healthEligibility: { decision: "undecided" }, eligibilityOverride: false, sufficientEvidenceApproval: null,
          manifest: {}, canonicalHash: "cached-not-command", calculationGeneration: "cached", authorityState: null },
      });
      const raw = store.get(historyOutboxKey(user))!;
      assert.equal(JSON.parse(raw)[0].value.isVerified, isVerified);
      const persisted = (await readHistoryOutbox(AsyncStorage, user))[0];
      const envelope = {
        operationId: persisted.operationId, entityType: "maintenance-schedule", entityId: data.id,
        motorcycleId: data.motorcycleId, clearEpoch: 3, expectedRevision: 4, data,
      };
      const server = guardedSyncTransport();
      if (existingReceipt) server.receipts.set(persisted.operationId!, { hash: requestHash(envelope), response: { revision: 5 } });
      else server.loseResponse();
      const first = await replayHistoryOutbox(user, { transport: server.transport as any });
      if (!existingReceipt) {
        assert.equal(first.length, 1);
        assert.equal(first[0].operationId, persisted.operationId);
        assert.equal(first[0].blocked, undefined);
        assert.equal(store.get(historyOutboxKey(user)), raw, "response loss must leave the persisted command untouched");
      } else assert.deepEqual(first, []);
      assert.deepEqual(await replayHistoryOutbox(user, { transport: server.transport as any }), []);
      assert.equal(server.writes(), existingReceipt ? 0 : 1);
      assert.equal(server.receipts.size, 1);
      for (const body of server.calls) assert.deepEqual(body, envelope);
      assert.equal(server.calls.length, existingReceipt ? 1 : 2);
      // Proof the actual guard, including on an existing receipt, is not bypassed.
      await assert.rejects(() => server.transport("/api/sync/mutate", {
        body: JSON.stringify({ ...envelope, data: { ...data, isVerified } }),
      }), (error: any) => error.status === 403 && error.code === "ODOMETER_AUTHORITY_FORBIDDEN");
       await assert.rejects(() => server.transport("/api/sync/mutate", {
         body: JSON.stringify({ ...envelope, data: { ...data, adjudicationStatus: null } }),
       }), (error: any) => error.status === 403 && error.code === "MEASUREMENT_ADJUDICATION_FORBIDDEN");
       await assert.rejects(() => server.transport("/api/sync/mutate", {
         body: JSON.stringify({ ...envelope, data: { ...data, eligibilityOverride: false } }),
       }), (error: any) => error.status === 403 && error.code === "HEALTH_ELIGIBILITY_FORBIDDEN");
       await assert.rejects(() => server.transport("/api/sync/mutate", {
         body: JSON.stringify({ ...envelope, data: { ...data, manifest: null, canonicalHash: "forged" } }),
       }), (error: any) => error.status === 403 && error.code === "HEALTH_ELIGIBILITY_FORBIDDEN");
       await appendHistoryOperation(AsyncStorage, user, {
         kind: "maintenance-record", id: "linked-record", operationId: "durable-linked-record",
         value: { id: "linked-record", motorcycleId: data.motorcycleId, scheduleId: data.id,
           completedMileage: 1000, completedAt: "2024-01-01T00:00:00Z",
           measurementAdjudication: {}, measurementAuthority: "not_established", healthEligibility: { decision: "undecided" } },
       });
       assert.deepEqual(await replayHistoryOutbox(user, { transport: server.transport as any }), []);
       assert.equal(server.calls.at(-1).data.scheduleId, data.id);
       assert.equal(server.calls.at(-1).operationId, "durable-linked-record");
       assert.equal(Object.hasOwn(server.calls.at(-1).data, "measurementAdjudication"), false);
       assert.equal(Object.hasOwn(server.calls.at(-1).data, "healthEligibility"), false);
    });
  }
}

test("a pre-normalization receipt hash mismatch remains visible without duplicate writes or unsafe acknowledgement", async () => {
  installStore();
  const user = "old-schedule-receipt";
  setSyncUserId(user);
  const value = { id: "schedule", motorcycleId: "bike", name: "Oil", isVerified: false, manifest: {}, canonicalHash: "old-display-hash" };
  const [operation] = await appendHistoryOperation(AsyncStorage, user, {
    kind: "maintenance-schedule", id: value.id, operationId: "old-operation", value,
  });
  const oldEnvelope = { operationId: operation.operationId, entityType: operation.kind,
    entityId: value.id, motorcycleId: value.motorcycleId, clearEpoch: 0, data: value };
  const server = guardedSyncTransport();
  const oldReceipt = { hash: requestHash(oldEnvelope), response: { revision: 1 } };
  server.receipts.set(operation.operationId!, oldReceipt);
  const pending = await replayHistoryOutbox(user, { transport: server.transport as any });
  assert.equal(pending.length, 1);
  assert.equal(pending[0].operationId, operation.operationId);
  assert.equal(pending[0].blocked?.code, "HTTP_409");
  assert.equal(server.writes(), 0);
  assert.deepEqual(server.receipts.get(operation.operationId!), oldReceipt);
});

test("other production outbox branches serialize business commands, not cached authority metadata", async () => {
  installStore();
  const user = "business-command-owner";
  setSyncUserId(user);
  const metadata = { isVerified: true, odometerAuthority: {}, evidenceAuthority: {}, configurationTruth: {},
    measurementAdjudication: {}, measurementAuthority: "not_established", resolvedConflictState: false,
    healthEligibility: { decision: "undecided" }, eligibilityState: "eligible", healthAuthority: null, sufficientEvidenceApproval: false,
    manifest: {}, canonicalHash: "cached-not-command", calculationGeneration: "cached", authorityState: null,
    evidenceTier: "VERIFIED_OCR", verification: "independently_verified", ownerId: "old-owner", revision: 17 };
  const record = { id: "record", motorcycleId: "bike", scheduleId: "schedule", completedMileage: 100,
    completedAt: "2024-01-01T00:00:00Z", oilType: "10W40", cost: 0, notes: "Owner note", receiptUrl: "/objects/receipt" };
  const operations: HistoryOperation[] = [
    { kind: "motorcycle", id: "bike", value: { id: "bike", manufacturer: "Honda", model: "CB", year: "2020",
      engineSize: "500", mileage: 1000, nickname: "Owner", ...metadata } },
    { kind: "ride", id: "ride", value: { id: "ride", motorcycleId: "bike", startedAt: 1704067200000,
      endedAt: 1704067260000, distanceKm: 2, durationSeconds: 60, averageSpeedKmh: 120, maxSpeedKmh: 130,
      route: [], startLocation: { latitude: 24, longitude: 46 }, endLocation: { latitude: 25, longitude: 47 },
      syncStatus: "synced", ...metadata } },
    { kind: "maintenance-record", id: "record", value: { ...record, workshop: "Owner workshop", parts: ["filter"], ...metadata } },
  ];
  for (const operation of operations) await appendHistoryOperation(AsyncStorage, user, operation);
  const server = guardedSyncTransport();
  assert.deepEqual(await replayHistoryOutbox(user, { transport: server.transport as any }), []);
  assert.equal(server.writes(), 3);
  for (const body of server.calls) for (const key of Object.keys(metadata)) assert.equal(Object.hasOwn(body.data, key), false, key);
  assert.deepEqual(server.calls.find((body) => body.entityType === "maintenance-record").data,
    { ...record, providerName: "Owner workshop", partsUsed: ["filter"] });
  assert.deepEqual(server.calls.find((body) => body.entityType === "ride").data, {
    id: "ride", motorcycleId: "bike", clientRequestId: "ride",
    startedAt: "2024-01-01T00:00:00.000Z", endedAt: "2024-01-01T00:01:00.000Z",
    distanceKm: 2, durationSeconds: 60, averageSpeedKmh: 120, maxSpeedKmh: 130, route: [],
    startLocation: { latitude: 24, longitude: 46 }, endLocation: { latitude: 25, longitude: 47 }, syncStatus: "synced",
  });
  assert.deepEqual(server.calls.find((body) => body.entityType === "motorcycle").data, {
    manufacturer: "Honda", model: "CB", modelYear: 2020, engineSize: "500", currentMileage: 1000, nickname: "Owner",
  });
});