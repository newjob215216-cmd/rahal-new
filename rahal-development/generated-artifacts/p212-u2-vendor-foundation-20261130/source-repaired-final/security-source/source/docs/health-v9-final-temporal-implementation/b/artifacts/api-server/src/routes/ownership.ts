import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { recordAuditEvent, recordSyncChange, type SyncEntityType } from "../lib/syncPrimitives";
import { assertGarageBikeAccessible, assertGarageCapacity, GarageCapacityError, GarageLockedError, lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";

const router: IRouter = Router();
const MIN_CREDENTIAL_MINUTES = 5;
const MAX_CREDENTIAL_MINUTES = 24 * 60;
export const TRANSFER_CREDENTIAL_PATTERN = /^RAHAL-XFER-[A-Za-z0-9_-]{43}$/;

class TransferError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}

const identity = (req: Request, res: Response) => {
  const id = authenticatedUserId(req);
  if (!id) { res.status(401).json({ error: "Authentication required" }); return null; }
  return id;
};
const credentialHash = (credential: string) => createHash("sha256").update(credential).digest("hex");
const secureCredential = () => `RAHAL-XFER-${randomBytes(32).toString("base64url")}`;
const hashesMatch = (left: string, right: string) => {
  const a = Buffer.from(left, "hex"); const b = Buffer.from(right, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
};

async function lockOwner(tx: any, t: any, ownerId: string) {
  await tx.insert(t.syncOwnerStateTable).values({ ownerId, clearEpoch: 0 }).onConflictDoNothing();
  await tx.execute(sql`select 1 from sync_owner_state where owner_id = ${ownerId} for update`);
  return (await tx.select().from(t.syncOwnerStateTable).where(eq(t.syncOwnerStateTable.ownerId, ownerId)).limit(1))[0];
}
async function lockOwners(tx: any, t: any, ownerIds: string[]) {
  const states = new Map<string, any>();
  for (const ownerId of [...new Set(ownerIds)].sort()) states.set(ownerId, await lockOwner(tx, t, ownerId));
  return states;
}
async function claimReceipt(tx: any, t: any, ownerId: string, operationId: string, body: unknown) {
  const requestHash = createHash("sha256").update(JSON.stringify(body)).digest("hex");
  const claimed = await tx.insert(t.syncOperationsTable).values({
    ownerId, operationId, requestHash, response: {},
  }).onConflictDoNothing({ target: [t.syncOperationsTable.ownerId, t.syncOperationsTable.operationId] }).returning();
  if (claimed[0]) return null;
  const prior = (await tx.select().from(t.syncOperationsTable).where(and(
    eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, operationId),
  )).limit(1))[0];
  if (!prior || prior.requestHash !== requestHash) throw new TransferError(409, "IDEMPOTENCY_HASH_MISMATCH", "Operation ID was already used with a different request");
  return prior.response;
}
async function readReceipt(tx: any, t: any, ownerId: string, operationId: string, body: unknown) {
  const requestHash = createHash("sha256").update(JSON.stringify(body)).digest("hex");
  const prior = (await tx.select().from(t.syncOperationsTable).where(and(
    eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, operationId),
  )).limit(1))[0];
  if (!prior) return null;
  if (prior.requestHash !== requestHash) throw new TransferError(409, "IDEMPOTENCY_HASH_MISMATCH", "Operation ID was already used with a different request");
  return prior.response;
}
async function saveReceipt(tx: any, t: any, ownerId: string, operationId: string, response: unknown) {
  await tx.update(t.syncOperationsTable).set({ response }).where(and(
    eq(t.syncOperationsTable.ownerId, ownerId), eq(t.syncOperationsTable.operationId, operationId),
  ));
}
function safeBike(bike: any) {
  return {
    id: bike.id, rahalMotorcycleId: bike.rahalMotorcycleId, manufacturer: bike.manufacturer,
    model: bike.model, modelYear: bike.modelYear, nickname: bike.nickname ?? null,
  };
}

