import { Router, type Request, type Response } from "express";
import { rejectOdometerAuthorityInput } from "../lib/odometerAuthority";
import { withMeasurementAdjudication } from "../lib/measurementAdjudication";
import { and, eq } from "drizzle-orm";
import { createHash, randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { recordAuditEvent, recordSyncChange, requestHash } from "../lib/syncPrimitives";
import { GarageLockedError, lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";

const router = Router();
const MAX_PAGE_SIZE = 100;
const MAX_TEXT = 10_000;
const EVENT_TYPES = new Set(["MAINTENANCE", "RIDE", "FUEL", "EXPENSE", "PART", "COMPONENT", "DOCUMENT", "OWNERSHIP", "DAMAGE", "INCIDENT", "NOTE"]);
const PROVENANCE = new Set(["OWNER_REPORTED", "SELF_REPORTED", "WORKSHOP_ASSOCIATED", "WORKSHOP_VERIFIED", "DOCUMENT_VERIFIED", "SYSTEM_GENERATED", "MIXED_EVIDENCE", "SYSTEM_TRACKED", "DOCUMENT_PROVIDED", "MANUFACTURER_VERIFIED", "UNKNOWN"]);
const MANUAL_TYPES = new Set(["DAMAGE", "INCIDENT", "NOTE"]);

function identity(req: Request, res: Response): string | null {
  const id = authenticatedUserId(req);
  if (!id) { res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" }); return null; }
  return id;
}
function eventId(sourceType: string, sourceId: string): string {
  return `h_${createHash("md5").update(`${sourceType}:${sourceId}`).digest("hex")}`;
}
function parseDate(value: unknown, name: string): Date | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") throw Object.assign(new Error(`${name} must be an ISO date`), { code: "INVALID_HISTORY_FILTER" });
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw Object.assign(new Error(`${name} must be an ISO date`), { code: "INVALID_HISTORY_FILTER" });
  return date;
}
function parseMileage(value: unknown, name: string): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw Object.assign(new Error(`${name} must be a non-negative number`), { code: "INVALID_HISTORY_FILTER" });
  return n;
}
function decodeCursor(value: unknown): { eventAt: string | null; mileage: number | null; createdAt: string; eventId: string } | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") throw Object.assign(new Error("cursor is invalid"), { code: "INVALID_PAGINATION" });
  try {
    const decoded = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    if (!decoded || typeof decoded.createdAt !== "string" || typeof decoded.eventId !== "string" ||
      (decoded.eventAt !== null && typeof decoded.eventAt !== "string") ||
      (decoded.mileage !== null && (typeof decoded.mileage !== "number" || !Number.isFinite(decoded.mileage) || decoded.mileage < 0))) throw new Error("bad cursor");
    return decoded;
  } catch {
    throw Object.assign(new Error("cursor is invalid"), { code: "INVALID_PAGINATION" });
  }
}
function encodeCursor(row: any): string {
  return Buffer.from(JSON.stringify({
    eventAt: row.event_at ? new Date(row.event_at).toISOString() : null,
    mileage: row.mileage == null ? null : Number(row.mileage),
    createdAt: new Date(row.source_created_at).toISOString(),
    eventId: row.event_id,
  })).toString("base64url");
}
function cursorFilter(cursor: NonNullable<ReturnType<typeof decodeCursor>>) {
  const eventSame = cursor.eventAt === null ? sql`e.event_at is null` : sql`e.event_at = ${cursor.eventAt}`;
  const mileageSame = cursor.mileage === null ? sql`e.mileage is null` : sql`e.mileage = ${cursor.mileage}`;
  const createdSame = sql`e.source_created_at = ${cursor.createdAt}`;
  const mileageAfter = sql`(
    (e.mileage is null)::int > ${(cursor.mileage === null ? 1 : 0)} or
    ((e.mileage is null)::int = ${(cursor.mileage === null ? 1 : 0)} and (
      ${cursor.mileage !== null ? sql`e.mileage < ${cursor.mileage}` : sql`false`} or
      (${mileageSame} and e.source_created_at < ${cursor.createdAt}) or
      (${mileageSame} and ${createdSame} and e.event_id < ${cursor.eventId})
    ))
  )`;
  return sql`(
    (e.event_at is null)::int > ${(cursor.eventAt === null ? 1 : 0)} or
    ((e.event_at is null)::int = ${(cursor.eventAt === null ? 1 : 0)} and (
      ${cursor.eventAt !== null ? sql`e.event_at < ${cursor.eventAt}` : sql`false`} or
      (${eventSame} and ${mileageAfter})
    ))
  )`;
}

