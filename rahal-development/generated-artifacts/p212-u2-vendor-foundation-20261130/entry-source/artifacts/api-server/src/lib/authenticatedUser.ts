import { getAuth } from "@clerk/express";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request } from "express";
import { DEVELOPMENT_MOCK_USER_ID, isDevelopmentMockRequest } from "./developmentMockAuth";
import { testFixtureAuthEnabled } from "./testFixtureAuth";

/**
 * Production identity always comes from Clerk. Integration tests may use a
 * signed identity only in NODE_ENV=test, so route authorization stays enabled
 * without requiring external Clerk network calls.
 */
export function authenticatedUserId(req: Request): string | null {
  if (isDevelopmentMockRequest(req)) return DEVELOPMENT_MOCK_USER_ID;
  const secret = process.env.PHASE1_TEST_AUTH_SECRET;
  if (testFixtureAuthEnabled() && secret) {
    const userId = req.header("x-phase1-test-user");
    const signature = req.header("x-phase1-test-signature");
    if (!userId || !signature || !/^[0-9a-f]{64}$/.test(signature)) return null;
    const expected = createHmac("sha256", secret).update(userId).digest("hex");
    return signature.length === expected.length &&
      timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
      ? userId
      : null;
  }
  return getAuth(req).userId;
}