const transferredDefinitions: Array<[SyncEntityType, string]> = [
  ["ride", "ridesTable"], ["maintenance-record", "maintenanceRecordsTable"],
  ["maintenance-schedule", "maintenanceSchedulesTable"], ["fuel-log", "fuelLogsTable"],
  ["expense", "expensesTable"], ["part", "partsTable"], ["document", "documentsTable"],
  ["history-event", "motorcycleHistoryEventsTable"],
];
function transferSafeHistory(row: any, tombstone = false) {
  return {
    id: row.id, motorcycleId: row.motorcycleId, eventType: row.eventType, eventAt: row.eventAt,
    mileage: row.mileage, title: row.title, description: row.description, severity: row.severity,
    category: row.category, provenance: row.provenance, createdAt: row.createdAt, revision: row.revision,
    correctionOf: row.correctionOf, tombstone, ownershipTransferred: true,
  };
}

/**
 * Ownership sync is a cross-account boundary.  Keep these projections
 * allowlisted even when a table gains another column: the source row must
 * never become a transfer payload by accident.
 */
function transferSafeMotorcycle(row: any) {
  return {
    id: row.id, rahalMotorcycleId: row.rahalMotorcycleId, manufacturer: row.manufacturer,
    model: row.model, modelYear: row.modelYear, engineSize: row.engineSize,
    currentMileage: row.currentMileage, nickname: row.nickname ?? null,
  };
}

function transferSafeRide(row: any) {
  return {
    id: row.id, motorcycleId: row.motorcycleId, startedAt: row.startedAt, endedAt: row.endedAt,
    distanceKm: row.distanceKm, durationSeconds: row.durationSeconds,
    averageSpeedKmh: row.averageSpeedKmh, maxSpeedKmh: row.maxSpeedKmh, createdAt: row.createdAt,
  };
}

function transferSafeMaintenanceRecord(row: any) {
  return {
    id: row.id, motorcycleId: row.motorcycleId, scheduleId: row.scheduleId,
    completedMileage: row.completedMileage, completedAt: row.completedAt,
    providerName: row.providerName, verification: row.verification, partsUsed: row.partsUsed,
    oilType: row.oilType, performedWork: row.performedWork, workshopId: row.workshopId,
    provenance: row.provenance, createdAt: row.createdAt,
  };
}

function transferSafeMaintenanceSchedule(row: any) {
  return {
    id: row.id, motorcycleId: row.motorcycleId, name: row.name,
    mileageInterval: row.mileageInterval, timeIntervalDays: row.timeIntervalDays,
    lastCompletedMileage: row.lastCompletedMileage, lastCompletedAt: row.lastCompletedAt,
    nextMileage: row.nextMileage, nextAt: row.nextAt, reminderThresholds: row.reminderThresholds,
    createdAt: row.createdAt,
  };
}

function transferSafeFuelLog(row: any) {
  return {
    id: row.id, motorcycleId: row.motorcycleId, liters: row.liters, price: row.price,
    mileage: row.mileage, fuelType: row.fuelType, recordedAt: row.recordedAt,
  };
}

function transferSafeExpense(row: any) {
  return {
    id: row.id, motorcycleId: row.motorcycleId, category: row.category, amount: row.amount,
    mileage: row.mileage, description: row.description, occurredAt: row.occurredAt,
  };
}

function transferSafePart(row: any) {
  return {
    id: row.id, motorcycleId: row.motorcycleId, name: row.name, brand: row.brand,
    partNumber: row.partNumber, installedAt: row.installedAt, installedMileage: row.installedMileage,
  };
}

function transferSafeDocument(row: any) {
  return {
    id: row.id, motorcycleId: row.motorcycleId, documentType: row.documentType,
    name: row.name, mimeType: row.mimeType, isPrivate: row.isPrivate, createdAt: row.createdAt,
  };
}

function transferSafeEntity(entityType: SyncEntityType, row: any, tombstone = false) {
  if (entityType === "history-event") return transferSafeHistory(row, tombstone);
  const payload = entityType === "ride" ? transferSafeRide(row) :
    entityType === "maintenance-record" ? transferSafeMaintenanceRecord(row) :
    entityType === "maintenance-schedule" ? transferSafeMaintenanceSchedule(row) :
    entityType === "fuel-log" ? transferSafeFuelLog(row) :
    entityType === "expense" ? transferSafeExpense(row) :
    entityType === "part" ? transferSafePart(row) :
    transferSafeDocument(row);
  return tombstone ? Object.assign({}, payload, { ownershipTransferred: true }) : payload;
}

