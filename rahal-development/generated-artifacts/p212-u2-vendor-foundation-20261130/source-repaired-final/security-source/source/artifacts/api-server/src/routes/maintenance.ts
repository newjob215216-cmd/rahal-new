import { evidenceAuthority, hasForbiddenEvidenceAuthorityInput, withEvidenceAuthority } from "../lib/evidenceAuthority";
import { healthEligibilityForResponse } from "../lib/healthEligibility";
import { rejectOdometerAuthorityInput } from "../lib/odometerAuthority";
import { Router, type Request, type Response } from "express";
import { and, eq, isNull } from "drizzle-orm";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { calculateMaintenance, orderMaintenanceItems, type MaintenanceApplicability, type MaintenanceCompletion, type MaintenanceFact } from "../lib/maintenanceEngine";
import { recordAuditEvent, recordSyncChange, requestHash } from "../lib/syncPrimitives";
import { GarageLockedError, lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";
import { assertMaintenanceEvidence, assertMonotonicMaintenanceMileage, insertAuthoritativeMaintenanceRecord } from "../lib/maintenanceCommand";

const router = Router();
const MAX_HISTORY = 500;
const MAX_FACTS = 200;
const MAX_TEXT = 2000;
const MAX_SEVERE_CONDITIONS = 10;
const severeConditionPattern = /^[a-z][a-z0-9_.:-]{0,63}$/;

function identity(req: Request, res: Response) {
  const ownerId = authenticatedUserId(req);
  if (!ownerId) { res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" }); return null; }
  return ownerId;
}
function dimension(value: unknown) { return typeof value === "string" && value.trim() ? value.trim().slice(0, 160) : "UNKNOWN"; }
function severeConditions(value: unknown): string[] {
  if (value == null) return [];
  const values = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : null;
  if (!values || values.length > MAX_SEVERE_CONDITIONS || values.some((part) => typeof part !== "string" || !severeConditionPattern.test(part))) {
    throw Object.assign(new Error("severeUseConditions must contain at most 10 canonical condition keys"), { code: "INVALID_SEVERE_USE_CONTEXT" });
  }
  return [...new Set(values)].sort();
}
function ensureSupportedSevereConditions(loaded: any, requested: readonly string[], asOf = new Date()): void {
  if (!requested.length) return;
  const baseline = calculateMaintenance({
    context: loaded.context, currentMileage: Number(loaded.bike.current_mileage),
    asOf, facts: loaded.facts, conflicts: loaded.conflicts, history: loaded.calculationHistory,
  });
  const supported = new Set(baseline.items.flatMap((item: any) => item.supportedSevereUseConditions));
  const unsupported = requested.filter((condition) => !supported.has(condition));
  if (unsupported.length) {
    throw Object.assign(new Error(`Unsupported severe-use condition(s): ${unsupported.join(", ")}`), { code: "UNSUPPORTED_SEVERE_USE_CONTEXT" });
  }
}
function applicability(row: any): MaintenanceApplicability {
  return {
    manufacturer: String(row.manufacturer), model: String(row.model), modelYear: Number(row.model_year),
    engineSize: dimension(row.engine_size), variant: dimension(row.variant),
    market: dimension(row.market), language: dimension(row.language),
  };
}
function contextFromBody(body: any) {
  const context = body?.applicability;
  if (!context || typeof context !== "object") return {};
  return { variant: dimension(context.variant), market: dimension(context.market), language: dimension(context.language) };
}
export async function load(ownerId: string, motorcycleId: string, req: Request, database: any, readModel = false) {
  const requestedSevereUseConditions = severeConditions(req.query.severeUseConditions);
  const supplied = [req.query.variant, req.query.market, req.query.language].map((value) => value != null);
  if (supplied.some(Boolean) && !supplied.every(Boolean)) throw Object.assign(new Error("Applicability context must include variant, market, and language"), { code: "INVALID_APPLICABILITY_CONTEXT" });
  // The HTTP read model can load saved identity with its owner-scoped lookup.
  // Leave the existing Health/publication and transaction callers' SQL intact.
  const bike = (await database.execute(readModel ? sql`
    select m.id, m.configuration_id, m.manufacturer, m.model, m.model_year, m.engine_size,
           m.current_mileage, m.created_at, m.revision, row_to_json(c) as saved_configuration
    from motorcycles m
    left join lateral (
      select manufacturer, model, model_year, engine_size, variant, market, language
      from motorcycle_configurations where id = m.configuration_id limit 1
    ) c on true
    where m.id = ${motorcycleId} and m.owner_id = ${ownerId} and m.deleted_at is null limit 1
  ` : sql`
    select id, configuration_id, manufacturer, model, model_year, engine_size, current_mileage, created_at, revision
    from motorcycles where id = ${motorcycleId} and owner_id = ${ownerId} and deleted_at is null limit 1
  `)).rows[0];
  if (!bike) return null;
  // A request locale/view is not an identity assertion. Legacy loose fields
  // cannot establish the missing variant/market/language of a saved bike.
  if (!bike.configuration_id) throw Object.assign(new Error("Motorcycle configuration is unresolved"), { code: "CONFIGURATION_UNRESOLVED" });
  const configuration = readModel ? bike.saved_configuration : (await database.execute(sql`
    select manufacturer, model, model_year, engine_size, variant, market, language
    from motorcycle_configurations where id = ${bike.configuration_id} limit 1
  `)).rows[0];
  if (!configuration) throw Object.assign(new Error("Saved motorcycle configuration is unavailable"), { code: "CONFIGURATION_UNAVAILABLE" });
  const context = applicability(configuration);
  const factsRows = (await database.execute(sql`
    select f.id as fact_id, f.source_id, f.source_version_id, f.source_chunk_id, f.fact_type,
           f.applicability, f.value_json, f.verification_state,
           s.title, s.manufacturer, s.model, s.model_year, s.variant, s.market, s.language,
           v.version_number
    from manufacturer_facts f
    join motorcycle_sources s on s.id = f.source_id
    join manufacturer_source_versions v on v.id = f.source_version_id
    where f.fact_type like 'maintenance_%'
      and s.status = 'ACTIVE' and v.status = 'ACTIVE'
      and s.manufacturer = ${context.manufacturer} and s.model = ${context.model}
      and s.model_year = ${context.modelYear}
      and coalesce(s.engine_size, 'UNKNOWN') = ${context.engineSize}
      and coalesce(s.variant, 'UNKNOWN') = ${context.variant}
      and coalesce(s.market, 'UNKNOWN') = ${context.market}
      and coalesce(s.language, 'UNKNOWN') = ${context.language}
      and f.applicability->>'manufacturer' = ${context.manufacturer}
      and f.applicability->>'model' = ${context.model}
      and f.applicability->>'modelYear' = ${String(context.modelYear)}
      and f.applicability->>'engineSize' = ${context.engineSize}
      and f.applicability->>'variant' = ${context.variant}
      and f.applicability->>'market' = ${context.market}
      and f.applicability->>'language' = ${context.language}
    order by v.version_number desc, f.id asc limit ${MAX_FACTS}
  `)).rows;
  const facts: MaintenanceFact[] = factsRows.map((row: any) => ({
    id: row.fact_id, sourceId: row.source_id, sourceVersionId: row.source_version_id, sourceChunkId: row.source_chunk_id,
    factType: row.fact_type, applicability: row.applicability, valueJson: row.value_json, verificationState: row.verification_state,
    source: { title: row.title, manufacturer: row.manufacturer, model: row.model, modelYear: row.model_year, variant: row.variant, market: row.market, language: row.language },
    versionNumber: row.version_number,
  }));
  const conflictRows = (await database.execute(sql`
    select fc.id as conflict_id, fc.fact_id, fc.conflicting_fact_id, fc.conflict_type, fc.status
    from manufacturer_fact_conflicts fc
    join manufacturer_facts f1 on f1.id = fc.fact_id
    join manufacturer_facts f2 on f2.id = fc.conflicting_fact_id
    join motorcycle_sources s1 on s1.id = f1.source_id
    join motorcycle_sources s2 on s2.id = f2.source_id
    join manufacturer_source_versions v1 on v1.id = f1.source_version_id
    join manufacturer_source_versions v2 on v2.id = f2.source_version_id
    where fc.status in ('OPEN', 'ACKNOWLEDGED')
      and f1.fact_type like 'maintenance_%' and f2.fact_type like 'maintenance_%'
      and s1.status = 'ACTIVE' and s2.status = 'ACTIVE' and v1.status = 'ACTIVE' and v2.status = 'ACTIVE'
      and s1.manufacturer = ${context.manufacturer} and s1.model = ${context.model} and s1.model_year = ${context.modelYear}
      and s2.manufacturer = ${context.manufacturer} and s2.model = ${context.model} and s2.model_year = ${context.modelYear}
      and coalesce(s1.engine_size, 'UNKNOWN') = ${context.engineSize} and coalesce(s2.engine_size, 'UNKNOWN') = ${context.engineSize}
      and coalesce(s1.variant, 'UNKNOWN') = ${context.variant} and coalesce(s2.variant, 'UNKNOWN') = ${context.variant}
      and coalesce(s1.market, 'UNKNOWN') = ${context.market} and coalesce(s2.market, 'UNKNOWN') = ${context.market}
      and coalesce(s1.language, 'UNKNOWN') = ${context.language} and coalesce(s2.language, 'UNKNOWN') = ${context.language}
      and f1.applicability->>'manufacturer' = ${context.manufacturer} and f2.applicability->>'manufacturer' = ${context.manufacturer}
      and f1.applicability->>'model' = ${context.model} and f2.applicability->>'model' = ${context.model}
      and f1.applicability->>'modelYear' = ${String(context.modelYear)} and f2.applicability->>'modelYear' = ${String(context.modelYear)}
      and f1.applicability->>'engineSize' = ${context.engineSize} and f2.applicability->>'engineSize' = ${context.engineSize}
      and f1.applicability->>'variant' = ${context.variant} and f2.applicability->>'variant' = ${context.variant}
      and f1.applicability->>'market' = ${context.market} and f2.applicability->>'market' = ${context.market}
      and f1.applicability->>'language' = ${context.language} and f2.applicability->>'language' = ${context.language}
    order by fc.id asc limit 24
  `)).rows.map((row: any) => ({ conflictId: row.conflict_id, factId: row.fact_id, conflictingFactId: row.conflicting_fact_id, conflictType: row.conflict_type, status: row.status }));
  const historyRows = (await database.execute(sql`
     select id, maintenance_rule_id, maintenance_rule_key, maintenance_event_key, completed_mileage, completed_at, performed_work, calculation_metadata, verification, provenance, evidence_tier
    from maintenance_records where motorcycle_id = ${motorcycleId}
    order by completed_at desc, id desc limit ${MAX_HISTORY}
  `)).rows;
  const history: MaintenanceCompletion[] = historyRows.map((row: any) => ({
       id: row.id, ruleId: row.maintenance_rule_id, ruleKey: row.maintenance_rule_key, eventKey: row.maintenance_event_key,
       completedMileage: Number(row.completed_mileage), completedAt: row.completed_at, performedWork: row.performed_work, calculationMetadata: row.calculation_metadata, verification: row.verification, provenance: row.provenance, evidenceTier: row.evidence_tier,
  }));
  const ruleKeys = [...new Set(facts.map((fact) => (fact.valueJson as any)?.ruleKey).filter((ruleKey): ruleKey is string => typeof ruleKey === "string" && ruleKey.length > 0))];
  let calculationHistory: MaintenanceCompletion[] = [];
  if (ruleKeys.length) {
    const ruleValues = sql.join(ruleKeys.map((ruleKey) => sql`(${ruleKey})`), sql`, `);
    const summaries = (await database.execute(sql`
      with rules(rule_key) as (values ${ruleValues}),
      scoped as (
        select r.rule_key, m.id, m.maintenance_rule_id, m.maintenance_rule_key,
               m.maintenance_event_key, m.completed_mileage, m.completed_at,
                m.performed_work, m.calculation_metadata, m.verification,
               (left(m.maintenance_event_key, length(r.rule_key) + 11) = r.rule_key || ':occurrence:') as has_occurrence_prefix,
               substring(m.maintenance_event_key from length(r.rule_key) + 12) as occurrence_text
        from rules r
        join maintenance_records m on m.motorcycle_id = ${motorcycleId}
          and m.maintenance_rule_key = r.rule_key
      ),
      classified as (
        select scoped.*,
               case when occurrence_text ~ '^[1-9][0-9]{0,5}$' then occurrence_text::integer end as occurrence,
               (has_occurrence_prefix and occurrence_text ~ '^[1-9][0-9]{0,5}$') as is_numeric
        from scoped
      ),
      ranked as (
        select classified.*,
               row_number() over (partition by rule_key order by completed_at desc, id desc) as legacy_rank,
               row_number() over (partition by rule_key order by occurrence desc nulls last, completed_at desc, id desc) as numeric_rank
        from classified
      )
      select rule_key,
             count(*) filter (where not has_occurrence_prefix)::integer as legacy_count,
             count(*) filter (where is_numeric)::integer as numeric_count,
             count(distinct occurrence) filter (where is_numeric)::integer as numeric_distinct,
             min(occurrence) filter (where is_numeric)::integer as numeric_min,
             max(occurrence) filter (where is_numeric)::integer as numeric_max,
             count(*) filter (where has_occurrence_prefix and not is_numeric)::integer as malformed_count,
             (count(*) filter (where is_numeric) - count(distinct occurrence) filter (where is_numeric))::integer as duplicate_count,
              (array_agg(jsonb_build_object('id', id, 'maintenance_rule_id', maintenance_rule_id, 'maintenance_rule_key', maintenance_rule_key, 'maintenance_event_key', maintenance_event_key, 'completed_mileage', completed_mileage, 'completed_at', completed_at, 'performed_work', performed_work, 'calculation_metadata', calculation_metadata, 'verification', verification) order by occurrence desc, completed_at desc, id desc) filter (where is_numeric and numeric_rank = 1))[1] as numeric_anchor,
              (array_agg(jsonb_build_object('id', id, 'maintenance_rule_id', maintenance_rule_id, 'maintenance_rule_key', maintenance_rule_key, 'maintenance_event_key', maintenance_event_key, 'completed_mileage', completed_mileage, 'completed_at', completed_at, 'performed_work', performed_work, 'calculation_metadata', calculation_metadata, 'verification', verification) order by completed_at desc, id desc) filter (where not has_occurrence_prefix and legacy_rank = 1))[1] as legacy_anchor
      from ranked group by rule_key
    `)).rows;
    for (const summary of summaries as any[]) {
      const anchor = summary.numeric_anchor ?? summary.legacy_anchor;
      const summaryData = {
        legacyCount: Number(summary.legacy_count), numericCount: Number(summary.numeric_count),
        numericDistinct: Number(summary.numeric_distinct), numericMin: summary.numeric_min == null ? undefined : Number(summary.numeric_min),
        numericMax: summary.numeric_max == null ? undefined : Number(summary.numeric_max),
        malformedCount: Number(summary.malformed_count), duplicateCount: Number(summary.duplicate_count),
      };
      const row = anchor ? JSON.parse(typeof anchor === "string" ? anchor : JSON.stringify(anchor)) : {
        id: `maintenance-summary:${summary.rule_key}`, maintenance_rule_id: null, maintenance_rule_key: summary.rule_key,
        maintenance_event_key: `${summary.rule_key}:occurrence:malformed`, completed_mileage: 0, completed_at: new Date(0).toISOString(),
        performed_work: null, calculation_metadata: null,
      };
      calculationHistory.push({
        id: row.id, ruleId: row.maintenance_rule_id, ruleKey: row.maintenance_rule_key, eventKey: row.maintenance_event_key,
        completedMileage: Number(row.completed_mileage), completedAt: row.completed_at, performedWork: row.performed_work,
        calculationMetadata: row.calculation_metadata, verification: row.verification, occurrenceSummary: summaryData,
      });
    }
  }
  return { bike, context, facts, conflicts: conflictRows, history, calculationHistory, requestedSevereUseConditions };
}
function maintenanceItemResponse(item: any, motorcycleId: string) {
  return item?.lastCompletion
    ? { ...item, lastCompletion: withEvidenceAuthority(item.lastCompletion, "maintenance_record", motorcycleId) }
    : item;
}

function output(_ownerId: string, loaded: any, req: Request, asOf = new Date()) {
  ensureSupportedSevereConditions(loaded, loaded.requestedSevereUseConditions, asOf);
  const result = calculateMaintenance({
    context: loaded.context, currentMileage: Number(loaded.bike.current_mileage),
    asOf, facts: loaded.facts, conflicts: loaded.conflicts, history: loaded.calculationHistory,
    severeUseConditions: loaded.requestedSevereUseConditions,
  });
  // `calculationHistory` intentionally contains only rule-keyed anchors and
  // occurrence summaries for schedule math. The read model must still expose
  // every authoritative record, including unscheduled OCR records whose rule
  // key is null. Prefer the complete row from `loaded.history` for stable IDs,
  // then retain any calculation-only anchors without duplicating records.
  const historyById = new Map<string, MaintenanceCompletion>();
  for (const entry of loaded.history ?? []) historyById.set(String(entry.id), entry);
  for (const entry of result.history ?? []) {
    const id = String(entry.id);
    if (!historyById.has(id)) historyById.set(id, entry);
  }
  return {
    motorcycle: { id: loaded.bike.id, manufacturer: loaded.bike.manufacturer, model: loaded.bike.model, modelYear: loaded.bike.model_year, engineSize: loaded.bike.engine_size, currentMileage: Number(loaded.bike.current_mileage), revision: Number(loaded.bike.revision) },
    applicability: loaded.context, ...result, ...(historyById.size ? { history: [...historyById.values()].map(row => withEvidenceAuthority(row, "maintenance_record", loaded.bike.id)) } : {}),
    items: result.items.map(item => maintenanceItemResponse(item, loaded.bike.id)),
    nextMaintenance: maintenanceItemResponse(result.nextMaintenance, loaded.bike.id),
  };
}
async function getLoaded(ownerId: string, motorcycleId: string, req: Request) {
  const database = (await import("@workspace/db")).db;
  return load(ownerId, motorcycleId, req, database, true);
}
function scopedItems(result: any, kind: "upcoming" | "due") {
  const items = orderMaintenanceItems(kind === "due" ? result.items.filter((item: any) => ["DUE", "OVERDUE"].includes(item.status)) : result.items.filter((item: any) => ["UPCOMING", "APPROACHING"].includes(item.status)));
  return { ...result, items, nextMaintenance: items[0] };
}
function maintenanceFailure(req: Request, res: Response, error: any, ownerId: string, message: string) {
  if (error?.code === "CONFIGURATION_UNRESOLVED" || error?.code === "CONFIGURATION_UNAVAILABLE") { res.status(409).json({ error: error.message, code: error.code }); return; }
  if (error?.code === "INVALID_APPLICABILITY_CONTEXT" || error?.code === "INVALID_SEVERE_USE_CONTEXT" || error?.code === "UNSUPPORTED_SEVERE_USE_CONTEXT") { res.status(400).json({ error: error.message, code: error.code }); return; }
  req.log?.error({ error, ownerId }, message); res.status(503).json({ error: "Maintenance unavailable", code: "MAINTENANCE_UNAVAILABLE" });
}

router.get("/motorcycles/:motorcycleId/maintenance", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const loaded = await getLoaded(ownerId, req.params.motorcycleId, req);
    if (!loaded) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    res.json(output(ownerId, loaded, req));
  } catch (error) { maintenanceFailure(req, res, error, ownerId, "Maintenance overview failed"); }
});

