import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import http, { type Server } from "node:http";
import https from "node:https";
import express from "express";
import { once } from "node:events";
import { createHash, randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import { Storage } from "@google-cloud/storage";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import { ObjectStorageService } from "../lib/objectStorage";
import { ReplitObjectStorageAdapter } from "../lib/storage/replitAdapter";
import { setReceiptExtractorForTests } from "../routes/aiReceipt";
import { parseReceiptOcr } from "../lib/receiptOcr";
import { SCANNER_DISCLOSURE_VERSION as version } from "../lib/scannerConsent";

const provider = vi.hoisted(() => ({ vision: vi.fn(async () => ({
  choices: [{ message: { content: JSON.stringify({ answer: "The motorcycle tire is visible.", domain: "MOTORCYCLE", intent: "MOTORCYCLE_IMAGE" }) } }],
})) }));
vi.mock("openai", () => ({ default: class { chat = { completions: { create: provider.vision } }; } }));

let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
let t: typeof import("@workspace/db");
let server: Server;
let duplicateServer: Server;
let base: string;
let duplicateBase: string;
const owner = "scanner-security-correction";
const bike = `${owner}-bike`;
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z1S8AAAAASUVORK5CYII=", "base64");
type Media = { bytes: Buffer; size: number; mime: string; generation: string | null };
const objects = new Map<string, Media>();
const writes = vi.fn(async (path: string, bytes: Buffer) => {
  objects.set(path, { bytes, size: bytes.length, mime: "image/png", generation: "1" }); return { generation: "1" };
});
const receipts = vi.fn(async (_bytes: Buffer, _mime: string) => parseReceiptOcr({
  issuer: "Synthetic", invoiceNumber: "synthetic", receiptDate: "2026-10-26",
  total: "10", currency: "USD", completedMileage: "0", work: "Oil",
}));
async function json(method: string, path: string, body?: unknown, origin = base) {
  const r = await fetch(`${origin}/api${path}`, { method,
    headers: { ...fixture.auth(owner), "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}
const decision = (state: string) => json("PUT", "/account/consents/smart-scanner", { state, version });
async function ticket() {
  const r = await json("POST", "/storage/uploads/smart-scanner/request-url", {
    motorcycleId: bike, name: "synthetic.png", size: png.length, contentType: "image/png",
  });
  expect(r.status).toBe(200); return r.body;
}
async function put(claim: any, signal?: AbortSignal) {
  const r = await fetch(`${base}${claim.uploadPath}`, { method: "PUT", signal,
    headers: { ...fixture.auth(owner), "content-type": "image/png" }, body: png });
  return { status: r.status, body: await r.json() };
}
async function accepted() {
  const claim = await ticket();
  const done = await put(claim); expect(done.status).toBe(201);
  return { ...claim, path: done.body.objectPath };
}
const row = async (id: string) => (await t.pool.query("select * from private_upload_claims where id=$1", [id])).rows[0];
const ocr = (path: string) => json("POST", "/ai/media/image", { motorcycleId: bike, objectPath: path, requestId: randomUUID() });
async function poll(check: () => Promise<boolean>) {
  for (let n = 0; n < 300; n++) {
    if (await check()) return;
    await new Promise(r => setTimeout(r, 10));
  }
  throw new Error("Expected real database/transport state not observed");
}
beforeAll(async () => {
  vi.stubEnv("OPENAI_API_KEY", "synthetic-no-live-provider");
  fixture = await createPhase1Database(); t = await import("@workspace/db");
  const { default: app } = await import("../app");
  const { default: duplicate } = await import("../routes/aiMedia");
  server = http.createServer(app).listen(0); await once(server, "listening");
  base = `http://127.0.0.1:${(server.address() as any).port}`;
  duplicateServer = http.createServer(express().use(express.json()).use("/api", duplicate)).listen(0);
  await once(duplicateServer, "listening");
  duplicateBase = `http://127.0.0.1:${(duplicateServer.address() as any).port}`;
  expect((await json("POST", "/account/bootstrap", { email: "synthetic@test.invalid" })).status).toBe(200);
  expect((await json("POST", "/motorcycles", { ...catalogMotorcycle(), id: bike })).status).toBe(201);
  vi.spyOn(ObjectStorageService.prototype, "prepareScannerWrite").mockImplementation(async function (this: ObjectStorageService) {
    return this.writeScannerObject.bind(this);
  });
  vi.spyOn(ObjectStorageService.prototype, "writeScannerObject").mockImplementation(writes);
  vi.spyOn(ObjectStorageService.prototype, "delete").mockResolvedValue();
  vi.spyOn(ObjectStorageService.prototype, "file").mockImplementation(async path => {
    const item = objects.get(path)!;
    return { getMetadata: async () => [{ size: item.size, contentType: item.mime, generation: item.generation }],
      createReadStream: () => Readable.from([item.bytes]) };
  });
  setReceiptExtractorForTests(receipts);
}, 120_000);
beforeEach(async () => {
  provider.vision.mockClear(); receipts.mockClear(); writes.mockClear();
  expect((await decision("GRANTED")).status).toBe(200);
});
afterAll(async () => {
  setReceiptExtractorForTests(undefined); vi.restoreAllMocks(); vi.unstubAllEnvs();
  for (const s of [server, duplicateServer]) if (s?.listening) {
    s.closeAllConnections(); await new Promise<void>(r => s.close(() => r()));
  }
  await fixture?.destroy();
});

it.each(["GRANTED", "WITHDRAWN", "PENDING", "REJECTED", "CONSUMED", "EXPIRED", "INCOMPLETE"])(
  "F-01 blocks scanner-purpose vision authority: %s", async state => {
    const claim = state === "PENDING" ? await ticket() : await accepted();
    const saved = await row(claim.claimId);
    if (["REJECTED", "CONSUMED"].includes(state)) await t.pool.query("update private_upload_claims set status=$2 where id=$1", [claim.claimId, state]);
    if (state === "INCOMPLETE") await t.pool.query("update private_upload_claims set completed_at=null where id=$1", [claim.claimId]);
    if (state === "EXPIRED") await t.pool.query("update private_upload_claims set expires_at=now()-interval '1 second' where id=$1", [claim.claimId]);
    if (state === "WITHDRAWN") expect((await decision(state)).body.state).toBe("WITHDRAWN");
    const conversationId = randomUUID();
    await t.db.insert(t.aiConversationsTable).values({ id: conversationId, ownerId: owner, motorcycleId: bike, locale: "en", motorcycleContext: {} });
    const result = await json("POST", "/ai/media/vision", {
      motorcycleId: bike, objectPath: saved.object_path, conversationId, requestId: randomUUID(), content: "Describe this motorcycle",
    });
    expect(result).toMatchObject({ status: 403, body: { code: "UPLOAD_PURPOSE_FORBIDDEN" } });
    expect(provider.vision).not.toHaveBeenCalled(); expect(receipts).not.toHaveBeenCalled();
    expect((await row(claim.claimId)).consumed_at).toEqual(saved.consumed_at);
  });

it.each(["image", "document", "sound"])("F-01 rejects scanner claims even in independently mounted shared %s handler", async kind => {
  const claim = await accepted();
  // Persisted references cannot hide scanner origin from the shared guard.
  await t.pool.query("update motorcycles set image_url=$2 where id=$1", [bike, claim.path]);
  try {
    const r = await json("POST", `/ai/media/${kind}`, { motorcycleId: bike, objectPath: claim.path, requestId: randomUUID() }, duplicateBase);
    expect(r).toMatchObject({ status: 403, body: { code: "UPLOAD_PURPOSE_FORBIDDEN" } });
    expect((await row(claim.claimId)).consumed_at).toBeNull();
    expect(provider.vision).not.toHaveBeenCalled(); expect(receipts).not.toHaveBeenCalled();
  } finally { await t.pool.query("update motorcycles set image_url=null where id=$1", [bike]); }
});

it("F-01 retains permitted generic vision under withdrawn scanner consent", async () => {
  await decision("WITHDRAWN");
  const id = randomUUID(); const path = `/objects/uploads/${id}`;
  await t.db.insert(t.uploadClaimsTable).values({ id, ownerId: owner, motorcycleId: bike, objectPath: path,
    mimeType: "image/png", declaredSize: png.length, expiresAt: new Date(Date.now() + 600_000) });
  objects.set(path, { bytes: png, size: png.length, mime: "image/png", generation: "1" });
  const conversationId = randomUUID();
  await t.db.insert(t.aiConversationsTable).values({ id: conversationId, ownerId: owner, motorcycleId: bike, locale: "en", motorcycleContext: {} });
  expect((await json("POST", "/ai/media/vision", {
    motorcycleId: bike, objectPath: path, conversationId, requestId: randomUUID(), content: "Describe this motorcycle",
  })).status).toBe(201);
  expect(provider.vision).toHaveBeenCalledTimes(1); expect(receipts).not.toHaveBeenCalled();
});

it("F-03 matching identity submits exactly the verified buffer and MIME to OCR", async () => {
  const claim = await accepted();
  expect((await ocr(claim.path)).status).toBe(201);
  expect(receipts).toHaveBeenCalledTimes(1);
  expect(receipts.mock.calls[0][0].equals(png)).toBe(true);
  expect(receipts.mock.calls[0][1]).toBe("image/png");
  expect(vi.mocked(ObjectStorageService.prototype.file).mock.calls.at(-1)).toEqual([claim.path, "1"]);
});

it.each(["BYTES", "GENERATION", "SIZE", "ACTUAL_LENGTH", "CHECKSUM", "MIME", "SIGNATURE", "MISSING_GENERATION", "MISSING_CHECKSUM", "MISSING_SIZE", "MISSING_MIME"])(
  "F-03 rejects %s mismatch before external OCR", async mismatch => {
    const claim = await accepted(); const item = objects.get(claim.path)!;
    if (mismatch === "BYTES") { item.bytes = Buffer.from(png); item.bytes[item.bytes.length - 1] ^= 1; }
    if (mismatch === "GENERATION") item.generation = "2";
    if (mismatch === "SIZE") item.size += 1;
    if (mismatch === "ACTUAL_LENGTH") item.bytes = Buffer.concat([png, Buffer.from("extra")]);
    if (mismatch === "CHECKSUM") await t.pool.query("update private_upload_claims set checksum=$2 where id=$1", [claim.claimId, "0".repeat(64)]);
    if (mismatch === "MIME") item.mime = "image/jpeg";
    if (mismatch === "SIGNATURE") {
      item.bytes = Buffer.alloc(png.length);
      // Matching saved hash but not a supported image, so the signature guard
      // itself must execute (rather than hiding behind a hash mismatch).
      await t.pool.query("update private_upload_claims set checksum=$2 where id=$1", [claim.claimId, createHash("sha256").update(item.bytes).digest("hex")]);
    }
    const missing = ({ MISSING_GENERATION: "provider_generation", MISSING_CHECKSUM: "checksum", MISSING_SIZE: "actual_size", MISSING_MIME: "detected_mime_type" } as Record<string, string>)[mismatch];
    if (missing) await t.pool.query(`update private_upload_claims set ${missing}=null where id=$1`, [claim.claimId]);
    const result = await ocr(claim.path);
    expect(result.status).toBe(mismatch === "SIGNATURE" ? 415 : 409);
    expect(receipts).not.toHaveBeenCalled(); expect(provider.vision).not.toHaveBeenCalled();
  });

it("F-02 actual local GCS transport closes before account lock release and waiting withdrawal; terminal claim and cleanup survive", async () => {
  const claim = await ticket();
  vi.stubEnv("PRIVATE_OBJECT_DIR", "/synthetic-bucket/private");
  const sdk = new Storage({ projectId: "synthetic" });
  const auth = sdk.authClient.fromJSON({ type: "authorized_user", client_id: "synthetic", client_secret: "synthetic", refresh_token: "synthetic" });
  auth.credentials = { access_token: "synthetic-local-only", expiry_date: Date.now() + 3_600_000 };
  sdk.authClient.cachedCredential = auth;
  const adapter = new ReplitObjectStorageAdapter();
  (adapter as any).client = sdk;
  let remote!: http.ServerResponse;
  let requestSeen!: () => void;
  const seen = new Promise<void>(r => { requestSeen = r; });
  let received = 0; let requestClosed = false; let socketClosed = false; let settled = false;
  const local = http.createServer((req, res) => {
    remote = res; req.on("data", b => { received += b.length; }); req.on("end", requestSeen);
  }).listen(0, "127.0.0.1"); await once(local, "listening");
  const client = new AbortController();
  const native = vi.spyOn(https, "request").mockImplementation(((url: URL, options: any) => {
    const req = http.request(`http://127.0.0.1:${(local.address() as any).port}${url.pathname}${url.search}`, options);
    req.on("close", () => { requestClosed = true; });
    req.on("socket", s => s.once("close", () => { socketClosed = true; }));
    return req;
  }) as any);
  vi.mocked(ObjectStorageService.prototype.prepareScannerWrite).mockImplementationOnce(async signal => {
    const write = await adapter.prepareScannerWrite(signal);
    return async (path: string, bytes: Buffer, mime: string, operationSignal: AbortSignal) => {
      try { return await write(path, bytes, mime, operationSignal); }
      finally {
        expect(socketClosed && requestClosed).toBe(true);
        // This query runs before the route's transaction can roll back.
        expect((await t.pool.query("select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and query like '%rahal_users%' and cardinality(pg_blocking_pids(pid))>0")).rowCount).toBeGreaterThan(0);
        settled = true;
      }
    };
  });
  const upload = put(claim, client.signal).catch(() => null);
  let withdrawing: ReturnType<typeof decision> | undefined;
  try {
    await seen;
    let acknowledged = false;
    withdrawing = decision("WITHDRAWN").then(result => {
      expect(settled && socketClosed && requestClosed).toBe(true);
      acknowledged = true; return result;
    });
    await poll(async () => !!(await t.pool.query("select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and query like '%rahal_users%'")).rowCount);
    expect(acknowledged || settled || requestClosed || socketClosed).toBe(false);
    client.abort();
    await upload; expect((await withdrawing).body.state).toBe("WITHDRAWN");
    expect(settled).toBe(true);
    const bytesAtSettlement = received;
    remote.end(JSON.stringify({ generation: "late-999" }));
    await new Promise(r => setTimeout(r, 30));
    expect(received).toBe(bytesAtSettlement);
    const saved = await row(claim.claimId);
    expect(saved.status).toBe("REJECTED"); expect(saved.consumed_at).not.toBeNull();
    expect(saved.completed_at).toBeNull(); expect(saved.provider_generation).toBeNull();
    expect((await t.pool.query("select count(*) from private_object_cleanup_jobs where object_path=$1", [saved.object_path])).rows[0].count).toBe("1");
    await decision("GRANTED");
    expect((await put(claim)).status).toBe(409); expect(native).toHaveBeenCalledTimes(1);
    expect(receipts).not.toHaveBeenCalled(); expect(provider.vision).not.toHaveBeenCalled();
    console.log("REAL PG + INSTALLED GOOGLE AUTH + LOCAL NATIVE GCS TRANSPORT: withdrawal waited; cancellation closed request/socket under lock; consumed claim, cleanup and no-retry preserved");
  } finally {
    client.abort(); await upload; if (withdrawing) await withdrawing;
    native.mockRestore(); local.closeAllConnections(); await new Promise<void>(r => local.close(() => r()));
  }
});

it("F-02 credential preparation holds no account lock and a withdrawal during preparation prevents any upload", async () => {
  const claim = await ticket();
  let prepared!: () => void; let release!: () => void;
  const entered = new Promise<void>(r => { prepared = r; });
  const hold = new Promise<void>(r => { release = r; });
  vi.mocked(ObjectStorageService.prototype.prepareScannerWrite).mockImplementationOnce(async () => {
    prepared(); await hold; return writes;
  });
  const upload = put(claim);
  await entered;
  try { expect((await decision("WITHDRAWN")).body.state).toBe("WITHDRAWN"); }
  finally { release(); }
  expect((await upload).status).toBe(403); expect(writes).not.toHaveBeenCalled();
  const saved = await row(claim.claimId);
  expect(saved.status).toBe("REJECTED"); expect(saved.consumed_at).not.toBeNull();
});
