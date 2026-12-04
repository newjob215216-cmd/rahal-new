import { getAuth } from "@clerk/express";
import type { Request } from "express";

// Clerk's verified first-factor age (minutes), never client-submitted time.
export function freshDeletionSession(auth: { sessionId?: string | null; sessionClaims?: unknown }) {
  const age = (auth.sessionClaims as { fva?: unknown } | undefined)?.fva;
  return Boolean(typeof auth.sessionId === "string" && auth.sessionId.length && Array.isArray(age) && age.length === 2 &&
    typeof age[0] === "number" && Number.isFinite(age[0]) && age[0] >= 0 && age[0] <= 10 &&
    typeof age[1] === "number" && Number.isFinite(age[1]) && age[1] >= -1);
}
export const deletionIdentity = {
  verify(req: Request) { return freshDeletionSession(getAuth(req)); },
};
