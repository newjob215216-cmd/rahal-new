import { instant } from "./canonicalHealthInputManifest";
import { isPrivateObjectPath } from "./objectStorage";

/** Shared policy helpers used by the route and focused regression tests. */
export const MAX_ROUTE_POINTS = 21_600; // six hours of 1 Hz GPS tracking
export const MAX_MIGRATION_ITEMS_PER_COLLECTION = 5_000;
export function validateRoutePointCount(route: unknown) {
  if (route !== undefined && (!Array.isArray(route) || route.length > MAX_ROUTE_POINTS)) {
    throw new Error(`Route may contain at most ${MAX_ROUTE_POINTS} points`);
  }
}

const RIDE_NUMERIC_FIELDS = ["distanceKm", "durationSeconds", "averageSpeedKmh", "maxSpeedKmh"] as const;
const ACTIVE_RIDE_STATUSES = new Set(["active", "pending", "recording", "in_progress", "in-progress"]);

function finiteNumber(value: unknown, field: string, options: { integer?: boolean; nonNegative?: boolean; max?: number } = {}) {
  // Numeric columns historically accepted decimal strings from the mobile
  // client. Keep that compatibility, but reject empty, NaN, and infinities at
  // the API boundary rather than relying on PostgreSQL's cast errors.
  if (typeof value === "string" && value.trim() === "") throw new Error(`Invalid ${field}`);
  const number = typeof value === "number" || typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(number) || (options.integer && !Number.isInteger(number)) ||
      (options.nonNegative && number < 0) || (options.max !== undefined && number > options.max)) {
    throw new Error(`Invalid ${field}`);
  }
  return number;
}

function pointTimestamp(value: unknown, field: string) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) throw new Error(`Invalid ${field}`);
    return value.getTime();
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`Invalid ${field}`);
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new Error(`Invalid ${field}`);
    return date.getTime();
  }
  if (typeof value === "string" && value.trim()) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new Error(`Invalid ${field}`);
    return date.getTime();
  }
  throw new Error(`Invalid ${field}`);
}

