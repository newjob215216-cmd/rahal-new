import { Router, type Request, type Response } from "express";
import { createHash, randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { load as loadMaintenance } from "./maintenance";
import { calculateMaintenance, type MaintenanceCompletion } from "../lib/maintenanceEngine";
import {
  calculateHealth, HEALTH_CALCULATION_VERSION, HEALTH_CODE_CATALOG, type EvidenceProvenance, type HealthCategoryId,
  type HealthCalculation, type HealthEvidence,
} from "../lib/healthEngine";
import { GarageLockedError, lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";

const router = Router();
const MAX_HISTORY = 500;
const MAX_SNAPSHOTS = 100;
const RECALCULATION_BUCKET_MS = 15 * 60_000;
const RECALCULATION_RATE_WINDOW_MS = 60_000;
const RECALCULATION_RATE_LIMIT = 5;
const inFlight = new Map<string, Promise<any>>();
// Reserve a rate-limit slot before the first asynchronous database operation
// so concurrent requests share one in-flight calculation.
const rateReservations = new Set<string>();
const explicitRecalculations = new Map<string, number[]>();
const provenance = (value: unknown): EvidenceProvenance => {
  if (value === "document_verified" || value === "DOCUMENT_VERIFIED") return "DOCUMENT_VERIFIED";
  if (value === "workshop_verified" || value === "WORKSHOP_VERIFIED" || value === "verified") return "WORKSHOP_VERIFIED";
  if (value === "SYSTEM_GENERATED") return "SYSTEM_GENERATED";
  if (value === "owner_recorded" || value === "OWNER_REPORTED") return "OWNER_REPORTED";
  return "UNKNOWN";
};
const categoryFor = (text: string): HealthCategoryId | null => {
  const value = text.toLowerCase();
  if (/brake|pad|rotor|disc|caliper/.test(value)) return "brakes";
  if (/tire|tyre|wheel/.test(value)) return "tires";
  if (/chain|sprocket|final.?drive|belt/.test(value)) return "chain_final_drive";
  if (/fluid|oil|coolant|brake fluid|filter/.test(value)) return "fluids";
  if (/battery|electr|fuse|lamp|light|spark/.test(value)) return "electrical_battery";
  if (/suspension|fork|shock|steering/.test(value)) return "suspension";
  if (/engine|motor|drivetrain|transmission|clutch/.test(value)) return "engine_drivetrain";
  return null;
};
function owner(req: Request, res: Response) {
  const id = authenticatedUserId(req);
  if (!id) { res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" }); return null; }
  return id;
}
function fingerprint(value: unknown) { return createHash("sha256").update(JSON.stringify(value)).digest("hex"); }
function array(value: unknown): string[] { return Array.isArray(value) ? value.filter((x): x is string => typeof x === "string").slice(0, 20) : []; }
function boundedArray(value: unknown, max: number): string[] { return array(value).slice(0, max); }
function contextFields(context: { variant: string; market: string; language: string; severeUseConditions: readonly string[] }) {
  return {
    variant: context.variant, market: context.market, language: context.language,
    severeUseConditions: [...context.severeUseConditions],
  };
}
function dto(row: any, categories: any[], context?: { variant: string; market: string; language: string; severeUseConditions: readonly string[] }) {
  // Snapshot/database IDs and all source references remain private. The
  // motorcycle is addressed by the already-authorized route, not by snapshot ID.
  return {
    motorcycleId: row.motorcycle_id, overallScore: row.overall_score == null ? null : Number(row.overall_score),
    overallStatus: row.overall_status, confidence: Number(row.confidence), evidenceCoverage: Number(row.evidence_coverage),
    calculatedAt: row.calculated_at, calculationVersion: row.calculation_version, warnings: boundedArray(row.warnings, 20),
    positiveFactors: boundedArray(row.positive_factors, 10), negativeFactors: boundedArray(row.negative_factors, 10),
    missingEvidence: boundedArray(row.missing_evidence, 20), categories,
    ...(context ? contextFields(context) : {}),
  };
}
function categoryDto(r: any) {
  return {
    id: r.category_id, score: r.score == null ? null : Number(r.score), status: r.status,
    confidence: Number(r.confidence), evidenceCoverage: Number(r.evidence_coverage),
    positiveFactors: boundedArray(r.positive_factors, 10), negativeFactors: boundedArray(r.negative_factors, 10),
    warnings: boundedArray(r.warnings, 20), missingEvidence: boundedArray(r.missing_evidence, 20), evidenceCount: Number(r.evidence_count),
  };
}
function safeFactor(code: string) {
  return (HEALTH_CODE_CATALOG as readonly string[]).includes(code) ? code : "NO_MEANINGFUL_EVIDENCE";
}

async function loadCalculation(db: any, motorcycleId: string, ownerId: string, asOf: Date, request: Request) {
  // Phase 7 is the sole loader and calculator authority. Preserve all three
  // applicability dimensions from the authenticated request so known
  // variant/market/language facts are selected exactly like Phase 7.
  const loaded = await loadMaintenance(ownerId, motorcycleId, request, db);
  if (!loaded) return null;
  const ownership = (await db.execute(sql`
    select id, started_at
    from motorcycle_ownerships
    where motorcycle_id=${motorcycleId} and owner_id=${ownerId} and status='CURRENT'
    limit 1
  `)).rows[0];
  if (!ownership) return null;
  const maintenance = calculateMaintenance({
    context: loaded.context,
    currentMileage: Number(loaded.bike.current_mileage),
    asOf,
    facts: loaded.facts,
    conflicts: loaded.conflicts,
    history: loaded.calculationHistory,
    severeUseConditions: loaded.requestedSevereUseConditions,
  });
  const evidence: HealthEvidence[] = [];
  const add = (item: HealthEvidence) => evidence.push(item);
  for (const item of maintenance.items) {
    if (item.status === "INSUFFICIENT_EVIDENCE" || item.status === "CONFLICTING_EVIDENCE") continue;
    const category = categoryFor(`${item.item.key} ${item.item.label} ${item.serviceGroup ?? ""}`);
    const completed = item.lastCompletion;
    const score = item.status === "OVERDUE" ? 20 : item.status === "DUE" ? 45 : item.status === "APPROACHING" ? 65 : item.status === "COMPLETED" ? 90 : 78;
    // Schedule state is system compliance evidence, not component health.
    add({ id: `maintenance:${item.ruleKey}`, sourceKey: `schedule:${item.ruleKey}`, category: "maintenance", provenance: "SYSTEM_GENERATED", health: score, positive: score >= 65 ? safeFactor(`MAINTENANCE_SCHEDULE_${item.status}`) : undefined, negative: score < 65 ? safeFactor(`MAINTENANCE_SCHEDULE_${item.status}`) : undefined, warning: ["OVERDUE", "DUE", "CONFLICTING_EVIDENCE"].includes(item.status) ? safeFactor(`MAINTENANCE_SCHEDULE_${item.status}`) : undefined });
    // A component gets evidence only from an actual completion, with the
    // completion's exact verification provenance. Upcoming/not-overdue never
    // propagates to physical component health.
    if (category && completed) add({ id: `completion:${item.ruleKey}`, sourceKey: `completion:${item.ruleKey}`, category, provenance: provenance(completed.verification), health: 85, recordedAt: completed.completedAt, recordedMileage: completed.completedMileage, mileageRelevant: true, positive: safeFactor("COMPONENT_SERVICE_RECORDED") });
  }
  const records = (await db.execute(sql`
    select id, completed_mileage, completed_at, verification
    from maintenance_records where motorcycle_id=${motorcycleId}
    order by completed_at desc, id desc limit ${MAX_HISTORY}
  `)).rows;
  for (const record of records) add({ id: `service:${record.id}`, sourceKey: `service:${provenance(record.verification)}`, category: "service_history", provenance: provenance(record.verification), health: 80, recordedAt: record.completed_at, recordedMileage: Number(record.completed_mileage), mileageRelevant: true, positive: safeFactor("SERVICE_HISTORY_RECORDED") });

  // Use the Phase 8 active composition: corrections hide the source event and
  // tombstones are excluded. Only generic, transfer-safe warning codes leave
  // this route. Damage/incident is never inferred to be component damage.
  const history = (await db.execute(sql`
    select event_type
    from motorcycle_history_events h
    where h.motorcycle_id=${motorcycleId} and h.tombstone=false
      and not exists (select 1 from motorcycle_history_events c where c.correction_of=h.id and c.motorcycle_id=h.motorcycle_id)
    order by h.created_at desc, h.id desc limit 200
  `)).rows;
  const warnings: string[] = [];
  let uncertaintyEvents = 0;
  for (const event of history) {
    if (event.event_type === "DAMAGE" || event.event_type === "INCIDENT") {
      warnings.push(`${event.event_type}_REPORTED`);
      uncertaintyEvents += 1;
    }
  }
  if (evidence.length) add({ id: "coverage:available", sourceKey: "coverage-system", category: "evidence_coverage", provenance: "SYSTEM_GENERATED", health: 60, positive: "EVIDENCE_COVERAGE_PRESENT" });
  // Documentation presence is deliberately not physical evidence: document
  // names and private paths are not read or copied into health.
  const snapshotBucket = Math.floor(asOf.getTime() / RECALCULATION_BUCKET_MS) * RECALCULATION_BUCKET_MS;
  const result = calculateHealth({
    asOf, currentMileage: Number(loaded.bike.current_mileage), evidence,
    conflicts: loaded.conflicts.length ? [{ category: "maintenance", description: "APPLICABLE_MAINTENANCE_EVIDENCE_CONFLICT" }] : [],
    warnings: loaded.conflicts.length ? [...warnings, "CONFLICTING_EVIDENCE"] : warnings, uncertaintyEvents,
  });
  const inputFingerprint = fingerprint({
    motorcycle: { revision: loaded.bike.revision, currentMileage: loaded.bike.current_mileage },
    ownership: { epoch: ownership.id, startedAt: ownership.started_at },
    // `asOf` is intentionally excluded: the authoritative calculation is
    // immutable within the 15-minute bucket, while maintenance includes its
    // volatile evaluation timestamp for display.
    maintenance: { ...maintenance, asOf: undefined },
    safeEvidence: evidence.map(({ id, sourceKey, category, provenance, health, recordedAt, recordedMileage }) => ({ id, sourceKey, category, provenance, health, recordedAt, recordedMileage })),
    safeHistory: history.map((e: any) => e.event_type),
    calculationVersion: HEALTH_CALCULATION_VERSION,
    utcTimeBucket: new Date(snapshotBucket).toISOString(),
  });
  return {
    bike: loaded.bike, ownership, context: loaded.context,
    requestedSevereUseConditions: loaded.requestedSevereUseConditions,
    result, inputFingerprint,
  };
}
async function persisted(db: any, motorcycleId: string, ownershipEpoch: string, inputFingerprint: string, context: { variant: string; market: string; language: string; severeUseConditions: readonly string[] }) {
  const row = (await db.execute(sql`select * from health_snapshots where motorcycle_id=${motorcycleId} and ownership_epoch=${ownershipEpoch} and calculation_version=${HEALTH_CALCULATION_VERSION} and input_fingerprint=${inputFingerprint} limit 1`)).rows[0];
  if (!row) return null;
  const categories = (await db.execute(sql`select * from health_category_results where snapshot_id=${row.id} order by category_id limit 10`)).rows.map(categoryDto);
  return dto(row, categories, context);
}
async function calculateAndPersistUnshared(db: any, motorcycleId: string, ownerId: string, request: Request) {
  const loaded = await loadCalculation(db, motorcycleId, ownerId, new Date(), request);
  if (!loaded) return null;
  // Recheck access before consulting an existing snapshot. This keeps the
  // recalculation route fail-closed even when a prior snapshot exists, while
  // allowing concurrent same-key callers to coalesce before this work.
  const accessTables = await import("@workspace/db");
  await db.transaction(async (tx: any) => {
    await lockGarageOwner(tx, accessTables, ownerId);
    await resolveAccessibleMotorcycle(tx, accessTables, ownerId, motorcycleId);
  });
  const context = {
    variant: loaded.context.variant, market: loaded.context.market, language: loaded.context.language,
    severeUseConditions: loaded.requestedSevereUseConditions,
  };
  const existing = await persisted(db, motorcycleId, loaded.ownership.id, loaded.inputFingerprint, context);
  if (existing) return existing;
  const result = loaded.result;
  const snapshotId = randomUUID();
  await db.transaction(async (tx: any) => {
    const t = await import("@workspace/db");
    await lockGarageOwner(tx, t, ownerId);
    await resolveAccessibleMotorcycle(tx, t, ownerId, motorcycleId);
    const inserted = (await tx.execute(sql`
       insert into health_snapshots (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,calculated_at,overall_score,overall_status,evidence_coverage,confidence,warnings,positive_factors,negative_factors,missing_evidence,source_references)
       values (${snapshotId},${motorcycleId},${loaded.ownership.id},${loaded.ownership.started_at},${HEALTH_CALCULATION_VERSION},${loaded.inputFingerprint},${result.calculatedAt},${result.overallScore},${result.overallStatus},${result.evidenceCoverage},${result.confidence},${JSON.stringify(result.warnings.slice(0, 20))},${JSON.stringify(result.positiveFactors.slice(0, 10))},${JSON.stringify(result.negativeFactors.slice(0, 10))},${JSON.stringify(result.missingEvidence.slice(0, 20))},${JSON.stringify(["PHASE7_MAINTENANCE","PHASE8_HISTORY"])})
      on conflict (motorcycle_id,calculation_version,input_fingerprint) do nothing returning *
    `)).rows[0];
    const winner = inserted ?? (await tx.execute(sql`select * from health_snapshots where motorcycle_id=${motorcycleId} and calculation_version=${HEALTH_CALCULATION_VERSION} and input_fingerprint=${loaded.inputFingerprint} limit 1`)).rows[0];
    if (inserted) for (const category of result.categories) await tx.execute(sql`
      insert into health_category_results (id,snapshot_id,category_id,score,status,confidence,evidence_coverage,positive_factors,negative_factors,warnings,missing_evidence,evidence_count)
      values (${randomUUID()},${winner.id},${category.id},${category.score},${category.status},${category.confidence},${category.evidenceCoverage},${JSON.stringify(category.positiveFactors.slice(0, 10))},${JSON.stringify(category.negativeFactors.slice(0, 10))},${JSON.stringify(category.warnings.slice(0, 20))},${JSON.stringify(category.missingEvidence.slice(0, 20))},${category.evidenceCount})
    `);
  });
  return persisted(db, motorcycleId, loaded.ownership.id, loaded.inputFingerprint, context);
}
function calculationKey(ownerId: string, motorcycleId: string, request: Request) {
  const dimension = (value: unknown) => Array.isArray(value) ? value.map(String).sort() : typeof value === "string" ? value : null;
  return `${ownerId}:${motorcycleId}:${JSON.stringify({
    variant: dimension(request.query.variant), market: dimension(request.query.market),
    language: dimension(request.query.language), severeUseConditions: dimension(request.query.severeUseConditions),
  })}`;
}
export async function calculateAndPersist(db: any, motorcycleId: string, ownerId: string, request: Request) {
  const key = calculationKey(ownerId, motorcycleId, request);
  const prior = inFlight.get(key);
  if (prior) return prior;
  const work = calculateAndPersistUnshared(db, motorcycleId, ownerId, request);
  inFlight.set(key, work);
  try { return await work; } finally { if (inFlight.get(key) === work) inFlight.delete(key); }
}

/**
 * Read-only Passport health adapter. Passport may present an already-created
 * Phase 9 snapshot, but must never trigger a calculation or write a snapshot.
 * The ownership epoch join is the transfer boundary: old-owner snapshots are
 * retained for audit history but cannot appear in the current Passport.
 */
export async function loadCurrentPersistedHealthForPassport(db: any, motorcycleId: string, ownerId: string) {
  const ownership = (await db.execute(sql`
    select id
    from motorcycle_ownerships
    where motorcycle_id=${motorcycleId} and owner_id=${ownerId} and status='CURRENT'
    limit 1
  `)).rows[0];
  if (!ownership) return null;
  const row = (await db.execute(sql`
    select *
    from health_snapshots
    where motorcycle_id=${motorcycleId} and ownership_epoch=${ownership.id}
    order by calculated_at desc, id desc
    limit 1
  `)).rows[0];
  if (!row) return null;
  const categories = (await db.execute(sql`
    select * from health_category_results
    where snapshot_id=${row.id}
    order by category_id
    limit 10
  `)).rows.map(categoryDto);
  return dto(row, categories, {
    variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN", severeUseConditions: [],
  });
}
function explicitRecalculationAllowed(ownerId: string, motorcycleId: string) {
  const key = `${ownerId}:${motorcycleId}`;
  const now = Date.now();
  const recent = (explicitRecalculations.get(key) ?? []).filter((at) => now - at < RECALCULATION_RATE_WINDOW_MS);
  if (recent.length >= RECALCULATION_RATE_LIMIT) {
    explicitRecalculations.set(key, recent);
    return Math.max(1, Math.ceil((recent[0] + RECALCULATION_RATE_WINDOW_MS - now) / 1000));
  }
  recent.push(now);
  explicitRecalculations.set(key, recent);
  return 0;
}
async function handleCurrent(req: Request, res: Response, format: (value: any) => unknown = (value) => value, explicit = false) {
  const ownerId = owner(req, res); if (!ownerId) return;
  const motorcycleId = Array.isArray(req.params.motorcycleId) ? req.params.motorcycleId[0] : req.params.motorcycleId;
  const key = calculationKey(ownerId, motorcycleId, req);
  let reservation = false;
  if (explicit && !inFlight.has(key) && !rateReservations.has(key)) {
    const retryAfter = explicitRecalculationAllowed(ownerId, motorcycleId);
    if (retryAfter) { res.setHeader("Retry-After", retryAfter); res.status(429).json({ error: "Recalculation rate limit exceeded", code: "HEALTH_RECALCULATION_RATE_LIMITED", retryAfter }); return; }
    rateReservations.add(key);
    reservation = true;
  }
  try {
    const { db } = await import("@workspace/db");
    const value = await calculateAndPersist(db, motorcycleId, ownerId, req);
    if (!value) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    res.json(format(value));
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "INVALID_APPLICABILITY_CONTEXT" || error?.code === "INVALID_SEVERE_USE_CONTEXT" || error?.code === "UNSUPPORTED_SEVERE_USE_CONTEXT") {
      res.status(400).json({ error: error.message, code: error.code }); return;
    }
    req.log?.error({ error, ownerId }, "Health calculation failed"); res.status(503).json({ error: "Health unavailable", code: "HEALTH_UNAVAILABLE" });
  } finally {
    if (reservation) rateReservations.delete(key);
  }
}
// Express supplies `next` as the third handler argument. Keep it from being
// mistaken for the optional formatter, which would otherwise forward the
// health object to Express and produce a misleading 200/null response.
router.get("/motorcycles/:motorcycleId/health", (req, res) => { void handleCurrent(req, res); });
router.get("/motorcycles/:motorcycleId/health/categories", async (req, res) => handleCurrent(req, res, (value) => ({ motorcycleId: req.params.motorcycleId, ...contextFields(value), categories: value.categories })));
router.get("/motorcycles/:motorcycleId/health/explanation", async (req, res) => handleCurrent(req, res, (value) => ({ motorcycleId: req.params.motorcycleId, ...contextFields(value), overallScore: value.overallScore, overallStatus: value.overallStatus, confidence: value.confidence, evidenceCoverage: value.evidenceCoverage, positiveFactors: value.positiveFactors, negativeFactors: value.negativeFactors, categoriesNeedingAttention: value.categories.filter((c: any) => ["ATTENTION_REQUIRED", "CRITICAL", "INSUFFICIENT_EVIDENCE"].includes(c.status)).map((c: any) => c.id), missingEvidence: value.missingEvidence, warnings: value.warnings })));
router.post("/motorcycles/:motorcycleId/health/recalculate", (req, res) => { void handleCurrent(req, res, (value) => value, true); });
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
    const context = {
      variant: typeof req.query.variant === "string" && req.query.variant.trim() ? req.query.variant.trim().slice(0, 160) : "UNKNOWN",
      market: typeof req.query.market === "string" && req.query.market.trim() ? req.query.market.trim().slice(0, 160) : "UNKNOWN",
      language: typeof req.query.language === "string" && req.query.language.trim() ? req.query.language.trim().slice(0, 160) : "UNKNOWN",
      severeUseConditions: [...new Set(severeValues)].sort(),
    };
    const motorcycleId = Array.isArray(req.params.motorcycleId) ? req.params.motorcycleId[0] : req.params.motorcycleId;
    const t = await import("@workspace/db");
    await db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      await resolveAccessibleMotorcycle(tx, t, ownerId, motorcycleId);
    });
    const bike = (await db.execute(sql`select id from motorcycles where id=${motorcycleId} and owner_id=${ownerId} and deleted_at is null limit 1`)).rows[0];
    if (!bike) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    const ownership = (await db.execute(sql`select id from motorcycle_ownerships where motorcycle_id=${bike.id} and owner_id=${ownerId} and status='CURRENT' limit 1`)).rows[0];
    if (!ownership) { res.json({ motorcycleId: bike.id, ...contextFields(context), snapshots: [] }); return; }
    const rows = (await db.execute(sql`select * from health_snapshots where motorcycle_id=${bike.id} and ownership_epoch=${ownership.id} order by calculated_at desc, id desc limit ${MAX_SNAPSHOTS}`)).rows;
    const snapshots = [];
    for (const row of rows) {
      const categories = (await db.execute(sql`select * from health_category_results where snapshot_id=${row.id} order by category_id limit 10`)).rows.map(categoryDto);
      snapshots.push(dto(row, categories, context));
    }
    res.json({ motorcycleId: bike.id, ...contextFields(context), snapshots });
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "INVALID_APPLICABILITY_CONTEXT" || error?.code === "INVALID_SEVERE_USE_CONTEXT") {
      res.status(400).json({ error: error.message, code: error.code }); return;
    }
    req.log?.error({ error, ownerId }, "Health history failed"); res.status(503).json({ error: "Health unavailable", code: "HEALTH_UNAVAILABLE" });
  }
});
export default router;