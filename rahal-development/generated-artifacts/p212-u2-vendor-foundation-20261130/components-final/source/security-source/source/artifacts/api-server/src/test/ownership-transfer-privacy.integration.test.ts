import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";

type Result = { status: number; body: any };

describe("ownership transfer component privacy", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, body?: unknown, user?: string) => Promise<Result>;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;
  const owner = "transfer-privacy-owner";
  const recipient = "transfer-privacy-recipient";
  const thirdParty = "transfer-privacy-third-party";
  let motorcycleId: string;
  let componentId: string;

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

    for (const user of [owner, recipient, thirdParty]) {
      const account = await call("POST", "/account/bootstrap", { email: `${user}@transfer-privacy.test` }, user);
      expect(account.status, JSON.stringify(account.body)).toBe(200);
    }
    const createdBike = await call("POST", "/motorcycles", catalogMotorcycle({ id: "transfer-privacy-bike" }));
    expect(createdBike.status, JSON.stringify(createdBike.body)).toBe(201);
    motorcycleId = createdBike.body.id;

    await sql(`
      insert into component_types (id,type_key,display_name)
      values ('transfer-privacy-type','privacy.test','Privacy test component')
      on conflict (id) do nothing
    `);
    await sql(`
      insert into component_profiles (id,component_type_id,profile_key,version_number,profile_data)
      values ('transfer-privacy-profile','transfer-privacy-type','privacy.test.standard',1,
        '{"schemaVersion":1,"parameters":[{"key":"grade","unit":"grade","input":{"type":"string","required":true},"baseline":"A","evidenceRequirements":[],"uncertainty":{"kind":"unknown"},"sourceRefs":[],"overridePolicy":{"allowed":true,"maxOverrides":2,"reasonRequired":true}},{"key":"torque","unit":"Nm","input":{"type":"number","required":true,"minimum":0,"maximum":100},"baseline":10,"evidenceRequirements":[],"uncertainty":{"kind":"unknown"},"sourceRefs":[],"overridePolicy":{"allowed":true,"maxOverrides":2,"reasonRequired":true}}]}')
      on conflict (id) do nothing
    `);
    await sql(`
      insert into configuration_component_profiles
        (id,configuration_id,component_type_id,component_profile_id,slot_key,assignment_source,parameter_override,parameter_override_reason)
      values ('transfer-privacy-assignment','test-catalog-honda-cb-2020','transfer-privacy-type',
        'transfer-privacy-profile','privacy-slot','TEST_FIXTURE','{}'::jsonb,'PRIVATE ASSIGNMENT OVERRIDE REASON')
      on conflict (id) do nothing
    `);
    const createdComponent = await call("POST", `/motorcycles/${motorcycleId}/components`, {
      operationId: "transfer-privacy-create",
      component: {
        componentTypeId: "transfer-privacy-type",
        componentProfileId: "transfer-privacy-profile",
        slotKey: "privacy-slot",
        brand: "Mechanical Brand",
        partNumber: "MECH-42",
        oemClassification: "AFTERMARKET",
        fitmentStatus: "CONFIRMED",
        fitmentProvenance: "OWNER_REPORTED",
        source: "PRIVATE SOURCE NOTE",
        serialNumber: "PRIVATE-SERIAL-42",
        parameterOverrides: { grade: "PRIVATE OVERRIDE VALUE", torque: 14 },
        parameterOverrideReason: "PRIVATE OVERRIDE REASON",
      },
    });
    expect(createdComponent.status, JSON.stringify(createdComponent.body)).toBe(201);
    componentId = createdComponent.body.id;
    const activated = await call("POST", `/motorcycles/${motorcycleId}/components/${componentId}/activate`, {
      operationId: "transfer-privacy-activate",
      effectiveAt: "2024-08-01T00:00:00.000Z",
      mileage: 0,
    });
    expect(activated.status, JSON.stringify(activated.body)).toBe(200);
  }, 120_000);

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  it("retains mechanical facts while excluding previous-owner private data from all recipient views", async () => {
    const ownerListBefore = await call("GET", `/motorcycles/${motorcycleId}/components`);
    expect(ownerListBefore.status).toBe(200);
    expect(ownerListBefore.body.components[0]).toMatchObject({
      brand: "Mechanical Brand",
      part_number: "MECH-42",
      serial_number: "PRIVATE-SERIAL-42",
      source: "PRIVATE SOURCE NOTE",
      parameter_override_reason: "PRIVATE OVERRIDE REASON",
      assignment_parameter_override_reason: "PRIVATE ASSIGNMENT OVERRIDE REASON",
      parameter_override: { grade: "PRIVATE OVERRIDE VALUE", torque: 14 },
    });

    const issued = await call("POST", `/motorcycles/${motorcycleId}/transfer-credentials`, {
      operationId: "transfer-privacy-issue",
      expiresInMinutes: 30,
    });
    expect(issued.status, JSON.stringify(issued.body)).toBe(201);
    const accepted = await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, {
      credential: issued.body.credential,
      operationId: "transfer-privacy-confirm",
    }, recipient);
    expect(accepted.status, JSON.stringify(accepted.body)).toBe(200);

    for (const user of [owner, thirdParty]) {
      expect((await call("GET", `/motorcycles/${motorcycleId}/components`, undefined, user)).status).toBe(404);
      expect((await call("GET", `/motorcycles/${motorcycleId}/components/${componentId}`, undefined, user)).status).toBe(404);
      expect((await call("GET", `/motorcycles/${motorcycleId}/history?eventType=COMPONENT`, undefined, user)).status).toBe(404);
    }

    const recipientList = await call("GET", `/motorcycles/${motorcycleId}/components`, undefined, recipient);
    expect(recipientList.status).toBe(200);
    expect(recipientList.body.components).toHaveLength(1);
    expect(recipientList.body.components[0]).toMatchObject({
      id: componentId,
      brand: "Mechanical Brand",
      part_number: "MECH-42",
      is_oem: false,
      fitment_status: "CONFIRMED",
      provenance: "OWNER_REPORTED",
      state: "CURRENT",
      installed_mileage: "0.0",
      parameter_override: { torque: 14 },
    });
    const serializedList = JSON.stringify(recipientList.body);
    for (const privateValue of [
      "PRIVATE-SERIAL-42", "PRIVATE SOURCE NOTE", "PRIVATE OVERRIDE REASON", "PRIVATE OVERRIDE VALUE",
      "PRIVATE ASSIGNMENT OVERRIDE REASON", owner,
    ]) {
      expect(serializedList).not.toContain(privateValue);
    }
    expect(recipientList.body.components[0].serial_number).toBeNull();
    expect(recipientList.body.components[0].source).toBe("WITHHELD_ON_OWNERSHIP_TRANSFER");
    expect(recipientList.body.components[0].parameter_override_reason).toBe("WITHHELD_ON_OWNERSHIP_TRANSFER");
    expect(recipientList.body.components[0].assignment_parameter_override_reason).toBe("WITHHELD_ON_OWNERSHIP_TRANSFER");

    const recipientDetail = await call("GET", `/motorcycles/${motorcycleId}/components/${componentId}`, undefined, recipient);
    expect(recipientDetail.status).toBe(200);
    expect(recipientDetail.body).toMatchObject({
      id: componentId,
      brand: "Mechanical Brand",
      part_number: "MECH-42",
      state: "CURRENT",
      installed_mileage: "0.0",
      parameter_override: { torque: 14 },
    });
    for (const privateValue of [
      "PRIVATE-SERIAL-42", "PRIVATE SOURCE NOTE", "PRIVATE OVERRIDE REASON", "PRIVATE OVERRIDE VALUE",
      "PRIVATE ASSIGNMENT OVERRIDE REASON", owner,
    ]) {
      expect(JSON.stringify(recipientDetail.body)).not.toContain(privateValue);
    }
    expect(recipientDetail.body.serial_number).toBeNull();
    expect(recipientDetail.body.source).toBe("WITHHELD_ON_OWNERSHIP_TRANSFER");
    expect(recipientDetail.body).not.toHaveProperty("parameter_override_reason");
    expect(recipientDetail.body).not.toHaveProperty("assignment_parameter_override_reason");
    expect(recipientDetail.body.transitions.map((row: any) => row.operation)).toEqual(["CREATE", "ACTIVATE"]);

    const history = await call("GET", `/motorcycles/${motorcycleId}/history?eventType=COMPONENT`, undefined, recipient);
    expect(history.status).toBe(200);
    const lifecycleEvent = history.body.events.find((event: any) => event.details.componentInstanceId === componentId);
    expect(lifecycleEvent).toBeTruthy();
    expect(lifecycleEvent.details).toMatchObject({
      brand: "Mechanical Brand",
      partNumber: "MECH-42",
      provenance: "OWNER_REPORTED",
    });
    for (const privateValue of [
      "PRIVATE-SERIAL-42", "PRIVATE SOURCE NOTE", "PRIVATE OVERRIDE REASON", "PRIVATE OVERRIDE VALUE",
      "PRIVATE ASSIGNMENT OVERRIDE REASON", owner,
    ]) {
      expect(JSON.stringify(history.body)).not.toContain(privateValue);
    }
    expect(history.body.events.some((event: any) => event.eventType === "COMPONENT")).toBe(true);

    // Keep the transition records and their mechanical snapshots available
    // internally for audit, while attribution and evidence links are erased.
    const auditRows = await sql(
      `select owner_id,actor_id,ownership_epoch,operation,before_values,after_values
       from component_transitions where component_instance_id=$1 order by sequence_number`,
      [componentId],
    );
    expect(auditRows.map((row: any) => row.operation)).toEqual(["CREATE", "ACTIVATE"]);
    expect(auditRows.every((row: any) => row.owner_id === null && row.actor_id === null && row.ownership_epoch === null)).toBe(true);
    expect(auditRows.some((row: any) => row.after_values.partNumber === "MECH-42")).toBe(true);
    expect(auditRows.every((row: any) => !JSON.stringify(row).includes("PRIVATE OVERRIDE VALUE"))).toBe(true);
    expect(auditRows.some((row: any) => row.after_values.parameterOverride?.torque === 14)).toBe(true);
    expect(auditRows.every((row: any) =>
      ["before_values", "after_values"].every((snapshot) =>
        !("ownerId" in row[snapshot]) && !("owner_id" in row[snapshot]) &&
        !("ownershipEpoch" in row[snapshot]) && !("ownership_epoch" in row[snapshot]) &&
        !("source" in row[snapshot]) && !("serialNumber" in row[snapshot]) &&
        !("serial_number" in row[snapshot]) && !("parameterOverrideReason" in row[snapshot]) &&
        !("parameter_override_reason" in row[snapshot]) &&
        !("assignmentParameterOverrideReason" in row[snapshot]) &&
        !("assignment_parameter_override_reason" in row[snapshot]),
      ),
    )).toBe(true);
    expect(auditRows.some((row: any) =>
      row.after_values.state === "CURRENT" && Number(row.after_values.installedMileage) === 0,
    )).toBe(true);
    expect((await sql("select count(*)::int as count from component_evidence_links where motorcycle_id=$1", [motorcycleId]))[0].count).toBe(0);
  });
});