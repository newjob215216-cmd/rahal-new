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
import { GarageLockedError } from "../lib/garageAccess";
import { lockExistingHealthOwner } from "../lib/healthPublicationOwner";
import { localHealthBoundary } from "../lib/healthPrototypeBoundary";
import { committedHealthValue, healthDatabase, HealthReadUnavailableError, readHealthAccess, readHealthEpoch } from "../lib/healthProtectedRead";

const router = Router();
const MAX_HISTORY = 500;
const MAX_SNAPSHOTS = 100;
const RECALCULATION_BUCKET_MS = 15 * 60_000;
const RECALCULATION_RATE_WINDOW_MS = 60_000;
const RECALCULATION_RATE_LIMIT = 5;
type ProducedHealth = {
  ownerId: string; motorcycleId: string; ownershipEpoch: string; value: any;
};
// Share computation/persistence only. This private envelope grants no access.
const inFlight = new Map<string, Promise<ProducedHealth | null>>();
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
  // Phase 7 resolves the saved configuration; request view dimensions cannot
  // substitute another configuration. The V9 calculator remains unchanged.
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
  const localBoundary = localHealthBoundary(db);
  const asOf = new Date();
  const loaded = await loadCalculation(db, motorcycleId, ownerId, asOf, request);
  if (!loaded) return null;
  const context = {
    variant: loaded.context.variant, market: loaded.context.market, language: loaded.context.language,
    severeUseConditions: loaded.requestedSevereUseConditions,
  };
  const result = loaded.result;
  const snapshotId = randomUUID();
  // Keep the final access/epoch check and both snapshot paths under the same
  // owner lock, so transfer/deletion cannot commit between check and use.
  const t = await healthDatabase();
  return committedHealthValue(await t.runHealthTransaction(async tx => {
    await lockExistingHealthOwner(tx, ownerId);
    if (localBoundary) await localBoundary.acquire(tx, motorcycleId);
    const access = await readHealthAccess(tx, ownerId, motorcycleId);
    if (!access) return null;
    if (await readHealthEpoch(tx, ownerId, motorcycleId) !== loaded.ownership.id) return null;
    // Compare the existing V9 input identity at the SAME evaluation instant,
    // under the publication lease before either reuse or insertion. Changed
    // material rejects this attempt: never recalculate/retry or rewrite history.
    // This protects cooperating O writers only. A final reread is NOT exclusion
    // of direct SQL, catalog writers or other actors that do not acquire O.
    const fresh = await loadCalculation(tx, motorcycleId, ownerId, asOf, request);
    if (!fresh || fresh.inputFingerprint !== loaded.inputFingerprint) {
      throw new HealthReadUnavailableError("Health inputs changed before publication");
    }
    const bind = (value: any): ProducedHealth => {
      if (!value) throw new HealthReadUnavailableError();
      return { ownerId, motorcycleId, ownershipEpoch: loaded.ownership.id, value };
    };
    if (localBoundary) {
      await localBoundary.publish(tx, {
        ownerId, motorcycleId, epoch: loaded.ownership.id,
        epochStartedAt: loaded.ownership.started_at, snapshotId,
        fingerprint: loaded.inputFingerprint, asOf, authorizationAt: access.authorizationAt, result,
      });
      return bind(await persisted(tx, motorcycleId, loaded.ownership.id, loaded.inputFingerprint, context));
    }
    const existing = await persisted(tx, motorcycleId, loaded.ownership.id, loaded.inputFingerprint, context);
    if (existing) return bind(existing);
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
    return bind(await persisted(tx, motorcycleId, loaded.ownership.id, loaded.inputFingerprint, context));
  }));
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
  const work = prior ?? calculateAndPersistUnshared(db, motorcycleId, ownerId, request);
  if (!prior) inFlight.set(key, work);
  try {
    const produced = await work;
    if (!produced) return null;
    if (produced.ownerId !== ownerId || produced.motorcycleId !== motorcycleId) throw new HealthReadUnavailableError();
    const t = await healthDatabase();
    // Every caller, including the producer's HTTP consumer, gets a fresh A.
    // No private epoch is added to the public DTO or calculation identity.
    return committedHealthValue(await t.runHealthTransaction(async tx => {
      await lockExistingHealthOwner(tx, ownerId);
      if (!await readHealthAccess(tx, ownerId, motorcycleId)) return null;
      if (await readHealthEpoch(tx, ownerId, motorcycleId) !== produced.ownershipEpoch) return null;
      return produced.value;
    }));
  } finally {
    if (!prior && inFlight.get(key) === work) inFlight.delete(key);
  }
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
  // V9 did not persist configuration context. Passport must not invent it.
  return dto(row, categories);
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
  let reservationKey: string | undefined;
  try {
    const key = calculationKey(ownerId, motorcycleId, req);
    if (explicit && !inFlight.has(key) && !rateReservations.has(key)) {
      const retryAfter = explicitRecalculationAllowed(ownerId, motorcycleId);
      if (retryAfter) { res.setHeader("Retry-After", retryAfter); res.status(429).json({ error: "Recalculation rate limit exceeded", code: "HEALTH_RECALCULATION_RATE_LIMITED", retryAfter }); return; }
      rateReservations.add(key);
      reservationKey = key;
    }
    const { db } = await healthDatabase();
    const value = await calculateAndPersist(db, motorcycleId, ownerId, req);
    if (!value) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    res.json(format(value));
  } catch (error: any) {
    if (error?.code === "CONFIGURATION_UNRESOLVED" || error?.code === "CONFIGURATION_UNAVAILABLE") { res.status(409).json({ error: error.message, code: error.code }); return; }
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "INVALID_APPLICABILITY_CONTEXT" || error?.code === "INVALID_SEVERE_USE_CONTEXT" || error?.code === "UNSUPPORTED_SEVERE_USE_CONTEXT") {
      res.status(400).json({ error: error.message, code: error.code }); return;
    }
    req.log?.error({ error, ownerId }, "Health calculation failed"); res.status(503).json({ error: "Health unavailable", code: "HEALTH_UNAVAILABLE" });
  } finally {
    if (reservationKey !== undefined) rateReservations.delete(reservationKey);
  }
}
// Express supplies `next` as the third handler argument. Keep it from being
// mistaken for the optional formatter, which would otherwise forward the
// health object to Express and produce a misleading 200/null response.
router.get("/motorcycles/:motorcycleId/health", (req, res) => { void handleCurrent(req, res); });
router.get("/motorcycles/:motorcycleId/health/categories", async (req, res) => handleCurrent(req, res, (value) => ({ motorcycleId: value.motorcycleId, ...contextFields(value), categories: value.categories })));
router.get("/motorcycles/:motorcycleId/health/explanation", async (req, res) => handleCurrent(req, res, (value) => ({ motorcycleId: value.motorcycleId, ...contextFields(value), overallScore: value.overallScore, overallStatus: value.overallStatus, confidence: value.confidence, evidenceCoverage: value.evidenceCoverage, positiveFactors: value.positiveFactors, negativeFactors: value.negativeFactors, categoriesNeedingAttention: value.categories.filter((c: any) => ["ATTENTION_REQUIRED", "CRITICAL", "INSUFFICIENT_EVIDENCE"].includes(c.status)).map((c: any) => c.id), missingEvidence: value.missingEvidence, warnings: value.warnings })));
router.post("/motorcycles/:motorcycleId/health/recalculate", (req, res) => { void handleCurrent(req, res, (value) => value, true); });
router.get("/motorcycles/:motorcycleId/health/history", async (req, res) => {
  const ownerId = owner(req, res); if (!ownerId) return;
  try {
    await healthDatabase();
    // History is a health operation too: reject partial applicability and
    // malformed severe-use context even when no snapshots exist yet.
    const supplied = [req.query.variant, req.query.market, req.query.language].map((value) => value != null);
    if (supplied.some(Boolean) && !supplied.every(Boolean)) {
      throw Object.assign(new Error("Applicability context must include variant, market, and language"), { code: "INVALID_APPLICABILITY_CONTEXT" });
    }
    const severeValue = req.query.severeUseConditions;
    const severeValues = severeValue == null
      ? []
      : (Array.isArray(severeValue) ? severeValue : String(severeValue).split(","));
    if (severeValues.length > 10 || severeValues.some((value) =>
      typeof value !== "string" || !/^[a-z][a-z0-9_.:-]{0,63}$/.test(value))) {
      throw Object.assign(new Error("severeUseConditions must contain at most 10 canonical condition keys"), { code: "INVALID_SEVERE_USE_CONTEXT" });
    }
    // Legacy query parameters remain accepted and validated as view inputs.
    // They neither select snapshots nor describe their original calculation.
    // V9 has no persisted configuration tuple; absence must remain absence.
    const motorcycleId = Array.isArray(req.params.motorcycleId) ? req.params.motorcycleId[0] : req.params.motorcycleId;
    const t = await healthDatabase();
    const value = committedHealthValue(await t.runHealthTransaction(async tx => {
      await lockExistingHealthOwner(tx, ownerId);
      const access = await readHealthAccess(tx, ownerId, motorcycleId);
      if (!access) return null;
      const epoch = await readHealthEpoch(tx, ownerId, motorcycleId);
      const snapshots = [];
      if (epoch) {
        const rows = (await tx.execute(sql`select * from health_snapshots where motorcycle_id=${motorcycleId} and ownership_epoch=${epoch} order by calculated_at desc, id desc limit ${MAX_SNAPSHOTS}`)).rows;
        for (const row of rows) {
          if (row.motorcycle_id !== motorcycleId || row.ownership_epoch !== epoch) throw new HealthReadUnavailableError();
          const categories = (await tx.execute(sql`select * from health_category_results where snapshot_id=${row.id} order by category_id limit 10`)).rows.map(categoryDto);
          snapshots.push(dto(row, categories));
        }
      }
      // Same operation/A, not delivery-time extension or another calculation T.
      if (!await readHealthAccess(tx, ownerId, motorcycleId, access.authorizationAt)) return null;
      if (await readHealthEpoch(tx, ownerId, motorcycleId) !== epoch) throw new HealthReadUnavailableError();
      return { motorcycleId, snapshots };
    }));
    if (!value) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    res.json(value);
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "INVALID_APPLICABILITY_CONTEXT" || error?.code === "INVALID_SEVERE_USE_CONTEXT") {
      res.status(400).json({ error: error.message, code: error.code }); return;
    }
    req.log?.error({ error, ownerId }, "Health history failed"); res.status(503).json({ error: "Health unavailable", code: "HEALTH_UNAVAILABLE" });
  }
});
export default router;