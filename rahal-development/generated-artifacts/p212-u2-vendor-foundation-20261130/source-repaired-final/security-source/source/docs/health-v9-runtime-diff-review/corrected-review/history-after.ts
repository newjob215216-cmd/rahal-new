router.get("/motorcycles/:motorcycleId/health/history", async (req, res) => {
  const ownerId = owner(req, res); if (!ownerId) return;
  try {
    // History is a health operation too: reject partial applicability and
    // malformed severe-use context even when no snapshots exist yet.
    const supplied = [req.query.variant, req.query.market, req.query.language].map((value) => value != null);
    if (supplied.some(Boolean) && !supplied.every(Boolean)) {
      throw Object.assign(new Error("Applicability context must include variant, market, and language"), { code: "INVALID_APPLICABILITY_CONTEXT" });
    }
    const severeValue = req.query.severeUseConditions;
    const severeValues: string[] = severeValue == null
      ? []
      : (Array.isArray(severeValue) ? severeValue : String(severeValue).split(","))
        .filter((value): value is string => typeof value === "string");
    if (severeValues.length > 10 || severeValues.some((value) => !/^[a-z][a-z0-9_.:-]{0,63}$/.test(value))) {
      throw Object.assign(new Error("severeUseConditions must contain at most 10 canonical condition keys"), { code: "INVALID_SEVERE_USE_CONTEXT" });
    }
    // Legacy query parameters remain accepted and validated as view inputs.
    // They neither select snapshots nor describe their original calculation.
    // V9 has no persisted configuration tuple; absence must remain absence.
    const motorcycleId = Array.isArray(req.params.motorcycleId)
      ? req.params.motorcycleId[0] : req.params.motorcycleId;
    const { pool } = await import("@workspace/db");
    const history = await readOwnedHealthHistory(pool, motorcycleId, ownerId);
    if (!history) {
      res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" });
      return;
    }
    res.json(history);
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "INVALID_APPLICABILITY_CONTEXT" || error?.code === "INVALID_SEVERE_USE_CONTEXT") {
      res.status(400).json({ error: error.message, code: error.code }); return;
    }
    req.log?.error({ error, ownerId }, "Health history failed"); res.status(503).json({ error: "Health unavailable", code: "HEALTH_UNAVAILABLE" });
  }
});
export default router;