router.get("/motorcycles/:motorcycleId/maintenance/upcoming", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const loaded = await getLoaded(ownerId, req.params.motorcycleId, req);
    if (!loaded) { res.status(404).json({ error: "Not found" }); return; }
    res.json(scopedItems(output(ownerId, loaded, req), "upcoming"));
  } catch (error) { maintenanceFailure(req, res, error, ownerId, "Upcoming maintenance failed"); }
});
router.get("/motorcycles/:motorcycleId/maintenance/due", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const loaded = await getLoaded(ownerId, req.params.motorcycleId, req);
    if (!loaded) { res.status(404).json({ error: "Not found" }); return; }
    res.json(scopedItems(output(ownerId, loaded, req), "due"));
  } catch (error) { maintenanceFailure(req, res, error, ownerId, "Due maintenance failed"); }
});
router.get("/motorcycles/:motorcycleId/maintenance/history", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const loaded = await getLoaded(ownerId, req.params.motorcycleId, req);
    if (!loaded) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ motorcycleId: loaded.bike.id, history: loaded.history.map(row => withEvidenceAuthority(row, "maintenance_record", loaded.bike.id)) });
  } catch (error) { maintenanceFailure(req, res, error, ownerId, "Maintenance history failed"); }
});
router.get("/motorcycles/:motorcycleId/maintenance/items/:ruleId", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const loaded = await getLoaded(ownerId, req.params.motorcycleId, req);
    if (!loaded) { res.status(404).json({ error: "Not found" }); return; }
    const item = output(ownerId, loaded, req).items.find((entry: any) => entry.ruleId === req.params.ruleId || entry.ruleKey === req.params.ruleId);
    if (!item) { res.status(404).json({ error: "Maintenance item not found" }); return; }
    res.json(item);
  } catch (error) { maintenanceFailure(req, res, error, ownerId, "Maintenance detail failed"); }
});

