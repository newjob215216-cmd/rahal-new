import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import { deletionIdentity, freshDeletionSession } from "../lib/accountDeletionIdentity";
import { reconcilePrivateObjectCleanup } from "../lib/privateObjectCleanup";
import { DELETION_CONFIRMATION, DELETION_DISCLOSURE_VERSION } from "../lib/accountDeletion";
import { expireAccountDeletionFixture } from "./expireAccountDeletionFixture";

describe("account deletion lifecycle, authenticated HTTP and disposable PostgreSQL", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let t: typeof import("@workspace/db");
  let server: Server;
  let base: string;
  const confirm = { confirmation: DELETION_CONFIRMATION, disclosureVersion: DELETION_DISCLOSURE_VERSION };
  const id = (name: string) => `deletion-${name}`;
  async function call(method: string, path: string, body?: unknown, user?: string) {
    const response = await fetch(`${base}/api${path}`, {
      method, headers: { ...(user ? fixture.auth(user) : {}), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }
  const boot = (user: string) => call("POST", "/account/bootstrap", { email: `${user}@test.invalid` }, user);
  const request = async (user: string) => {
    const result = await call("POST", "/account/deletion", confirm, user);
    if (result.status === 202 && result.body.statusAvailable) {
      result.body.request = await expireAccountDeletionFixture(t, user);
    }
    return result;
  };
  const status = (user: string) => call("GET", "/account/deletion", undefined, user);
  const operation = (body: any, category: string) =>
    body.request.operations.find((entry: { category: string }) => entry.category === category);
  beforeAll(async () => {
    fixture = await createPhase1Database();
    vi.spyOn(deletionIdentity, "revokeBefore").mockResolvedValue();
    t = await import("@workspace/db");
    const { default: app } = await import("../app");
    server = createServer(app).listen(0);
    await once(server, "listening");
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  }, 120_000);
  afterAll(async () => {
    vi.restoreAllMocks();
    if (server?.listening) await new Promise<void>(resolve => server.close(() => resolve()));
    await fixture?.destroy();
  });

  it("requires real authenticated identity, a final typed/versioned confirmation and recent first-factor verification", async () => {
    const user = id("challenge");
    expect((await boot(user)).status).toBe(200);
    expect((await call("POST", "/account/deletion", confirm)).status).toBe(401);
    expect((await call("GET", "/account/deletion")).status).toBe(401);
    expect((await call("POST", "/account/deletion", { confirmation: "delete", disclosureVersion: DELETION_DISCLOSURE_VERSION }, user)).status).toBe(400);
    expect((await call("POST", "/account/deletion", { ...confirm, disclosureVersion: "old" }, user)).status).toBe(400);
    expect((await request(user)).status).toBe(403);
    expect((await status(user)).body.request).toBeNull();
    expect(freshDeletionSession({ sessionId: "session", sessionClaims: { fva: [9, 20] } })).toBe(true);
    for (const claims of [null, { fva: [-1, 0] }, { fva: [11, 0] }, { fva: ["0", 0] }]) {
      expect(freshDeletionSession({ sessionId: "session", sessionClaims: claims })).toBe(false);
    }
  });

  it("accepts once, blocks new optional processing and offline writes, reports current ownership without removing bikes", async () => {
    vi.spyOn(deletionIdentity, "verify").mockReturnValue(true); // only the external identity seam, not DB/auth/session.
    const user = id("current");
    const other = id("outsider");
    expect((await boot(user)).status).toBe(200);
    expect((await boot(other)).status).toBe(200);
    expect((await call("POST", "/motorcycles", { ...catalogMotorcycle(), id: `${user}-bike` }, user)).status).toBe(201);
    await t.pool.query(`insert into ai_conversations(id,owner_id,motorcycle_context) values($1,$2,'{}')`, ["private-chat", user]);
    await t.pool.query(`insert into ai_messages(id,conversation_id,role,content) values('private-line','private-chat','user','synthetic private text')`);
    const first = await request(user);
    expect(first.status).toBe(202);
    expect(first.body.request).toMatchObject({ status: "ACTION_REQUIRED", deletionComplete: false });
    expect(operation(first.body, "current_ownership")).toMatchObject({ status: "ACTION_REQUIRED", reason: "USE_EXISTING_OWNERSHIP_TRANSFER" });
    expect(operation(first.body, "personal_conversations")).toMatchObject({ status: "COMPLETED", reason: "DATABASE_ABSENCE_VERIFIED" });
    expect(operation(first.body, "clerk_identity").status).toBe("BLOCKED");
    for (const category of ["shared_history_and_media", "profile_audit_consent_billing",
      "device_local_state", "external_processors_and_backups"]) {
      expect(operation(first.body, category).status).toBe("BLOCKED");
    }
    expect((await t.pool.query(`select state from scanner_consent_decisions
      where user_id=$1 order by id desc limit 1`, [user])).rows[0].state).toBe("WITHDRAWN");
    const again = await request(user);
    expect(again.status).toBe(202);
    expect(again.body.request.id).toBe(first.body.request.id);
    expect((await t.pool.query(`select count(*)::int as n from account_deletion_requests where user_id=$1`, [user])).rows[0].n).toBe(1);
    expect((await t.pool.query(`select count(*)::int as n from ai_conversations where owner_id=$1`, [user])).rows[0].n).toBe(0);
    expect((await t.pool.query(`select count(*)::int as n from motorcycles where id=$1 and owner_id=$2`, [`${user}-bike`, user])).rows[0].n).toBe(1);
    expect((await t.pool.query(`select count(*)::int as n from rahal_users where id=$1`, [user])).rows[0].n).toBe(1);
    const erasedEmail = (await t.pool.query(`select email from rahal_users where id=$1`, [user])).rows[0].email;
    expect(erasedEmail).toMatch(/^erased-[0-9a-f-]{36}@account-deletion\.invalid$/);
    expect((await call("POST", "/account/bootstrap", { email: "overwrite@test.invalid" }, user)).status).toBe(200);
    expect((await t.pool.query(`select email from rahal_users where id=$1`, [user])).rows[0].email).toBe(erasedEmail);
    expect((await status(other)).body.request).toBeNull();
    expect((await call("GET", "/account/consents/smart-scanner", undefined, user)).body.allowed).toBe(false);
    for (const [method, path, body] of [
      ["PUT", "/account/consents/smart-scanner", { state: "GRANTED", version: "2026-10-25.1" }],
      ["POST", "/ai/media/image", { motorcycleId: `${user}-bike` }],
      ["POST", "/storage/uploads/smart-scanner/request-url", {}],
      ["POST", "/sync/mutate", {}],
    ] as const) expect((await call(method, path, body, user)).status).toBe(423);
    expect((await call("DELETE", "/account", undefined, user)).body.code).toBe("ACCOUNT_DELETION_PENDING");
    expect((await call("DELETE", "/account", undefined, other)).body.code).toBe("USE_ACCOUNT_DELETION_LIFECYCLE");
  });

  it("historical ownership is not current ownership; shared history and personal data remain explicit blockers", async () => {
    const past = id("past");
    const current = id("other-owner");
    expect((await boot(past)).status).toBe(200);
    expect((await boot(current)).status).toBe(200);
    expect((await call("POST", "/motorcycles", { ...catalogMotorcycle(), id: `${current}-bike` }, current)).status).toBe(201);
    await t.pool.query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,ended_at)
      values($1,$2,$3,'HISTORICAL',now())`, ["synthetic-past-event", `${current}-bike`, past]);
    const result = await request(past);
    expect(result.status).toBe(202);
    expect(result.body.request.status).toBe("BLOCKED");
    expect(operation(result.body, "current_ownership").status).toBe("COMPLETED");
    expect(operation(result.body, "historical_ownership")).toMatchObject({
      status: "BLOCKED", reason: "HISTORICAL_PERSONAL_DATA_DISPOSITION_REQUIRED", evidence_count: 1,
    });
    expect((await t.pool.query(`select owner_id from motorcycles where id=$1`, [`${current}-bike`])).rows[0].owner_id).toBe(current);
    expect((await t.pool.query(`select count(*)::int as n from motorcycle_ownerships where id='synthetic-past-event'`)).rows[0].n).toBe(1);
    expect(result.body.request.deletionComplete).toBe(false);
  });

  it("schedules expired unused private objects, waits for provider evidence, then reconciles cleanup idempotently", async () => {
    const user = id("cleanup");
    expect((await boot(user)).status).toBe(200);
    expect((await call("POST", "/motorcycles", { ...catalogMotorcycle(), id: `${user}-bike` }, user)).status).toBe(201);
    const path = "/objects/uploads/synthetic-deletion-expired";
    await t.pool.query(`insert into private_upload_claims
      (id,owner_id,motorcycle_id,object_path,mime_type,declared_name,declared_size,expires_at)
      values($1,$2,$3,$4,'image/png','synthetic.png',1,now()-interval '1 minute')`,
    ["expired-claim", user, `${user}-bike`, path]);
    const first = await request(user);
    expect(first.status).toBe(202);
    expect(operation(first.body, "expired_private_objects")).toMatchObject({ status: "WAITING", evidence_count: 1 });
    const receipts = await t.pool.query(`select j.status from account_deletion_cleanup_links l
      join private_object_cleanup_jobs j on j.id=l.job_id where l.request_id=$1`, [first.body.request.id]);
    expect(receipts.rows).toEqual([{ status: "PENDING" }]);
    expect(first.body.request.deletionComplete).toBe(false);
    const paths: string[] = [];
    await reconcilePrivateObjectCleanup(t.db, 50, async candidate => { paths.push(candidate); });
    expect(paths).toContain(path);
    const second = await request(user);
    expect(second.status).toBe(202);
    expect(operation(second.body, "expired_private_objects")).toMatchObject({ status: "COMPLETED", evidence_count: 1 });
    expect(second.body.request.deletionComplete).toBe(false); // other obligations not proven
    expect((await t.pool.query(`select count(*)::int as n from private_upload_claims where id='expired-claim'`)).rows[0].n).toBe(0);
    expect((await t.pool.query(`select count(*)::int as n from private_object_cleanup_jobs where object_path=$1`, [path])).rows[0].n).toBe(1);
    expect((await request(user)).body.request.id).toBe(first.body.request.id);
  });

  it("processing failure after durable acceptance is FAILED and safely resumable without erasing audit or pretending Clerk succeeded", async () => {
    const user = id("interrupted");
    expect((await boot(user)).status).toBe(200);
    await t.pool.query(`insert into ai_conversations(id,owner_id,motorcycle_context) values($1,$2,'{}')`, ["interrupt-chat", user]);
    await t.pool.query(`create function synthetic_account_deletion_failure() returns trigger language plpgsql as $$
      begin raise exception 'synthetic secret object location'; end $$`);
    await t.pool.query(`create trigger synthetic_account_deletion_failure before delete on ai_conversations
      for each row execute function synthetic_account_deletion_failure()`);
    try {
      const failed = await request(user);
      expect(failed.status).toBe(202);
      expect(failed.body.request).toMatchObject({ status: "FAILED", deletionComplete: false, last_error: "DELETION_STEP_FAILED" });
      expect(JSON.stringify(failed.body)).not.toContain("synthetic secret object location");
      expect((await t.pool.query(`select count(*)::int as n from ai_conversations where id='interrupt-chat'`)).rows[0].n).toBe(1);
      expect((await call("GET", "/account/consents/smart-scanner", undefined, user)).body.allowed).toBe(false);
    } finally {
      await t.pool.query(`drop trigger synthetic_account_deletion_failure on ai_conversations`);
      await t.pool.query(`drop function synthetic_account_deletion_failure()`);
    }
    const recovered = await request(user);
    expect(recovered.status).toBe(202);
    expect(recovered.body.request).toMatchObject({ status: "BLOCKED", deletionComplete: false });
    expect((await t.pool.query(`select count(*)::int as n from ai_conversations where id='interrupt-chat'`)).rows[0].n).toBe(0);
    await expect(t.pool.query(`update account_deletion_requests set status='COMPLETED' where user_id=$1`, [user])).rejects.toMatchObject({ code: "23514" });
    const files = [
      readFileSync(new URL("../routes/account.ts", import.meta.url), "utf8"),
      readFileSync(new URL("../../../rahal/app/account.tsx", import.meta.url), "utf8"),
    ];
    expect(files[0]).not.toContain("rahal.foundation_purge");
    expect(files[1]).not.toContain("user.delete()");
    expect(files[1]).not.toContain("deleteAccount()");
  });
});
