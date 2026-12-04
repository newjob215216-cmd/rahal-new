router.get("/motorcycles/:motorcycleId/health/history", async (req, res) => {
  const ownerId = owner(req, res); if (!ownerId) return;
  try {
    const { db } = await import("@workspace/db");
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
    const motorcycleId = Array.isArray(req.params.motorcycleId) ? req.params.motorcycleId[0] : req.params.motorcycleId;
    const t = await import("@workspace/db");
    await db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      await resolveAccessibleMotorcycle(tx, t, ownerId, motorcycleId);
    });
    const bike = (await db.execute(sql`select id from motorcycles where id=${motorcycleId} and owner_id=${ownerId} and deleted_at is null limit 1`)).rows[0];
    if (!bike) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    const ownership = (await db.execute(sql`select id from motorcycle_ownerships where motorcycle_id=${bike.id} and owner_id=${ownerId} and status='CURRENT' limit 1`)).rows[0];
    if (!ownership) { res.json({ motorcycleId: bike.id, snapshots: [] }); return; }
    const rows = (await db.execute(sql`select * from health_snapshots where motorcycle_id=${bike.id} and ownership_epoch=${ownership.id} order by calculated_at desc, id desc limit ${MAX_SNAPSHOTS}`)).rows;
    const snapshots = [];
    for (const row of rows) {
      const categories = (await db.execute(sql`select * from health_category_results where snapshot_id=${row.id} order by category_id limit 10`)).rows.map(categoryDto);
      snapshots.push(dto(row, categories));
    }
    res.json({ motorcycleId: bike.id, snapshots });
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "INVALID_APPLICABILITY_CONTEXT" || error?.code === "INVALID_SEVERE_USE_CONTEXT") {
      res.status(400).json({ error: error.message, code: error.code }); return;
    }
    req.log?.error({ error, ownerId }, "Health history failed"); res.status(503).json({ error: "Health unavailable", code: "HEALTH_UNAVAILABLE" });
  }
});
export default router;