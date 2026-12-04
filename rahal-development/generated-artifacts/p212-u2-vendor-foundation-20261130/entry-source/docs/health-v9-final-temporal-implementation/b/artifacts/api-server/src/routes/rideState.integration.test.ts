import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "../test/phase1Harness";

describe("ride state API PostgreSQL lifecycle", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let port: number;
  let pool: { query: (text: string, values?: unknown[]) => Promise<{ rows: any[] }>; end: () => Promise<void> };

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const db = await import("@workspace/db");
    pool = db.pool;
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    port = (server.address() as { port: number }).port;
  }, 120_000);
  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  async function call(method: string, path: string, user: string | null, body?: unknown) {
    const headers: Record<string, string> = user ? fixture.auth(user) : {};
    if (body !== undefined) headers["content-type"] = "application/json";
    const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json().catch(() => null) as any };
  }
  async function sql(text: string, values?: unknown[]) { return (await pool.query(text, values)).rows; }
  async function bike(user: string, id: string) {
    await call("POST", "/account/bootstrap", user, { email: `${user}@example.test` });
    const response = await call("POST", "/motorcycles", user, { ...catalogMotorcycle(), id });
    expect(response.status, JSON.stringify(response.body)).toBe(201);
  }
  const command = (clientRideId: string, operationId: string, command: string, extra: Record<string, unknown> = {}) => ({
    clientRideId, operationId, command, recordedAt: new Date().toISOString(), ...extra,
  });

  it("requires authentication and enforces owner authorization", async () => {
    expect((await call("POST", "/ride/state", null, command("unauth-ride", "unauth-op", "START", { motorcycleId: "none" }))).status).toBe(401);
    await bike("ride-owner-a", "ride-owner-bike");
    await call("POST", "/account/bootstrap", "ride-owner-b", { email: "ride-owner-b@example.test" });
    const foreign = await call("POST", "/ride/state", "ride-owner-b",
      command("foreign-ride", "foreign-op", "START", { motorcycleId: "ride-owner-bike" }));
    expect(foreign.status).toBe(404);
  });

  it("replays operations, rejects invalid transitions, and preserves pause/resume", async () => {
    await bike("ride-lifecycle", "ride-lifecycle-bike");
    const start = command("lifecycle-ride", "lifecycle-start", "START", { motorcycleId: "ride-lifecycle-bike" });
    const first = await call("POST", "/ride/state", "ride-lifecycle", start);
    expect(first.status).toBe(200);
    expect(await call("POST", "/ride/state", "ride-lifecycle", start)).toEqual(first);
    expect((await call("POST", "/ride/state", "ride-lifecycle",
      command("lifecycle-ride", "lifecycle-invalid", "SAVE"))).status).toBe(409);
    expect((await call("POST", "/ride/state", "ride-lifecycle",
      command("lifecycle-ride", "lifecycle-pause", "PAUSE", { distanceKm: 1.234, durationSeconds: 60 }))).body.session.state).toBe("PAUSED");
    expect((await call("POST", "/ride/state", "ride-lifecycle",
      command("lifecycle-ride", "lifecycle-resume", "RESUME"))).body.session.state).toBe("ACTIVE");
  });

  it("supports discard undo, sweeper audit, and excludes discarded attempts from history/mileage", async () => {
    await bike("ride-discard", "ride-discard-bike");
    await call("POST", "/ride/state", "ride-discard", command("discard-ride", "discard-start", "START", { motorcycleId: "ride-discard-bike" }));
    await call("POST", "/ride/state", "ride-discard", command("discard-ride", "discard-stop", "STOP", { distanceKm: 2.345, durationSeconds: 120 }));
    const discardRequest = command("discard-ride", "discard-request", "DISCARD");
    const discard = await call("POST", "/ride/state", "ride-discard", discardRequest);
    expect(discard.status).toBe(200);
    expect(discard.body.session.state).toBe("STOPPING");
    expect(Date.parse(discard.body.session.discardAt) - Date.parse(String(discardRequest.recordedAt))).toBe(10_000);
    // The same durable body replays the original deadline instead of starting
    // another ten-second server window.
    expect(await call("POST", "/ride/state", "ride-discard", discardRequest)).toEqual(discard);
    const changedRetry = await call("POST", "/ride/state", "ride-discard", {
      ...discardRequest,
      recordedAt: new Date(Date.parse(String(discardRequest.recordedAt)) + 1).toISOString(),
    });
    expect(changedRetry).toMatchObject({ status: 409, body: { code: "IDEMPOTENCY_HASH_MISMATCH" } });
    const undo = await call("POST", "/ride/state", "ride-discard", command("discard-ride", "discard-undo", "UNDO"));
    expect(undo.body.session.state).toBe("STOPPING");
    expect(undo.body.session.discardAt).toBeNull();
    await call("POST", "/ride/state", "ride-discard", command("discard-ride", "discard-discard-again", "DISCARD"));
    await sql("update ride_sessions set discard_at = now() - interval '1 second' where client_ride_id = $1", ["discard-ride"]);
    const expiredUndo = await call("POST", "/ride/state", "ride-discard", command("discard-ride", "discard-undo-expired", "UNDO"));
    expect(expiredUndo).toMatchObject({ status: 409, body: { code: "UNDO_EXPIRED" } });
    const { reconcileExpiredRideDiscards } = await import("./ride");
    expect(await reconcileExpiredRideDiscards()).toBe(1);
    expect((await call("GET", "/ride/state?clientRideId=discard-ride", "ride-discard")).body.session.state).toBe("DISCARDED");
    expect((await sql("select count(*)::int n from ride_attempt_audit where client_ride_id=$1", ["discard-ride"]))[0].n).toBe(1);
    expect((await sql("select count(*)::int n from rides where id=$1", ["discard-ride"]))[0].n).toBe(0);
    expect(Number((await sql("select current_mileage::text from motorcycles where id=$1", ["ride-discard-bike"]))[0].current_mileage)).toBe(0);
  });

  it("does not restart the discard window when the durable command is replayed offline", async () => {
    await bike("ride-discard-offline", "ride-discard-offline-bike");
    await call("POST", "/ride/state", "ride-discard-offline",
      command("offline-discard-ride", "offline-discard-start", "START", { motorcycleId: "ride-discard-offline-bike" }));
    await call("POST", "/ride/state", "ride-discard-offline",
      command("offline-discard-ride", "offline-discard-stop", "STOP", { distanceKm: 0, durationSeconds: 1 }));
    const recordedAt = new Date(Date.now() - 11_000).toISOString();
    const replay = await call("POST", "/ride/state", "ride-discard-offline", {
      clientRideId: "offline-discard-ride",
      operationId: "offline-discard-request",
      command: "DISCARD",
      recordedAt,
    });
    expect(replay.status).toBe(200);
    expect(Date.parse(replay.body.session.discardAt)).toBeLessThanOrEqual(Date.now());
    const { reconcileExpiredRideDiscards } = await import("./ride");
    expect(await reconcileExpiredRideDiscards()).toBe(1);
    expect((await call("GET", "/ride/state?clientRideId=offline-discard-ride", "ride-discard-offline")).body.session.state)
      .toBe("DISCARDED");
  });

  it("lists expired discard Undo sessions in private Ride Trash and restores the same unsaved Ride idempotently", async () => {
    await bike("ride-trash-owner", "ride-trash-bike");
    await call("POST", "/account/bootstrap", "ride-trash-other", { email: "ride-trash-other@example.test" });
    expect(await call("POST", "/ride/state", "ride-trash-owner", {
      clientRideId: "ride-trash-id",
      operationId: "restore-missing-recorded-at",
      command: "RESTORE",
    })).toMatchObject({ status: 400 });
    await call("POST", "/ride/state", "ride-trash-owner",
      command("ride-trash-id", "ride-trash-start", "START", { motorcycleId: "ride-trash-bike" }));
    await call("POST", "/ride/state", "ride-trash-owner",
      command("ride-trash-id", "ride-trash-stop", "STOP", { distanceKm: 4.125, durationSeconds: 240 }));

    const oldDiscard = command("ride-trash-id", "ride-trash-discard", "DISCARD", {
      recordedAt: new Date(Date.now() - 11_000).toISOString(),
    });
    const discard = await call("POST", "/ride/state", "ride-trash-owner", oldDiscard);
    expect(discard.status).toBe(200);
    expect(discard.body.session.state).toBe("STOPPING");
    expect((await call("GET", "/ride/trash", "ride-trash-owner")).body.items).toHaveLength(0);

    const { reconcileExpiredRideDiscards } = await import("./ride");
    expect(await reconcileExpiredRideDiscards()).toBe(1);
    const trashedAt = await sql("select deleted_at, purge_at from ride_sessions where client_ride_id=$1", ["ride-trash-id"]);
    expect(new Date(trashedAt[0].purge_at).getTime() - new Date(trashedAt[0].deleted_at).getTime())
      .toBe(7 * 24 * 60 * 60 * 1000);

    const ownerTrash = await call("GET", "/ride/trash", "ride-trash-owner");
    expect(ownerTrash.status).toBe(200);
    expect(ownerTrash.body.items).toEqual([expect.objectContaining({
      clientRideId: "ride-trash-id",
      motorcycleId: "ride-trash-bike",
      distanceKm: 4.125,
    })]);
    expect(ownerTrash.body.items[0]).not.toHaveProperty("route");
    expect(ownerTrash.body.items[0]).not.toHaveProperty("deviceMetadata");
    expect((await call("GET", "/ride/trash", "ride-trash-other")).body.items).toEqual([]);
    expect((await call("POST", "/ride/state", "ride-trash-other",
      command("ride-trash-id", "ride-trash-foreign-restore", "RESTORE"))).status).toBe(404);
    expect((await call("POST", "/ride/state", null,
      command("ride-trash-id", "ride-trash-unauth-restore", "RESTORE"))).status).toBe(401);

    const restoreRequest = command("ride-trash-id", "ride-trash-restore", "RESTORE");
    const restored = await call("POST", "/ride/state", "ride-trash-owner", restoreRequest);
    expect(restored.status).toBe(200);
    expect(restored.body.session).toMatchObject({
      clientRideId: "ride-trash-id",
      state: "STOPPING",
      discardAt: null,
      deletedAt: null,
      purgeAt: null,
    });
    expect(await call("POST", "/ride/state", "ride-trash-owner", restoreRequest)).toEqual(restored);
    expect(await call("POST", "/ride/state", "ride-trash-owner", {
      ...restoreRequest,
      recordedAt: new Date(Date.parse(String(restoreRequest.recordedAt)) + 1).toISOString(),
    })).toMatchObject({ status: 409, body: { code: "IDEMPOTENCY_HASH_MISMATCH" } });
    expect((await call("GET", "/ride/trash", "ride-trash-owner")).body.items).toEqual([]);

    const saved = await call("POST", "/ride/state", "ride-trash-owner",
      command("ride-trash-id", "ride-trash-save", "SAVE"));
    expect(saved.status).toBe(200);
    expect(saved.body.session.state).toBe("SAVED");
    expect(saved.body.officialRide.id).toBe("ride-trash-id");
    expect((await sql("select count(*)::int n from rides where id=$1", ["ride-trash-id"]))[0].n).toBe(1);
    expect(Number((await sql("select current_mileage::text from motorcycles where id=$1", ["ride-trash-bike"]))[0].current_mileage))
      .toBeCloseTo(4.125, 3);
    expect((await sql("select count(*)::int n from ride_attempt_audit where client_ride_id=$1 and event='DISCARDED'", ["ride-trash-id"]))[0].n)
      .toBe(1);
  });

  it("replays queued DISCARD, RESTORE, and SAVE after Trash expiry without duplicate mileage", async () => {
    await bike("ride-trash-queue-owner", "ride-trash-queue-bike");
    await call("POST", "/ride/state", "ride-trash-queue-owner",
      command("ride-trash-queue-id", "ride-trash-queue-start", "START", { motorcycleId: "ride-trash-queue-bike" }));
    await call("POST", "/ride/state", "ride-trash-queue-owner",
      command("ride-trash-queue-id", "ride-trash-queue-stop", "STOP", { distanceKm: 4.25, durationSeconds: 240 }));
    // Model an offline ordered outbox delivered after purgeAt: DISCARD's stable
    // event time puts both its undo deadline and the Trash retention window in
    // the past, while RESTORE was recorded exactly at deletedAt.
    const deletedAtMs = Date.now() - 7 * 24 * 60 * 60 * 1000 - 30_000;
    const discard = command("ride-trash-queue-id", "ride-trash-queue-discard", "DISCARD", {
      recordedAt: new Date(deletedAtMs - 10_000).toISOString(),
    });
    expect((await call("POST", "/ride/state", "ride-trash-queue-owner", discard)).body.session.state)
      .toBe("STOPPING");

    const restoreRequest = command("ride-trash-queue-id", "ride-trash-queue-restore", "RESTORE", {
      recordedAt: new Date(deletedAtMs).toISOString(),
    });
    const restored = await call("POST", "/ride/state", "ride-trash-queue-owner", restoreRequest);
    expect(restored.status).toBe(200);
    expect(restored.body.session).toMatchObject({
      clientRideId: "ride-trash-queue-id",
      state: "STOPPING",
      discardAt: null,
      deletedAt: null,
      purgeAt: null,
    });
    expect(await call("POST", "/ride/state", "ride-trash-queue-owner", restoreRequest)).toEqual(restored);
    const saved = await call("POST", "/ride/state", "ride-trash-queue-owner",
      command("ride-trash-queue-id", "ride-trash-queue-save", "SAVE"));
    expect(saved.status).toBe(200);
    expect(saved.body.session.state).toBe("SAVED");
    expect(saved.body.officialRide.id).toBe("ride-trash-queue-id");
    expect((await sql("select count(*)::int n from rides where id=$1", ["ride-trash-queue-id"]))[0].n).toBe(1);
    expect(Number((await sql("select current_mileage::text from motorcycles where id=$1", ["ride-trash-queue-bike"]))[0].current_mileage))
      .toBeCloseTo(4.25, 3);
    expect((await sql("select count(*)::int n from ride_attempt_audit where client_ride_id=$1 and event='DISCARDED'", ["ride-trash-queue-id"]))[0].n)
      .toBe(1);
  });

  it("hides expired Ride Trash and rejects restore while retaining the soft-deleted session metadata", async () => {
    await bike("ride-trash-expired-owner", "ride-trash-expired-bike");
    await call("POST", "/ride/state", "ride-trash-expired-owner",
      command("ride-trash-expired-id", "ride-trash-expired-start", "START", { motorcycleId: "ride-trash-expired-bike" }));
    await call("POST", "/ride/state", "ride-trash-expired-owner",
      command("ride-trash-expired-id", "ride-trash-expired-stop", "STOP"));
    await call("POST", "/ride/state", "ride-trash-expired-owner", command(
      "ride-trash-expired-id",
      "ride-trash-expired-discard",
      "DISCARD",
      { recordedAt: new Date(Date.now() - 11_000).toISOString() },
    ));
    const { reconcileExpiredRideDiscards } = await import("./ride");
    expect(await reconcileExpiredRideDiscards()).toBe(1);
    const purgeBoundary = new Date(Date.now() - 1_000);
    const deletedAt = new Date(purgeBoundary.getTime() - 7 * 24 * 60 * 60 * 1000);
    await sql("update ride_sessions set deleted_at=$2, purge_at=$3 where client_ride_id=$1",
      ["ride-trash-expired-id", deletedAt, purgeBoundary]);

    expect((await call("GET", "/ride/trash", "ride-trash-expired-owner")).body.items).toEqual([]);
    expect(await call("POST", "/ride/state", "ride-trash-expired-owner",
      command("ride-trash-expired-id", "ride-trash-expired-at-purge", "RESTORE", {
        recordedAt: purgeBoundary.toISOString(),
      })))
      .toMatchObject({ status: 410, body: { code: "RIDE_TRASH_EXPIRED" } });

    // Even an in-interval recordedAt cannot extend the server receipt grace.
    const latePurgeAt = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);
    const lateDeletedAt = new Date(latePurgeAt.getTime() - 7 * 24 * 60 * 60 * 1000);
    await sql("update ride_sessions set deleted_at=$2, purge_at=$3 where client_ride_id=$1",
      ["ride-trash-expired-id", lateDeletedAt, latePurgeAt]);
    expect(await call("POST", "/ride/state", "ride-trash-expired-owner",
      command("ride-trash-expired-id", "ride-trash-expired-after-grace", "RESTORE", {
        recordedAt: lateDeletedAt.toISOString(),
      })))
      .toMatchObject({ status: 410, body: { code: "RIDE_TRASH_EXPIRED" } });
    expect((await sql("select state, deleted_at, purge_at from ride_sessions where client_ride_id=$1", ["ride-trash-expired-id"]))[0])
      .toMatchObject({ state: "DISCARDED" });
  });

  it("keeps Motorcycle Trash on its existing 30-day retention window", async () => {
    await bike("ride-trash-motorcycle-owner", "ride-trash-motorcycle-bike");
    const revision = (await sql("select revision from motorcycles where id=$1", ["ride-trash-motorcycle-bike"]))[0].revision;
    const removed = await call("DELETE", "/motorcycles/ride-trash-motorcycle-bike", "ride-trash-motorcycle-owner", {
      expectedRevision: revision,
    });
    expect(removed.status).toBe(204);
    const retention = (await sql("select deleted_at, purge_at from motorcycles where id=$1", ["ride-trash-motorcycle-bike"]))[0];
    expect(new Date(retention.purge_at).getTime() - new Date(retention.deleted_at).getTime())
      .toBe(30 * 24 * 60 * 60 * 1000);
  });

  it("saves once and increments mileage once, while GET reconciles terminal state", async () => {
    await bike("ride-save", "ride-save-bike");
    await call("POST", "/ride/state", "ride-save", command("save-ride", "save-start", "START", { motorcycleId: "ride-save-bike" }));
    await call("POST", "/ride/state", "ride-save", command("save-ride", "save-stop", "STOP", { distanceKm: 3.456, durationSeconds: 180 }));
    const saved = await call("POST", "/ride/state", "ride-save", command("save-ride", "save-save", "SAVE"));
    expect(saved.status).toBe(200);
    expect(saved.body.session.state).toBe("SAVED");
    expect(saved.body.officialRide.id).toBe("save-ride");
    expect(Number(saved.body.officialRide.distanceKm)).toBeCloseTo(3.456, 3);
    expect((await call("GET", "/ride/state?motorcycleId=ride-save-bike", "ride-save")).body.session.state).toBe("SAVED");
    expect((await sql("select count(*)::int n from rides where id=$1", ["save-ride"]))[0].n).toBe(1);
    const savedDistance = Number((await sql("select distance_km::text from rides where id=$1", ["save-ride"]))[0].distance_km);
    const savedMileage = Number((await sql("select current_mileage::text from motorcycles where id=$1", ["ride-save-bike"]))[0].current_mileage);
    expect(savedDistance).toBeCloseTo(3.456, 3);
    expect(savedDistance).toBeCloseTo(savedMileage, 3);
  });

  it("soft-deletes and restores saved Rides without mileage changes or route exposure", async () => {
    await bike("saved-ride-trash-owner", "saved-ride-trash-bike");
    await call("POST", "/account/bootstrap", "saved-ride-trash-other", { email: "saved-ride-trash-other@example.test" });
    await call("POST", "/ride/state", "saved-ride-trash-owner",
      command("saved-trash-ride", "saved-trash-start", "START", { motorcycleId: "saved-ride-trash-bike" }));
    await call("POST", "/ride/state", "saved-ride-trash-owner",
      command("saved-trash-ride", "saved-trash-stop", "STOP", { distanceKm: 6.123, durationSeconds: 300 }));
    const saveRequest = command("saved-trash-ride", "saved-trash-save", "SAVE", {
      ride: { route: [{ latitude: 42.1, longitude: -71.2, timestamp: new Date().toISOString() }] },
    });
    await call("POST", "/ride/state", "saved-ride-trash-owner", saveRequest);
    const mileageBefore = Number((await sql(
      "select current_mileage::text from motorcycles where id=$1", ["saved-ride-trash-bike"],
    ))[0].current_mileage);

    await sql(
      "update rides set started_at=now()-interval '8 days', ended_at=now()-interval '6 days' where id=$1",
      ["saved-trash-ride"],
    );
    const beforeRideDelete = {
      ...command("saved-trash-ride", "saved-trash-delete-before-ride", "DELETE_SAVED"),
      recordedAt: new Date(Date.now() - 6.5 * 24 * 60 * 60 * 1000).toISOString(),
    };
    expect(await call("POST", "/ride/state", "saved-ride-trash-owner", beforeRideDelete))
      .toMatchObject({ status: 409, body: { code: "INVALID_RIDE_TIMESTAMP" } });
    const deleteRequest = {
      ...command("saved-trash-ride", "saved-trash-delete", "DELETE_SAVED"),
      recordedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    };
    const deleted = await call("POST", "/ride/state", "saved-ride-trash-owner", deleteRequest);
    expect(deleted).toMatchObject({
      status: 200,
      body: { operationId: "saved-trash-delete", officialRide: { id: "saved-trash-ride" } },
    });
    expect(await call("POST", "/ride/state", "saved-ride-trash-owner", deleteRequest)).toEqual(deleted);
    expect(await call("POST", "/ride/state", "saved-ride-trash-other", command(
      "saved-trash-ride", "foreign-saved-trash-delete", "DELETE_SAVED",
    ))).toMatchObject({ status: 404 });

    const trash = await call("GET", "/ride/trash", "saved-ride-trash-owner");
    const summary = trash.body.items.find((item: any) => item.type === "saved");
    expect(summary).toMatchObject({
      clientRideId: "saved-trash-ride",
      motorcycleId: "saved-ride-trash-bike",
      distanceKm: 6.123,
    });
    expect(summary).not.toHaveProperty("route");
    expect((await call("GET", "/motorcycles/saved-ride-trash-bike/rides", "saved-ride-trash-owner")).body)
      .toEqual([]);
    expect((await call("GET", "/motorcycles/saved-ride-trash-bike/history/summary", "saved-ride-trash-owner"))
      .body.counts.RIDE).toBe(0);
    const retention = (await sql("select deleted_at, purge_at from rides where id=$1", ["saved-trash-ride"]))[0];
    expect(new Date(retention.purge_at).getTime() - new Date(retention.deleted_at).getTime())
      .toBe(7 * 24 * 60 * 60 * 1000);

    const restoreRequest = {
      ...command("saved-trash-ride", "saved-trash-restore", "RESTORE_SAVED"),
      recordedAt: new Date(Date.parse(String(deleteRequest.recordedAt)) + 24 * 60 * 60 * 1000).toISOString(),
    };
    const restored = await call("POST", "/ride/state", "saved-ride-trash-owner", restoreRequest);
    expect(restored).toMatchObject({
      status: 200,
      body: { officialRide: { id: "saved-trash-ride", deletedAt: null, purgeAt: null } },
    });
    expect(await call("POST", "/ride/state", "saved-ride-trash-owner", restoreRequest)).toEqual(restored);
    expect((await call("GET", "/motorcycles/saved-ride-trash-bike/rides", "saved-ride-trash-owner")).body)
      .toHaveLength(1);
    expect((await call("GET", "/motorcycles/saved-ride-trash-bike/history/summary", "saved-ride-trash-owner"))
      .body.counts.RIDE).toBe(1);
    expect((await sql("select current_mileage::text from motorcycles where id=$1", ["saved-ride-trash-bike"]))[0].current_mileage)
      .toBe(String(mileageBefore));
    expect((await sql("select route from rides where id=$1", ["saved-trash-ride"]))[0].route)
      .toEqual([{ latitude: 42.1, longitude: -71.2, timestamp: expect.any(String) }]);

    await call("POST", "/ride/state", "saved-ride-trash-owner",
      command("saved-trash-ride", "saved-trash-delete-again", "DELETE_SAVED"));
    await sql("update rides set deleted_at=now()-interval '8 days', purge_at=now()-interval '1 day' where id=$1", ["saved-trash-ride"]);
    await sql("update ride_deletion_events set recorded_at=now()-interval '8 days' where ride_id=$1", ["saved-trash-ride"]);
    expect((await call("GET", "/ride/trash", "saved-ride-trash-owner")).body.items)
      .not.toEqual(expect.arrayContaining([expect.objectContaining({ clientRideId: "saved-trash-ride" })]));
    const daySixRestore = {
      clientRideId: "saved-trash-ride",
      operationId: "saved-trash-day-six-restore",
      command: "RESTORE_SAVED",
      recordedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    };
    expect(await call("POST", "/ride/state", "saved-ride-trash-owner", daySixRestore))
      .toMatchObject({ status: 200, body: { officialRide: { id: "saved-trash-ride" } } });
    const { purgeExpiredDeletedRides } = await import("./ride");
    expect(await purgeExpiredDeletedRides()).toBe(0);
    expect((await sql("select count(*)::int n from rides where id=$1", ["saved-trash-ride"]))[0].n).toBe(1);

    const lastDeleteRequest = command("saved-trash-ride", "saved-trash-delete-before-purge", "DELETE_SAVED");
    await call("POST", "/ride/state", "saved-ride-trash-owner", lastDeleteRequest);
    await sql("update rides set deleted_at=now()-interval '15 days', purge_at=now()-interval '8 days' where id=$1", ["saved-trash-ride"]);
    const postGraceRestore = {
      clientRideId: "saved-trash-ride",
      operationId: "saved-trash-expired-restore",
      command: "RESTORE_SAVED",
      recordedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
    };
    expect(await call("POST", "/ride/state", "saved-ride-trash-owner", postGraceRestore))
      .toMatchObject({ status: 410, body: { code: "RIDE_TRASH_EXPIRED" } });
    const legacyReceipts = [
      {
        ownerId: "saved-ride-trash-owner",
        operationId: "legacy-garage-ride-receipt",
        response: { row: { id: "saved-trash-ride", route: [{ latitude: 1, longitude: 2 }], details: { startLocation: { latitude: 1, longitude: 2 } } }, duplicate: false },
      },
      {
        ownerId: "saved-ride-trash-owner",
        operationId: "legacy-sync-ride-receipt",
        response: { operationId: "legacy-sync-ride-receipt", entity: { id: "saved-trash-ride", route: [{ latitude: 1, longitude: 2 }], endLocation: { latitude: 1, longitude: 2 } }, revision: 2 },
      },
    ];
    for (const receipt of legacyReceipts) {
      await sql(
        "insert into sync_operations (owner_id, operation_id, request_hash, response) values ($1, $2, $3, $4::jsonb)",
        [receipt.ownerId, receipt.operationId, "legacy-receipt-hash", JSON.stringify(receipt.response)],
      );
    }
    expect(await purgeExpiredDeletedRides()).toBe(1);
    expect((await sql("select count(*)::int n from rides where id=$1", ["saved-trash-ride"]))[0].n).toBe(0);
    expect((await sql("select count(*)::int n from sync_entities where entity_id=$1 and entity_type='ride' and deleted_at is not null", ["saved-trash-ride"]))[0].n)
      .toBe(1);
    expect((await sql("select count(*)::int n from sync_entities where entity_id=$1 and entity_type='ride' and payload ? 'route'", ["saved-trash-ride"]))[0].n)
      .toBe(0);
    const savedResponseReplay = await call("POST", "/ride/state", "saved-ride-trash-owner", saveRequest);
    expect(savedResponseReplay).toMatchObject({
      status: 200,
      body: { operationId: "saved-trash-save", officialRide: { id: "saved-trash-ride" } },
    });
    expect(savedResponseReplay.body.officialRide).not.toHaveProperty("route");
    const deleteResponseReplay = await call("POST", "/ride/state", "saved-ride-trash-owner", lastDeleteRequest);
    expect(deleteResponseReplay).toMatchObject({
      status: 200,
      body: { operationId: "saved-trash-delete-before-purge", officialRide: { id: "saved-trash-ride" } },
    });
    const scrubbedReceipts = await sql(
      "select operation_id, response from sync_operations where operation_id = any($1::text[])",
      [legacyReceipts.map((receipt) => receipt.operationId)],
    );
    const scrubbedById = new Map(scrubbedReceipts.map((receipt: any) => [receipt.operation_id, receipt.response]));
    expect((scrubbedById.get("legacy-garage-ride-receipt") as any).duplicate).toBe(false);
    expect((scrubbedById.get("legacy-garage-ride-receipt") as any).row).not.toHaveProperty("route");
    expect((scrubbedById.get("legacy-garage-ride-receipt") as any).row.details).not.toHaveProperty("startLocation");
    expect((scrubbedById.get("legacy-sync-ride-receipt") as any).entity).not.toHaveProperty("route");
    expect((scrubbedById.get("legacy-sync-ride-receipt") as any).entity).not.toHaveProperty("endLocation");
    expect((await sql("select current_mileage::text from motorcycles where id=$1", ["saved-ride-trash-bike"]))[0].current_mileage)
      .toBe(String(mileageBefore));
  });

  it("accepts old queued saved-Ride deletes with receipt-anchored Trash and ordered restores", async () => {
    await bike("saved-ride-offline-delete-owner", "saved-ride-offline-delete-bike");
    const day = 24 * 60 * 60 * 1000;
    const createSavedRide = async (id: string) => {
      await call("POST", "/ride/state", "saved-ride-offline-delete-owner",
        command(id, `${id}-start`, "START", { motorcycleId: "saved-ride-offline-delete-bike" }));
      await call("POST", "/ride/state", "saved-ride-offline-delete-owner",
        command(id, `${id}-stop`, "STOP", { distanceKm: 2, durationSeconds: 120 }));
      const saved = await call("POST", "/ride/state", "saved-ride-offline-delete-owner",
        command(id, `${id}-save`, "SAVE", { ride: { route: [{ latitude: 1, longitude: 2 }] } }));
      expect(saved.status).toBe(200);
      // Make the saved ride older than the queued deletion event.
      await sql(
        "update rides set started_at=now()-interval '31 days', ended_at=now()-interval '30 days' where id=$1",
        [id],
      );
    };
    const deleteOffline = async (id: string, daysOffline: number) => {
      const recordedAt = new Date(Date.now() - daysOffline * day).toISOString();
      const deletion = await call("POST", "/ride/state", "saved-ride-offline-delete-owner", {
        clientRideId: id,
        operationId: `${id}-delete`,
        command: "DELETE_SAVED",
        recordedAt,
      });
      expect(deletion).toMatchObject({ status: 200, body: { officialRide: { id } } });
      const retention = (await sql("select deleted_at, purge_at from rides where id=$1", [id]))[0];
      expect(Math.abs(Date.now() - new Date(retention.deleted_at).getTime())).toBeLessThan(5_000);
      expect(new Date(retention.purge_at).getTime() - new Date(retention.deleted_at).getTime()).toBe(day * 7);
      expect((await sql("select recorded_at from ride_deletion_events where ride_id=$1", [id]))[0].recorded_at)
        .toEqual(new Date(recordedAt));
      expect((await call("GET", `/motorcycles/saved-ride-offline-delete-bike/rides`, "saved-ride-offline-delete-owner"))
        .body).not.toEqual(expect.arrayContaining([expect.objectContaining({ id })]));
      expect((await call("GET", "/ride/trash", "saved-ride-offline-delete-owner")).body.items)
        .toEqual(expect.arrayContaining([expect.objectContaining({ clientRideId: id, type: "saved" })]));
      return recordedAt;
    };

    for (const daysOffline of [8, 15]) {
      const id = `saved-ride-offline-${daysOffline}-days`;
      await createSavedRide(id);
      await deleteOffline(id, daysOffline);
    }

    const restoredId = "saved-ride-offline-delete-restore";
    await createSavedRide(restoredId);
    const deleteRecordedAt = await deleteOffline(restoredId, 15);
    const restoreRecordedAt = new Date(Date.parse(deleteRecordedAt) + day).toISOString();
    const restored = await call("POST", "/ride/state", "saved-ride-offline-delete-owner", {
      clientRideId: restoredId,
      operationId: `${restoredId}-restore`,
      command: "RESTORE_SAVED",
      recordedAt: restoreRecordedAt,
    });
    expect(restored).toMatchObject({
      status: 200,
      body: { officialRide: { id: restoredId, deletedAt: null, purgeAt: null } },
    });
    expect((await sql("select count(*)::int n from ride_deletion_events where ride_id=$1", [restoredId]))[0].n).toBe(0);
    expect((await call("GET", "/motorcycles/saved-ride-offline-delete-bike/rides", "saved-ride-offline-delete-owner"))
      .body).toEqual(expect.arrayContaining([expect.objectContaining({ id: restoredId })]));

    const expiredRestoreId = "saved-ride-offline-delete-expired-restore";
    await createSavedRide(expiredRestoreId);
    const expiredDeleteAt = await deleteOffline(expiredRestoreId, 15);
    const expiredRestore = await call("POST", "/ride/state", "saved-ride-offline-delete-owner", {
      clientRideId: expiredRestoreId,
      operationId: `${expiredRestoreId}-restore`,
      command: "RESTORE_SAVED",
      recordedAt: new Date(Date.parse(expiredDeleteAt) + day * 8).toISOString(),
    });
    expect(expiredRestore).toMatchObject({ status: 410, body: { code: "RIDE_TRASH_EXPIRED" } });
  });

  it("durably acknowledges an owner-scoped DELETE_SAVED tombstone when the local SAVE never reached the server", async () => {
    await bike("saved-ride-no-row-owner", "saved-ride-no-row-bike");
    await bike("saved-ride-no-row-owner", "saved-ride-no-row-wrong-bike");
    await bike("saved-ride-no-row-other", "saved-ride-no-row-other-bike");
    const clientRideId = "saved-ride-never-uploaded";
    const deletion = {
      ...command(clientRideId, "saved-ride-no-row-delete", "DELETE_SAVED", {
        motorcycleId: "saved-ride-no-row-bike",
        ownerId: "saved-ride-no-row-other",
        recordedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    };
    const result = await call("POST", "/ride/state", "saved-ride-no-row-owner", deletion);
    expect(result).toMatchObject({
      status: 200,
      body: {
        operationId: deletion.operationId,
        session: null,
        officialRide: {
          id: clientRideId,
          motorcycleId: "saved-ride-no-row-bike",
          tombstone: true,
        },
      },
    });
    expect(result.body.officialRide.deletedAt).toEqual(expect.any(String));
    expect(result.body.officialRide.purgeAt).toEqual(expect.any(String));
    expect(await call("POST", "/ride/state", "saved-ride-no-row-owner", deletion)).toEqual(result);
    expect(await call("POST", "/ride/state", "saved-ride-no-row-owner", {
      ...deletion,
      motorcycleId: "saved-ride-no-row-other-bike",
    })).toMatchObject({ status: 409, body: { code: "IDEMPOTENCY_HASH_MISMATCH" } });
    expect(await call("POST", "/ride/state", "saved-ride-no-row-owner", {
      ...command("saved-ride-no-row-invalid-scope", "saved-ride-no-row-invalid-delete", "DELETE_SAVED"),
    })).toMatchObject({ status: 409, body: { code: "INVALID_RIDE" } });
    expect(await call("POST", "/ride/state", "saved-ride-no-row-other", {
      ...command(clientRideId, "saved-ride-no-row-foreign-delete", "DELETE_SAVED", {
        motorcycleId: "saved-ride-no-row-bike",
      }),
    })).toMatchObject({ status: 404 });
    expect((await sql("select count(*)::int n from rides where id=$1", [clientRideId]))[0].n).toBe(0);
    expect((await sql("select count(*)::int n from ride_sessions where client_ride_id=$1", [clientRideId]))[0].n).toBe(0);
    expect((await sql(
      "select deleted_at, payload from sync_entities where owner_id=$1 and entity_type='ride' and entity_id=$2",
      ["saved-ride-no-row-owner", clientRideId],
    ))[0]).toMatchObject({
      deleted_at: expect.any(Date),
      payload: { id: clientRideId, motorcycleId: "saved-ride-no-row-bike" },
    });
    expect((await sql(
      "select count(*)::int n from sync_entities where owner_id=$1 and entity_type='ride' and entity_id=$2",
      ["saved-ride-no-row-other", clientRideId],
    ))[0].n).toBe(0);
    const stoppedLocallySavedId = "saved-ride-no-row-stopped-session";
    await call("POST", "/ride/state", "saved-ride-no-row-owner",
      command(stoppedLocallySavedId, `${stoppedLocallySavedId}-start`, "START", {
        motorcycleId: "saved-ride-no-row-bike",
      }));
    await call("POST", "/ride/state", "saved-ride-no-row-owner",
      command(stoppedLocallySavedId, `${stoppedLocallySavedId}-stop`, "STOP", {
        distanceKm: 3,
        durationSeconds: 100,
      }));
    expect(await call("POST", "/ride/state", "saved-ride-no-row-owner", {
      ...command(stoppedLocallySavedId, `${stoppedLocallySavedId}-wrong-bike-delete`, "DELETE_SAVED", {
        motorcycleId: "saved-ride-no-row-wrong-bike",
      }),
    })).toMatchObject({ status: 409, body: { code: "RIDE_NOT_SAVED" } });
    const stoppedDelete = await call("POST", "/ride/state", "saved-ride-no-row-owner", {
      ...command(stoppedLocallySavedId, `${stoppedLocallySavedId}-delete`, "DELETE_SAVED", {
        motorcycleId: "saved-ride-no-row-bike",
      }),
    });
    expect(stoppedDelete).toMatchObject({
      status: 200,
      body: {
        session: { state: "DISCARDED" },
        officialRide: { id: stoppedLocallySavedId, tombstone: true },
      },
    });
    expect(await call("POST", "/ride/state", "saved-ride-no-row-owner",
      command(stoppedLocallySavedId, `${stoppedLocallySavedId}-late-save`, "SAVE")))
      .toMatchObject({ status: 409, body: { code: "RIDE_DELETED" } });
    expect(Number((await sql(
      "select current_mileage::text from motorcycles where id=$1", ["saved-ride-no-row-bike"],
    ))[0].current_mileage)).toBe(0);
    expect(await call("POST", "/ride/state", "saved-ride-no-row-owner",
      command(clientRideId, "saved-ride-no-row-resurrection-start", "START", { motorcycleId: "saved-ride-no-row-bike" })))
      .toMatchObject({ status: 409, body: { code: "RIDE_DELETED" } });
    const garageResurrection = await call("POST", "/motorcycles/saved-ride-no-row-bike/rides",
      "saved-ride-no-row-owner", {
        id: clientRideId,
        clientRequestId: clientRideId,
        operationId: "saved-ride-no-row-garage-resurrection",
        startedAt: new Date().toISOString(),
        endedAt: new Date().toISOString(),
        route: [{ latitude: 5, longitude: 6 }],
      });
    expect(garageResurrection.status).toBe(400);
  });
});