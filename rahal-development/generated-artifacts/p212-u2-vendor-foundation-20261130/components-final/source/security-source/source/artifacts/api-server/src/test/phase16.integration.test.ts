import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import express from "express";
import { createPhase1Database } from "./phase1Harness";
import { garageAccessMiddleware } from "../middlewares/garageAccess";
import {
  isSensitiveEndpointPath,
  preAuthRateLimit,
  sensitiveFamilyForPath,
  sensitiveRateLimitKey,
  setDistributedRateLimitPoolForTests,
  sensitiveEndpointRateLimit,
} from "../middlewares/rateLimit";
import { apiErrorHandler, configureTrustedProxy } from "../app";
import { safeError } from "../lib/safeLogging";
import { PUBLISHED_TEST_ORIGIN, withPublishedTestOrigin } from "./helpers/corsFixture";

describe("Phase 16 API production hardening", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let baseUrl = "";
  let loadedApp: typeof import("../app").default;
  let loadedApiErrorHandler: typeof import("../app").apiErrorHandler;
  let loadedConfigureTrustedProxy: typeof import("../app").configureTrustedProxy;

  beforeAll(async () => {
    fixture = await createPhase1Database();
    process.env.API_SENSITIVE_RATE_LIMIT ??= "2";
    process.env.API_PREAUTH_RATE_LIMIT ??= "120";
    const appModule = await import("../app");
    loadedApp = appModule.default;
    loadedApiErrorHandler = appModule.apiErrorHandler;
    loadedConfigureTrustedProxy = appModule.configureTrustedProxy;
    const { createServer } = await import("node:http");
    server = createServer(loadedApp).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as { port: number }).port}/api`;
  });

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  async function call(path: string, init: RequestInit = {}, user?: string): Promise<globalThis.Response> {
    const headers = new Headers(init.headers);
    if (user) {
      Object.entries(fixture.auth(user)).forEach(([key, value]) => headers.set(key, value));
    }
    return fetch(`${baseUrl}${path}`, { ...init, headers });
  }

  it("allows development localhost CORS, rejects other origins, and emits security headers", async () => {
    const allowed = await call("/healthz", { headers: { Origin: "http://localhost:3000" } });
    expect(allowed.status).toBe(200);
    expect(allowed.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");
    expect(allowed.headers.get("x-content-type-options")).toBe("nosniff");
    expect(allowed.headers.get("x-frame-options")).toBe("DENY");
    expect(allowed.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");

    const rejected = await call("/healthz", { headers: { Origin: "https://not-allowlisted.invalid" } });
    expect(rejected.status).toBe(403);
    await expect(rejected.json()).resolves.toMatchObject({ code: "CORS_ORIGIN_NOT_ALLOWED" });
  });

  it("accepts the exact request origin without opening cross-origin access", async () => {
    const origin = new URL(baseUrl).origin;
    const allowed = await call("/healthz", { headers: { Origin: origin } });
    expect(allowed.status).toBe(200);
    expect(allowed.headers.get("access-control-allow-origin")).toBe(origin);

    const rejected = await call("/healthz", { headers: { Origin: `${origin}.attacker.invalid` } });
    expect(rejected.status).toBe(403);
    await expect(rejected.json()).resolves.toMatchObject({ code: "CORS_ORIGIN_NOT_ALLOWED" });
  });

  it("separates originless native auth from browser origin enforcement", async () => {
    const body = JSON.stringify({ email: "phase16-native@example.test" });
    const native = await call("/account/bootstrap", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: "Bearer native-session-token",
      },
      body,
    }, "phase16-native");
    expect(native.status).toBe(200);

    const approvedWeb = await call("/account/bootstrap", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Origin: "http://localhost:3000",
      },
      body,
    }, "phase16-native");
    expect(approvedWeb.status).toBe(200);

    const rejectedWeb = await call("/account/bootstrap", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Origin: "https://not-allowlisted.invalid",
      },
      body,
    }, "phase16-native");
    expect(rejectedWeb.status).toBe(403);

    const invalidNative = await call("/account/bootstrap", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: "Bearer invalid-token",
      },
      body,
    });
    expect(invalidNative.status).toBe(401);
  });

  it("keeps roadmap boundaries authenticated and reports deferred Plus codes honestly", async () => {
    const qr = await call("/motorcycles/unavailable/ownership-transfer/qr/prepare", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ operationId: "phase16-qr-boundary" }),
    });
    expect(qr.status).toBe(401);
    const unauthenticated = await call("/billing/plus/subscription-codes", { method: "POST" });
    expect(unauthenticated.status).toBe(401);
    const deferred = await call("/billing/plus/subscription-codes", { method: "POST" }, "phase16-native");
    expect(deferred.status).toBe(501);
    await expect(deferred.json()).resolves.toEqual({
      error: "Plus subscription code generation is not enabled",
      code: "PLUS_SUBSCRIPTION_CODES_NOT_ENABLED",
    });
  });

  it("runs the bounded pre-auth limiter before Clerk and body parsing", () => {
    preAuthRateLimit.reset();
    let downstreamCalls = 0;
    const request = { path: "/api/account/bootstrap", ip: "198.51.100.9", socket: { remoteAddress: "198.51.100.9" } } as any;
    const response = {
      setHeader() { return this; },
      statusCode: 200,
      status(code: number) { this.statusCode = code; return this; },
      json() { return this; },
    } as any;
    for (let index = 0; index < 300; index++) preAuthRateLimit(request, response, () => { downstreamCalls++; });
    preAuthRateLimit(request, response, () => { downstreamCalls++; });
    expect(downstreamCalls).toBe(300);
    expect(response.statusCode).toBe(429);
  });

  it("fails production CORS closed without an allowlist and accepts only exact configured origins", async () => {
    const saved = {
      node: process.env.NODE_ENV,
      origins: process.env.CORS_ORIGINS,
      allowed: process.env.CORS_ALLOWED_ORIGINS,
      app: process.env.APP_ORIGIN,
      domains: process.env.REPLIT_DOMAINS,
      devDomain: process.env.REPLIT_DEV_DOMAIN,
      expoDomain: process.env.REPLIT_EXPO_DEV_DOMAIN,
      hops: process.env.TRUST_PROXY_HOPS,
      trusted: process.env.TRUSTED_PROXY_IPS,
    };
    try {
      process.env.NODE_ENV = "production";
      delete process.env.CORS_ORIGINS;
      delete process.env.CORS_ALLOWED_ORIGINS;
      delete process.env.APP_ORIGIN;
      delete process.env.REPLIT_DOMAINS;
      delete process.env.REPLIT_DEV_DOMAIN;
      delete process.env.REPLIT_EXPO_DEV_DOMAIN;
      process.env.TRUST_PROXY_HOPS = "0";
      delete process.env.TRUSTED_PROXY_IPS;
       const closed = await import("../lib/requestOrigin");
      expect(closed.isAllowedCorsOrigin("https://app.example")).toBe(false);
       expect(closed.isAllowedCorsOrigin("https://rahal-motorcycle-companion.replit.app")).toBe(false);
      expect(closed.isAllowedCorsOrigin("https://rahal-motorcycle-companion.replit.app.attacker.invalid")).toBe(false);

       process.env.CORS_ORIGINS = "https://app.example,https://rahal-motorcycle-companion.replit.app";
      process.env.REPLIT_DOMAINS = "rahal-preview.replit.dev,api-preview.replit.dev";
      process.env.REPLIT_DEV_DOMAIN = "active-preview.replit.dev";
       const configured = await import("../lib/requestOrigin");
      expect(configured.isAllowedCorsOrigin("https://app.example")).toBe(true);
       expect(configured.isAllowedCorsOrigin("https://rahal-motorcycle-companion.replit.app")).toBe(true);
      expect(configured.isAllowedCorsOrigin("https://app.example/")).toBe(false);
      expect(configured.isAllowedCorsOrigin("https://app.example.attacker.invalid")).toBe(false);
       expect(configured.isAllowedCorsOrigin("https://rahal-preview.replit.dev")).toBe(false);
       expect(configured.isAllowedCorsOrigin("https://api-preview.replit.dev")).toBe(false);
       expect(configured.isAllowedCorsOrigin("https://active-preview.replit.dev")).toBe(false);
      expect(configured.isAllowedCorsOrigin("https://unrelated-preview.replit.dev")).toBe(false);
      expect(configured.isAllowedCorsOrigin("https://rahal-preview.replit.dev.attacker.invalid")).toBe(false);
      const request = {
        protocol: "https",
        headers: { host: "rahal.example" },
        get(name: string) {
          if (name.toLowerCase() === "origin") return "https://rahal.example";
          if (name.toLowerCase() === "host") return "rahal.example";
          return undefined;
        },
      } as any;
      expect(configured.isAllowedRequestOrigin(request)).toBe(true);
      request.get = (name: string) => {
        if (name.toLowerCase() === "origin") return "https://evil.example";
        if (name.toLowerCase() === "host") return "rahal.example";
        return undefined;
      };
      expect(configured.isAllowedRequestOrigin(request)).toBe(false);
    } finally {
      if (saved.node === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = saved.node;
      for (const [name, value] of Object.entries({
        CORS_ORIGINS: saved.origins,
        CORS_ALLOWED_ORIGINS: saved.allowed,
        APP_ORIGIN: saved.app,
        REPLIT_DOMAINS: saved.domains,
        REPLIT_DEV_DOMAIN: saved.devDomain,
        REPLIT_EXPO_DEV_DOMAIN: saved.expoDomain,
        TRUST_PROXY_HOPS: saved.hops,
        TRUSTED_PROXY_IPS: saved.trusted,
      })) {
        if (value === undefined) delete process.env[name]; else process.env[name] = value;
      }
    }
  });

  it("returns credentialed CORS headers for published-origin preflights", async () => withPublishedTestOrigin(async () => {
    const origin = PUBLISHED_TEST_ORIGIN;
    const response = await call("/healthz", {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "authorization,content-type",
      },
    });
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe(origin);
    expect(response.headers.get("access-control-allow-credentials")).toBe("true");
    expect(response.headers.get("access-control-allow-methods")).toContain("GET");
    expect(response.headers.get("access-control-allow-headers")).toContain("authorization");
  }));

  it("validates trusted proxy hops and rejects untrusted X-Forwarded-For spoofing", () => {
    const target = express();
    const savedNode = process.env.NODE_ENV;
    const savedHops = process.env.TRUST_PROXY_HOPS;
    const savedTrusted = process.env.TRUSTED_PROXY_IPS;
    try {
      process.env.NODE_ENV = "production";
      delete process.env.TRUST_PROXY_HOPS;
      expect(() => loadedConfigureTrustedProxy(express())).toThrow("TRUST_PROXY_HOPS");
      process.env.TRUST_PROXY_HOPS = "1";
      delete process.env.TRUSTED_PROXY_IPS;
      expect(() => loadedConfigureTrustedProxy(express())).toThrow("TRUSTED_PROXY_IPS");
      process.env.TRUSTED_PROXY_IPS = "10.0.0.1";
      loadedConfigureTrustedProxy(target);
      const trust = target.get("trust proxy fn") as (address: string, index: number) => boolean;
      expect(trust("10.0.0.1", 0)).toBe(true);
      expect(trust("10.0.0.1", 1)).toBe(false);
      expect(trust("198.51.100.7", 0)).toBe(false);
    } finally {
      if (savedNode === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = savedNode;
      if (savedHops === undefined) delete process.env.TRUST_PROXY_HOPS; else process.env.TRUST_PROXY_HOPS = savedHops;
      if (savedTrusted === undefined) delete process.env.TRUSTED_PROXY_IPS; else process.env.TRUSTED_PROXY_IPS = savedTrusted;
    }
  });

  it("covers every sensitive family and never uses attacker-controlled transfer IDs", () => {
    for (const path of [
      "/billing/purchases/sync", "/billing/purchases/restore",
      "/motorcycles/a/transfer-credentials", "/motorcycles/b/transfer-credentials",
      "/motorcycles/a/passport/shares", "/motorcycles/a/sale-listings",
      "/storage/uploads/request-url", "/ai/credits", "/ai/media/document",
      "/account", "/workshops/demo/qr", "/workshops/qr/token", "/map/search",
    ]) expect(isSensitiveEndpointPath(path)).toBe(true);
    expect(sensitiveFamilyForPath("/motorcycles/a/transfer-credentials"))
      .toBe(sensitiveFamilyForPath("/motorcycles/attacker-controlled/transfer-credentials"));
    expect(sensitiveRateLimitKey("/motorcycles/a/transfer-credentials", "owner", "203.0.113.4"))
      .toBe(sensitiveRateLimitKey("/motorcycles/b/transfer-credentials", "owner", "203.0.113.4"));
  });

  it("orders distributed protection before the locked-bike garage guard", () => {
    const stack = ((loadedApp as any).router?.stack ?? []) as Array<{ handle: unknown }>;
    const protectedIndex = stack.findIndex((layer) => layer.handle === sensitiveEndpointRateLimit);
    const garageIndex = stack.findIndex((layer) => layer.handle === garageAccessMiddleware);
    expect(protectedIndex).toBeGreaterThanOrEqual(0);
    expect(garageIndex).toBeGreaterThan(protectedIndex);
  });

  it("shares an atomic family limit across two API clients", async () => {
    const { createServer } = await import("node:http");
    const second = createServer((await import("../app")).default).listen(0);
    await new Promise<void>((resolve) => second.once("listening", resolve));
    const secondUrl = `http://127.0.0.1:${(second.address() as { port: number }).port}/api`;
    try {
      const options = { method: "POST", headers: { "content-type": "application/json" }, body: "{}" };
      const first = await call("/billing/purchases/sync", options, "phase16-distributed");
      const secondResponse = await fetch(`${secondUrl}/billing/purchases/restore`, {
        ...options,
        headers: { ...options.headers, ...fixture.auth("phase16-distributed") },
      });
      const third = await call("/billing/purchases/restore", options, "phase16-distributed");
      expect([400, 503]).toContain(first.status);
      expect([400, 503]).toContain(secondResponse.status);
      expect(third.status).toBe(429);
    } finally {
      await new Promise<void>((resolve) => second.close(() => resolve()));
    }
  });

  it("fails closed with a safe response when distributed limiter storage fails", async () => {
    setDistributedRateLimitPoolForTests({ query: async () => { throw new Error("database-secret-token"); } });
    const response = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(name: string, value: string) { this.headers[name] = value; },
      status(code: number) { this.statusCode = code; return this; },
      json(body: unknown) { (this as any).body = body; },
    } as any;
    const request = { path: "/billing/purchases/sync", ip: "203.0.113.9", socket: { remoteAddress: "203.0.113.9" }, header: () => undefined } as any;
    await sensitiveEndpointRateLimit(request, response, () => undefined);
    setDistributedRateLimitPoolForTests(undefined);
    expect(response.statusCode).toBe(503);
    expect(response.body).toEqual({ error: "Request protection is temporarily unavailable", code: "RATE_LIMIT_UNAVAILABLE" });
  });

  it("sanitizes unexpected errors and structured error fields", () => {
    const response = {
      statusCode: 200,
      status(code: number) { this.statusCode = code; return this; },
      json(body: unknown) { (this as any).body = body; },
      headersSent: false,
    } as any;
    loadedApiErrorHandler(new Error("secret-token-value"), {
      id: "phase16", method: "GET", path: "/api/private",
      query: { locale: "en" }, get: () => undefined,
    } as any, response, () => undefined);
    expect(response.statusCode).toBe(500);
    expect(response.body).toEqual({ error: "Internal server error", code: "INTERNAL_ERROR" });
    expect(JSON.stringify(safeError(Object.assign(new Error("secret-token-value"), { stack: "secret stack" })))).not.toContain("secret");
  });

  it("returns stable malformed, missing-route, and readiness envelopes", async () => {
    const malformed = await call("/account/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{\"email\":",
    }, "phase16-owner");
    expect(malformed.status).toBe(400);
    await expect(malformed.json()).resolves.toEqual({ error: "Malformed JSON request", code: "MALFORMED_JSON" });

    const missing = await call("/route-that-does-not-exist");
    expect(missing.status).toBe(404);
    await expect(missing.json()).resolves.toEqual({ error: "Not found", code: "NOT_FOUND" });

    const ready = await call("/readyz");
    expect(ready.status).toBe(200);
    await expect(ready.json()).resolves.toEqual({ status: "ready" });

    const { pool } = await import("@workspace/db");
    const latest = (await pool.query<{ id: number; hash: string; created_at: string }>(
      "select id, hash, created_at from drizzle.__drizzle_migrations order by created_at desc, id desc limit 1",
    )).rows[0];
    await pool.query("delete from drizzle.__drizzle_migrations where id = $1", [latest.id]);
    const stale = await call("/readyz");
    expect(stale.status).toBe(503);
    await pool.query(
      "insert into drizzle.__drizzle_migrations (hash, created_at) values ($1, $2)",
      [latest.hash, latest.created_at],
    );
    expect((await call("/readyz")).status).toBe(200);
  });

  it("applies a family limiter with Retry-After without changing auth boundaries", async () => {
    const bootstrap = await call("/account/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "phase16-owner@example.invalid" }),
    }, "phase16-owner");
    expect(bootstrap.status).toBe(200);
    const first = await call("/sync/pull", {}, "phase16-owner");
    const second = await call("/sync/pull", {}, "phase16-owner");
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    const limited = await call("/sync/pull", {}, "phase16-owner");
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    await expect(limited.json()).resolves.toMatchObject({ code: "API_RATE_LIMITED" });

    const unauthenticated = await call("/account/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "not-used@example.invalid" }),
    });
    expect(unauthenticated.status).toBe(401);
  });
});