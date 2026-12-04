import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
const router: IRouter = Router();
const isPhase7MaintenanceRecord = (row: any) => Boolean(row && (row.maintenanceRuleKey || row.maintenanceEventKey || row.completionOperationId));
import { isSyncEntityType, recordSyncChange, requestHash } from "../lib/syncPrimitives";
import { normalizeResourceDates, ridePayloadHash, shouldApplyRideMileage, validateRidePayload } from "../lib/privateHistory";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { assertDeletionWriteAllowed } from "../lib/accountDeletionState";
import { assertEvidenceAuthorityInput, EvidenceAuthorityForbiddenError, evidenceResourceResponse } from "../lib/evidenceAuthority";
import { isConfigurationSyncEntity, rejectOwnerTruthUpgrade, withConfigurationTruth } from "../lib/configurationTruth";
import { assertOdometerAuthorityInput, hasForbiddenOdometerAuthorityInput, OdometerAuthorityForbiddenError } from "../lib/odometerAuthority";
import { hasForbiddenHealthEligibilityInput } from "../lib/healthEligibility";
import { hasForbiddenMeasurementAdjudicationInput } from "../lib/measurementAdjudication";
import { MotorcycleIdentityCollisionError, insertMotorcycleWithIdentity } from "../lib/motorcycleIdentity";
import { assertGarageCapacity, GarageCapacityError, GarageLockedError, garageBikeIsAccessible, lockGarageOwner, reconcileGarageClassifications } from "../lib/garageAccess";
router.use("/sync/mutate", (req, res, next) => {
  if (isConfigurationSyncEntity(req.body?.entityType)) rejectOwnerTruthUpgrade(req, res, next);
  else next();
});
const identity = (req: Request, res: Response) => {
  const id = authenticatedUserId(req);
  if (!id) { res.status(401).json({ error: "Authentication required" }); return null; }
  return id;
};
const requireExpectedRevision = (value: unknown) => {
  if (!Number.isInteger(value) || (value as number) < 1) throw Object.assign(new Error("revision"), {
    conflict: { error: "expectedRevision is required", code: "REVISION_REQUIRED" },
  });
  return value as number;
};

const SYNC_PROFILE_FIELDS = ["nickname", "color", "description", "plateNumber", "vin"] as const;
const SYNC_IDENTITY_FIELDS = [
  "manufacturer", "model", "modelYear", "variant", "market", "configurationId",
  "identityType", "engineSize", "rahalMotorcycleId",
] as const;
const SYNC_FORBIDDEN_OPERATIONAL_FIELDS = ["currentMileage", "imageUrl", "status"] as const;

function validateSyncProfile(data: Record<string, unknown>) {
  for (const field of SYNC_PROFILE_FIELDS) {
    const value = data[field];
    if (value !== undefined && value !== null && typeof value !== "string") {
      throw Object.assign(new Error(`${field} must be a string or null`), {
        conflict: { error: `${field} must be a string or null`, code: "INVALID_SYNC_ENTITY" },
      });
    }
    if (typeof value === "string" && value.length > (field === "description" ? 2000 : 200)) {
      throw Object.assign(new Error(`${field} is too long`), {
        conflict: { error: `${field} is too long`, code: "INVALID_SYNC_ENTITY" },
      });
    }
  }
  const vin = data.vin;
  if (typeof vin === "string" && vin.trim() && !/^[A-HJ-NPR-Z0-9]{11,17}$/i.test(vin.trim())) {
    throw Object.assign(new Error("VIN is invalid"), {
      conflict: { error: "VIN is invalid", code: "INVALID_SYNC_ENTITY" },
    });
  }
  const plate = data.plateNumber;
  if (typeof plate === "string" && plate.trim() && !/^[\p{L}\p{N}\s-]{1,32}$/u.test(plate.trim())) {
    throw Object.assign(new Error("Plate is invalid"), {
      conflict: { error: "Plate is invalid", code: "INVALID_SYNC_ENTITY" },
    });
  }
}

// The deployed sync_operations table predates the newer operation_hash
// schema field. Use the stable wire-contract columns explicitly so sync
// receipts remain readable across both schema generations.
async function claimSyncOperation(tx: any, ownerId: string, operationId: string, bodyHash: string) {
  const hasOperationHash = (await tx.execute(sql`
    select 1
    from information_schema.columns
    where table_schema = current_schema()
      and table_name = 'sync_operations'
      and column_name = 'operation_hash'
    limit 1
  `)).rows?.length > 0;
  const claimed = hasOperationHash
    ? await tx.execute(sql`
      insert into sync_operations (owner_id, operation_id, operation_hash, request_hash, status, response)
      values (${ownerId}, ${operationId}, ${bodyHash}, ${bodyHash}, 'applied', '{}'::jsonb)
      on conflict (owner_id, operation_id) do nothing
      returning operation_id
    `)
    : await tx.execute(sql`
      insert into sync_operations (owner_id, operation_id, request_hash, status, response)
      values (${ownerId}, ${operationId}, ${bodyHash}, 'applied', '{}'::jsonb)
      on conflict (owner_id, operation_id) do nothing
      returning operation_id
    `);
  if ((claimed.rows ?? []).length) return { kind: "NEW_INSERT_CONFIRMED" as const };
  const prior = (await tx.execute(sql`
    select request_hash, response
    from sync_operations
    where owner_id = ${ownerId} and operation_id = ${operationId}
    limit 1
  `)).rows?.[0];
  if (!prior || prior.request_hash !== bodyHash) {
    throw Object.assign(new Error("hash"), { hashMismatch: true });
  }
  return { kind: "EXISTING_MATCH" as const, response: prior.response };
}

