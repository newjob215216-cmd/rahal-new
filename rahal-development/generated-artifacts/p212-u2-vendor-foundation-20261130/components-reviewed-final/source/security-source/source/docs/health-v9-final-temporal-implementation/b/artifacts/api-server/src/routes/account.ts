import { Router, type IRouter, type Request, type Response } from "express";
import { rejectOdometerAuthorityInput } from "../lib/odometerAuthority";
import { clerkClient } from "@clerk/express";
import { randomUUID } from "node:crypto";
import { and, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { normalizeResourceDates, runAccountDeletePlan, validateMigrationCollectionCounts, validateMigrationReferences, validateRoutePointCount, validateRidePayload } from "../lib/privateHistory";
import { enqueuePrivateObjectCleanup } from "../lib/privateObjectCleanup";
import { recordSyncChange, requestHash, type SyncEntityType } from "../lib/syncPrimitives";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { isDevelopmentMockRequest } from "../lib/developmentMockAuth";
import { MotorcycleIdentityCollisionError, RAHAL_MOTORCYCLE_ID_PATTERN, insertMotorcycleWithIdentity } from "../lib/motorcycleIdentity";
import { assertGarageCapacity, GarageCapacityError, lockGarageOwner } from "../lib/garageAccess";
import { isPrivateObjectPath } from "../lib/objectStorage";
import { canonicalizeUsername, USERNAME_CHANGE_COOLDOWN_MS, USERNAME_CHANGE_WINDOW_MS, USERNAME_CHANGES_PER_WINDOW, validateUsername } from "../lib/username";

const router: IRouter = Router();
const SUPPORTED_LOCALES = new Set(["en", "ar", "sa", "tr", "es", "fr", "de", "it", "pt", "zh", "ja", "ko", "ru"]);
class AccountDeletionBlockedError extends Error {
  readonly code = "OWNERSHIP_HISTORY_RETAINED";
}

function requireUserId(req: Request, res: Response) {
  const userId = authenticatedUserId(req);
  if (!userId) {
    req.log?.warn({
      boundary: "authentication",
      bearerProvided: typeof req.headers.authorization === "string" &&
        req.headers.authorization.startsWith("Bearer "),
    }, "Account bootstrap authentication failed");
    res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" });
    return null;
  }
  return userId;
}

/**
 * Resolve identity profile data from Clerk's server API, rather than JWT
 * custom claims (which are deployment-configurable and commonly absent).
 * Deliberately return only the verified primary address; callers must not log
 * the returned value or Clerk errors.
 */
export async function verifiedClerkEmail(userId: string): Promise<string | null> {
  const user = await clerkClient.users.getUser(userId);
  const primaryId = user.primaryEmailAddressId;
  const address = user.emailAddresses.find((candidate) => candidate.id === primaryId);
  if (!address || address.verification?.status !== "verified") return null;
  const email = address.emailAddress.trim().toLowerCase();
  return email && email.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

function isUniqueViolation(error: unknown): boolean {
  const candidate = error as { code?: string; cause?: { code?: string } };
  return candidate?.code === "23505" || candidate?.cause?.code === "23505";
}

router.post("/account/bootstrap", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const submittedEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  // In production the body is untrusted. Clerk's verified email claim is the
  // sole source of truth; test and development mock auth retain the legacy
  // body contract so existing bootstrap fixtures remain useful.
  let email = submittedEmail;
  const trustedBootstrap = isDevelopmentMockRequest(req) || process.env.NODE_ENV === "test";
  if (!trustedBootstrap) {
    try {
      email = (await verifiedClerkEmail(userId)) ?? "";
    } catch {
      // Do not expose Clerk response details, user identifiers, emails, or
      // tokens. A transient Clerk failure must not fall back to body input.
      req.log?.warn({ boundary: "authentication", userId }, "Clerk profile verification unavailable");
      res.status(503).json({ error: "Account identity verification is temporarily unavailable", code: "IDENTITY_VERIFICATION_UNAVAILABLE" });
      return;
    }
    if (!email) {
      res.status(400).json({ error: "A verified Clerk account email is required", code: "VERIFIED_EMAIL_REQUIRED" });
      return;
    }
  }
  // Display names are presentation data, not identity; normalize them for
  // stable Unicode storage while retaining their original script/casing.
  const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.normalize("NFKC").trim() : null;
  const preferredLocale = typeof req.body?.preferredLocale === "string" ? req.body.preferredLocale : null;
  if (!email || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "A valid verified account email is required", code: "INVALID_ACCOUNT_PROFILE" });
    return;
  }
  if ((fullName?.length ?? 0) > 200 || (preferredLocale !== null && !SUPPORTED_LOCALES.has(preferredLocale))) {
    res.status(400).json({ error: "The account profile is invalid", code: "INVALID_ACCOUNT_PROFILE" });
    return;
  }

  try {
    const { db, usersTable, syncOwnerStateTable } = await import("@workspace/db");
    const account = await db.transaction(async (tx) => {
      const [saved] = await tx
        .insert(usersTable)
        .values({
          id: userId,
          email,
          ...(fullName ? { displayName: fullName } : {}),
          ...(preferredLocale ? { preferredLocale } : {}),
        })
        .onConflictDoUpdate({
          target: usersTable.id,
          set: {
            email,
            ...(fullName ? { displayName: fullName } : {}),
            ...(preferredLocale ? { preferredLocale } : {}),
          },
        })
        .returning({ preferredLocale: usersTable.preferredLocale, username: usersTable.username });
      await tx.insert(syncOwnerStateTable)
        .values({ ownerId: userId, clearEpoch: 0 })
        .onConflictDoNothing({ target: syncOwnerStateTable.ownerId });
      return saved;
    });

    res.json({
      userId,
      migratedMotorcycles: 0,
      // Bootstrap never consumes local data. Migration requires an explicit
      // choice in the signed-in account screen.
      migrationStatus: "ready",
      preferredLocale: account?.preferredLocale ?? preferredLocale ?? "en",
      username: account?.username ?? null,
    });
  } catch (error) {
    const pgCode = (error as { code?: string })?.code;
    if (pgCode === "23505") {
      req.log?.warn({ boundary: "storage", userId, pgCode }, "Account bootstrap identity conflict");
      res.status(409).json({ error: "This account profile belongs to another identity", code: "ACCOUNT_IDENTITY_CONFLICT" });
      return;
    }
    // Drizzle errors may embed bound email/display-name values in `params`.
    // Log only the SQLSTATE, never the full query/error object.
    req.log?.error({ boundary: "storage", pgCode: (error as { cause?: { code?: string } })?.cause?.code ?? pgCode }, "Account bootstrap storage failed");
    res.status(503).json({ error: "Account storage is not configured yet", code: "ACCOUNT_STORAGE_UNAVAILABLE" });
  }
});

