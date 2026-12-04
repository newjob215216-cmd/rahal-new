import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { ObjectStorageService } from "../lib/objectStorage";
import { setReceiptExtractorForTests } from "../routes/aiReceipt";
import {
  SCANNER_DISCLOSURE_VERSION as version, SCANNER_PURPOSE,
  saveScannerDecision, scannerConsentStatus, withScannerConsent,
} from "../lib/scannerConsent";
import { parseReceiptOcr } from "../lib/receiptOcr";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { Readable } from "node:stream";

// Uses the committed migration chain on a NEW disposable database, never an
// in-memory consent store. Providers/storage are seams; authorization is real.
describe("scanner consent — authenticated HTTP and real PostgreSQL", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let t: typeof import("@workspace/db");
  let base: string;
  let sequence = 0;
  const actor = "scanner-owner";
  const other = "scanner-other";
  const provider = vi.fn(async () => parseReceiptOcr({
    issuer: "Workshop", invoiceNumber: "test", receiptDate: "2026-10-25",
    total: "10", currency: "USD", completedMileage: "0", work: "Oil service",
  }));
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z1S8AAAAASUVORK5CYII=", "base64");

  async function call(method: string, path: string, body?: unknown, user = actor) {
    const response = await fetch(`${base}/api${path}`, {
      method, headers: { ...(user ? fixture.auth(user) : {}), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }
  const consent = (state: string, user = actor, selectedVersion = version) =>
    call("PUT", "/account/consents/smart-scanner", { state, version: selectedVersion }, user);
  const status = (user = actor) => call("GET", "/account/consents/smart-scanner", undefined, user);
  async function request(extra: Record<string, unknown> = {}, user = actor) {
    const id = `scanner-${++sequence}`;
    const objectPath = `/objects/uploads/${id}`;
    await t.pool.query(`insert into private_upload_claims
      (id,owner_id,motorcycle_id,object_path,mime_type,declared_name,declared_size,expires_at,purpose,status,completed_at,
       actual_size,detected_mime_type,checksum,provider_generation)
      values ($1,$2,$3,$4,'image/png','receipt.png',$5,now()+interval '10 minutes','smart_scanner_external_ai_processing','COMPLETED',now(),
       $5,'image/png',$6,'1')`,
    [id, user, `${user}-bike`, objectPath, png.length, createHash("sha256").update(png).digest("hex")]);
    return call("POST", "/ai/media/image", {
      motorcycleId: `${user}-bike`, objectPath, requestId: id, ...extra,
    }, user);
  }

  beforeAll(async () => {
    fixture = await createPhase1Database();
    t = await import("@workspace/db");
    const { default: app } = await import("../app");
    server = createServer(app).listen(0);
    await once(server, "listening");
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    for (const user of [actor, other]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@test.invalid` }, user)).status).toBe(200);
      expect((await call("POST", "/motorcycles", { ...catalogMotorcycle(), id: `${user}-bike` }, user)).status).toBe(201);
    }
    vi.spyOn(ObjectStorageService.prototype, "file").mockResolvedValue({
      getMetadata: async () => [{ size: png.length, contentType: "image/png", generation: "1" }],
      createReadStream: () => Readable.from([png]),
    });
    vi.spyOn(ObjectStorageService.prototype, "delete").mockResolvedValue();
    setReceiptExtractorForTests(provider);
  }, 120_000);
  afterEach(() => provider.mockClear());
  afterAll(async () => {
    setReceiptExtractorForTests(undefined);
    vi.restoreAllMocks();
    if (server?.listening) await new Promise<void>(resolve => server.close(() => resolve()));
    await fixture?.destroy();
  });

  it("missing consent is ABSENT and blocks direct HTTP and upload admission; forged true grants nothing", async () => {
    expect((await status()).body).toMatchObject({ state: "ABSENT", allowed: false, purpose: SCANNER_PURPOSE });
    expect(await request({ consent: true, userId: other })).toMatchObject({
      status: 403, body: { code: "SMART_SCANNER_CONSENT_REQUIRED" },
    });
    const upload = vi.spyOn(ObjectStorageService.prototype, "uploadUrl");
    expect((await call("POST", "/storage/uploads/smart-scanner/request-url", {
      motorcycleId: `${actor}-bike`, name: "receipt.png", size: png.length, contentType: "image/png",
    })).status).toBe(403);
    expect(upload).not.toHaveBeenCalled();
    upload.mockRestore();
    expect(provider).toHaveBeenCalledTimes(0);
    expect((await status()).body.state).toBe("ABSENT");
  });

  it("explicit refusal persists; repeated or forged requests cannot dispatch", async () => {
    expect(await consent("DENIED")).toMatchObject({ status: 200, body: { state: "DENIED", allowed: false, version } });
    for (let i = 0; i < 3; i++) expect((await request({ consent: true })).status).toBe(403);
    expect((await status()).body.state).toBe("DENIED");
    expect(provider).toHaveBeenCalledTimes(0);
  });

  it("read/dismiss is not a decision, and unauthenticated or forged-purpose decisions cannot grant", async () => {
    const count = (await t.pool.query("select count(*) from scanner_consent_decisions")).rows[0].count;
    await status(); await status();
    expect((await t.pool.query("select count(*) from scanner_consent_decisions")).rows[0].count).toBe(count);
    expect((await call("PUT", "/account/consents/smart-scanner", { state: "GRANTED", version }, "")).status).toBe(401);
    for (const forged of [{ state: "GRANTED", version, userId: other }, { state: "GRANTED", version, purpose: "model_training" }, { consent: true }]) {
      expect((await call("PUT", "/account/consents/smart-scanner", forged)).status).toBe(400);
    }
    expect((await status()).body.state).toBe("DENIED");
    expect(provider).toHaveBeenCalledTimes(0);
  });

  it("valid grant dispatches receipt extraction once, not for another account", async () => {
    expect((await consent("GRANTED")).body.allowed).toBe(true);
    const upload = vi.spyOn(ObjectStorageService.prototype, "uploadUrl");
    expect((await call("POST", "/storage/uploads/smart-scanner/request-url", {
      motorcycleId: `${actor}-bike`, name: "receipt.png", size: png.length, contentType: "image/png",
    })).status).toBe(200);
    expect(upload).toHaveBeenCalledTimes(0);
    upload.mockRestore();
    expect((await request()).status).toBe(201);
    expect(provider).toHaveBeenCalledTimes(1);
    expect((await request({ consent: true, userId: actor }, other)).status).toBe(403);
    expect((await status(other)).body).toMatchObject({ state: "ABSENT", allowed: false });
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it("withdrawal persists with prior evidence intact and blocks repeated subsequent requests", async () => {
    expect((await consent("WITHDRAWN")).body).toMatchObject({ state: "WITHDRAWN", allowed: false });
    for (let i = 0; i < 3; i++) expect((await request()).status).toBe(403);
    const rows = (await t.pool.query("select state,version,decided_at from scanner_consent_decisions where user_id=$1 order by id", [actor])).rows;
    expect(rows.map(row => row.state)).toEqual(["DENIED", "GRANTED", "WITHDRAWN"]);
    expect(rows.every(row => row.version === version && row.decided_at)).toBe(true);
    expect(provider).toHaveBeenCalledTimes(0);
  });

  it("the downstream duplicate image handler also fails closed if mounted independently", async () => {
    const { default: express } = await import("express");
    const { default: mediaRouter } = await import("../routes/aiMedia");
    const app = express();
    app.use(express.json(), mediaRouter);
    const alternate = createServer(app).listen(0);
    await once(alternate, "listening");
    try {
      const response = await fetch(`http://127.0.0.1:${(alternate.address() as { port: number }).port}/ai/media/image`, {
        method: "POST", headers: { ...fixture.auth(actor), "content-type": "application/json" },
        body: JSON.stringify({ motorcycleId: `${actor}-bike`, requestId: "alternate-denied", consent: true }),
      });
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({ code: "SMART_SCANNER_CONSENT_REQUIRED" });
      expect((await status()).body.state).toBe("WITHDRAWN");
      expect(provider).toHaveBeenCalledTimes(0);
    } finally { await new Promise<void>(resolve => alternate.close(() => resolve())); }
  });

  it("old or superseded disclosure fails closed and cannot be granted through HTTP", async () => {
    expect((await consent("GRANTED", actor, "old-version")).status).toBe(400);
    await t.pool.query("insert into scanner_consent_decisions(user_id,purpose,version,state) values($1,$2,'old-version','GRANTED')", [actor, SCANNER_PURPOSE]);
    expect((await status()).body).toMatchObject({ state: "GRANTED", version: "old-version", allowed: false });
    expect((await request()).status).toBe(403);
    expect(provider).toHaveBeenCalledTimes(0);
  });

  it("withdrawal between reservation/storage read and dispatch is rechecked", async () => {
    await consent("GRANTED");
    const file = vi.mocked(ObjectStorageService.prototype.file);
    file.mockImplementationOnce(async () => {
      await consent("WITHDRAWN");
      return {
        getMetadata: async () => [{ size: png.length, contentType: "image/png", generation: "1" }],
        createReadStream: () => Readable.from([png]),
      };
    });
    expect((await request()).status).toBe(403);
    expect(provider).toHaveBeenCalledTimes(0);
    expect((await status()).body.state).toBe("WITHDRAWN");
  });

  it("garage/ownership/authority failures still block a granted caller", async () => {
    await consent("GRANTED");
    expect((await request({ motorcycleId: `${other}-bike` })).status).toBe(404);
    expect((await request({ overallScore: 100 })).status).toBe(403);
    expect(provider).toHaveBeenCalledTimes(0);
    expect((await status()).body.state).toBe("GRANTED");
  });

  it("invalid media and exhausted credits cannot invoke the provider even after a grant", async () => {
    vi.mocked(ObjectStorageService.prototype.file).mockResolvedValueOnce({
      getMetadata: async () => [{ size: png.length, contentType: "text/plain", generation: "1" }],
      createReadStream: () => Readable.from([Buffer.from("PRIVATE-INPUT-NOT-LOGGED")]),
    });
    expect((await request()).status).toBe(409);
    const balance = (await t.pool.query("select balance from ai_credit_accounts where user_id=$1", [actor])).rows[0].balance;
    await t.pool.query("update ai_credit_accounts set balance=0 where user_id=$1", [actor]);
    try { expect((await request()).status).toBe(402); }
    finally { await t.pool.query("update ai_credit_accounts set balance=$2 where user_id=$1", [actor, balance]); }
    expect(provider).toHaveBeenCalledTimes(0);
    expect((await status()).body.state).toBe("GRANTED");
  });

  it("provider failure never echoes protected payload or arbitrary provider errors", async () => {
    provider.mockRejectedValueOnce(Object.assign(new Error("RAW-PRIVATE-RECEIPT-INPUT"), {
      status: 400, code: "RAW-PRIVATE-RECEIPT-INPUT",
    }));
    const result = await request();
    expect(result).toMatchObject({ status: 503, body: { code: "OCR_PROVIDER_FAILED" } });
    expect(JSON.stringify(result)).not.toContain("RAW-PRIVATE");
    expect(provider).toHaveBeenCalledTimes(1);
    expect((await status()).body.state).toBe("GRANTED");
    const source = readFileSync(new URL("../routes/aiReceipt.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/log\?*\.\w+\(\{\s*(?:error|buffer|ocr|body|req\.body)\s*[,}]/);
  });

  it("a concurrent withdrawal waits for admitted work, then excludes subsequent dispatch", async () => {
    await consent("GRANTED");
    let entered!: () => void; let release!: () => void;
    const inside = new Promise<void>(r => { entered = r; });
    const hold = new Promise<void>(r => { release = r; });
    const dispatch = vi.fn(async () => { entered(); await hold; return "sent"; });
    const first = withScannerConsent(t, actor, dispatch);
    await inside;
    let acknowledged = false;
    const withdrawal = consent("WITHDRAWN").then(result => { acknowledged = true; return result; });
    // Observe actual PostgreSQL blocking rather than infer ordering from a timer.
    let waiting = false;
    try {
      for (let i = 0; i < 100; i++) {
        const result = await t.pool.query("select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and query like '%rahal_users%'");
        if (result.rowCount) { waiting = true; break; }
        await new Promise(r => setTimeout(r, 10));
      }
      expect(waiting).toBe(true);
      expect(acknowledged).toBe(false);
    } finally { release(); }
    expect(await first).toBe("sent");
    expect((await withdrawal).body.state).toBe("WITHDRAWN");
    await expect(withScannerConsent(t, actor, dispatch)).rejects.toMatchObject({ code: "SMART_SCANNER_CONSENT_REQUIRED" });
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(provider).toHaveBeenCalledTimes(0);
  });

  it("concurrent decisions serialize; a later explicit grant is new authority, not a retry", async () => {
    await Promise.all(["GRANTED", "WITHDRAWN"].map(state => consent(state)));
    const persisted = (await t.pool.query("select state from scanner_consent_decisions where user_id=$1 order by id desc limit 1", [actor])).rows[0].state;
    expect((await status()).body.state).toBe(persisted);
    const result = await request();
    expect(result.status).toBe(persisted === "GRANTED" ? 201 : 403);
    expect(provider).toHaveBeenCalledTimes(persisted === "GRANTED" ? 1 : 0);
  });

  it("unrelated core reads and generic uploads remain usable after refusal", async () => {
    await consent("DENIED");
    expect((await call("GET", "/motorcycles")).status).toBe(200);
    const upload = vi.spyOn(ObjectStorageService.prototype, "uploadUrl").mockResolvedValue({
      objectPath: "/objects/uploads/unrelated", uploadURL: "https://storage.invalid/test",
    } as any);
    expect((await call("POST", "/storage/uploads/request-url", {
      motorcycleId: `${actor}-bike`, name: "photo.png", size: png.length, contentType: "image/png",
    })).status).toBe(200);
    expect(upload).toHaveBeenCalledTimes(1);
    upload.mockRestore();
    expect(provider).toHaveBeenCalledTimes(0);
  });

  it("this single purpose cannot persist training or other-AI authorization", async () => {
    await expect(t.pool.query("insert into scanner_consent_decisions(user_id,purpose,version,state) values($1,'model_training',$2,'GRANTED')", [actor, version]))
      .rejects.toMatchObject({ code: "23514" });
    const state = await t.db.transaction(tx => scannerConsentStatus(tx, t, actor));
    expect(state).toMatchObject({ purpose: SCANNER_PURPOSE, state: "DENIED", allowed: false });
    expect(provider).toHaveBeenCalledTimes(0);
    // Use actual decision writer and constraints, not a fabricated grant store.
    await t.db.transaction(tx => saveScannerDecision(tx, t, actor, "WITHDRAWN"));
  });
});
