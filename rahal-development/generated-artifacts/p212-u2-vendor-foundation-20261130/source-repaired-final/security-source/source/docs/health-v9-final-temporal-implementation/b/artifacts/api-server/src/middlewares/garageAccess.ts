import { isHealthRequest } from "../lib/healthRuntime";
import type { NextFunction, Request, Response } from "express";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";

/**
 * All motorcycle-scoped routes pass through this guard.  The individual
 * resource handlers repeat the check inside their write transaction to close
 * the check/use race; this guard prevents read-only routes (history,
 * passport, health, sale, ownership, etc.) from leaking locked data.
 */
export async function garageAccessMiddleware(req: Request, res: Response, next: NextFunction) {
  const match = req.path.match(/^\/motorcycles\/([^/]+)/);
  if (!match) { next(); return; }
  // Health recalculation performs its own owner-lock/access check inside the
  // calculation transaction. Do not serialize concurrent recalculations here:
  // doing so prevents the calculation coalescer from recognizing same-key
  // waiters and makes each waiter consume a rate-limit event.
  if (isHealthRequest(req)) { next(); return; }
  const ownerId = authenticatedUserId(req);
  if (!ownerId) { next(); return; }
  try {
    const t = await import("@workspace/db");
    const blocked = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      try {
        await resolveAccessibleMotorcycle(tx, t, ownerId, match[1]);
        return false;
      } catch (error: any) {
        if (error?.code === "GARAGE_MOTORCYCLE_LOCKED") return true;
        throw error;
      }
    });
    if (blocked) {
      res.status(423).json({ error: "This motorcycle is locked by current garage entitlements", code: "GARAGE_MOTORCYCLE_LOCKED" });
      return;
    }
    next();
  } catch (error) {
    req.log?.error({ error, ownerId }, "Garage access check failed");
    res.status(503).json({ error: "Garage access storage unavailable" });
  }
}