router.post("/motorcycles/:motorcycleId/maintenance/complete", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const body = req.body ?? {};
  if (hasForbiddenEvidenceAuthorityInput(body)) { res.status(403).json({ error: "Owner commands cannot assign evidence authority", code: "EVIDENCE_AUTHORITY_FORBIDDEN" }); return; }
  if (rejectOdometerAuthorityInput(body, res)) return;
  const allowedCompletionFields = new Set(["operationId", "ruleId", "ruleKey", "eventKey", "expectedRevision", "expectedStateToken", "applicability", "completionDate", "completionMileage", "performedWork", "parts", "notes", "severeUseConditions", "workshopQrCredential", "evidenceTier", "receiptDate", "invoiceIssuer", "invoiceNumber", "invoiceTotal", "invoiceCurrency", "ocrEvidence"]);
  if (body && typeof body === "object" && Object.keys(body).some((key) => !allowedCompletionFields.has(key))) {
    res.status(400).json({ error: "Undocumented completion fields are not allowed", code: "INVALID_COMPLETION_REQUEST" }); return;
  }
  const operationId = typeof body.operationId === "string" ? body.operationId.trim().slice(0, 128) : "";
  const ruleId = typeof body.ruleId === "string" ? body.ruleId.trim() : "";
  const ruleKey = typeof body.ruleKey === "string" ? body.ruleKey.trim().slice(0, 120) : "";
  const eventKey = typeof body.eventKey === "string" ? body.eventKey.trim().slice(0, 300) : "";
  const expectedRevision = Number(body.expectedRevision);
  const expectedStateToken = typeof body.expectedStateToken === "string" ? body.expectedStateToken.slice(0, 200) : "";
  const work = typeof body.performedWork === "string" ? body.performedWork.trim().slice(0, MAX_TEXT) : "";
   const workshopQrCredential = typeof body.workshopQrCredential === "string" ? body.workshopQrCredential.trim() : "";
  const completedMileage = Number(body.completionMileage);
  const date = new Date(body.completionDate);
  const evidenceTier = typeof body.evidenceTier === "string" ? body.evidenceTier : "SELF_REPORTED";
  const receiptDate = body.receiptDate == null ? null : new Date(String(body.receiptDate));
  const bodyContextValues = body?.applicability && typeof body.applicability === "object"
    ? [body.applicability.variant, body.applicability.market, body.applicability.language].map((value: unknown) => value != null)
    : [];
  if (!body?.applicability || typeof body.applicability !== "object" || !bodyContextValues.every(Boolean)) {
    res.status(400).json({ error: "applicability variant, market, and language are required", code: "INVALID_APPLICABILITY_CONTEXT" }); return;
  }
  if (bodyContextValues.some(Boolean) && !bodyContextValues.every(Boolean)) {
    res.status(400).json({ error: "Applicability context must include variant, market, and language", code: "INVALID_APPLICABILITY_CONTEXT" }); return;
  }
  if (!operationId || !ruleId || !ruleKey || !eventKey || !work || !Number.isSafeInteger(completedMileage) || completedMileage < 0 || !Number.isSafeInteger(expectedRevision) || expectedRevision < 1 || Number.isNaN(date.getTime()) || date.getTime() > Date.now() + 60_000 || (receiptDate != null && Number.isNaN(receiptDate.getTime()))) {
    res.status(400).json({ error: "operationId, ruleId, ruleKey, eventKey, expectedRevision, completionDate, completionMileage and performedWork are required", code: "INVALID_COMPLETION" }); return;
  }
  try {
    const t: any = await import("@workspace/db");
     const normalizedSevereUseConditions = severeConditions(body.severeUseConditions);
    const suppliedApplicability = body.applicability;
    const normalizedApplicability = {
      manufacturer: dimension(suppliedApplicability.manufacturer),
      model: dimension(suppliedApplicability.model),
      modelYear: Number.isInteger(Number(suppliedApplicability.modelYear)) ? Number(suppliedApplicability.modelYear) : 0,
      engineSize: dimension(suppliedApplicability.engineSize),
      variant: dimension(suppliedApplicability.variant),
      market: dimension(suppliedApplicability.market),
      language: dimension(suppliedApplicability.language),
    };
     const evidence = assertMaintenanceEvidence({
       evidenceTier, receiptDate, now: new Date(),
       invoiceIssuer: String(body.invoiceIssuer ?? ""), invoiceNumber: String(body.invoiceNumber ?? ""),
       invoiceTotal: String(body.invoiceTotal ?? ""), invoiceCurrency: String(body.invoiceCurrency ?? ""),
     });
     const fingerprint = evidence.invoiceFingerprint;
     const cleanBody = { operationId, ruleId, ruleKey, eventKey, expectedRevision, expectedStateToken, applicability: normalizedApplicability, completionDate: date.toISOString(), completionMileage: completedMileage, performedWork: work, parts: Array.isArray(body.parts) ? body.parts.slice(0, 50).map((part: unknown) => String(part).slice(0, 160)) : undefined, notes: typeof body.notes === "string" ? body.notes.slice(0, MAX_TEXT) : undefined, severeUseConditions: normalizedSevereUseConditions, evidenceTier, receiptDate: receiptDate?.toISOString() ?? null, fingerprint, ocrEvidence: body.ocrEvidence ?? null, workshopQr: workshopQrCredential ? createHash("sha256").update(workshopQrCredential).digest("hex") : null };
    const result = await t.db.transaction(async (tx: any) => {
       await lockGarageOwner(tx, t, ownerId, true);
       await resolveAccessibleMotorcycle(tx, t, ownerId, String(req.params.motorcycleId));
       let workshop: any = null;
       if (workshopQrCredential) {
         if (!/^RAHAL-WQR-[A-Za-z0-9_-]{43}$/.test(workshopQrCredential)) throw Object.assign(new Error("Invalid workshop QR"), { code: "INVALID_WORKSHOP_QR" });
         // Resolve and lock workshop evidence before the motorcycle. The
         // initial hash lookup only identifies the workshop; the credential
         // row is re-read under lock so a concurrent rotate/revoke cannot
         // authorize this completion after becoming inactive.
         const credentialHash = createHash("sha256").update(workshopQrCredential).digest("hex");
         const workshopRef = (await tx.execute(sql`select workshop_id from workshop_qr_credentials where credential_hash=${credentialHash} limit 1`)).rows[0];
         if (!workshopRef) throw Object.assign(new Error("Workshop QR is invalid or revoked"), { code: "INVALID_WORKSHOP_QR" });
         workshop = (await tx.execute(sql`select id,public_id,name from workshops where id=${workshopRef.workshop_id} for update`)).rows[0];
         if (!workshop) throw Object.assign(new Error("Workshop QR is invalid or revoked"), { code: "INVALID_WORKSHOP_QR" });
         const credential = (await tx.execute(sql`select id,status,workshop_id from workshop_qr_credentials where credential_hash=${credentialHash} and workshop_id=${workshop.id} for update`)).rows[0];
         if (!credential || credential.status !== "ACTIVE") throw Object.assign(new Error("Workshop QR is invalid or revoked"), { code: "INVALID_WORKSHOP_QR" });
       }
       // Lock and authorize before looking up an idempotency receipt. A replay
       // must never disclose a prior response after ownership transfer or
       // tombstoning, and operation IDs are scoped to this target motorcycle.
       const bike = (await tx.execute(sql`select * from motorcycles where id = ${req.params.motorcycleId} and owner_id = ${ownerId} for update`)).rows[0];
      if (!bike || bike.deleted_at) throw Object.assign(new Error("not found"), { code: "MOTORCYCLE_NOT_FOUND" });
      const txAsOf = new Date();
      const stateToken = `${bike.revision}:${bike.current_mileage}`;
      if (Number(bike.revision) !== expectedRevision || (expectedStateToken && expectedStateToken !== stateToken)) throw Object.assign(new Error("stale"), { code: "STALE_MOTORCYCLE_STATE" });
       await assertMonotonicMaintenanceMileage(tx, bike.id, completedMileage, Number(bike.current_mileage));
      const request = Object.create(req) as Request;
      Object.defineProperty(request, "query", { value: { ...req.query, ...contextFromBody(body) }, enumerable: true });
      const loaded = await load(ownerId, bike.id, request, tx);
      if (!loaded) throw Object.assign(new Error("not found"), { code: "MOTORCYCLE_NOT_FOUND" });
       ensureSupportedSevereConditions(loaded, normalizedSevereUseConditions, txAsOf);
       const receiptId = `maintenance-complete:${bike.id}:${operationId}`;
       const hash = requestHash({ ownerId, motorcycleId: bike.id, action: "maintenance.complete", request: cleanBody });
       const claimed = await tx.insert(t.syncOperationsTable).values({ ownerId, operationId: receiptId, requestHash: hash, response: {} }).onConflictDoNothing({ target: [t.syncOperationsTable.ownerId, t.syncOperationsTable.operationId] }).returning();
       if (!claimed[0]) {
         const prior = (await tx.select().from(t.syncOperationsTable).where(and(eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId))).limit(1))[0];
         if (prior.requestHash !== hash) throw Object.assign(new Error("hash"), { code: "IDEMPOTENCY_HASH_MISMATCH" });
         const response = prior.response as Record<string, any>;
         const record = (await tx.select().from(t.maintenanceRecordsTable).where(and(eq(t.maintenanceRecordsTable.id, response.record.id), eq(t.maintenanceRecordsTable.motorcycleId, bike.id))).limit(1))[0];
         return { replay: true, record, response: { ...response, idempotent: true } };
       }
       const calculation = calculateMaintenance({ context: loaded.context, currentMileage: Number(bike.current_mileage), asOf: txAsOf, facts: loaded.facts, conflicts: loaded.conflicts, history: loaded.calculationHistory, severeUseConditions: normalizedSevereUseConditions });
       const item = calculation.items.find((candidate) => candidate.ruleId === ruleId && candidate.ruleKey === ruleKey && candidate.eventKey === eventKey);
       if (!item) throw Object.assign(new Error("stale"), { code: "STALE_MAINTENANCE_STATE" });
      const duplicate = (await tx.execute(sql`select id from maintenance_records where motorcycle_id = ${bike.id} and maintenance_event_key = ${eventKey} limit 1`)).rows[0];
      if (duplicate) throw Object.assign(new Error("duplicate"), { code: "MAINTENANCE_ALREADY_COMPLETED" });
       const record = await insertAuthoritativeMaintenanceRecord(tx, t, {
         motorcycleId: bike.id, completedMileage, completedAt: date, performedWork: work,
         evidenceTier: evidence.evidenceTier, receiptDate: evidence.receiptDate,
         invoiceFingerprint: fingerprint, ocrEvidence: cleanBody.ocrEvidence,
         partsUsed: cleanBody.parts, notes: cleanBody.notes,
         maintenanceRuleId: ruleId, maintenanceRuleKey: ruleKey, maintenanceEventKey: eventKey,
         completionOperationId: operationId, workshopId: workshop?.id ?? null,
         provenance: workshop ? "WORKSHOP_ASSOCIATED" : undefined,
         calculationMetadata: { factId: item.provenance.factId, sourceId: item.provenance.sourceId, sourceVersionId: item.provenance.sourceVersionId, sourceChunkId: item.provenance.sourceChunkId, ruleKey, workshopId: workshop?.public_id ?? null, historyAnchor: item.lastCompletion?.id ?? null, currentMileage: Number(bike.current_mileage), currentDate: txAsOf.toISOString(), completionDate: date.toISOString(), interval: { dueMileage: item.dueMileage, dueDate: item.dueDate, basis: item.dueBasis }, severeUseConditions: normalizedSevereUseConditions, severeUseApplied: item.severeUseApplied, warningThreshold: item.warningThreshold, output: { status: item.status, eventKey: item.eventKey } },
       });
       await recordSyncChange(tx, t, { ownerId, entityType: "maintenance-record", entityId: record.id, revision: 1, payload: record });
        await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: "maintenance.completed", entityType: "maintenance-record", entityId: record.id, after: { eventKey, ruleId, completedMileage, workshopId: workshop?.public_id ?? null, provenance: workshop ? "WORKSHOP_ASSOCIATED" : "SELF_REPORTED" } });
      const recordDto = {
         id: record.id, motorcycleId: record.motorcycleId, completedMileage: Number(record.completed_mileage),
        completedAt: record.completed_at, verification: record.verification,
        partsUsed: record.parts_used, notes: record.notes, maintenanceRuleId: record.maintenance_rule_id,
        maintenanceRuleKey: record.maintenance_rule_key, maintenanceEventKey: record.maintenance_event_key,
         performedWork: record.performed_work, completionOperationId: record.completion_operation_id,
         workshopId: workshop?.public_id ?? null, provenance: record.provenance,
        calculationMetadata: record.calculation_metadata,
      };
      const response = { record: recordDto, item, idempotent: false };
      await tx.update(t.syncOperationsTable).set({ response }).where(and(eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId)));
      return { replay: false, record, response };
    });
    res.status(result.replay ? 200 : 201).json({
      ...result.response,
      record: { ...result.response.record,
        evidenceAuthority: evidenceAuthority(result.record ?? result.response.record, "maintenance_record", String(req.params.motorcycleId)),
        healthEligibility: healthEligibilityForResponse("input") },
      item: maintenanceItemResponse(result.response.item, String(req.params.motorcycleId)),
    });
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    const code = error?.code;
    if (code === "CONFIGURATION_UNRESOLVED" || code === "CONFIGURATION_UNAVAILABLE") { res.status(409).json({ error: error.message, code }); return; }
    if (code === "MOTORCYCLE_NOT_FOUND") { res.status(404).json({ error: "Not found", code }); return; }
    if (code === "IDEMPOTENCY_HASH_MISMATCH" || code === "STALE_MAINTENANCE_STATE" || code === "STALE_MOTORCYCLE_STATE" || code === "MAINTENANCE_ALREADY_COMPLETED" || code === "INVALID_COMPLETION_MILEAGE" || code === "NON_MONOTONIC_MAINTENANCE_MILEAGE") { res.status(409).json({ error: code, code }); return; }
      if (code === "INVALID_APPLICABILITY_CONTEXT" || code === "INVALID_SEVERE_USE_CONTEXT" || code === "UNSUPPORTED_SEVERE_USE_CONTEXT" || code === "INVALID_WORKSHOP_QR" || code === "RECEIPT_DATE_OUT_OF_RANGE" || code === "INVOICE_VERIFICATION_UNAVAILABLE") { res.status(400).json({ error: error.message, code }); return; }
      if (error?.code === "23505" && error?.constraint === "maintenance_records_invoice_fingerprint_unique") { res.status(409).json({ error: "Invoice already used", code: "INVOICE_ALREADY_USED" }); return; }
    req.log?.error({ error, ownerId }, "Maintenance completion failed"); res.status(503).json({ error: "Maintenance completion unavailable" });
  }
});

export default router;