router.get("/sync/pull", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const after = Number(req.query.cursor ?? 0);
  if (!Number.isSafeInteger(after) || after < 0) { res.status(400).json({ error: "Invalid cursor" }); return; }
  try {
    const t = await import("@workspace/db");
    // Pulls participate in the same owner lock as mutations and clear.  Without
    // this, a pull could observe the old epoch alongside a partial tombstone
    // set (or advance its cursor past a clear), making a stale device appear
    // current until its next refresh.
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const state = (await tx.select().from(t.syncOwnerStateTable)
        .where(eq(t.syncOwnerStateTable.ownerId, ownerId)).limit(1))[0];
      const changes = await tx.select().from(t.syncChangesTable)
        .where(and(eq(t.syncChangesTable.ownerId, ownerId), gt(t.syncChangesTable.cursor, after)))
        .orderBy(t.syncChangesTable.cursor).limit(1000);
      return { cursor: changes.at(-1)?.cursor ?? after, clearEpoch: state?.clearEpoch ?? 0, changes };
    });
    res.json({ ...result, changes: result.changes.map((change: any) =>
      change.entityType === "motorcycle" && change.payload && change.operation !== "delete"
        ? { ...change, payload: withConfigurationTruth(change.payload) }
        : change.payload && change.operation !== "delete"
          ? { ...change, payload: evidenceResourceResponse(change.payload, change.entityType) } : change) });
  } catch { res.status(503).json({ error: "Storage unavailable" }); }
});

/**
 * Generic replay contract. The owner is always derived from Clerk, never from
 * the operation body. A transaction writes the entity and its change event.
 */
