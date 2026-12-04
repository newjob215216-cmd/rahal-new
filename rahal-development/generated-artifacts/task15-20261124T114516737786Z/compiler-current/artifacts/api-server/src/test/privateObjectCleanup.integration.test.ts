import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { createPhase1Database } from "./phase1Harness";
import {
  enqueuePrivateObjectCleanup,
  reconcilePrivateObjectCleanup,
} from "../lib/privateObjectCleanup";

describe("private object cleanup", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let db: any;

  beforeAll(async () => {
    fixture = await createPhase1Database();
    ({ db } = await import("@workspace/db"));
  });

  afterAll(async () => {
    await fixture?.destroy();
  });

  const path = (name: string) => `/objects/uploads/${name}`;
  const job = async (objectPath: string) =>
    (await db.execute(sql`select * from private_object_cleanup_jobs where object_path = ${objectPath}`)).rows[0];

  async function enqueue(objectPath: string, ownerScope = "owner-a") {
    return enqueuePrivateObjectCleanup(db, [objectPath], {
      ownerScope,
      objectType: "UPLOAD",
      reason: "TEST",
    });
  }

  it("enqueues valid paths, ignores invalid paths, and processes duplicate enqueue idempotently", async () => {
    const objectPath = path("duplicate-idempotent");
    expect(await enqueuePrivateObjectCleanup(db, [
      objectPath,
      objectPath,
      "/objects/not-private",
      "/objects/uploads/has space",
    ], { ownerScope: "owner-a", objectType: "UPLOAD", reason: "TEST" })).toBe(1);
    expect(await enqueue(objectPath, "owner-b")).toBe(0);

    const deleted: string[] = [];
    expect(await reconcilePrivateObjectCleanup(db, 50, async (value) => {
      deleted.push(value);
    })).toEqual({ completed: 1, failed: 0, terminal: 0, skipped: 0 });
    expect(deleted).toEqual([objectPath]);
    expect((await job(objectPath)).status).toBe("COMPLETED");
    expect((await reconcilePrivateObjectCleanup(db, 50, async () => {
      throw new Error("must not be called twice");
    })).completed).toBe(0);
  });

  it("treats a missing provider object as successful when the delete callback is idempotent", async () => {
    const objectPath = path("already-missing");
    await enqueue(objectPath);
    const callback = async () => undefined;
    expect(await reconcilePrivateObjectCleanup(db, 1, callback)).toMatchObject({ completed: 1, failed: 0 });
    expect((await job(objectPath)).last_error).toBeNull();
  });

  it("does not hand the same leased operation to a concurrent retry", async () => {
    const objectPath = path("concurrent-lease");
    await enqueue(objectPath);
    let signalStarted!: () => void;
    const started = new Promise<void>((resolve) => { signalStarted = resolve; });
    let release!: () => void;
    const waiting = new Promise<void>((resolve) => { release = resolve; });
    let deletes = 0;
    const first = reconcilePrivateObjectCleanup(db, 1, async () => {
      deletes++;
      signalStarted();
      await waiting;
    });
    await started;
    expect(await reconcilePrivateObjectCleanup(db, 1, async () => { deletes++; }))
      .toEqual({ completed: 0, failed: 0, terminal: 0, skipped: 0 });
    release();
    expect((await first).completed).toBe(1);
    expect(deletes).toBe(1);
  });

  it("backs off after provider failure and retries successfully", async () => {
    const objectPath = path("provider-retry");
    await enqueue(objectPath);
    let calls = 0;
    expect(await reconcilePrivateObjectCleanup(db, 1, async () => {
      calls++;
      if (calls === 1) throw new Error("provider unavailable");
    })).toMatchObject({ failed: 1, completed: 0 });
    expect((await job(objectPath)).status).toBe("PENDING");
    expect((await job(objectPath)).next_retry_at).not.toBeNull();
    await db.execute(sql`
      update private_object_cleanup_jobs set next_retry_at = now()
      where object_path = ${objectPath}
    `);
    expect(await reconcilePrivateObjectCleanup(db, 1, async () => undefined))
      .toMatchObject({ completed: 1, failed: 0 });
    expect(calls).toBe(1);
  });

  it("reclaims an expired lease, and reaches terminal after five failures", async () => {
    const restarted = path("expired-lease");
    await enqueue(restarted);
    await db.execute(sql`
      update private_object_cleanup_jobs
      set status = 'PROCESSING', attempts = 1, lease_token = 'dead-worker',
          lease_until = now() - interval '1 minute'
      where object_path = ${restarted}
    `);
    expect(await reconcilePrivateObjectCleanup(db, 1, async () => undefined))
      .toMatchObject({ completed: 1 });

    const terminalPath = path("terminal-five");
    await enqueue(terminalPath);
    for (let attempt = 1; attempt <= 5; attempt++) {
      await db.execute(sql`
        update private_object_cleanup_jobs set next_retry_at = now()
        where object_path = ${terminalPath}
      `);
      const result = await reconcilePrivateObjectCleanup(db, 1, async () => {
        throw new Error("permanent provider failure");
      });
      if (attempt < 5) expect(result.failed).toBe(1);
      else expect(result.terminal).toBe(1);
    }
    const row = await job(terminalPath);
    expect(row.status).toBe("TERMINAL");
    expect(row.attempts).toBe(5);
    expect(row.last_error).toBe("DELETE_FAILED");
    expect(row.last_error).not.toContain(terminalPath);
  });

  it("fails closed for live references and keeps object paths out of last_error", async () => {
    const owner = "cleanup-live-owner";
    const motorcycle = "cleanup-live-bike";
    const objectPath = path("live-reference");
    await db.execute(sql`
      insert into rahal_users (id, email) values (${owner}, ${owner + "@test.invalid"})
      on conflict (id) do nothing
    `);
    await db.execute(sql`
      insert into motorcycles (id, owner_id, manufacturer, model, model_year, image_url, rahal_motorcycle_id)
      values (${motorcycle}, ${owner}, 'Test', 'Bike', 2020, ${objectPath}, 'RAHAL-MC-11111111111111111111111111111111')
    `);
    await enqueue(objectPath, owner);
    const deleted: string[] = [];
    expect(await reconcilePrivateObjectCleanup(db, 1, async (value) => { deleted.push(value); }))
      .toMatchObject({ skipped: 1, completed: 0 });
    const liveRow = await job(objectPath);
    expect(liveRow.status).toBe("PENDING");
    expect(liveRow.last_error).toBe("LIVE_REFERENCE");
    expect(liveRow.last_error).not.toContain(objectPath);
    expect(deleted).toEqual([]);
    await db.execute(sql`
      update motorcycles set image_url = null where id = ${motorcycle}
    `);
    await db.execute(sql`
      update private_object_cleanup_jobs set next_retry_at = now()
      where object_path = ${objectPath}
    `);
    expect((await reconcilePrivateObjectCleanup(db, 1, async (value) => { deleted.push(value); })).completed).toBe(1);
  });

  it("keeps owner scope isolated when the owning account is deleted", async () => {
    const owner = "cleanup-deleted-owner";
    const objectPath = path("owner-deleted");
    await db.execute(sql`
      insert into rahal_users (id, email) values (${owner}, ${owner + "@test.invalid"})
    `);
    await enqueue(objectPath, owner);
    await db.execute(sql`delete from rahal_users where id = ${owner}`);
    expect((await reconcilePrivateObjectCleanup(db, 1, async () => undefined)).completed).toBe(1);
    expect((await job(objectPath)).owner_scope).toBe(owner);
  });
});