function validateCoordinateObject(value: unknown, field: string, requireCoordinates: boolean) {
  if (value === undefined || value === null) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid ${field}`);
  const point = value as Record<string, unknown>;
  const latitude = point.latitude ?? point.lat;
  const longitude = point.longitude ?? point.lng ?? point.lon;
  if (requireCoordinates && (latitude === undefined || longitude === undefined)) throw new Error(`Invalid ${field}`);
  if (latitude !== undefined) {
    if (typeof latitude !== "number") throw new Error(`Invalid ${field}.latitude`);
    const number = finiteNumber(latitude, `${field}.latitude`);
    if (number < -90 || number > 90) throw new Error(`Invalid ${field}.latitude`);
  }
  if (longitude !== undefined) {
    if (typeof longitude !== "number") throw new Error(`Invalid ${field}.longitude`);
    const number = finiteNumber(longitude, `${field}.longitude`);
    if (number < -180 || number > 180) throw new Error(`Invalid ${field}.longitude`);
  }
  for (const key of ["accuracy", "altitude", "speed", "heading"]) {
    if (point[key] === undefined || point[key] === null) continue;
    const number = finiteNumber(point[key], `${field}.${key}`, { nonNegative: key !== "altitude" });
    if (key === "heading" && number > 360) throw new Error(`Invalid ${field}.heading`);
  }
  if (point.timestamp !== undefined) pointTimestamp(point.timestamp, `${field}.timestamp`);
}

/**
 * Validate the server-owned ride contract before either the ride or mileage
 * row is written. Route points intentionally allow additional telemetry
 * fields, but latitude/longitude and known numeric fields are strict.
 */
export function validateRidePayload(value: Record<string, unknown>) {
  if (!value.startedAt) throw new Error("startedAt is required");
  const startedAt = pointTimestamp(value.startedAt, "startedAt");
  if (value.endedAt !== undefined && value.endedAt !== null) {
    const endedAt = pointTimestamp(value.endedAt, "endedAt");
    const dates = normalizeResourceDates("rides", { startedAt: value.startedAt, endedAt: value.endedAt });
    if (endedAt < startedAt || instant(dates.endedAt as Date | string) < instant(dates.startedAt as Date | string)) {
      throw new Error("endedAt must not be before startedAt");
    }
  }
  for (const field of RIDE_NUMERIC_FIELDS) {
    if (value[field] === undefined || value[field] === null) continue;
    finiteNumber(value[field], field, { nonNegative: true, integer: field === "durationSeconds", max: field === "durationSeconds" ? 60 * 60 * 24 * 7 : 1_000_000 });
  }
  if (value.clientRequestId !== undefined && value.clientRequestId !== null &&
      (typeof value.clientRequestId !== "string" || value.clientRequestId.length < 1 || value.clientRequestId.length > 256)) {
    throw new Error("Invalid clientRequestId");
  }
  validateCoordinateObject(value.startLocation, "startLocation", false);
  validateCoordinateObject(value.endLocation, "endLocation", false);
  if (value.route !== undefined && !Array.isArray(value.route)) throw new Error("Route must be an array");
  validateRoutePointCount(value.route);
  if (value.route === undefined || value.route === null) return;
  let previousTimestamp: number | undefined;
  for (const [index, point] of (value.route as unknown[]).entries()) {
    validateCoordinateObject(point, `route[${index}]`, true);
    const timestamp = point && typeof point === "object" ? (point as Record<string, unknown>).timestamp : undefined;
    if (timestamp !== undefined) {
      const currentTimestamp = pointTimestamp(timestamp, `route[${index}].timestamp`);
      if (previousTimestamp !== undefined && currentTimestamp < previousTimestamp) {
        throw new Error("Route timestamps must be non-decreasing");
      }
      previousTimestamp = currentTimestamp;
    }
  }
}

/** A stable hash of ride semantics, independent of PG numeric/date codecs. */
export function ridePayloadHash(value: Record<string, unknown>) {
  const normalize = (input: unknown): unknown => {
    if (input instanceof Date) return input.toISOString();
    if (Array.isArray(input)) return input.map(normalize);
    if (!input || typeof input !== "object") return input;
    return Object.fromEntries(Object.entries(input as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, normalize(item)]));
  };
  const fields = ["startedAt", "endedAt", ...RIDE_NUMERIC_FIELDS, "route", "startLocation", "endLocation", "syncStatus", "clientRequestId"];
  const normalized = Object.fromEntries(fields.map((field) => {
    const item = value[field] === undefined
      ? (field === "syncStatus" ? "synced" : null)
      : value[field];
    if (item !== null && RIDE_NUMERIC_FIELDS.includes(field as typeof RIDE_NUMERIC_FIELDS[number])) {
      const numeric = Number(item);
      return [field, field === "durationSeconds" ? String(numeric) : numeric.toFixed(1)];
    }
    return [field, normalize(item)];
  }));
  return JSON.stringify(normalized);
}

export function isFinalizedRide(value: Record<string, unknown> | null | undefined) {
  if (!value) return false;
  if (value.endedAt !== undefined && value.endedAt !== null) return true;
  // "synced" was the legacy default before active/background rides existed.
  // Preserve that data while making explicit active states mileage-neutral.
  return !ACTIVE_RIDE_STATUSES.has(String(value.syncStatus ?? "synced").toLowerCase());
}
export function validateMigrationCollectionCounts(collections: unknown[][]) {
  if (collections.some((items) => items.length > MAX_MIGRATION_ITEMS_PER_COLLECTION)) {
    throw new Error(`Migration collections may contain at most ${MAX_MIGRATION_ITEMS_PER_COLLECTION} items`);
  }
}
export const ownsMotorcycle = (ownerId: string, motorcycle: { ownerId: string } | null | undefined) =>
  Boolean(motorcycle && motorcycle.ownerId === ownerId);
/** Mileage is changed only for the transaction's successful first insert. */
export const shouldApplyRideMileage = (
  inserted: boolean,
  distanceKm: unknown,
  previous?: Record<string, unknown> | null,
  next?: Record<string, unknown> | null,
) => {
  if (!Number.isFinite(Number(distanceKm)) || Number(distanceKm) <= 0) return false;
  if (inserted) return isFinalizedRide(next ?? { syncStatus: "synced" });
  return !isFinalizedRide(previous) && isFinalizedRide(next);
};

export async function findOwnedMotorcycle<T extends { ownerId: string }>(
  ownerId: string,
  find: () => Promise<T | null | undefined>,
) {
  const motorcycle = await find();
  return ownsMotorcycle(ownerId, motorcycle) ? motorcycle! : null;
}

export async function createRideOnce<T>(input: {
  insert: () => Promise<T | null>;
  findDuplicate: () => Promise<T>;
  incrementMileage: () => Promise<void>;
}) {
  const inserted = await input.insert();
  if (!inserted) return { row: await input.findDuplicate(), duplicate: true };
  await input.incrementMileage();
  return { row: inserted, duplicate: false };
}

/**
 * Shared POST/PATCH transaction ordering. Validation occurs before the resource
 * write; claim consumption occurs after it in the same transaction so either
 * both changes commit or both roll back.
 */
export async function runValidatedResourceTransaction<TTransaction, TRow>(input: {
  transaction: (work: (tx: TTransaction) => Promise<TRow>) => Promise<TRow>;
  validate: (tx: TTransaction) => Promise<string | null>;
  write: (tx: TTransaction) => Promise<TRow>;
  consumeClaim: (tx: TTransaction, path: string) => Promise<boolean>;
}) {
  return input.transaction(async (tx) => {
    const attachmentPath = await input.validate(tx);
    const row = await input.write(tx);
    if (attachmentPath && !await input.consumeClaim(tx, attachmentPath)) {
      throw new Error("Attachment claim was no longer available");
    }
    return row;
  });
}

const resourceDateFields: Record<string, string[]> = {
  rides: ["startedAt", "endedAt"],
  "maintenance-schedules": ["lastCompletedAt", "nextAt"],
  "maintenance-records": ["completedAt"],
  "fuel-logs": ["recordedAt"],
  expenses: ["occurredAt"],
  parts: ["installedAt"],
};

export function normalizeResourceDates(resource: string, value: Record<string, unknown>) {
  const normalized = { ...value };
  for (const field of resourceDateFields[resource] ?? []) {
    const input = normalized[field];
    if (input === undefined || input === null || input instanceof Date) continue;
    if (typeof input !== "string" && typeof input !== "number") throw new Error(`Invalid ${field}`);
    if (resource === "rides" && typeof input === "string" && /\.\d{4,}(?:Z|[+-]\d\d(?::?\d\d)?)$/.test(input)) {
      const precise = instant(input);
      if (!precise.endsWith("000Z")) {
        normalized[field] = precise;
        continue;
      }
    }
    const date = new Date(input);
    if (Number.isNaN(date.getTime())) throw new Error(`Invalid ${field}`);
    normalized[field] = date;
  }
  return normalized;
}
export function privateAttachmentClaimPath(current: unknown, next: unknown) {
  if (next === undefined || next === null || next === current) return null;
  // Keep accepting the historical one-segment reference shape for callers
  // that only compare an already persisted value. New writes are checked
  // against isPrivateObjectPath by the owning route.
  if (typeof next !== "string" || (!isPrivateObjectPath(next) && !/^\/objects\/[a-zA-Z0-9-]{1,128}$/.test(next))) {
    throw new Error("Private image requires an upload claim");
  }
  return next;
}

export function validateMigrationReferences(input: {
  ownerId: string;
  motorcycles: Array<{ id: string; ownerId: string }>;
  schedules: Array<{ id: string; motorcycleId: string }>;
  records: Array<{ motorcycleId: string; scheduleId?: string | null }>;
}) {
  if (input.motorcycles.some((bike) => bike.ownerId !== input.ownerId)) throw new Error("Motorcycle owner mismatch");
  const bikes = new Set(input.motorcycles.map((bike) => bike.id));
  const schedules = new Map(input.schedules.map((schedule) => [schedule.id, schedule.motorcycleId]));
  for (const schedule of input.schedules) if (!bikes.has(schedule.motorcycleId)) throw new Error("Schedule motorcycle mismatch");
  for (const record of input.records) {
    if (!bikes.has(record.motorcycleId)) throw new Error("Record motorcycle mismatch");
    if (record.scheduleId && schedules.get(record.scheduleId) !== record.motorcycleId) throw new Error("Record schedule mismatch");
  }
}

export const accountDeletePlan = [
  "aiMessages", "aiConversations", "auditLogs", "documents", "parts", "expenses",
  "fuelLogs", "rides", "maintenanceRecords", "maintenanceSchedules", "motorcycleSources",
  "evidenceLinks", "mileageCorrections", "mileageEvents", "profileChangeEvents", "evidence", "assets",
  "uploadClaims", "syncOperations", "syncChanges", "syncEntities", "syncOwnerState",
  "billingEvents", "billingPurchases", "billingEntitlements", "billingSubscriptions",
  "garageSlots", "subscriptions", "motorcycles", "user",
] as const;

export async function runAccountDeletePlan(
  actions: Partial<Record<(typeof accountDeletePlan)[number], () => Promise<void>>>,
) {
  for (const step of accountDeletePlan) await actions[step]?.();
}
export const motorcycleDeletePlan = accountDeletePlan.filter((step) => [
  "auditLogs", "documents", "parts", "expenses", "fuelLogs", "rides",
  "maintenanceRecords", "maintenanceSchedules", "motorcycleSources", "evidenceLinks",
  "mileageCorrections", "mileageEvents", "profileChangeEvents", "evidence", "assets",
  "uploadClaims", "motorcycles",
].includes(step));
export async function runMotorcycleDeletePlan(actions: Record<string, () => Promise<void>>) {
  for (const step of motorcycleDeletePlan) await actions[step]?.();
}