router.get("/account/username/availability", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const raw = typeof req.query.username === "string" ? req.query.username : "";
  const validation = validateUsername(raw);
  if (!validation.ok) {
    res.status(400).json({ available: false, code: validation.code, error: validation.message });
    return;
  }
  try {
    const { db, usersTable } = await import("@workspace/db");
    const existing = (await db.select({ id: usersTable.id }).from(usersTable)
      .where(eq(usersTable.usernameCanonical, validation.canonical)).limit(1))[0];
    res.json({ available: !existing || existing.id === userId, username: validation.username });
  } catch (error) {
    req.log?.error({ boundary: "username", pgCode: (error as { cause?: { code?: string } })?.cause?.code }, "Username availability failed");
    res.status(503).json({ error: "Username storage is unavailable", code: "USERNAME_STORAGE_UNAVAILABLE" });
  }
});

router.put("/account/username", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const supplied = req.body?.username;
  if (supplied === null || supplied === undefined) {
    res.status(400).json({ error: "Username is required; use an empty string only if clearing is supported", code: "INVALID_USERNAME" });
    return;
  }
  const validation = validateUsername(supplied);
  if (!validation.ok) {
    res.status(400).json({ error: validation.message, code: validation.code });
    return;
  }
  try {
    const { db, usersTable } = await import("@workspace/db");
    const saved = await db.transaction(async (tx) => {
      // Lock the owner row so concurrent changes cannot bypass cooldown or
      // the per-window throttle, while the unique index arbitrates collisions.
      const owner = (await tx.select().from(usersTable).where(eq(usersTable.id, userId)).for("update"))[0];
      if (!owner) throw Object.assign(new Error("Account bootstrap is required"), { status: 409, code: "ACCOUNT_NOT_BOOTSTRAPPED" });
      if (owner.usernameCanonical === validation.canonical) return owner;
      const now = new Date();
      if (owner.usernameLastChangedAt && now.getTime() - owner.usernameLastChangedAt.getTime() < USERNAME_CHANGE_COOLDOWN_MS) {
        throw Object.assign(new Error("Username changes are limited to once every 14 days"), { status: 429, code: "USERNAME_COOLDOWN" });
      }
      const windowStart = owner.usernameChangeWindowStartedAt;
      const inWindow = windowStart && now.getTime() - windowStart.getTime() < USERNAME_CHANGE_WINDOW_MS;
      const count = inWindow ? owner.usernameChangeWindowCount : 0;
      if (count >= USERNAME_CHANGES_PER_WINDOW) {
        throw Object.assign(new Error("Too many username changes; try again later"), { status: 429, code: "USERNAME_RATE_LIMITED" });
      }
      return (await tx.update(usersTable).set({
        username: validation.username,
        usernameCanonical: validation.canonical,
        usernameLastChangedAt: now,
        usernameChangeWindowStartedAt: inWindow ? windowStart : now,
        usernameChangeWindowCount: count + 1,
      }).where(eq(usersTable.id, userId)).returning())[0];
    });
    res.json({ username: saved.username, usernameCanonical: saved.usernameCanonical });
  } catch (error) {
    const status = (error as { status?: number }).status;
    if (isUniqueViolation(error)) {
      res.status(409).json({ error: "That username is already taken", code: "USERNAME_TAKEN" });
      return;
    }
    if (status) {
      res.status(status).json({ error: (error as Error).message, code: (error as { code?: string }).code });
      return;
    }
    req.log?.error({ boundary: "username", pgCode: (error as { cause?: { code?: string } })?.cause?.code }, "Username update failed");
    res.status(503).json({ error: "Username storage is unavailable", code: "USERNAME_STORAGE_UNAVAILABLE" });
  }
});

