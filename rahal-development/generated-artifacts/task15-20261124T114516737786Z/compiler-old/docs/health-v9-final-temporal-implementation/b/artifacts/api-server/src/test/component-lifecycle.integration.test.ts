import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { createManifestReadContext, loadCanonicalHealthInputManifest } from "../lib/canonicalHealthInputLoader";

type Result = { status: number; body: any };

describe("motorcycle component lifecycle integration", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, body?: unknown, user?: string) => Promise<Result>;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;
  const owner = "component-lifecycle-owner";
  const other = "component-lifecycle-other";
  const recipient = "component-lifecycle-recipient";
  let bikeId: string;
  let secondBikeId: string;
  let otherBikeId: string;

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body, user = owner) => {
      const headers: Record<string, string> = fixture.auth(user);
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    };

    for (const user of [owner, other, recipient]) {
      const account = await call("POST", "/account/bootstrap", { email: `${user}@component.test` }, user);
      expect(account.status, JSON.stringify(account.body)).toBe(200);
    }
    const bikes: Array<[string, string, string, number]> = [
      [owner, "component-lifecycle-bike", "test-catalog-honda-cb-2020", 2020],
      [owner, "component-lifecycle-second-bike", "test-catalog-honda-cb-2024", 2024],
      [other, "component-lifecycle-other-bike", "test-catalog-honda-cb-2020", 2020],
    ];
    for (const [user, id, configurationId, modelYear] of bikes) {
      const created = await call("POST", "/motorcycles", catalogMotorcycle({ id, configurationId, modelYear }), user);
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      if (id === "component-lifecycle-bike") bikeId = created.body.id;
      if (id === "component-lifecycle-second-bike") secondBikeId = created.body.id;
      if (id === "component-lifecycle-other-bike") otherBikeId = created.body.id;
    }

    await sql(`
      insert into component_types (id,type_key,display_name)
      values ('component-test-filter','test.filter','Test filter'),
             ('component-test-brake','test.brake','Test brake')
      on conflict (id) do nothing
    `);
    await sql(`
      insert into component_profiles (id,component_type_id,profile_key,version_number,profile_data)
      values ('component-test-profile-v1','component-test-filter','test.filter.standard',1,
        '{"schemaVersion":1,"parameters":[{"key":"grade","unit":"grade","input":{"type":"string","required":true},"baseline":"A","evidenceRequirements":[],"uncertainty":{"kind":"unknown"},"sourceRefs":[],"overridePolicy":{"allowed":true,"maxOverrides":1,"reasonRequired":true}}]}'::jsonb)
      on conflict (id) do nothing
    `);
    await sql(`
      insert into configuration_component_profiles
        (id,configuration_id,component_type_id,component_profile_id,slot_key,assignment_source,parameter_override)
      values ('component-test-assignment','test-catalog-honda-cb-2020','component-test-filter',
        'component-test-profile-v1','oil-filter','TEST_FIXTURE','{}'::jsonb)
      on conflict (id) do nothing
    `);
  }, 120_000);

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  function component(overrides: Record<string, unknown> = {}) {
    return {
      componentTypeId: "component-test-filter",
      slotKey: "oil-filter",
      brand: "Fixture Brand",
      partNumber: "OF-1",
      oemClassification: "UNKNOWN",
      fitmentStatus: "UNCONFIRMED",
      fitmentProvenance: "UNKNOWN",
      source: "Owner supplied",
      ...overrides,
    };
  }

  async function createBike(user: string, id: string, year = 2020) {
    const configurationId = year === 2024 ? "test-catalog-honda-cb-2024" : "test-catalog-honda-cb-2020";
    const result = await call(
      "POST",
      "/motorcycles",
      catalogMotorcycle({ id, configurationId, modelYear: year }),
      user,
    );
    expect(result.status, JSON.stringify(result.body)).toBe(201);
    return result.body;
  }

  async function stage(operationId: string, overrides: Record<string, unknown> = {}) {
    const result = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId,
      component: component(overrides),
    });
    expect(result.status, JSON.stringify(result.body)).toBe(201);
    return result.body;
  }

  async function evidence(id: string, motorcycleId: string, user = owner) {
    await sql(
      `insert into motorcycle_evidence (id,motorcycle_id,owner_id,evidence_type,source,confidence,created_by)
       values ($1,$2,$3,'OWNER_REPORTED','OWNER_REPORTED','LOW',$3)`,
      [id, motorcycleId, user],
    );
  }

  it("loads current authorized component lifecycle and immutable profile pins without private source or historical imputation", async () => {
    const { db } = await import("@workspace/db");
    const context = createManifestReadContext(
      { purpose: "internal_boundary", implementation: "canonical-current-read", version: "1" }, new Date("2024-01-01T00:00:00Z"));
    const created = await createBike(owner, "manifest-profile-bike");
    const load = () => loadCanonicalHealthInputManifest(db, owner, created.id, context);
    await evidence("manifest-private-evidence", created.id);
    const staged = await call("POST", `/motorcycles/${created.id}/components`, {
      operationId: "manifest-stage", component: component({ componentProfileId: "component-test-profile-v1",
        source: "PRIVATE_SOURCE_DO_NOT_HASH", serialNumber: "PRIVATE_SERIAL",
        parameterOverrides: { grade: "PRIVATE_OVERRIDE" }, parameterOverrideReason: "PRIVATE_REASON",
        evidenceIds: ["manifest-private-evidence"] }),
    });
    expect(staged.status, JSON.stringify(staged.body)).toBe(201);
    const first = await load();
    expect(first?.manifest.components[0]).toMatchObject({
      profileId: { state: "present", value: "component-test-profile-v1" },
      immutableProfileVersion: { state: "present", value: "1" }, state: { state: "present", value: "STAGED" },
    });
    expect(JSON.stringify(first)).not.toMatch(/PRIVATE_SOURCE|PRIVATE_SERIAL|PRIVATE_OVERRIDE|PRIVATE_REASON|component-lifecycle-owner/);
    expect(await load()).toEqual(first);
    expect(first?.manifest.evidenceLinks).toMatchObject([{ componentId: staged.body.id, evidenceId: "manifest-private-evidence" }]);
    expect(await loadCanonicalHealthInputManifest(db, other, created.id, context)).toBeNull();
    await expect(loadCanonicalHealthInputManifest(db, owner, created.id, { ...context })).rejects.toThrow(/Trusted server/);
    const activated = await call("POST", `/motorcycles/${created.id}/components/${staged.body.id}/activate`, {
      operationId: "manifest-activate", expectedRevision: 1, mileage: 0,
    });
    expect(activated.status, JSON.stringify(activated.body)).toBe(200);
    const installed = await load();
    expect(installed?.hash).not.toBe(first?.hash);
    expect(installed?.manifest.components[0].installedMileage).toEqual({ state: "present", value: "0" });
    // Inserting a later immutable catalog profile must not retarget an instance.
    await sql(`insert into component_profiles(id,component_type_id,profile_key,version_number,profile_data)
      select 'manifest-profile-v2',component_type_id,profile_key,2,profile_data from component_profiles where id='component-test-profile-v1'`);
    expect(await load()).toEqual(installed);
    const removed = await call("POST", `/motorcycles/${created.id}/components/${staged.body.id}/remove`, {
      operationId: "manifest-remove", expectedRevision: 2, mileage: 0,
    });
    expect(removed.status, JSON.stringify(removed.body)).toBe(200);
    expect((await load())?.manifest.components[0].state).toEqual({ state: "present", value: "REMOVED" });
    const removedManifest = await load();
    expect((await call("POST", `/motorcycles/${created.id}/components/${staged.body.id}/remove`, {
      operationId: "manifest-remove", expectedRevision: 2, mileage: 0,
    })).body).toEqual({ ...removed.body, idempotent: true });
    expect(await load()).toEqual(removedManifest);
    await sql(`insert into configuration_component_profiles
      (id,configuration_id,component_type_id,component_profile_id,slot_key,assignment_source,parameter_override)
      values ('manifest-v2-assignment','test-catalog-honda-cb-2020','component-test-filter','manifest-profile-v2','manifest-v2-slot','TEST_FIXTURE','{}'::jsonb)`);
    const nextProfile = await call("POST", `/motorcycles/${created.id}/components`, {
      operationId: "manifest-v2-stage", component: component({ componentProfileId: "manifest-profile-v2", slotKey: "manifest-v2-slot" }),
    });
    expect(nextProfile.status, JSON.stringify(nextProfile.body)).toBe(201);
    const revised = await load();
    expect(revised?.hash).not.toBe(removedManifest?.hash);
    expect(revised?.manifest.components.find((r) => r.id === nextProfile.body.id)?.immutableProfileVersion).toEqual({ state: "present", value: "2" });
    expect(revised?.manifest.components.find((r) => r.id === staged.body.id)?.immutableProfileVersion).toEqual({ state: "present", value: "1" });
    const credential = await call("POST", `/motorcycles/${created.id}/transfer-credentials`, { operationId: "manifest-transfer" });
    const transfer = await call("POST", `/ownership/transfers/${credential.body.credentialId}/confirm`, {
      operationId: "manifest-transfer-confirm", credential: credential.body.credential,
    }, recipient);
    expect(transfer.status, JSON.stringify(transfer.body)).toBe(200);
    expect(await load()).toBeNull();
    const transferred = await loadCanonicalHealthInputManifest(db, recipient, created.id, context);
    expect(transferred?.manifest.components.find((r) => r.id === staged.body.id)?.overrides).toEqual({ state: "unavailable", reason: "redacted" });
    expect(transferred?.manifest.evidenceLinks).toEqual([]);
    expect(transferred?.manifest.evidence).toEqual([]);
    expect(JSON.stringify(transferred)).not.toMatch(/PRIVATE_SOURCE|PRIVATE_SERIAL|component-lifecycle-owner/);
    expect(transferred?.manifest.scope.epoch).not.toEqual(first?.manifest.scope.epoch);
    // Restore the shared catalog after all commands: existing transfer writes
    // still validate present assignment availability, independently of the pin.
    await sql("delete from configuration_component_profiles where id='manifest-v2-assignment'");
  });

  it.each(["WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED"])(
    "rejects owner creation with %s without persisting a component or transition",
    async (fitmentProvenance) => {
      const before = await sql("select * from motorcycle_components where motorcycle_id=$1 order by id", [bikeId]);
      const transitions = await sql("select * from component_transitions where motorcycle_id=$1 order by id", [bikeId]);
      const result = await call("POST", `/motorcycles/${bikeId}/components`, {
        operationId: `forbidden-create-${fitmentProvenance}`,
        component: component({ fitmentProvenance, fitmentStatus: "CONFIRMED" }),
      });
      expect(result.status).toBe(403);
      expect(result.body.code).toBe("COMPONENT_VERIFICATION_FORBIDDEN");
      expect(await sql("select * from motorcycle_components where motorcycle_id=$1 order by id", [bikeId])).toEqual(before);
      expect(await sql("select * from component_transitions where motorcycle_id=$1 order by id", [bikeId])).toEqual(transitions);
    },
  );

  it.each(["WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED"])(
    "rejects owner replacement with %s without removing the current occupant",
    async (fitmentProvenance) => {
      const slotKey = `forbidden-${fitmentProvenance}`;
      const staged = await stage(`stage-${fitmentProvenance}`, { slotKey, fitmentProvenance: "OWNER_REPORTED" });
      const activated = await call("POST", `/motorcycles/${bikeId}/components/${staged.id}/activate`, {
        operationId: `activate-${fitmentProvenance}`, expectedRevision: 1,
      });
      expect(activated.status).toBe(200);
      const before = await sql("select * from motorcycle_components where motorcycle_id=$1 order by id", [bikeId]);
      const transitions = await sql("select * from component_transitions where motorcycle_id=$1 order by id", [bikeId]);
      const result = await call("POST", `/motorcycles/${bikeId}/components/${staged.id}/replace`, {
        operationId: `forbidden-replace-${fitmentProvenance}`, expectedRevision: 2,
        component: component({ slotKey, fitmentProvenance }),
      });
      expect(result.status).toBe(403);
      expect(result.body.code).toBe("COMPONENT_VERIFICATION_FORBIDDEN");
      expect(await sql("select * from motorcycle_components where motorcycle_id=$1 order by id", [bikeId])).toEqual(before);
      expect(await sql("select * from component_transitions where motorcycle_id=$1 order by id", [bikeId])).toEqual(transitions);
    },
  );

  it("preserves owner declarations through create and replacement", async () => {
    const slotKey = "owner-declaration";
    const staged = await stage("owner-declaration-create", { slotKey, fitmentProvenance: "OWNER_REPORTED" });
    expect(staged).toMatchObject({ state: "STAGED", provenance: "OWNER_REPORTED", configuration_id: "test-catalog-honda-cb-2020" });
    const activated = await call("POST", `/motorcycles/${bikeId}/components/${staged.id}/activate`, {
      operationId: "owner-declaration-activate", expectedRevision: 1,
    });
    expect(activated.status).toBe(200);
    const replaced = await call("POST", `/motorcycles/${bikeId}/components/${staged.id}/replace`, {
      operationId: "owner-declaration-replace", expectedRevision: 2,
      component: component({ slotKey, fitmentProvenance: "OWNER_REPORTED" }),
    });
    expect(replaced.status, JSON.stringify(replaced.body)).toBe(200);
    expect(replaced.body).toMatchObject({
      removedComponent: { state: "REMOVED", provenance: "OWNER_REPORTED" },
      component: { state: "CURRENT", provenance: "OWNER_REPORTED", configuration_id: "test-catalog-honda-cb-2020" },
    });
  });

  it("projects linked owner and privileged legacy evidence without authenticating it", async () => {
    for (const label of ["OWNER_REPORTED", "DOCUMENT_PROVIDED", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED"]) {
      const id = `authority-${label}`;
      await sql(`insert into motorcycle_evidence (id,motorcycle_id,owner_id,evidence_type,source,confidence,created_by)
        values ($1,$2,$3,$4,'commercial manufacturer association','LOW',$3)`, [id, bikeId, owner, label]);
      const staged = await stage(`authority-link-${label}`, { slotKey: id, fitmentProvenance: "OWNER_REPORTED", evidenceIds: [id] });
      const detail = await call("GET", `/motorcycles/${bikeId}/components/${staged.id}`);
      expect(detail.status).toBe(200);
      expect(detail.body.evidenceLinks).toEqual([{
        evidenceId: id,
        evidenceAuthority: expect.objectContaining({
          provenance: { recordedValue: label },
          claimedSubject: { kind: "component", id: staged.id },
          scope: expect.objectContaining({ motorcycleId: bikeId, ownerId: owner, ownershipEpoch: expect.any(String), configurationCoverage: "not_established" }),
          verification: { status: "unverified" },
          authority: { status: "not_established", verifier: null, reason: "NO_INDEPENDENT_VERIFIER_WORKFLOW" },
        }),
      }]);
      expect((await sql("select evidence_type from motorcycle_evidence where id=$1", [id]))[0].evidence_type).toBe(label);
    }
  });

  it("rejects explicit evidence authority on a component command without swallowing it", async () => {
    const result = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "authority-forbidden", component: component({ evidenceAuthority: { status: "verified" } }),
    });
    expect(result).toMatchObject({ status: 403, body: { code: "EVIDENCE_AUTHORITY_FORBIDDEN" } });
  });

  it("stages an immutable instance, replays identical operations, and rejects idempotency conflicts", async () => {
    const payload = { operationId: "component-stage-once", component: component() };
    const first = await call("POST", `/motorcycles/${bikeId}/components`, payload);
    expect(first.status, JSON.stringify(first.body)).toBe(201);
    expect(first.body).toMatchObject({
      state: "STAGED",
      revision: 1,
      component_type_id: "component-test-filter",
      slot_key: "oil-filter",
      is_oem: null,
      fitment_status: "UNCONFIRMED",
      provenance: "UNKNOWN",
      profile_version_snapshot: null,
    });

    const replay = await call("POST", `/motorcycles/${bikeId}/components`, payload);
    expect(replay.status).toBe(200);
    expect(replay.body.id).toBe(first.body.id);
    expect(replay.body.idempotent).toBe(true);
    const conflict = await call("POST", `/motorcycles/${bikeId}/components`, {
      ...payload,
      component: component({ partNumber: "DIFFERENT" }),
    });
    expect(conflict.status).toBe(409);
    expect(conflict.body.code).toBe("IDEMPOTENCY_HASH_MISMATCH");

    const transitions = await sql(
      "select operation,sequence_number from component_transitions where component_instance_id=$1 order by sequence_number",
      [first.body.id],
    );
    expect(transitions).toEqual([{ operation: "CREATE", sequence_number: 1 }]);
  });

  it("activates, removes, and atomically replaces a current component with ordered history", async () => {
    const original = await stage("lifecycle-original", { slotKey: "lifecycle-slot" });
    const activation = await call("POST", `/motorcycles/${bikeId}/components/${original.id}/activate`, {
      operationId: "lifecycle-activate-original",
      expectedRevision: 1,
      effectiveAt: "2024-02-01T00:00:00.000Z",
      mileage: 0,
    });
    expect(activation.status, JSON.stringify(activation.body)).toBe(200);
    expect(activation.body).toMatchObject({ state: "CURRENT", revision: 2 });

    const replacement = await call("POST", `/motorcycles/${bikeId}/components/${original.id}/replace`, {
      operationId: "lifecycle-replace-original",
      expectedRevision: 2,
      effectiveAt: "2024-03-01T00:00:00.000Z",
      mileage: 0,
      component: component({ slotKey: "lifecycle-slot", partNumber: "OF-2", brand: "Replacement Brand" }),
    });
    expect(replacement.status, JSON.stringify(replacement.body)).toBe(200);
    expect(replacement.body).toMatchObject({
      removedComponent: { id: original.id, state: "REMOVED", revision: 3 },
      component: { state: "CURRENT", revision: 2, part_number: "OF-2" },
      idempotent: false,
    });

    const detail = await call("GET", `/motorcycles/${bikeId}/components/${original.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.transitions.map((row: any) => row.operation)).toEqual(["CREATE", "ACTIVATE", "REPLACE"]);

    const removed = await call(
      "POST",
      `/motorcycles/${bikeId}/components/${replacement.body.component.id}/remove`,
      { operationId: "lifecycle-remove-replacement", expectedRevision: 2, mileage: 0 },
    );
    expect(removed.status, JSON.stringify(removed.body)).toBe(200);
    expect(removed.body).toMatchObject({ state: "REMOVED", revision: 3 });
  });

  it("serializes concurrent activation in a shared slot and reports lifecycle conflicts", async () => {
    const first = await stage("slot-concurrent-first", { slotKey: "concurrent-slot" });
    const second = await stage("slot-concurrent-second", { slotKey: "concurrent-slot" });
    const activation = (id: string, operationId: string) => call(
      "POST",
      `/motorcycles/${bikeId}/components/${id}/activate`,
      { operationId, expectedRevision: 1, effectiveAt: "2024-04-01T00:00:00.000Z" },
    );
    const results = await Promise.all([
      activation(first.id, "slot-activate-first"),
      activation(second.id, "slot-activate-second"),
    ]);
    expect(results.filter((result) => result.status === 200)).toHaveLength(1);
    expect(results.filter((result) => result.status === 409)).toHaveLength(1);
    const current = await sql(
      "select count(*)::int as count from motorcycle_components where motorcycle_id=$1 and slot_key='concurrent-slot' and state='CURRENT'",
      [bikeId],
    );
    expect(current[0].count).toBe(1);
  });

  it("enforces owner, evidence, maintenance, OEM, fitment, and exact profile scope", async () => {
    const wrongOwner = await call("POST", `/motorcycles/${otherBikeId}/components`, {
      operationId: "component-wrong-owner",
      component: component(),
    }, owner);
    expect(wrongOwner.status).toBe(404);

    const foreignEvidence = "component-foreign-evidence";
    await evidence(foreignEvidence, secondBikeId);
    const invalidEvidence = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "component-foreign-evidence-op",
      component: component({ evidenceIds: [foreignEvidence] }),
    });
    expect(invalidEvidence.status).toBe(400);
    expect(invalidEvidence.body.code).toBe("INVALID_COMPONENT_EVIDENCE");

    await sql(
      `insert into maintenance_records (id,motorcycle_id,completed_mileage,completed_at,verification)
       values ('component-foreign-maintenance',$1,0,'2024-01-01T00:00:00Z','owner_recorded')`,
      [secondBikeId],
    );
    const invalidMaintenance = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "component-foreign-maintenance-op",
      component: component({ maintenanceRecordId: "component-foreign-maintenance" }),
    });
    expect(invalidMaintenance.status).toBe(400);
    expect(invalidMaintenance.body.code).toBe("INVALID_MAINTENANCE_RECORD");

    const unknownType = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "component-unknown-oem-type",
      component: component({ componentTypeId: "unknown-oem-type", oemClassification: "OEM" }),
    });
    expect(unknownType.status).toBe(400);
    expect(unknownType.body.code).toBe("COMPONENT_TYPE_NOT_FOUND");

    const wrongConfiguration = await call("POST", `/motorcycles/${secondBikeId}/components`, {
      operationId: "component-wrong-configuration-profile",
      component: component({
        componentProfileId: "component-test-profile-v1",
        parameterOverrides: { grade: "B" },
        parameterOverrideReason: "Tested alternate grade",
      }),
    });
    expect(wrongConfiguration.status).toBe(400);
    expect(wrongConfiguration.body.code).toBe("PROFILE_NOT_ASSIGNED");
  });

  it("preserves exact configuration profile version and validated parameter overrides", async () => {
    const assigned = await call("GET", `/motorcycles/${bikeId}/components/catalog`);
    expect(assigned.status).toBe(200);
    expect(assigned.body.configurationId).toBe("test-catalog-honda-cb-2020");
    expect(assigned.body.assignments).toHaveLength(1);

    const created = await stage("component-profile-snapshot", {
      componentProfileId: "component-test-profile-v1",
      parameterOverrides: { grade: "B" },
      parameterOverrideReason: "Verified against package",
    });
    expect(created).toMatchObject({
      component_profile_id: "component-test-profile-v1",
      profile_version_snapshot: 1,
      configuration_id: "test-catalog-honda-cb-2020",
      parameter_override: { grade: "B" },
      parameter_override_reason: "Verified against package",
    });
    const invalidOverride = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "component-invalid-profile-override",
      component: component({
        componentProfileId: "component-test-profile-v1",
        parameterOverrides: { unrelated: "value" },
        parameterOverrideReason: "Not in the profile",
      }),
    });
    expect(invalidOverride.status).toBe(400);
    expect(invalidOverride.body.code).toBe("INVALID_PARAMETER_OVERRIDES");
  });

  it("includes lifecycle and legacy part events in filtered history and its summary", async () => {
    const current = await stage("history-component-stage", { slotKey: "history-slot" });
    const activated = await call("POST", `/motorcycles/${bikeId}/components/${current.id}/activate`, {
      operationId: "history-component-activate",
      effectiveAt: "2024-05-01T00:00:00.000Z",
      mileage: 0,
    });
    expect(activated.status).toBe(200);
    await sql(
      `insert into parts (id,motorcycle_id,name,brand,part_number,installed_at,installed_mileage,notes)
       values ('component-legacy-part',$1,'Legacy brake pad','Old Brand','BP-OLD','2024-05-02T00:00:00Z',0,'Legacy sync row')`,
      [bikeId],
    );

    const componentHistory = await call("GET", `/motorcycles/${bikeId}/history?eventType=COMPONENT`);
    expect(componentHistory.status).toBe(200);
    expect(componentHistory.body.events.map((event: any) => event.details.operation)).toContain("ACTIVATE");
    expect(componentHistory.body.events.every((event: any) => event.eventType === "COMPONENT")).toBe(true);

    const partHistory = await call("GET", `/motorcycles/${bikeId}/history?eventType=PART`);
    expect(partHistory.body.events.some((event: any) => event.details.name === "Legacy brake pad")).toBe(true);

    const summary = await call("GET", `/motorcycles/${bikeId}/history/summary`);
    expect(summary.status).toBe(200);
    expect(summary.body.counts.COMPONENT).toBeGreaterThanOrEqual(2);
    expect(summary.body.counts.PART).toBe(1);

    const sync = await call("POST", "/sync/mutate", {
      operationId: "component-legacy-part-sync",
      entityType: "part",
      entityId: "component-synced-legacy-part",
      motorcycleId: bikeId,
      clearEpoch: 0,
      operation: "create",
      data: { name: "Offline legacy part", brand: "Sync Brand", partNumber: "SYNC-1", installedAt: "2024-05-03T00:00:00.000Z" },
    });
    expect(sync.status).toBe(200);
    expect((await sql("select name from parts where id='component-synced-legacy-part'"))[0].name).toBe("Offline legacy part");
    const unsupportedComponentSync = await call("POST", "/sync/mutate", {
      operationId: "component-sync-mutation-rejected",
      entityType: "component",
      entityId: "component-sync-mutation-rejected",
      motorcycleId: bikeId,
      clearEpoch: 0,
      operation: "create",
      data: { name: "Must use the component lifecycle API" },
    });
    expect(unsupportedComponentSync.status).toBe(400);
    expect((await sql("select count(*)::int as count from motorcycle_components where id='component-sync-mutation-rejected'"))[0].count).toBe(0);
  });

  it("does not infer Health v9 service evidence from component lifecycle changes", async () => {
    const before = await call("GET", `/motorcycles/${bikeId}/health`);
    expect(before.status, JSON.stringify(before.body)).toBe(200);
    const staged = await stage("health-component-staged", { slotKey: "health-regression-slot" });
    const activated = await call("POST", `/motorcycles/${bikeId}/components/${staged.id}/activate`, {
      operationId: "health-component-activated",
      effectiveAt: "2024-06-01T00:00:00.000Z",
      mileage: 0,
    });
    expect(activated.status, JSON.stringify(activated.body)).toBe(200);

    const after = await call("GET", `/motorcycles/${bikeId}/health`);
    expect(after.status, JSON.stringify(after.body)).toBe(200);
    const healthView = (body: any) => body.categories.map((category: any) => ({
      id: category.id,
      score: category.score,
      confidence: category.confidence,
      status: category.status,
      evidenceCount: category.evidenceCount,
      positiveFactors: category.positiveFactors,
      negativeFactors: category.negativeFactors,
    }));
    expect(healthView(after.body)).toEqual(healthView(before.body));
    expect(JSON.stringify(after.body)).not.toContain("COMPONENT_SERVICE_RECORDED");
  });

  it("clears private evidence associations while retaining component lifecycle records", async () => {
    const clearOwner = "component-lifecycle-clear-owner";
    await call("POST", "/account/bootstrap", { email: `${clearOwner}@component.test` }, clearOwner);
    const clearBike = await createBike(clearOwner, "component-lifecycle-clear-bike");
    const componentId = (await call("POST", `/motorcycles/${clearBike.id}/components`, {
      operationId: "component-clear-retention",
      component: component({ slotKey: "clear-slot" }),
    }, clearOwner)).body.id;
    await evidence("component-clear-evidence", clearBike.id, clearOwner);
    const createdWithEvidence = await call("POST", `/motorcycles/${clearBike.id}/components`, {
      operationId: "component-clear-evidence-link",
      component: component({ slotKey: "clear-evidence-slot", evidenceIds: ["component-clear-evidence"] }),
    }, clearOwner);
    expect(createdWithEvidence.status, JSON.stringify(createdWithEvidence.body)).toBe(201);
    expect(createdWithEvidence.body.state).toBe("STAGED");
    const beforeClear = await call("GET", `/motorcycles/${clearBike.id}/components/${createdWithEvidence.body.id}`, undefined, clearOwner);
    expect(beforeClear.body.evidenceLinks[0].evidenceId).toBe("component-clear-evidence");

    const cleared = await call("POST", "/sync/clear", { operationId: "component-clear-garage" }, clearOwner);
    expect(cleared.status).toBe(200);
    expect((await call("GET", `/motorcycles/${clearBike.id}/components/${createdWithEvidence.body.id}`, undefined, clearOwner)).status).toBe(404);
    expect((await sql("select count(*)::int as count from component_evidence_links where motorcycle_id=$1", [clearBike.id]))[0].count).toBe(0);
    expect((await sql("select count(*)::int as count from motorcycle_components where id=$1", [componentId]))[0].count).toBe(1);
    expect((await sql("select count(*)::int as count from component_transitions where component_instance_id=$1", [componentId]))[0].count).toBe(1);
  });

  it("permanently purges component rows and permits subsequent account erasure", async () => {
    const purgeOwner = "component-lifecycle-purge-owner";
    await call("POST", "/account/bootstrap", { email: `${purgeOwner}@component.test` }, purgeOwner);
    const purgeBike = await createBike(purgeOwner, "component-lifecycle-purge-bike");
    await evidence("component-purge-private-evidence", purgeBike.id, purgeOwner);
    const componentCreated = await call("POST", `/motorcycles/${purgeBike.id}/components`, {
      operationId: "component-purge-create",
      component: component({ slotKey: "purge-slot", evidenceIds: ["component-purge-private-evidence"] }),
    }, purgeOwner);
    expect(componentCreated.status, JSON.stringify(componentCreated.body)).toBe(201);
    const activated = await call("POST", `/motorcycles/${purgeBike.id}/components/${componentCreated.body.id}/activate`, {
      operationId: "component-purge-activate",
      effectiveAt: "2024-07-01T00:00:00.000Z",
    }, purgeOwner);
    expect(activated.status, JSON.stringify(activated.body)).toBe(200);

    expect((await call("DELETE", `/motorcycles/${purgeBike.id}`, { expectedRevision: purgeBike.revision }, purgeOwner)).status).toBe(204);
    const deleted = (await sql("select revision from motorcycles where id=$1", [purgeBike.id]))[0];
    const permanentlyDeleted = await call("DELETE", `/motorcycles/${purgeBike.id}/permanent`, {
      expectedRevision: deleted.revision,
      confirmation: "DELETE",
    }, purgeOwner);
    expect(permanentlyDeleted.status, JSON.stringify(permanentlyDeleted.body)).toBe(204);
    for (const table of ["motorcycle_components", "component_transitions", "component_evidence_links", "motorcycle_evidence"]) {
      expect((await sql(`select count(*)::int as count from ${table} where motorcycle_id=$1`, [purgeBike.id]))[0].count).toBe(0);
    }
    expect((await call("GET", `/motorcycles/${purgeBike.id}/components/${componentCreated.body.id}`, undefined, purgeOwner)).status).toBe(404);

    const accountErasure = await call("DELETE", "/account", undefined, purgeOwner);
    expect(accountErasure.status, JSON.stringify(accountErasure.body)).toBe(204);
    expect((await sql("select count(*)::int as count from rahal_users where id=$1", [purgeOwner]))[0].count).toBe(0);
  });

  it("transfers components to the next owner while preserving lifecycle and redacting private attribution", async () => {
    const privateEvidenceId = "component-transfer-private-evidence";
    await evidence(privateEvidenceId, bikeId);
    const privateComponent = await stage("component-transfer-evidence", {
      slotKey: "transfer-evidence-slot",
      evidenceIds: [privateEvidenceId],
    });
    const activated = await call("POST", `/motorcycles/${bikeId}/components/${privateComponent.id}/activate`, {
      operationId: "component-transfer-activate",
      effectiveAt: "2024-08-01T00:00:00.000Z",
      evidenceIds: [privateEvidenceId],
    });
    expect(activated.status, JSON.stringify(activated.body)).toBe(200);
    const privateDetail = await call("GET", `/motorcycles/${bikeId}/components/${privateComponent.id}`);
    expect(privateDetail.body.evidenceLinks[0].evidenceId).toBe(privateEvidenceId);
    const beforeTransitions = await sql(
      "select count(*)::int as count from component_transitions where motorcycle_id=$1",
      [bikeId],
    );

    const issued = await call("POST", `/motorcycles/${bikeId}/transfer-credentials`, {
      operationId: "component-transfer-issue",
      expiresInMinutes: 30,
    });
    expect(issued.status, JSON.stringify(issued.body)).toBe(201);
    const transferred = await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, {
      credential: issued.body.credential,
      operationId: "component-transfer-confirm",
    }, recipient);
    expect(transferred.status, JSON.stringify(transferred.body)).toBe(200);

    expect((await call("GET", `/motorcycles/${bikeId}/components`, undefined, owner)).status).toBe(404);
    const recipientComponents = await call("GET", `/motorcycles/${bikeId}/components`, undefined, recipient);
    expect(recipientComponents.status).toBe(200);
    expect(recipientComponents.body.components.some((row: any) => row.id === privateComponent.id)).toBe(true);
    const recipientDetail = await call("GET", `/motorcycles/${bikeId}/components/${privateComponent.id}`, undefined, recipient);
    expect(recipientDetail.body.evidenceLinks).toEqual([]);
    expect(JSON.stringify(recipientDetail.body)).not.toContain(privateEvidenceId);
    const transitions = await sql(
      `select operation,owner_id,actor_id,ownership_epoch,evidence_ids,details,before_values,after_values
       from component_transitions where motorcycle_id=$1`,
      [bikeId],
    );
    expect(transitions).toHaveLength(beforeTransitions[0].count);
    expect(transitions.every((row: any) => row.owner_id === null && row.actor_id === null && row.ownership_epoch === null)).toBe(true);
    expect(transitions.every((row: any) => row.evidence_ids.length === 0 && Object.keys(row.details).length === 0)).toBe(true);
    expect(transitions.every((row: any) =>
      !("ownerId" in row.before_values) && !("ownershipEpoch" in row.before_values) &&
      !("ownerId" in row.after_values) && !("ownershipEpoch" in row.after_values),
    )).toBe(true);
    expect((await sql("select count(*)::int as count from component_evidence_links where motorcycle_id=$1", [bikeId]))[0].count).toBe(0);
  });
});