/**
 * This CTE is deliberately a query composition over authoritative records,
 * not a copied/editable history projection. The manual table is the sole
 * additive source for the three event types it owns.
 */
function eventsCte(motorcycleId: string) {
  return sql`
    with events as (
      select 'h_' || md5('MAINTENANCE:' || m.id) as event_id,
        'MAINTENANCE' as event_type, 'MAINTENANCE' as source_type, m.id as source_record_id,
        m.completed_at as event_at, m.completed_mileage as mileage, m.created_at as source_created_at,
        coalesce(m.performed_work, 'Maintenance completed') as title,
        m.notes as summary,
         -- Legacy rows predate the Phase 12 provenance column and receive its
         -- UNKNOWN default. Preserve their established verification/provider
         -- semantics, but never infer verification for a new QR association.
         case when m.provenance <> 'UNKNOWN' then m.provenance
              when m.workshop_id is null and m.verification in ('verified','workshop_verified') then 'WORKSHOP_VERIFIED'
              when m.workshop_id is null and m.verification = 'document_verified' then 'DOCUMENT_VERIFIED'
              when m.workshop_id is null and m.verification = 'owner_recorded' then 'OWNER_REPORTED'
              else 'UNKNOWN' end as provenance,
        jsonb_build_object('completedMileage',m.completed_mileage,'completedAt',m.completed_at,'providerName',m.provider_name,'partsUsed',m.parts_used,'cost',m.cost,'notes',m.notes,'verification',m.verification,'maintenanceRuleKey',m.maintenance_rule_key,'performedWork',m.performed_work,'hasAttachment',(m.receipt_url is not null),'attachmentCount',case when m.receipt_url is null then 0 else 1 end) as details
      from maintenance_records m where m.motorcycle_id = ${motorcycleId}
      union all
      select 'h_' || md5('RIDE:' || r.id), 'RIDE', 'RIDE', r.id,
        r.started_at, null, r.created_at, 'Ride', null, 'SYSTEM_GENERATED',
        jsonb_build_object('startedAt',r.started_at,'endedAt',r.ended_at,'durationSeconds',r.duration_seconds,'distanceKm',r.distance_km)
      from rides r where r.motorcycle_id = ${motorcycleId} and r.deleted_at is null
      union all
      select 'h_' || md5('FUEL:' || f.id), 'FUEL', 'FUEL', f.id,
        f.recorded_at, f.mileage, f.recorded_at, 'Fuel entry', null, 'OWNER_REPORTED',
        jsonb_build_object('recordedAt',f.recorded_at,'mileage',f.mileage,'liters',f.liters,'price',f.price,'fuelType',f.fuel_type)
      from fuel_logs f where f.motorcycle_id = ${motorcycleId}
      union all
      select 'h_' || md5('EXPENSE:' || x.id), 'EXPENSE', 'EXPENSE', x.id,
        x.occurred_at, x.mileage, x.occurred_at, coalesce(x.category,'Expense'), x.description, 'OWNER_REPORTED',
        jsonb_build_object('occurredAt',x.occurred_at,'mileage',x.mileage,'category',x.category,'amount',x.amount,'description',x.description)
      from expenses x where x.motorcycle_id = ${motorcycleId}
      union all
      select 'h_' || md5('PART:' || p.id), 'PART', 'PART', p.id,
        p.installed_at, p.installed_mileage, coalesce(p.installed_at, timestamp with time zone 'epoch'), p.name, p.notes, 'OWNER_REPORTED',
        jsonb_build_object('name',p.name,'brand',p.brand,'partNumber',p.part_number,'installedAt',p.installed_at,'installedMileage',p.installed_mileage,'price',p.price,'notes',p.notes,'hasAttachment',(p.photo_url is not null),'attachmentCount',case when p.photo_url is null then 0 else 1 end)
      from parts p where p.motorcycle_id = ${motorcycleId}
      union all
      -- Component transitions are already the authoritative lifecycle record.
      -- Read one source row per public transition. The command route also
      -- records internal CREATE/ACTIVATE steps for a replacement component;
      -- suppress those steps by the REPLACE related-component link (which
      -- survives operation-id redaction during ownership transfer).
      -- Use the transition's immutable snapshots and effective coordinates.
      -- Do not scope by owner_id: transfer deliberately clears previous-owner
      -- attribution/details while preserving the public lifecycle sequence.
      select 'h_' || md5('COMPONENT_TRANSITION:' || (ct.data->>'id')), 'COMPONENT', 'COMPONENT_TRANSITION', ct.data->>'id',
        nullif(coalesce(ct.data->>'effective_at', ct.data->>'occurred_at', ct.data->>'created_at'), '')::timestamptz,
        nullif(coalesce(ct.data->>'effective_mileage', ct.data->>'mileage'), '')::numeric,
        coalesce(nullif(ct.data->>'created_at', '')::timestamptz,
          nullif(coalesce(ct.data->>'effective_at', ct.data->>'occurred_at'), '')::timestamptz,
          timestamp with time zone 'epoch'),
        concat_ws(' · ', initcap(replace(coalesce(ct.data->>'operation', 'component update'), '_', ' ')),
          coalesce(nullif(ct.data->>'component_name', ''), nullif(ct.data->>'component_type_name', ''), component_type.display_name, nullif(ct.data->>'name', ''))),
        nullif(ct.data->>'state_key', ''),
        case when coalesce(ct.data->>'provenance', ct.data->'after_values'->>'provenance', ct.data->'before_values'->>'provenance', component.provenance) in ('OWNER_REPORTED','SELF_REPORTED','WORKSHOP_ASSOCIATED','WORKSHOP_VERIFIED','DOCUMENT_VERIFIED','SYSTEM_GENERATED','MIXED_EVIDENCE','SYSTEM_TRACKED','DOCUMENT_PROVIDED','MANUFACTURER_VERIFIED','UNKNOWN')
          then coalesce(ct.data->>'provenance', ct.data->'after_values'->>'provenance', ct.data->'before_values'->>'provenance', component.provenance) else 'OWNER_REPORTED' end,
        jsonb_build_object(
          'operation', ct.data->>'operation',
          'stateKey', ct.data->>'state_key',
          'componentInstanceId', ct.data->>'component_instance_id',
          'componentTypeId', component.component_type_id,
          'componentTypeKey', component_type.type_key,
          'componentName', component_type.display_name,
          'componentProfileId', component.component_profile_id,
          'componentProfileKey', component_profile.profile_key,
          'profileVersion', component.profile_version_snapshot,
          'profileDefinitionVersion', component_profile.version_number,
          'slotKey', component.slot_key,
          'brand', component.brand,
          'partNumber', component.part_number,
          'relatedComponentId', ct.data->>'related_component_id',
          'relatedComponentName', related_type.display_name,
          'relatedComponentProfileId', related_component.component_profile_id,
          'relatedComponentProfileVersion', related_component.profile_version_snapshot,
          'beforeState', case when jsonb_typeof(coalesce(ct.data->'before_state', ct.data->'before_values')) = 'object'
            then coalesce(ct.data->'before_state', ct.data->'before_values') - 'ownerId' - 'owner_id' - 'ownershipEpoch' - 'ownership_epoch' - 'serialNumber' - 'serial_number' - 'source' - 'parameterOverrideReason' - 'parameter_override_reason' - 'assignmentParameterOverrideReason' - 'assignment_parameter_override_reason'
            else coalesce(ct.data->'before_state', ct.data->'before_values') end,
          'afterState', case when jsonb_typeof(coalesce(ct.data->'after_state', ct.data->'after_values')) = 'object'
            then coalesce(ct.data->'after_state', ct.data->'after_values') - 'ownerId' - 'owner_id' - 'ownershipEpoch' - 'ownership_epoch' - 'serialNumber' - 'serial_number' - 'source' - 'parameterOverrideReason' - 'parameter_override_reason' - 'assignmentParameterOverrideReason' - 'assignment_parameter_override_reason'
            else coalesce(ct.data->'after_state', ct.data->'after_values') end,
          'effectiveAt', coalesce(ct.data->>'effective_at', ct.data->>'occurred_at'),
          'effectiveMileage', nullif(coalesce(ct.data->>'effective_mileage', ct.data->>'mileage'), '')::numeric,
          'source', case when ct.data->>'owner_id' is not null then ct.data->>'source' else null end,
          'provenance', case when coalesce(ct.data->>'provenance', ct.data->'after_values'->>'provenance', ct.data->'before_values'->>'provenance', component.provenance)
            in ('OWNER_REPORTED','SELF_REPORTED','WORKSHOP_ASSOCIATED','WORKSHOP_VERIFIED','DOCUMENT_VERIFIED','SYSTEM_GENERATED','MIXED_EVIDENCE','SYSTEM_TRACKED','DOCUMENT_PROVIDED','MANUFACTURER_VERIFIED','UNKNOWN')
            then coalesce(ct.data->>'provenance', ct.data->'after_values'->>'provenance', ct.data->'before_values'->>'provenance', component.provenance)
            else 'OWNER_REPORTED' end
        )
      from (
        select to_jsonb(t) as data
        from component_transitions t
        where t.motorcycle_id = ${motorcycleId}
          and not (
            t.operation in ('CREATE', 'ACTIVATE')
            and (
              (t.operation = 'CREATE' and coalesce(t.operation_id like '%:replacement:create:%', false))
              or (t.operation = 'ACTIVATE' and coalesce(t.operation_id like '%:replacement:activate:%', false))
              or exists (
                select 1 from component_transitions replacement
                where replacement.motorcycle_id = t.motorcycle_id
                  and replacement.operation = 'REPLACE'
                  and replacement.related_component_id = t.component_instance_id
              )
            )
          )
      ) ct
      left join motorcycle_components component
        on component.id = ct.data->>'component_instance_id' and component.motorcycle_id = ${motorcycleId}
      left join component_types component_type on component_type.id = component.component_type_id
      left join component_profiles component_profile
        on component_profile.id = component.component_profile_id and component_profile.component_type_id = component.component_type_id
      left join motorcycle_components related_component
        on related_component.id = ct.data->>'related_component_id' and related_component.motorcycle_id = ${motorcycleId}
      left join component_types related_type on related_type.id = related_component.component_type_id
      union all
      select 'h_' || md5('DOCUMENT:' || d.id), 'DOCUMENT', 'DOCUMENT', d.id,
        d.created_at, null, d.created_at, d.name, d.document_type, 'OWNER_REPORTED',
         jsonb_build_object('documentType',d.document_type,'name',d.name,'mimeType',d.mime_type,'isPrivate',d.is_private,'hasAttachment',true,'attachmentCount',1)
      from motorcycle_documents d where d.motorcycle_id = ${motorcycleId}
      union all
      select 'h_' || md5('OWNERSHIP:' || o.id), 'OWNERSHIP', 'OWNERSHIP', o.id,
        o.started_at, null, o.created_at, 'Ownership period', case when o.status = 'CURRENT' then 'Current ownership' else 'Previous ownership' end, 'SYSTEM_GENERATED',
        jsonb_build_object('startedAt',o.started_at,'endedAt',o.ended_at,'status',o.status)
      from motorcycle_ownerships o where o.motorcycle_id = ${motorcycleId}
      union all
      select 'h_' || md5('MANUAL_HISTORY:' || h.id), h.event_type, 'MANUAL_HISTORY', h.id,
        h.event_at, h.mileage, h.created_at, h.title, h.description, h.provenance,
        jsonb_build_object('description',h.description,'severity',h.severity,'category',h.category,'hasAttachment',(jsonb_array_length(h.attachment_object_paths) > 0),'attachmentCount',jsonb_array_length(h.attachment_object_paths),'visibility',h.visibility,'revision',h.revision,'tombstone',h.tombstone)
      from motorcycle_history_events h
      where h.motorcycle_id = ${motorcycleId} and h.tombstone = false
        and not exists (select 1 from motorcycle_history_events c where c.correction_of = h.id and c.motorcycle_id = h.motorcycle_id)
    )
  `;
}
function eventDto(row: any) {
  return {
    eventId: row.event_id, eventType: row.event_type, sourceType: row.source_type,
    eventAt: row.event_at, mileage: row.mileage == null ? null : Number(row.mileage),
    title: row.title, summary: row.summary ?? null, provenance: row.provenance,
    createdAt: row.source_created_at, details: row.details ?? {},
  };
}
async function owned(db: any, tables: any, motorcycleId: string, ownerId: string) {
  return (await db.select({ id: tables.motorcyclesTable.id }).from(tables.motorcyclesTable).where(and(
     eq(tables.motorcyclesTable.id, motorcycleId), eq(tables.motorcyclesTable.ownerId, ownerId),
     sql`${tables.motorcyclesTable.deletedAt} is null`,
  )).limit(1))[0];
}
function filters(req: Request, motorcycleId: string) {
  const types = req.query.eventType ?? req.query.eventTypes;
  const typeList = typeof types === "string" ? types.split(",").filter(Boolean) : Array.isArray(types) ? types.flatMap(String) : [];
  if (typeList.some((type) => !EVENT_TYPES.has(type))) throw Object.assign(new Error("eventType is invalid"), { code: "INVALID_HISTORY_FILTER" });
  const provenance = req.query.provenance;
  if (provenance != null && (typeof provenance !== "string" || !PROVENANCE.has(provenance))) throw Object.assign(new Error("provenance is invalid"), { code: "INVALID_HISTORY_FILTER" });
  const sourceType = req.query.sourceType;
  const sourceTypes = new Set(["MAINTENANCE", "RIDE", "FUEL", "EXPENSE", "PART", "DOCUMENT", "OWNERSHIP", "MANUAL_HISTORY", "COMPONENT_TRANSITION"]);
  if (sourceType != null && (typeof sourceType !== "string" || !sourceTypes.has(sourceType))) throw Object.assign(new Error("sourceType is invalid"), { code: "INVALID_HISTORY_FILTER" });
  const from = parseDate(req.query.dateFrom, "dateFrom"); const to = parseDate(req.query.dateTo, "dateTo");
  if (from && to && from > to) throw Object.assign(new Error("dateFrom must be before dateTo"), { code: "INVALID_HISTORY_FILTER" });
  const minMileage = parseMileage(req.query.minMileage, "minMileage"); const maxMileage = parseMileage(req.query.maxMileage, "maxMileage");
  if (minMileage != null && maxMileage != null && minMileage > maxMileage) throw Object.assign(new Error("minMileage must be <= maxMileage"), { code: "INVALID_HISTORY_FILTER" });
  const pageSize = Number(req.query.pageSize ?? req.query.limit ?? 50);
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) throw Object.assign(new Error("pageSize must be between 1 and 100"), { code: "INVALID_PAGINATION" });
  const cursor = decodeCursor(req.query.cursor);
  const conditions = [sql`e.event_id is not null`];
  if (typeList.length) conditions.push(sql`e.event_type in (${sql.join(typeList.map((x) => sql`${x}`), sql`, `)})`);
  if (provenance) conditions.push(sql`e.provenance = ${provenance}`);
  if (sourceType) conditions.push(sql`e.source_type = ${sourceType}`);
  if (from) conditions.push(sql`e.event_at >= ${from.toISOString()}`);
  if (to) conditions.push(sql`e.event_at <= ${to.toISOString()}`);
  if (minMileage != null) conditions.push(sql`e.mileage >= ${minMileage}`);
  if (maxMileage != null) conditions.push(sql`e.mileage <= ${maxMileage}`);
  if (cursor) conditions.push(cursorFilter(cursor));
  return { condition: sql.join(conditions, sql` and `), pageSize };
}