async function recordOwnershipSync(tx: any, t: any, input: {
  oldOwnerId: string; newOwnerId: string; beforeBike: any; afterBike: any; oldEpoch: number; newEpoch: number; at: Date;
}) {
  const sourceRevision = Math.max(input.beforeBike.revision + 1, input.afterBike.revision);
  const safeBeforeBike = transferSafeMotorcycle(input.beforeBike);
  const safeAfterBike = transferSafeMotorcycle(input.afterBike);
  await recordSyncChange(tx, t, {
    ownerId: input.oldOwnerId, entityType: "motorcycle", entityId: input.beforeBike.id,
    revision: sourceRevision, clearEpoch: input.oldEpoch, deletedAt: input.at,
    payload: Object.assign({}, safeBeforeBike, { deletedAt: input.at, revision: sourceRevision, ownershipTransferred: true }),
  });
  await recordSyncChange(tx, t, {
    ownerId: input.newOwnerId, entityType: "motorcycle", entityId: input.afterBike.id,
    revision: input.afterBike.revision, clearEpoch: input.newEpoch, payload: safeAfterBike,
  });
  for (const [entityType, tableName] of transferredDefinitions) {
    const table = t[tableName];
    const rows = await tx.select().from(table).where(eq(table.motorcycleId, input.beforeBike.id));
    for (const row of rows) {
      const source = (await tx.select().from(t.syncEntitiesTable).where(and(
        eq(t.syncEntitiesTable.ownerId, input.oldOwnerId), eq(t.syncEntitiesTable.entityType, entityType),
        eq(t.syncEntitiesTable.entityId, row.id),
      )).limit(1))[0];
      const payload = transferSafeEntity(entityType, row);
      const oldPayload = transferSafeEntity(entityType, row, true);
      await recordSyncChange(tx, t, {
        ownerId: input.oldOwnerId, entityType, entityId: row.id, revision: (source?.revision ?? 0) + 1,
        clearEpoch: input.oldEpoch, deletedAt: input.at,
        payload: oldPayload,
      });
      const destination = (await tx.select().from(t.syncEntitiesTable).where(and(
        eq(t.syncEntitiesTable.ownerId, input.newOwnerId), eq(t.syncEntitiesTable.entityType, entityType),
        eq(t.syncEntitiesTable.entityId, row.id),
      )).limit(1))[0];
      await recordSyncChange(tx, t, {
        ownerId: input.newOwnerId, entityType, entityId: row.id, revision: (destination?.revision ?? 0) + 1,
        clearEpoch: input.newEpoch, payload,
      });
    }
  }
}

router.get("/motorcycles/:motorcycleId/ownership", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const bike = await resolveAccessibleMotorcycle(tx, t, ownerId, String(req.params.motorcycleId));
      if (!bike) return null;
      const history = await tx.select({
        status: t.motorcycleOwnershipsTable.status, startedAt: t.motorcycleOwnershipsTable.startedAt,
        endedAt: t.motorcycleOwnershipsTable.endedAt,
      }).from(t.motorcycleOwnershipsTable).where(eq(t.motorcycleOwnershipsTable.motorcycleId, bike.id));
      return { bike, history };
    });
    if (!result) { res.status(404).json({ error: "Not found" }); return; }
    const { bike, history } = result;
    res.json({ motorcycle: safeBike(bike), current: history.find((row: any) => row.status === "CURRENT") ?? null, history });
  } catch (error) { if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; } req.log?.error({ error, ownerId }, "Get motorcycle ownership failed"); res.status(503).json({ error: "Storage unavailable" }); }
});

