import { Router, type IRouter } from "express";
import { and, eq, isNull, sql } from "drizzle-orm";
import { authenticatedUserId } from "../lib/authenticatedUser";
import {
  assertRideTransition,
  isRideTrashRestoreEligible,
  RIDE_TRASH_REPLAY_GRACE_MS,
  validateRecordedAt,
  validateRideStartedAt,
  type RideState,
} from "../lib/rideState";
import { recordSyncChange, requestHash } from "../lib/syncPrimitives";
import { normalizeResourceDates, validateRidePayload } from "../lib/privateHistory";
import { instant } from "../lib/canonicalHealthInputManifest";
import { rejectOdometerAuthorityInput, withOdometerAuthority } from "../lib/odometerAuthority";
import { lockGarageOwner } from "../lib/garageAccess";

const router: IRouter = Router();
const RIDE_TRASH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const RIDE_DELETE_TRUST_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const identity = (req: any, res: any) => {
  const id = authenticatedUserId(req);
  if (!id) { res.status(401).json({ error: "Authentication required" }); return null; }
  return id;
};
const fail = (message: string, code: string): never => {
  throw Object.assign(new Error(message), { conflict: { error: message, code } });
};

router.get("/ride/state", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const clientRideId = typeof req.query.clientRideId === "string" ? req.query.clientRideId : null;
  const motorcycleId = typeof req.query.motorcycleId === "string" ? req.query.motorcycleId : null;
  if (!clientRideId && !motorcycleId) { res.status(400).json({ error: "motorcycleId or clientRideId is required" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const rows = await t.db.select().from(t.rideSessionsTable).where(and(
      eq(t.rideSessionsTable.ownerId, ownerId),
      ...(clientRideId ? [eq(t.rideSessionsTable.clientRideId, clientRideId)] : [eq(t.rideSessionsTable.motorcycleId, motorcycleId)]),
    )).orderBy(sql`${t.rideSessionsTable.updatedAt} desc`).limit(1);
    const session = rows[0] ?? { state: "IDLE", motorcycleId, clientRideId: clientRideId ?? null };
    res.json({ session: withOdometerAuthority(session, "ride") });
  } catch { res.status(503).json({ error: "Ride state unavailable" }); }
});

/** Lists unexpired, owner-scoped Ride Trash summaries without route data. */
router.get("/ride/trash", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    const now = new Date();
    const discardedRows = await t.db.select({
      clientRideId: t.rideSessionsTable.clientRideId,
      motorcycleId: t.rideSessionsTable.motorcycleId,
      startedAt: t.rideSessionsTable.startedAt,
      stoppedAt: t.rideSessionsTable.stoppedAt,
      distanceKm: t.rideSessionsTable.distanceKm,
      durationSeconds: t.rideSessionsTable.durationSeconds,
      deletedAt: t.rideSessionsTable.deletedAt,
      purgeAt: t.rideSessionsTable.purgeAt,
    }).from(t.rideSessionsTable)
      .innerJoin(t.motorcyclesTable, eq(t.motorcyclesTable.id, t.rideSessionsTable.motorcycleId))
      .where(and(
        eq(t.rideSessionsTable.ownerId, ownerId),
        eq(t.rideSessionsTable.state, "DISCARDED"),
        sql`${t.rideSessionsTable.deletedAt} is not null`,
        sql`${t.rideSessionsTable.purgeAt} > ${now}`,
        eq(t.motorcyclesTable.ownerId, ownerId),
        isNull(t.motorcyclesTable.deletedAt),
      ))
      .orderBy(sql`${t.rideSessionsTable.deletedAt} desc`);
    const savedRows = await t.db.select({
      id: t.ridesTable.id,
      motorcycleId: t.ridesTable.motorcycleId,
      startedAt: t.ridesTable.startedAt,
      endedAt: t.ridesTable.endedAt,
      distanceKm: t.ridesTable.distanceKm,
      durationSeconds: t.ridesTable.durationSeconds,
      deletedAt: t.ridesTable.deletedAt,
      purgeAt: t.ridesTable.purgeAt,
    }).from(t.ridesTable)
      .innerJoin(t.motorcyclesTable, eq(t.motorcyclesTable.id, t.ridesTable.motorcycleId))
      .where(and(
        sql`${t.ridesTable.deletedAt} is not null`,
        sql`${t.ridesTable.purgeAt} > ${now}`,
        eq(t.motorcyclesTable.ownerId, ownerId),
        isNull(t.motorcyclesTable.deletedAt),
      ));
    const items = [
      ...discardedRows.map((row: any) => ({
        type: "discarded",
        ...row,
        distanceKm: Number(row.distanceKm),
      })),
      ...savedRows.map((row: any) => ({
        type: "saved",
        clientRideId: row.id,
        motorcycleId: row.motorcycleId,
        startedAt: row.startedAt,
        endedAt: row.endedAt,
        distanceKm: row.distanceKm == null ? null : Number(row.distanceKm),
        durationSeconds: row.durationSeconds,
        deletedAt: row.deletedAt,
        purgeAt: row.purgeAt,
      })),
    ].sort((a: any, b: any) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime());
    res.json({ items });
  } catch {
    res.status(503).json({ error: "Ride Trash unavailable" });
  }
});