router.get("/motorcycles/:motorcycleId/history/summary", async (req, res): Promise<void> => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    if (!await owned(t.db, t, req.params.motorcycleId, ownerId)) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    const query = eventsCte(req.params.motorcycleId);
     const row = (await t.db.execute(sql`${query}, active as (select * from events) select count(*)::int as total, count(*) filter (where event_type='MAINTENANCE')::int as maintenance, count(*) filter (where event_type='RIDE')::int as rides, count(*) filter (where event_type='FUEL')::int as fuel, count(*) filter (where event_type='EXPENSE')::int as expenses, count(*) filter (where event_type='PART')::int as parts, count(*) filter (where event_type='COMPONENT')::int as components, count(*) filter (where event_type='DOCUMENT')::int as documents, count(*) filter (where event_type='OWNERSHIP')::int as ownership, count(*) filter (where event_type='DAMAGE')::int as damage, count(*) filter (where event_type='INCIDENT')::int as incident, count(*) filter (where event_type='NOTE')::int as note, min(event_at) as first_date, max(event_at) as latest_date, (array_agg(mileage order by event_at desc nulls last, mileage desc nulls last) filter (where mileage is not null))[1] as latest_mileage from active`)).rows[0];
     res.json({ motorcycleId: req.params.motorcycleId, totalEvents: Number(row.total), counts: { MAINTENANCE: Number(row.maintenance), RIDE: Number(row.rides), FUEL: Number(row.fuel), EXPENSE: Number(row.expenses), PART: Number(row.parts), COMPONENT: Number(row.components), DOCUMENT: Number(row.documents), OWNERSHIP: Number(row.ownership), DAMAGE: Number(row.damage), INCIDENT: Number(row.incident), NOTE: Number(row.note) }, firstKnownDate: row.first_date, latestKnownDate: row.latest_date, latestKnownMileage: row.latest_mileage == null ? null : Number(row.latest_mileage) });
  } catch (error: any) {
    if (error?.code === "INVALID_HISTORY_FILTER") { res.status(400).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, ownerId }, "History summary failed"); res.status(503).json({ error: "History unavailable", code: "HISTORY_UNAVAILABLE" });
  }
});