async function createTransferCredential(req: Request, res: Response) {
  const ownerId = identity(req, res); if (!ownerId) return;
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId : "";
  const expiresInMinutes = Number(req.body?.expiresInMinutes ?? 60);
  if (!operationId || !Number.isInteger(expiresInMinutes) || expiresInMinutes < MIN_CREDENTIAL_MINUTES || expiresInMinutes > MAX_CREDENTIAL_MINUTES) {
    res.status(400).json({ error: `operationId and expiresInMinutes (${MIN_CREDENTIAL_MINUTES}-${MAX_CREDENTIAL_MINUTES}) are required` }); return;
  }
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const receiptId = `transfer-credential:${req.params.motorcycleId}:${operationId}`;
      const replay = await claimReceipt(tx, t, ownerId, receiptId, { motorcycleId: req.params.motorcycleId, expiresInMinutes });
      if (replay) return { replay: true, response: replay };
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
      )).limit(1))[0];
      if (!bike) throw new TransferError(404, "NOT_FOUND", "Not found");
      await tx.select().from(t.motorcycleTransferCredentialsTable).where(and(
        eq(t.motorcycleTransferCredentialsTable.motorcycleId, bike.id), eq(t.motorcycleTransferCredentialsTable.status, "ACTIVE"),
      )).for("update");
      const lockedBike = (await tx.select().from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, bike.id), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
      )).for("update").limit(1))[0];
      if (!lockedBike) throw new TransferError(409, "TRANSFER_SOURCE_CHANGED", "Motorcycle ownership is no longer transferable");
      await assertGarageBikeAccessible(tx, t, ownerId, lockedBike);
      const now = new Date();
      await tx.update(t.motorcycleTransferCredentialsTable).set({ status: "REVOKED", revokedAt: now, updatedAt: now }).where(and(
        eq(t.motorcycleTransferCredentialsTable.motorcycleId, bike.id), eq(t.motorcycleTransferCredentialsTable.status, "ACTIVE"),
      ));
      const credential = secureCredential();
      const expiresAt = new Date(now.getTime() + expiresInMinutes * 60_000);
      const row = (await tx.insert(t.motorcycleTransferCredentialsTable).values({
        id: randomUUID(), motorcycleId: lockedBike.id, issuingOwnerId: ownerId, credentialHash: credentialHash(credential),
        status: "ACTIVE", expiresAt,
      }).returning())[0];
      const response = { credentialId: row.id, motorcycle: safeBike(lockedBike), status: row.status, expiresAt: row.expiresAt };
      await saveReceipt(tx, t, ownerId, receiptId, response);
      await recordAuditEvent(tx, t, {
        userId: ownerId, motorcycleId: lockedBike.id, action: "TRANSFER_CREDENTIAL_CREATED",
        entityType: "motorcycle_transfer_credential", entityId: row.id,
        after: { status: row.status, expiresAt: row.expiresAt, rahalMotorcycleId: lockedBike.rahalMotorcycleId },
      });
      return { replay: false, response, credential };
    });
    res.status(result.replay ? 200 : 201).json(result.replay ? { ...result.response, credentialAvailable: false } : { ...result.response, credential: result.credential, credentialAvailable: true });
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error instanceof TransferError) { res.status(error.status).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, ownerId }, "Create transfer credential failed"); res.status(503).json({ error: "Storage unavailable" });
  }
}

router.post("/motorcycles/:motorcycleId/transfer-credentials", createTransferCredential);
router.post("/motorcycles/:motorcycleId/ownership-transfer/qr/prepare", createTransferCredential);

router.get("/motorcycles/:motorcycleId/transfer-credentials", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    const credentials = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
      )).limit(1))[0];
      if (!bike) throw new TransferError(404, "NOT_FOUND", "Not found");
      await tx.select().from(t.motorcycleTransferCredentialsTable).where(eq(
        t.motorcycleTransferCredentialsTable.motorcycleId, bike.id,
      )).for("update");
      const lockedBike = (await tx.select().from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, bike.id), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
      )).for("update").limit(1))[0];
      if (!lockedBike) throw new TransferError(404, "NOT_FOUND", "Not found");
      await assertGarageBikeAccessible(tx, t, ownerId, lockedBike);
      const now = new Date();
      await tx.update(t.motorcycleTransferCredentialsTable).set({ status: "EXPIRED", updatedAt: now }).where(and(
        eq(t.motorcycleTransferCredentialsTable.motorcycleId, lockedBike.id), eq(t.motorcycleTransferCredentialsTable.status, "ACTIVE"),
        sql`${t.motorcycleTransferCredentialsTable.expiresAt} <= ${now}`,
      ));
      const rows = await tx.select({
        credentialId: t.motorcycleTransferCredentialsTable.id, status: t.motorcycleTransferCredentialsTable.status,
        expiresAt: t.motorcycleTransferCredentialsTable.expiresAt, usedAt: t.motorcycleTransferCredentialsTable.usedAt,
        revokedAt: t.motorcycleTransferCredentialsTable.revokedAt,
      }).from(t.motorcycleTransferCredentialsTable).where(and(
        eq(t.motorcycleTransferCredentialsTable.motorcycleId, lockedBike.id), eq(t.motorcycleTransferCredentialsTable.issuingOwnerId, ownerId),
      ));
      return rows;
    });
    res.json(credentials);
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error instanceof TransferError) { res.status(error.status).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, ownerId }, "List transfer credentials failed"); res.status(503).json({ error: "Storage unavailable" });
  }
});