router.post("/sync/mutate", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const body = structuredClone(req.body ?? {});
  const operationId = body.operationId;
  // New authority attempts are rejected before command parsing, including
  // malformed envelopes. The transaction below retains immutable-service and
  // existing authority precedence. Ordinary/legacy validation is unchanged.
  if (!hasForbiddenHealthEligibilityInput(body)) {
    if (typeof operationId !== "string" || !operationId || operationId.length > 256 || typeof body.entityId !== "string" || !body.entityId || body.entityId.length > 256) {
      res.status(400).json({ error: "operationId and entityId are required" }); return;
    }
    if (!isSyncEntityType(body.entityType ?? "motorcycle")) { res.status(400).json({ error: "Unsupported synchronized entity type" }); return; }
    if (!Number.isInteger(body.clearEpoch) || body.clearEpoch < 0) { res.status(400).json({ error: "clearEpoch is required" }); return; }
  }
  try {
    const t = await import("@workspace/db");
    const bodyHash = requestHash(body);
    const probeAbort = Symbol("D1 planned probe rollback");
    const runTransaction = (isProbe: boolean) => t.runD1Transaction(async (tx: any) => {
      let ownerState: any;
      let lockedOwner: any;
      if (!isProbe) {
        ownerState = (await tx.insert(t.syncOwnerStateTable).values({ ownerId }).onConflictDoNothing().returning())[0]
          ?? (await tx.select().from(t.syncOwnerStateTable).where(eq(t.syncOwnerStateTable.ownerId, ownerId)).limit(1))[0];
        await tx.execute(sql`select 1 from sync_owner_state where owner_id = ${ownerId} for update`);
        await assertDeletionWriteAllowed(tx, ownerId);
        lockedOwner = (await tx.select().from(t.syncOwnerStateTable).where(eq(t.syncOwnerStateTable.ownerId, ownerId)).limit(1))[0];
      }
      // The unique insert is the atomic claim. PostgreSQL waits for a
      // concurrent claimant, so retries replay rather than double-apply.
      if (hasForbiddenOdometerAuthorityInput(body) || hasForbiddenMeasurementAdjudicationInput(body) || hasForbiddenHealthEligibilityInput(body)) {
        // Check before claiming/replaying even an old receipt/hash. Retain the
        // existing immutable and evidence denial precedence on service writes.
        if (body.entityType === "maintenance-record" && typeof body.entityId === "string" && typeof body.motorcycleId === "string") {
          const existing = (await tx.select().from(t.maintenanceRecordsTable)
            .innerJoin(t.motorcyclesTable, eq(t.motorcyclesTable.id, t.maintenanceRecordsTable.motorcycleId))
            .where(and(eq(t.maintenanceRecordsTable.id, body.entityId),
              eq(t.motorcyclesTable.ownerId, ownerId),
              eq(t.motorcyclesTable.id, body.motorcycleId))).limit(1))[0];
          if (isPhase7MaintenanceRecord(existing?.maintenance_records)) {
            throw Object.assign(new Error("immutable"), { conflict: { error: "Phase 7 maintenance records are append-only", code: "PHASE7_MAINTENANCE_IMMUTABLE" } });
          }
        }
        if (["maintenance-record", "document"].includes(body.entityType) && body.operation !== "delete") {
          assertEvidenceAuthorityInput(body);
          assertEvidenceAuthorityInput(body.data);
        }
        assertOdometerAuthorityInput(body);
      }
      // Other sync entities must not silently discard explicit evidence
      // authority, including on replay of an old receipt. Keep the established
      // maintenance/document immutable-write and authority precedence below.
      if (!["maintenance-record", "document"].includes(body.entityType)) {
        assertEvidenceAuthorityInput(body);
        assertEvidenceAuthorityInput(body.data);
      }
      const receipt = await claimSyncOperation(tx, ownerId, operationId, bodyHash);
      if (receipt.kind === "EXISTING_MATCH") {
        // Old receipts must not acknowledge a formerly ignored authority field.
        // This is only the replay branch; live immutable checks stay first.
        if (["maintenance-record", "document"].includes(body.entityType) && body.operation !== "delete") {
          assertEvidenceAuthorityInput(body);
          assertEvidenceAuthorityInput(body.data);
        }
        return receipt.response;
      }
      if (isProbe) throw probeAbort;
      if (body.clearEpoch !== lockedOwner.clearEpoch) {
        throw Object.assign(new Error("epoch"), { conflict: { error: "Operation predates garage clear", code: "CLEAR_EPOCH_CONFLICT", clearEpoch: lockedOwner.clearEpoch } });
      }
      const entityType = body.entityType ?? "motorcycle";
      const childDefinitions: Record<string, { table: string; fields: string[] }> = {
        "maintenance-schedule": { table: "maintenanceSchedulesTable", fields: ["name","mileageInterval","timeIntervalDays","lastCompletedMileage","lastCompletedAt","nextMileage","nextAt","sourceId","reminderThresholds"] },
        "maintenance-record": { table: "maintenanceRecordsTable", fields: ["scheduleId","completedMileage","completedAt","providerName","verification","partsUsed","oilType","cost","notes","receiptUrl"] },
        ride: { table: "ridesTable", fields: ["startedAt","endedAt","distanceKm","durationSeconds","averageSpeedKmh","maxSpeedKmh","route","startLocation","endLocation","syncStatus","clientRequestId"] },
        "fuel-log": { table: "fuelLogsTable", fields: ["liters","price","mileage","fuelType","recordedAt"] },
        expense: { table: "expensesTable", fields: ["category","amount","mileage","description","occurredAt"] },
        part: { table: "partsTable", fields: ["name","brand","partNumber","installedAt","installedMileage","price","photoUrl","notes"] },
        document: { table: "documentsTable", fields: ["documentType","name","storageKey","mimeType","isPrivate"] },
        "history-event": { table: "motorcycleHistoryEventsTable", fields: ["eventType","eventAt","mileage","title","description","severity","category","attachmentObjectPaths","tombstone","correctionOf","correctionReason"] },
      };
      if (entityType !== "motorcycle") {
        const definition = childDefinitions[entityType];
        const motorcycleId = body.motorcycleId;
        if (!definition || typeof motorcycleId !== "string") throw Object.assign(new Error("child"), { conflict: { error: "motorcycleId is required", code: "INVALID_SYNC_ENTITY" } });
        if (entityType === "history-event") throw Object.assign(new Error("history"), { conflict: { error: "History events require the dedicated history endpoint", code: "HISTORY_EVENT_SYNC_REJECTED" } });
        const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt))).limit(1))[0];
        if (!bike) throw Object.assign(new Error("child"), { conflict: { error: "Not found", code: "NOT_FOUND" } });
        const childGarage = await reconcileGarageClassifications(tx, t, ownerId);
        if (!garageBikeIsAccessible(childGarage, childGarage.bikes.find((candidate: any) => candidate.id === bike.id) ?? bike)) {
          throw Object.assign(new Error("locked"), { conflict: { error: "This motorcycle is locked by current garage entitlements", code: "GARAGE_MOTORCYCLE_LOCKED" }, status: 423 });
        }
        const table = (t as any)[definition.table];
        const prior = (await tx.select().from(t.syncEntitiesTable).where(and(eq(t.syncEntitiesTable.ownerId, ownerId), eq(t.syncEntitiesTable.entityType, entityType), eq(t.syncEntitiesTable.entityId, body.entityId))).limit(1))[0];
        const existingChild = (await tx.select().from(table).where(eq(table.id, body.entityId)).limit(1))[0];
         // Preserve the established legacy outbox contract for older clients.
         // Once the state API has claimed this stable clientRideId, however,
         // refuse a second official stream rather than allowing two mileage
         // authorities to represent the same ride.
         if (entityType === "ride" && !existingChild && body.operation !== "delete") {
           const stableId = typeof body.data?.clientRequestId === "string" ? body.data.clientRequestId : body.entityId;
           const claimedByStateApi = (await tx.execute(sql`
             select 1 from ride_sessions where owner_id=${ownerId} and client_ride_id=${stableId} limit 1
           `)).rows?.length;
           if (claimedByStateApi) throw Object.assign(new Error("Ride is owned by the state API"), {
             conflict: { error: "Ride clientRideId is already managed by /api/ride/state", code: "RIDE_STATE_CONFLICT" },
           });
         }
        if (existingChild && existingChild.motorcycleId !== motorcycleId) throw Object.assign(new Error("child"), { conflict: { error: "Not found", code: "NOT_FOUND" } });
        if (entityType === "maintenance-record" && isPhase7MaintenanceRecord(existingChild)) {
          throw Object.assign(new Error("immutable"), { conflict: { error: "Phase 7 maintenance records are append-only", code: "PHASE7_MAINTENANCE_IMMUTABLE" } });
        }
        if (["maintenance-record", "document"].includes(entityType) && body.operation !== "delete") {
          assertEvidenceAuthorityInput(body);
          assertEvidenceAuthorityInput(body.data);
        }
        if (prior || existingChild || body.operation === "delete") {
          const expected = requireExpectedRevision(body.expectedRevision);
          if (!prior || prior.deletedAt || expected !== prior.revision) throw Object.assign(new Error("revision"), { conflict: { error: "Revision is stale", code: "REVISION_CONFLICT", current: prior ?? existingChild } });
        }
        const revision = (prior?.revision ?? 0) + 1;
        let normalized = body.data ?? {};
        const resourceName = entityType === "maintenance-schedule" ? "maintenance-schedules" : entityType === "maintenance-record" ? "maintenance-records" : entityType === "fuel-log" ? "fuel-logs" : entityType === "maintenance-record" ? "maintenance-records" : `${entityType}s`;
         try {
           normalized = normalizeResourceDates(resourceName, normalized);
           if (entityType === "ride" && body.operation !== "delete") {
             validateRidePayload(existingChild ? { ...existingChild, ...normalized } : normalized);
           }
         } catch (error) {
           throw Object.assign(new Error("validation"), { conflict: { error: (error as Error).message, code: "INVALID_SYNC_ENTITY" } });
         }
        const data = Object.fromEntries(definition.fields.filter((key) => normalized[key] !== undefined).map((key) => [key, normalized[key]]));
         if (entityType === "ride" && body.operation !== "delete" && normalized.clientRequestId !== undefined) {
           const duplicate = (await tx.select().from(table).where(and(
             eq(table.motorcycleId, motorcycleId), eq(table.clientRequestId, normalized.clientRequestId),
           )).limit(1))[0];
           if (duplicate && duplicate.id !== body.entityId) {
             if (ridePayloadHash(duplicate) !== ridePayloadHash({ ...duplicate, ...normalized })) {
               throw Object.assign(new Error("Ride clientRequestId was reused with a different payload"), {
                 conflict: { error: "Ride retry payload does not match the original", code: "IDEMPOTENCY_HASH_MISMATCH" },
               });
             }
             const response = {
               operationId,
               entity: duplicate,
               revision: prior?.revision ?? 1,
               motorcycleRevision: bike.revision,
             };
             await tx.update(t.syncOperationsTable).set({ response }).where(and(
               eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, operationId),
             ));
             return response;
           }
         }
        const attachment = entityType === "document" ? data.storageKey : entityType === "maintenance-record" ? data.receiptUrl : entityType === "part" ? data.photoUrl : undefined;
        if (attachment !== undefined && attachment !== null) {
           const claim = (await tx.select({
             id: t.uploadClaimsTable.id,
             status: t.uploadClaimsTable.status,
             mimeType: t.uploadClaimsTable.mimeType,
           }).from(t.uploadClaimsTable).where(and(
            eq(t.uploadClaimsTable.ownerId, ownerId), eq(t.uploadClaimsTable.motorcycleId, motorcycleId),
             eq(t.uploadClaimsTable.objectPath, attachment),
             eq(t.uploadClaimsTable.status, "COMPLETED"),
             isNull(t.uploadClaimsTable.consumedAt), gt(t.uploadClaimsTable.expiresAt, new Date()),
          )).limit(1))[0];
           if (!claim || typeof claim.mimeType !== "string" || !claim.mimeType.trim()) {
             throw Object.assign(new Error("claim"), { conflict: { error: "Attachment requires a completed upload with verified MIME metadata", code: "INVALID_SYNC_ENTITY" } });
           }
           await tx.update(t.uploadClaimsTable).set({ consumedAt: new Date(), status: "CONSUMED" }).where(and(
             eq(t.uploadClaimsTable.id, claim.id),
             eq(t.uploadClaimsTable.status, "COMPLETED"),
             isNull(t.uploadClaimsTable.consumedAt),
           ));
        }
        let child: any;
        let motorcycleRevision: number | undefined;
         if (body.operation === "delete") {
          child = (await tx.delete(table).where(and(eq(table.id, body.entityId), eq(table.motorcycleId, motorcycleId))).returning())[0] ?? { id: body.entityId, motorcycleId };
         } else if (existingChild) {
          child = (await tx.update(table).set(data).where(and(
            eq(table.id, body.entityId), eq(table.motorcycleId, motorcycleId),
          )).returning())[0];
        } else {
          child = (await tx.insert(table).values({ ...data, id: body.entityId, motorcycleId }).onConflictDoNothing().returning())[0];
          if (!child) throw Object.assign(new Error("child collision"), {
            conflict: { error: "Entity ID is unavailable", code: "ENTITY_ID_CONFLICT" },
          });
        }
         if (entityType === "ride" && body.operation !== "delete" &&
             shouldApplyRideMileage(!existingChild, child.distanceKm, existingChild, child)) {
          await tx.execute(sql`update motorcycles set current_mileage = current_mileage + ${String(child.distanceKm)}, updated_at = now(), revision = revision + 1 where id = ${motorcycleId} and owner_id = ${ownerId}`);
          const updatedBike = (await tx.select().from(t.motorcyclesTable).where(and(
            eq(t.motorcyclesTable.id, motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId),
          )).limit(1))[0];
          if (updatedBike) {
            motorcycleRevision = updatedBike.revision;
            await recordSyncChange(tx, t, {
              ownerId, entityType: "motorcycle", entityId: motorcycleId,
              revision: updatedBike.revision, payload: updatedBike, clearEpoch: ownerState.clearEpoch,
            });
          }
        }
        await tx.insert(t.syncEntitiesTable).values({ ownerId, entityType, entityId: body.entityId, revision, clearEpoch: ownerState.clearEpoch, deletedAt: body.operation === "delete" ? new Date() : null, payload: child, updatedAt: new Date() }).onConflictDoUpdate({ target: [t.syncEntitiesTable.ownerId, t.syncEntitiesTable.entityType, t.syncEntitiesTable.entityId], set: { revision, deletedAt: body.operation === "delete" ? new Date() : null, payload: child, updatedAt: new Date() } });
        await tx.insert(t.syncChangesTable).values({ ownerId, entityType, entityId: body.entityId, operation: body.operation === "delete" ? "delete" : "upsert", revision, payload: child });
        const response = { operationId, entity: child, revision, motorcycleRevision };
        await tx.update(t.syncOperationsTable).set({ response }).where(and(eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, operationId)));
        return response;
      }
      const state = (await tx.select().from(t.syncEntitiesTable).where(and(eq(t.syncEntitiesTable.ownerId, ownerId), eq(t.syncEntitiesTable.entityType, entityType), eq(t.syncEntitiesTable.entityId, body.entityId))).limit(1))[0];
      const current = (await tx.select().from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, body.entityId), eq(t.motorcyclesTable.ownerId, ownerId),
      )).limit(1))[0];
      const expected = body.expectedRevision;
      if (current || state || body.operation === "delete") requireExpectedRevision(expected);
      if (expected !== undefined && (!state ? (current?.revision !== expected) : state.revision !== expected)) {
        const conflict = { error: "Revision is stale", code: "REVISION_CONFLICT", current: state ?? current ?? null };
        throw Object.assign(new Error("revision"), { conflict });
      }
      const now = new Date();
      let row: any;
      const op = body.operation ?? "upsert";
      const garageClassification = await reconcileGarageClassifications(tx, t, ownerId, now);
      const currentAccessBike = current && (garageClassification.bikes.find((candidate: any) => candidate.id === current.id) ?? current);
      if (current && !garageBikeIsAccessible(garageClassification, currentAccessBike)) throw Object.assign(new GarageLockedError(), {
        conflict: { error: "This motorcycle is locked by current garage entitlements", code: "GARAGE_MOTORCYCLE_LOCKED" },
        status: 423,
      });
      if (op === "delete") {
        if (!current) row = { id: body.entityId, deletedAt: now, revision: (state?.revision ?? 0) + 1 };
        else {
          const purgeAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
          row = (await tx.update(t.motorcyclesTable).set({ deletedAt: now, purgeAt, updatedAt: now, revision: current.revision + 1 }).where(and(eq(t.motorcyclesTable.id, body.entityId), eq(t.motorcyclesTable.ownerId, ownerId))).returning())[0];
          await tx.execute(sql`update motorcycle_passport_shares set revoked_at=coalesce(revoked_at, now()), updated_at=now() where motorcycle_id=${current.id}`);
          await tx.execute(sql`update motorcycle_sale_listings set status='ARCHIVED', updated_at=now() where motorcycle_id=${current.id} and status='ACTIVE'`);
          await tx.execute(sql`update motorcycle_transfer_credentials set status='REVOKED', revoked_at=coalesce(revoked_at, now()), updated_at=now() where motorcycle_id=${current.id} and status='ACTIVE'`);
        }
      } else {
        if (state?.deletedAt || current?.deletedAt) throw Object.assign(new Error("revision"), { conflict: { error: "Entity is deleted", code: "TOMBSTONE_CONFLICT", current: state ?? current } });
        const identity: Record<string, any> = { ...(body.data ?? {}) };
        const initialMileage = identity.currentMileage;
        if (!current && initialMileage !== undefined &&
            (typeof initialMileage !== "number" || !Number.isFinite(initialMileage) || initialMileage < 0)) {
          throw Object.assign(new Error("Initial mileage is invalid"), {
            conflict: { error: "Initial mileage must be a finite non-negative number", code: "INVALID_SYNC_ENTITY" },
          });
        }
        if (current) {
          const submittedFields = Object.keys(identity);
          if (submittedFields.includes("currentMileage")) {
            if (Number(identity.currentMileage) !== Number(current.currentMileage)) {
              throw Object.assign(new Error("Mileage cannot be changed through sync"), {
                conflict: { error: "Mileage requires its dedicated server flow", code: "PROFILE_FIELD_IMMUTABLE" },
              });
            }
            delete identity.currentMileage;
          }
          if (submittedFields.some((field) => (SYNC_FORBIDDEN_OPERATIONAL_FIELDS as readonly string[]).includes(field) && field !== "currentMileage")) {
            throw Object.assign(new Error("This field cannot be changed through sync"), {
              conflict: { error: "Image and status require their dedicated server flows", code: "PROFILE_FIELD_IMMUTABLE" },
            });
          }
          const configuration = current.configurationId
            ? (await tx.select().from(t.motorcycleConfigurationsTable)
              .where(eq(t.motorcycleConfigurationsTable.id, current.configurationId)).limit(1))[0]
            : null;
          for (const field of SYNC_IDENTITY_FIELDS) {
            if (identity[field] === undefined) continue;
            const authoritative = field === "variant" || field === "market"
              ? configuration?.[field]
              : current[field];
            if (String(identity[field]) !== String(authoritative ?? "")) {
              throw Object.assign(new Error("Catalog motorcycle identity is immutable"), {
                conflict: { error: "Catalog motorcycle identity is immutable", code: "CATALOG_IDENTITY_IMMUTABLE" },
              });
            }
            delete identity[field];
          }
          const unsupported = Object.keys(identity).filter((field) =>
            !(SYNC_PROFILE_FIELDS as readonly string[]).includes(field) && field !== "reason",
          );
          if (unsupported.length) throw Object.assign(new Error("Unsupported motorcycle sync fields"), {
            conflict: { error: "Only nickname, color, description, VIN, and plate are sync-editable", code: "INVALID_SYNC_ENTITY" },
          });
          validateSyncProfile(identity);
        }
        // Permanent identity, mileage, image, and lifecycle state are server-owned.
        // Existing motorcycles only accept the audited profile fields below.
        const motorcycleFields = current
          ? [...SYNC_PROFILE_FIELDS]
          : ["manufacturer", "model", "modelYear", "engineSize", "nickname", "color", "description", "plateNumber", "vin", "currentMileage"];
        const data: Record<string, unknown> = Object.fromEntries(motorcycleFields
          .filter((field) => identity[field] !== undefined)
          .map((field) => [field, identity[field]]));
        let garageAccessType = currentAccessBike?.garageAccessType;
        if (!current) {
          const access = await assertGarageCapacity(tx, t, ownerId);
          garageAccessType = access.ownedMotorcycles < 1 + access.purchasedGarageSlots ? "OWNED" : "SUBSCRIPTION_ONLY";
        }
        let exactIdentity: Record<string, unknown> = {};
        if (!current && body.data?.configurationId == null) {
          throw Object.assign(new Error("configuration"), {
            conflict: { error: "configurationId is required for new motorcycles", code: "INVALID_SYNC_ENTITY" },
          });
        }
        if (!current && body.data?.configurationId != null) {
          const configuration = (await tx.select().from(t.motorcycleConfigurationsTable)
            .where(and(eq(t.motorcycleConfigurationsTable.id, String(body.data.configurationId)), eq(t.motorcycleConfigurationsTable.supported, true))).limit(1))[0];
          if (!configuration || !configuration.supported) throw Object.assign(new Error("configuration"), {
            conflict: { error: "Not yet supported", code: "NOT_YET_SUPPORTED" },
          });
          if (
            String(data.manufacturer ?? "") !== configuration.manufacturer ||
            String(data.model ?? "") !== configuration.model ||
            Number(data.modelYear) !== configuration.modelYear ||
            typeof body.data.variant !== "string" || String(body.data.variant) !== configuration.variant ||
            typeof body.data.market !== "string" || String(body.data.market) !== configuration.market
          ) {
            throw Object.assign(new Error("configuration"), {
              conflict: { error: "Configuration identity does not match catalog", code: "INVALID_SYNC_ENTITY" },
            });
          }
          exactIdentity = { configurationId: configuration.id, identityType: "CATALOG" };
        }
        const value: Record<string, unknown> = {
          ...data,
          ...exactIdentity,
          id: body.entityId,
          ownerId,
          garageAccessType,
          updatedAt: now,
          revision: (current?.revision ?? 0) + 1,
        };
        row = current
          ? (await tx.update(t.motorcyclesTable).set(value).where(and(eq(t.motorcyclesTable.id, body.entityId), eq(t.motorcyclesTable.ownerId, ownerId))).returning())[0]
          : (await insertMotorcycleWithIdentity({
            tx,
            tables: t,
            values: { ...value, manufacturer: value["manufacturer"] ?? "", model: value["model"] ?? "", modelYear: value["modelYear"] ?? 0 },
          })).row;
         if (!current) {
           const mileage = initialMileage === undefined ? 0 : initialMileage;
           await tx.insert(t.motorcycleMileageEventsTable).values({
             id: crypto.randomUUID(),
             motorcycleId: row.id,
             ownerId,
             mileage,
             source: initialMileage === undefined ? "UNKNOWN" : "INITIAL_OWNER_REPORTED",
             provenance: initialMileage === undefined ? "OWNER_REPORTED" : "OWNER_REPORTED",
             operationId,
             operationHash: bodyHash,
             recordedAt: now,
           });
         }
         if (current) {
           const changed = (SYNC_PROFILE_FIELDS as readonly string[]).filter((field) =>
             identity[field] !== undefined &&
             String(identity[field] ?? "") !== String((current as any)[field] ?? ""),
           );
           if (changed.length) {
             await tx.insert(t.motorcycleProfileChangeEventsTable).values(changed.map((field) => ({
               id: crypto.randomUUID(),
               motorcycleId: current.id,
               ownerId,
               actorId: ownerId,
               fieldName: field,
               beforeValue: (current as any)[field] == null ? null : String((current as any)[field]),
               afterValue: identity[field] == null ? null : String(identity[field]),
               reason: typeof identity.reason === "string" ? identity.reason.slice(0, 500) : null,
               revision: row.revision,
             })));
           }
         }
        if (!current && row.configurationId) {
          await tx.insert(t.motorcycleKnowledgeProfilesTable).values({
            id: crypto.randomUUID(),
            configurationId: row.configurationId,
            status: "PENDING",
          }).onConflictDoNothing({ target: t.motorcycleKnowledgeProfilesTable.configurationId });
        }
        if (row.ownerId !== ownerId) throw Object.assign(new Error("motorcycle collision"), { conflict: { error: "Not found", code: "NOT_FOUND" } });
      }
      const revision = Math.max(row.revision, (state?.revision ?? 0) + 1);
      await tx.insert(t.syncEntitiesTable).values({ ownerId, entityType, entityId: body.entityId, revision, clearEpoch: ownerState.clearEpoch, deletedAt: op === "delete" ? now : null, payload: row, updatedAt: now })
        .onConflictDoUpdate({ target: [t.syncEntitiesTable.ownerId, t.syncEntitiesTable.entityType, t.syncEntitiesTable.entityId], set: { revision, deletedAt: op === "delete" ? now : null, payload: row, updatedAt: now } });
      await tx.insert(t.syncChangesTable).values({ ownerId, entityType, entityId: body.entityId, operation: op === "delete" ? "delete" : "upsert", revision, payload: row });
      const response = { operationId, entity: row, revision };
      await tx.update(t.syncOperationsTable).set({ response }).where(and(eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, operationId)));
      return response;
    });
    let result: any;
    try {
      result = await runTransaction(true);
    } catch (error) {
      // The full wrapper rethrows this identity only after awaited rollback
      // and finalization; rollback/BEGIN/release errors cannot open final.
      // Clean native termination and pool disposition still require K-POOL-01.
      if (error !== probeAbort) throw error;
      result = await runTransaction(false);
    }
    res.status(200).json((body.entityType ?? "motorcycle") === "motorcycle" && result.entity && body.operation !== "delete"
      ? { ...result, entity: withConfigurationTruth(result.entity) }
      : result.entity && body.operation !== "delete"
        ? { ...result, entity: evidenceResourceResponse(result.entity, body.entityType) } : result);
  } catch (error: any) {
    if (error instanceof EvidenceAuthorityForbiddenError || error instanceof OdometerAuthorityForbiddenError) { res.status(403).json({ error: error.message, code: error.code }); return; }
    if (error?.hashMismatch) { res.status(409).json({ error: "Operation ID was already used with a different request", code: "IDEMPOTENCY_HASH_MISMATCH" }); return; }
    if (error instanceof MotorcycleIdentityCollisionError) { res.status(409).json({ error: "Unable to assign permanent motorcycle identity", code: "MOTORCYCLE_ID_CONFLICT" }); return; }
    if (error instanceof GarageLockedError || error?.conflict?.code === "GARAGE_MOTORCYCLE_LOCKED") { res.status(423).json({ error: "This motorcycle is locked by current garage entitlements", code: "GARAGE_MOTORCYCLE_LOCKED" }); return; }
    if (error instanceof GarageCapacityError) { res.status(409).json({ error: error.message, code: error.code }); return; }
     if (error?.conflict) { res.status(error.conflict.code === "INVALID_SYNC_ENTITY" ? 400 : error.conflict.code === "GARAGE_MOTORCYCLE_LOCKED" ? 423 : 409).json(error.conflict); return; }
    res.status(503).json({ error: "Storage unavailable" });
  }
});

