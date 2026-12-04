import type { RequestHandler } from "express";
import { isDeployedRuntime } from "./deploymentRuntime";

/** Explicit, process-local test capability; never enabled in a deployed runtime. */
export function testFixtureAuthEnabled(): boolean {
  return process.env.NODE_ENV === "test" && !isDeployedRuntime() &&
    Boolean(process.env.PHASE1_TEST_AUTH_SECRET);
}

/** Only replaces external identity middleware, never route authorization. */
export function withIsolatedFixtureAuth(externalAuth: RequestHandler): RequestHandler {
  return (req, res, next) => {
    if (testFixtureAuthEnabled()) next();
    else externalAuth(req, res, next);
  };
}