/** Server-authoritative ride lifecycle. Route geometry is accepted only by SAVE
 * and is never copied into the discarded-attempt audit. */
router.post("/ride/state", async (req, res) => {
  const ownerId = identity(req, res); if (!ownerId) return;
  const body = structuredClone(req.body ?? {});
  if (rejectOdometerAuthorityInput(body, res)) return;
  if (typeof body.clientRideId !== "string" || !body.clientRideId || body.clientRideId.length > 256 ||
      typeof body.operationId !== "string" || !body.operationId || body.operationId.length > 256 ||
      typeof body.command !== "string") {
    res.status(400).json({ error: "clientRideId, operationId, and command are required" }); return;
  }
  const command = body.command.toUpperCase();
  if (["DELETE_SAVED", "RESTORE", "RESTORE_SAVED"].includes(command) &&
      (typeof body.recordedAt !== "string" || !body.recordedAt)) {
    res.status(400).json({ error: `recordedAt is required for ${command}` }); return;
  }
  try {
    // Restore event times are checked against the immutable delete event below.
    // A queued DELETE_SAVED may be older than the trusted client-time window;
    // its server Trash deadline is then anchored to receipt time.
    const recordedAt = validateRecordedAt(
      body.recordedAt ?? new Date(),
      Date.now(),
      command === "RESTORE" || command === "RESTORE_SAVED" || command === "DELETE_SAVED"
        ? Number.POSITIVE_INFINITY
        : undefined,
    );
    const t: any = await import("@workspace/db");
    const hash = requestHash(body);
    const probeAbort = Symbol("D1 planned probe rollback");
    const runTransaction = (isProbe: boolean) => t.runD1Transaction(async (tx: any) => {
      if (!isProbe) await lockGarageOwner(tx, t, ownerId, true);
      const claimed = await tx.execute(sql`insert into sync_operations (owner_id, operation_id, request_hash, status, response)
        values (${ownerId}, ${body.operationId}, ${hash}, 'applied', '{}'::jsonb)
        on conflict (owner_id, operation_id) do nothing returning operation_id`);
      if (!(claimed.rows ?? []).length) {
        const prior = (await tx.execute(sql`select request_hash, response from sync_operations
          where owner_id=${ownerId} and operation_id=${body.operationId}`)).rows?.[0];
        if (!prior || prior.request_hash !== hash) fail("Operation ID was already used with a different request", "IDEMPOTENCY_HASH_MISMATCH");
        return prior.response;
      }
      if (isProbe) throw probeAbort;
      const now = new Date();
      let session = (await tx.select().from(t.rideSessionsTable)
        .where(and(eq(t.rideSessionsTable.clientRideId, body.clientRideId), eq(t.rideSessionsTable.ownerId, ownerId))).limit(1))[0];
      let officialRide: any = null;
      // Transfers lock the motorcycle before touching ride-private rows. Do
      // the same here, then re-read the session, preventing owner changes or
      // concurrent commands from slipping between validation and SAVE.
      if (session) {
        const bike = (await tx.select().from(t.motorcyclesTable).where(and(
          eq(t.motorcyclesTable.id, session.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
        )).for("update").limit(1))[0];
        if (!bike) fail("Motorcycle not found", "NOT_FOUND");
        session = (await tx.select().from(t.rideSessionsTable)
          .where(and(eq(t.rideSessionsTable.clientRideId, body.clientRideId), eq(t.rideSessionsTable.ownerId, ownerId))).for("update").limit(1))[0];
      }
      if (session?.state === "STOPPING" && session.discardAt && session.discardAt <= now && command !== "UNDO") {
        session = await finalizeDiscard(tx, t, session, now);
      }
      if (command === "START") {
        if (session) fail("Ride already exists", "RIDE_EXISTS");
        if (typeof body.motorcycleId !== "string") fail("motorcycleId is required", "INVALID_RIDE");
        const deletedRide = (await tx.select({ entityId: t.syncEntitiesTable.entityId }).from(t.syncEntitiesTable).where(and(
          eq(t.syncEntitiesTable.ownerId, ownerId),
          eq(t.syncEntitiesTable.entityType, "ride"),
          eq(t.syncEntitiesTable.entityId, body.clientRideId),
          sql`${t.syncEntitiesTable.deletedAt} is not null`,
        )).limit(1))[0];
        if (deletedRide) fail("Ride ID has an owner-scoped deletion tombstone", "RIDE_DELETED");
        const bike = (await tx.select().from(t.motorcyclesTable).where(and(
          eq(t.motorcyclesTable.id, body.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId), isNull(t.motorcyclesTable.deletedAt),
        )).limit(1))[0];
        if (!bike) fail("Motorcycle not found", "NOT_FOUND");
        session = (await tx.insert(t.rideSessionsTable).values({
          clientRideId: body.clientRideId, ownerId, motorcycleId: body.motorcycleId,
          state: "ACTIVE", startedAt: validateRideStartedAt(body.startedAt ?? now),
          deviceMetadata: boundedMetadata(body.deviceMetadata), updatedAt: now,
        }).returning())[0];
      } else {
        if (!session && command !== "DELETE_SAVED" && command !== "RESTORE_SAVED") fail("Ride not found", "NOT_FOUND");
        if (command === "DELETE_SAVED" || command === "RESTORE_SAVED") {
          // Saved rides may predate the lifecycle journal, so resolve ownership
          // through their motorcycle and lock in the same order as transfers.
          let ride = (await tx.select().from(t.ridesTable)
            .where(eq(t.ridesTable.id, body.clientRideId)).limit(1))[0];
          if (!ride) {
            // Local Trash can outlive an undelivered local SAVE. Accept only an
            // explicit, bike-scoped delete tombstone; this creates no Ride row
            // or route, but durably blocks stale sync/START resurrection.
            if (command !== "DELETE_SAVED") fail("Ride not found", "NOT_FOUND");
            if (typeof body.motorcycleId !== "string" || !body.motorcycleId) {
              fail("motorcycleId is required for a no-row deletion tombstone", "INVALID_RIDE");
            }
            const bike = (await tx.select().from(t.motorcyclesTable).where(and(
              eq(t.motorcyclesTable.id, body.motorcycleId),
              eq(t.motorcyclesTable.ownerId, ownerId),
              isNull(t.motorcyclesTable.deletedAt),
            )).for("update").limit(1))[0];
            if (!bike) fail("Ride not found", "NOT_FOUND");
            if (session && (
              session.motorcycleId !== bike.id ||
              !["SAVED", "STOPPING", "DISCARDED"].includes(session.state)
            )) {
              fail("Ride is not a saved Ride for this motorcycle", "RIDE_NOT_SAVED");
            }
            if (session && session.state === "STOPPING") {
              session = (await tx.update(t.rideSessionsTable).set({
                state: "DISCARDED",
                discardAt: null,
                deletedAt: now,
                purgeAt: new Date(now.getTime() + RIDE_TRASH_WINDOW_MS),
                updatedAt: now,
              }).where(and(
                eq(t.rideSessionsTable.clientRideId, body.clientRideId),
                eq(t.rideSessionsTable.ownerId, ownerId),
                eq(t.rideSessionsTable.state, "STOPPING"),
              )).returning())[0];
              await tx.insert(t.rideAttemptAuditTable).values({
                id: crypto.randomUUID(),
                clientRideId: body.clientRideId,
                ownerId,
                motorcycleId: bike.id,
                event: "DISCARDED",
                startedAt: session.startedAt,
                discardedAt: now,
                distanceKm: session.distanceKm,
                durationSeconds: session.durationSeconds,
                reason: "rider_discarded",
                deviceMetadata: session.deviceMetadata,
              }).onConflictDoNothing({
                target: [t.rideAttemptAuditTable.clientRideId, t.rideAttemptAuditTable.event],
              });
            }
            const prior = (await tx.select({
              revision: t.syncEntitiesTable.revision,
              clearEpoch: t.syncEntitiesTable.clearEpoch,
              deletedAt: t.syncEntitiesTable.deletedAt,
            }).from(t.syncEntitiesTable).where(and(
              eq(t.syncEntitiesTable.ownerId, ownerId),
              eq(t.syncEntitiesTable.entityType, "ride"),
              eq(t.syncEntitiesTable.entityId, body.clientRideId),
            )).limit(1))[0];
            if (!prior?.deletedAt) {
              await recordSyncChange(tx, t, {
                ownerId,
                entityType: "ride",
                entityId: body.clientRideId,
                revision: (prior?.revision ?? 0) + 1,
                clearEpoch: prior?.clearEpoch ?? 0,
                payload: { id: body.clientRideId, motorcycleId: bike.id },
                deletedAt: now,
              });
            }
            // Preserve the ordinary DELETE_SAVED acknowledgement contract for
            // route-free local tombstones; this is a proof receipt, not a Ride row.
            officialRide = {
              id: body.clientRideId,
              motorcycleId: bike.id,
              deletedAt: now,
              purgeAt: new Date(now.getTime() + RIDE_TRASH_WINDOW_MS),
              tombstone: true,
            };
          } else {
            if (typeof body.motorcycleId === "string" && body.motorcycleId !== ride.motorcycleId) {
              fail("Ride not found", "NOT_FOUND");
            }
            const bike = (await tx.select().from(t.motorcyclesTable).where(and(
              eq(t.motorcyclesTable.id, ride.motorcycleId),
              eq(t.motorcyclesTable.ownerId, ownerId),
              isNull(t.motorcyclesTable.deletedAt),
            )).for("update").limit(1))[0];
            if (!bike) fail("Ride not found", "NOT_FOUND");
            ride = (await tx.select().from(t.ridesTable)
              .where(and(eq(t.ridesTable.id, body.clientRideId), eq(t.ridesTable.motorcycleId, bike.id)))
              .for("update").limit(1))[0];
            if (!ride) fail("Ride not found", "NOT_FOUND");
            if (session && session.state !== "SAVED") fail("Ride is not saved", "RIDE_NOT_SAVED");
            if (command === "DELETE_SAVED") {
              if (ride.deletedAt || ride.purgeAt) {
                if (!ride.deletedAt || !ride.purgeAt || ride.purgeAt <= now) {
                  fail("Ride Trash retention period has expired", "RIDE_TRASH_EXPIRED");
                }
              } else {
                const rideEndedAt = instant(ride.endedAt ?? ride.startedAt);
                if (instant(recordedAt) < rideEndedAt) fail("recordedAt cannot precede the saved Ride", "INVALID_RIDE_TIMESTAMP");
                const eventIsTrusted = now.getTime() - recordedAt.getTime() <= RIDE_DELETE_TRUST_WINDOW_MS;
                const deletedAt = eventIsTrusted
                  ? new Date(Math.min(recordedAt.getTime(), now.getTime()))
                  : now;
                if (instant(deletedAt) < rideEndedAt) fail("recordedAt cannot precede the saved Ride", "INVALID_RIDE_TIMESTAMP");
                ride = (await tx.update(t.ridesTable).set({
                  deletedAt,
                  purgeAt: new Date(deletedAt.getTime() + RIDE_TRASH_WINDOW_MS),
                }).where(and(eq(t.ridesTable.id, ride.id), isNull(t.ridesTable.deletedAt))).returning())[0];
                await tx.insert(t.rideDeletionEventsTable).values({
                  rideId: ride.id,
                  ownerId,
                  recordedAt,
                }).onConflictDoNothing();
                const prior = (await tx.select({
                  revision: t.syncEntitiesTable.revision,
                  clearEpoch: t.syncEntitiesTable.clearEpoch,
                }).from(t.syncEntitiesTable).where(and(
                  eq(t.syncEntitiesTable.ownerId, ownerId),
                  eq(t.syncEntitiesTable.entityType, "ride"),
                  eq(t.syncEntitiesTable.entityId, ride.id),
                )).limit(1))[0];
                await recordSyncChange(tx, t, {
                  ownerId, entityType: "ride", entityId: ride.id,
                  revision: (prior?.revision ?? 0) + 1,
                  clearEpoch: prior?.clearEpoch ?? 0,
                  payload: {
                    id: ride.id,
                    motorcycleId: ride.motorcycleId,
                    startedAt: ride.startedAt,
                    endedAt: ride.endedAt,
                    distanceKm: ride.distanceKm,
                    durationSeconds: ride.durationSeconds,
                  },
                  deletedAt: now,
                });
              }
            } else {
              if (!ride.deletedAt || !ride.purgeAt) fail("Ride is not in Ride Trash", "RIDE_NOT_IN_TRASH");
              const deletionEvent = (await tx.select().from(t.rideDeletionEventsTable).where(and(
                eq(t.rideDeletionEventsTable.rideId, ride.id),
                eq(t.rideDeletionEventsTable.ownerId, ownerId),
              )).limit(1))[0];
              const localDeleteAt = deletionEvent?.recordedAt ?? ride.deletedAt;
              const localPurgeAt = new Date(localDeleteAt.getTime() + RIDE_TRASH_WINDOW_MS);
              const localEventIsOrderedAndInWindow =
                recordedAt >= localDeleteAt && recordedAt < localPurgeAt;
              const serverReplayGraceIsOpen =
                now.getTime() <= ride.purgeAt.getTime() + RIDE_TRASH_REPLAY_GRACE_MS;
              if (!localEventIsOrderedAndInWindow || !serverReplayGraceIsOpen) {
                fail("Ride Trash retention period has expired", "RIDE_TRASH_EXPIRED");
              }
              ride = (await tx.update(t.ridesTable).set({ deletedAt: null, purgeAt: null })
                .where(and(
                  eq(t.ridesTable.id, ride.id),
                  sql`${t.ridesTable.purgeAt} + (${RIDE_TRASH_REPLAY_GRACE_MS} * interval '1 millisecond') >= ${now}`,
                )).returning())[0];
              if (!ride) fail("Ride Trash replay window has expired", "RIDE_TRASH_EXPIRED");
              await tx.delete(t.rideDeletionEventsTable).where(and(
                eq(t.rideDeletionEventsTable.rideId, ride.id),
                eq(t.rideDeletionEventsTable.ownerId, ownerId),
              ));
              const prior = (await tx.select({
                revision: t.syncEntitiesTable.revision,
                clearEpoch: t.syncEntitiesTable.clearEpoch,
              }).from(t.syncEntitiesTable).where(and(
                eq(t.syncEntitiesTable.ownerId, ownerId),
                eq(t.syncEntitiesTable.entityType, "ride"),
                eq(t.syncEntitiesTable.entityId, ride.id),
              )).limit(1))[0];
              await recordSyncChange(tx, t, {
                ownerId, entityType: "ride", entityId: ride.id,
                revision: (prior?.revision ?? 0) + 1,
                clearEpoch: prior?.clearEpoch ?? 0,
                payload: ride,
              });
            }
            officialRide = ride;
          }
        } else if (command === "UNDO") {
          if (session.state !== "STOPPING" || !session.discardAt || session.discardAt <= now) fail("Undo window expired", "UNDO_EXPIRED");
          session = (await tx.update(t.rideSessionsTable).set({ state: "STOPPING", discardAt: null, updatedAt: now })
            .where(eq(t.rideSessionsTable.clientRideId, body.clientRideId)).returning())[0];
        } else if (command === "RESTORE") {
          if (session.state !== "DISCARDED" || !session.deletedAt || !session.purgeAt) {
            fail("Ride is not in Ride Trash", "RIDE_NOT_IN_TRASH");
          }
          // The client timestamp is not independently trustworthy. Accept an
          // offline RESTORE only when it falls within the server-recorded Trash
          // interval, and cap delivery at seven days after purgeAt.
          if (!isRideTrashRestoreEligible(recordedAt, session.deletedAt, session.purgeAt, now)) {
            fail("Ride Trash retention period has expired", "RIDE_TRASH_EXPIRED");
          }
          assertRideTransition(session.state as RideState, "STOPPING");
          session = (await tx.update(t.rideSessionsTable).set({
            state: "STOPPING",
            discardAt: null,
            deletedAt: null,
            purgeAt: null,
            updatedAt: now,
          }).where(and(
            eq(t.rideSessionsTable.clientRideId, body.clientRideId),
            eq(t.rideSessionsTable.ownerId, ownerId),
            eq(t.rideSessionsTable.state, "DISCARDED"),
            sql`${t.rideSessionsTable.deletedAt} <= ${recordedAt}`,
            sql`${t.rideSessionsTable.purgeAt} > ${recordedAt}`,
            sql`${t.rideSessionsTable.purgeAt} + (${RIDE_TRASH_REPLAY_GRACE_MS} * interval '1 millisecond') >= ${now}`,
          )).returning())[0];
          if (!session) fail("Ride Trash replay window has expired", "RIDE_TRASH_EXPIRED");
        } else {
          if (command === "DISCARD" && session.state === "DISCARDED") {
            // Delayed duplicate DISCARD after the undo deadline is a terminal
            // no-op. Keep the original seven-day deadline stable.
          } else {
            if (command === "SAVE") {
              const deletionTombstone = (await tx.select({ entityId: t.syncEntitiesTable.entityId }).from(t.syncEntitiesTable).where(and(
                eq(t.syncEntitiesTable.ownerId, ownerId),
                eq(t.syncEntitiesTable.entityType, "ride"),
                eq(t.syncEntitiesTable.entityId, body.clientRideId),
                sql`${t.syncEntitiesTable.deletedAt} is not null`,
              )).limit(1))[0];
              if (deletionTombstone) fail("Ride ID has an owner-scoped deletion tombstone", "RIDE_DELETED");
            }
            const target: Record<string, RideState> = { PAUSE: "PAUSED", RESUME: "ACTIVE", STOP: "STOPPING", SAVE: "SAVED", DISCARD: "STOPPING" };
            if (!target[command]) fail("Unknown ride command", "INVALID_COMMAND");
            // DISCARD is a ten-second recovery overlay on a stopped journal; it
            // intentionally keeps STOPPING until the deadline rather than
            // making the attempt irrecoverable immediately.
            if (!(command === "DISCARD" && session.state === "STOPPING")) {
              assertRideTransition(session.state as RideState, target[command]);
            }
            if (command === "DISCARD") {
              // DISCARD may be replayed after an offline local undo window.
              // Start the single recovery window at the command's stable event
              // time, capped at server receipt time so a fast client clock
              // cannot extend the window into the future.
              const discardWindowStart = Math.min(recordedAt.getTime(), now.getTime());
              session = (await tx.update(t.rideSessionsTable).set({
                state: "STOPPING",
                discardAt: new Date(discardWindowStart + 10_000),
                updatedAt: now,
              })
                .where(eq(t.rideSessionsTable.clientRideId, body.clientRideId)).returning())[0];
            } else if (command === "SAVE") {
              if (session.state !== "STOPPING") fail("Ride must be stopped before saving", "INVALID_RIDE_TRANSITION");
              const data = normalizeResourceDates("rides", { ...(body.ride ?? {}), id: body.clientRideId, motorcycleId: session.motorcycleId,
                startedAt: session.startedAt, endedAt: body.ride?.endedAt ?? now, distanceKm: session.distanceKm,
                durationSeconds: session.durationSeconds, syncStatus: "synced", clientRequestId: body.clientRideId });
              validateRidePayload(data);
              const ride = (await tx.insert(t.ridesTable).values(data).onConflictDoNothing().returning())[0];
              if (!ride) fail("Ride save conflicts with existing clientRideId", "RIDE_CONFLICT");
              officialRide = ride;
              if (Number(session.distanceKm) > 0) {
                await tx.execute(sql`update motorcycles set current_mileage=current_mileage+${String(session.distanceKm)}, revision=revision+1, updated_at=now()
                  where id=${session.motorcycleId} and owner_id=${ownerId}`);
              }
              session = (await tx.update(t.rideSessionsTable).set({ state: "SAVED", stoppedAt: now, updatedAt: now })
                .where(eq(t.rideSessionsTable.clientRideId, body.clientRideId)).returning())[0];
            } else {
              const patch: any = { state: target[command], updatedAt: now };
              if (command === "STOP") patch.stoppedAt = now;
              if (body.distanceKm !== undefined) {
                const d = Number(body.distanceKm);
                if (!Number.isFinite(d) || d < 0 || d > 1_000_000) fail("Invalid distanceKm", "INVALID_RIDE");
                patch.distanceKm = d;
              }
              if (body.durationSeconds !== undefined) {
                const d = Number(body.durationSeconds);
                if (!Number.isInteger(d) || d < 0 || d > 604800) fail("Invalid durationSeconds", "INVALID_RIDE");
                patch.durationSeconds = d;
              }
              session = (await tx.update(t.rideSessionsTable).set(patch).where(eq(t.rideSessionsTable.clientRideId, body.clientRideId)).returning())[0];
            }
          }
        }
      }
      const responseMotorcycleId = session?.motorcycleId ?? officialRide?.motorcycleId;
      const bike = responseMotorcycleId ? (await tx.select({ id: t.motorcyclesTable.id, currentMileage: t.motorcyclesTable.currentMileage })
        .from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, responseMotorcycleId), eq(t.motorcyclesTable.ownerId, ownerId))).limit(1))[0] : null;
      const response = { operationId: body.operationId, session: session ?? null, officialRide, motorcycle: bike ?? null };
      await tx.execute(sql`update sync_operations set response=${JSON.stringify(response)}::jsonb
        where owner_id=${ownerId} and operation_id=${body.operationId}`);
      return response;
    });
    let result: any;
    try {
      result = await runTransaction(true);
    } catch (error) {
      if (error !== probeAbort) throw error;
      result = await runTransaction(false);
    }
    res.json({ ...result,
      ...(result.session ? { session: withOdometerAuthority(result.session, "ride") } : {}),
      ...(result.officialRide ? { officialRide: withOdometerAuthority(result.officialRide, "ride") } : {}),
      ...(result.motorcycle ? { motorcycle: withOdometerAuthority(result.motorcycle, "motorcycle") } : {}),
    });
  } catch (error: any) {
    const conflict = error?.conflict;
    res.status(conflict?.code === "NOT_FOUND" ? 404 : conflict?.code === "RIDE_TRASH_EXPIRED" ? 410 : conflict || error?.code === "INVALID_RIDE_TRANSITION" ? 409 : 400)
      .json(conflict ?? { error: error?.message ?? "Ride operation failed" });
  }
});

