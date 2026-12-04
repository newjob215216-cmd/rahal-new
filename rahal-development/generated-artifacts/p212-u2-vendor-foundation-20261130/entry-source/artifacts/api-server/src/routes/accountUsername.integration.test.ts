import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { createPhase1Database } from "../test/phase1Harness";

describe("account username API", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let port: number;
  let pool: { query: (text: string, values?: unknown[]) => Promise<{ rows: any[] }>; end: () => Promise<void> };

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool: dbPool } = await import("@workspace/db");
    pool = dbPool;
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    port = (server.address() as { port: number }).port;
  }, 120_000);

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  async function call(method: string, path: string, user: string, body?: unknown) {
    const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
      method,
      headers: { ...fixture.auth(user), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() as any };
  }

  async function bootstrap(user: string) {
    return call("POST", "/account/bootstrap", user, { email: `${user}@example.test` });
  }

  it("allows authenticated availability checks without creating an account", async () => {
    const result = await call("GET", "/account/username/availability?username=نورRider", "unbootstrapped");
    expect(result.status).toBe(200);
    expect(result.body.available).toBe(true);
    const account = await pool.query("select id from rahal_users where id = $1", ["unbootstrapped"]);
    expect(account.rows).toHaveLength(0);
    expect((await call("PUT", "/account/username", "unbootstrapped", { username: "نورRider" })).status).toBe(409);
  });

  it("enforces cooldown, rate limit, and database uniqueness under concurrency", async () => {
    expect((await bootstrap("username-a")).status).toBe(200);
    expect((await bootstrap("username-b")).status).toBe(200);
    const writes = await Promise.all([
      call("PUT", "/account/username", "username-a", { username: "İstanbulRider" }),
      call("PUT", "/account/username", "username-b", { username: "i̇stanbulrider" }),
    ]);
    expect(writes.map((result) => result.status).sort()).toEqual([200, 409]);

    const cooldown = await call("PUT", "/account/username", "username-a", { username: "anotherRider" });
    expect(cooldown.status).toBe(429);
    await pool.query(
      "update rahal_users set username_last_changed_at = now() - interval '15 days', username_change_window_started_at = now(), username_change_window_count = 3 where id = $1",
      ["username-a"],
    );
    const limited = await call("PUT", "/account/username", "username-a", { username: "rateLimitedRider" });
    expect(limited.status).toBe(429);
  });
});