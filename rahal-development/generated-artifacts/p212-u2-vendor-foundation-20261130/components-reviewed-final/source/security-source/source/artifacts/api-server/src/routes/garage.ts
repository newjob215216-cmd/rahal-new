import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { purgeHealthOutput } from "../lib/healthPurgeCompatibility";
import { enqueuePrivateObjectCleanup } from "../lib/privateObjectCleanup";
import { isPrivateObjectPath } from "../lib/objectStorage";
import {
  createRideOnce,
  normalizeResourceDates,
  runValidatedResourceTransaction,
  shouldApplyRideMileage,
  privateAttachmentClaimPath,
  validateRidePayload,
  ridePayloadHash,
} from "../lib/privateHistory";
import { recordAuditEvent, recordSyncChange, requestHash, type SyncEntityType } from "../lib/syncPrimitives";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { assertDeletionWriteAllowed, hasDeletionRequest } from "../lib/accountDeletionState";
import { hasForbiddenHealthEligibilityInput } from "../lib/healthEligibility";
import { MotorcycleIdentityCollisionError, insertMotorcycleWithIdentity } from "../lib/motorcycleIdentity";
import { assertGarageBikeAccessible, assertGarageCapacity, GarageCapacityError, GarageLockedError, garageBikeIsAccessible, lockGarageOwner, reconcileGarageClassifications } from "../lib/garageAccess";
import { manufacturerMetadata } from "../lib/manufacturerMetadata";
import { assertMaintenanceEvidence, assertMonotonicMaintenanceMileage, insertAuthoritativeMaintenanceRecord } from "../lib/maintenanceCommand";
import { isGarageConfigurationWritePath, rejectOwnerTruthUpgrade, withConfigurationTruth } from "../lib/configurationTruth";
import { assertEvidenceAuthorityInput, EvidenceAuthorityForbiddenError, evidenceResourceResponse, hasForbiddenEvidenceAuthorityInput, withEvidenceAuthority } from "../lib/evidenceAuthority";
import { assertOdometerAuthorityInput, OdometerAuthorityForbiddenError, rejectOdometerAuthorityInput, withOdometerAuthority } from "../lib/odometerAuthority";

const router: IRouter = Router();
router.use((req, res, next) => {
  // Maintenance/mileage commands retain their own validation and immutable
  // record error precedence; configuration guards must not intercept them.
  if (isGarageConfigurationWritePath(req.path)) {
    rejectOwnerTruthUpgrade(req, res, next);
  } else next();
});

function user(req: Request, res: Response) {
  const id = authenticatedUserId(req);
  if (!id) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  return id;
}

/** Do not reveal whether another rider's id exists. */
async function ownedMotorcycle(id: string, ownerId: string, tables: any) {
  return tables.db.transaction(async (tx: any) => {
    await lockGarageOwner(tx, tables, ownerId);
    const classification = await reconcileGarageClassifications(tx, tables, ownerId);
    const rows = await tx.select().from(tables.motorcyclesTable)
      .where(and(eq(tables.motorcyclesTable.id, id), eq(tables.motorcyclesTable.ownerId, ownerId), isNull(tables.motorcyclesTable.deletedAt))).limit(1);
    if (!rows[0]) return undefined;
    const bike = { ...rows[0], ...(classification.bikes.find((candidate: any) => candidate.id === rows[0].id) ?? {}) };
    if (bike.configurationId) {
      const configuration = (await tx.select({
        engineSize: tables.motorcycleConfigurationsTable.engineSize,
        variant: tables.motorcycleConfigurationsTable.variant,
        market: tables.motorcycleConfigurationsTable.market,
        language: tables.motorcycleConfigurationsTable.language,
      })
        .from(tables.motorcycleConfigurationsTable).where(eq(tables.motorcycleConfigurationsTable.id, bike.configurationId)).limit(1))[0];
      if (configuration) Object.assign(bike, configuration);
    }
    if (!garageBikeIsAccessible(classification, bike)) throw new GarageLockedError();
    return bike;
  });
}

async function privateObjectPaths(tx: any, motorcycleId: string): Promise<string[]> {
  const rows = (await tx.execute(sql`
    select image_url as path from motorcycles where id=${motorcycleId} and image_url is not null
    union all select storage_key from motorcycle_documents where motorcycle_id=${motorcycleId}
    union all select receipt_url from maintenance_records where motorcycle_id=${motorcycleId} and receipt_url is not null
    union all select photo_url from parts where motorcycle_id=${motorcycleId} and photo_url is not null
    union all select object_path from motorcycle_assets where motorcycle_id=${motorcycleId}
    union all select object_path from private_upload_claims where motorcycle_id=${motorcycleId}
    union all select jsonb_array_elements_text(attachment_object_paths) from motorcycle_history_events where motorcycle_id=${motorcycleId}
  `)).rows;
  return rows.map((row: any) => row.path).filter((path: unknown): path is string =>
    typeof path === "string" && isPrivateObjectPath(path));
}

async function lockSyncOwner(tx: any, tables: any, ownerId: string) {
  return lockGarageOwner(tx, tables, ownerId, true);
}

const resources: Record<string, { table: string; motorcycleField: string; writable: string[] }> = {
  rides: { table: "ridesTable", motorcycleField: "motorcycleId", writable: ["startedAt", "endedAt", "distanceKm", "durationSeconds", "averageSpeedKmh", "maxSpeedKmh", "route", "startLocation", "endLocation", "syncStatus", "clientRequestId"] },
  "maintenance-schedules": { table: "maintenanceSchedulesTable", motorcycleField: "motorcycleId", writable: ["name", "mileageInterval", "timeIntervalDays", "lastCompletedMileage", "lastCompletedAt", "nextMileage", "nextAt", "sourceId", "reminderThresholds"] },
  "maintenance-records": { table: "maintenanceRecordsTable", motorcycleField: "motorcycleId", writable: ["scheduleId", "completedMileage", "completedAt", "providerName", "verification", "partsUsed", "oilType", "cost", "notes", "receiptUrl"] },
  "fuel-logs": { table: "fuelLogsTable", motorcycleField: "motorcycleId", writable: ["liters", "price", "mileage", "fuelType", "recordedAt"] },
  expenses: { table: "expensesTable", motorcycleField: "motorcycleId", writable: ["category", "amount", "mileage", "description", "occurredAt"] },
  parts: { table: "partsTable", motorcycleField: "motorcycleId", writable: ["name", "brand", "partNumber", "installedAt", "installedMileage", "price", "photoUrl", "notes"] },
  documents: { table: "documentsTable", motorcycleField: "motorcycleId", writable: ["documentType", "name", "storageKey", "mimeType", "isPrivate"] },
};
const syncType = (resource: string): SyncEntityType => ({
  rides: "ride", "maintenance-schedules": "maintenance-schedule", "maintenance-records": "maintenance-record",
  "fuel-logs": "fuel-log", expenses: "expense", parts: "part", documents: "document",
}[resource] as SyncEntityType);

function fields(body: unknown, allowed: string[]) {
  const source = body && typeof body === "object" ? body as Record<string, unknown> : {};
  return Object.fromEntries(allowed.filter((key) => source[key] !== undefined).map((key) => [key, source[key]]));
}
class ResourceValidationError extends Error {}
class ResourceNotFoundError extends Error {}
class RevisionConflictError extends Error {}
class Phase7MaintenanceImmutableError extends Error {}

/**
 * New authority attempts precede parsing. Existing immutable-service precedence
 * still wins. Call only after existing motorcycle authorization; no proof lookup.
 * Ordinary legacy commands retain their original validation order.
 */
async function rejectResourceEligibilityBeforeParsing(req: Request, t: any, definition: typeof resources[string]) {
  if (!hasForbiddenHealthEligibilityInput(req.body)) return;
  const table = t[definition.table];
  const current = (await t.db.select().from(table).where(and(
    eq(table.id, req.params.id), eq(table.motorcycleId, req.params.motorcycleId),
  )).limit(1))[0];
  assertMutableMaintenanceRecord(String(req.params.resource), current);
  if (req.method !== "DELETE" && ["maintenance-records", "documents"].includes(String(req.params.resource))) assertEvidenceAuthorityInput(req.body);
  assertOdometerAuthorityInput(req.body);
}

function assertMutableMaintenanceRecord(resource: string, row: any) {
  if (resource !== "maintenance-records") return;
  const verification = String(row?.verification ?? "").toUpperCase();
  const authoritativeVerification = new Set(["VERIFIED", "DOCUMENT_VERIFIED", "WORKSHOP_VERIFIED"]).has(verification);
  const authoritativeProvenance = Boolean(row?.provenance && row.provenance !== "UNKNOWN");
  const completionIdentity = Boolean(
    row?.maintenanceRuleId || row?.maintenanceRuleKey || row?.maintenanceEventKey ||
    row?.completionOperationId || row?.calculationMetadata,
  );
  if (completionIdentity || row?.workshopId || authoritativeProvenance || authoritativeVerification) {
    throw new Phase7MaintenanceImmutableError("Authoritative maintenance records are append-only");
  }
}

function assertOwnerMaintenanceVerification(resource: string, value: Record<string, any>) {
  if (resource === "maintenance-records" && value.verification !== undefined && value.verification !== "owner_recorded") {
    throw new ResourceValidationError("Owner-created maintenance records must use owner_recorded verification");
  }
}

function expectedRevision(body: unknown): number {
  const value = body && typeof body === "object" ? (body as Record<string, unknown>).expectedRevision : undefined;
  if (!Number.isInteger(value) || (value as number) < 1) throw new ResourceValidationError("expectedRevision is required");
  return value as number;
}

/**
 * Bounded, opportunistic retention cleanup. It is intentionally independent
 * from billing/entitlement reconciliation: subscription expiry never reaches
 * this function. Identity reservations are not removed.
 */
