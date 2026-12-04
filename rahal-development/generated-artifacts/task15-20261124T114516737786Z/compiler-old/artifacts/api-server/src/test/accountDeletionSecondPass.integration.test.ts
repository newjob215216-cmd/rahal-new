import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { deletionIdentity } from "../lib/accountDeletionIdentity";
import { acceptDeletion } from "../lib/accountDeletion";
import * as credits from "../lib/aiCredits";
import { ObjectStorageService } from "../lib/objectStorage";
import { setReceiptExtractorForTests } from "../routes/aiReceipt";
import { SCANNER_DISCLOSURE_VERSION } from "../lib/scannerConsent";
import { parseReceiptOcr } from "../lib/receiptOcr";

const barrier = () => {
  let release!: () => void;
  const promise = new Promise<void>(r => { release = r; });
  return { promise, release };
};
const confirmation = { confirmation: "DELETE MY ACCOUNT", disclosureVersion: "2026-10-26.1" };
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z1S8AAAAASUVORK5CYII=", "base64");
const syntheticOcr = () => parseReceiptOcr({
  issuer: "Synthetic private workshop", invoiceNumber: "private-invoice", receiptDate: "2026-10-26",
  total: "10", currency: "USD", completedMileage: "0", work: "Synthetic oil work",
});

