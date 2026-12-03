import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import type { Request, Response, NextFunction } from "express";

vi.mock("@clerk/express", () => ({ getAuth: vi.fn(() => ({ userId: null })) }));
import { getAuth } from "@clerk/express";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { testFixtureAuthEnabled, withIsolatedFixtureAuth } from "../lib/testFixtureAuth";

const keys = ["NODE_ENV", "PHASE1_TEST_AUTH_SECRET", "RAHAL_DEPLOYMENT", "REPLIT_DEPLOYMENT"] as const;
const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
const secret = "isolated-test-only-fixture-key";
const signature = createHmac("sha256", secret).update("fixture-user").digest("hex");
const request = (sig = signature) => ({
  header: (name: string) => ({ "x-phase1-test-user": "fixture-user", "x-phase1-test-signature": sig })[name],
}) as Request;
function runtime(mode: string) {
  process.env.NODE_ENV = mode;
  process.env.PHASE1_TEST_AUTH_SECRET = secret;
  delete process.env.RAHAL_DEPLOYMENT;
  delete process.env.REPLIT_DEPLOYMENT;
}
afterEach(() => {
  for (const key of keys) {
    if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key];
  }
  vi.mocked(getAuth).mockReset().mockReturnValue({ userId: null } as ReturnType<typeof getAuth>);
});

describe("isolated fixture authentication and external-auth composition", () => {
  it("retains signed fixture verification and skips only external identity middleware", () => {
    runtime("test");
    const external = vi.fn(), next = vi.fn();
    withIsolatedFixtureAuth(external)(request(), {} as Response, next);
    expect(external).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledOnce();
    expect(authenticatedUserId(request())).toBe("fixture-user");
    expect(authenticatedUserId(request("0".repeat(64)))).toBeNull();
    expect(authenticatedUserId(request("é".repeat(64)))).toBeNull();
    expect(authenticatedUserId({ header: () => undefined } as unknown as Request)).toBeNull();
  });
  for (const mode of ["production", "development"]) {
    it(`rejects fixture credentials and invokes external auth in ${mode}`, () => {
      runtime(mode);
      const external = vi.fn(), next = vi.fn();
      withIsolatedFixtureAuth(external)(request(), {} as Response, next);
      expect(testFixtureAuthEnabled()).toBe(false);
      expect(external).toHaveBeenCalledOnce();
      expect(next).not.toHaveBeenCalled();
      expect(authenticatedUserId(request())).toBeNull();
      expect(getAuth).toHaveBeenCalled();
    });
  }
  for (const flag of ["RAHAL_DEPLOYMENT", "REPLIT_DEPLOYMENT"]) {
    it(`refuses test identity in a deployed process (${flag})`, () => {
      runtime("test"); process.env[flag] = "1";
      expect(testFixtureAuthEnabled()).toBe(false);
      expect(authenticatedUserId(request())).toBeNull();
    });
  }
  it("does not enable fixture auth without its process-local secret", () => {
    runtime("test"); delete process.env.PHASE1_TEST_AUTH_SECRET;
    expect(testFixtureAuthEnabled()).toBe(false);
    expect(authenticatedUserId(request())).toBeNull();
  });
  it("preserves production Clerk identity and rejection decisions", () => {
    runtime("production");
    vi.mocked(getAuth).mockReturnValue({ userId: "external-verified-user" } as ReturnType<typeof getAuth>);
    expect(authenticatedUserId(request())).toBe("external-verified-user");
    const denial = new Error("external authentication denied");
    const next = vi.fn();
    withIsolatedFixtureAuth((_req, _res, cb) => cb(denial))(request(), {} as Response, next as NextFunction);
    expect(next).toHaveBeenCalledWith(denial);
  });
});
