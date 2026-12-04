import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";

type Result = { status: number; body: any };

describe("component layered override policy integration", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, body?: unknown) => Promise<Result>;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;
  let bikeId: string;
  const owner = "component-override-policy-owner";
  const componentTypeId = "component-override-policy-type";
  const oneProfileId = "component-override-policy-one-profile";
  const twoProfileId = "component-override-policy-two-profile";

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body) => {
      const headers: Record<string, string> = fixture.auth(owner);
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    };

    const account = await call("POST", "/account/bootstrap", { email: `${owner}@component-override.test` });
    expect(account.status, JSON.stringify(account.body)).toBe(200);
    const createdBike = await call(
      "POST",
      "/motorcycles",
      catalogMotorcycle({ id: "component-override-policy-bike", modelYear: 2020 }),
    );
    expect(createdBike.status, JSON.stringify(createdBike.body)).toBe(201);
    bikeId = createdBike.body.id;

    const parameters = (keys: Array<{ key: string; max: number; allowed?: boolean }>) =>
      keys.map(({ key, max, allowed = true }) => ({
        key,
        unit: "grade",
        input: { type: "string", required: true },
        baseline: "A",
        evidenceRequirements: [],
        uncertainty: { kind: "unknown" },
        sourceRefs: [],
        overridePolicy: { allowed, maxOverrides: max, reasonRequired: true },
      }));
    const profileData = (items: ReturnType<typeof parameters>) => ({
      schemaVersion: 1,
      parameters: items,
    });

    await sql(
      `insert into component_types (id,type_key,display_name)
       values ($1,'test.override.policy','Override policy test component')`,
      [componentTypeId],
    );
    await sql(
      `insert into component_profiles (id,component_type_id,profile_key,version_number,profile_data)
       values ($1,$3,'test.override.one',1,$4::jsonb),
              ($2,$3,'test.override.two',1,$5::jsonb)`,
      [
        oneProfileId,
        twoProfileId,
        componentTypeId,
        JSON.stringify(profileData(parameters([{ key: "grade", max: 1 }]))),
        JSON.stringify(profileData(parameters([
          { key: "first", max: 2 },
          { key: "second", max: 2 },
          { key: "shared", max: 2 },
          { key: "never", max: 0, allowed: false },
        ]))),
      ],
    );

    const assignments: Array<[string, string, string, Record<string, string>, string | null]> = [
      ["component-override-one-assignment", oneProfileId, "one-slot", {}, null],
      ["component-override-two-assignment", twoProfileId, "two-slot", {}, null],
      ["component-override-layer-assignment", twoProfileId, "layer-slot", { shared: "Assignment value" }, "Assignment-specific reason"],
    ];
    for (const [id, profileId, slotKey, overrides, reason] of assignments) {
      await sql(
        `insert into configuration_component_profiles
          (id,configuration_id,component_type_id,component_profile_id,slot_key,assignment_source,parameter_override,parameter_override_reason)
         values ($1,'test-catalog-honda-cb-2020',$2,$3,$4,'TEST_FIXTURE',$5::jsonb,$6)`,
        [id, componentTypeId, profileId, slotKey, JSON.stringify(overrides), reason],
      );
    }
  }, 120_000);

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  function profileComponent(profileId: string, slotKey: string, overrides: Record<string, unknown> = {}, reason?: string) {
    return {
      componentTypeId,
      componentProfileId: profileId,
      slotKey,
      oemClassification: "UNKNOWN",
      fitmentStatus: "UNCONFIRMED",
      fitmentProvenance: "OWNER_REPORTED",
      source: "Owner supplied",
      parameterOverrides: overrides,
      ...(reason === undefined ? {} : { parameterOverrideReason: reason }),
    };
  }

  async function validLayers(
    profileId: string,
    assignment: Record<string, unknown>,
    assignmentReason: string | null,
    instance: Record<string, unknown>,
    instanceReason: string | null,
  ): Promise<boolean> {
    const rows = await sql(
      `select rahal_component_layered_overrides_valid($1,$2::jsonb,$3,$4::jsonb,$5) as valid`,
      [profileId, JSON.stringify(assignment), assignmentReason, JSON.stringify(instance), instanceReason],
    );
    return rows[0].valid;
  }

  it("enforces zero, one, profile-specific maxima, invalid keys, and independent reasons", async () => {
    // Zero contributed entries is valid; one entry is valid at a one-entry cap.
    expect(await validLayers(oneProfileId, {}, null, {}, null)).toBe(true);
    expect(await validLayers(oneProfileId, {}, null, { grade: "B" }, "Instance reason")).toBe(true);

    // The two-entry profile accepts exactly two, but rejects max + 1. A
    // one-entry profile remains stricter even when the second key permits two.
    expect(await validLayers(twoProfileId, {}, null, { first: "B", second: "C" }, "Two-entry reason")).toBe(true);
    expect(await validLayers(twoProfileId, {}, null, { first: "B", second: "C", shared: "D" }, "Too many")).toBe(false);
    expect(await validLayers(oneProfileId, {}, null, { grade: "B", unrelated: "C" }, "Too many")).toBe(false);
    expect(await validLayers(twoProfileId, {}, null, { never: "B" }, "Disallowed key")).toBe(false);
    expect(await validLayers(twoProfileId, {}, null, { unknown: "B" }, "Unknown key")).toBe(false);

    // Required reasons apply independently to each layer; the instance reason
    // cannot satisfy an assignment override's missing reason or vice versa.
    expect(await validLayers(twoProfileId, { shared: "A" }, null, {}, null)).toBe(false);
    expect(await validLayers(twoProfileId, {}, null, { shared: "B" }, null)).toBe(false);
    expect(await validLayers(
      twoProfileId,
      { shared: "Assignment value" },
      "Assignment-specific reason",
      { shared: "Instance value" },
      "Instance-specific reason",
    )).toBe(true);
    expect(await validLayers(
      twoProfileId,
      { shared: "Assignment value" },
      "Assignment-specific reason",
      { first: "Instance value" },
      "Instance-specific reason",
    )).toBe(true);
    expect(await validLayers(
      twoProfileId,
      { shared: "Assignment value" },
      "Assignment-specific reason",
      { first: "Instance value", second: "Another instance value" },
      "Instance-specific reason",
    )).toBe(false);
    expect(await validLayers(
      twoProfileId,
      { shared: "Assignment value" },
      null,
      { shared: "Instance value" },
      "Instance-specific reason",
    )).toBe(false);
  });

  it("validates layered API writes and preserves distinct assignment and instance snapshots, reasons, and audit", async () => {
    const zero = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "override-policy-zero",
      component: profileComponent(twoProfileId, "two-slot"),
    });
    expect(zero.status, JSON.stringify(zero.body)).toBe(201);
    expect(zero.body).toMatchObject({
      parameter_override: {},
      assignment_parameter_override: {},
      parameter_override_reason: null,
      assignment_parameter_override_reason: null,
    });

    const one = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "override-policy-one",
      component: profileComponent(oneProfileId, "one-slot", { grade: "B" }, "One override reason"),
    });
    expect(one.status, JSON.stringify(one.body)).toBe(201);
    expect(one.body.parameter_override).toEqual({ grade: "B" });

    const atMaximum = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "override-policy-at-maximum",
      component: profileComponent(twoProfileId, "two-slot", { first: "B", second: "C" }, "At the limit"),
    });
    expect(atMaximum.status, JSON.stringify(atMaximum.body)).toBe(201);

    const tooMany = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "override-policy-over-maximum",
      component: profileComponent(twoProfileId, "two-slot", { first: "B", second: "C", shared: "D" }, "Over the limit"),
    });
    expect(tooMany.status).toBe(400);
    expect(tooMany.body.code).toBe("INVALID_PARAMETER_OVERRIDES");

    const invalidKey = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "override-policy-invalid-key",
      component: profileComponent(twoProfileId, "two-slot", { notInProfile: "B" }, "Invalid key"),
    });
    expect(invalidKey.status).toBe(400);
    expect(invalidKey.body.code).toBe("INVALID_PARAMETER_OVERRIDES");

    const missingInstanceReason = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "override-policy-instance-reason-required",
      component: profileComponent(twoProfileId, "two-slot", { first: "B" }),
    });
    expect(missingInstanceReason.status).toBe(400);
    expect(missingInstanceReason.body.code).toBe("INVALID_PARAMETER_OVERRIDES");

    const layered = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "override-policy-overlapping-layers",
      component: profileComponent(twoProfileId, "layer-slot", { shared: "Instance value" }, "Instance-specific reason"),
    });
    expect(layered.status, JSON.stringify(layered.body)).toBe(201);
    expect(layered.body).toMatchObject({
      parameter_override: { shared: "Instance value" },
      parameter_override_reason: "Instance-specific reason",
      assignment_parameter_override: { shared: "Assignment value" },
      assignment_parameter_override_reason: "Assignment-specific reason",
    });

    const snapshots = await sql(
      `select operation,before_values,after_values from component_transitions
       where component_instance_id=$1 order by sequence_number`,
      [layered.body.id],
    );
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0].operation).toBe("CREATE");
    expect(snapshots[0].after_values).toMatchObject({
      parameterOverride: { shared: "Instance value" },
      parameterOverrideReason: "Instance-specific reason",
      assignmentParameterOverride: { shared: "Assignment value" },
      assignmentParameterOverrideReason: "Assignment-specific reason",
    });

    const audits = await sql(
      `select action,entity_type,entity_id,after from audit_logs
       where motorcycle_id=$1 and entity_type='motorcycle_component' and entity_id=$2`,
      [bikeId, layered.body.id],
    );
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({
      action: "COMPONENT_STAGED",
      after: {
        parameter_override: { shared: "Instance value" },
        parameter_override_reason: "Instance-specific reason",
        assignment_parameter_override: { shared: "Assignment value" },
        assignment_parameter_override_reason: "Assignment-specific reason",
      },
    });
  });
});