router.get("/motorcycles/:motorcycleId/history/events/:eventId", async (req, res): Promise<void> => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    if (!await owned(t.db, t, req.params.motorcycleId, ownerId)) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    const query = eventsCte(req.params.motorcycleId);
    const row = (await t.db.execute(sql`${query} select * from events where event_id = ${req.params.eventId} limit 1`)).rows[0];
    if (!row) { res.status(404).json({ error: "History event not found", code: "HISTORY_EVENT_NOT_FOUND" }); return; }
    res.json(withMeasurementAdjudication(eventDto(row), "history"));
  } catch (error) { req.log?.error({ error, ownerId }, "History event lookup failed"); res.status(503).json({ error: "History unavailable", code: "HISTORY_UNAVAILABLE" }); }
});

router.get("/motorcycles/:motorcycleId/history", async (req, res): Promise<void> => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    if (!await owned(t.db, t, req.params.motorcycleId, ownerId)) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    const { condition, pageSize } = filters(req, req.params.motorcycleId);
    const query = eventsCte(req.params.motorcycleId);
    const rows = (await t.db.execute(sql`${query} select * from events e where ${condition} order by e.event_at desc nulls last, e.mileage desc nulls last, e.source_created_at desc, e.event_id desc limit ${pageSize + 1}`)).rows;
    const hasMore = rows.length > pageSize; const pageRows = rows.slice(0, pageSize);
    res.json({ motorcycleId: req.params.motorcycleId, events: pageRows.map((row: any) => withMeasurementAdjudication(eventDto(row), "history")), nextCursor: hasMore ? encodeCursor(pageRows.at(-1)) : null, pageSize });
  } catch (error: any) {
    if (error?.code === "INVALID_HISTORY_FILTER" || error?.code === "INVALID_PAGINATION") { res.status(400).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, ownerId }, "History timeline failed"); res.status(503).json({ error: "History unavailable", code: "HISTORY_UNAVAILABLE" });
  }
});