async function finalizeDiscard(tx: any, t: any, session: any, now: Date) {
  const deletedAt = session.discardAt && session.discardAt <= now ? session.discardAt : now;
  await tx.insert(t.rideAttemptAuditTable).values({
    id: crypto.randomUUID(), clientRideId: session.clientRideId, ownerId: session.ownerId, motorcycleId: session.motorcycleId,
    event: "DISCARDED", startedAt: session.startedAt, discardedAt: now, distanceKm: session.distanceKm,
    durationSeconds: session.durationSeconds, reason: "rider_discarded", deviceMetadata: session.deviceMetadata,
  }).onConflictDoNothing({ target: [t.rideAttemptAuditTable.clientRideId, t.rideAttemptAuditTable.event] });
  return (await tx.update(t.rideSessionsTable).set({
    state: "DISCARDED",
    discardAt: null,
    deletedAt,
    purgeAt: new Date(deletedAt.getTime() + RIDE_TRASH_WINDOW_MS),
    updatedAt: now,
  }).where(and(
    eq(t.rideSessionsTable.clientRideId, session.clientRideId),
    eq(t.rideSessionsTable.ownerId, session.ownerId),
  )).returning())[0];
}
/** Bounded recovery worker. The conditional update is the owner-scoped claim:
 * concurrent instances can never finalize the same journal twice. */
