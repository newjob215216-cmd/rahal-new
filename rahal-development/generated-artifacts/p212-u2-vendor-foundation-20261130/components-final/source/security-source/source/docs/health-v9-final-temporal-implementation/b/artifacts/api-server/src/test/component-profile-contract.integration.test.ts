import { createServer, type Server } from "node:http";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { createManifestReadContext } from "../lib/canonicalHealthInputLoader";
import { loadComponentProfileProjection } from "../lib/componentProfileProjection";

describe("D02 existing real component routes and authorized current loader", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;
  let call: (path: string, body: unknown, user?: string) => Promise<{ status: number; body: any }>;
  let currentId: string;
  let replacementId: string;
  const owner = "d02-owner";
  const context = createManifestReadContext({ purpose: "internal_boundary", implementation: "d02-read-only", version: "1" },
    new Date("2024-01-01T00:00:00Z"));
  const component = (profile = "d02-v1") => ({
    componentTypeId: "d02-type", componentProfileId: profile, slotKey: "test-slot",
    source: "TEST_FIXTURE", fitmentStatus: "UNCONFIRMED", fitmentProvenance: "OWNER_REPORTED",
  });
  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    const { default: app } = await import("../app");
    server = createServer(app).listen(0);
    await new Promise<void>((done) => server.once("listening", done));
    const port = (server.address() as { port: number }).port;
    call = async (path, body, user = owner) => {
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method: "POST", headers: { ...fixture.auth(user), "content-type": "application/json" }, body: JSON.stringify(body),
      });
      return { status: response.status, body: await response.json() };
    };
    for (const user of [owner, "d02-other"]) expect((await call("/account/bootstrap", { email: `${user}@example.test` }, user)).status).toBe(200);
    expect((await call("/motorcycles", catalogMotorcycle({ id: "d02-bike-a" }))).status).toBe(201);
    expect((await call("/motorcycles", catalogMotorcycle({ id: "d02-bike-b", configurationId: "test-catalog-honda-cb-2024", modelYear: 2024 }))).status).toBe(201);
    await sql("insert into component_types(id,type_key,display_name) values ('d02-type','d02.test','Test-only')");
    // Reuse existing schemaVersion:1 without adding D02 overlay fields or numerical truth.
    await sql(`insert into component_profiles(id,component_type_id,profile_key,version_number,profile_data)
      values ('d02-v1','d02-type','d02.test',1,'{"schemaVersion":1,"parameters":[]}'::jsonb)`);
    await sql(`insert into configuration_component_profiles(id,configuration_id,component_type_id,component_profile_id,slot_key,assignment_source)
      values ('d02-assignment','test-catalog-honda-cb-2020','d02-type','d02-v1','test-slot','TEST_FIXTURE')`);
    const created = await call("/motorcycles/d02-bike-a/components", { operationId: "d02-create", component: component() });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    currentId = created.body.id;
    expect((await call(`/motorcycles/d02-bike-a/components/${currentId}/activate`, { operationId: "d02-activate" })).status).toBe(200);
  }, 120000);
  afterAll(async () => {
    if (server?.listening) await new Promise<void>((done) => server.close(() => done()));
    await fixture?.destroy();
  });
  it("explicitly rejects 126 true/false/null forgeries across create/activate/remove/replace and nested component envelopes", async () => {
    let count = 0;
    const before = await sql("select id,state,revision from motorcycle_components where motorcycle_id='d02-bike-a' order by id");
    const receiptBefore = await sql("select count(*)::int as n from sync_operations");
    for (const key of ["verified", "authoritative", "manufacturer_verified", "measurement_authority", "exact_fitment", "installed", "authenticated"]) {
      for (const value of [true, false, null]) {
        for (const action of ["create", "activate", "remove", "replace"]) {
          const path = action === "create" ? "/motorcycles/d02-bike-a/components"
            : `/motorcycles/d02-bike-a/components/${currentId}/${action}`;
          const body = { operationId: `d02-forgery-${count++}`, ...(action === "create" || action === "replace" ? { component: component() } : {}), [key]: value };
          const result = await call(path, body);
          expect([400, 403], `${action}/${key}/${value}:${JSON.stringify(result.body)}`).toContain(result.status);
          expect(result.body.code).toBeTruthy();
          if (action === "create" || action === "replace") {
            const nested = await call(path, { operationId: `d02-forgery-${count++}`, component: { ...component(), [key]: value } });
            expect([400, 403]).toContain(nested.status); expect(nested.body.code).toBeTruthy();
          }
        }
      }
    }
    expect(count).toBe(126);
    expect(await sql("select id,state,revision from motorcycle_components where motorcycle_id='d02-bike-a' order by id")).toEqual(before);
    expect(await sql("select count(*)::int as n from sync_operations")).toEqual(receiptBefore);
  });
  it("uses saved configuration and ID/version, abstains for missing semantics/revision/fitment, rejects foreign owner and A/B profile mixing", async () => {
    const { db } = await import("@workspace/db");
    const projected = await loadComponentProfileProjection(db, owner, "d02-bike-a", context);
    expect(projected).toMatchObject({
      configurationId: { state: "present", value: "test-catalog-honda-cb-2020" },
      configurationRevision: { state: "unavailable", reason: "not_recorded" },
      decision: "ABSTAIN", physicalValue: null,
    });
    expect(projected!.components[0]).toMatchObject({
      savedProfileId: { state: "present", value: "d02-v1" }, savedProfileVersion: { state: "present", value: "1" },
      installation: "CLAIM_ONLY", verifiedInstallation: false, profile: { state: "UNAVAILABLE" }, decision: "ABSTAIN",
    });
    expect(projected!.components[0].reasons).toEqual(expect.arrayContaining(["CONFIGURATION_REVISION_UNAVAILABLE", "FITMENT_NOT_ESTABLISHED"]));
    expect(await loadComponentProfileProjection(db, "d02-other", "d02-bike-a", context)).toBeNull();
    const mixed = await call("/motorcycles/d02-bike-b/components", { operationId: "d02-mix", component: component() });
    expect(mixed).toMatchObject({ status: 400, body: { code: "PROFILE_NOT_ASSIGNED" } });
    const empty = await loadComponentProfileProjection(db, owner, "d02-bike-b", context);
    expect(empty).toMatchObject({ components: [], decision: "ABSTAIN", physicalValue: null });
  });
  it("replaces active v1 after assignment advances to v2, preserving historical pins and append-only history", async () => {
    const { db } = await import("@workspace/db");
    const initial = await loadComponentProfileProjection(db, owner, "d02-bike-a", context);
    const history = await sql("select * from component_transitions where component_instance_id=$1 order by sequence_number", [currentId]);
    await sql(`insert into component_profiles(id,component_type_id,profile_key,version_number,profile_data)
      values ('d02-v2','d02-type','d02.test',2,'{"schemaVersion":1,"parameters":[]}'::jsonb)`);
    await sql("update configuration_component_profiles set component_profile_id='d02-v2' where id='d02-assignment'");
    expect(await loadComponentProfileProjection(db, owner, "d02-bike-a", context)).toEqual(initial);
    await expect(sql("update component_profiles set version_number=3 where id='d02-v1'")).rejects.toThrow();
    const command = { operationId: "d02-replace", component: component("d02-v2") };
    // Upgrade regression in this disposable database only: reproduce the exact
    // pre-0062 function against existing v1 rows, then apply the actual new SQL.
    const oldSource = readFileSync(new URL("../../../../lib/db/migrations/0058_component_lifecycle_hardening.sql", import.meta.url), "utf8");
    const oldFunction = oldSource.match(/CREATE OR REPLACE FUNCTION "rahal_validate_component_scope"\(\)[\s\S]*?\$\$;/);
    expect(oldFunction).not.toBeNull();
    const fix = readFileSync(new URL("../../../../lib/db/migrations/0062_component_historical_profile_lifecycle.sql", import.meta.url), "utf8");
    const beforeUpgrade = await sql("select * from motorcycle_components where motorcycle_id='d02-bike-a' order by id");
    await sql(oldFunction![0]);
    try {
      expect(await call(`/motorcycles/d02-bike-a/components/${currentId}/replace`, command))
        .toMatchObject({ status: 503, body: { code: "COMPONENTS_UNAVAILABLE" } });
      expect(await sql("select * from motorcycle_components where motorcycle_id='d02-bike-a' order by id")).toEqual(beforeUpgrade);
      expect(await sql("select * from component_transitions where component_instance_id=$1 order by sequence_number", [currentId])).toEqual(history);
      expect(await sql("select operation_id from sync_operations where owner_id=$1 and operation_id='d02-replace'", [owner])).toEqual([]);
    } finally { await sql(fix); }
    expect(await sql("select * from motorcycle_components where motorcycle_id='d02-bike-a' order by id")).toEqual(beforeUpgrade);
    expect(await sql("select * from component_transitions where component_instance_id=$1 order by sequence_number", [currentId])).toEqual(history);
    const replaced = await call(`/motorcycles/d02-bike-a/components/${currentId}/replace`, command);
    expect(replaced.status, JSON.stringify(replaced.body)).toBe(200);
    replacementId = replaced.body.component.id;
    expect(replaced.body).toMatchObject({
      removedComponent: { id: currentId, component_profile_id: "d02-v1", profile_version_snapshot: 1, state: "REMOVED" },
      component: { component_profile_id: "d02-v2", profile_version_snapshot: 2, state: "CURRENT" },
    });
    expect((await call(`/motorcycles/d02-bike-a/components/${currentId}/replace`, command)).status).toBe(200);
    expect(await sql("select * from component_transitions where component_instance_id=$1 and sequence_number <= 2 order by sequence_number", [currentId])).toEqual(history);
    expect((await sql("select operation,after_values from component_transitions where component_instance_id=$1 order by sequence_number", [currentId]))[2])
      .toMatchObject({ operation: "REPLACE", after_values: { componentProfileId: "d02-v1", profileVersionSnapshot: 1 } });
    const current = await loadComponentProfileProjection(db, owner, "d02-bike-a", context);
    expect(current!.components.find((c) => c.instanceId === currentId)).toMatchObject({
      savedProfileId: { state: "present", value: "d02-v1" }, savedProfileVersion: { state: "present", value: "1" },
      lifecycleState: { state: "present", value: "REMOVED" }, installation: "NOT_CURRENT",
    });
    expect(current!.components.find((c) => c.instanceId === replacementId)).toMatchObject({
      savedProfileId: { state: "present", value: "d02-v2" }, savedProfileVersion: { state: "present", value: "2" },
      lifecycleState: { state: "present", value: "CURRENT" }, verifiedInstallation: false,
    });
  });
  it("rejects stale replacement/new profile admission, unauthorized rebinding and direct pin/history writes without receipts or partial rows", async () => {
    const { db } = await import("@workspace/db");
    const before = await loadComponentProfileProjection(db, owner, "d02-bike-a", context);
    const rows = await sql("select * from motorcycle_components where motorcycle_id='d02-bike-a' order by id");
    const history = await sql("select * from component_transitions where motorcycle_id='d02-bike-a' order by id");
    for (const [path, command] of [
      ["/motorcycles/d02-bike-a/components", { operationId: "d02-stale-create", component: component("d02-v1") }],
      [`/motorcycles/d02-bike-a/components/${replacementId}/replace`, { operationId: "d02-stale-replace", component: component("d02-v1") }],
      [`/motorcycles/d02-bike-a/components/${replacementId}/remove`, { operationId: "d02-rebind", componentProfileId: "d02-v1" }],
    ] as const) expect((await call(path, command)).status).toBe(400);
    expect((await call(`/motorcycles/d02-bike-a/components/${replacementId}/remove`, { operationId: "d02-foreign-remove" }, "d02-other")).status).toBe(404);
    for (const update of [
      "component_profile_id='d02-v1',profile_version_snapshot=1", "component_profile_id=null,profile_version_snapshot=null",
      "profile_version_snapshot=1", "configuration_id='test-catalog-honda-cb-2024'",
      "component_type_id='other-type'", "slot_key='other-slot'", "state=state",
    ]) await expect(sql(`update motorcycle_components set ${update} where id=$1`, [replacementId])).rejects.toThrow();
    for (const [identity, expected] of [
      [{ component_profile_id: "d02-v1", profile_version_snapshot: 1 }, "Component override layers violate exact assignment or profile policy"],
      [{ component_profile_id: "d02-v2", profile_version_snapshot: 1 }, "Component profile version snapshot mismatch"],
    ] as const) {
      await expect(sql(`insert into motorcycle_components
        select (jsonb_populate_record(null::motorcycle_components, to_jsonb(c) || $2::jsonb)).*
        from motorcycle_components c where c.id=$1`, [replacementId, JSON.stringify({
        id: "d02-invalid-direct-admission", state: "STAGED", revision: 1,
        installed_at: null, installed_mileage: null, ...identity,
      })])).rejects.toThrow(expected);
    }
    await expect(sql("update component_profiles set profile_data='{\"schemaVersion\":1,\"parameters\":[]}'::jsonb where id='d02-v1'")).rejects.toThrow();
    await expect(sql("update component_transitions set after_values=after_values where component_instance_id=$1", [currentId])).rejects.toThrow();
    expect(await sql("select * from motorcycle_components where motorcycle_id='d02-bike-a' order by id")).toEqual(rows);
    expect(await sql("select * from component_transitions where motorcycle_id='d02-bike-a' order by id")).toEqual(history);
    expect(await sql("select operation_id from sync_operations where owner_id=$1 and operation_id in ('d02-stale-create','d02-stale-replace','d02-rebind','d02-foreign-remove')", [owner])).toEqual([]);
    expect(await loadComponentProfileProjection(db, owner, "d02-bike-a", context)).toEqual(before);
  });
  it("removes an active historical v1 after its assignment advances while refusing newly staged v1 activation", async () => {
    for (const slot of ["removal-slot", "staged-slot"]) {
      await sql(`insert into configuration_component_profiles(id,configuration_id,component_type_id,component_profile_id,slot_key,assignment_source)
        values ($1,'test-catalog-honda-cb-2020','d02-type','d02-v1',$2,'TEST_FIXTURE')`, [`d02-${slot}`, slot]);
      const created = await call("/motorcycles/d02-bike-a/components", {
        operationId: `d02-${slot}-create`, component: { ...component(), slotKey: slot },
      });
      expect(created.status).toBe(201);
      const id = created.body.id;
      if (slot === "removal-slot") {
        expect((await call(`/motorcycles/d02-bike-a/components/${id}/activate`, { operationId: "d02-removal-activate" })).status).toBe(200);
      }
      const initialHistory = await sql("select * from component_transitions where component_instance_id=$1 order by sequence_number", [id]);
      await sql("update configuration_component_profiles set component_profile_id='d02-v2' where id=$1", [`d02-${slot}`]);
      const action = slot === "removal-slot" ? "remove" : "activate";
      const result = await call(`/motorcycles/d02-bike-a/components/${id}/${action}`, { operationId: `d02-${slot}-after` });
      if (slot === "removal-slot") {
        expect(result.status, JSON.stringify(result.body)).toBe(200);
        expect(await sql("select component_profile_id,profile_version_snapshot,state from motorcycle_components where id=$1", [id]))
          .toEqual([{ component_profile_id: "d02-v1", profile_version_snapshot: 1, state: "REMOVED" }]);
        expect(await sql("select * from component_transitions where component_instance_id=$1 and sequence_number<=2 order by sequence_number", [id])).toEqual(initialHistory);
      } else {
        // Current-assignment admission is still enforced inside the DB transaction;
        // existing route maps this native constraint error to its generic 503.
        expect(result).toMatchObject({ status: 503, body: { code: "COMPONENTS_UNAVAILABLE" } });
        expect(await sql("select component_profile_id,profile_version_snapshot,state from motorcycle_components where id=$1", [id]))
          .toEqual([{ component_profile_id: "d02-v1", profile_version_snapshot: 1, state: "STAGED" }]);
        expect(await sql("select * from component_transitions where component_instance_id=$1 order by sequence_number", [id])).toEqual(initialHistory);
        expect(await sql("select operation_id from sync_operations where owner_id=$1 and operation_id=$2", [owner, `d02-${slot}-after`])).toEqual([]);
      }
    }
  });
});