router.post("/account/migrate", async (req, res) => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const motorcycles = Array.isArray(req.body?.motorcycles) ? req.body.motorcycles : [];
  const rides = Array.isArray(req.body?.rides) ? req.body.rides : [];
  const schedules = Array.isArray(req.body?.schedules) ? req.body.schedules : [];
  const records = Array.isArray(req.body?.records) ? req.body.records : [];
  if ([req.body, ...motorcycles, ...rides, ...schedules, ...records].some((input) => rejectOdometerAuthorityInput(input, res))) return;
  const motorcycleMappings: Array<{ legacyMotorcycleId: string; motorcycleId: string; rahalMotorcycleId: string }> = [];
  try { validateMigrationCollectionCounts([motorcycles, rides, schedules, records]); rides.forEach((ride: any) => validateRoutePointCount(ride?.route)); }
  catch (error) { res.status(413).json({ error: (error as Error).message, code: "MIGRATION_TOO_LARGE" }); return; }
  try {
    const { db, motorcyclesTable, motorcycleIdentityReservationsTable, motorcycleLegacyIdMappingsTable, motorcycleOwnershipsTable, ridesTable, maintenanceSchedulesTable, maintenanceRecordsTable, uploadClaimsTable, motorcycleMileageEventsTable, motorcycleAssetsTable, motorcycleProfileChangeEventsTable, syncEntitiesTable, syncChangesTable, syncOwnerStateTable, billingEntitlementsTable, billingSubscriptionsTable } = await import("@workspace/db");
    // IDs are namespaced by Clerk owner and local ID. Replaying this request
    // after a timeout is harmless: every insert is conflict-safe.
    await db.transaction(async (tx) => {
      await tx.insert(syncOwnerStateTable).values({ ownerId: userId, clearEpoch: 0 }).onConflictDoNothing();
      const lockedOwner = (await tx.select({ ownerId: syncOwnerStateTable.ownerId, clearEpoch: syncOwnerStateTable.clearEpoch }).from(syncOwnerStateTable)
        .where(eq(syncOwnerStateTable.ownerId, userId)).for("update"))[0];
      if (lockedOwner.clearEpoch !== 0) throw new Error("Migration predates garage clear");
      const bikeId = (id: unknown) => `${userId}:${String(id)}`;
      const scheduleId = (id: unknown) => `${userId}:schedule:${String(id)}`;
      if ([...motorcycles, ...schedules, ...records, ...rides].some((item: any) => !item || typeof item.id !== "string")) throw new Error("Every migrated item requires an id");
      const canonicalMotorcycleIds = new Map<string, string>();
      for (const item of motorcycles as Record<string, unknown>[]) {
        const legacyId = String(item.id);
        const alias = (await tx.select().from(motorcycleLegacyIdMappingsTable).where(and(
          eq(motorcycleLegacyIdMappingsTable.ownerId, userId),
          eq(motorcycleLegacyIdMappingsTable.legacyId, legacyId),
        )).limit(1))[0];
        let motorcycleId = alias?.motorcycleId;
        const suppliedRahalId = item.rahalMotorcycleId;
        if (!motorcycleId && suppliedRahalId !== undefined) {
          if (typeof suppliedRahalId !== "string" || !RAHAL_MOTORCYCLE_ID_PATTERN.test(suppliedRahalId)) {
            throw new Error("Invalid permanent motorcycle identity");
          }
          const bike = (await tx.select().from(motorcyclesTable).where(and(
            eq(motorcyclesTable.ownerId, userId),
            eq(motorcyclesTable.rahalMotorcycleId, suppliedRahalId),
          )).limit(1))[0];
          if (!bike) throw new Error("Unknown permanent motorcycle identity");
          motorcycleId = bike.id;
        }
        canonicalMotorcycleIds.set(legacyId, motorcycleId ?? bikeId(legacyId));
      }
      const canonicalBikeId = (id: unknown) => canonicalMotorcycleIds.get(String(id)) ?? bikeId(id);
      const plannedBikes: Array<{ id: string; ownerId: string }> = motorcycles.map((item: any) => ({ id: canonicalBikeId(item.id), ownerId: userId }));
      const plannedSchedules: Array<{ id: string; motorcycleId: string }> = schedules.map((item: any) => ({ id: scheduleId(item.id), motorcycleId: canonicalBikeId(item.motorcycleId) }));
      const plannedRecords: Array<{ motorcycleId: string; scheduleId: string | null }> = records.map((item: any) => ({ motorcycleId: canonicalBikeId(item.motorcycleId), scheduleId: item.scheduleId ? scheduleId(item.scheduleId) : null }));
      validateMigrationReferences({ ownerId: userId, motorcycles: plannedBikes, schedules: plannedSchedules, records: plannedRecords });
      for (const item of motorcycles as Record<string, unknown>[]) {
        const legacyId = String(item.id);
        const id = canonicalBikeId(legacyId);
        const alreadyStored = (await tx.select({ id: motorcyclesTable.id }).from(motorcyclesTable)
          .where(and(eq(motorcyclesTable.id, id), eq(motorcyclesTable.ownerId, userId))).limit(1))[0];
        const access = !alreadyStored ? await assertGarageCapacity(tx, {
          motorcyclesTable, billingEntitlementsTable, billingSubscriptionsTable, syncOwnerStateTable,
        }, userId) : null;
        const created = await insertMotorcycleWithIdentity({
          tx,
          tables: { motorcyclesTable, motorcycleIdentityReservationsTable, motorcycleOwnershipsTable },
          values: {
            id, ownerId: userId,
            manufacturer: String(item.manufacturer ?? "Unknown"), model: String(item.model ?? "Motorcycle"),
            modelYear: Number(item.year ?? new Date().getFullYear()), engineSize: String(item.engineSize ?? ""),
            currentMileage: String(Number(item.mileage ?? 0)), nickname: String(item.nickname ?? ""),
            garageAccessType: access && access.ownedMotorcycles < 1 + access.purchasedGarageSlots
              ? "OWNED" : access ? "SUBSCRIPTION_ONLY" : undefined,
          },
        });
        const existing = created.row;
        if (existing?.ownerId !== userId) throw new Error("Migrated motorcycle is not owned by this account");
        if (typeof item.rahalMotorcycleId === "string" && existing.rahalMotorcycleId !== item.rahalMotorcycleId) {
          throw new Error("Legacy motorcycle alias conflicts with permanent identity");
        }
        await tx.insert(motorcycleLegacyIdMappingsTable).values({ ownerId: userId, legacyId, motorcycleId: existing.id }).onConflictDoNothing();
        const mapping = (await tx.select().from(motorcycleLegacyIdMappingsTable).where(and(
          eq(motorcycleLegacyIdMappingsTable.ownerId, userId),
          eq(motorcycleLegacyIdMappingsTable.legacyId, legacyId),
        )).limit(1))[0];
        if (!mapping || mapping.motorcycleId !== existing.id) throw new Error("Legacy motorcycle alias maps to another motorcycle");
        motorcycleMappings.push({ legacyMotorcycleId: legacyId, motorcycleId: existing.id, rahalMotorcycleId: existing.rahalMotorcycleId });
        if (created.created) {
          const legacyMileage = Number(item.mileage ?? 0);
          if (!Number.isFinite(legacyMileage) || legacyMileage < 0) throw new Error("Migrated motorcycle mileage must be finite and nonnegative");
          await tx.insert(motorcycleMileageEventsTable).values({
            id: randomUUID(), motorcycleId: existing.id, ownerId: userId, mileage: legacyMileage.toFixed(1),
            source: "UNKNOWN", provenance: "LEGACY", operationId: `legacy-mileage:${existing.id}`,
            operationHash: requestHash({ motorcycleId: existing.id, mileage: legacyMileage, source: "UNKNOWN", provenance: "LEGACY" }),
            recordedAt: new Date(),
          }).onConflictDoNothing();
        }
        const imageUrl = typeof item.imageUrl === "string" ? item.imageUrl : null;
        if (imageUrl) {
           if (!isPrivateObjectPath(imageUrl)) continue;
          const current = (await tx.select().from(motorcyclesTable).where(and(eq(motorcyclesTable.id, id), eq(motorcyclesTable.ownerId, userId))).limit(1))[0];
          const primaryAsset = (await tx.select({ objectPath: motorcycleAssetsTable.objectPath }).from(motorcycleAssetsTable).where(and(
            eq(motorcycleAssetsTable.motorcycleId, id), eq(motorcycleAssetsTable.kind, "PHOTO"),
            eq(motorcycleAssetsTable.isPrimary, true), eq(motorcycleAssetsTable.status, "ACTIVE"),
          )).limit(1))[0];
          // Migration retries are safe after the claim has been consumed. A
          // newer cloud image/asset always wins and is never overwritten.
          if (current?.imageUrl === imageUrl || primaryAsset?.objectPath === imageUrl) continue;
          if (current?.imageUrl || primaryAsset?.objectPath) continue;
          const claim = (await tx.select().from(uploadClaimsTable).where(and(
            eq(uploadClaimsTable.ownerId, userId), eq(uploadClaimsTable.motorcycleId, id),
            eq(uploadClaimsTable.objectPath, imageUrl), isNull(uploadClaimsTable.consumedAt),
            eq(uploadClaimsTable.status, "COMPLETED"),
            gt(uploadClaimsTable.expiresAt, new Date()),
          )).limit(1))[0];
          if (!claim || !["image/jpeg", "image/png", "image/webp"].includes(String(claim.detectedMimeType))) throw new Error("Migrated motorcycle image requires a completed verified image claim");
          const changed = current.imageUrl !== imageUrl;
          if (changed) {
            const updated = (await tx.update(motorcyclesTable).set({ imageUrl, revision: current.revision + 1, updatedAt: new Date() }).where(and(eq(motorcyclesTable.id, id), eq(motorcyclesTable.ownerId, userId), eq(motorcyclesTable.revision, current.revision))).returning())[0];
            if (!updated) throw new Error("Migrated motorcycle photo revision conflict");
            await tx.insert(motorcycleProfileChangeEventsTable).values({ id: randomUUID(), motorcycleId: id, ownerId: userId, actorId: userId, fieldName: "photoAsset", beforeValue: current.imageUrl, afterValue: imageUrl, reason: "ACCOUNT_MIGRATION", revision: updated.revision });
            await recordSyncChange(tx, { motorcyclesTable, syncChangesTable, syncEntitiesTable } as any, { ownerId: userId, entityType: "motorcycle", entityId: id, revision: updated.revision, payload: updated });
          }
          await tx.update(uploadClaimsTable).set({ consumedAt: new Date(), status: "CONSUMED" }).where(and(eq(uploadClaimsTable.id, claim.id), eq(uploadClaimsTable.status, "COMPLETED"), isNull(uploadClaimsTable.consumedAt)));
          await tx.insert(motorcycleAssetsTable).values({
            id: randomUUID(), ownerId: userId, motorcycleId: id, uploadClaimId: claim.id,
            operationId: `legacy-photo:${id}:${claim.id}`, operationHash: requestHash({ motorcycleId: id, objectPath: imageUrl }),
            kind: "PHOTO", objectPath: imageUrl, requestedMimeType: claim.mimeType,
            detectedMimeType: claim.detectedMimeType, declaredSize: claim.declaredSize, actualSize: claim.actualSize,
            providerGeneration: claim.providerGeneration, isPrimary: true, status: "ACTIVE",
          }).onConflictDoNothing();
        }
      }
      for (const item of schedules as Record<string, unknown>[]) {
        const id = scheduleId(item.id);
        const motorcycleId = canonicalBikeId(item.motorcycleId);
        const dates = normalizeResourceDates("maintenance-schedules", {
          lastCompletedAt: item.lastCompletedAt ?? null, nextAt: item.nextAt ?? null,
        });
        await tx.insert(maintenanceSchedulesTable).values({
          id, motorcycleId,
          name: String(item.name ?? "Maintenance"),
          mileageInterval: typeof item.mileageInterval === "number" ? item.mileageInterval : null,
          timeIntervalDays: typeof item.timeIntervalDays === "number" ? item.timeIntervalDays : null,
          nextMileage: typeof item.nextMileage === "number" ? item.nextMileage : null,
          lastCompletedMileage: typeof item.lastCompletedMileage === "number" ? item.lastCompletedMileage : null,
          lastCompletedAt: dates.lastCompletedAt as Date | null,
          nextAt: dates.nextAt as Date | null,
          reminderThresholds: Array.isArray(item.reminderThresholds) ? item.reminderThresholds as number[] : undefined,
        }).onConflictDoNothing();
        const existing = (await tx.select({ motorcycleId: maintenanceSchedulesTable.motorcycleId }).from(maintenanceSchedulesTable).where(eq(maintenanceSchedulesTable.id, id)).limit(1))[0];
        if (existing?.motorcycleId !== motorcycleId) throw new Error("Migrated schedule belongs to another motorcycle");
      }
      for (const item of records as Record<string, unknown>[]) {
        const id = `${userId}:record:${String(item.id)}`;
        const motorcycleId = canonicalBikeId(item.motorcycleId);
        const linkedScheduleId = item.scheduleId ? scheduleId(item.scheduleId) : null;
         const existing = (await tx.select().from(maintenanceRecordsTable).where(eq(maintenanceRecordsTable.id, id)).limit(1))[0];
        const receiptUrl = typeof item.receiptUri === "string" ? item.receiptUri : typeof item.receiptUrl === "string" ? item.receiptUrl : null;
         if (!existing && receiptUrl) {
           if (!isPrivateObjectPath(receiptUrl)) throw new Error("Invalid migrated receipt path");
          const claim = (await tx.select({ id: uploadClaimsTable.id }).from(uploadClaimsTable).where(and(
            eq(uploadClaimsTable.ownerId, userId), eq(uploadClaimsTable.motorcycleId, motorcycleId),
            eq(uploadClaimsTable.objectPath, receiptUrl), isNull(uploadClaimsTable.consumedAt),
            eq(uploadClaimsTable.status, "COMPLETED"),
            gt(uploadClaimsTable.expiresAt, new Date()),
          )).limit(1))[0];
          if (!claim) throw new Error("Migrated receipt has no valid upload claim");
        }
        const completed = normalizeResourceDates("maintenance-records", { completedAt: item.completedAt });
        if (!(completed.completedAt instanceof Date)) throw new Error("Invalid completedAt");
        await tx.insert(maintenanceRecordsTable).values({
          id, motorcycleId, scheduleId: linkedScheduleId,
          completedMileage: Number(item.completedMileage ?? 0), completedAt: completed.completedAt as Date,
          providerName: typeof item.providerName === "string" ? item.providerName : typeof item.workshop === "string" ? item.workshop : null,
          partsUsed: Array.isArray(item.partsUsed) ? item.partsUsed as string[] : Array.isArray(item.parts) ? item.parts as string[] : null,
          oilType: typeof item.oilType === "string" ? item.oilType : null,
          cost: item.cost == null ? null : String(Number(item.cost)),
          notes: typeof item.notes === "string" ? item.notes : null, receiptUrl,
        }).onConflictDoNothing();
        const saved = existing ?? (await tx.select().from(maintenanceRecordsTable).where(eq(maintenanceRecordsTable.id, id)).limit(1))[0];
        if (!saved || saved.motorcycleId !== motorcycleId || saved.scheduleId !== linkedScheduleId) throw new Error("Migrated record reference mismatch");
         if (!existing) {
           await tx.update(maintenanceRecordsTable).set({
             providerName: typeof item.providerName === "string" ? item.providerName : typeof item.workshop === "string" ? item.workshop : null,
             partsUsed: Array.isArray(item.partsUsed) ? item.partsUsed as string[] : Array.isArray(item.parts) ? item.parts as string[] : null,
             oilType: typeof item.oilType === "string" ? item.oilType : null,
             cost: item.cost == null ? null : String(Number(item.cost)),
             notes: typeof item.notes === "string" ? item.notes : null,
             receiptUrl,
           }).where(and(eq(maintenanceRecordsTable.id, id), eq(maintenanceRecordsTable.motorcycleId, motorcycleId)));
         }
         if (!existing && receiptUrl) {
          const consumed = await tx.update(uploadClaimsTable).set({ consumedAt: new Date(), status: "CONSUMED" }).where(and(
            eq(uploadClaimsTable.ownerId, userId), eq(uploadClaimsTable.motorcycleId, motorcycleId),
            eq(uploadClaimsTable.objectPath, receiptUrl), isNull(uploadClaimsTable.consumedAt),
            eq(uploadClaimsTable.status, "COMPLETED"),
            gt(uploadClaimsTable.expiresAt, new Date()),
          )).returning({ id: uploadClaimsTable.id });
          if (!consumed[0]) throw new Error("Migrated receipt claim was already consumed");
        }
      }
      for (const item of rides as Record<string, unknown>[]) {
        const motorcycleId = canonicalBikeId(item.motorcycleId);
        if (!plannedBikes.some((bike) => bike.id === motorcycleId)) throw new Error("Ride motorcycle mismatch");
        const dates = normalizeResourceDates("rides", { startedAt: item.startedAt, endedAt: item.endedAt ?? null });
         validateRidePayload({ ...item, ...dates });
        if (!(dates.startedAt instanceof Date) && typeof dates.startedAt !== "string") throw new Error("Invalid startedAt");
        await tx.insert(ridesTable).values({
          id: `${userId}:ride:${String(item.id)}`, motorcycleId, clientRequestId: `${userId}:migration:${String(item.id)}`,
          startedAt: dates.startedAt as Date | string, endedAt: dates.endedAt as Date | string | null,
          distanceKm: String(Number(item.distanceKm ?? 0)), durationSeconds: Number(item.durationSeconds ?? 0),
          averageSpeedKmh: String(Number(item.averageSpeedKmh ?? 0)), route: item.route ?? null,
        }).onConflictDoNothing();
        const saved = (await tx.select({ motorcycleId: ridesTable.motorcycleId, clientRequestId: ridesTable.clientRequestId })
          .from(ridesTable).where(eq(ridesTable.id, `${userId}:ride:${String(item.id)}`)).limit(1))[0];
        if (!saved || saved.motorcycleId !== motorcycleId || saved.clientRequestId !== `${userId}:migration:${String(item.id)}`) {
          throw new Error("Migrated ride reference mismatch");
        }
      }
      const baseline = async (entityType: SyncEntityType, rows: any[]) => {
        for (const row of rows) {
          const prior = (await tx.select({ revision: syncEntitiesTable.revision }).from(syncEntitiesTable).where(and(
            eq(syncEntitiesTable.ownerId, userId), eq(syncEntitiesTable.entityType, entityType), eq(syncEntitiesTable.entityId, row.id),
          )).limit(1))[0];
          if (!prior) await recordSyncChange(tx, { syncEntitiesTable, syncChangesTable }, {
            ownerId: userId, entityType, entityId: row.id, revision: row.revision ?? 1, payload: row,
          });
        }
      };
      await baseline("motorcycle", await tx.select().from(motorcyclesTable).where(eq(motorcyclesTable.ownerId, userId)));
      for (const bike of plannedBikes) {
        await baseline("ride", await tx.select().from(ridesTable).where(eq(ridesTable.motorcycleId, bike.id)));
        await baseline("maintenance-schedule", await tx.select().from(maintenanceSchedulesTable).where(eq(maintenanceSchedulesTable.motorcycleId, bike.id)));
        await baseline("maintenance-record", await tx.select().from(maintenanceRecordsTable).where(eq(maintenanceRecordsTable.motorcycleId, bike.id)));
      }
    });
    res.json({ migratedMotorcycles: motorcycles.length, migrationStatus: "migrated", motorcycleMappings });
  } catch (error) {
    const status = error instanceof MotorcycleIdentityCollisionError || error instanceof GarageCapacityError ||
      error instanceof Error && error.message.includes("predates garage clear") ? 409 :
      error instanceof Error && (/mismatch|requires|Invalid|owned|claim|another/.test(error.message)) ? 400 : 503;
    // Database exceptions may contain bound local motorcycle fields. Never
    // write guest input, owner IDs, or a raw exception to a server log/response.
    req.log?.error({ status }, "Explicit local migration failed");
    res.status(status).json({
      error: status === 409 ? "Migration conflicts with the current garage state." :
        status === 400 ? "Invalid motorcycle migration request." : "Migration storage unavailable.",
      ...(error instanceof GarageCapacityError ? { code: error.code } : {}),
    });
  }
});

