import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createServer, request as httpRequest, type Server } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import { ObjectStorageService } from "../lib/objectStorage";
import { setReceiptExtractorForTests } from "../routes/aiReceipt";
import { parseReceiptOcr } from "../lib/receiptOcr";
import { SCANNER_DISCLOSURE_VERSION as version } from "../lib/scannerConsent";
import { SCANNER_UPLOAD_DEADLINE_MS } from "../routes/scannerUpload";

describe("scanner server acceptance — real PostgreSQL, synthetic media, mocked providers", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let t: typeof import("@workspace/db"); let server: Server; let base: string;
  const owner = "acceptance-owner"; const other = "acceptance-other";
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z1S8AAAAASUVORK5CYII=", "base64");
  const objects = new Map<string, Buffer>();
  const write = vi.fn(async (path: string, bytes: Buffer, _mime: string, signal: AbortSignal) => {
    signal.throwIfAborted(); objects.set(path, bytes); return { generation: "1" };
  });
  const ai = vi.fn(async () => parseReceiptOcr({
    issuer: "Synthetic", invoiceNumber: "synthetic", receiptDate: "2026-10-25",
    total: "10", currency: "USD", completedMileage: "0", work: "Oil",
  }));
  async function json(method: string, path: string, body?: unknown, actor = owner) {
    const r = await fetch(`${base}/api${path}`, { method,
      headers: { ...fixture.auth(actor), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  }
  const decision = (state: string, actor = owner) => json("PUT", "/account/consents/smart-scanner", { state, version }, actor);
  const ticket = () => json("POST", "/storage/uploads/smart-scanner/request-url", {
    motorcycleId: `${owner}-bike`, name: "synthetic.png", contentType: "image/png", size: png.length,
  });
  async function put(id: string, actor = owner, bytes = png, mime = "image/png") {
    const r = await fetch(`${base}/api/storage/uploads/smart-scanner/${id}`, {
      method: "PUT", headers: { ...fixture.auth(actor), "content-type": mime, "x-consent": "true" }, body: bytes,
    });
    return { status: r.status, body: await r.json() };
  }
  const row = async (id: string) => (await t.pool.query("select * from private_upload_claims where id=$1", [id])).rows[0];
  async function poll(check: () => Promise<boolean>) {
    for (let n = 0; n < 200; n++) { if (await check()) return; await new Promise(r => setTimeout(r, 10)); }
    throw new Error("Expected PostgreSQL state not observed");
  }
  beforeAll(async () => {
    fixture = await createPhase1Database(); t = await import("@workspace/db");
    const { default: app } = await import("../app");
    server = createServer(app).listen(0); await once(server, "listening");
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    for (const actor of [owner, other]) {
      expect((await json("POST", "/account/bootstrap", { email: `${actor}@test.invalid` }, actor)).status).toBe(200);
      expect((await json("POST", "/motorcycles", { ...catalogMotorcycle(), id: `${actor}-bike` }, actor)).status).toBe(201);
    }
    vi.spyOn(ObjectStorageService.prototype, "writeScannerObject").mockImplementation(write);
    vi.spyOn(ObjectStorageService.prototype, "prepareScannerWrite").mockImplementation(async function (this: ObjectStorageService) {
      return this.writeScannerObject.bind(this);
    });
    vi.spyOn(ObjectStorageService.prototype, "delete").mockResolvedValue();
    vi.spyOn(ObjectStorageService.prototype, "file").mockImplementation(async path => ({
      getMetadata: async () => [{ size: objects.get(path)?.length ?? 0, contentType: "image/png", generation: "1" }],
      createReadStream: () => Readable.from([objects.get(path) ?? Buffer.alloc(0)]),
    }));
    setReceiptExtractorForTests(ai);
  }, 120_000);
  beforeEach(async () => {
    write.mockClear(); ai.mockClear();
    await t.pool.query("delete from scanner_consent_decisions where user_id=any($1)", [[owner, other]]);
  });
  afterEach(() => { expect(ai.mock.calls.length).toBeLessThanOrEqual(1); });
  afterAll(async () => {
    setReceiptExtractorForTests(undefined); vi.restoreAllMocks();
    if (server?.listening) { server.closeAllConnections(); await new Promise<void>(r => server.close(() => r())); }
    await fixture?.destroy();
  });

  it.each(["ABSENT", "DENIED", "WITHDRAWN", "OLD"])("%s consent rejects forged direct acceptance before provider writes", async state => {
    await decision("GRANTED"); const issued = await ticket(); expect(issued.status).toBe(200);
    if (state === "ABSENT") await t.pool.query("delete from scanner_consent_decisions where user_id=$1", [owner]);
    else if (state === "OLD") await t.pool.query("update scanner_consent_decisions set version='old' where user_id=$1", [owner]);
    else await decision(state);
    expect((await put(issued.body.claimId)).status).toBe(403);
    expect((await ticket()).status).toBe(403);
    expect(write).not.toHaveBeenCalled(); expect(ai).not.toHaveBeenCalled();
  });

  it("issues no signed capability, accepts exactly once and independently dispatches AI", async () => {
    await decision("GRANTED");
    const sign = vi.spyOn(ObjectStorageService.prototype, "uploadUrl");
    const issued = await ticket(); expect(issued.status).toBe(200);
    expect(issued.body.uploadURL).toBeUndefined(); expect(issued.body.objectPath).toBeUndefined();
    expect(sign).not.toHaveBeenCalled(); sign.mockRestore();
    const done = await put(issued.body.claimId); expect(done.status).toBe(201);
    expect(await row(issued.body.claimId)).toMatchObject({ status: "COMPLETED", purpose: "smart_scanner_external_ai_processing", consumed_at: null });
    expect((await put(issued.body.claimId)).status).toBe(409);
    expect(write).toHaveBeenCalledTimes(1);
    const result = await json("POST", "/ai/media/image", { motorcycleId: `${owner}-bike`, objectPath: done.body.objectPath, requestId: randomUUID() });
    expect(result.status).toBe(201); expect(ai).toHaveBeenCalledTimes(1);
  });

  it("a foreign account, unauthenticated caller and malformed claim cannot accept", async () => {
    await decision("GRANTED"); await decision("GRANTED", other); const issued = await ticket();
    expect((await put(issued.body.claimId, other)).status).toBe(409);
    expect((await put("not-a-claim")).status).toBe(400);
    const r = await fetch(`${base}${issued.body.uploadPath}`, { method: "PUT", headers: { "content-type": "image/png" }, body: png });
    expect(r.status).toBe(401); expect(write).not.toHaveBeenCalled();
  });

  it.each(["EXPIRED", "COMPLETED", "REJECTED", "CONSUMED"])("rejects %s claims and never finalizes them again", async state => {
    await decision("GRANTED"); const issued = await ticket();
    if (state === "EXPIRED") await t.pool.query("update private_upload_claims set expires_at=now()-interval '1 second' where id=$1", [issued.body.claimId]);
    else await t.pool.query("update private_upload_claims set status=$2 where id=$1", [issued.body.claimId, state]);
    expect((await put(issued.body.claimId)).status).toBe(409); expect(write).not.toHaveBeenCalled();
  });

  it("rejects wrong MIME, too many bytes, wrong size and malformed images without writes", async () => {
    await decision("GRANTED"); const a = await ticket();
    expect((await put(a.body.claimId, owner, png, "application/json")).status).toBe(415);
    expect((await put(a.body.claimId, owner, Buffer.alloc(5 * 1024 * 1024 + 1))).status).toBe(413);
    expect((await put(a.body.claimId, owner, Buffer.alloc(12))).status).toBe(409);
    expect((await put(a.body.claimId, owner, Buffer.alloc(png.length))).status).toBe(415);
    expect((await row(a.body.claimId)).status).toBe("REJECTED"); expect(write).not.toHaveBeenCalled();
  });

  it("generic/legacy tickets cannot become scanner authority; unrelated generic issuance is unchanged", async () => {
    await decision("GRANTED");
    const path = `/objects/uploads/${randomUUID()}`;
    const sign = vi.spyOn(ObjectStorageService.prototype, "uploadUrl").mockResolvedValue({ objectPath: path, uploadURL: "https://storage.invalid/synthetic" });
    const generic = await json("POST", "/storage/uploads/request-url", {
      motorcycleId: `${owner}-bike`, name: "generic.png", size: png.length, contentType: "image/png",
      purpose: "smart_scanner_external_ai_processing", consent: true,
    });
    expect(generic.status).toBe(200); expect(generic.body.uploadURL).toBe("https://storage.invalid/synthetic");
    const claim = (await t.pool.query("select * from private_upload_claims where object_path=$1", [path])).rows[0];
    expect(claim.purpose).toBe("generic_private_upload");
    expect((await put(claim.id)).status).toBe(409);
    await t.pool.query("update private_upload_claims set status='COMPLETED',completed_at=now() where id=$1", [claim.id]);
    expect((await json("POST", "/ai/media/image", { motorcycleId: `${owner}-bike`, objectPath: path, requestId: randomUUID() })).status).toBe(404);
    const scanner = await ticket();
    expect((await json("POST", "/storage/uploads/complete", { claimId: scanner.body.claimId })).status).toBe(409);
    expect(write).not.toHaveBeenCalled(); expect(ai).not.toHaveBeenCalled(); sign.mockRestore();
  });

  it("withdrawal waits for admitted upload; after acknowledgement neither old nor new claims accept", async () => {
    await decision("GRANTED"); const a = await ticket(); const b = await ticket();
    let entered!: () => void; let release!: () => void;
    const inside = new Promise<void>(r => { entered = r; }); const hold = new Promise<void>(r => { release = r; });
    write.mockImplementationOnce(async (path, bytes, _mime, signal) => {
      entered(); await hold; signal.throwIfAborted(); objects.set(path, bytes); return { generation: "1" };
    });
    const upload = put(a.body.claimId); await inside;
    let acknowledged = false; const withdrawing = decision("WITHDRAWN").then(r => { acknowledged = true; return r; });
    try {
      await poll(async () => !!(await t.pool.query("select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and query like '%rahal_users%'")).rowCount);
      expect(acknowledged).toBe(false);
    } finally { release(); }
    expect((await upload).status).toBe(201); expect((await withdrawing).body.state).toBe("WITHDRAWN");
    expect((await put(b.body.claimId)).status).toBe(403); expect((await ticket()).status).toBe(403);
    const done = await row(a.body.claimId);
    expect((await json("POST", "/ai/media/image", { motorcycleId: `${owner}-bike`, objectPath: done.object_path, requestId: randomUUID() })).status).toBe(403);
    expect(write).toHaveBeenCalledTimes(1); expect(ai).not.toHaveBeenCalled();
  });

  it("provider failure after a partial write leaves terminal claim and durable cleanup, not a retry", async () => {
    await decision("GRANTED"); const issued = await ticket();
    write.mockImplementationOnce(async (path, bytes) => { objects.set(path, bytes); throw new Error("RAW-SCANNER-UPLOAD-PRIVATE"); });
    const result = await put(issued.body.claimId);
    expect(result.status).toBe(503); expect(JSON.stringify(result)).not.toContain("RAW-SCANNER");
    const saved = await row(issued.body.claimId);
    expect(saved.status).toBe("REJECTED"); expect(saved.completed_at).toBeNull(); expect(saved.consumed_at).not.toBeNull();
    expect((await t.pool.query("select count(*) from private_object_cleanup_jobs where object_path=$1", [saved.object_path])).rows[0].count).toBe("1");
    expect((await put(issued.body.claimId)).status).toBe(409); expect(write).toHaveBeenCalledTimes(1); expect(ai).not.toHaveBeenCalled();
  });

  it("client cancellation during a partial body cannot finalize or reuse the claim", async () => {
    await decision("GRANTED"); const issued = await ticket();
    const req = httpRequest(`${base}${issued.body.uploadPath}`, { method: "PUT",
      headers: { ...fixture.auth(owner), "content-type": "image/png", "content-length": png.length } });
    req.on("error", () => undefined); req.flushHeaders(); req.write(png.subarray(0, 4));
    await poll(async () => (await row(issued.body.claimId)).status === "REJECTED");
    req.destroy();
    expect((await put(issued.body.claimId)).status).toBe(409);
    expect((await row(issued.body.claimId)).completed_at).toBeNull(); expect(write).not.toHaveBeenCalled();
  });

  it("the absolute deadline cancels provider work before the lock is released", async () => {
    await decision("GRANTED"); const issued = await ticket(); let closed = false;
    write.mockImplementationOnce(async (_path, _bytes, _mime, signal) => {
      await new Promise<void>((_resolve, reject) => signal.addEventListener("abort", () => { closed = true; reject(new Error("aborted")); }, { once: true }));
      return { generation: "unreachable" };
    });
    const start = Date.now(); const result = await put(issued.body.claimId);
    expect(result.status).toBe(408); expect(closed).toBe(true);
    expect(Date.now() - start).toBeGreaterThanOrEqual(SCANNER_UPLOAD_DEADLINE_MS - 100);
    expect(Date.now() - start).toBeLessThan(SCANNER_UPLOAD_DEADLINE_MS + 5_000);
    expect((await row(issued.body.claimId)).status).toBe("REJECTED");
    expect((await decision("WITHDRAWN")).body.state).toBe("WITHDRAWN");
    expect(write).toHaveBeenCalledTimes(1); expect(ai).not.toHaveBeenCalled();
  }, 40_000);
});
