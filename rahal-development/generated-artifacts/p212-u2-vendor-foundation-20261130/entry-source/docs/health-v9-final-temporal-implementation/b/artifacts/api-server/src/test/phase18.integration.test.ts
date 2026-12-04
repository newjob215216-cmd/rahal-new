import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { createPhase1Database } from "./phase1Harness";

type HttpResult = { status: number; body: any };

describe("Phase 18 PostgreSQL admin contract", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server | undefined;
  let call: (path: string, user?: string, authenticated?: boolean, method?: string) => Promise<HttpResult>;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    await sql(`insert into rahal_users (id, email) values
      ('phase18-admin', 'admin@phase18.invalid'),
      ('phase18-user', 'user@phase18.invalid'),
      ('phase18-inactive', 'inactive@phase18.invalid')`);
    await sql(`insert into admin_principals (user_id) values ('phase18-admin')`);
    await sql(`insert into admin_principals (user_id, active) values ('phase18-inactive', false)`);
    await sql(`insert into motorcycles
      (id, owner_id, manufacturer, model, model_year, rahal_motorcycle_id)
      values ('phase18-bike', 'phase18-user', 'Honda', 'CB500', 2020, 'RAHAL-MC-0123456789ABCDEF0123456789ABCDEF')`);
    await sql(`insert into billing_subscriptions
      (id, user_id, provider, provider_subscription_id, product_id, status, provider_event_time)
      values ('phase18-sub', 'phase18-user', 'apple', 'provider-sub-18', 'plus_monthly', 'ACTIVE', now())`);

    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server!.once("listening", () => resolve()));
    const port = (server.address() as { port: number }).port;
    call = async (path, user = "phase18-admin", authenticated = true, method = "GET") => {
      const headers = authenticated ? fixture.auth(user) : {};
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, { headers, method });
      return { status: response.status, body: await response.json().catch(() => null) };
    };
  });

  it("verifies admin identity through the same database authority", async () => {
    expect(await call("/admin/identity/verify", "phase18-admin", false, "POST")).toMatchObject({
      status: 401, body: { code: "UNAUTHENTICATED" },
    });
    expect(await call("/admin/identity/verify", "phase18-user", true, "POST")).toMatchObject({
      status: 403, body: { code: "FORBIDDEN" },
    });
    expect(await call("/admin/identity/verify", "phase18-admin", true, "POST")).toMatchObject({
      status: 200, body: { verified: true, userId: "phase18-admin", role: "ADMIN" },
    });
  });

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server!.close(() => resolve()));
    await fixture?.destroy();
  });

  it("uses uniform unauthenticated and non-admin responses", async () => {
    expect(await call("/admin/me", "phase18-admin", false)).toMatchObject({
      status: 401, body: { code: "UNAUTHENTICATED" },
    });
    expect(await call("/admin/me", "phase18-user")).toMatchObject({
      status: 403, body: { code: "FORBIDDEN" },
    });
    expect(await call("/admin/me", "phase18-inactive")).toMatchObject({
      status: 403, body: { code: "FORBIDDEN" },
    });
    const spoofed = await fetch(`http://127.0.0.1:${(server!.address() as { port: number }).port}/api/admin/me`, {
      headers: {
        ...fixture.auth("phase18-user"),
        "x-admin": "true",
        "x-user-role": "ADMIN",
        "x-forwarded-user": "phase18-admin",
      },
    });
    expect(spoofed.status).toBe(403);
    const denied = await sql(
      "select action, outcome, metadata from admin_audit_logs where admin_user_id=$1 order by created_at desc limit 1",
      ["phase18-user"],
    );
    expect(denied[0]).toMatchObject({
      action: "ADMIN_AUTHORIZATION_DENIED",
      outcome: "DENIED",
      metadata: { resultCode: "FORBIDDEN", redacted: true },
    });
  });

  it("serves provisioned admins and real database metrics", async () => {
    const identity = await call("/admin/me");
    expect(identity.status).toBe(200);
    expect(identity.body).toMatchObject({ userId: "phase18-admin", role: "ADMIN", status: "ACTIVE" });
    const dashboard = await call("/admin/dashboard");
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.metrics.users.value).toBe(3);
    expect(dashboard.body.metrics.motorcycles.value).toBe(1);
    expect(dashboard.body.metrics.subscriptions.value).toBe(1);
    expect(dashboard.body.metrics.garages).toMatchObject({ available: true, value: 3 });
  });

  it("rejects malformed queries and emits bounded audit rows", async () => {
    expect(await call("/admin/users?pageSize=101")).toMatchObject({
      status: 400, body: { code: "INVALID_QUERY" },
    });
    const users = await call("/admin/users?page=1&pageSize=10");
    expect(users.status).toBe(200);
    const forbidden = /email|displayName|content|route|location|token|credential|password|secret|objectPath/i;
    const containsForbiddenKey = (value: unknown): boolean => {
      if (!value || typeof value !== "object") return false;
      return Object.entries(value as Record<string, unknown>).some(([key, child]) =>
        forbidden.test(key) || containsForbiddenKey(child));
    };
    expect(containsForbiddenKey(users.body)).toBe(false);
    const auditCount = Number((await sql(
      "select count(*)::int as count from admin_audit_logs where admin_user_id=$1",
      ["phase18-admin"],
    ))[0].count);
    expect(auditCount).toBeGreaterThan(0);
  });

  it("enforces authorization across every read-only administrative endpoint", async () => {
    const paths = [
      "/admin/me",
      "/admin/dashboard",
      "/admin/users?page=1&pageSize=10",
      "/admin/motorcycles?page=1&pageSize=10",
      "/admin/garages?page=1&pageSize=10",
      "/admin/subscriptions?page=1&pageSize=10",
      "/admin/ai?page=1&pageSize=10",
      "/admin/qr-passport",
      "/admin/system-health",
      "/admin/audit-logs?page=1&pageSize=10",
    ];
    for (const path of paths) {
      expect((await call(path, "phase18-admin", false)).status).toBe(401);
      expect((await call(path, "phase18-user")).status).toBe(403);
      expect((await call(path)).status).toBe(200);
    }
  });

  it("enforces the same authorization before every administrative mutation", async () => {
    const mutations = [
      { path: "/admin/identity/verify", method: "POST" },
      { path: "/admin/catalog/configurations", method: "POST" },
      { path: "/admin/catalog/configurations/spoofed/status", method: "PATCH" },
      { path: "/admin/catalog/profiles/spoofed/status", method: "PATCH" },
    ];
    for (const { path, method } of mutations) {
      expect((await call(path, "phase18-admin", false, method)).status).toBe(401);
      expect((await call(path, "phase18-user", true, method)).status).toBe(403);
    }
  });

  it("keeps audit records append-only and administrative responses privacy-safe", async () => {
    const paths = [
      "/admin/me",
      "/admin/dashboard",
      "/admin/users?page=1&pageSize=10",
      "/admin/motorcycles?page=1&pageSize=10",
      "/admin/garages?page=1&pageSize=10",
      "/admin/subscriptions?page=1&pageSize=10",
      "/admin/ai?page=1&pageSize=10",
      "/admin/qr-passport",
      "/admin/system-health",
      "/admin/audit-logs?page=1&pageSize=100",
    ];
    const forbidden = /email|displayName|content|location|token|credential|password|secret|objectPath|storagePath|conversation|document/i;
    const containsForbiddenKey = (value: unknown): boolean => {
      if (!value || typeof value !== "object") return false;
      return Object.entries(value as Record<string, unknown>).some(([key, child]) =>
        forbidden.test(key) || containsForbiddenKey(child));
    };
    for (const path of paths) {
      const response = await call(path);
      expect(response.status).toBe(200);
      expect(containsForbiddenKey(response.body)).toBe(false);
    }
    const auditId = (await sql("select id from admin_audit_logs order by created_at asc limit 1"))[0].id;
    await expect(sql("update admin_audit_logs set outcome='FAILURE' where id=$1", [auditId])).rejects.toThrow(/append-only/);
    await expect(sql("delete from admin_audit_logs where id=$1", [auditId])).rejects.toThrow(/append-only/);
  });
});