router.post("/sync/clear", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const operationId = req.body?.operationId;
   if (typeof operationId !== "string" || !operationId || operationId.length > 256) { res.status(400).json({ error: "operationId is required" }); return; }
  try {
    const body = structuredClone(req.body);
    const t = await import("@workspace/db");
    const bodyHash = requestHash(body);
    const probeAbort = Symbol("D1 planned probe rollback");
    const runTransaction = (isProbe: boolean) => t.runD1Transaction(async (tx: any) => {
      let lockedOwner: any;
      if (!isProbe) {
        const owner = (await tx.insert(t.syncOwnerStateTable).values({ ownerId }).onConflictDoNothing().returning())[0] ?? (await tx.select().from(t.syncOwnerStateTable).where(eq(t.syncOwnerStateTable.ownerId, ownerId)).limit(1))[0];
        await tx.execute(sql`select 1 from sync_owner_state where owner_id = ${ownerId} for update`);
        await assertDeletionWriteAllowed(tx, ownerId);
        lockedOwner = (await tx.select().from(t.syncOwnerStateTable).where(eq(t.syncOwnerStateTable.ownerId, ownerId)).limit(1))[0];
      }
      const receipt = await claimSyncOperation(tx, ownerId, operationId, bodyHash);
      if (receipt.kind === "EXISTING_MATCH") return receipt.response;
      if (isProbe) throw probeAbort;
       const bikes = await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt), sql`${t.motorcyclesTable.garageAccessType} <> 'SUBSCRIPTION_ONLY'`));
       const lockedBikeIds = new Set((await tx.select({ id: t.motorcyclesTable.id }).from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.ownerId, ownerId), eq(t.motorcyclesTable.garageAccessType, "SUBSCRIPTION_ONLY"), isNull(t.motorcyclesTable.deletedAt)))).map((bike: any) => bike.id));
       const entities = (await tx.select().from(t.syncEntitiesTable).where(and(eq(t.syncEntitiesTable.ownerId, ownerId), isNull(t.syncEntitiesTable.deletedAt))))
         .filter((entity: any) => !(entity.entityType === "motorcycle" && lockedBikeIds.has(entity.entityId))
           && !(typeof entity.payload?.motorcycleId === "string" && lockedBikeIds.has(entity.payload.motorcycleId)));
      const now = new Date();
       const purgeAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
       for (const bike of bikes) {
         await tx.update(t.motorcyclesTable).set({ deletedAt: now, purgeAt, updatedAt: now, revision: bike.revision + 1 }).where(eq(t.motorcyclesTable.id, bike.id));
         await tx.execute(sql`update motorcycle_passport_shares set revoked_at=coalesce(revoked_at, now()), updated_at=now() where motorcycle_id=${bike.id}`);
         await tx.execute(sql`update motorcycle_sale_listings set status='ARCHIVED', updated_at=now() where motorcycle_id=${bike.id} and status='ACTIVE'`);
         await tx.execute(sql`update motorcycle_transfer_credentials set status='REVOKED', revoked_at=coalesce(revoked_at, now()), updated_at=now() where motorcycle_id=${bike.id} and status='ACTIVE'`);
          // Clear is a recoverable motorcycle tombstone, so retain nonprivate
          // component facts and their history for restore. Private evidence
          // associations are not retained across the cleared boundary.
          await tx.execute(sql`delete from component_evidence_links where motorcycle_id=${bike.id}`);
         await recordSyncChange(tx, t, {
           ownerId, entityType: "motorcycle", entityId: bike.id, revision: bike.revision + 1,
           payload: { ...bike, deletedAt: now, purgeAt, revision: bike.revision + 1 },
           deletedAt: now, clearEpoch: lockedOwner.clearEpoch + 1,
         });
       }
      for (const entity of entities) {
        const revision = entity.revision + 1;
        await tx.update(t.syncEntitiesTable).set({ deletedAt: now, revision, clearEpoch: lockedOwner.clearEpoch + 1, updatedAt: now }).where(and(eq(t.syncEntitiesTable.ownerId, ownerId), eq(t.syncEntitiesTable.entityType, entity.entityType), eq(t.syncEntitiesTable.entityId, entity.entityId)));
        await tx.insert(t.syncChangesTable).values({ ownerId, entityType: entity.entityType, entityId: entity.entityId, operation: "delete", revision, payload: entity.payload });
      }
       const result = { operationId, deleted: bikes.length + entities.length, clearEpoch: lockedOwner.clearEpoch + 1 };
      await tx.update(t.syncOperationsTable).set({ response: result }).where(and(eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, operationId)));
      await tx.update(t.syncOwnerStateTable).set({ clearEpoch: lockedOwner.clearEpoch + 1, updatedAt: now }).where(eq(t.syncOwnerStateTable.ownerId, ownerId));
      return result;
    });
    let response: any;
    try {
      response = await runTransaction(true);
    } catch (error) {
      if (error !== probeAbort) throw error;
      response = await runTransaction(false);
    }
    res.json(response);
  } catch (error: any) { if (error?.hashMismatch) { res.status(409).json({ error: "Operation ID hash mismatch", code: "IDEMPOTENCY_HASH_MISMATCH" }); return; } res.status(503).json({ error: "Storage unavailable" }); }
});
export default router;