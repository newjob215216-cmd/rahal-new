import assert from "node:assert/strict";
import test from "node:test";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { sendHistoryOperation } from "./historySync.ts";
import { setSyncUserId } from "./syncIdentity.ts";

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