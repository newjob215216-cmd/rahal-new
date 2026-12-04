import { createHash, randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";

/** Canonical JSON is intentionally recursive: object insertion order is not data. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(",")}}`;
}
export function requestHash(value: unknown) {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

/** Protocol surface is deliberately explicit; no table/column names come from clients. */
export const SYNC_ENTITY_TYPES = [
  "motorcycle", "maintenance-schedule", "maintenance-record", "ride",
  "fuel-log", "expense", "part", "document", "history-event",
] as const;
export type SyncEntityType = typeof SYNC_ENTITY_TYPES[number];
export const isSyncEntityType = (value: unknown): value is SyncEntityType =>
  typeof value === "string" && (SYNC_ENTITY_TYPES as readonly string[]).includes(value);
export const SYNC_CHILD_FIELDS: Record<string, readonly string[]> = {
  "maintenance-schedule": ["name","mileageInterval","timeIntervalDays","lastCompletedMileage","lastCompletedAt","nextMileage","nextAt","sourceId","reminderThresholds"],
  "maintenance-record": ["scheduleId","completedMileage","completedAt","providerName","verification","partsUsed","oilType","cost","notes","receiptUrl"],
  ride: ["startedAt","endedAt","distanceKm","durationSeconds","averageSpeedKmh","maxSpeedKmh","route","startLocation","endLocation","syncStatus","clientRequestId"],
  "fuel-log": ["liters","price","mileage","fuelType","recordedAt"],
  expense: ["category","amount","mileage","description","occurredAt"],
  part: ["name","brand","partNumber","installedAt","installedMileage","price","photoUrl","notes"],
  document: ["documentType","name","storageKey","mimeType","isPrivate"],
  "history-event": ["eventType","eventAt","mileage","title","description","severity","category","attachmentObjectPaths","tombstone","correctionOf","correctionReason"],
};
export function planSyncFields(entityType: string, input: Record<string, unknown>) {
  return Object.fromEntries((SYNC_CHILD_FIELDS[entityType] ?? []).filter((field) => input[field] !== undefined).map((field) => [field, input[field]]));
}
export const nextTombstoneRevision = (revision: number | undefined) => (revision ?? 0) + 1;

/** Must be called inside the caller's transaction. */
export async function recordSyncChange(tx: any, tables: any, input: {
  ownerId: string; entityType: SyncEntityType; entityId: string; revision: number;
  payload: unknown; deletedAt?: Date | null; clearEpoch?: number;
}) {
  const now = new Date();
  await tx.insert(tables.syncEntitiesTable).values({
    ownerId: input.ownerId, entityType: input.entityType, entityId: input.entityId,
    revision: input.revision, clearEpoch: input.clearEpoch ?? 0,
    deletedAt: input.deletedAt ?? null, payload: input.payload, updatedAt: now,
  }).onConflictDoUpdate({
    target: [tables.syncEntitiesTable.ownerId, tables.syncEntitiesTable.entityType, tables.syncEntitiesTable.entityId],
    set: { revision: input.revision, clearEpoch: input.clearEpoch ?? 0, deletedAt: input.deletedAt ?? null, payload: input.payload, updatedAt: now },
  });
  await tx.insert(tables.syncChangesTable).values({
    ownerId: input.ownerId, entityType: input.entityType, entityId: input.entityId,
    operation: input.deletedAt ? "delete" : "upsert", revision: input.revision, payload: input.payload,
  });
}

/** Ownership events use the existing audit table and never include credentials. */
export async function recordAuditEvent(tx: any, tables: any, input: {
  userId: string; motorcycleId?: string | null; action: string; entityType: string; entityId: string;
  before?: unknown; after?: unknown;
}) {
  await tx.insert(tables.auditLogsTable).values({
    id: randomUUID(), userId: input.userId, motorcycleId: input.motorcycleId ?? null,
    action: input.action, entityType: input.entityType, entityId: input.entityId,
    before: input.before ?? null, after: input.after ?? null,
  });
}

export async function deleteMotorcycleChildrenWithTombstones(
  tx: any, tables: any, ownerId: string, motorcycleId: string, clearEpoch = 0,
) {
  const definitions: Array<[SyncEntityType, string]> = [
    ["ride", "ridesTable"], ["maintenance-record", "maintenanceRecordsTable"],
    ["maintenance-schedule", "maintenanceSchedulesTable"], ["fuel-log", "fuelLogsTable"],
    ["expense", "expensesTable"], ["part", "partsTable"], ["document", "documentsTable"],
    ["history-event", "motorcycleHistoryEventsTable"],
  ];
  const deletedAt = new Date();
  for (const [entityType, tableName] of definitions) {
    const table = tables[tableName];
    const rows = await tx.select().from(table).where(eq(table.motorcycleId, motorcycleId));
    for (const row of rows) {
      // Phase 7 maintenance records are immutable append-only evidence. A
      // motorcycle tombstone retains them; legacy records remain compatible.
      if (entityType === "maintenance-record" && (row.maintenanceRuleKey || row.maintenanceEventKey || row.completionOperationId)) continue;
      const prior = (await tx.select({ revision: tables.syncEntitiesTable.revision })
        .from(tables.syncEntitiesTable).where(and(
          eq(tables.syncEntitiesTable.ownerId, ownerId),
          eq(tables.syncEntitiesTable.entityType, entityType),
          eq(tables.syncEntitiesTable.entityId, row.id),
        )).limit(1))[0];
      await recordSyncChange(tx, tables, {
        ownerId, entityType, entityId: row.id, revision: (prior?.revision ?? 0) + 1,
        payload: row, deletedAt, clearEpoch,
      });
    }
    if (entityType === "history-event") continue;
    if (entityType === "maintenance-record") {
      for (const row of rows) {
        if (row.maintenanceRuleKey || row.maintenanceEventKey || row.completionOperationId) continue;
        await tx.delete(table).where(eq(table.id, row.id));
      }
    } else {
      await tx.delete(table).where(eq(table.motorcycleId, motorcycleId));
    }
  }
}