export async function reconcileExpiredRideDiscards(limit = 100) {
  const t: any = await import("@workspace/db");
  const now = new Date();
  return t.db.transaction(async (tx: any) => {
    const rows = (await tx.select().from(t.rideSessionsTable).where(and(
      eq(t.rideSessionsTable.state, "STOPPING"), sql`${t.rideSessionsTable.discardAt} <= ${now}`,
    )).limit(limit)).slice(0, limit);
    let finalized = 0;
    for (const row of rows) {
      const deletedAt = row.discardAt && row.discardAt <= now ? row.discardAt : now;
      const claimed = (await tx.update(t.rideSessionsTable).set({
        state: "DISCARDED",
        discardAt: null,
        deletedAt,
        purgeAt: new Date(deletedAt.getTime() + RIDE_TRASH_WINDOW_MS),
        updatedAt: now,
      })
        .where(and(eq(t.rideSessionsTable.clientRideId, row.clientRideId), eq(t.rideSessionsTable.ownerId, row.ownerId),
          eq(t.rideSessionsTable.state, "STOPPING"), sql`${t.rideSessionsTable.discardAt} <= ${now}`)).returning())[0];
      if (!claimed) continue;
      await tx.insert(t.rideAttemptAuditTable).values({
        id: crypto.randomUUID(), clientRideId: claimed.clientRideId, ownerId: claimed.ownerId,
        motorcycleId: claimed.motorcycleId, event: "DISCARDED", startedAt: claimed.startedAt,
        discardedAt: now, distanceKm: claimed.distanceKm, durationSeconds: claimed.durationSeconds,
        reason: "rider_discarded", deviceMetadata: claimed.deviceMetadata,
      }).onConflictDoNothing({ target: [t.rideAttemptAuditTable.clientRideId, t.rideAttemptAuditTable.event] });
      finalized++;
    }
    return finalized;
  });
}

