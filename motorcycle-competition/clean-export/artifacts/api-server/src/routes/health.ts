import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { logSafeError } from "../lib/safeLogging";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

router.get("/readyz", async (req, res) => {
  try {
    const { pool, migrationReady } = await import("@workspace/db");
    await pool.query("select 1");
    if (!await migrationReady(pool)) throw new Error("migration ledger does not match the committed head");
    res.json({ status: "ready" });
  } catch (error) {
    // Readiness responses intentionally do not disclose database names,
    // migration versions, or provider error details.
    logSafeError(req, "readiness_check_failed", error);
    res.status(503).json({ status: "not_ready", code: "NOT_READY" });
  }
});

export default router;
