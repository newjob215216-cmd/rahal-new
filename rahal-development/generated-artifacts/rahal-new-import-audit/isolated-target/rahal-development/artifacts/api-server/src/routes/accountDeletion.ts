import { Router, type IRouter } from "express";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { acceptDeletion, cancelDeletion, deletionPurchaseChannels, deletionStatus, DELETION_CONFIRMATION, DELETION_DISCLOSURE_VERSION } from "../lib/accountDeletion";
import { deletionIdentity } from "../lib/accountDeletionIdentity";
import { revokeDeletionSessions } from "../lib/accountDeletionWorker";
import { readPersonalExport } from "../lib/accountDeletionExport";

const router: IRouter = Router();
router.get("/account/deletion", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const userId = authenticatedUserId(req);
  if (!userId) { res.status(401).json({ code: "AUTHENTICATION_REQUIRED" }); return; }
  try {
    const t = await import("@workspace/db");
    const [request, purchaseChannels] = await Promise.all([
      deletionStatus(t.db, userId), deletionPurchaseChannels(t.db, userId),
    ]);
    res.json({ request, purchaseChannels });
  } catch {
    res.status(503).json({ code: "DELETION_STATUS_UNAVAILABLE" });
  }
});
router.post("/account/deletion", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const userId = authenticatedUserId(req);
  if (!userId) { res.status(401).json({ code: "AUTHENTICATION_REQUIRED" }); return; }
  if (req.body?.confirmation !== DELETION_CONFIRMATION ||
    req.body?.disclosureVersion !== DELETION_DISCLOSURE_VERSION) {
    res.status(400).json({ code: "FINAL_CONFIRMATION_REQUIRED" }); return;
  }
  let accepted = false;
  try {
    if (!deletionIdentity.verify(req)) {
      res.status(403).json({ code: "RECENT_SIGN_IN_REQUIRED" }); return;
    }
    const t = await import("@workspace/db");
    const attemptId = await acceptDeletion(t, userId);
    accepted = true;
    if (attemptId) await revokeDeletionSessions(t, userId);
    const request = await deletionStatus(t.db, userId);
    if (request) res.status(202).json({ accepted: true, statusAvailable: true, request });
    else res.status(202).json({ accepted: true, statusAvailable: false, request: null, code: "DELETION_STATUS_UNAVAILABLE" });
  } catch (error) {
    // No raw DB/provider exception, user profile or private path in logs/errors.
    if (accepted) {
      res.status(202).json({ accepted: true, statusAvailable: false, request: null,
        code: "DELETION_STATUS_UNAVAILABLE" });
    } else if ((error as { status?: number }).status === 429) {
      res.set("Retry-After", "60").status(429).json({ code: "DELETION_REQUEST_RATE_LIMITED" });
    } else {
      // Includes lost COMMIT acknowledgement. Neither success nor rollback is
      // asserted: use GET/retry to establish the durable request identity.
      res.status(503).json({ code: "DELETION_REQUEST_UNAVAILABLE", acceptance: "UNCONFIRMED" });
    }
  }
});

router.post("/account/deletion/cancel", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const userId = authenticatedUserId(req);
  if (!userId) { res.status(401).json({ code: "AUTHENTICATION_REQUIRED" }); return; }
  if (typeof req.body?.requestId !== "string" || !/^[a-f\d-]{36}$/.test(req.body.requestId)) {
    res.status(400).json({ code: "DELETION_REQUEST_ID_REQUIRED" }); return;
  }
  try {
    const t = await import("@workspace/db");
    const current = await deletionStatus(t.db, userId);
    if (!current?.canCancel || current.id !== req.body.requestId) {
      res.status(409).json({ code: "DELETION_NOT_CANCELABLE" }); return;
    }
    if (!await deletionIdentity.verifyRecovery(req, userId, new Date(current.created_at))) {
      res.status(403).json({ code: "RECOVERY_SIGN_IN_REQUIRED" }); return;
    }
    if (!await cancelDeletion(t, userId, current.id)) {
      res.status(409).json({ code: "DELETION_NOT_CANCELABLE" }); return;
    }
    res.json({ lifecycleState: "ACTIVE" });
  } catch {
    res.status(503).json({ code: "DELETION_CANCELLATION_UNCONFIRMED" });
  }
});

router.get("/account/deletion/export", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const userId = authenticatedUserId(req);
  if (!userId) { res.status(401).json({ code: "AUTHENTICATION_REQUIRED" }); return; }
  const cursor = req.query.after;
  if (cursor !== undefined && (typeof cursor !== "string" || cursor.length > 256 || !cursor)) {
    res.status(400).json({ code: "INVALID_EXPORT_CURSOR" }); return;
  }
  try {
    if (!deletionIdentity.verify(req)) {
      res.status(403).json({ code: "RECENT_SIGN_IN_REQUIRED" }); return;
    }
    const t = await import("@workspace/db");
    const current = await deletionStatus(t.db, userId);
    if (current && !current.canCancel) {
      res.status(409).json({ code: "PERSONAL_EXPORT_UNAVAILABLE" }); return;
    }
    if (current && !await deletionIdentity.verifyRecovery(req, userId, new Date(current.created_at))) {
      res.status(403).json({ code: "RECOVERY_SIGN_IN_REQUIRED" }); return;
    }
    // Do not export against a stale snapshot if the attempt was canceled,
    // replaced or passed the deadline during the identity check.
    const page = await readPersonalExport(t, userId, cursor ?? null, current?.id ?? null);
    if (!page) { res.status(409).json({ code: "PERSONAL_EXPORT_UNAVAILABLE" }); return; }
    res.json(page);
  } catch {
    res.status(503).json({ code: "PERSONAL_EXPORT_UNAVAILABLE" });
  }
});
export default router;