async function writeManual(req: Request, res: Response, correctionOf?: string): Promise<void> {
  const ownerId = identity(req, res); if (!ownerId) return;
  const body = req.body ?? {};
  if (rejectOdometerAuthorityInput(body, res)) return;
  const allowedFields = new Set(["operationId", "eventType", "eventAt", "mileage", "title", "description", "severity", "category", "attachmentObjectPaths", "tombstone", "correctionReason", "expectedRevision"]);
  if (!body || typeof body !== "object" || Object.keys(body).some((key) => !allowedFields.has(key))) {
    res.status(400).json({ error: "Undocumented history event fields are not allowed", code: "INVALID_HISTORY_EVENT" }); return;
  }
  const eventType = String(body.eventType ?? "").toUpperCase();
  const operationId = typeof body.operationId === "string" ? body.operationId.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description : "";
  const eventAt = body.eventAt == null ? null : new Date(body.eventAt);
  const mileage = body.mileage == null ? null : Number(body.mileage);
  const expectedRevision = body.expectedRevision == null ? null : Number(body.expectedRevision);
  const correctionReason = body.correctionReason == null ? "" : String(body.correctionReason).trim();
   if (!MANUAL_TYPES.has(eventType) || !operationId || operationId.length > 128 || !title || title.length > 500 ||
     typeof body.description !== "string" || description.length > MAX_TEXT ||
    (correctionOf && (expectedRevision == null || !Number.isSafeInteger(expectedRevision) || expectedRevision < 1 || !correctionReason || correctionReason.length > 1000)) ||
    (eventAt && Number.isNaN(eventAt.getTime())) || (mileage != null && (!Number.isSafeInteger(mileage) || mileage < 0))) {
    res.status(400).json({ error: "eventType, operationId, title, and description are required; eventAt and mileage must be valid", code: "INVALID_HISTORY_EVENT" }); return;
  }
  const attachmentObjectPaths = Array.isArray(body.attachmentObjectPaths) ? body.attachmentObjectPaths : [];
  if (attachmentObjectPaths.some((path: unknown) => typeof path !== "string" || !path.startsWith("/objects/") || path.length > 500)) {
    res.status(400).json({ error: "Attachments must be authorized object references", code: "INVALID_ATTACHMENT" }); return;
  }
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId, true);
      await resolveAccessibleMotorcycle(tx, t, ownerId, String(req.params.motorcycleId));
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId))).for("update").limit(1))[0];
      if (!bike || bike.deletedAt) throw Object.assign(new Error("Not found"), { code: "MOTORCYCLE_NOT_FOUND" });
      if (mileage != null && mileage > Number(bike.currentMileage ?? bike.current_mileage)) {
        throw Object.assign(new Error("History mileage cannot exceed the motorcycle's authoritative current mileage"), { code: "INVALID_HISTORY_MILEAGE" });
      }
      for (const path of attachmentObjectPaths) {
        const authorized = (await tx.execute(sql`select 1 from motorcycle_documents where motorcycle_id=${bike.id} and storage_key=${path} union all select 1 from private_upload_claims where motorcycle_id=${bike.id} and owner_id=${ownerId} and object_path=${path} and consumed_at is null and expires_at > now() limit 1`)).rows[0];
        if (!authorized) throw Object.assign(new Error("Attachment is not authorized"), { code: "INVALID_ATTACHMENT" });
      }
      const clean = { eventType, operationId, title, description, eventAt: eventAt?.toISOString() ?? null, mileage, severity: body.severity == null ? null : String(body.severity).slice(0, 100), category: body.category == null ? null : String(body.category).slice(0, 100), attachmentObjectPaths, correctionOf: correctionOf ?? null, tombstone: Boolean(body.tombstone), correctionReason: body.correctionReason == null ? null : String(body.correctionReason).slice(0, 1000) };
      const receiptId = `history-event:${bike.id}:${operationId}`;
      const hash = requestHash({ ownerId, motorcycleId: bike.id, action: correctionOf ? "history.correct" : "history.create", request: clean });
      const claimed = await tx.insert(t.syncOperationsTable).values({ ownerId, operationId: receiptId, requestHash: hash, response: {} }).onConflictDoNothing({ target: [t.syncOperationsTable.ownerId, t.syncOperationsTable.operationId] }).returning();
      if (!claimed[0]) {
        const prior = (await tx.select().from(t.syncOperationsTable).where(and(eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId))).limit(1))[0];
        if (prior.requestHash !== hash) throw Object.assign(new Error("Operation ID was already used"), { code: "IDEMPOTENCY_HASH_MISMATCH" });
        return { replay: true, response: { ...(prior.response as any), idempotent: true } };
      }
      if (correctionOf) {
        const original = (await tx.execute(sql`${eventsCte(bike.id)} select source_record_id, event_type from events where event_id=${correctionOf} and source_type='MANUAL_HISTORY' limit 1`)).rows[0];
        if (!original) throw Object.assign(new Error("History event not found"), { code: "HISTORY_EVENT_NOT_FOUND" });
        if (original.event_type !== eventType) throw Object.assign(new Error("Correction eventType must match the original"), { code: "INVALID_HISTORY_EVENT" });
        clean.correctionOf = original.source_record_id;
        const target = (await tx.execute(sql`select id, revision from motorcycle_history_events where id=${clean.correctionOf} and motorcycle_id=${bike.id} for update`)).rows[0];
        if (!target) throw Object.assign(new Error("History event not found"), { code: "HISTORY_EVENT_NOT_FOUND" });
        if (Number(target.revision) !== expectedRevision) throw Object.assign(new Error("History event revision is stale"), { code: "STALE_HISTORY_EVENT" });
        const sibling = (await tx.execute(sql`select id from motorcycle_history_events where correction_of=${target.id} limit 1`)).rows[0];
        if (sibling) throw Object.assign(new Error("History event already has a correction"), { code: "CORRECTION_ALREADY_EXISTS" });
      }
      const id = randomUUID();
       const row = (await tx.insert(t.motorcycleHistoryEventsTable).values({ id, motorcycleId: bike.id, eventType, eventAt, mileage, title, description, severity: clean.severity, category: clean.category, attachmentObjectPaths, provenance: "OWNER_REPORTED", createdBy: ownerId, operationId, operationHash: hash, correctionOf: clean.correctionOf, tombstone: clean.tombstone, correctionReason: correctionOf ? correctionReason : clean.correctionReason }).returning())[0];
      await recordSyncChange(tx, t, { ownerId, entityType: "history-event" as any, entityId: id, revision: 1, payload: row });
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: correctionOf ? "history.corrected" : "history.created", entityType: "history-event", entityId: id, after: { eventType, correctionOf: clean.correctionOf, tombstone: clean.tombstone } });
      const response = { event: { ...eventDto({ event_id: eventId("MANUAL_HISTORY", id), event_type: eventType, source_type: "MANUAL_HISTORY", event_at: row.eventAt, mileage: row.mileage, title, summary: description, provenance: row.provenance, source_created_at: row.createdAt, details: { description, severity: row.severity, category: row.category, hasAttachment: row.attachmentObjectPaths.length > 0, attachmentCount: row.attachmentObjectPaths.length, tombstone: row.tombstone } }) }, idempotent: false };
      await tx.update(t.syncOperationsTable).set({ response }).where(and(eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId)));
      return { replay: false, response };
    });
    res.status(result.replay ? 200 : 201).json({ ...result.response, event: withMeasurementAdjudication(result.response.event, "history") });
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "MOTORCYCLE_NOT_FOUND" || error?.code === "HISTORY_EVENT_NOT_FOUND") { res.status(404).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "STALE_HISTORY_EVENT" || error?.code === "CORRECTION_ALREADY_EXISTS" || error?.code === "IDEMPOTENCY_HASH_MISMATCH") { res.status(409).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "INVALID_ATTACHMENT" || error?.code === "INVALID_HISTORY_EVENT" || error?.code === "INVALID_HISTORY_MILEAGE") { res.status(400).json({ error: error.message, code: error.code }); return; }
     req.log?.error({ error: error instanceof Error ? { message: error.message, stack: error.stack } : error, ownerId }, "History event write failed"); res.status(503).json({ error: "History unavailable", code: "HISTORY_UNAVAILABLE" });
  }
}

router.post("/motorcycles/:motorcycleId/history/events", (req, res) => writeManual(req, res));
router.post("/motorcycles/:motorcycleId/history/events/:eventId/correction", (req, res) => writeManual(req, res, req.params.eventId));

export default router;