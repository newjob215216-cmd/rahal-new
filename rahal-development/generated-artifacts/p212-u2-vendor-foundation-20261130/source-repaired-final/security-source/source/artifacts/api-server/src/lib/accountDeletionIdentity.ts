import { clerkClient, getAuth } from "@clerk/express";
import type { Request } from "express";

// Clerk's verified first-factor age (minutes), never client-submitted time.
export function freshDeletionSession(auth: { sessionId?: string | null; sessionClaims?: unknown }) {
  const claims = auth.sessionClaims as { fva?: unknown; act?: unknown } | undefined;
  const age = claims?.fva;
  return Boolean(!claims?.act && typeof auth.sessionId === "string" && auth.sessionId.length && Array.isArray(age) && age.length === 2 &&
    typeof age[0] === "number" && Number.isFinite(age[0]) && age[0] >= 0 && age[0] <= 10 &&
    typeof age[1] === "number" && Number.isFinite(age[1]) && age[1] >= -1);
}
function verifiedDeletionAuth(req: Request) {
  try {
    const auth = getAuth(req);
    return freshDeletionSession(auth) ? auth : null;
  } catch {
    // Some non-Clerk request contexts can authenticate for ordinary fixture
    // routes. Missing Clerk middleware evidence never supplies fresh identity.
    return null;
  }
}

export const deletionIdentity = {
  verify(req: Request) { return verifiedDeletionAuth(req) !== null; },

  async verifyRecovery(req: Request, userId: string, requestedAt: Date) {
    const auth = verifiedDeletionAuth(req);
    if (auth?.userId !== userId || !auth.sessionId) return false;
    const session = await clerkClient.sessions.getSession(auth.sessionId);
    // A refreshed JWT from a session created before the request is not a
    // recovery sign-in. Check the provider's session rather than token iat.
    return session.userId === userId && session.status === "active" && !session.actor &&
      session.createdAt > requestedAt.getTime();
  },

  async revokeBefore(userId: string, cutoff: Date) {
    // Enumerate before selectively revoking. Mutating the list while paging
    // by offset would skip some pre-request sessions. A bounded snapshot is
    // deliberately not a receipt when the provider inventory is incomplete.
    const revoke = await collectPreRequestSessions(userId, cutoff);
    for (const id of revoke) await clerkClient.sessions.revokeSession(id);
    // New recovery sessions are intentionally not revoked by this lifecycle.
    if ((await collectPreRequestSessions(userId, cutoff)).length) {
      throw new Error("SESSION_REVOCATION_UNVERIFIED");
    }
  },
};

async function collectPreRequestSessions(userId: string, cutoff: Date) {
  const ids = new Set<string>();
  const revoke: string[] = [];
  let total: number | undefined;
  for (let offset = 0; offset < Math.max(1, total ?? 1); offset += 100) {
    const page = await clerkClient.sessions.getSessionList({ userId, status: "active", limit: 100, offset });
    total ??= page.totalCount;
    if (!Number.isSafeInteger(total) || total < 0 || total > 1_000 ||
        page.totalCount !== total || page.data.length !== Math.min(100, total - offset)) {
      throw new Error("SESSION_INVENTORY_INCOMPLETE");
    }
    for (const s of page.data) {
      if (ids.has(s.id) || s.userId !== userId || s.status !== "active" || !Number.isFinite(s.createdAt)) {
        throw new Error("SESSION_SCOPE_UNVERIFIED");
      }
      ids.add(s.id);
      if (s.createdAt <= cutoff.getTime()) revoke.push(s.id);
    }
  }
  return revoke;
}
