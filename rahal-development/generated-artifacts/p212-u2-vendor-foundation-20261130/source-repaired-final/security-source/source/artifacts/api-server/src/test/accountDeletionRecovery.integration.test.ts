import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { once } from "node:events";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { DELETION_CONFIRMATION, DELETION_DISCLOSURE_VERSION, deletionRecoveryDays } from "../lib/accountDeletion";
import { deletionIdentity, freshDeletionSession } from "../lib/accountDeletionIdentity";
import { runAccountDeletionBatch } from "../lib/accountDeletionWorker";

describe("recoverable account deletion against disposable PostgreSQL", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let t: typeof import("@workspace/db");
  let server: Server;
  let origin: string;
  const confirm = { confirmation: DELETION_CONFIRMATION, disclosureVersion: DELETION_DISCLOSURE_VERSION };
  const method = async (user: string | null, verb: string, path: string, body?: unknown) => {
    const res = await fetch(`${origin}/api${path}`, {
      method: verb, headers: { ...(user ? fixture.auth(user) : {}), "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, cache: res.headers.get("cache-control"), body: await res.json() };
  };
  const boot = async (user: string) => expect((await method(user, "POST", "/account/bootstrap", {
    email: `${user}@deletion-fixture.invalid`,
  })).status).toBe(200);
  const request = (user: string) => method(user, "POST", "/account/deletion", confirm);
  const status = (user: string) => method(user, "GET", "/account/deletion");
  const cancel = (user: string, requestId: string) =>
    method(user, "POST", "/account/deletion/cancel", { requestId });
  const chats = async (user: string) => Number((await t.pool.query(
    "select count(*) from ai_conversations where owner_id=$1", [user])).rows[0].count);
  const expire = (user: string) => t.pool.query(`update account_deletion_requests
    set recovery_until=clock_timestamp()-interval '1 minute',
      next_lifecycle_run_at=clock_timestamp()-interval '1 second' where user_id=$1`, [user]);
  beforeAll(async () => {
    fixture = await createPhase1Database();
    t = await import("@workspace/db");
    server = createServer((await import("../app")).default).listen(0, "127.0.0.1");
    await once(server, "listening");
    origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  }, 120_000);
  afterAll(async () => {
    vi.restoreAllMocks();
    if (server?.listening) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
    await fixture?.destroy();
  });

  it("enforces identity, current confirmation, bounded configuration and request privacy", async () => {
    const u = "recovery-contract", outsider = "recovery-outsider";
    await boot(u); await boot(outsider);
    const verify = vi.spyOn(deletionIdentity, "verify").mockReturnValue(false);
    const revoke = vi.spyOn(deletionIdentity, "revokeBefore").mockResolvedValue();
    try {
      expect((await method(null, "POST", "/account/deletion", confirm)).status).toBe(401);
      expect((await method(null, "GET", "/account/deletion/export")).status).toBe(401);
      expect((await method(u, "POST", "/account/deletion", { ...confirm, confirmation: "DELETE" })).status).toBe(400);
      expect((await request(u)).status).toBe(403);
      expect((await status(u)).body.request).toBeNull();
      expect(freshDeletionSession({ sessionId: "fixture", sessionClaims: { fva: [0, -1], act: { sub: "agent" } } })).toBe(false);
      expect(deletionRecoveryDays()).toBe(30);
      expect(deletionRecoveryDays("17")).toBe(17);
      expect(() => deletionRecoveryDays("0")).toThrow("INVALID_DELETION_RECOVERY_WINDOW");
      verify.mockReturnValue(true);
      const first = await request(u);
      expect(first).toMatchObject({ status: 202, body: { request: {
        lifecycleState: "DELETION_PENDING", deletionComplete: false, canCancel: true,
      } } });
      const r = first.body.request;
      expect(Date.parse(r.recoveryUntil) - Date.parse(r.created_at)).toBe(30 * 24 * 60 * 60 * 1_000);
      expect((await request(u)).body.request.id).toBe(r.id);
      expect(revoke).toHaveBeenCalledTimes(1);
      expect((await status(outsider)).body.request).toBeNull();
      expect((await cancel(outsider, r.id)).status).toBe(409);
    } finally { verify.mockRestore(); revoke.mockRestore(); }
  });

  it("exports only personal data and restores access without erasing or regranting consent", async () => {
    const u = "recovery-cancel", outsider = "recovery-other-chat";
    await boot(u); await boot(outsider);
    await t.pool.query("insert into ai_conversations(id,owner_id,motorcycle_context) values('cancel-one',$1,'{}'),('cancel-two',$2,'{}')", [u, outsider]);
    await t.pool.query("insert into ai_messages(id,conversation_id,role,content) values ('own','cancel-one','user','own text'),('other','cancel-two','user','other text')");
    const verify = vi.spyOn(deletionIdentity, "verify").mockReturnValue(true);
    const revoke = vi.spyOn(deletionIdentity, "revokeBefore").mockResolvedValue();
    const recover = vi.spyOn(deletionIdentity, "verifyRecovery").mockResolvedValue(false);
    try {
      const download = await method(u, "GET", "/account/deletion/export");
      expect(download).toMatchObject({ status: 200, cache: "no-store", body: {
        messages: [{ id: "own", content: "own text" }], nextCursor: null,
      } });
      const accepted = await request(u);
      const id = accepted.body.request.id;
      expect(await chats(u)).toBe(1);
      expect((await method(u, "POST", "/ai/conversations", { locale: "en" })).status).toBe(423);
      expect((await cancel(u, id)).status).toBe(403);
      recover.mockResolvedValue(true);
      const dual = await Promise.all([cancel(u, id), cancel(u, id)]);
      expect(dual.map(x => x.status).sort()).toEqual([200, 409]);
      expect((await status(u)).body.request).toBeNull();
      expect(await chats(u)).toBe(1);
      expect((await method(u, "POST", "/ai/conversations", { locale: "en" })).status).toBe(201);
      expect((await request(u)).status).toBe(429);
      expect((await t.pool.query("select event from account_deletion_transitions where attempt_id=$1 order by occurred_at", [id])).rows)
        .toEqual([{ event: "REQUESTED" }, { event: "SESSIONS_REVOKED" }, { event: "CANCELED" }]);
      expect((await t.pool.query("select state from scanner_consent_decisions where user_id=$1 order by id desc limit 1", [u])).rows)
        .toEqual([{ state: "WITHDRAWN" }]);
    } finally { recover.mockRestore(); revoke.mockRestore(); verify.mockRestore(); }
  });

  it("recovers a worker lease and never reports completion while required cleanup is blocked", async () => {
    const u = "recovery-worker";
    await boot(u);
    const bike = await method(u, "POST", "/motorcycles", { ...catalogMotorcycle(), id: "retained-bike" });
    expect(bike.status).toBe(201);
    const before = (await t.pool.query("select id,owner_id,rahal_motorcycle_id from motorcycles where id='retained-bike'")).rows;
    expect(before).toHaveLength(1);
    await t.pool.query(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,provider_name,verification,performed_work)
      values ('fixture-maintenance','retained-bike',1000,'2025-01-01T00:00:00Z','Fixture workshop','owner_recorded','Oil service')`);
    const share = await method(u, "POST", "/motorcycles/retained-bike/passport/shares", {
      operationId: "deletion-retained-passport", profile: "PASSPORT_BASIC",
      sections: { maintenance: true, parts: false, expenses: false, documents: false,
        damageIncidents: false, health: false, ownershipHistory: false, photos: false,
        selectedDocumentIds: [], selectedPhotoPaths: [] },
    });
    expect(share.status).toBe(201);
    const passportPath = `/passport/s/${share.body.publicShareId}.json`;
    const passportBefore = await method(null, "GET", passportPath);
    expect(passportBefore.status).toBe(200);
    const maintenanceBefore = await t.pool.query(`select id,verification,performed_work from maintenance_records where id='fixture-maintenance'`);
    const ownershipBefore = await t.pool.query(`select id,owner_id,status from motorcycle_ownerships where motorcycle_id='retained-bike' order by id`);
    expect(ownershipBefore.rows).toHaveLength(1);
    await t.pool.query("insert into ai_conversations(id,owner_id,motorcycle_context) values('recover-worker-chat',$1,'{}')", [u]);
    await t.pool.query(`insert into billing_subscriptions
      (id,user_id,provider,provider_subscription_id,product_id,status,provider_event_time)
      values ('retention-bill',$1,'apple','synthetic-store-reference','fixture-product','CANCELED',now())`, [u]);
    const verify = vi.spyOn(deletionIdentity, "verify").mockReturnValue(true);
    const revoke = vi.spyOn(deletionIdentity, "revokeBefore").mockRejectedValueOnce(new Error("simulated provider failure")).mockResolvedValue();
    try {
      const accepted = await request(u);
      const id = accepted.body.request.id;
      expect(accepted.body.request).toMatchObject({ lifecycleState: "DELETION_REQUESTED", canCancel: false, deletionComplete: false });
      await t.pool.query(`update account_deletion_requests set lifecycle_claim='interrupted',
        lifecycle_lease_until=clock_timestamp()-interval '1 second',
        next_lifecycle_run_at=clock_timestamp()-interval '1 second' where user_id=$1`, [u]);
      await Promise.all([runAccountDeletionBatch(t), runAccountDeletionBatch(t)]);
      expect(revoke).toHaveBeenCalledTimes(2);
      expect((await status(u)).body.request).toMatchObject({ lifecycleState: "DELETION_PENDING", canCancel: true });
      expect(await chats(u)).toBe(1);
      expect((await t.pool.query("select email from rahal_users where id=$1", [u])).rows[0].email)
        .toBe(`${u}@deletion-fixture.invalid`);
      await expire(u);
      expect((await cancel(u, id)).status).toBe(409);
      await Promise.all([runAccountDeletionBatch(t), runAccountDeletionBatch(t)]);
      expect(await chats(u)).toBe(0);
      expect((await status(u)).body.request).toMatchObject({
        lifecycleState: "DELETION_PENDING", canCancel: false, deletionComplete: false, status: "ACTION_REQUIRED",
      });
      const minimized = (await t.pool.query("select email,display_name,username from rahal_users where id=$1", [u])).rows;
      expect(minimized).toEqual([{ email: expect.stringMatching(/^erased-[0-9a-f-]{36}@account-deletion\.invalid$/),
        display_name: null, username: null }]);
      expect(minimized[0].email).not.toContain(id);
      expect((await t.pool.query(`select provider,operation,status,requested_at,retention_deadline,verified_at,evidence_sha256
        from account_deletion_external_obligations where attempt_id=$1 order by provider`, [id])).rows)
        .toEqual(["APPLE_APP_STORE", "CLERK", "CLOUDFLARE_R2", "DATABASE_BACKUPS", "EXTERNAL_MAPS",
          "OPENAI_DIRECT", "OPENAI_GATEWAY", "OTHER_PROCESSORS", "REPLIT_OBJECT_STORAGE"].map(provider => ({
          provider, operation: provider === "APPLE_APP_STORE" ? "RESTRICTED_RETENTION_REVIEW" :
            provider === "DATABASE_BACKUPS" ? "BACKUP_EXPIRATION" : "DELETE_OR_RETURN",
          status: "BLOCKED", requested_at: null, retention_deadline: null, verified_at: null, evidence_sha256: null,
        })));
      expect((await t.pool.query("select provider,status from billing_subscriptions where id='retention-bill'")).rows)
        .toEqual([{ provider: "apple", status: "CANCELED" }]);
      expect((await t.pool.query("select id,owner_id,rahal_motorcycle_id from motorcycles where id='retained-bike'")).rows).toEqual(before);
      const passportAfter = await method(null, "GET", passportPath);
      expect(passportAfter.status).toBe(200);
      expect(passportAfter.body.identity).toEqual(passportBefore.body.identity);
      expect(passportAfter.body.sections.maintenance).toEqual(passportBefore.body.sections.maintenance);
      expect(JSON.stringify(passportAfter.body)).not.toContain(`${u}@deletion-fixture.invalid`);
      expect((await t.pool.query(`select id,verification,performed_work from maintenance_records where id='fixture-maintenance'`)).rows)
        .toEqual(maintenanceBefore.rows);
      expect((await t.pool.query(`select id,owner_id,status from motorcycle_ownerships where motorcycle_id='retained-bike' order by id`)).rows)
        .toEqual(ownershipBefore.rows);
      expect((await t.pool.query("select event from account_deletion_transitions where attempt_id=$1 order by occurred_at", [id])).rows)
        .toEqual([{ event: "REQUESTED" }, { event: "SESSIONS_REVOKED" }, { event: "CLEANUP_DEFERRED" }]);
    } finally { revoke.mockRestore(); verify.mockRestore(); }
  });

  it("exports recoverable data only to a fresh post-request session before the server deadline", async () => {
    const u = "recovery-export", other = "recovery-export-other";
    await boot(u); await boot(other);
    await t.pool.query("insert into ai_conversations(id,owner_id,motorcycle_context) values('recovery-export-chat',$1,'{}'),('unrelated-export-chat',$2,'{}')", [u, other]);
    await t.pool.query(`insert into ai_messages(id,conversation_id,role,content)
      select 'message-'||lpad(n::text,2,'0'),'recovery-export-chat','user','synthetic '||n from generate_series(1,21) n`);
    await t.pool.query("insert into ai_messages(id,conversation_id,role,content) values('foreign-text','unrelated-export-chat','user','private other')");
    const verify = vi.spyOn(deletionIdentity, "verify").mockReturnValue(true);
    const revoke = vi.spyOn(deletionIdentity, "revokeBefore").mockResolvedValue();
    const recover = vi.spyOn(deletionIdentity, "verifyRecovery").mockResolvedValue(false);
    const exportPath = "/account/deletion/export";
    try {
      await request(u);
      expect(await method(u, "GET", exportPath)).toMatchObject({ status: 403, body: { code: "RECOVERY_SIGN_IN_REQUIRED" } });
      recover.mockResolvedValue(true);
      const first = await method(u, "GET", exportPath);
      expect(first).toMatchObject({ status: 200, cache: "no-store", body: { nextCursor: "message-20" } });
      expect(first.body.messages).toHaveLength(20);
      expect(first.body.messages.every((m: { id: string }) => m.id.startsWith("message-"))).toBe(true);
      expect(await method(u, "GET", `${exportPath}?after=${first.body.nextCursor}`)).toMatchObject({
        status: 200, body: { nextCursor: null, messages: [{ id: "message-21", content: "synthetic 21" }] },
      });
      recover.mockImplementationOnce(async () => { await expire(u); return true; });
      expect(await method(u, "GET", exportPath)).toMatchObject({ status: 409, body: { code: "PERSONAL_EXPORT_UNAVAILABLE" } });
      expect(await chats(u)).toBe(1); // The export boundary does not invoke cleanup.
    } finally { recover.mockRestore(); revoke.mockRestore(); verify.mockRestore(); }
  });

  it("minimizes only terminal private AI payloads after expiry and preserves committed evidence and credit records", async () => {
    const u = "recovery-ai-drafts", other = "other-ai-drafts";
    await boot(u); await boot(other);
    expect((await method(u, "POST", "/motorcycles", { ...catalogMotorcycle(), id: "ai-drafts-bike" })).status).toBe(201);
    expect((await method(other, "POST", "/motorcycles", { ...catalogMotorcycle(), id: "other-drafts-bike" })).status).toBe(201);
    await t.pool.query(`insert into ai_receipt_proposals
      (id,user_id,motorcycle_id,request_id,request_hash,object_path,expected_revision,status,ocr_data,expires_at)
      values ('closed-ocr',$1,'ai-drafts-bike','closed','f','/objects/uploads/closed',0,'CANCELLED','{"ownershipEpoch":"fixture-epoch","issuer":"private draft"}',now()),
      ('working-ocr',$1,'ai-drafts-bike','working','f','/objects/uploads/working',0,'PROCESSING','{"ownershipEpoch":"fixture-epoch","issuer":"pending draft"}',now()),
      ('committed-ocr',$1,'ai-drafts-bike','committed','f','/objects/uploads/committed',0,'COMMITTED','{"issuer":"retained evidence"}',now()),
      ('other-ocr',$2,'other-drafts-bike','other','f','/objects/uploads/other',0,'EXPIRED','{"issuer":"other user"}',now())`, [u, other]);
    await t.pool.query(`insert into ai_credit_operations
      (id,user_id,request_id,operation,cost,status,motorcycle_id,response)
      values ('voice-credit',$1,'voice','VOICE_TRANSCRIPTION',2,'COMMITTED','ai-drafts-bike','{"transcript":"private voice","billingMarker":"kept"}'),
      ('other-credit',$2,'voice','VOICE_TRANSCRIPTION',2,'COMMITTED','other-drafts-bike','{"transcript":"other voice"}')`, [u, other]);
    await t.pool.query(`insert into ai_media_requests
      (id,user_id,motorcycle_id,request_id,media_type,status,cleanup_status,result)
      values ('terminal-voice',$1,'ai-drafts-bike','voice','VOICE','COMPLETED','NOT_REQUIRED','{"transcript":"private voice"}'),
      ('unrelated-voice',$2,'other-drafts-bike','voice','VOICE','COMPLETED','NOT_REQUIRED','{"transcript":"other voice"}'),
      ('kept-image',$1,'ai-drafts-bike','image','IMAGE','COMPLETED','COMPLETED','{"observation":"retained"}')`, [u, other]);
    const select = async (text: string) => (await t.pool.query(text)).rows;
    const verify = vi.spyOn(deletionIdentity, "verify").mockReturnValue(true);
    const revoke = vi.spyOn(deletionIdentity, "revokeBefore").mockResolvedValue();
    try {
      await request(u);
      await runAccountDeletionBatch(t);
      expect(await select("select result from ai_media_requests where id='terminal-voice'"))
        .toEqual([{ result: { transcript: "private voice" } }]);
      expect(await select("select ocr_data->>'issuer' as issuer from ai_receipt_proposals where id='closed-ocr'"))
        .toEqual([{ issuer: "private draft" }]);
      await expire(u);
      await runAccountDeletionBatch(t); await runAccountDeletionBatch(t);
      expect(await select("select id,ocr_data as data from ai_receipt_proposals where id in ('closed-ocr','committed-ocr','other-ocr','working-ocr') order by id"))
        .toEqual([
          { id: "closed-ocr", data: { ownershipEpoch: "fixture-epoch" } },
          { id: "committed-ocr", data: { issuer: "retained evidence" } },
          { id: "other-ocr", data: { issuer: "other user" } },
          { id: "working-ocr", data: { ownershipEpoch: "fixture-epoch", issuer: "pending draft" } },
        ]);
      expect(await select("select id,result from ai_media_requests where id in ('terminal-voice','unrelated-voice','kept-image') order by id"))
        .toEqual([
          { id: "kept-image", result: { observation: "retained" } }, { id: "terminal-voice", result: null },
          { id: "unrelated-voice", result: { transcript: "other voice" } },
        ]);
      expect(await select("select status,cost,response from ai_credit_operations where id='voice-credit'"))
        .toEqual([{ status: "COMMITTED", cost: 2, response: { billingMarker: "kept" } }]);
      expect(await select("select response from ai_credit_operations where id='other-credit'"))
        .toEqual([{ response: { transcript: "other voice" } }]);
      expect((await status(u)).body.request.operations).toContainEqual(expect.objectContaining({
        category: "personal_ai_drafts", status: "COMPLETED",
      }));
    } finally { revoke.mockRestore(); verify.mockRestore(); }
  });
});