router.delete("/motorcycles/:motorcycleId/transfer-credentials/:credentialId", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId : "";
  if (!operationId) { res.status(400).json({ error: "operationId is required" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const response = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId);
      const receiptId = `transfer-revoke:${req.params.credentialId}:${operationId}`;
      const replay = await claimReceipt(tx, t, ownerId, receiptId, { motorcycleId: req.params.motorcycleId, credentialId: req.params.credentialId });
      if (replay) return replay;
      const row = (await tx.select().from(t.motorcycleTransferCredentialsTable).where(and(
        eq(t.motorcycleTransferCredentialsTable.id, req.params.credentialId), eq(t.motorcycleTransferCredentialsTable.motorcycleId, req.params.motorcycleId),
        eq(t.motorcycleTransferCredentialsTable.issuingOwnerId, ownerId),
      )).for("update").limit(1))[0];
      if (!row) throw new TransferError(404, "NOT_FOUND", "Not found");
      const lockedBike = (await tx.select().from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, row.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
      )).for("update").limit(1))[0];
      if (!lockedBike) throw new TransferError(409, "TRANSFER_SOURCE_CHANGED", "Motorcycle ownership is no longer transferable");
      await assertGarageBikeAccessible(tx, t, ownerId, lockedBike);
      const now = new Date();
      if (row.status === "ACTIVE") await tx.update(t.motorcycleTransferCredentialsTable).set({ status: "REVOKED", revokedAt: now, updatedAt: now }).where(eq(t.motorcycleTransferCredentialsTable.id, row.id));
      const response = { credentialId: row.id, status: row.status === "ACTIVE" ? "REVOKED" : row.status };
      await saveReceipt(tx, t, ownerId, receiptId, response);
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: row.motorcycleId, action: "TRANSFER_CREDENTIAL_REVOKED", entityType: "motorcycle_transfer_credential", entityId: row.id, before: { status: row.status }, after: response });
      return response;
    });
    res.json(response);
  } catch (error: any) {
    if (error instanceof TransferError) { res.status(error.status).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, ownerId }, "Revoke transfer credential failed"); res.status(503).json({ error: "Storage unavailable" });
  }
});

router.post("/ownership/transfers/validate", async (req, res) => {
  const recipientId = identity(req, res); if (!recipientId) return;
  const credential = typeof req.body?.credential === "string" ? req.body.credential : "";
  if (!TRANSFER_CREDENTIAL_PATTERN.test(credential)) { res.status(400).json({ error: "Invalid transfer credential" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const response = await t.db.transaction(async (tx: any) => {
      // Discovery is deliberately non-locking. All mutation decisions happen
      // only after the source and recipient owner locks are acquired.
      const discovered = (await tx.select().from(t.motorcycleTransferCredentialsTable).where(
        eq(t.motorcycleTransferCredentialsTable.credentialHash, credentialHash(credential)),
      ).limit(1))[0];
      if (!discovered || !hashesMatch(discovered.credentialHash, credentialHash(credential))) {
        throw new TransferError(404, "INVALID_TRANSFER_CREDENTIAL", "Transfer credential is invalid");
      }
      await lockOwners(tx, t, [discovered.issuingOwnerId, recipientId]);
      const row = (await tx.select().from(t.motorcycleTransferCredentialsTable).where(
        eq(t.motorcycleTransferCredentialsTable.id, discovered.id),
      ).for("update").limit(1))[0];
      if (!row || !hashesMatch(row.credentialHash, credentialHash(credential)) ||
        row.issuingOwnerId !== discovered.issuingOwnerId || row.motorcycleId !== discovered.motorcycleId) {
        throw new TransferError(404, "INVALID_TRANSFER_CREDENTIAL", "Transfer credential is invalid");
      }
      if (row.issuingOwnerId === recipientId) throw new TransferError(409, "TRANSFER_RECIPIENT_REQUIRED", "A different authenticated recipient must confirm this transfer");
      const now = new Date();
      if (row.status === "ACTIVE" && row.expiresAt <= now) {
        await tx.update(t.motorcycleTransferCredentialsTable).set({ status: "EXPIRED", updatedAt: now }).where(eq(t.motorcycleTransferCredentialsTable.id, row.id));
        await recordAuditEvent(tx, t, { userId: row.issuingOwnerId, motorcycleId: row.motorcycleId, action: "TRANSFER_CREDENTIAL_EXPIRED", entityType: "motorcycle_transfer_credential", entityId: row.id, before: { status: "ACTIVE" }, after: { status: "EXPIRED" } });
        return { unavailable: true };
      }
      if (row.status !== "ACTIVE") return { unavailable: true };
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, row.motorcycleId), eq(t.motorcyclesTable.ownerId, row.issuingOwnerId), isNull(t.motorcyclesTable.deletedAt),
      )).for("update").limit(1))[0];
      if (!bike || bike.ownerId !== row.issuingOwnerId) return { unavailable: true };
      await assertGarageBikeAccessible(tx, t, row.issuingOwnerId, bike);
      return { credentialId: row.id, motorcycle: safeBike(bike), expiresAt: row.expiresAt };
    });
    if ("unavailable" in response) { res.status(409).json({ error: "Transfer credential is unavailable", code: "TRANSFER_CREDENTIAL_UNAVAILABLE" }); return; }
    res.json(response);
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error instanceof TransferError) { res.status(error.status).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, recipientId }, "Validate transfer credential failed"); res.status(503).json({ error: "Storage unavailable" });
  }
});