router.delete("/account", async (req, res) => {
  const userId = requireUserId(req, res);
  if (!userId) return;

  try {
    const {
      db,
      auditLogsTable,
      garageSlotsTable,
      subscriptionsTable,
      billingEventsTable,
      billingPurchasesTable,
      billingEntitlementsTable,
      billingSubscriptionsTable,
      documentsTable,
      partsTable,
      expensesTable,
      fuelLogsTable,
      ridesTable,
      maintenanceRecordsTable,
      maintenanceSchedulesTable,
      motorcycleSourcesTable,
      aiMessagesTable,
      aiConversationsTable,
      motorcyclesTable,
      motorcycleIdentityReservationsTable,
      motorcycleLegacyIdMappingsTable,
      usersTable,
      uploadClaimsTable,
      syncOperationsTable,
      syncChangesTable,
      syncEntitiesTable,
      syncOwnerStateTable,
      motorcycleOwnershipsTable,
      workshopAdminsTable,
      workshopQrCredentialsTable,
      motorcycleEvidenceLinksTable,
      motorcycleMileageCorrectionsTable,
      motorcycleMileageEventsTable,
      motorcycleProfileChangeEventsTable,
      motorcycleEvidenceTable,
      motorcycleAssetsTable,
    } = await import("@workspace/db");

    const objectPaths: string[] = [];
    await db.transaction(async (tx) => {
      const t = await import("@workspace/db");
      // Transfer confirmation and deletion use the same owner lock.  Checking
      // ownership outside this transaction allowed a concurrent transfer to
      // race the retention boundary.
      await lockGarageOwner(tx, t, userId);
      await tx.execute(sql`select set_config('rahal.foundation_purge', 'on', true)`);
      await tx.execute(sql`select set_config('rahal.component_cleanup', 'on', true)`);
      const ownership = await tx.select({ id: motorcycleOwnershipsTable.id }).from(motorcycleOwnershipsTable)
        .where(eq(motorcycleOwnershipsTable.ownerId, userId)).limit(1);
      if (ownership[0]) throw new AccountDeletionBlockedError(
        "Account deletion is unavailable while ownership history is retained. Transfer or remove motorcycles before deleting this account.",
      );
      const conversations = await tx.select({ id: aiConversationsTable.id }).from(aiConversationsTable).where(eq(aiConversationsTable.ownerId, userId));
      const motorcycleIds = await tx.select({ id: motorcyclesTable.id, rahalMotorcycleId: motorcyclesTable.rahalMotorcycleId }).from(motorcyclesTable).where(eq(motorcyclesTable.ownerId, userId));
      objectPaths.push(...(await tx.select({ path: uploadClaimsTable.objectPath }).from(uploadClaimsTable).where(eq(uploadClaimsTable.ownerId, userId))).map((row) => row.path));
      objectPaths.push(...(await tx.select({ path: motorcycleAssetsTable.objectPath }).from(motorcycleAssetsTable).where(eq(motorcycleAssetsTable.ownerId, userId))).map((row) => row.path));
      for (const { id } of motorcycleIds) {
        objectPaths.push(...(await tx.select({ path: motorcyclesTable.imageUrl }).from(motorcyclesTable).where(eq(motorcyclesTable.id, id))).flatMap((row) => row.path ? [row.path] : []));
        objectPaths.push(...(await tx.select({ path: documentsTable.storageKey }).from(documentsTable).where(eq(documentsTable.motorcycleId, id))).map((row) => row.path));
        objectPaths.push(...(await tx.select({ path: maintenanceRecordsTable.receiptUrl }).from(maintenanceRecordsTable).where(eq(maintenanceRecordsTable.motorcycleId, id))).flatMap((row) => row.path ? [row.path] : []));
        objectPaths.push(...(await tx.select({ path: partsTable.photoUrl }).from(partsTable).where(eq(partsTable.motorcycleId, id))).flatMap((row) => row.path ? [row.path] : []));
        objectPaths.push(...(await tx.execute(sql`
          select jsonb_array_elements_text(attachment_object_paths) as path
          from motorcycle_history_events where motorcycle_id=${id}
        `)).rows.map((row: any) => row.path));
      }
      await enqueuePrivateObjectCleanup(tx, objectPaths, { ownerScope: userId, objectType: "ACCOUNT_ATTACHMENT", reason: "ACCOUNT_DELETE" });
      for (const { rahalMotorcycleId } of motorcycleIds) {
        await tx.insert(motorcycleIdentityReservationsTable).values({ rahalMotorcycleId }).onConflictDoNothing();
      }
      // Keep workshop identity, QR history, and maintenance evidence intact
      // while explicitly severing the account's workshop references before
      // deleting the user. The database FK actions provide the same guarantee
      // for other deletion paths, but this makes account cleanup intentional.
      await tx.delete(workshopAdminsTable).where(eq(workshopAdminsTable.userId, userId));
      await tx.update(workshopQrCredentialsTable).set({ createdBy: null }).where(eq(workshopQrCredentialsTable.createdBy, userId));
      await tx.delete(motorcycleLegacyIdMappingsTable).where(eq(motorcycleLegacyIdMappingsTable.ownerId, userId));
      const eachBike = async (remove: (id: string) => Promise<unknown>) => {
        for (const { id } of motorcycleIds) await remove(id);
      };
      await runAccountDeletePlan({
        aiMessages: async () => { if (conversations.length) await tx.delete(aiMessagesTable).where(inArray(aiMessagesTable.conversationId, conversations.map((conversation) => conversation.id))); },
        aiConversations: async () => { await tx.delete(aiConversationsTable).where(eq(aiConversationsTable.ownerId, userId)); },
        auditLogs: async () => { await tx.delete(auditLogsTable).where(eq(auditLogsTable.userId, userId)); },
        documents: () => eachBike((id) => tx.delete(documentsTable).where(eq(documentsTable.motorcycleId, id))),
        parts: () => eachBike((id) => tx.delete(partsTable).where(eq(partsTable.motorcycleId, id))),
        expenses: () => eachBike((id) => tx.delete(expensesTable).where(eq(expensesTable.motorcycleId, id))),
        fuelLogs: () => eachBike((id) => tx.delete(fuelLogsTable).where(eq(fuelLogsTable.motorcycleId, id))),
         rides: async () => { for (const { id } of motorcycleIds) {
           await tx.execute(sql`delete from ride_attempt_audit where motorcycle_id=${id}`);
           await tx.execute(sql`delete from ride_sessions where motorcycle_id=${id}`);
           await tx.delete(ridesTable).where(eq(ridesTable.motorcycleId, id));
         } },
        maintenanceRecords: () => eachBike((id) => tx.delete(maintenanceRecordsTable).where(eq(maintenanceRecordsTable.motorcycleId, id))),
        maintenanceSchedules: () => eachBike((id) => tx.delete(maintenanceSchedulesTable).where(eq(maintenanceSchedulesTable.motorcycleId, id))),
        motorcycleSources: () => eachBike((id) => tx.delete(motorcycleSourcesTable).where(eq(motorcycleSourcesTable.motorcycleId, id))),
        evidenceLinks: async () => { for (const { id } of motorcycleIds) {
          await tx.delete(motorcycleEvidenceLinksTable).where(eq(motorcycleEvidenceLinksTable.motorcycleId, id));
          await tx.execute(sql`delete from component_evidence_links where motorcycle_id=${id}`);
          await tx.execute(sql`delete from component_transitions where motorcycle_id=${id}`);
          await tx.execute(sql`delete from motorcycle_components where motorcycle_id=${id}`);
        } },
        mileageCorrections: () => eachBike((id) => tx.delete(motorcycleMileageCorrectionsTable).where(eq(motorcycleMileageCorrectionsTable.motorcycleId, id))),
        mileageEvents: () => eachBike((id) => tx.delete(motorcycleMileageEventsTable).where(eq(motorcycleMileageEventsTable.motorcycleId, id))),
        profileChangeEvents: () => eachBike((id) => tx.delete(motorcycleProfileChangeEventsTable).where(eq(motorcycleProfileChangeEventsTable.motorcycleId, id))),
        evidence: () => eachBike((id) => tx.delete(motorcycleEvidenceTable).where(eq(motorcycleEvidenceTable.motorcycleId, id))),
        assets: () => eachBike((id) => tx.delete(motorcycleAssetsTable).where(eq(motorcycleAssetsTable.motorcycleId, id))),
        uploadClaims: async () => { await tx.delete(uploadClaimsTable).where(eq(uploadClaimsTable.ownerId, userId)); },
        syncOperations: async () => { await tx.delete(syncOperationsTable).where(eq(syncOperationsTable.ownerId, userId)); },
        syncChanges: async () => { await tx.delete(syncChangesTable).where(eq(syncChangesTable.ownerId, userId)); },
        syncEntities: async () => { await tx.delete(syncEntitiesTable).where(eq(syncEntitiesTable.ownerId, userId)); },
        syncOwnerState: async () => { await tx.delete(syncOwnerStateTable).where(eq(syncOwnerStateTable.ownerId, userId)); },
        billingEvents: async () => { await tx.delete(billingEventsTable).where(eq(billingEventsTable.userId, userId)); },
        billingPurchases: async () => { await tx.delete(billingPurchasesTable).where(eq(billingPurchasesTable.userId, userId)); },
        billingEntitlements: async () => { await tx.delete(billingEntitlementsTable).where(eq(billingEntitlementsTable.userId, userId)); },
        billingSubscriptions: async () => { await tx.delete(billingSubscriptionsTable).where(eq(billingSubscriptionsTable.userId, userId)); },
        garageSlots: async () => { await tx.delete(garageSlotsTable).where(eq(garageSlotsTable.userId, userId)); },
        subscriptions: async () => { await tx.delete(subscriptionsTable).where(eq(subscriptionsTable.userId, userId)); },
        motorcycles: async () => { await tx.delete(motorcyclesTable).where(eq(motorcyclesTable.ownerId, userId)); },
        user: async () => { await tx.delete(usersTable).where(eq(usersTable.id, userId)); },
      });
    });
    res.status(204).send();
  } catch (error) {
    if (error instanceof AccountDeletionBlockedError) {
      res.status(409).json({ error: error.message, code: error.code });
      return;
    }
    req.log?.error({ error, userId }, "Account deletion failed");
    res.status(503).json({ error: "Account deletion storage is not configured yet" });
  }
});

export default router;