import { Router, type IRouter } from "express";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { acceptDeletion, deletionStatus, resumeDeletion, DELETION_CONFIRMATION, DELETION_DISCLOSURE_VERSION } from "../lib/accountDeletion";
import { deletionIdentity } from "../lib/accountDeletionIdentity";

const router: IRouter = Router();
router.get("/account/deletion", async (req, res) => {
  const userId = authenticatedUserId(req);
  if (!userId) { res.status(401).json({ code: "AUTHENTICATION_REQUIRED" }); return; }
  try {
    const t = await import("@workspace/db");
    res.json({ request: await deletionStatus(t.db, userId) });
  } catch {
    res.status(503).json({ code: "DELETION_STATUS_UNAVAILABLE" });
  }
});
router.post("/account/deletion", async (req, res) => {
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
    await acceptDeletion(t, userId);
    accepted = true;
    res.status(202).json({ accepted: true, statusAvailable: true, request: await resumeDeletion(t, userId) });
  } catch {
    // No raw DB/provider exception, user profile or private path in logs/errors.
    if (accepted) {
      res.status(202).json({ accepted: true, statusAvailable: false, request: null,
        code: "DELETION_STATUS_UNAVAILABLE" });
    } else {
      // Includes lost COMMIT acknowledgement. Neither success nor rollback is
      // asserted: use GET/retry to establish the durable request identity.
      res.status(503).json({ code: "DELETION_REQUEST_UNAVAILABLE", acceptance: "UNCONFIRMED" });
    }
  }
});
export default router;
