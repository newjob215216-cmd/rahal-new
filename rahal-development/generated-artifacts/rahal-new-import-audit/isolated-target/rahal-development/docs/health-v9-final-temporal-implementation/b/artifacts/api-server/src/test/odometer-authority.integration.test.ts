import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { requestHash } from "../lib/syncPrimitives";
import { GetMotorcycleResponse, AppendMileageEventResponse, AppendMileageCorrectionResponse, GetMotorcycleHistoryEventResponse,
  CreateMotorcycleResourceResponse, ReplaySyncMutationResponse, PullSyncChangesResponse, MutateRideStateResponse } from "@workspace/api-zod";
import { buildStagedMigration, ensureMigrationSnapshot } from "@workspace/history-sync";
import { createManifestReadContext, loadCanonicalHealthInputManifest } from "../lib/canonicalHealthInputLoader";

describe("odometer and semantic eligibility boundaries (real PostgreSQL)", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, body?: unknown, user?: string) => Promise<{ status: number; body: any }>;
  let sql: (query: string, values?: unknown[]) => Promise<any[]>;
  const owner = "odometer-owner";
  const recipient = "odometer-recipient";
  const manifestContext = createManifestReadContext(
    { purpose: "internal_boundary", implementation: "canonical-current-read", version: "1" }, new Date("2024-01-01T00:00:00Z"));
  async function manifest(id: string, user = owner) {
    const { db } = await import("@workspace/db");
    return loadCanonicalHealthInputManifest(db, user, id, manifestContext);
  }

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (query, values) => (await pool.query(query, values)).rows;
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body, user = owner) => {
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method, headers: { ...fixture.auth(user), ...(body === undefined ? {} : { "content-type": "application/json" }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const result = { status: response.status, body: await response.json().catch(() => null) };
      const checkProjection = (value: any) => {
        if (!value || typeof value !== "object") return;
        if (value.measurementAdjudication) {
          expect(value.healthEligibility).toBeDefined();
          expect(value.healthEligibility.decision).toBe("undecided");
          expect(value.healthEligibility.productionFormula).toBe("not_established");
          expect(GetMotorcycleResponse.shape.healthEligibility.parse(value.healthEligibility)).toEqual(value.healthEligibility);
          expect(JSON.stringify(value.healthEligibility)).not.toMatch(/odometer-owner|odometer-recipient|evidenceId|actorId|ownershipEpoch/);
        }
        for (const child of Object.values(value)) checkProjection(child);
      };
      checkProjection(result.body);
      return result;
    };
    for (const user of [owner, recipient]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user)).status).toBe(200);
    }
    await sql("insert into component_types(id,type_key,display_name) values ('odometer-part','odometer-part','Odometer test part')");
  });
  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });
  async function bike(id: string) {
    const response = await call("POST", "/motorcycles", catalogMotorcycle({ id, currentMileage: 1000 }));
    expect(response.status, JSON.stringify(response.body)).toBe(201);
    return response.body;
  }
  async function current(id: string, user = owner) {
    const response = await call("GET", `/motorcycles/${id}`, undefined, user);
    expect(response.status).toBe(200);
    return response.body;
  }
  function unverified(projection: any, semantic: string) {
    expect(projection).toMatchObject({ semantic, verification: "unverified",
      authority: semantic === "authoritative_current_mileage" ? "application_current_value" : "not_established" });
    expect(JSON.stringify(projection)).not.toMatch(/odometer-owner|odometer-recipient|evidenceId|actorId|ownershipEpoch/);
  }

  it("initializes application current value, keeps observations/proposals separate and replays without writes", async () => {
    const created = await bike("odo-reports");
    // Legacy numeric-string columns still differ from the old numeric wire
    // declaration. Check the additive field's parsed value without coercion.
    expect(GetMotorcycleResponse.pick({ measurementAdjudication: true }).parse(created).measurementAdjudication).toEqual(created.measurementAdjudication);
    unverified(created.odometerAuthority, "authoritative_current_mileage");
    expect(GetMotorcycleResponse.shape.odometerAuthority.parse(created.odometerAuthority)).toEqual(created.odometerAuthority);
    expect((await call("GET", `/motorcycles/${created.id}/health`)).status).toBe(200);
    const snapshots = await sql("select * from health_snapshots where motorcycle_id=$1", [created.id]);
    const originalManifest = await manifest(created.id);
    expect(originalManifest?.manifest.configuration.id).toEqual({ state: "present", value: created.configurationId });
    expect(originalManifest?.manifest.configuration.revision).toEqual({ state: "unavailable", reason: "not_recorded" });
    expect(originalManifest?.manifest.scope.epoch.state).toBe("present");
    expect(await manifest(created.id)).toEqual(originalManifest);
    const categories = await sql("select c.* from health_category_results c join health_snapshots s on s.id=c.snapshot_id where s.motorcycle_id=$1 order by c.id", [created.id]);
    expect(snapshots.length).toBeGreaterThan(0);
    const before = await sql("select current_mileage,revision from motorcycles where id=$1", [created.id]);
    const report = { operationId: "odo-report", mileage: 800, source: "MANUAL_ENTRY" };
    const first = await call("POST", `/motorcycles/${created.id}/mileage-events`, report);
    expect(first.status).toBe(201);
    unverified(first.body.odometerAuthority, "reported_mileage");
    expect(AppendMileageEventResponse.shape.measurementAdjudication.parse(first.body.measurementAdjudication))
      .toEqual(first.body.measurementAdjudication);
    expect(first.body.measurementAdjudication.states).toMatchObject({ reported: true, observed: false, measured: false });
    const replay = await call("POST", `/motorcycles/${created.id}/mileage-events`, report);
    expect(replay.body).toEqual(first.body);
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, { ...report, mileage: 900 })).status).toBe(409);
    const observed = await call("POST", `/motorcycles/${created.id}/mileage-events`, {
      operationId: "odo-observation", mileage: 5000, source: "DOCUMENTED", provenance: "DOCUMENT_PROVIDED",
    });
    expect(observed.status).toBe(201);
    unverified(observed.body.odometerAuthority, "observed_mileage");
    expect(observed.body.measurementAdjudication.states).toMatchObject({ reported: true, observed: true, documented: true, measured: false, conflicted: false });
    const proposal = { operationId: "odo-proposal", previousMileage: 1000, correctedMileage: 700, reason: "Owner report" };
    const correction = await call("POST", `/motorcycles/${created.id}/mileage-corrections`, proposal);
    expect(correction.status).toBe(201);
    expect(correction.body.status).toBe("PENDING");
    unverified(correction.body.odometerAuthority, "correction_proposal");
    expect(AppendMileageCorrectionResponse.shape.measurementAdjudication.parse(correction.body.measurementAdjudication))
      .toEqual(correction.body.measurementAdjudication);
    expect(correction.body.measurementAdjudication.states).toMatchObject({ conflicted: true, correction_proposed: true, adjudication_pending: true, adjudication_not_established: true });
    expect(correction.body.previousMileage).toBe("1000.0");
    expect(correction.body.correctedMileage).toBe("700.0");
    expect(correction.body.healthEligibility).toMatchObject({
      decision: "undecided", states: { unresolved_conflict: true, eligible: false }, blockingStates: [],
      requirementPolicy: { requiredInputs: "not_established" },
    });
    expect(AppendMileageCorrectionResponse.shape.healthEligibility.parse(correction.body.healthEligibility)).toEqual(correction.body.healthEligibility);
    const competing = await call("POST", `/motorcycles/${created.id}/mileage-corrections`, { ...proposal, operationId: "competing-measurement", correctedMileage: 1200 });
    expect(competing.status).toBe(201);
    expect(competing.body.measurementAdjudication.states.conflicted).toBe(true);
    const changedManifest = await manifest(created.id);
    expect(changedManifest?.hash).not.toBe(originalManifest?.hash);
    expect(changedManifest?.manifest.observations.filter((r) => r.kind === "mileage_correction")).toHaveLength(2);
    for (const r of changedManifest!.manifest.observations.filter((r) => r.kind === "mileage_correction")) {
      expect(r.measurement.states.conflicted).toBe(true);
      expect(r.measurement.resolution).toBe("not_established");
      expect(r.eligibility.states.unresolved_conflict).toBe(true);
    }
    expect(JSON.stringify(changedManifest)).not.toMatch(/Owner report|operationHash|createdBy|ownerId|overallScore/);
    expect((await sql("select status, corrected_mileage from motorcycle_mileage_corrections where motorcycle_id=$1 order by corrected_mileage", [created.id])))
      .toEqual([{ status: "PENDING", corrected_mileage: "700.0" }, { status: "PENDING", corrected_mileage: "1200.0" }]);
    expect(await sql("select current_mileage,revision from motorcycles where id=$1", [created.id])).toEqual(before);
    expect(await sql("select * from health_snapshots where motorcycle_id=$1", [created.id])).toEqual(snapshots);
    expect(await sql("select c.* from health_category_results c join health_snapshots s on s.id=c.snapshot_id where s.motorcycle_id=$1 order by c.id", [created.id])).toEqual(categories);
    const ride = await call("POST", `/motorcycles/${created.id}/rides`, {
      clientRequestId: "odo-report-ride", startedAt: "2024-01-01T00:00:00Z", distanceKm: 10, syncStatus: "synced",
    });
    expect(ride.status).toBe(201);
    expect((await call("POST", `/motorcycles/${created.id}/mileage-corrections`, proposal)).body).toEqual(correction.body);
    expect(Number((await current(created.id)).currentMileage)).toBe(1010);
    // Active ride writer is unchanged; previously saved V9 rows are immutable.
    expect(await sql("select * from health_snapshots where motorcycle_id=$1", [created.id])).toEqual(snapshots);
    expect(await sql("select c.* from health_category_results c join health_snapshots s on s.id=c.snapshot_id where s.motorcycle_id=$1 order by c.id", [created.id])).toEqual(categories);
    expect(JSON.stringify(snapshots)).not.toContain("healthEligibility");
    const denied = await call("POST", `/motorcycles/${created.id}/mileage-corrections`, { ...proposal, status: "APPROVED" });
    expect(denied).toMatchObject({ status: 403, body: { code: "ODOMETER_AUTHORITY_FORBIDDEN" } });
  });

  it("keeps stateful PAUSE/STOP neutral and SAVE a single application increment, including replay", async () => {
    const created = await bike("odo-stateful");
    const command = (operationId: string, name: string, extra = {}) => ({
      operationId, command: name, clientRideId: "odo-stateful-ride", ...extra,
    });
    const start = await call("POST", "/ride/state", command("odo-state-start", "START", { motorcycleId: created.id }));
    expect(start.status).toBe(200);
    unverified(start.body.session.odometerAuthority, "ride_distance");
    expect((await call("POST", "/ride/state", command("odo-state-pause", "PAUSE", { distanceKm: 6, durationSeconds: 60 }))).status).toBe(200);
    expect((await call("POST", "/ride/state", command("odo-state-resume", "RESUME"))).status).toBe(200);
    expect((await call("POST", "/ride/state", command("odo-state-stop", "STOP", { distanceKm: 12, durationSeconds: 120 }))).status).toBe(200);
    expect(Number((await current(created.id)).currentMileage)).toBe(1000);
    const payload = command("odo-state-save", "SAVE");
    const save = await call("POST", "/ride/state", payload);
    expect(save.status, JSON.stringify(save.body)).toBe(200);
    expect(MutateRideStateResponse.parse(save.body).officialRide?.measurementAdjudication).toEqual(save.body.officialRide.measurementAdjudication);
    const parsedSave = MutateRideStateResponse.parse(save.body);
    expect(parsedSave.officialRide?.healthEligibility).toEqual(save.body.officialRide.healthEligibility);
    expect(parsedSave.session.healthEligibility).toEqual(save.body.session.healthEligibility);
    expect(parsedSave.motorcycle?.healthEligibility).toEqual(save.body.motorcycle.healthEligibility);
    unverified(save.body.officialRide.odometerAuthority, "ride_distance");
    unverified(save.body.motorcycle.odometerAuthority, "authoritative_current_mileage");
    expect(Number(save.body.motorcycle.currentMileage)).toBe(1012);
    expect((await call("POST", "/ride/state", payload)).body).toEqual(save.body);
    expect(Number((await current(created.id)).currentMileage)).toBe(1012);
    expect((await call("POST", "/ride/state", { ...payload, odometerAuthority: {} })).status).toBe(403);
    const receipt = (await sql("select response from sync_operations where owner_id=$1 and operation_id=$2", [owner, payload.operationId]))[0].response;
    expect(receipt.motorcycle).not.toHaveProperty("odometerAuthority");
    expect(receipt.session).not.toHaveProperty("odometerAuthority");
    expect(JSON.stringify(receipt)).not.toContain("measurementAdjudication");
    expect(JSON.stringify(receipt)).not.toContain("healthEligibility");
  });

  it("preserves initial sync/default-zero and legacy import writers but refuses existing-bike mileage replacement", async () => {
    const create = { operationId: "odo-create-sync", entityType: "motorcycle", entityId: "odo-sync-initial", clearEpoch: 0,
      data: catalogMotorcycle({ currentMileage: 123.4 }) };
    const first = await call("POST", "/sync/mutate", create);
    expect(first.status, JSON.stringify(first.body)).toBe(200);
    expect(Number(first.body.entity.currentMileage)).toBe(123.4);
    unverified(first.body.entity.odometerAuthority, "authoritative_current_mileage");
    expect((await call("POST", "/sync/mutate", create)).body).toEqual(first.body);
    const changed = await call("POST", "/sync/mutate", { ...create, operationId: "odo-update-sync",
      expectedRevision: first.body.revision, data: { currentMileage: 500 } });
    expect(changed).toMatchObject({ status: 409, body: { code: "PROFILE_FIELD_IMMUTABLE" } });
    const defaultBike = await call("POST", "/motorcycles", catalogMotorcycle({ id: "odo-default-zero" }));
    expect(defaultBike.status).toBe(201);
    expect(Number(defaultBike.body.currentMileage)).toBe(0);
    unverified(defaultBike.body.odometerAuthority, "authoritative_current_mileage");
    const migration = { motorcycles: [{ id: "odo-local", manufacturer: "Honda", model: "CB", year: 2020, mileage: 456 }] };
    const imported = await call("POST", "/account/migrate", migration);
    expect(imported.status, JSON.stringify(imported.body)).toBe(200);
    const id = imported.body.motorcycleMappings[0].motorcycleId;
    expect(Number((await current(id)).currentMileage)).toBe(456);
    expect((await call("POST", "/account/migrate", { motorcycles: [{ ...migration.motorcycles[0], mileage: 999 }] })).status).toBe(200);
    expect(Number((await current(id)).currentMileage)).toBe(456);
    const denied = await call("POST", "/account/migrate", { motorcycles: [{ ...migration.motorcycles[0], mileageAuthority: "verified" }] });
    expect(denied.status).toBe(403);
  });

  it.each([false, true])("migrates actual mobile snapshot commands with schedule isVerified=%s, linked records and replay", async (isVerified) => {
    const user = `odo-mobile-${isVerified}`;
    expect((await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user)).status).toBe(200);
    const date = "2024-01-01T00:00:00Z";
    const values = new Map<string, string>([
      ["@rahal/garage", JSON.stringify([{ id: "local-bike", manufacturer: "Honda", model: "CB", year: "2020",
        engineSize: "500", mileage: 1234, nickname: "Local", status: "Ready to ride", measurementAdjudication: {}, healthEligibility: { decision: "undecided" } }])],
      ["@rahal/rides", JSON.stringify([{ id: "local-ride", motorcycleId: "local-bike", startedAt: 1704067200000,
        endedAt: 1704067260000, durationSeconds: 60, distanceKm: 2, averageSpeedKmh: 120, route: [], measurementAuthority: "not_established", healthAuthority: null }])],
      ["@rahal/maintenance-v1", JSON.stringify({
        schedules: [{ id: "local-schedule", motorcycleId: "local-bike", name: "Oil", isVerified, measurementAdjudication: {}, healthEligibility: {}, eligibilityOverride: false,
          manifest: {}, canonicalHash: "cached-not-command", calculationGeneration: "cached",
          mileageInterval: 5000, timeIntervalDays: 365, lastCompletedMileage: 1000, lastCompletedAt: date,
          nextMileage: 6000, nextAt: "2025-01-01T00:00:00Z", reminderThresholds: [100, 500], sourceLabel: "Catalog", revision: 1 }],
        records: [{ id: "local-record", motorcycleId: "local-bike", scheduleId: "local-schedule", completedAt: date,
          completedMileage: 1000, workshop: "Owner workshop", parts: ["filter"], oilType: "10W40", cost: 25,
          notes: "Owner note", evidenceTier: "VERIFIED_OCR", adjudicationStatus: "not_established", sufficientEvidenceApproval: false }],
      })],
    ]);
    const snapshot = await ensureMigrationSnapshot({
      getItem: async (key) => values.get(key) ?? null,
      setItem: async (key, value) => { values.set(key, value); },
    }, user);
    expect(snapshot).not.toBeNull();
    const before = JSON.stringify(snapshot);
    const staged = buildStagedMigration(snapshot!, {});
    expect(staged.ready).toBe(true);
    expect(staged.payload.schedules[0]).not.toHaveProperty("isVerified");
    const first = await call("POST", "/account/migrate", staged.payload, user);
    expect(first.status, JSON.stringify(first.body)).toBe(200);
    const id = first.body.motorcycleMappings[0].motorcycleId;
    const rows = async () => ({
      bikes: await sql("select * from motorcycles where id=$1", [id]),
      schedules: await sql("select * from maintenance_schedules where motorcycle_id=$1", [id]),
      records: await sql("select * from maintenance_records where motorcycle_id=$1", [id]),
      rides: await sql("select * from rides where motorcycle_id=$1", [id]),
      events: await sql("select * from motorcycle_mileage_events where motorcycle_id=$1", [id]),
    });
    const imported = await rows();
    expect(imported.bikes).toHaveLength(1);
    expect(Number(imported.bikes[0].current_mileage)).toBe(1234); // Imported rides are not another increment.
    expect(imported.schedules).toHaveLength(1);
    expect(imported.schedules[0]).toMatchObject({ id: `${user}:schedule:local-schedule`, name: "Oil",
      mileage_interval: 5000, time_interval_days: 365, next_mileage: 6000, last_completed_mileage: 1000,
      last_completed_at: new Date(date), next_at: new Date("2025-01-01T00:00:00Z"), reminder_thresholds: [100, 500] });
    expect(imported.records).toHaveLength(1);
    expect(imported.records[0]).toMatchObject({ schedule_id: imported.schedules[0].id, completed_mileage: 1000,
      completed_at: new Date(date), provider_name: "Owner workshop", parts_used: ["filter"], oil_type: "10W40", notes: "Owner note" });
    expect(Number(imported.records[0].cost)).toBe(25);
    expect(imported.rides).toHaveLength(1);
    expect(Number(imported.rides[0].distance_km)).toBe(2);
    expect(imported.events).toHaveLength(1);
    const replay = await call("POST", "/account/migrate", buildStagedMigration(snapshot!, {}).payload, user);
    expect(replay.status, JSON.stringify(replay.body)).toBe(200);
    expect(replay.body.motorcycleMappings).toEqual(first.body.motorcycleMappings);
    expect(await rows()).toEqual(imported);
    expect(JSON.stringify(snapshot)).toBe(before);
    // The client boundary is not permission to submit verification metadata.
    // Direct submissions must still fail, even after a successful import.
    for (const collection of ["motorcycles", "rides", "schedules", "records"] as const) {
      const forged = { ...staged.payload, [collection]: staged.payload[collection].map((row: any) => ({ ...row, isVerified })) };
      expect(await call("POST", "/account/migrate", forged, user))
        .toMatchObject({ status: 403, body: { code: "ODOMETER_AUTHORITY_FORBIDDEN" } });
      const measurementForgery = { ...staged.payload, [collection]: staged.payload[collection].map((row: any) => ({ ...row, adjudicationStatus: false })) };
      expect(await call("POST", "/account/migrate", measurementForgery, user))
        .toMatchObject({ status: 403, body: { code: "MEASUREMENT_ADJUDICATION_FORBIDDEN" } });
      const eligibilityForgery = { ...staged.payload, [collection]: staged.payload[collection].map((row: any) => ({ ...row, eligibilityOverride: false })) };
      expect(await call("POST", "/account/migrate", eligibilityForgery, user))
        .toMatchObject({ status: 403, body: { code: "HEALTH_ELIGIBILITY_FORBIDDEN" } });
      const manifestForgery = { ...staged.payload, [collection]: staged.payload[collection].map((row: any) => ({ ...row, manifest: null })) };
      expect(await call("POST", "/account/migrate", manifestForgery, user))
        .toMatchObject({ status: 403, body: { code: "HEALTH_ELIGIBILITY_FORBIDDEN" } });
    }
    expect(await rows()).toEqual(imported);
  });

  it("retains garage and legacy sync ride increments and duplicate protections without stronger verification", async () => {
    const created = await bike("odo-rides");
    const payload = { operationId: "odo-garage-ride", clientRequestId: "odo-garage-ride", startedAt: "2024-01-01T00:00:00Z", distanceKm: 12, syncStatus: "synced" };
    const first = await call("POST", `/motorcycles/${created.id}/rides`, payload);
    expect(first.status).toBe(201);
    unverified(first.body.row.odometerAuthority, "ride_distance");
    expect(CreateMotorcycleResourceResponse.parse(first.body).row?.measurementAdjudication).toEqual(first.body.row.measurementAdjudication);
    expect(CreateMotorcycleResourceResponse.parse(first.body).row?.healthEligibility).toEqual(first.body.row.healthEligibility);
    expect((await call("POST", `/motorcycles/${created.id}/rides`, payload)).status).toBe(200);
    expect(Number((await current(created.id)).currentMileage)).toBe(1012);
    const mutation = { operationId: "odo-sync-active", entityType: "ride", entityId: "odo-sync-ride", motorcycleId: created.id, clearEpoch: 0,
      data: { clientRequestId: "odo-sync-ride", startedAt: "2024-01-02T00:00:00Z", distanceKm: 8, syncStatus: "active", route: [] } };
    const active = await call("POST", "/sync/mutate", mutation);
    expect(active.status, JSON.stringify(active.body)).toBe(200);
    expect(Number((await current(created.id)).currentMileage)).toBe(1012);
    const finalize = { ...mutation, operationId: "odo-sync-finalize", expectedRevision: active.body.revision, data: { syncStatus: "synced" } };
    const saved = await call("POST", "/sync/mutate", finalize);
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    unverified(saved.body.entity.odometerAuthority, "ride_distance");
    expect(ReplaySyncMutationResponse.parse(saved.body).entity?.measurementAdjudication).toEqual(saved.body.entity.measurementAdjudication);
    expect(ReplaySyncMutationResponse.parse(saved.body).entity?.healthEligibility).toEqual(saved.body.entity.healthEligibility);
    expect((await call("POST", "/sync/mutate", finalize)).body).toEqual(saved.body);
    const finalBike = await current(created.id);
    expect(Number(finalBike.currentMileage)).toBe(1020);
    unverified(finalBike.odometerAuthority, "authoritative_current_mileage");
    const pull = await call("GET", "/sync/pull");
    const parsedPull = PullSyncChangesResponse.parse(pull.body);
    expect(parsedPull.changes.map((change) => change.payload?.measurementAdjudication))
      .toEqual(pull.body.changes.map((change: any) => change.payload?.measurementAdjudication));
    expect(parsedPull.changes.map((change) => change.payload?.healthEligibility))
      .toEqual(pull.body.changes.map((change: any) => change.payload?.healthEligibility));
    const changes = pull.body.changes.filter((item: any) => item.entityId === created.id);
    unverified(changes.at(-1).payload.odometerAuthority, "authoritative_current_mileage");
    expect((await sql("select response from sync_operations where owner_id=$1 and operation_id=$2", [owner, finalize.operationId]))[0].response.entity)
      .not.toHaveProperty("odometerAuthority");
  });

  it("bounds component install/removal facts without writing motorcycle mileage", async () => {
    const created = await bike("odo-components");
    const component = await call("POST", `/motorcycles/${created.id}/components`, {
      operationId: "odo-component", component: { componentTypeId: "odometer-part", source: "Owner report" },
    });
    expect(component.status, JSON.stringify(component.body)).toBe(201);
    expect(component.body.component_profile_id).toBeNull();
    expect(component.body.healthEligibility.states).toMatchObject({ eligible: false, unsupported_component: null, missing_required_input: null });
    unverified(component.body.odometerAuthority, "reported_mileage");
    const path = `/motorcycles/${created.id}/components/${component.body.id}`;
    const tooHigh = await call("POST", `${path}/activate`, { operationId: "odo-component-high", expectedRevision: 1, mileage: 1001 });
    expect(tooHigh).toMatchObject({ status: 400, body: { code: "INVALID_COMPONENT_MILEAGE" } });
    const installed = await call("POST", `${path}/activate`, { operationId: "odo-component-install", expectedRevision: 1, mileage: 800 });
    expect(installed.status, JSON.stringify(installed.body)).toBe(200);
    unverified(installed.body.odometerAuthority, "reported_mileage");
    const removed = await call("POST", `${path}/remove`, { operationId: "odo-component-remove", expectedRevision: 2, mileage: 900 });
    expect(removed.status, JSON.stringify(removed.body)).toBe(200);
    unverified(removed.body.odometerAuthority, "reported_mileage");
    expect(Number((await current(created.id)).currentMileage)).toBe(1000);
  });

  it("keeps authorized history amendments distinct from pending mileage corrections and projects after receipt storage", async () => {
    const created = await bike("measurement-history");
    const command = { operationId: "measurement-note", eventType: "NOTE", mileage: 50,
      title: "Owner observation", description: 'Opaque adjudicationStatus=APPROVED; {"measurementAuthority":"physical"}' };
    const first = await call("POST", `/motorcycles/${created.id}/history/events`, command);
    expect(first.status, JSON.stringify(first.body)).toBe(201);
    expect(GetMotorcycleHistoryEventResponse.parse(first.body.event).measurementAdjudication)
      .toEqual(first.body.event.measurementAdjudication);
    expect(GetMotorcycleHistoryEventResponse.parse(first.body.event).healthEligibility).toEqual(first.body.event.healthEligibility);
    expect(first.body.event.measurementAdjudication.states).toMatchObject({ reported: true, measured: false, correction_proposed: false });
    const corrected = await call("POST", `/motorcycles/${created.id}/history/events/${first.body.event.eventId}/correction`,
      { ...command, operationId: "measurement-note-corrected", expectedRevision: 1, correctionReason: "Owner amendment", mileage: 60 });
    expect(corrected.status, JSON.stringify(corrected.body)).toBe(201);
    expect(corrected.body.event.measurementAdjudication.states).toMatchObject({ correction_proposed: false, adjudication_pending: false, adjudication_not_established: true });
    const historyManifest = await manifest(created.id);
    expect(historyManifest?.manifest.history).toHaveLength(1);
    expect(historyManifest?.manifest.history[0].mileage).toEqual({ state: "present", value: "60" });
    expect(JSON.stringify(historyManifest)).not.toMatch(/Owner observation|Opaque adjudicationStatus|Owner amendment/);
    expect((await call("POST", `/motorcycles/${created.id}/history/events`, command)).body.event).toEqual(first.body.event);
    const receipts = await sql("select response from sync_operations where owner_id=$1 and operation_id like '%measurement-note%'", [owner]);
    expect(receipts.length).toBeGreaterThan(0);
    expect(JSON.stringify(receipts)).not.toContain("measurementAdjudication");
    expect(JSON.stringify(receipts)).not.toContain("healthEligibility");
    expect(Number((await current(created.id)).currentMileage)).toBe(1000);
  });

  it("rejects forged authority on every relevant command envelope before replay or field stripping", async () => {
    const created = await bike("odo-forbidden");
    const forged = { odometerAuthority: { authority: "verified_physical" } };
    const cases: Array<[string, string, any]> = [
      ["POST", "/motorcycles", catalogMotorcycle({ id: "forbidden-create" })],
      ["PATCH", `/motorcycles/${created.id}`, { expectedRevision: 1 }],
      ["DELETE", `/motorcycles/${created.id}`, { expectedRevision: 1 }],
      ["DELETE", `/motorcycles/${created.id}/permanent`, { expectedRevision: 1, confirmation: "DELETE" }],
      ["POST", `/motorcycles/${created.id}/restore`, { expectedRevision: 1 }],
      ["POST", `/motorcycles/${created.id}/mileage-events`, { operationId: "forbidden-event", mileage: 1 }],
      ["POST", `/motorcycles/${created.id}/mileage-corrections`, { operationId: "forbidden-correction", previousMileage: 1000, correctedMileage: 1, reason: "claim" }],
      ["POST", `/motorcycles/${created.id}/rides`, { clientRequestId: "forbidden-ride", startedAt: "2024-01-01T00:00:00Z" }],
      ["POST", `/motorcycles/${created.id}/fuel-logs`, { mileage: 1 }],
      ["POST", `/motorcycles/${created.id}/parts`, { installedMileage: 1 }],
      ["POST", `/motorcycles/${created.id}/components`, { operationId: "forbidden-component" }],
      ["POST", `/motorcycles/${created.id}/maintenance/complete`, {}],
      ["POST", `/motorcycles/${created.id}/history/events`, {}],
      ["POST", "/ride/state", { operationId: "forbidden-state", clientRideId: "forbidden-state", command: "START", motorcycleId: created.id }],
      ["POST", "/sync/mutate", { operationId: "forbidden-sync", entityType: "ride", entityId: "forbidden-sync", motorcycleId: created.id, clearEpoch: 0, data: {} }],
      ["POST", "/account/migrate", { motorcycles: [] }],
      ["POST", "/ai/media/image", {}],
      ["POST", "/ai/receipt-proposals/unknown/commit", {}],
      ["POST", "/ai/receipt-proposals/unknown/cancel", {}],
    ];
    for (const [method, path, body] of cases) {
      const response = await call(method, path, { ...body, ...forged });
      expect(response, path).toMatchObject({ status: 403, body: { code: "ODOMETER_AUTHORITY_FORBIDDEN" } });
      const measurement = await call(method, path, { ...body, adjudicationStatus: null });
      expect(measurement, path).toMatchObject({ status: 403, body: { code: "MEASUREMENT_ADJUDICATION_FORBIDDEN" } });
      for (const [field, value] of [["healthEligibility", {}], ["eligibilityState", "eligible"],
        ["eligibilityOverride", false], ["adjudicationOutcome", null], ["healthAuthority", "physical"],
        ["sufficientEvidenceApproval", true], ["manifest", {}], ["canonicalHash", null],
        ["calculationGeneration", "forged"], ["authorityState", false]] as const) {
        expect(await call(method, path, { ...body, [field]: value }), `${path}: ${field}`)
          .toMatchObject({ status: 403, body: { code: "HEALTH_ELIGIBILITY_FORBIDDEN" } });
      }
    }
    const nested = await call("POST", "/ride/state", { clientRideId: "x", operationId: "x", command: "SAVE", ride: forged });
    expect(nested.status).toBe(403);
    const evidenceFirst = await call("POST", `/motorcycles/${created.id}/mileage-events`, { ...forged, evidenceAuthority: {} });
    expect(evidenceFirst.body.code).toBe("EVIDENCE_AUTHORITY_FORBIDDEN");
    const configFirst = await call("PATCH", `/motorcycles/${created.id}`, { ...forged, configurationTruth: {} });
    expect(configFirst.body.code).toBe("CONFIGURATION_TRUTH_FORBIDDEN");
    expect((await call("PATCH", `/motorcycles/${created.id}`, { configurationTruth: {}, measurementAuthority: true })).body.code).toBe("CONFIGURATION_TRUTH_FORBIDDEN");
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, { evidenceAuthority: {}, measurementAuthority: true })).body.code).toBe("EVIDENCE_AUTHORITY_FORBIDDEN");
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, { ...forged, measurementAuthority: true })).body.code).toBe("ODOMETER_AUTHORITY_FORBIDDEN");
    const oldBody = { operationId: "odo-old-forged", entityId: created.id, entityType: "motorcycle", clearEpoch: 0, data: forged };
    await sql("insert into sync_operations(owner_id,operation_id,request_hash,status,response) values($1,$2,$3,'applied',$4::jsonb)",
      [owner, oldBody.operationId, requestHash(oldBody), JSON.stringify({ entity: created, revision: 1 })]);
    const oldReceipt = await sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [owner, oldBody.operationId]);
    expect((await call("POST", "/sync/mutate", oldBody)).status).toBe(403);
    expect(await sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [owner, oldBody.operationId])).toEqual(oldReceipt);
    const measurementBody = { ...oldBody, operationId: "measurement-old-forged", data: { measurementAuthority: "physical" } };
    await sql("insert into sync_operations(owner_id,operation_id,request_hash,status,response) values($1,$2,$3,'applied',$4::jsonb)",
      [owner, measurementBody.operationId, requestHash(measurementBody), JSON.stringify({ entity: created, revision: 1 })]);
    const measurementReceipt = await sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [owner, measurementBody.operationId]);
    for (const body of [measurementBody, { ...measurementBody, data: { resolvedConflictState: false } }]) {
      expect(await call("POST", "/sync/mutate", body)).toMatchObject({ status: 403, body: { code: "MEASUREMENT_ADJUDICATION_FORBIDDEN" } });
    }
    expect(await sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [owner, measurementBody.operationId])).toEqual(measurementReceipt);
    expect(Number((await current(created.id)).currentMileage)).toBe(1000);
  });

  it("denies semantic forgeries before malformed parsing, replay/hash comparison and V9 recalculation", async () => {
    const created = await bike("eligibility-replay");
    for (const field of ["manifest", "canonical_hash", "calculation_generation", "authority_state"]) {
      expect(await call("POST", "/sync/mutate", { data: { [field]: null } }))
        .toMatchObject({ status: 403, body: { code: "HEALTH_ELIGIBILITY_FORBIDDEN" } });
      expect(await call("POST", `/motorcycles/${created.id}/health/recalculate`, { [field]: false }))
        .toMatchObject({ status: 403, body: { code: "HEALTH_ELIGIBILITY_FORBIDDEN" } });
    }
    expect(await call("POST", "/sync/mutate", { data: { eligibilityOverride: false } }))
      .toMatchObject({ status: 403, body: { code: "HEALTH_ELIGIBILITY_FORBIDDEN" } });
    expect(await call("POST", `/motorcycles/${created.id}/health/recalculate`, { sufficientEvidenceApproval: null }))
      .toMatchObject({ status: 403, body: { code: "HEALTH_ELIGIBILITY_FORBIDDEN" } });
    for (const envelope of ["data", "component", "initialService", "ride"]) {
      expect(await call("POST", "/motorcycles", { [envelope]: { healthAuthority: false } }))
        .toMatchObject({ status: 403, body: { code: "HEALTH_ELIGIBILITY_FORBIDDEN" } });
    }
    const body = { operationId: "eligibility-old-forged", entityId: created.id, entityType: "motorcycle",
      clearEpoch: 0, data: { healthEligibility: { decision: "eligible" } } };
    await sql("insert into sync_operations(owner_id,operation_id,request_hash,status,response) values($1,$2,$3,'applied',$4::jsonb)",
      [owner, body.operationId, requestHash(body), JSON.stringify({ entity: created, revision: 1 })]);
    const before = await sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [owner, body.operationId]);
    for (const command of [body, { ...body, data: { eligibilityOverride: null } }, { ...body, data: { manifest: {} } }]) {
      expect(await call("POST", "/sync/mutate", command)).toMatchObject({ status: 403, body: { code: "HEALTH_ELIGIBILITY_FORBIDDEN" } });
    }
    expect(await sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [owner, body.operationId])).toEqual(before);
    expect(await sql("select * from health_snapshots where motorcycle_id=$1", [created.id])).toEqual([]);
    expect((await call("PATCH", `/motorcycles/${created.id}`, { configurationTruth: {}, eligibilityOverride: false })).body.code).toBe("CONFIGURATION_TRUTH_FORBIDDEN");
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, { evidenceAuthority: {}, eligibilityOverride: false })).body.code).toBe("EVIDENCE_AUTHORITY_FORBIDDEN");
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, { odometerAuthority: {}, eligibilityOverride: false })).body.code).toBe("ODOMETER_AUTHORITY_FORBIDDEN");
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, { conflictResolution: "newest", eligibilityOverride: false })).body.code).toBe("MEASUREMENT_ADJUDICATION_FORBIDDEN");
    const fuel = await call("POST", `/motorcycles/${created.id}/fuel-logs`, { liters: 1, price: 3, fuelType: "gasoline", mileage: 100, recordedAt: "2024-01-01T00:00:00Z" });
    expect(fuel.status, JSON.stringify(fuel.body)).toBe(201);
    for (const method of ["PATCH", "DELETE"]) {
      expect(await call(method, `/motorcycles/${created.id}/fuel-logs/${fuel.body.id}`,
        { recordedAt: "invalid-date", expectedRevision: "invalid", eligibilityOverride: null }))
        .toMatchObject({ status: 403, body: { code: "HEALTH_ELIGIBILITY_FORBIDDEN" } });
    }
  });

  it("sparse and old authorized rows abstain without inventing production requirements, freshness or support", async () => {
    const created = await bike("eligibility-sparse");
    const before = await current(created.id);
    expect(before.healthEligibility).toMatchObject({ decision: "undecided",
      states: { insufficient_evidence: null, stale_input: null, unsupported_configuration: null } });
    const rows = [];
    for (const source of ["MANUAL_ENTRY", "DOCUMENTED", "UNKNOWN"]) {
      const result = await call("POST", `/motorcycles/${created.id}/mileage-events`, {
        operationId: `eligibility-sparse-${source}`, mileage: 200, source,
      });
      expect(result.status).toBe(201);
      rows.push(result.body);
    }
    await sql(`insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at,verification)
      values('eligibility-old-service',$1,100,'2001-01-01T00:00:00Z','document_verified')`, [created.id]);
    const original = await sql("select * from motorcycle_mileage_events where motorcycle_id=$1 order by id", [created.id]);
    const sparseManifest = await manifest(created.id);
    expect(sparseManifest?.manifest.maintenance[0]).toMatchObject({
      completedMileage: { state: "present", value: "100" },
      completedAt: { state: "present", value: "2001-01-01T00:00:00.000000Z" },
      ownershipEpoch: { state: "unavailable", reason: "not_recorded" },
    });
    for (let i = 0; i < 3; i++) {
      const list = await call("GET", `/motorcycles/${created.id}/maintenance-records`);
      expect(list.status).toBe(200);
      expect(list.body[0].healthEligibility).toMatchObject({ decision: "undecided", states: { stale_input: null } });
      expect(list.body[0].completedAt).toBe("2001-01-01T00:00:00.000Z");
      for (const row of rows) expect(row.healthEligibility).toEqual(rows[0].healthEligibility);
      expect((await current(created.id)).healthEligibility).toEqual(before.healthEligibility);
    }
    expect(await sql("select * from motorcycle_mileage_events where motorcycle_id=$1 order by id", [created.id])).toEqual(original);
    expect((await current(created.id)).currentMileage).toBe(before.currentMileage);
    expect(JSON.stringify(original)).not.toContain("healthEligibility");
  });

  it("deletes documentary rows through the existing API without retaining or reconstructing eligibility proof", async () => {
    const created = await bike("eligibility-document-delete");
    await sql(`insert into motorcycle_documents(id,motorcycle_id,document_type,name,storage_key,mime_type,is_private)
      values('eligibility-private-document',$1,'registration','Private document','/objects/test-deleted-proof','application/pdf',true)`, [created.id]);
    await sql("insert into sync_entities(owner_id,entity_type,entity_id,revision) values($1,'document','eligibility-private-document',1)", [owner]);
    const list = await call("GET", `/motorcycles/${created.id}/documents`);
    expect(list.status).toBe(200);
    const document = list.body[0];
    const manifestBeforeDelete = await manifest(created.id);
    expect(manifestBeforeDelete?.manifest.evidence.some((e) => e.id === document.id)).toBe(true);
    expect(JSON.stringify(manifestBeforeDelete)).not.toMatch(/Private document|test-deleted-proof|storageKey|storage_key/);
    expect(document.healthEligibility.decision).toBe("undecided");
    expect(JSON.stringify(document.healthEligibility)).not.toMatch(/eligibility-private-document|test-deleted-proof/);
    const deleted = await call("DELETE", `/motorcycles/${created.id}/documents/${document.id}`, { expectedRevision: 1 });
    expect(deleted.status, JSON.stringify(deleted.body)).toBe(204);
    expect((await call("GET", `/motorcycles/${created.id}/documents`)).body).toEqual([]);
    expect(await sql("select * from motorcycle_documents where id=$1", [document.id])).toEqual([]);
    const manifestAfterDelete = await manifest(created.id);
    expect(manifestAfterDelete?.manifest.evidence).toEqual([]);
    expect(manifestAfterDelete?.hash).not.toBe(manifestBeforeDelete?.hash);
    expect(JSON.stringify(manifestAfterDelete)).not.toContain(document.id);
    expect((await current(created.id)).healthEligibility).toEqual(created.healthEligibility);
  });

  it("preserves immutable maintenance precedence for generic PATCH and sync", async () => {
    const created = await bike("odo-immutable");
    await sql(`insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at,verification,maintenance_rule_key)
      values('odo-immutable-record',$1,100,now(),'owner_recorded','test-rule')`, [created.id]);
    const forged = { measurementAdjudication: {}, adjudicationStatus: "APPROVED", healthEligibility: {}, eligibilityOverride: false,
      manifest: {}, canonicalHash: "forged", calculationGeneration: "forged" };
    const patch = await call("PATCH", `/motorcycles/${created.id}/maintenance-records/odo-immutable-record`, { expectedRevision: 1, ...forged });
    expect(patch).toMatchObject({ status: 409, body: { code: "PHASE7_MAINTENANCE_IMMUTABLE" } });
    const sync = await call("POST", "/sync/mutate", {
      operationId: "odo-immutable-sync", entityId: "odo-immutable-record", entityType: "maintenance-record",
      motorcycleId: created.id, clearEpoch: 0, expectedRevision: 1, data: forged,
    });
    expect(sync).toMatchObject({ status: 409, body: { code: "PHASE7_MAINTENANCE_IMMUTABLE" } });
    expect(await call("PATCH", `/motorcycles/${created.id}/maintenance-records/odo-immutable-record`,
      { completedAt: "invalid-date", eligibilityOverride: null }))
      .toMatchObject({ status: 409, body: { code: "PHASE7_MAINTENANCE_IMMUTABLE" } });
  });

  it("retains current value on transfer, denies former-owner reports, scopes evidence, and removes data on purge", async () => {
    const created = await bike("odo-transfer");
    await sql(`insert into motorcycle_evidence(id,motorcycle_id,owner_id,evidence_type,source,created_by)
      values('odo-private-proof',$1,$2,'DOCUMENT_PROVIDED','private source',$2)`, [created.id, owner]);
    const report = { operationId: "odo-transfer-report", mileage: 700, evidenceId: "odo-private-proof", source: "DOCUMENTED" };
    const linkedReport = await call("POST", `/motorcycles/${created.id}/mileage-events`, report);
    expect(linkedReport.status).toBe(201);
    const beforeTransfer = await manifest(created.id);
    expect(beforeTransfer?.manifest.evidence.some((e) => e.id === "odo-private-proof")).toBe(true);
    expect(JSON.stringify(beforeTransfer)).not.toContain("private source");
    expect(linkedReport.body.measurementAdjudication.states).toMatchObject({ documented: true, measured: false });
    expect(linkedReport.body.healthEligibility.states.insufficient_evidence).toBeNull();
    expect(JSON.stringify(linkedReport.body.healthEligibility)).not.toContain("odo-private-proof");
    expect(JSON.stringify(linkedReport.body.measurementAdjudication)).not.toMatch(/private-proof|private source|owner|evidenceId/);
    const invalidEvidence = await call("POST", `/motorcycles/${created.id}/mileage-events`, {
      operationId: "odo-invalid-evidence", mileage: 200, evidenceId: "not-owned",
    });
    expect(invalidEvidence.status).toBe(400);
    const credential = await call("POST", `/motorcycles/${created.id}/transfer-credentials`, { operationId: "odo-transfer-issue" });
    expect(credential.status, JSON.stringify(credential.body)).toBe(201);
    const transfer = await call("POST", `/ownership/transfers/${credential.body.credentialId}/confirm`, {
      operationId: "odo-transfer-confirm", credential: credential.body.credential,
    }, recipient);
    expect(transfer.status, JSON.stringify(transfer.body)).toBe(200);
    expect((await call("GET", `/motorcycles/${created.id}`)).status).toBe(404);
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, report)).status).toBe(404);
    const next = await current(created.id, recipient);
    expect(await manifest(created.id)).toBeNull();
    const afterTransfer = await manifest(created.id, recipient);
    expect(afterTransfer?.hash).not.toBe(beforeTransfer?.hash);
    expect(afterTransfer?.manifest.scope.epoch).not.toEqual(beforeTransfer?.manifest.scope.epoch);
    expect(JSON.stringify(afterTransfer)).not.toMatch(/odo-private-proof|private source|odometer-owner|odo-transfer-report/);
    expect(Number(next.currentMileage)).toBe(1000);
    unverified(next.odometerAuthority, "authoritative_current_mileage");
    expect(next.odometerAuthority).toEqual(created.odometerAuthority);
    expect(next.measurementAdjudication).toEqual(created.measurementAdjudication);
    expect(next.healthEligibility).toEqual(created.healthEligibility);
    expect(JSON.stringify(next.measurementAdjudication)).not.toMatch(/owner|recipient|evidenceId|ownershipEpoch/);
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, {
      operationId: "odo-prior-owner-proof", mileage: 800, evidenceId: "odo-private-proof",
    }, recipient)).status).toBe(400);
    const deleted = await call("DELETE", `/motorcycles/${created.id}`, { expectedRevision: next.revision }, recipient);
    expect(deleted.status, JSON.stringify(deleted.body)).toBe(204);
    expect(await manifest(created.id, recipient)).toBeNull();
    const deletedPull = await call("GET", "/sync/pull", undefined, recipient);
    const tombstones = deletedPull.body.changes.filter((change: any) => change.operation === "delete" && change.entityId === created.id);
    expect(tombstones.length).toBeGreaterThan(0);
    for (const tombstone of tombstones) {
      expect(tombstone.payload ?? {}).not.toHaveProperty("measurementAdjudication");
      expect(tombstone.payload ?? {}).not.toHaveProperty("healthEligibility");
    }
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, { operationId: "odo-deleted", mileage: 0 }, recipient)).status).toBe(404);
    const restored = await call("POST", `/motorcycles/${created.id}/restore`, { expectedRevision: next.revision + 1 }, recipient);
    expect(restored.status).toBe(200);
    expect(Number(restored.body.currentMileage)).toBe(1000);
    unverified(restored.body.odometerAuthority, "authoritative_current_mileage");
    expect((await call("DELETE", `/motorcycles/${created.id}`, { expectedRevision: restored.body.revision }, recipient)).status).toBe(204);
    await sql("update motorcycles set purge_at=now()-interval '1 day' where id=$1", [created.id]);
    const { purgeExpiredDeletedMotorcycles } = await import("../routes/garage");
    expect(await purgeExpiredDeletedMotorcycles(await import("@workspace/db"))).toBe(1);
    expect(await sql("select * from motorcycle_mileage_events where motorcycle_id=$1", [created.id])).toEqual([]);
    expect(await sql("select * from motorcycles where id=$1", [created.id])).toEqual([]);
    expect((await call("GET", `/motorcycles/${created.id}`, undefined, recipient)).status).toBe(404);
    expect(await manifest(created.id, recipient)).toBeNull();
  });
});