export async function purgeExpiredDeletedMotorcycles(tables: any, limit = 20): Promise<number> {
  const boundedLimit = Math.max(1, Math.min(100, Math.floor(limit)));
  const candidates = (await tables.db.execute(sql`
    select id, owner_id from motorcycles
    where deleted_at is not null and purge_at is not null and purge_at <= now()
    order by purge_at asc
    limit ${boundedLimit}
  `)).rows as Array<{ id: string; owner_id: string }>;
  let purged = 0;
  for (const candidate of candidates) {
    await tables.db.transaction(async (tx: any) => {
      const bike = (await tx.execute(sql`select id from motorcycles where id=${candidate.id} and owner_id=${candidate.owner_id} and deleted_at is not null and purge_at <= now() for update`)).rows[0];
      if (!bike) return;
      await tx.execute(sql`select set_config('rahal.foundation_purge', 'on', true)`);
      await tx.execute(sql`select set_config('rahal.component_cleanup', 'on', true)`);
      const objectPaths = await privateObjectPaths(tx, candidate.id);
      await enqueuePrivateObjectCleanup(tx, objectPaths, { ownerScope: candidate.owner_id, objectType: "MOTORCYCLE_ATTACHMENT", reason: "GARAGE_RETENTION_PURGE" });
      await tx.execute(sql`delete from ai_messages where conversation_id in (select id from ai_conversations where motorcycle_id=${candidate.id} and owner_id=${candidate.owner_id})`);
      await tx.execute(sql`delete from ai_conversations where motorcycle_id=${candidate.id} and owner_id=${candidate.owner_id}`);
      await tx.execute(sql`delete from ai_media_requests where motorcycle_id=${candidate.id}`);
      await purgeHealthOutput(tx, tables, candidate.id, candidate.owner_id, "EXPIRED");
      await tx.execute(sql`delete from motorcycle_passport_shares where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_sale_listing_operations where listing_id in (select id from motorcycle_sale_listings where motorcycle_id=${candidate.id})`);
      await tx.execute(sql`delete from motorcycle_sale_listings where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_transfer_credentials where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_legacy_id_mappings where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`update motorcycle_sources set motorcycle_id=null where motorcycle_id=${candidate.id}`);
      // Foundation children must be removed before the motorcycle row. Assets
      // are retained only until this bounded tombstone purge is authorized.
      await tx.execute(sql`delete from motorcycle_evidence_links where motorcycle_id=${candidate.id}`);
      // Component history and private evidence associations are motorcycle
      // scoped. Drop dependent rows before component instances and ownerships.
      await tx.execute(sql`delete from component_evidence_links where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from component_transitions where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_components where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_mileage_corrections where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_mileage_events where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_profile_change_events where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_evidence where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_assets where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from private_upload_claims where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_documents where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from parts where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from expenses where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from fuel_logs where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from ride_attempt_audit where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from ride_sessions where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from rides where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from maintenance_records where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from maintenance_schedules where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_history_events where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from audit_logs where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from sync_entities where owner_id=${candidate.owner_id} and entity_id=${candidate.id}`);
      await tx.execute(sql`delete from sync_changes where owner_id=${candidate.owner_id} and entity_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycle_ownerships where motorcycle_id=${candidate.id}`);
      await tx.execute(sql`delete from motorcycles where id=${candidate.id} and owner_id=${candidate.owner_id} and deleted_at is not null`);
    });
    purged++;
  }
  return purged;
}

const attachmentField = (resource: string) =>
  resource === "documents" ? "storageKey" :
  resource === "maintenance-records" ? "receiptUrl" :
  resource === "parts" ? "photoUrl" : null;

async function consumeAttachmentClaim(db: any, t: any, ownerId: string, motorcycleId: string, path: string) {
  const rows = await db.update(t.uploadClaimsTable).set({ consumedAt: new Date() })
    .where(and(eq(t.uploadClaimsTable.ownerId, ownerId), eq(t.uploadClaimsTable.motorcycleId, motorcycleId), eq(t.uploadClaimsTable.objectPath, path), eq(t.uploadClaimsTable.status, "COMPLETED"), isNull(t.uploadClaimsTable.consumedAt), gt(t.uploadClaimsTable.expiresAt, new Date()))).returning({ id: t.uploadClaimsTable.id });
  return Boolean(rows[0]);
}

async function validateResourceValue(
  db: any,
  t: any,
  ownerId: string,
  motorcycleId: string,
  resource: string,
  value: Record<string, any>,
  current?: Record<string, any>,
) {
  if (value.scheduleId) {
    const rows = await db.select({ id: t.maintenanceSchedulesTable.id }).from(t.maintenanceSchedulesTable)
      .where(and(eq(t.maintenanceSchedulesTable.id, value.scheduleId), eq(t.maintenanceSchedulesTable.motorcycleId, motorcycleId))).limit(1);
    if (!rows[0]) throw new ResourceValidationError("Schedule does not belong to this motorcycle");
  }
  if (value.sourceId) {
    const rows = await db.select({ id: t.motorcycleSourcesTable.id }).from(t.motorcycleSourcesTable)
      .where(and(eq(t.motorcycleSourcesTable.id, value.sourceId), eq(t.motorcycleSourcesTable.motorcycleId, motorcycleId))).limit(1);
    if (!rows[0]) throw new ResourceValidationError("Source does not belong to this motorcycle");
  }
  const field = attachmentField(resource);
  if (!field || !Object.prototype.hasOwnProperty.call(value, field) || value[field] == null || value[field] === current?.[field]) return null;
  const path = value[field];
   if (!isPrivateObjectPath(path)) {
    throw new ResourceValidationError("Attachment must be uploaded for this motorcycle");
  }
  const claims = await db.select({ id: t.uploadClaimsTable.id }).from(t.uploadClaimsTable)
    .where(and(eq(t.uploadClaimsTable.ownerId, ownerId), eq(t.uploadClaimsTable.motorcycleId, motorcycleId), eq(t.uploadClaimsTable.objectPath, path), eq(t.uploadClaimsTable.status, "COMPLETED"), isNull(t.uploadClaimsTable.consumedAt), gt(t.uploadClaimsTable.expiresAt, new Date()))).limit(1);
  if (!claims[0]) throw new ResourceValidationError("Attachment must be uploaded for this motorcycle");
  return path;
}

router.get("/motorcycles", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  try {
    const t = await import("@workspace/db");
    const rows = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const classification = await reconcileGarageClassifications(tx, t, ownerId);
      const accessible = new Set(classification.bikes.filter((bike: any) => garageBikeIsAccessible(classification, bike)).map((bike: any) => bike.id));
      const rows = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt))))
        .filter((bike: any) => accessible.has(bike.id));
      const configs = rows.length ? await tx.select({
        configurationId: t.motorcycleConfigurationsTable.id,
        engineSize: t.motorcycleConfigurationsTable.engineSize,
        variant: t.motorcycleConfigurationsTable.variant,
        market: t.motorcycleConfigurationsTable.market,
        language: t.motorcycleConfigurationsTable.language,
      }).from(t.motorcycleConfigurationsTable).where(inArray(t.motorcycleConfigurationsTable.id, rows.map((row: any) => row.configurationId).filter(Boolean))) : [];
      const byId = new Map(configs.map((config: any) => [config.configurationId, config]));
      return rows.map((row: any) => ({ ...row, ...(byId.get(row.configurationId) ?? {}) }));
    });
      res.json(rows.map((row: any) => ({ ...withConfigurationTruth(row), manufacturerMetadata: manufacturerMetadata(row.manufacturer) })));
  } catch (error) { req.log?.error({ error, ownerId }, "List motorcycles failed"); res.status(503).json({ error: "Storage unavailable" }); return; }
});

router.post("/motorcycles", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  const body = structuredClone(req.body ?? {});
  if (hasForbiddenEvidenceAuthorityInput(body.initialService)) { res.status(403).json({ error: "Owner commands cannot assign evidence authority", code: "EVIDENCE_AUTHORITY_FORBIDDEN" }); return; }
  if (rejectOdometerAuthorityInput(body, res)) return;
  if (!body.manufacturer || !body.model || !Number.isInteger(Number(body.modelYear))) { res.status(400).json({ error: "manufacturer, model and modelYear are required" }); return; }
  if (body.currentMileage !== undefined && (!Number.isFinite(Number(body.currentMileage)) || Number(body.currentMileage) < 0)) { res.status(400).json({ error: "currentMileage must be a finite nonnegative number" }); return; }
  if (body.imageUrl != null) { res.status(400).json({ error: "Create the motorcycle before attaching its private image" }); return; }
  const suppliedId = typeof body.id === "string" ? body.id : undefined;
  const operationId = typeof body.operationId === "string" && body.operationId ? body.operationId : undefined;
  if (!suppliedId && !operationId) { res.status(400).json({ error: "id or operationId is required for retry-safe creation" }); return; }
  try {
    const t = await import("@workspace/db");
    const receiptId = operationId ? `motorcycle-create:${operationId}` : undefined;
    const bodyHash = receiptId ? requestHash({ kind: "motorcycle-create", body }) : undefined;
    const probeAbort = Symbol("D1 planned probe rollback");
    const runTransaction = (isProbe: boolean) => t.runD1Transaction(async (tx: any) => {
      if (!isProbe) await lockSyncOwner(tx, t, ownerId);
      if (receiptId && bodyHash) {
        const claimed = await tx.insert(t.syncOperationsTable).values({ ownerId, operationId: receiptId, requestHash: bodyHash, response: {} })
          .onConflictDoNothing({ target: [t.syncOperationsTable.ownerId, t.syncOperationsTable.operationId] }).returning();
        if (!claimed[0]) {
          const receipt = (await tx.select().from(t.syncOperationsTable).where(and(
            eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId),
          )).limit(1))[0];
          if (receipt.requestHash !== bodyHash) throw Object.assign(new Error("hash"), { hashMismatch: true });
          return { row: receipt.response, created: false, replayed: true };
        }
        if (isProbe) throw probeAbort;
      }
      const ownerState = (await tx.select().from(t.syncOwnerStateTable).where(eq(t.syncOwnerStateTable.ownerId, ownerId)).limit(1))[0];
      const access = await assertGarageCapacity(tx, t, ownerId);
      const garageAccessType = access.ownedMotorcycles < 1 + access.purchasedGarageSlots
        ? "OWNED" : "SUBSCRIPTION_ONLY";
       const id = suppliedId ?? randomUUID();
       let canonicalConfiguration: any = null;
       let configurationId: string | null = null;
       if (body.configurationId == null) {
         throw new ResourceValidationError("configurationId is required for new motorcycles");
       }
       if (body.configurationId != null) {
         const configuration = (await tx.select().from(t.motorcycleConfigurationsTable)
           .where(and(eq(t.motorcycleConfigurationsTable.id, String(body.configurationId)), eq(t.motorcycleConfigurationsTable.supported, true))).limit(1))[0];
         if (!configuration || !configuration.supported) throw Object.assign(new Error("Not yet supported"), { notYetSupported: true });
          const identity = (value: unknown) => String(value ?? "").trim().toLocaleLowerCase();
           const submittedIdentity = {
             manufacturer: body.manufacturer,
             model: body.model,
             modelYear: body.modelYear,
             variant: body.variant,
             market: body.market,
             language: body.language,
           };
           const catalogIdentity = {
             manufacturer: configuration.manufacturer,
             model: configuration.model,
             modelYear: configuration.modelYear,
             engineSize: configuration.engineSize,
             variant: configuration.variant,
             market: configuration.market,
             language: configuration.language,
           };
           if (Object.entries(submittedIdentity).some(([field, value]) =>
             value !== undefined && value !== null &&
             identity(value) !== identity(catalogIdentity[field as keyof typeof catalogIdentity]))) {
            throw Object.assign(new ResourceValidationError("Configuration identity does not match catalog"), {
              configurationValidation: true,
            });
          }
          canonicalConfiguration = configuration;
         configurationId = configuration.id;
       }
      const inserted = await insertMotorcycleWithIdentity({
        tx,
        tables: t,
        values: {
           id, ownerId, manufacturer: canonicalConfiguration.manufacturer,
           model: canonicalConfiguration.model, modelYear: canonicalConfiguration.modelYear,
           engineSize: canonicalConfiguration.engineSize,
           configurationId,
           identityType: configurationId ? "CATALOG" : "LEGACY_FREEFORM",
           currentMileage: String(Number(body.currentMileage ?? 0)), nickname: body.nickname ? String(body.nickname) : null,
           color: body.color == null ? null : String(body.color), plateNumber: body.plateNumber == null ? null : String(body.plateNumber),
           vin: body.vin == null ? null : String(body.vin),
           garageAccessType,
          imageUrl: body.imageUrl ? String(body.imageUrl) : null,
        },
      });
       const row = {
         ...inserted.row,
         engineSize: canonicalConfiguration.engineSize,
         variant: canonicalConfiguration.variant,
         market: canonicalConfiguration.market,
         language: canonicalConfiguration.language,
       };
      if (row.ownerId !== ownerId) throw new ResourceValidationError("Motorcycle ID is unavailable");
      if (inserted.created) {
        const initialMileage = Number(body.currentMileage ?? 0);
        const mileageOperationId = `motorcycle-create-mileage:${id}`;
        const mileageInserted = await tx.insert(t.motorcycleMileageEventsTable).values({
          id: randomUUID(), motorcycleId: row.id, ownerId, mileage: initialMileage.toFixed(1),
          source: "INITIAL_OWNER_REPORTED", provenance: "OWNER_REPORTED",
          operationId: mileageOperationId, operationHash: requestHash({ motorcycleId: row.id, mileage: initialMileage, source: "INITIAL_OWNER_REPORTED" }),
          recordedAt: new Date(),
        }).onConflictDoNothing({ target: [t.motorcycleMileageEventsTable.ownerId, t.motorcycleMileageEventsTable.operationId] }).returning({ id: t.motorcycleMileageEventsTable.id });
        if (!mileageInserted[0]) throw new Error("Initial mileage event already exists with a conflicting operation");
      }
       if (row.configurationId) {
         // Profile creation is server-side and idempotent; no owner is stored
         // on the reusable knowledge record.
         await tx.insert(t.motorcycleKnowledgeProfilesTable).values({
           id: randomUUID(), configurationId: row.configurationId, status: "PENDING",
         }).onConflictDoNothing({ target: t.motorcycleKnowledgeProfilesTable.configurationId });
       }
       // Optional first service is created in the same idempotent transaction as
       // the motorcycle, so a retried create cannot duplicate its history.
       const service = body.initialService && typeof body.initialService === "object" ? body.initialService : null;
       if (inserted.created && service) {
         const completedAt = new Date(String(service.completedAt ?? ""));
         const completedMileage = Number(service.completedMileage ?? body.currentMileage ?? 0);
         const performedWork = typeof service.performedWork === "string" ? service.performedWork.trim() : "";
         if (!Number.isFinite(completedMileage) || completedMileage < 0 || Number.isNaN(completedAt.getTime()) || !performedWork) {
           throw new ResourceValidationError("initialService requires completedAt and performedWork");
         }
         const mileage = Math.round(completedMileage);
         await assertMonotonicMaintenanceMileage(tx, id, mileage, Number(row.currentMileage ?? body.currentMileage ?? 0));
         const evidence = assertMaintenanceEvidence({ evidenceTier: "SELF_REPORTED", now: new Date() });
         await insertAuthoritativeMaintenanceRecord(tx, t, {
           motorcycleId: id, completedMileage: mileage, completedAt, performedWork,
           providerName: service.providerName == null ? null : String(service.providerName),
           notes: service.notes == null ? null : String(service.notes),
           evidenceTier: evidence.evidenceTier, receiptDate: null,
           completionOperationId: receiptId ? `${receiptId}:initial-service` : null,
           provenance: "SELF_REPORTED",
         });
       }
      if (inserted.created) await recordSyncChange(tx, t, { ownerId, entityType: "motorcycle", entityId: id, revision: row.revision, payload: row });
      if (receiptId) await tx.update(t.syncOperationsTable).set({ response: row }).where(and(
        eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId),
      ));
      return { row, created: inserted.created, replayed: false };
    });
    let result: any;
    try {
      result = await runTransaction(Boolean(receiptId));
    } catch (error) {
      if (error !== probeAbort) throw error;
      result = await runTransaction(false);
    }
    res.status(result.created ? 201 : 200).json(withConfigurationTruth(result.row));
  } catch (error: any) { if (error?.notYetSupported) { res.status(409).json({ error: "Not yet supported", code: "NOT_YET_SUPPORTED" }); return; } if (error?.hashMismatch) { res.status(409).json({ error: "Operation ID was already used with a different request", code: "IDEMPOTENCY_HASH_MISMATCH" }); return; } if (error instanceof GarageCapacityError) { res.status(409).json({ error: error.message, code: error.code }); return; } if (error?.configurationValidation) { res.status(400).json({ error: error.message, code: "CONFIGURATION_IDENTITY_MISMATCH" }); return; } if (error instanceof ResourceValidationError || error instanceof MotorcycleIdentityCollisionError) { res.status(409).json({ error: "Motorcycle ID is unavailable" }); return; } req.log?.error({ error, ownerId }, "Create motorcycle failed"); res.status(503).json({ error: "Storage unavailable" }); return; }
});

router.get("/motorcycles/recently-deleted", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  try {
    const t = await import("@workspace/db");
    await purgeExpiredDeletedMotorcycles(t);
    const rows = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      return tx.select().from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.ownerId, ownerId), sql`${t.motorcyclesTable.deletedAt} is not null`,
      )).orderBy(t.motorcyclesTable.deletedAt);
    });
    const now = Date.now();
    res.json(rows.map((row: any) => ({
      ...withConfigurationTruth(row),
      daysRemaining: Math.max(0, Math.ceil((new Date(row.purgeAt ?? now).getTime() - now) / (24 * 60 * 60 * 1000))),
    })));
  } catch (error) {
    req.log?.error({ error, ownerId }, "Recently deleted motorcycles failed");
    res.status(503).json({ error: "Storage unavailable" });
  }
});

router.get("/motorcycles/:motorcycleId", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  try { const t = await import("@workspace/db"); const row = await ownedMotorcycle(req.params.motorcycleId, ownerId, t); if (!row) { res.status(404).json({ error: "Not found" }); return; } res.json(withConfigurationTruth(row)); }
  catch (error) { if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; } req.log?.error({ error, ownerId }, "Get motorcycle failed"); res.status(503).json({ error: "Storage unavailable" }); return; }
});

router.patch("/motorcycles/:motorcycleId", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  if (rejectOdometerAuthorityInput(req.body, res)) return;
  try {
    const t = await import("@workspace/db"); const existing = await ownedMotorcycle(req.params.motorcycleId, ownerId, t);
    if (!existing) { res.status(404).json({ error: "Not found" }); return; }
    const revision = expectedRevision(req.body);
    const bodyKeys = Object.keys(req.body ?? {}).filter((key) => key !== "expectedRevision" && key !== "reason");
    const immutableIdentityFields = ["manufacturer", "model", "modelYear", "variant", "market", "configurationId", "engineSize", "identityType", "rahalMotorcycleId"];
    if (bodyKeys.some((key) => immutableIdentityFields.includes(key))) {
      throw Object.assign(new ResourceValidationError("Catalog motorcycle identity is immutable"), { code: "CATALOG_IDENTITY_IMMUTABLE" });
    }
    const allowedProfileFields = ["nickname", "color", "description", "plateNumber", "vin"];
    if (bodyKeys.some((key) => !allowedProfileFields.includes(key))) {
      throw Object.assign(new ResourceValidationError("Only nickname, color, description, VIN, and plate are editable"), { code: "PROFILE_FIELD_IMMUTABLE" });
    }
    const patch = fields(req.body, allowedProfileFields);
    if (!Object.keys(patch).length) throw new ResourceValidationError("At least one profile field is required");
    for (const [field, value] of Object.entries(patch)) {
      if (value !== null && typeof value !== "string") throw new ResourceValidationError(`${field} must be a string or null`);
      if (typeof value === "string" && value.length > (field === "description" ? 2000 : 200)) throw new ResourceValidationError(`${field} is too long`);
    }
    const row = await runValidatedResourceTransaction({
      transaction: (work) => t.db.transaction(work),
      validate: async (tx: any) => {
        await lockSyncOwner(tx, t, ownerId);
        const lockedBike = (await tx.select().from(t.motorcyclesTable).where(and(
          eq(t.motorcyclesTable.id, existing.id), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
        )).limit(1))[0];
        if (!lockedBike) throw new ResourceNotFoundError("Not found");
        await assertGarageBikeAccessible(tx, t, ownerId, lockedBike);
        if (!Object.entries(patch).some(([field, value]) => String(value ?? "") !== String((lockedBike as any)[field] ?? ""))) {
          throw new ResourceValidationError("No profile fields changed");
        }
        return null;
      },
       write: async (tx: any) => {
          const row = (await tx.update(t.motorcyclesTable).set({ ...patch, updatedAt: new Date(), revision: revision + 1 }).where(and(eq(t.motorcyclesTable.id, existing.id), eq(t.motorcyclesTable.ownerId, ownerId), eq(t.motorcyclesTable.revision, revision))).returning())[0];
          if (!row) throw new RevisionConflictError("Revision is stale");
         const changes = Object.entries(patch).filter(([field, value]) => String(value ?? "") !== String((existing as any)[field] ?? ""));
         if (changes.length) await tx.insert(t.motorcycleProfileChangeEventsTable).values(changes.map(([field, value]) => ({
           id: randomUUID(), motorcycleId: existing.id, ownerId, actorId: ownerId, fieldName: field,
           beforeValue: (existing as any)[field] == null ? null : String((existing as any)[field]),
           afterValue: value == null ? null : String(value), reason: typeof req.body?.reason === "string" ? req.body.reason.slice(0, 500) : null,
           revision: row.revision,
         })));
         await recordSyncChange(tx, t, { ownerId, entityType: "motorcycle", entityId: existing.id, revision: row.revision, payload: row });
         return row;
       },
      consumeClaim: async () => true,
    });
    res.json(withConfigurationTruth(row));
  } catch (error: any) { if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; } if (error instanceof RevisionConflictError) { res.status(409).json({ error: error.message, code: "REVISION_CONFLICT" }); return; } if (error instanceof ResourceValidationError || (error instanceof Error && error.message.includes("upload claim"))) { const code = (error as any).code; res.status(code ? 409 : 400).json({ error: error.message, ...(code ? { code } : {}) }); return; } req.log?.error({ error, ownerId }, "Update motorcycle failed"); res.status(503).json({ error: "Storage unavailable" }); return; }
});

router.post("/motorcycles/:motorcycleId/mileage-events", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  if (hasForbiddenEvidenceAuthorityInput(req.body)) { res.status(403).json({ error: "Owner commands cannot assign evidence authority", code: "EVIDENCE_AUTHORITY_FORBIDDEN" }); return; }
  if (rejectOdometerAuthorityInput(req.body, res)) return;
  const mileage = Number(req.body?.mileage);
  const operationId = typeof req.body?.operationId === "string" && req.body.operationId.trim() ? req.body.operationId.trim() : "";
  const source = String(req.body?.source ?? "MANUAL_ENTRY");
  const provenance = String(req.body?.provenance ?? "OWNER_REPORTED");
  if (!Number.isFinite(mileage) || mileage < 0 || !operationId || !["MANUAL_ENTRY", "INITIAL_OWNER_REPORTED", "DOCUMENTED", "UNKNOWN"].includes(source) || !["OWNER_REPORTED", "DOCUMENT_PROVIDED", "UNKNOWN"].includes(provenance)) { res.status(400).json({ error: "Invalid mileage, operationId, source, or provenance" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const row = await t.db.transaction(async (tx: any) => {
      await lockSyncOwner(tx, t, ownerId);
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt))).limit(1))[0];
      if (!bike) throw new ResourceNotFoundError("Not found");
      let evidenceId = req.body?.evidenceId ?? null;
      const prior = (await tx.select().from(t.motorcycleMileageEventsTable).where(and(eq(t.motorcycleMileageEventsTable.ownerId, ownerId), eq(t.motorcycleMileageEventsTable.operationId, operationId))).limit(1))[0];
      const operationHash = requestHash({ motorcycleId: bike.id, mileage, source, provenance, evidenceId, originEventId: req.body?.originEventId ?? null });
      if (prior) {
        if (prior.operationHash !== operationHash || prior.motorcycleId !== bike.id) throw Object.assign(new Error("Operation ID was already used with a different mileage event"), { hashMismatch: true });
        return prior;
      }
      if (evidenceId) {
        const evidence = (await tx.select({ id: t.motorcycleEvidenceTable.id }).from(t.motorcycleEvidenceTable).where(and(eq(t.motorcycleEvidenceTable.id, evidenceId), eq(t.motorcycleEvidenceTable.ownerId, ownerId), eq(t.motorcycleEvidenceTable.motorcycleId, bike.id))).limit(1))[0];
        if (!evidence) throw new ResourceValidationError("Evidence does not belong to this motorcycle");
      }
      const event = { id: randomUUID(), motorcycleId: bike.id, ownerId, mileage: mileage.toFixed(1), source, provenance, evidenceId, operationId, operationHash, originEventId: req.body?.originEventId ?? null, recordedAt: new Date() };
      if (Number.isNaN(event.recordedAt.getTime())) throw new ResourceValidationError("Invalid recordedAt");
      return (await tx.insert(t.motorcycleMileageEventsTable).values(event).returning())[0];
    });
    res.status(201).json(withEvidenceAuthority(row, "mileage_event"));
  } catch (error: any) {
    if (error instanceof ResourceNotFoundError) { res.status(404).json({ error: error.message }); return; }
    if (error instanceof ResourceValidationError) {
      const status = error.message.includes("previousMileage") ? 409 : 400;
      res.status(status).json({ error: error.message, ...(status === 409 ? { code: "MILEAGE_CONFLICT" } : {}) }); return;
    }
    if (error?.hashMismatch) { res.status(409).json({ error: error.message, code: "IDEMPOTENCY_HASH_MISMATCH" }); return; }
    req.log?.error({ error, ownerId }, "Mileage event failed"); res.status(503).json({ error: "Storage unavailable" });
  }
});

router.post("/motorcycles/:motorcycleId/mileage-corrections", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  if (hasForbiddenEvidenceAuthorityInput(req.body)) { res.status(403).json({ error: "Owner commands cannot assign evidence authority", code: "EVIDENCE_AUTHORITY_FORBIDDEN" }); return; }
  if (rejectOdometerAuthorityInput(req.body, res)) return;
  if (req.body && Object.hasOwn(req.body, "status") &&
    rejectOdometerAuthorityInput({ correctionStatus: req.body.status }, res)) return;
  const previousMileage = Number(req.body?.previousMileage);
  const correctedMileage = Number(req.body?.correctedMileage);
  const operationId = typeof req.body?.operationId === "string" && req.body.operationId.trim() ? req.body.operationId.trim() : "";
  if (![previousMileage, correctedMileage].every((value) => Number.isFinite(value) && value >= 0) || !operationId || typeof req.body?.reason !== "string" || !req.body.reason.trim()) {
    res.status(400).json({ error: "Nonnegative previousMileage, correctedMileage, operationId, and reason are required" }); return;
  }
  try {
    const t: any = await import("@workspace/db");
    const row = await t.db.transaction(async (tx: any) => {
      await lockSyncOwner(tx, t, ownerId);
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt))).limit(1))[0];
      if (!bike) throw new ResourceNotFoundError("Not found");
      const prior = (await tx.select().from(t.motorcycleMileageCorrectionsTable).where(and(eq(t.motorcycleMileageCorrectionsTable.ownerId, ownerId), eq(t.motorcycleMileageCorrectionsTable.operationId, operationId))).limit(1))[0];
      const operationHash = requestHash({ motorcycleId: bike.id, previousMileage, correctedMileage, reason: req.body.reason, source: req.body.source ?? "UNKNOWN", evidenceId: req.body?.evidenceId ?? null, originEventId: req.body?.originEventId ?? null });
      if (prior) {
        if (prior.operationHash !== operationHash || prior.motorcycleId !== bike.id) throw Object.assign(new Error("Operation ID was already used with a different mileage correction"), { hashMismatch: true });
        return prior;
      }
      if (Math.abs(Number(bike.currentMileage) - previousMileage) > 0.05) throw new ResourceValidationError("previousMileage must match current mileage");
      let evidenceId = req.body?.evidenceId ?? null;
      if (evidenceId) {
        const evidence = (await tx.select({ id: t.motorcycleEvidenceTable.id }).from(t.motorcycleEvidenceTable).where(and(eq(t.motorcycleEvidenceTable.id, evidenceId), eq(t.motorcycleEvidenceTable.ownerId, ownerId), eq(t.motorcycleEvidenceTable.motorcycleId, bike.id))).limit(1))[0];
        if (!evidence) throw new ResourceValidationError("Evidence does not belong to this motorcycle");
      }
      return (await tx.insert(t.motorcycleMileageCorrectionsTable).values({
        id: randomUUID(), motorcycleId: bike.id, ownerId, previousMileage: previousMileage.toFixed(1), correctedMileage: correctedMileage.toFixed(1),
        reason: req.body.reason.slice(0, 2000), source: ["MANUAL_ENTRY", "DOCUMENTED", "UNKNOWN"].includes(String(req.body.source ?? "UNKNOWN")) ? String(req.body.source ?? "UNKNOWN") : "UNKNOWN", evidenceId, originEventId: req.body.originEventId ?? null, operationId, operationHash, revision: bike.revision, createdBy: ownerId,
      }).returning())[0];
    });
    res.status(201).json(withEvidenceAuthority(row, "mileage_correction"));
  } catch (error: any) {
    if (error instanceof ResourceNotFoundError) { res.status(404).json({ error: error.message }); return; }
    if (error instanceof ResourceValidationError) {
      const status = error.message.includes("previousMileage") ? 409 : 400;
      res.status(status).json({ error: error.message, ...(status === 409 ? { code: "MILEAGE_CONFLICT" } : {}) }); return;
    }
    if (error?.hashMismatch) { res.status(409).json({ error: error.message, code: "IDEMPOTENCY_HASH_MISMATCH" }); return; }
    req.log?.error({ error, ownerId }, "Mileage correction failed"); res.status(503).json({ error: "Storage unavailable" });
  }
});

router.post("/motorcycles/:motorcycleId/photo", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  const claimId = typeof req.body?.claimId === "string" ? req.body.claimId : "";
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId : "";
  let expected: number;
  try { expected = expectedRevision(req.body); } catch { expected = 0; }
  if (!claimId || !operationId || expected < 1) { res.status(400).json({ error: "claimId, operationId, and expectedRevision are required" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockSyncOwner(tx, t, ownerId);
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt))).limit(1))[0];
      if (!bike) throw new ResourceNotFoundError("Not found");
      const operationHash = requestHash({ motorcycleId: bike.id, claimId, expectedRevision: expected });
      const claimed = await tx.insert(t.syncOperationsTable).values({
        ownerId, operationId: `photo-attach:${operationId}`, requestHash: operationHash, response: {},
      }).onConflictDoNothing({ target: [t.syncOperationsTable.ownerId, t.syncOperationsTable.operationId] }).returning();
      if (!claimed[0]) {
        const receipt = (await tx.select().from(t.syncOperationsTable).where(and(
          eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, `photo-attach:${operationId}`),
        )).limit(1))[0];
        if (receipt.requestHash !== operationHash) throw Object.assign(new Error("Operation ID was already used with a different photo request"), { hashMismatch: true });
        return receipt.response ?? {};
      }
      if (bike.revision !== expected) throw new RevisionConflictError("Revision is stale");
      const claim = (await tx.select().from(t.uploadClaimsTable).where(and(eq(t.uploadClaimsTable.id, claimId), eq(t.uploadClaimsTable.ownerId, ownerId), eq(t.uploadClaimsTable.motorcycleId, bike.id), eq(t.uploadClaimsTable.status, "COMPLETED"), isNull(t.uploadClaimsTable.consumedAt), gt(t.uploadClaimsTable.expiresAt, new Date()))).limit(1))[0];
      if (!claim) throw Object.assign(new ResourceValidationError("Completed upload claim is required"), { code: "UPLOAD_CLAIM_INVALID" });
      if (!["image/jpeg", "image/png", "image/webp"].includes(String(claim.detectedMimeType ?? claim.mimeType))) {
        throw Object.assign(new ResourceValidationError("Primary photo must be JPEG, PNG, or WEBP"), { code: "PHOTO_MIME_INVALID" });
      }
      const old = (await tx.select().from(t.motorcycleAssetsTable).where(and(eq(t.motorcycleAssetsTable.motorcycleId, bike.id), eq(t.motorcycleAssetsTable.kind, "PHOTO"), eq(t.motorcycleAssetsTable.isPrimary, true), eq(t.motorcycleAssetsTable.status, "ACTIVE"))).limit(1))[0];
      if (old) {
        const retentionUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await tx.update(t.motorcycleAssetsTable).set({ isPrimary: false, status: "REPLACED", replacedAt: new Date(), retentionUntil }).where(eq(t.motorcycleAssetsTable.id, old.id));
        await enqueuePrivateObjectCleanup(tx, [old.objectPath], { ownerScope: ownerId, objectType: "PHOTO", reason: "PHOTO_REPLACED", nextRetryAt: retentionUntil });
      }
      const asset = (await tx.insert(t.motorcycleAssetsTable).values({
        id: randomUUID(), ownerId, motorcycleId: bike.id, uploadClaimId: claim.id, operationId, operationHash, kind: "PHOTO", objectPath: claim.objectPath,
        requestedMimeType: claim.mimeType, detectedMimeType: claim.detectedMimeType, declaredSize: claim.declaredSize, actualSize: claim.actualSize,
        providerGeneration: claim.providerGeneration, isPrimary: true, status: "ACTIVE",
      }).returning())[0];
      const row = (await tx.update(t.motorcyclesTable).set({ imageUrl: claim.objectPath, updatedAt: new Date(), revision: bike.revision + 1 }).where(and(eq(t.motorcyclesTable.id, bike.id), eq(t.motorcyclesTable.revision, bike.revision))).returning())[0];
      if (!row) throw new RevisionConflictError("Revision is stale");
      await tx.update(t.uploadClaimsTable).set({ consumedAt: new Date(), status: "CONSUMED" }).where(and(eq(t.uploadClaimsTable.id, claim.id), eq(t.uploadClaimsTable.status, "COMPLETED"), isNull(t.uploadClaimsTable.consumedAt)));
      await tx.insert(t.motorcycleProfileChangeEventsTable).values({ id: randomUUID(), motorcycleId: bike.id, ownerId, actorId: ownerId, fieldName: "photoAsset", beforeValue: old?.objectPath ?? bike.imageUrl ?? null, afterValue: claim.objectPath, reason: "PHOTO_REPLACED", revision: row.revision });
      await recordSyncChange(tx, t, { ownerId, entityType: "motorcycle", entityId: bike.id, revision: row.revision, payload: row });
      const result = { asset, revision: row.revision };
      await tx.update(t.syncOperationsTable).set({ response: result }).where(and(
        eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, `photo-attach:${operationId}`),
      ));
      return result;
    });
    res.status(201).json(result);
  } catch (error: any) {
    if (error instanceof ResourceNotFoundError) { res.status(404).json({ error: error.message }); return; }
    if (error instanceof RevisionConflictError || error instanceof ResourceValidationError || error?.code === "UPLOAD_CLAIM_INVALID" || error?.hashMismatch) { res.status(409).json({ error: error.message, code: error.code ?? "IDEMPOTENCY_HASH_MISMATCH" }); return; }
    req.log?.error({ error, ownerId }, "Photo attach failed"); res.status(503).json({ error: "Storage unavailable" });
  }
});

router.delete("/motorcycles/:motorcycleId/photo", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  let expected: number;
  try { expected = expectedRevision(req.body); } catch { expected = 0; }
  if (expected < 1 || typeof req.body?.operationId !== "string" || !req.body.operationId) { res.status(400).json({ error: "operationId and expectedRevision are required" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const row = await t.db.transaction(async (tx: any) => {
      await lockSyncOwner(tx, t, ownerId);
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt))).limit(1))[0];
      if (!bike) throw new ResourceNotFoundError("Not found");
      const removeHash = requestHash({ motorcycleId: bike.id, operationId: req.body.operationId, expectedRevision: expected });
      const receiptId = `photo-remove:${req.body.operationId}`;
      const claimed = await tx.insert(t.syncOperationsTable).values({
        ownerId, operationId: receiptId, requestHash: removeHash, response: {},
      }).onConflictDoNothing({ target: [t.syncOperationsTable.ownerId, t.syncOperationsTable.operationId] }).returning();
      if (!claimed[0]) {
        const receipt = (await tx.select().from(t.syncOperationsTable).where(and(
          eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId),
        )).limit(1))[0];
        if (receipt.requestHash !== removeHash) throw Object.assign(new Error("Operation ID was already used with a different photo request"), { hashMismatch: true });
        return receipt.response ?? {};
      }
      if (bike.revision !== expected) throw new RevisionConflictError("Revision is stale");
      const old = (await tx.select().from(t.motorcycleAssetsTable).where(and(eq(t.motorcycleAssetsTable.motorcycleId, bike.id), eq(t.motorcycleAssetsTable.kind, "PHOTO"), eq(t.motorcycleAssetsTable.isPrimary, true), eq(t.motorcycleAssetsTable.status, "ACTIVE"))).limit(1))[0];
      if (old) {
        const retentionUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await tx.update(t.motorcycleAssetsTable).set({ isPrimary: false, status: "REMOVED", removedAt: new Date(), retentionUntil }).where(eq(t.motorcycleAssetsTable.id, old.id));
        await enqueuePrivateObjectCleanup(tx, [old.objectPath], { ownerScope: ownerId, objectType: "PHOTO", reason: "PHOTO_REMOVED", nextRetryAt: retentionUntil });
      }
      const updated = (await tx.update(t.motorcyclesTable).set({ imageUrl: null, updatedAt: new Date(), revision: bike.revision + 1 }).where(and(eq(t.motorcyclesTable.id, bike.id), eq(t.motorcyclesTable.revision, bike.revision))).returning())[0];
      if (!updated) throw new RevisionConflictError("Revision is stale");
      if (old || bike.imageUrl) await tx.insert(t.motorcycleProfileChangeEventsTable).values({ id: randomUUID(), motorcycleId: bike.id, ownerId, actorId: ownerId, fieldName: "photoAsset", beforeValue: old?.objectPath ?? bike.imageUrl, afterValue: null, reason: "PHOTO_REMOVED", revision: updated.revision });
      await recordSyncChange(tx, t, { ownerId, entityType: "motorcycle", entityId: bike.id, revision: updated.revision, payload: updated });
      await tx.update(t.syncOperationsTable).set({ response: updated }).where(and(
        eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId),
      ));
      return updated;
    });
    res.json(row);
  } catch (error: any) {
    if (error instanceof ResourceNotFoundError) { res.status(404).json({ error: error.message }); return; }
    if (error instanceof RevisionConflictError || error instanceof ResourceValidationError || error?.hashMismatch) { res.status(409).json({ error: error.message, code: (error as any).code ?? (error?.hashMismatch ? "IDEMPOTENCY_HASH_MISMATCH" : "REVISION_CONFLICT") }); return; }
    req.log?.error({ error, ownerId }, "Photo removal failed"); res.status(503).json({ error: "Storage unavailable" });
  }
});

router.delete("/motorcycles/:motorcycleId", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  if (rejectOdometerAuthorityInput(req.body, res)) return;
  try {
    const t: any = await import("@workspace/db");
    const revision = expectedRevision(req.body);
    await t.db.transaction(async (tx: any) => {
      await lockSyncOwner(tx, t, ownerId);
      const ownerState = (await tx.select().from(t.syncOwnerStateTable).where(eq(t.syncOwnerStateTable.ownerId, ownerId)).limit(1))[0];
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId))).limit(1))[0];
      if (!bike) throw new ResourceNotFoundError("Not found");
        // Tombstones remain queryable for convergence but are no longer a
        // live garage resource. Preserve the historical stale-delete
        // contract instead of classifying the deleted row as locked.
        if (bike.deletedAt) throw new RevisionConflictError("Revision is stale");
       await assertGarageBikeAccessible(tx, t, ownerId, bike);
       const deletedAt = new Date();
       const purgeAt = new Date(deletedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
       const row = (await tx.update(t.motorcyclesTable).set({
         deletedAt, purgeAt, updatedAt: deletedAt, revision: revision + 1,
       }).where(and(eq(t.motorcyclesTable.id, bike.id), eq(t.motorcyclesTable.ownerId, ownerId), eq(t.motorcyclesTable.revision, revision))).returning())[0];
       if (!row) throw new RevisionConflictError("Revision is stale");
       // Revoke public representations immediately, while retaining all
       // private child rows for restoration during the recovery window.
       await tx.execute(sql`update motorcycle_passport_shares set revoked_at=coalesce(revoked_at, now()), updated_at=now() where motorcycle_id=${bike.id}`);
       await tx.execute(sql`update motorcycle_sale_listings set status='ARCHIVED', updated_at=now() where motorcycle_id=${bike.id} and status='ACTIVE'`);
       await tx.execute(sql`update motorcycle_transfer_credentials set status='REVOKED', revoked_at=coalesce(revoked_at, now()), updated_at=now() where motorcycle_id=${bike.id} and status='ACTIVE'`);
       await recordSyncChange(tx, t, { ownerId, entityType: "motorcycle", entityId: bike.id, revision: row.revision, payload: row, deletedAt: row.deletedAt, clearEpoch: ownerState.clearEpoch });
       await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: "MOTORCYCLE_TRASHED", entityType: "motorcycle", entityId: bike.id, before: { deletedAt: null }, after: { deletedAt, purgeAt } });
    });
    res.status(204).send();
  }
  catch (error) { if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; } if (error instanceof ResourceNotFoundError) { res.status(404).json({ error: "Not found" }); return; } if (error instanceof RevisionConflictError) { res.status(409).json({ error: error.message, code: "REVISION_CONFLICT" }); return; } if (error instanceof ResourceValidationError) { res.status(400).json({ error: error.message }); return; } req.log?.error({ error, ownerId }, "Delete motorcycle failed"); res.status(503).json({ error: "Storage unavailable" }); return; }
});

router.post("/motorcycles/:motorcycleId/restore", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  if (rejectOdometerAuthorityInput(req.body, res)) return;
  try {
    const t = await import("@workspace/db");
    const revision = expectedRevision(req.body);
    const row = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const pendingDeletion = await hasDeletionRequest(tx, ownerId);
      if (pendingDeletion && req.body?.deletionRecovery !== true) await assertDeletionWriteAllowed(tx, ownerId);
      if (!pendingDeletion && req.body?.deletionRecovery === true) {
        throw new ResourceNotFoundError("Deletion recovery requires a pending deletion request");
      }
      const ownerState = (await tx.select().from(t.syncOwnerStateTable).where(eq(t.syncOwnerStateTable.ownerId, ownerId)).limit(1))[0];
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId),
      )).limit(1))[0];
      if (!bike || !bike.deletedAt) throw new ResourceNotFoundError("Not found");
      if (bike.revision !== revision) throw new RevisionConflictError("Revision is stale");
      if (!bike.purgeAt || new Date(bike.purgeAt).getTime() <= Date.now()) throw new ResourceNotFoundError("Recovery period expired");
      const access = await assertGarageCapacity(tx, t, ownerId);
      const garageAccessType = access.ownedMotorcycles < 1 + access.purchasedGarageSlots
        ? "OWNED" : "SUBSCRIPTION_ONLY";
      const restored = (await tx.update(t.motorcyclesTable).set({
        deletedAt: null, purgeAt: null, garageAccessType, updatedAt: new Date(), revision: revision + 1,
      }).where(and(eq(t.motorcyclesTable.id, bike.id), eq(t.motorcyclesTable.ownerId, ownerId), eq(t.motorcyclesTable.revision, revision))).returning())[0];
      if (!restored) throw new RevisionConflictError("Revision is stale");
      await recordSyncChange(tx, t, { ownerId, entityType: "motorcycle", entityId: bike.id, revision: restored.revision, payload: restored, clearEpoch: ownerState.clearEpoch });
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: "MOTORCYCLE_RESTORED", entityType: "motorcycle", entityId: bike.id, before: { deletedAt: bike.deletedAt }, after: { deletedAt: null } });
      return restored;
    });
    res.json(withOdometerAuthority(row, "motorcycle"));
  } catch (error) {
    if (error instanceof ResourceNotFoundError) { res.status(404).json({ error: error.message, code: "MOTORCYCLE_NOT_FOUND" }); return; }
    if (error instanceof RevisionConflictError) { res.status(409).json({ error: error.message, code: "REVISION_CONFLICT" }); return; }
    if (error instanceof GarageCapacityError) { res.status(409).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, ownerId }, "Restore motorcycle failed");
    res.status(503).json({ error: "Storage unavailable" });
  }
});

router.delete("/motorcycles/:motorcycleId/permanent", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return;
  if (rejectOdometerAuthorityInput(req.body, res)) return;
  if (req.body?.confirmation !== "DELETE") { res.status(400).json({ error: "Exact confirmation DELETE is required", code: "CONFIRMATION_REQUIRED" }); return; }
  try {
    const t = await import("@workspace/db");
    const revision = expectedRevision(req.body);
    await t.db.transaction(async (tx: any) => {
      // Permanent deletion must not initialize or repair owner state.
      const owner = (await tx.execute(sql`
        select owner_id from sync_owner_state where owner_id=${ownerId} for update
      `)).rows;
      if (owner.length !== 1 || owner[0].owner_id !== ownerId) {
        throw new Error("Existing deletion owner state is unavailable");
      }
      await assertDeletionWriteAllowed(tx, ownerId);
      const bike = (await tx.select({
        id: t.motorcyclesTable.id,
        ownerId: t.motorcyclesTable.ownerId,
        revision: t.motorcyclesTable.revision,
        rahalMotorcycleId: t.motorcyclesTable.rahalMotorcycleId,
        // Preserve PostgreSQL precision for the final lifecycle predicate.
        deletedAt: sql<string | null>`${t.motorcyclesTable.deletedAt}::text`,
        purgeAt: sql<string | null>`${t.motorcyclesTable.purgeAt}::text`,
      }).from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId),
      )).for("update").limit(1))[0];
      if (!bike || !bike.deletedAt) throw new ResourceNotFoundError("Not found");
      if (bike.revision !== revision) throw new RevisionConflictError("Revision is stale");
      const objectPaths = await privateObjectPaths(tx, bike.id);
      await enqueuePrivateObjectCleanup(tx, objectPaths, { ownerScope: ownerId, objectType: "MOTORCYCLE_ATTACHMENT", reason: "GARAGE_PERMANENT_PURGE" });
      await tx.execute(sql`select set_config('rahal.foundation_purge', 'on', true)`);
      await tx.execute(sql`select set_config('rahal.component_cleanup', 'on', true)`);
      await tx.execute(sql`delete from ai_messages where conversation_id in (select id from ai_conversations where motorcycle_id=${bike.id} and owner_id=${ownerId})`);
      await tx.execute(sql`delete from ai_conversations where motorcycle_id=${bike.id} and owner_id=${ownerId}`);
      await tx.delete(t.aiMediaRequestsTable).where(eq(t.aiMediaRequestsTable.motorcycleId, bike.id));
      await purgeHealthOutput(tx, t, bike.id, ownerId, "EXPLICIT");
      await tx.execute(sql`delete from motorcycle_passport_shares where motorcycle_id=${bike.id}`);
      await tx.execute(sql`delete from motorcycle_sale_listing_operations where listing_id in (select id from motorcycle_sale_listings where motorcycle_id=${bike.id})`);
      await tx.execute(sql`delete from motorcycle_sale_listings where motorcycle_id=${bike.id}`);
      await tx.delete(t.auditLogsTable).where(eq(t.auditLogsTable.motorcycleId, bike.id));
      await tx.delete(t.motorcycleTransferCredentialsTable).where(eq(t.motorcycleTransferCredentialsTable.motorcycleId, bike.id));
      await tx.delete(t.motorcycleLegacyIdMappingsTable).where(eq(t.motorcycleLegacyIdMappingsTable.motorcycleId, bike.id));
      // A source may also back a shared knowledge profile. Retain that
      // permitted system knowledge while removing the owner's association.
      await tx.update(t.motorcycleSourcesTable).set({ motorcycleId: null }).where(eq(t.motorcycleSourcesTable.motorcycleId, bike.id));
      await tx.delete(t.motorcycleEvidenceLinksTable).where(eq(t.motorcycleEvidenceLinksTable.motorcycleId, bike.id));
      // Component profiles are shared catalog data; only motorcycle-scoped
      // instances, their transition journal, and private evidence links go.
      await tx.execute(sql`delete from component_evidence_links where motorcycle_id=${bike.id}`);
      await tx.execute(sql`delete from component_transitions where motorcycle_id=${bike.id}`);
      await tx.execute(sql`delete from motorcycle_components where motorcycle_id=${bike.id}`);
      await tx.delete(t.motorcycleMileageCorrectionsTable).where(eq(t.motorcycleMileageCorrectionsTable.motorcycleId, bike.id));
      await tx.delete(t.motorcycleMileageEventsTable).where(eq(t.motorcycleMileageEventsTable.motorcycleId, bike.id));
      await tx.delete(t.motorcycleProfileChangeEventsTable).where(eq(t.motorcycleProfileChangeEventsTable.motorcycleId, bike.id));
      await tx.delete(t.motorcycleEvidenceTable).where(eq(t.motorcycleEvidenceTable.motorcycleId, bike.id));
      await tx.delete(t.motorcycleAssetsTable).where(eq(t.motorcycleAssetsTable.motorcycleId, bike.id));
      await tx.delete(t.uploadClaimsTable).where(eq(t.uploadClaimsTable.motorcycleId, bike.id));
      await tx.delete(t.documentsTable).where(eq(t.documentsTable.motorcycleId, bike.id));
      await tx.delete(t.partsTable).where(eq(t.partsTable.motorcycleId, bike.id));
      await tx.delete(t.expensesTable).where(eq(t.expensesTable.motorcycleId, bike.id));
      await tx.delete(t.fuelLogsTable).where(eq(t.fuelLogsTable.motorcycleId, bike.id));
       await tx.execute(sql`delete from ride_attempt_audit where motorcycle_id=${bike.id}`);
       await tx.execute(sql`delete from ride_sessions where motorcycle_id=${bike.id}`);
       await tx.delete(t.ridesTable).where(eq(t.ridesTable.motorcycleId, bike.id));
      await tx.delete(t.maintenanceRecordsTable).where(eq(t.maintenanceRecordsTable.motorcycleId, bike.id));
      await tx.delete(t.maintenanceSchedulesTable).where(eq(t.maintenanceSchedulesTable.motorcycleId, bike.id));
      await tx.delete(t.motorcycleHistoryEventsTable).where(eq(t.motorcycleHistoryEventsTable.motorcycleId, bike.id));
      await tx.delete(t.syncEntitiesTable).where(eq(t.syncEntitiesTable.entityId, bike.id));
      await tx.delete(t.syncChangesTable).where(eq(t.syncChangesTable.entityId, bike.id));
      await tx.delete(t.motorcycleOwnershipsTable).where(eq(t.motorcycleOwnershipsTable.motorcycleId, bike.id));
      const removed = await tx.delete(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, bike.id),
        eq(t.motorcyclesTable.ownerId, ownerId),
        eq(t.motorcyclesTable.revision, revision),
        eq(t.motorcyclesTable.rahalMotorcycleId, bike.rahalMotorcycleId),
        isNotNull(t.motorcyclesTable.deletedAt),
        sql`${t.motorcyclesTable.deletedAt} = ${bike.deletedAt}::timestamptz`,
        sql`${t.motorcyclesTable.purgeAt} is not distinct from ${bike.purgeAt}::timestamptz`,
      )).returning({ id: t.motorcyclesTable.id });
      if (removed.length !== 1 || removed[0].id !== bike.id) {
        throw new Error("Permanent motorcycle deletion did not remove exactly one intended root");
      }
    });
    res.status(204).send();
  } catch (error) {
    if (error instanceof ResourceNotFoundError) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    if (error instanceof RevisionConflictError) { res.status(409).json({ error: error.message, code: "REVISION_CONFLICT" }); return; }
    if ((error as { code?: string })?.code === "ACCOUNT_DELETION_PENDING") {
      res.status(423).json({ code: "ACCOUNT_DELETION_PENDING" }); return;
    }
    req.log?.error({ error, ownerId }, "Permanent motorcycle deletion failed");
    res.status(503).json({ error: "Storage unavailable" });
  }
});

router.get("/motorcycles/:motorcycleId/:resource", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return; const definition = resources[req.params.resource];
  if (!definition) { res.status(404).json({ error: "Not found" }); return; }
  try { const t: any = await import("@workspace/db"); if (!await ownedMotorcycle(req.params.motorcycleId, ownerId, t)) { res.status(404).json({ error: "Not found" }); return; } const table = t[definition.table]; const rows = await t.db.select().from(table).where(and(eq(table[definition.motorcycleField], req.params.motorcycleId), ...(req.params.resource === "rides" ? [isNull(t.ridesTable.deletedAt)] : []))); const ids = rows.map((row: any) => row.id); const states = ids.length ? await t.db.select({ entityId: t.syncEntitiesTable.entityId, revision: t.syncEntitiesTable.revision }).from(t.syncEntitiesTable).where(and(eq(t.syncEntitiesTable.ownerId, ownerId), eq(t.syncEntitiesTable.entityType, syncType(req.params.resource)), inArray(t.syncEntitiesTable.entityId, ids))) : []; const revisions = new Map(states.map((state: any) => [state.entityId, state.revision])); res.json(rows.map((row: any) => evidenceResourceResponse({ ...row, revision: revisions.get(row.id) }, req.params.resource))); }
  catch (error) { if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; } req.log?.error({ error, ownerId }, "List private motorcycle resource failed"); res.status(503).json({ error: "Storage unavailable" }); return; }
});

router.post("/motorcycles/:motorcycleId/:resource", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return; const definition = resources[req.params.resource];
  if (!definition) { res.status(404).json({ error: "Not found" }); return; }
  try {
    const t: any = await import("@workspace/db"); if (!await ownedMotorcycle(req.params.motorcycleId, ownerId, t)) { res.status(404).json({ error: "Not found" }); return; }
    const table = t[definition.table]; const value: Record<string, any> = normalizeResourceDates(req.params.resource, { id: typeof req.body?.id === "string" ? req.body.id : randomUUID(), motorcycleId: req.params.motorcycleId, ...fields(req.body, definition.writable) });
     assertOwnerMaintenanceVerification(req.params.resource, value);
    if (["maintenance-records", "documents"].includes(req.params.resource)) assertEvidenceAuthorityInput(req.body);
    assertOdometerAuthorityInput(req.body);
    if (req.params.resource === "rides") {
      if (!value.startedAt || !value.clientRequestId) { res.status(400).json({ error: "startedAt and clientRequestId are required" }); return; }
       try { validateRidePayload(value); } catch (error) {
         const message = (error as Error).message;
         const tooLarge = message.includes("at most") || message.includes("points");
         res.status(tooLarge ? 413 : 400).json({ error: message, code: tooLarge ? "ROUTE_TOO_LARGE" : "INVALID_RIDE" }); return;
       }
       const body = structuredClone(req.body);
       // Detach prepared nested payloads from req.body without re-normalizing
       // dates or generating a second legacy ride identity.
       Object.assign(value, structuredClone(value));
       const operationId = typeof body?.operationId === "string" && body.operationId ? body.operationId : null;
       if (operationId && operationId.length > 256) { res.status(400).json({ error: "Invalid operationId", code: "INVALID_RIDE" }); return; }
       const receiptId = operationId ? `ride-create:${operationId}` : null;
       const bodyHash = receiptId ? requestHash({ kind: "ride-create", motorcycleId: value.motorcycleId, body }) : null;
       const probeAbort = Symbol("D1 planned probe rollback");
       const runTransaction = (isProbe: boolean) => t.runD1Transaction(async (tx: any) => {
         if (!isProbe) await lockSyncOwner(tx, t, ownerId);
         if (receiptId && bodyHash) {
           const claimed = await tx.insert(t.syncOperationsTable).values({ ownerId, operationId: receiptId, requestHash: bodyHash, response: {} })
             .onConflictDoNothing({ target: [t.syncOperationsTable.ownerId, t.syncOperationsTable.operationId] }).returning();
           if (!claimed[0]) {
             const receipt = (await tx.select().from(t.syncOperationsTable).where(and(
               eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId),
             )).limit(1))[0];
             if (receipt.requestHash !== bodyHash) throw Object.assign(new Error("hash"), { hashMismatch: true });
             return { ...(receipt.response ?? {}), __replayed: true };
           }
           if (isProbe) throw probeAbort;
         }
         const bike = (await tx.select().from(t.motorcyclesTable).where(and(
           eq(t.motorcyclesTable.id, value.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
         )).limit(1))[0];
         if (!bike) throw new ResourceNotFoundError("Not found");
         await assertGarageBikeAccessible(tx, t, ownerId, bike);
          const deletionTombstone = (await tx.select({ entityId: t.syncEntitiesTable.entityId }).from(t.syncEntitiesTable).where(and(
            eq(t.syncEntitiesTable.ownerId, ownerId),
            eq(t.syncEntitiesTable.entityType, "ride"),
            eq(t.syncEntitiesTable.entityId, value.id),
            isNotNull(t.syncEntitiesTable.deletedAt),
          )).limit(1))[0];
          if (deletionTombstone) throw new ResourceValidationError("Ride ID has an owner-scoped deletion tombstone");
         const result = await createRideOnce({
        insert: async () => (await tx.insert(table).values(value).onConflictDoNothing().returning())[0] ?? null,
         findDuplicate: async () => {
           const duplicate = (await tx.select().from(table).where(and(eq(table.motorcycleId, value.motorcycleId), eq(table.clientRequestId, value.clientRequestId))).limit(1))[0];
           if (!duplicate) throw new ResourceValidationError("Ride retry could not be resolved");
           if (ridePayloadHash(duplicate) !== ridePayloadHash(value)) {
             throw Object.assign(new Error("Ride clientRequestId was reused with a different payload"), { hashMismatch: true });
           }
           return duplicate;
         },
        incrementMileage: async () => {
            if (shouldApplyRideMileage(true, value.distanceKm, null, value)) await tx.execute(sql`update motorcycles set current_mileage = current_mileage + ${String(value.distanceKm)}, revision = revision + 1, updated_at = now() where id = ${value.motorcycleId} and owner_id = ${ownerId}`);
        },
         });
        if (receiptId) {
          await tx.update(t.syncOperationsTable).set({ response: result }).where(and(
            eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, receiptId),
          ));
        }
       if (!result.duplicate) {
         const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, value.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId))).limit(1))[0];
         await recordSyncChange(tx, t, { ownerId, entityType: "ride", entityId: value.id, revision: 1, payload: result.row });
         if (bike) await recordSyncChange(tx, t, { ownerId, entityType: "motorcycle", entityId: bike.id, revision: bike.revision, payload: bike });
       }
       return result;
       });
       let result: any;
       try {
         result = await runTransaction(Boolean(receiptId));
       } catch (error) {
         if (error !== probeAbort) throw error;
         result = await runTransaction(false);
       }
       const replayed = Boolean((result as any).__replayed);
       if (replayed) delete (result as any).__replayed;
        res.status(replayed || result.duplicate ? 200 : 201).json({ ...result, row: withOdometerAuthority(result.row, "ride") }); return;
    }
     let inserted = false;
     const row = await runValidatedResourceTransaction({
      transaction: (work) => t.db.transaction(work),
      validate: async (tx: any) => {
        if (req.params.resource === "maintenance-records") {
          throw new ResourceValidationError("Maintenance records must be created through the authoritative completion command");
        }
        await lockSyncOwner(tx, t, ownerId);
        const bike = (await tx.select().from(t.motorcyclesTable).where(and(
          eq(t.motorcyclesTable.id, value.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
        )).limit(1))[0];
        if (!bike) throw new ResourceNotFoundError("Not found");
        await assertGarageBikeAccessible(tx, t, ownerId, bike);
        const current = (await tx.select().from(table).where(and(eq(table.id, value.id), eq(table.motorcycleId, value.motorcycleId))).limit(1))[0];
        return validateResourceValue(tx, t, ownerId, req.params.motorcycleId, req.params.resource, value, current);
      },
       write: async (tx: any) => {
         const created = await tx.insert(table).values(value).onConflictDoNothing().returning();
         inserted = Boolean(created[0]);
         const row = created[0] ?? (await tx.select().from(table).where(and(eq(table.id, value.id), eq(table.motorcycleId, value.motorcycleId))).limit(1))[0];
        if (!row) throw new ResourceValidationError("Resource ID is unavailable");
         if (!inserted) return row;
         const prior = (await tx.select().from(t.syncEntitiesTable).where(and(
           eq(t.syncEntitiesTable.ownerId, ownerId), eq(t.syncEntitiesTable.entityType, syncType(req.params.resource)),
           eq(t.syncEntitiesTable.entityId, value.id),
         )).limit(1))[0];
         await recordSyncChange(tx, t, { ownerId, entityType: syncType(req.params.resource), entityId: value.id, revision: (prior?.revision ?? 0) + 1, payload: row });
        return row;
      },
       consumeClaim: (tx: any, path: string) => inserted ? consumeAttachmentClaim(tx, t, ownerId, req.params.motorcycleId, path) : Promise.resolve(true),
    });
     res.status(inserted ? 201 : 200).json(evidenceResourceResponse(row, req.params.resource));
   } catch (error: any) {
     if (error instanceof EvidenceAuthorityForbiddenError || error instanceof OdometerAuthorityForbiddenError) { res.status(403).json({ error: error.message, code: error.code }); return; }
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
     if (error?.hashMismatch) { res.status(409).json({ error: error.message ?? "Operation ID was already used with a different request", code: "IDEMPOTENCY_HASH_MISMATCH" }); return; }
    if (error instanceof ResourceValidationError || (error instanceof Error && error.message.startsWith("Invalid "))) { res.status(400).json({ error: error.message }); return; }
    req.log?.error({ error, ownerId }, "Create private motorcycle resource failed"); res.status(503).json({ error: "Storage unavailable" }); return;
  }
});

router.patch("/motorcycles/:motorcycleId/:resource/:id", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return; const definition = resources[req.params.resource];
  if (!definition || req.params.resource === "rides") { res.status(404).json({ error: "Not found" }); return; }
  try {
    const t: any = await import("@workspace/db");
    if (!await ownedMotorcycle(req.params.motorcycleId, ownerId, t)) { res.status(404).json({ error: "Not found" }); return; }
    const table = t[definition.table];
    await rejectResourceEligibilityBeforeParsing(req, t, definition);
    const patch = normalizeResourceDates(req.params.resource, fields(req.body, definition.writable));
     const revision = expectedRevision(req.body);
    const row = await runValidatedResourceTransaction({
      transaction: (work) => t.db.transaction(work),
      validate: async (tx: any) => {
        await lockSyncOwner(tx, t, ownerId);
        const bike = (await tx.select().from(t.motorcyclesTable).where(and(
          eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
        )).limit(1))[0];
        if (!bike) throw new ResourceNotFoundError("Not found");
        await assertGarageBikeAccessible(tx, t, ownerId, bike);
        const current = (await tx.select().from(table).where(and(eq(table.id, req.params.id), eq(table.motorcycleId, req.params.motorcycleId))).limit(1))[0];
        if (!current) throw new ResourceNotFoundError("Not found");
         assertMutableMaintenanceRecord(req.params.resource, current);
          assertOwnerMaintenanceVerification(req.params.resource, patch);
         if (["maintenance-records", "documents"].includes(req.params.resource)) assertEvidenceAuthorityInput(req.body);
         assertOdometerAuthorityInput(req.body);
         const prior = (await tx.select().from(t.syncEntitiesTable).where(and(eq(t.syncEntitiesTable.ownerId, ownerId), eq(t.syncEntitiesTable.entityType, syncType(req.params.resource)), eq(t.syncEntitiesTable.entityId, req.params.id))).limit(1))[0];
         if (!prior || prior.revision !== revision || prior.deletedAt) throw new RevisionConflictError("Revision is stale");
        return validateResourceValue(tx, t, ownerId, req.params.motorcycleId, req.params.resource, patch, current);
      },
       write: async (tx: any) => {
        const updated = await tx.update(table).set(patch).where(and(eq(table.id, req.params.id), eq(table.motorcycleId, req.params.motorcycleId))).returning();
        if (!updated[0]) throw new ResourceNotFoundError("Not found");
          const prior = (await tx.select().from(t.syncEntitiesTable).where(and(
           eq(t.syncEntitiesTable.ownerId, ownerId), eq(t.syncEntitiesTable.entityType, syncType(req.params.resource)),
            eq(t.syncEntitiesTable.entityId, req.params.id),
         )).limit(1))[0];
          await recordSyncChange(tx, t, { ownerId, entityType: syncType(req.params.resource), entityId: req.params.id, revision: revision + 1, payload: updated[0] });
         return updated[0];
      },
      consumeClaim: (tx: any, path: string) => consumeAttachmentClaim(tx, t, ownerId, req.params.motorcycleId, path),
    });
    res.json(evidenceResourceResponse(row, req.params.resource));
   } catch (error) {
     if (error instanceof EvidenceAuthorityForbiddenError || error instanceof OdometerAuthorityForbiddenError) { res.status(403).json({ error: error.message, code: error.code }); return; }
     if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
     if (error instanceof Phase7MaintenanceImmutableError) { res.status(409).json({ error: error.message, code: "PHASE7_MAINTENANCE_IMMUTABLE" }); return; }
     if (error instanceof ResourceNotFoundError) { res.status(404).json({ error: "Not found" }); return; }
     if (error instanceof RevisionConflictError) { res.status(409).json({ error: error.message, code: "REVISION_CONFLICT" }); return; }
    if (error instanceof ResourceValidationError || (error instanceof Error && error.message.startsWith("Invalid "))) { res.status(400).json({ error: error.message }); return; }
    req.log?.error({ error, ownerId }, "Update private motorcycle resource failed"); res.status(503).json({ error: "Storage unavailable" }); return;
  }
});

router.delete("/motorcycles/:motorcycleId/:resource/:id", async (req, res) => {
  const ownerId = user(req, res); if (!ownerId) return; const definition = resources[req.params.resource];
  if (!definition) { res.status(404).json({ error: "Not found" }); return; }
   try {
     const t: any = await import("@workspace/db");
     if (!await ownedMotorcycle(req.params.motorcycleId, ownerId, t)) { res.status(404).json({ error: "Not found" }); return; }
     await rejectResourceEligibilityBeforeParsing(req, t, definition);
     const revision = expectedRevision(req.body);
     const table = t[definition.table];
     const result = await t.db.transaction(async (tx: any) => {
       await lockSyncOwner(tx, t, ownerId);
       const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt))).limit(1))[0];
       if (!bike) throw new ResourceNotFoundError("Not found");
       await assertGarageBikeAccessible(tx, t, ownerId, bike);
       const prior = (await tx.select().from(t.syncEntitiesTable).where(and(eq(t.syncEntitiesTable.ownerId, ownerId), eq(t.syncEntitiesTable.entityType, syncType(req.params.resource)), eq(t.syncEntitiesTable.entityId, req.params.id))).limit(1))[0];
       if (!prior || prior.revision !== revision || prior.deletedAt) throw new RevisionConflictError("Revision is stale");
       const current = (await tx.select().from(table).where(and(eq(table.id, req.params.id), eq(table.motorcycleId, req.params.motorcycleId))).limit(1))[0];
       assertMutableMaintenanceRecord(req.params.resource, current);
       assertOdometerAuthorityInput(req.body);
       const [row] = await tx.delete(table).where(and(eq(table.id, req.params.id), eq(table.motorcycleId, req.params.motorcycleId))).returning();
       if (!row) return null;
       await recordSyncChange(tx, t, { ownerId, entityType: syncType(req.params.resource), entityId: req.params.id, revision: revision + 1, payload: row, deletedAt: new Date() });
       await enqueuePrivateObjectCleanup(tx, [row.storageKey ?? row.receiptUrl ?? row.photoUrl], {
         ownerScope: ownerId, objectType: req.params.resource.toUpperCase(), reason: "GARAGE_RESOURCE_DELETE",
       });
       return row;
     });
     if (!result) { res.status(404).json({ error: "Not found" }); return; }
     res.status(204).send();
   }
    catch (error) { if (error instanceof OdometerAuthorityForbiddenError) { res.status(403).json({ error: error.message, code: error.code }); return; } if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; } if (error instanceof Phase7MaintenanceImmutableError) { res.status(409).json({ error: error.message, code: "PHASE7_MAINTENANCE_IMMUTABLE" }); return; } if (error instanceof ResourceValidationError) { res.status(400).json({ error: error.message }); return; } if (error instanceof RevisionConflictError) { res.status(409).json({ error: error.message, code: "REVISION_CONFLICT" }); return; } req.log?.error({ error, ownerId }, "Delete private motorcycle resource failed"); res.status(503).json({ error: "Storage unavailable" }); return; }
});

export default router;