router.post("/ownership/transfers/:credentialId/confirm", async (req, res) => {
  const recipientId = identity(req, res); if (!recipientId) return;
  const credential = typeof req.body?.credential === "string" ? req.body.credential : "";
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId : "";
  if (!TRANSFER_CREDENTIAL_PATTERN.test(credential) || !operationId) { res.status(400).json({ error: "credential and operationId are required" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const response = await t.db.transaction(async (tx: any) => {
      const receiptId = `ownership-transfer:${req.params.credentialId}:${operationId}`;
      const receiptBody = { credentialId: req.params.credentialId, credential: credentialHash(credential) };
      const replay = await readReceipt(tx, t, recipientId, receiptId, receiptBody);
      if (replay) return replay;
      // Read only immutable routing data before locks. Never use this row for
      // mutation decisions; it is re-read and locked after owner locks.
      const discovered = (await tx.select().from(t.motorcycleTransferCredentialsTable).where(
        eq(t.motorcycleTransferCredentialsTable.id, req.params.credentialId),
      ).limit(1))[0];
      if (!discovered || !hashesMatch(discovered.credentialHash, credentialHash(credential))) {
        throw new TransferError(404, "INVALID_TRANSFER_CREDENTIAL", "Transfer credential is invalid");
      }
      const ownerStates = await lockOwners(tx, t, [discovered.issuingOwnerId, recipientId]);
      const credentialRow = (await tx.select().from(t.motorcycleTransferCredentialsTable).where(
        eq(t.motorcycleTransferCredentialsTable.id, req.params.credentialId),
      ).for("update").limit(1))[0];
      if (!credentialRow || !hashesMatch(credentialRow.credentialHash, credentialHash(credential)) ||
        credentialRow.issuingOwnerId !== discovered.issuingOwnerId || credentialRow.motorcycleId !== discovered.motorcycleId) {
        throw new TransferError(404, "INVALID_TRANSFER_CREDENTIAL", "Transfer credential is invalid");
      }
      const concurrentReplay = await readReceipt(tx, t, recipientId, receiptId, receiptBody);
      if (concurrentReplay) return concurrentReplay;
      if (credentialRow.issuingOwnerId === recipientId) throw new TransferError(409, "TRANSFER_RECIPIENT_REQUIRED", "A different authenticated recipient must confirm this transfer");
      const now = new Date();
      if (credentialRow.status === "ACTIVE" && credentialRow.expiresAt <= now) {
        await tx.update(t.motorcycleTransferCredentialsTable).set({ status: "EXPIRED", updatedAt: now }).where(eq(t.motorcycleTransferCredentialsTable.id, credentialRow.id));
        await recordAuditEvent(tx, t, { userId: credentialRow.issuingOwnerId, motorcycleId: credentialRow.motorcycleId, action: "TRANSFER_CREDENTIAL_EXPIRED", entityType: "motorcycle_transfer_credential", entityId: credentialRow.id, before: { status: "ACTIVE" }, after: { status: "EXPIRED" } });
        return { unavailable: true };
      }
      if (credentialRow.status !== "ACTIVE") return { unavailable: true };
      const bike = (await tx.select().from(t.motorcyclesTable).where(and(
        eq(t.motorcyclesTable.id, credentialRow.motorcycleId), eq(t.motorcyclesTable.ownerId, credentialRow.issuingOwnerId), isNull(t.motorcyclesTable.deletedAt),
      )).for("update").limit(1))[0];
      if (!bike) return { unavailable: true };
      const owners = await tx.select({ id: t.usersTable.id }).from(t.usersTable).where(inArray(t.usersTable.id, [credentialRow.issuingOwnerId, recipientId]));
      if (owners.length !== 2) throw new TransferError(409, "RECIPIENT_ACCOUNT_REQUIRED", "Both transfer participants must have initialized RAHAL accounts");
      await assertGarageBikeAccessible(tx, t, credentialRow.issuingOwnerId, bike);
      let recipientAccess;
      try {
        recipientAccess = await assertGarageCapacity(tx, t, recipientId);
      } catch (error) {
        if (error instanceof GarageCapacityError) throw new TransferError(409, error.code, error.message);
        throw error;
      }
      const priorOwnership = (await tx.select().from(t.motorcycleOwnershipsTable).where(and(
        eq(t.motorcycleOwnershipsTable.motorcycleId, bike.id), eq(t.motorcycleOwnershipsTable.ownerId, credentialRow.issuingOwnerId), eq(t.motorcycleOwnershipsTable.status, "CURRENT"),
      )).for("update").limit(1))[0];
      if (!priorOwnership) throw new TransferError(409, "TRANSFER_SOURCE_CHANGED", "Motorcycle ownership is no longer transferable");
      const claimed = await claimReceipt(tx, t, recipientId, receiptId, receiptBody);
      if (claimed) return claimed;
      await tx.update(t.motorcycleOwnershipsTable).set({ status: "HISTORICAL", endedAt: now, updatedAt: now }).where(eq(t.motorcycleOwnershipsTable.id, priorOwnership.id));
      const nextOwnership = (await tx.insert(t.motorcycleOwnershipsTable).values({
        id: randomUUID(), motorcycleId: bike.id, ownerId: recipientId, status: "CURRENT", startedAt: now,
      }).returning())[0];
      // A Sale Page is bound to the retired ownership epoch. Archive it in
      // the same transfer transaction so the previous owner loses management
      // and public access immediately.
      await tx.execute(sql`update motorcycle_sale_listings set status='ARCHIVED', revision=revision+1, updated_at=${now} where motorcycle_id=${bike.id} and ownership_epoch=${priorOwnership.id} and status in ('DRAFT','ACTIVE')`);
      // In-progress journals and discarded-attempt audits are private to the
      // previous owner; never expose them across an ownership epoch.
      await tx.execute(sql`delete from ride_attempt_audit where motorcycle_id=${bike.id}`);
      await tx.execute(sql`delete from ride_sessions where motorcycle_id=${bike.id}`);
      await tx.execute(sql`select set_config('rahal.component_cleanup', 'on', true)`);
      // Component assignments carry an ownership epoch, while their profile
      // references and installed facts are reusable/nonprivate. Detach private
      // evidence links and redact owner-private fields from both live rows and
      // lifecycle snapshots; retain the sequence and mechanical facts.
      // Serial numbers are intentionally not transferable mechanical facts.
      await tx.execute(sql`delete from component_evidence_links where motorcycle_id=${bike.id}`);
      await tx.execute(sql`
        update component_transitions
        set owner_id=null, actor_id=null, ownership_epoch=null,
            before_values=rahal_redact_component_snapshot_overrides(
              before_values - 'ownerId' - 'owner_id' - 'ownershipEpoch' - 'ownership_epoch'
              - 'source' - 'serialNumber' - 'serial_number'
              - 'parameterOverrideReason' - 'parameter_override_reason'
              - 'assignmentParameterOverrideReason' - 'assignment_parameter_override_reason'),
            after_values=rahal_redact_component_snapshot_overrides(
              after_values - 'ownerId' - 'owner_id' - 'ownershipEpoch' - 'ownership_epoch'
              - 'source' - 'serialNumber' - 'serial_number'
              - 'parameterOverrideReason' - 'parameter_override_reason'
              - 'assignmentParameterOverrideReason' - 'assignment_parameter_override_reason'),
            operation_id=null, operation_hash=null,
            evidence_ids='[]'::jsonb, details='{}'::jsonb
        where motorcycle_id=${bike.id}
      `);
      await tx.execute(sql`
        update motorcycle_components
        set owner_id=${recipientId}, ownership_epoch=${nextOwnership.id},
            source='WITHHELD_ON_OWNERSHIP_TRANSFER',
            parameter_override_reason=case when parameter_override_reason is null then null else 'WITHHELD_ON_OWNERSHIP_TRANSFER' end,
            assignment_parameter_override_reason=case when assignment_parameter_override_reason is null then null else 'WITHHELD_ON_OWNERSHIP_TRANSFER' end,
            parameter_override=rahal_transferable_component_overrides(component_profile_id,parameter_override),
            serial_number=null
        where motorcycle_id=${bike.id} and owner_id=${credentialRow.issuingOwnerId}
      `);
      const transferred = (await tx.update(t.motorcyclesTable).set({
        ownerId: recipientId,
        garageAccessType: recipientAccess.ownedMotorcycles < 1 + recipientAccess.purchasedGarageSlots ? "OWNED" : "SUBSCRIPTION_ONLY",
        revision: bike.revision + 1, updatedAt: now,
      }).where(and(
        eq(t.motorcyclesTable.id, bike.id), eq(t.motorcyclesTable.ownerId, credentialRow.issuingOwnerId),
      )).returning())[0];
      if (!transferred) throw new TransferError(409, "TRANSFER_SOURCE_CHANGED", "Motorcycle ownership is no longer transferable");
      await tx.update(t.motorcycleTransferCredentialsTable).set({ status: "USED", usedAt: now, updatedAt: now }).where(eq(t.motorcycleTransferCredentialsTable.id, credentialRow.id));
      await tx.update(t.motorcycleTransferCredentialsTable).set({ status: "REVOKED", revokedAt: now, updatedAt: now }).where(and(
        eq(t.motorcycleTransferCredentialsTable.motorcycleId, bike.id), eq(t.motorcycleTransferCredentialsTable.status, "ACTIVE"), ne(t.motorcycleTransferCredentialsTable.id, credentialRow.id),
      ));
      await tx.delete(t.motorcycleLegacyIdMappingsTable).where(and(eq(t.motorcycleLegacyIdMappingsTable.ownerId, credentialRow.issuingOwnerId), eq(t.motorcycleLegacyIdMappingsTable.motorcycleId, bike.id)));
      await tx.delete(t.uploadClaimsTable).where(and(eq(t.uploadClaimsTable.ownerId, credentialRow.issuingOwnerId), eq(t.uploadClaimsTable.motorcycleId, bike.id), isNull(t.uploadClaimsTable.consumedAt)));
      await recordOwnershipSync(tx, t, {
        oldOwnerId: credentialRow.issuingOwnerId, newOwnerId: recipientId, beforeBike: bike, afterBike: transferred,
        oldEpoch: ownerStates.get(credentialRow.issuingOwnerId).clearEpoch, newEpoch: ownerStates.get(recipientId).clearEpoch, at: now,
      });
      const response = { credentialId: credentialRow.id, status: "COMPLETED", motorcycle: safeBike(transferred), revision: transferred.revision };
      await saveReceipt(tx, t, recipientId, receiptId, response);
      await recordAuditEvent(tx, t, {
        userId: credentialRow.issuingOwnerId, motorcycleId: bike.id, action: "OWNERSHIP_TRANSFER_COMPLETED",
        entityType: "motorcycle", entityId: bike.id,
        before: { ownerId: credentialRow.issuingOwnerId, rahalMotorcycleId: bike.rahalMotorcycleId },
        after: { ownerId: recipientId, rahalMotorcycleId: transferred.rahalMotorcycleId, credentialId: credentialRow.id },
      });
      await recordAuditEvent(tx, t, {
        userId: recipientId, motorcycleId: bike.id, action: "OWNERSHIP_ACCEPTED",
        entityType: "motorcycle", entityId: bike.id, after: { rahalMotorcycleId: transferred.rahalMotorcycleId, credentialId: credentialRow.id },
      });
      return response;
    });
    if (response && typeof response === "object" && "unavailable" in response) {
      res.status(409).json({ error: "Transfer credential is unavailable", code: "TRANSFER_CREDENTIAL_UNAVAILABLE" });
      return;
    }
    res.json(response);
  } catch (error: any) {
    if (error instanceof TransferError) { res.status(error.status).json({ error: error.message, code: error.code }); return; }
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, recipientId }, "Confirm motorcycle ownership transfer failed"); res.status(503).json({ error: "Storage unavailable" });
  }
});

export default router;