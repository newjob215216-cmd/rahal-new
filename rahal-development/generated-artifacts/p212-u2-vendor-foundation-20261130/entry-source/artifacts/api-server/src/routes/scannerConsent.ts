import { Router, type IRouter } from "express";
import { z } from "zod";
import { safeParseUntrustedInput } from "../lib/untrustedValidation";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { saveScannerDecision, scannerConsentStatus, SCANNER_DISCLOSURE_VERSION } from "../lib/scannerConsent";

const router: IRouter = Router();
const decision = z.object({
  state: z.enum(["GRANTED", "DENIED", "WITHDRAWN"]),
  version: z.literal(SCANNER_DISCLOSURE_VERSION),
}).strict();

router.route("/account/consents/smart-scanner")
  .all((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    const userId = authenticatedUserId(req);
    if (!userId) { res.status(401).json({ code: "AUTHENTICATION_REQUIRED", error: "Authentication required" }); return; }
    res.locals.scannerUserId = userId;
    next();
  })
  .get(async (_req, res) => {
    try {
      const t = await import("@workspace/db");
      res.json(await scannerConsentStatus(t.db, t, res.locals.scannerUserId));
    } catch {
      res.status(503).json({ code: "SCANNER_CONSENT_UNAVAILABLE", error: "Permission status unavailable" });
    }
  })
  .put(async (req, res) => {
    const parsed = safeParseUntrustedInput(decision, req.body);
    if (!parsed.success) {
      res.status(400).json({ code: "SCANNER_CONSENT_INVALID_DECISION", error: "A current, explicit scanner decision is required" });
      return;
    }
    try {
      const t = await import("@workspace/db");
      res.json(await t.db.transaction((tx) => saveScannerDecision(tx, t, res.locals.scannerUserId, parsed.data.state)));
    } catch {
      res.status(503).json({ code: "SCANNER_CONSENT_UNAVAILABLE", error: "Permission decision was not confirmed" });
    }
  });
export default router;