describe("account deletion second pass — disposable PostgreSQL", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let t: typeof import("@workspace/db"), ai: typeof import("../routes/ai");
  let server: Server, base: string;
  async function call(u: string, method: string, path: string, body?: unknown) {
    const r = await fetch(`${base}/api${path}`, { method,
      headers: { ...fixture.auth(u), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: r.status === 204 ? null : await r.json() };
  }
  const request = (u: string) => call(u, "POST", "/account/deletion", confirmation);
  async function boot(u: string) {
    expect((await call(u, "POST", "/account/bootstrap", { email: `${u}@synthetic.invalid` })).status).toBe(200);
  }
  async function bike(u: string, suffix = "bike") {
    const r = await call(u, "POST", "/motorcycles", { ...catalogMotorcycle(), id: `${u}-${suffix}` });
    expect(r.status).toBe(201);
    return r.body;
  }
  async function consent(u: string) {
    expect((await call(u, "PUT", "/account/consents/smart-scanner",
      { state: "GRANTED", version: SCANNER_DISCLOSURE_VERSION })).status).toBe(200);
  }
  async function lockWitness(minimum: number, relation = "sync_owner_state") {
    for (let i = 0; i < 300; i++) {
      const r = await t.pool.query(`select pid,query,wait_event,pg_blocking_pids(pid) as blockers
        from pg_stat_activity where datname=current_database() and wait_event_type='Lock'
        and query like $1`, [`%${relation}%`]);
      if (r.rows.length >= minimum) {
        console.log("LOCK_WITNESS", JSON.stringify(r.rows));
        return r.rows;
      }
      await new Promise(r => setTimeout(r, 10));
    }
    throw new Error(`Missing ${minimum} ${relation} lock waiters`);
  }
  async function wallet(u: string) {
    return (await t.pool.query("select balance,reserved from ai_credit_accounts where user_id=$1", [u])).rows[0];
  }
  beforeAll(async () => {
    fixture = await createPhase1Database({ enforceBillingCapacity: true });
    t = await import("@workspace/db");
    const { default: app } = await import("../app");
    ai = await import("../routes/ai");
    server = createServer(app).listen(0); await once(server, "listening");
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    vi.spyOn(deletionIdentity, "verify").mockReturnValue(true);
  }, 120000);
  afterEach(() => {
    ai.resetAiSafetyStateForTests();
    setReceiptExtractorForTests(undefined);
  });
  afterAll(async () => {
    vi.restoreAllMocks();
    if (server?.listening) { server.closeAllConnections(); await new Promise<void>(r => server.close(() => r())); }
    await fixture?.destroy();
  });

  it("Scanner waits on S without holding U; queued deletion wins without an opposing-lock cycle", async () => {
    const u = "second-lock";
    await boot(u); const m = await bike(u); await consent(u);
    const holder = await t.pool.connect();
    let deletion!: Promise<void>, scanner!: ReturnType<typeof call>;
    try {
      await holder.query("begin");
      await holder.query("select owner_id from sync_owner_state where owner_id=$1 for update", [u]);
      deletion = acceptDeletion(t, u);
      await lockWitness(1);
      scanner = call(u, "POST", "/storage/uploads/smart-scanner/request-url",
        { motorcycleId: m.id, name: "receipt.png", size: png.length, contentType: "image/png" });
      await lockWitness(2);
      // Independent native lock probe: the old U→S path holds U here and fails
      // this NOWAIT assertion, before we could accidentally allow a deadlock.
      const probe = await t.pool.connect();
      try {
        await probe.query("begin");
        const row = await probe.query("select id from rahal_users where id=$1 for no key update nowait", [u]);
        expect(row.rows[0].id).toBe(u);
        console.log("ORDER", "S held; deletion queued first; Scanner queued second; U NOWAIT succeeds");
      } finally { await probe.query("rollback"); probe.release(); }
    } finally { await holder.query("rollback"); holder.release(); }
    await deletion;
    expect(await scanner).toMatchObject({ status: 403, body: { code: "SMART_SCANNER_CONSENT_REQUIRED" } });
    expect((await t.pool.query("select count(*)::int as n from private_upload_claims where owner_id=$1", [u])).rows[0].n).toBe(0);
    console.log("ORDER", "deletion committed; Scanner denied; no claim issued");
  });

  it("evidence-bearing retrieval cannot upgrade after acceptance; refund remains exactly once", async () => {
    const u = "second-upgrade";
    await boot(u);
    const c = await call(u, "POST", "/ai/conversations", { locale: "en" });
    const entered = barrier(), proceed = barrier();
    const evidence = [{ id: "synthetic-manufacturer-evidence", text: "Synthetic manufacturer guidance" }];
    ai.setKnowledgeRetrieverFactoryForTests(() => ({ retrieve: async () => {
      entered.release(); await proceed.promise;
      return { facts: [], chunks: [], evidence, conflicts: [], normalizedIntent: "safety" };
    } }) as any);
    const provider = vi.fn();
    ai.setAiProviderFactoryForTests(() => ({ provider: "fake", model: "fake", generateGroundedAnswer: provider }));
    const original = credits.increaseReservation;
    let observed = false, before: any;
    const upgrade = vi.spyOn(credits, "increaseReservation").mockImplementation(async (...args) => {
      expect(await wallet(u)).toEqual(before);
      try { return await original(...args); }
      catch (e) {
        observed = true;
        expect((e as any).code).toBe("ACCOUNT_DELETION_PENDING");
        expect(await wallet(u)).toEqual(before);
        throw e;
      }
    });
    const pending = call(u, "POST", `/ai/conversations/${c.body.id}/messages`,
      { content: "Explain motorcycle safety", requestId: "evidence-upgrade" });
    try {
      await Promise.race([entered.promise, pending.then(r => { throw new Error(`Early chat ${r.status}`); })]);
      before = await wallet(u);
      await acceptDeletion(t, u);
    } finally { proceed.release(); }
    try {
      expect((await pending).status).toBe(423);
      expect(upgrade).toHaveBeenCalledTimes(1); expect(observed).toBe(true);
      expect(provider).not.toHaveBeenCalled();
      const op = (await t.pool.query("select * from ai_credit_operations where user_id=$1", [u])).rows[0];
      expect(op.status).toBe("REFUNDED"); expect(Number(op.cost)).toBe(1);
      expect(await wallet(u)).toEqual({ balance: Number(before.balance) + 1, reserved: 0 });
      const ledger = (await t.pool.query("select entry_type,amount from ai_credit_ledger where user_id=$1 order by created_at", [u])).rows;
      expect(ledger.filter((r: any) => r.entry_type === "RESERVE")).toEqual([{ entry_type: "RESERVE", amount: -1 }]);
      expect(ledger.filter((r: any) => r.entry_type === "REFUND")).toHaveLength(1);
      await t.db.transaction(tx => credits.refundCredits(tx, t, u, op.id));
      expect(await wallet(u)).toEqual({ balance: Number(before.balance) + 1, reserved: 0 });
    } finally { upgrade.mockRestore(); }
  });

  it("normal reservation upgrades debit only the delta and a repeat upgrade does not debit twice", async () => {
    const u = "second-upgrade-control"; await boot(u);
    const reservation = await t.db.transaction(tx => credits.reserveCredits(tx, t,
      { userId: u, requestId: "normal-upgrade", requestHash: "synthetic", operation: "TEXT_SIMPLE" }));
    const before = await wallet(u);
    await t.db.transaction(tx => credits.increaseReservation(tx, t, u, reservation.operation.id, "TEXT_MANUFACTURER"));
    expect(await wallet(u)).toEqual({ balance: Number(before.balance) - 1, reserved: Number(before.reserved) + 1 });
    await t.db.transaction(tx => credits.increaseReservation(tx, t, u, reservation.operation.id, "TEXT_MANUFACTURER"));
    expect(await wallet(u)).toEqual({ balance: Number(before.balance) - 1, reserved: Number(before.reserved) + 1 });
    await t.db.transaction(tx => credits.refundCredits(tx, t, u, reservation.operation.id));
  });

  for (const deleting of [false, true]) {
    it(`OCR ${deleting ? "finalization loses to accepted deletion and refunds without content" : "normal control preserves a PENDING proposal and reservation"}`, async () => {
      const u = `second-ocr-${deleting}`; await boot(u); const m = await bike(u); await consent(u);
      const id = `second-ocr-claim-${deleting}`, path = `/objects/uploads/${id}`;
      await t.pool.query(`insert into private_upload_claims
        (id,owner_id,motorcycle_id,object_path,mime_type,declared_size,expires_at,purpose,status,completed_at,
          actual_size,detected_mime_type,checksum,provider_generation)
        values($1,$2,$3,$4,'image/png',$5,now()+interval '10 minutes',
          'smart_scanner_external_ai_processing','COMPLETED',now(),$5,'image/png',$6,'1')`,
      [id, u, m.id, path, png.length, createHash("sha256").update(png).digest("hex")]);
      const file = vi.spyOn(ObjectStorageService.prototype, "file").mockResolvedValue({
        getMetadata: async () => [{ size: png.length, contentType: "image/png", generation: "1" }],
        createReadStream: () => Readable.from([png]),
      });
      const remove = vi.spyOn(ObjectStorageService.prototype, "delete").mockResolvedValue();
      const entered = barrier(), proceed = barrier();
      setReceiptExtractorForTests(async () => { entered.release(); await proceed.promise; return syntheticOcr(); });
      const pending = call(u, "POST", "/ai/media/image",
        { motorcycleId: m.id, objectPath: path, requestId: id });
      let acceptance: Promise<void> | undefined;
      let reserved: any;
      try {
        await Promise.race([entered.promise, pending.then(r => { throw new Error(`Early OCR ${r.status}`); })]);
        reserved = await wallet(u);
        expect(Number(reserved.reserved)).toBe(5);
        if (deleting) {
          acceptance = acceptDeletion(t, u);
          // Consent intentionally holds U through extraction. Acceptance holds
          // S while waiting for U; finalization must later wait behind its S.
          await lockWitness(1, "rahal_users");
          console.log("ORDER", "OCR holds U; deletion holds S and waits U; no acceptance claimed yet");
        }
      } finally { proceed.release(); }
      try {
        await acceptance;
        const result = await pending;
        const proposal = (await t.pool.query("select * from ai_receipt_proposals where user_id=$1", [u])).rows[0];
        const op = (await t.pool.query("select * from ai_credit_operations where user_id=$1", [u])).rows[0];
        if (deleting) {
          expect(result.status).toBe(423);
          expect(proposal.status).toBe("FAILED");
          expect(proposal.ocr_data).toEqual({ errorCode: "ACCOUNT_DELETION_PENDING" });
          expect(JSON.stringify(proposal)).not.toContain("private-invoice");
          expect(op.status).toBe("REFUNDED"); expect((await wallet(u)).reserved).toBe(0);
          expect(await wallet(u)).toEqual({ balance: Number(reserved.balance) + 5, reserved: 0 });
          expect((await t.pool.query("select count(*)::int as n from ai_credit_ledger where user_id=$1 and entry_type='REFUND'", [u])).rows[0].n).toBe(1);
          expect(remove).toHaveBeenCalled();
          console.log("ORDER", "deletion committed before finalization; no OCR payload persisted; refunded");
        } else {
          expect(result.status).toBe(201); expect(proposal.status).toBe("PENDING");
          expect(proposal.ocr_data.invoiceNumber).toBe("private-invoice");
          expect(op.status).toBe("RESERVED"); expect(Number((await wallet(u)).reserved)).toBe(5);
        }
      } finally { file.mockRestore(); remove.mockRestore(); }
    });
  }

  it("returns its transaction snapshot without the old post-commit status query; GET and duplicate keep identity", async () => {
    const u = "second-status"; await boot(u);
    const oldPoint = vi.spyOn(t.db, "execute").mockRejectedValue(new Error("Old post-commit query unavailable"));
    let r: Awaited<ReturnType<typeof call>>;
    try {
      r = await request(u);
      expect(r.status).toBe(202); expect(r.body.statusAvailable).toBe(true);
      expect(oldPoint).not.toHaveBeenCalled();
    } finally { oldPoint.mockRestore(); }
    const get = await call(u, "GET", "/account/deletion");
    const dup = await request(u);
    expect(get.body.request.id).toBe(r!.body.request.id);
    expect(dup.body.request.id).toBe(r!.body.request.id);
    expect(dup.body.request.deletionComplete).toBe(false);
  });

  it("reports known acceptance when the later processing/status transaction is unavailable", async () => {
    const u = "second-known"; await boot(u);
    const original = t.db.transaction.bind(t.db); let transactions = 0;
    const fault = vi.spyOn(t.db, "transaction").mockImplementation((async (work: any, options: any) => {
      if (++transactions === 2) throw new Error("Synthetic processing unavailability");
      return original(work, options);
    }) as any);
    let r: Awaited<ReturnType<typeof call>>;
    try {
      r = await request(u);
      expect(transactions).toBe(2);
      expect(r).toMatchObject({ status: 202, body: { accepted: true, statusAvailable: false,
        request: null, code: "DELETION_STATUS_UNAVAILABLE" } });
    } finally { fault.mockRestore(); }
    const get = await call(u, "GET", "/account/deletion");
    expect(get.body.request.status).toBe("REQUESTED");
    expect((await request(u)).body.request.id).toBe(get.body.request.id);
  });

  for (const committed of [false, true]) {
    it(`${committed ? "lost acceptance COMMIT acknowledgement is unconfirmed, never guaranteed rollback or success" : "definite pre-commit failure rolls back acceptance and does not claim accepted"}`, async () => {
      const u = `second-commit-${committed}`; await boot(u);
      const original = t.db.transaction.bind(t.db); let reached = false;
      const fault = vi.spyOn(t.db, "transaction").mockImplementation((async (work: any, options: any) => {
        if (committed) {
          await original(work, options); reached = true;
          throw new Error("Synthetic lost COMMIT acknowledgement");
        }
        return original(async (tx: any) => {
          await work(tx); reached = true; throw new Error("Synthetic pre-COMMIT failure");
        }, options);
      }) as any);
      try {
        expect(await request(u)).toMatchObject({ status: 503, body: {
          code: "DELETION_REQUEST_UNAVAILABLE", acceptance: "UNCONFIRMED" } });
        expect(reached).toBe(true);
      } finally { fault.mockRestore(); }
      const get = await call(u, "GET", "/account/deletion");
      expect(Boolean(get.body.request)).toBe(committed);
      if (committed) expect((await request(u)).body.request.id).toBe(get.body.request.id);
      const withdrawals = (await t.pool.query("select count(*)::int as n from scanner_consent_decisions where user_id=$1 and state='WITHDRAWN'", [u])).rows[0].n;
      expect(withdrawals).toBe(committed ? 1 : 0);
    });
  }

  it("permanent delete rechecks pending state after its existing owner boundary without expanding purge authority", async () => {
    const u = "second-permanent"; await boot(u); const m = await bike(u);
    // Active motorcycle control: the unchanged handler requires trash first.
    expect((await call(u, "DELETE", `/motorcycles/${m.id}/permanent`,
      { confirmation: "DELETE", expectedRevision: m.revision })).status).toBe(404);
    const holder = await t.pool.connect(); let deleting!: Promise<void>, pending!: ReturnType<typeof call>;
    try {
      await holder.query("begin");
      await holder.query("select owner_id from sync_owner_state where owner_id=$1 for update", [u]);
      deleting = acceptDeletion(t, u); await lockWitness(1);
      pending = call(u, "DELETE", `/motorcycles/${m.id}/permanent`,
        { confirmation: "DELETE", expectedRevision: m.revision });
      await lockWitness(2);
    } finally { await holder.query("rollback"); holder.release(); }
    await deleting;
    expect(await pending).toMatchObject({ status: 423, body: { code: "ACCOUNT_DELETION_PENDING" } });
    expect((await t.pool.query("select owner_id,revision from motorcycles where id=$1", [m.id])).rows[0])
      .toEqual({ owner_id: u, revision: m.revision });
  });

  async function restoreEffects(id: string) {
    return (await t.pool.query(`select
      (select count(*)::int from audit_logs where entity_id=$1 and action='MOTORCYCLE_RESTORED') as audits,
      (select count(*)::int from sync_changes where entity_id=$1) as sync`, [id])).rows[0];
  }
  for (const exhausted of [true, false]) {
    it(`pending-deletion recovery ${exhausted ? "denies exhausted capacity atomically" : "restores once and does not duplicate audit/sync on repeat or stale revision"}`, async () => {
      const u = `second-capacity-${exhausted}`; await boot(u); const m = await bike(u);
      const trashed = await call(u, "DELETE", `/motorcycles/${m.id}`, { expectedRevision: m.revision });
      expect(trashed.status).toBe(204);
      const before = (await t.pool.query("select owner_id,revision,deleted_at from motorcycles where id=$1", [m.id])).rows[0];
      if (exhausted) await bike(u, "occupies-included-slot");
      await acceptDeletion(t, u);
      const baseline = await restoreEffects(m.id);
      const restore = (rev = before.revision) => call(u, "POST", `/motorcycles/${m.id}/restore`,
        { expectedRevision: rev, deletionRecovery: true });
      if (exhausted) {
        expect(await restore()).toMatchObject({ status: 409, body: { code: "GARAGE_CAPACITY_EXCEEDED" } });
        expect((await t.pool.query("select owner_id,revision,deleted_at from motorcycles where id=$1", [m.id])).rows[0]).toEqual(before);
        expect(await restoreEffects(m.id)).toEqual(baseline);
      } else {
        expect((await restore(before.revision + 1)).status).toBe(409);
        expect(await restoreEffects(m.id)).toEqual(baseline);
        expect((await restore()).status).toBe(200);
        const once = { audits: baseline.audits + 1, sync: baseline.sync + 1 };
        expect(await restoreEffects(m.id)).toEqual(once);
        expect((await restore()).status).toBe(404);
        expect((await restore(before.revision + 1)).status).toBe(404);
        expect(await restoreEffects(m.id)).toEqual(once);
        expect((await t.pool.query("select owner_id,revision,deleted_at from motorcycles where id=$1", [m.id])).rows[0])
          .toEqual({ owner_id: u, revision: before.revision + 1, deleted_at: null });
      }
    });
  }
});
