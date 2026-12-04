import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { once } from "node:events";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import { deletionIdentity, freshDeletionSession } from "../lib/accountDeletionIdentity";
import { acceptDeletion, resumeDeletion, deletionStatus, DELETION_DISCLOSURE_VERSION } from "../lib/accountDeletion";
import { revokeDeletionSessions } from "../lib/accountDeletionWorker";
import { expireAccountDeletionFixture } from "./expireAccountDeletionFixture";
import { startAccountDispatch } from "../lib/accountDeletionState";
import { ObjectStorageService } from "../lib/objectStorage";
import { reconcilePrivateObjectCleanup } from "../lib/privateObjectCleanup";
import { OpenAIProvider } from "../lib/openAiProvider";

// Genuine SDK with a synthetic key/origin; its fetch is intercepted below.
// No configured integration credentials or live provider are accessed.
vi.mock("@workspace/integrations-openai-ai-server", async () => {
  const { default: OpenAI } = await import("openai");
  return { openai: new OpenAI({ apiKey: "synthetic-disposable-key", baseURL: "https://sdk.correction.invalid" }) };
});

const deferred = () => {
  let release!: () => void;
  const promise = new Promise<void>(resolve => { release = resolve; });
  return { promise, release };
};
describe("account deletion corrections — real PostgreSQL schedules", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let t: typeof import("@workspace/db"), server: Server, base: string;
  let ai: typeof import("../routes/ai");
  const confirmation = { confirmation: "DELETE MY ACCOUNT", disclosureVersion: DELETION_DISCLOSURE_VERSION };
  async function call(u: string, method: string, path: string, body?: unknown) {
    const res = await fetch(`${base}/api${path}`, {
      method, headers: { ...fixture.auth(u), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: method === "HEAD" ? null : await res.json() };
  }
  const boot = (u: string) => call(u, "POST", "/account/bootstrap", { email: `${u}@correction.invalid` });
  const request = async (u: string) => {
    const result = await call(u, "POST", "/account/deletion", confirmation);
    if (result.status === 202 && result.body.statusAvailable) {
      result.body.request = await expireAccountDeletionFixture(t, u);
    }
    return result;
  };
  const operation = (r: any, category: string) => r.operations.find((o: any) => o.category === category);
  async function bike(u: string, suffix = "bike") {
    const result = await call(u, "POST", "/motorcycles", { ...catalogMotorcycle(), id: `${u}-${suffix}` });
    expect(result.status).toBe(201);
    return result.body;
  }
  async function waiters(n: number) {
    for (let i = 0; i < 300; i++) {
      const result = await t.pool.query(`select count(*)::int as n from pg_stat_activity
        where datname=current_database() and wait_event_type='Lock' and query like '%sync_owner_state%'`);
      if (result.rows[0].n >= n) return;
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    throw new Error(`Expected ${n} PostgreSQL lock waiters`);
  }
  beforeAll(async () => {
    process.env.CLERK_TELEMETRY_DISABLED = "1";
    fixture = await createPhase1Database();
    t = await import("@workspace/db");
    const { default: app } = await import("../app");
    ai = await import("../routes/ai");
    server = createServer(app).listen(0);
    await once(server, "listening");
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    vi.spyOn(deletionIdentity, "verify").mockReturnValue(true);
    vi.spyOn(deletionIdentity, "revokeBefore").mockResolvedValue();
  }, 120000);
  afterAll(async () => {
    ai?.resetAiSafetyStateForTests();
    vi.restoreAllMocks();
    if (server?.listening) await new Promise<void>(resolve => server.close(() => resolve()));
    await fixture?.destroy();
  });
  it("matches actual case/trailing/query route forms, blocks effectful GETs, preserves pure status and pull reads", async () => {
    const u = "correct-routing";
    await boot(u);
    await request(u);
    for (const path of ["/map/search?q=test", "/MAP/search/?q=test", "/MaP/routes/?lat=1",
      "/AI/capabilities/", "/Storage/uploads/anything", "/billing/", "/motorcycles/any/health/"]) {
      expect((await call(u, "GET", path)).status, path).toBe(423);
    }
    expect((await call(u, "HEAD", "/MAP/search/")).status).toBe(423);
    expect((await call(u, "GET", "/ACCOUNT/DELETION/?inspect=true")).status).toBe(200);
    expect((await call(u, "GET", "/sync/pull?cursor=0")).status).toBe(200);
    expect((await call(u, "POST", "/SYNC/MUTATE/", {
      operationId: "actual-replay", entityId: "target", entityType: "motorcycle", operation: "upsert", payload: {},
    })).status).toBe(423);
    expect((await call(u, "POST", "/AI/conversations/", {})).status).toBe(423);
    expect((await call(u, "POST", "/storage/uploads/request-url", {})).status).toBe(423);
  });
  for (const kind of ["conversation", "upload", "sync"] as const) {
    it(`serializes deletion acceptance against an already-admitted ${kind} through the real route`, async () => {
      const u = `correct-race-${kind}`;
      await boot(u);
      const motorcycle = await bike(u);
      const held = await t.pool.connect();
      let dispatches = 0;
      const ticket = vi.spyOn(ObjectStorageService.prototype, "uploadUrl").mockImplementation(async () => {
        dispatches++;
        return { objectPath: `/objects/uploads/correct-${kind}`, uploadUrl: "https://not-used.invalid" } as any;
      });
      await held.query("begin");
      await held.query("select owner_id from sync_owner_state where owner_id=$1 for update", [u]);
      const deleting = request(u); // queues first on the existing account lock
      let writer: Promise<{ status: number; body: any }> | undefined;
      try {
        await waiters(1);
        writer = kind === "conversation" ? call(u, "POST", "/ai/conversations", { locale: "en" }) :
          kind === "upload" ? call(u, "POST", "/storage/uploads/request-url", {
            motorcycleId: motorcycle.id, name: "test.png", contentType: "image/png", size: 1,
          }) : call(u, "POST", "/sync/mutate", {
            operationId: "race-sync", entityId: motorcycle.id, entityType: "motorcycle", operation: "upsert",
            clearEpoch: 0, baseRevision: motorcycle.revision, data: { nickname: "must not commit" },
          });
        await waiters(2);
      } finally { await held.query("rollback"); held.release(); }
      const [accepted, denied] = await Promise.all([deleting, writer!]);
      ticket.mockRestore();
      expect(accepted.status).toBe(202);
      expect(denied.status).toBeGreaterThanOrEqual(400);
      expect(dispatches).toBe(0);
      const counts = await t.pool.query(`select
        (select count(*)::int from ai_conversations where owner_id=$1) as conversations,
        (select count(*)::int from private_upload_claims where owner_id=$1) as claims`, [u]);
      expect(counts.rows[0]).toEqual({ conversations: 0, claims: 0 });
      expect(operation(accepted.body.request, "personal_conversations").status).toBe("COMPLETED");
      expect((await t.pool.query("select nickname from motorcycles where id=$1", [motorcycle.id])).rows[0].nickname).not.toBe("must not commit");
    });
  }
  it("denies conversational provider invocation after paused retrieval and deletion acknowledgement", async () => {
    const u = "correct-late-ai";
    await boot(u);
    const c = await call(u, "POST", "/ai/conversations", { locale: "en" });
    expect(c.status).toBe(201);
    await t.pool.query(`insert into ai_messages(id,conversation_id,role,content)
      values('correction-private',$1,'user','synthetic private history')`, [c.body.id]);
    const entered = deferred(), proceed = deferred();
    const provider = vi.fn(async () => ({ answer: "safe general guidance", evidenceRefs: [] }));
    ai.setKnowledgeRetrieverFactoryForTests(() => ({ retrieve: async () => {
      entered.release(); await proceed.promise;
      return { facts: [], chunks: [], evidence: [], conflicts: [], normalizedIntent: "safety" };
    } }) as any);
    ai.setAiProviderFactoryForTests(() => ({ provider: "fake", model: "fake", generateGroundedAnswer: provider }));
    const pending = call(u, "POST", `/ai/conversations/${c.body.id}/messages`,
      { content: "Explain general motorcycle safety", requestId: "late-ai" });
    try {
      await Promise.race([entered.promise, pending.then(r => { throw new Error(`AI stopped before retrieval: ${r.status}`); })]);
      expect((await request(u)).status).toBe(202);
    } finally { proceed.release(); }
    expect((await pending).status).toBe(423);
    expect(provider).not.toHaveBeenCalled();
    ai.resetAiSafetyStateForTests();
  });
  it("a transport started before acceptance does not hold the lock for its response or imply recall", async () => {
    const u = "correct-started";
    await boot(u);
    const started = deferred(), response = deferred();
    const pending = startAccountDispatch(t, u, () => { started.release(); return response.promise; });
    try {
      await started.promise;
      const accepted = await Promise.race([request(u), new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Acceptance waited for provider response")), 2500))]);
      expect(accepted.status).toBe(202);
      await expect(startAccountDispatch(t, u, async () => { throw new Error("must not start"); }))
        .rejects.toMatchObject({ code: "ACCOUNT_DELETION_PENDING" });
    } finally { response.release(); }
    await pending; // prior transmission cannot be recalled
  });
  it("the production adapter fences the genuine SDK's fetch after async preparation", async () => {
    const u = "correct-sdk";
    await boot(u);
    const entered = deferred(), proceed = deferred();
    let transmissions = 0, permissionChecks = 0;
    const realFetch = globalThis.fetch;
    const transport = vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      if (String(input).startsWith("https://sdk.correction.invalid")) {
        transmissions++;
        throw new Error("Synthetic SDK transport must not start");
      }
      return realFetch(input, init);
    });
    const provider = new OpenAIProvider();
    const pending = provider.generateGroundedAnswer({
      question: "General safety", context: {
        manufacturer: "UNKNOWN", model: "UNKNOWN", modelYear: 0, engineSize: "UNKNOWN",
        market: "UNKNOWN", variant: "UNKNOWN", language: "en",
      }, facts: [], chunks: [], evidence: [], history: [{ role: "user", content: "synthetic private history" }],
      userContext: {}, locale: "en",
    } as any, 10000, async start => {
      permissionChecks++;
      entered.release(); await proceed.promise;
      return startAccountDispatch(t, u, start);
    });
    // Attach immediately: a failing SDK request must not become unhandled.
    const failed = pending.then(() => false, () => true);
    try {
      await entered.promise;
      expect((await request(u)).status).toBe(202);
      proceed.release();
      expect(await failed).toBe(true);
      expect(transmissions).toBe(0);
      expect(permissionChecks).toBe(1);
    } finally { proceed.release(); transport.mockRestore(); }
  });
  it("an actual chat request already dispatched before acceptance cannot save a late reply", async () => {
    const u = "correct-prior-chat";
    await boot(u);
    const c = await call(u, "POST", "/ai/conversations", { locale: "en" });
    const entered = deferred(), response = deferred();
    ai.setKnowledgeRetrieverFactoryForTests(() => ({ retrieve: async () =>
      ({ facts: [], chunks: [], evidence: [], conflicts: [], normalizedIntent: "safety" }) }) as any);
    const provider = vi.fn(async () => {
      entered.release(); await response.promise;
      return { answer: "Synthetic previously dispatched answer.", evidenceRefs: [] };
    });
    ai.setAiProviderFactoryForTests(() => ({ provider: "fake", model: "fake", generateGroundedAnswer: provider }));
    const pending = call(u, "POST", `/ai/conversations/${c.body.id}/messages`,
      { content: "Explain general motorcycle safety", requestId: "prior-chat" });
    try {
      await Promise.race([entered.promise, pending.then(r => { throw new Error(`Early response ${r.status}`); })]);
      const deletion = await Promise.race([request(u), new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Deletion waited for AI response")), 2500))]);
      expect(deletion.status).toBe(202);
      expect(provider).toHaveBeenCalledTimes(1);
    } finally { response.release(); }
    expect((await pending).status).toBeGreaterThanOrEqual(400);
    expect((await t.pool.query("select count(*)::int as n from ai_messages where conversation_id=$1", [c.body.id])).rows[0].n).toBe(0);
    ai.resetAiSafetyStateForTests();
  });
  it("accounts for invalid/missing/scoped/pending/terminal/success cleanup receipts exactly", async () => {
    const u = "correct-cleanup";
    await boot(u);
    const m = await bike(u);
    for (const [id, path] of [["valid", "/objects/uploads/correction-valid"],
      ["missing", "/objects/uploads/correction-missing"]]) {
      await t.pool.query(`insert into private_upload_claims
        (id,owner_id,motorcycle_id,object_path,mime_type,expires_at) values($1,$2,$3,$4,'image/png',now()-interval '1 minute')`,
      [`correction-${id}`, u, m.id, path]);
    }
    await t.pool.query(`create function correction_skip_job() returns trigger language plpgsql as $$
      begin if new.object_path='/objects/uploads/correction-missing' then return null; end if; return new; end $$`);
    await t.pool.query(`create trigger correction_skip_job before insert on private_object_cleanup_jobs
      for each row execute function correction_skip_job()`);
    let r: any;
    try {
      r = (await request(u)).body.request;
      expect(operation(r, "expired_private_objects").status).toBe("BLOCKED");
      expect((await t.pool.query("select count(*)::int as n from private_upload_claims where owner_id=$1", [u])).rows[0].n).toBe(2);
    } finally {
      await t.pool.query("drop trigger correction_skip_job on private_object_cleanup_jobs; drop function correction_skip_job()");
    }
    r = (await request(u)).body.request;
    expect(operation(r, "expired_private_objects").status).toBe("WAITING");
    await t.pool.query(`update private_object_cleanup_jobs set status='TERMINAL'
      where object_path='/objects/uploads/correction-valid'`);
    expect(operation((await request(u)).body.request, "expired_private_objects").status).toBe("BLOCKED");
    await t.pool.query(`update private_object_cleanup_jobs set status='COMPLETED',completed_at=null
      where object_path='/objects/uploads/correction-valid'`);
    expect(operation((await request(u)).body.request, "expired_private_objects").status).toBe("BLOCKED");
    await t.pool.query(`update private_object_cleanup_jobs set status='PENDING',next_retry_at=now()
      where object_path='/objects/uploads/correction-valid'`);
    const deleted: string[] = [];
    await reconcilePrivateObjectCleanup(t.db, 50, async path => { deleted.push(path); });
    r = (await request(u)).body.request;
    expect(operation(r, "expired_private_objects").status).toBe("COMPLETED");
    expect(deleted).toContain("/objects/uploads/correction-valid");
    expect((await t.pool.query("select count(*)::int as n from private_upload_claims where owner_id=$1", [u])).rows[0].n).toBe(0);
    expect(r.deletionComplete).toBe(false);
  });
  it("invalid and wrong-owner candidates remain blocked even if claim metadata later disappears", async () => {
    const u = "correct-unclassifiable";
    await boot(u);
    const m = await bike(u);
    for (const [id, path] of [["invalid", "invalid-legacy-reference"], ["scope", "/objects/uploads/correction-scope"]]) {
      await t.pool.query(`insert into private_upload_claims
        (id,owner_id,motorcycle_id,object_path,mime_type,expires_at) values($1,$2,$3,$4,'image/png',now()-interval '1 minute')`,
      [`correction-${id}`, u, m.id, path]);
    }
    await t.pool.query(`insert into private_object_cleanup_jobs
      (id,object_path,owner_scope,object_type,reason,status,completed_at)
      values('correction-wrong-scope','/objects/uploads/correction-scope','someone-else','TEST','TEST','COMPLETED',now())`);
    expect(operation((await request(u)).body.request, "expired_private_objects").status).toBe("BLOCKED");
    await t.pool.query("delete from private_upload_claims where owner_id=$1", [u]); // simulate another lifecycle removing metadata
    expect(operation((await request(u)).body.request, "expired_private_objects")).toMatchObject({ status: "BLOCKED", evidence_count: 2 });
  });
  it("an existing live reference prevents worker deletion and category completion", async () => {
    const u = "correct-live-reference", path = "/objects/uploads/correction-live";
    await boot(u);
    const m = await bike(u);
    await t.pool.query(`insert into private_upload_claims
      (id,owner_id,motorcycle_id,object_path,mime_type,expires_at)
      values('correction-live',$1,$2,$3,'image/png',now()-interval '1 minute')`, [u, m.id, path]);
    await t.pool.query("update motorcycles set image_url=$1 where id=$2", [path, m.id]);
    expect(operation((await request(u)).body.request, "expired_private_objects").status).toBe("WAITING");
    const remove = vi.fn(async () => {});
    await reconcilePrivateObjectCleanup(t.db, 50, remove);
    expect(remove).not.toHaveBeenCalled();
    expect(operation((await request(u)).body.request, "expired_private_objects").status).toBe("WAITING");
    expect((await t.pool.query("select last_error from private_object_cleanup_jobs where object_path=$1", [path])).rows[0].last_error).toBe("LIVE_REFERENCE");
    expect((await t.pool.query("select count(*)::int as n from private_upload_claims where id='correction-live'")).rows[0].n).toBe(1);
  });
  it("explicit recovery restores only a pending current owner's recoverable trashed bike and never transfers ownership", async () => {
    const u = "correct-recovery", past = "correct-past", outsider = "correct-outsider";
    for (const person of [u, past, outsider]) await boot(person);
    const m = await bike(u);
    const unrelated = await bike(outsider);
    await t.pool.query(`update motorcycles set deleted_at=now(),purge_at=now()+interval '5 days' where id in ($1,$2)`, [m.id, unrelated.id]);
    await t.pool.query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,ended_at)
      values('correction-past-event',$1,$2,'HISTORICAL',now())`, [m.id, past]);
    const restore = (who: string, id: string, flag = true) => call(who, "POST", `/motorcycles/${id}/restore`,
      { expectedRevision: m.revision, ...(flag ? { deletionRecovery: true } : {}) });
    expect((await restore(u, m.id)).status).toBeGreaterThanOrEqual(400); // no pending request
    await request(u); await request(past); await request(outsider);
    expect((await restore(past, m.id)).status).toBe(404);
    expect((await restore(outsider, m.id)).status).toBe(404);
    expect((await restore(u, unrelated.id)).status).toBe(404);
    expect((await restore(u, m.id, false)).status).toBe(423);
    expect((await call(u, "PUT", `/motorcycles/${m.id}`, { deletionRecovery: true, nickname: "bypass" })).status).toBe(423);
    expect((await call(u, "POST", `/motorcycles/${m.id}/restore`,
      { expectedRevision: m.revision + 1, deletionRecovery: true })).status).toBe(409);
    await t.pool.query("update motorcycles set purge_at=now()-interval '1 minute' where id=$1", [m.id]);
    expect((await restore(u, m.id)).status).toBe(404);
    await t.pool.query("update motorcycles set purge_at=now()+interval '5 days' where id=$1", [m.id]);
    const restored = await restore(u, m.id);
    expect(restored.status).toBe(200);
    expect((await restore(u, m.id)).status).toBe(404);
    const row = (await t.pool.query("select owner_id,deleted_at from motorcycles where id=$1", [m.id])).rows[0];
    expect(row).toEqual({ owner_id: u, deleted_at: null });
    expect((await t.pool.query("select deleted_at from motorcycles where id=$1", [unrelated.id])).rows[0].deleted_at).not.toBeNull();
    expect((await call(u, "POST", `/motorcycles/${m.id}/transfer-credentials`, { operationId: "correction-transfer" })).status).toBe(201);
  });
  it("serializes failed processing and a retry; single-statement status and duplicate acceptance remain nonterminal", async () => {
    const u = "correct-retry";
    await boot(u);
    await t.pool.query(`insert into ai_conversations(id,owner_id,motorcycle_context) values('correction-fail',$1,'{}')`, [u]);
    await acceptDeletion(t, u);
    await revokeDeletionSessions(t, u);
    await t.pool.query(`update account_deletion_requests set recovery_until=now()-interval '1 second',
      next_lifecycle_run_at=now()-interval '1 second' where user_id=$1`, [u]);
    await t.pool.query(`create sequence correction_fail_once;
      create function correction_fail_once() returns trigger language plpgsql as $$
      begin if nextval('correction_fail_once')=1 then raise exception 'controlled failure'; end if; return old; end $$;
      create trigger correction_fail_once before delete on ai_conversations
      for each row execute function correction_fail_once()`);
    try {
      const outcomes = await Promise.all([resumeDeletion(t, u), resumeDeletion(t, u)]);
      expect(outcomes.every(r => r.deletionComplete === false)).toBe(true);
      expect((await deletionStatus(t.db, u)).status).toBe("FAILED");
      await expireAccountDeletionFixture(t, u);
      const status = await deletionStatus(t.db, u);
      expect(status.status).toBe("BLOCKED");
      expect(status.last_error).toBeNull();
      expect(operation(status, "personal_conversations").status).toBe("COMPLETED");
    } finally {
      await t.pool.query("drop trigger correction_fail_once on ai_conversations; drop function correction_fail_once(); drop sequence correction_fail_once");
    }
    const dup = await Promise.all([request(u), request(u)]);
    expect(dup[0].body.request.id).toBe(dup[1].body.request.id);
    await expect(t.pool.query("update account_deletion_requests set status='COMPLETED' where user_id=$1", [u])).rejects.toMatchObject({ code: "23514" });
    for (const fva of [[0], [0, "bad"], [0, Infinity], [0, -2], [0, 0, 0]]) {
      expect(freshDeletionSession({ sessionId: "s", sessionClaims: { fva } })).toBe(false);
    }
    expect(freshDeletionSession({ sessionId: "s", sessionClaims: { fva: [0, -1] } })).toBe(true);
  });
});