/** Bounded retention worker for saved Ride Trash; sync tombstones remain so
 * an expired Ride cannot be reintroduced by an older device. The private row
 * and replay receipts remain until the offline RESTORE grace period ends. */
function stripRidePrivateLocations(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripRidePrivateLocations);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>)
    .filter(([key]) => key !== "route" && key !== "startLocation" && key !== "endLocation")
    .map(([key, child]) => [key, stripRidePrivateLocations(child)]));
}

export async function purgeExpiredDeletedRides(limit = 100) {
  const boundedLimit = Math.max(1, Math.min(500, Math.floor(limit)));
  const t: any = await import("@workspace/db");
  const candidates = (await t.db.execute(sql`
    select id from rides
    where deleted_at is not null and purge_at is not null
      and purge_at + (${RIDE_TRASH_REPLAY_GRACE_MS} * interval '1 millisecond') <= now()
    order by purge_at asc
    limit ${boundedLimit}
  `)).rows as Array<{ id: string }>;
  let purged = 0;
  for (const candidate of candidates) {
    const removed = await t.db.transaction(async (tx: any) => {
      const ride = (await tx.execute(sql`
        select id from rides
        where id=${candidate.id} and deleted_at is not null
          and purge_at + (${RIDE_TRASH_REPLAY_GRACE_MS} * interval '1 millisecond') <= now()
        for update
      `)).rows?.[0];
      if (!ride) return false;
      // Remove private route/location payloads from retained sync history only
      // once the Ride's own seven-day retention window has elapsed.
      await tx.execute(sql`
        update sync_entities
        set payload=payload - 'route' - 'startLocation' - 'endLocation'
        where entity_type='ride' and entity_id=${candidate.id}
      `);
      await tx.execute(sql`
        update sync_changes
        set payload=payload - 'route' - 'startLocation' - 'endLocation'
        where entity_type='ride' and entity_id=${candidate.id}
      `);
      const receipts = (await tx.execute(sql`
        select owner_id, operation_id, response from sync_operations
        where response->'officialRide'->>'id'=${candidate.id}
          or response->'row'->>'id'=${candidate.id}
          or response->'entity'->>'id'=${candidate.id}
          or response->>'id'=${candidate.id}
      `)).rows as Array<{ owner_id: string; operation_id: string; response: unknown }>;
      for (const receipt of receipts) {
        await tx.execute(sql`
          update sync_operations set response=${JSON.stringify(stripRidePrivateLocations(receipt.response))}::jsonb
          where owner_id=${receipt.owner_id} and operation_id=${receipt.operation_id}
        `);
      }
      await tx.execute(sql`
        delete from rides where id=${candidate.id} and deleted_at is not null
          and purge_at + (${RIDE_TRASH_REPLAY_GRACE_MS} * interval '1 millisecond') <= now()
      `);
      return true;
    });
    if (removed) purged++;
  }
  return purged;
}

function boundedMetadata(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).slice(0, 12)
    .map(([k, v]) => [k.slice(0, 64), String(v).slice(0, 256)]));
}
export default router;