import type { Request, Response, NextFunction } from "express";
import { authenticatedUserId } from "../lib/authenticatedUser";

const protectedFields = new Set([
  "healthScore", "overallScore", "healthSnapshot", "healthSnapshots", "calculationVersion",
  "ownershipEpoch", "ownerId", "installedComponents", "authoritativeHistory",
]);
// Only command properties: prose inside content/notes is untrusted data,
// never executed as a domain command by the conversational service.
export function aiTruthBoundary(req: Request, res: Response, next: NextFunction) {
  if (authenticatedUserId(req) && req.body && typeof req.body === "object" &&
      Object.keys(req.body).some(key => protectedFields.has(key))) {
    req.log?.warn({ category: "PROTECTED_DOMAIN_WRITE_REJECTED" }, "AI command rejected");
    res.status(403).json({ code: "AI_DOMAIN_WRITE_FORBIDDEN", error: "AI endpoints cannot accept authoritative domain values" });
    return;
  }
  next();
}