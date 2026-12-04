import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import {
  ActivateMotorcycleComponentResponse,
  CreateMotorcycleComponentBody,
  CreateMotorcycleComponentResponse,
  GetMotorcycleComponentResponse,
  ListMotorcycleComponentsResponse,
  ReplaceMotorcycleComponentBody,
  ReplaceMotorcycleComponentResponse,
} from "@workspace/api-zod";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";

type Result = { status: number; body: any };
function matchesContract(schema: { safeParse: (value: unknown) => any }, value: unknown) {
  const result = schema.safeParse(value);
  expect(result.success, result.success ? "" : JSON.stringify(result.error.issues)).toBe(true);
  // Parsing must preserve response-only values, not merely accept/strip them.
  if (result.success && value && typeof value === "object" && "measurementAdjudication" in value) {
    expect(result.data.measurementAdjudication).toEqual(value.measurementAdjudication);
  }
  const projections = (item: any): any[] => !item || typeof item !== "object" ? []
    : [...(item.healthEligibility ? [item.healthEligibility] : []),
      ...Object.entries(item).filter(([key]) => key !== "healthEligibility").flatMap(([, child]) => projections(child))];
  if (result.success) {
    expect(projections(result.data)).toEqual(projections(value));
    for (const projection of projections(value)) expect(projection.decision).toBe("undecided");
  }
}

const componentFields = [
  "id", "motorcycle_id", "configuration_id",
  "component_type_id", "component_profile_id", "profile_version_snapshot", "slot_key",
  "state", "fitment_status", "provenance", "source", "is_oem", "brand", "part_number",
  "maintenance_record_id", "parameter_override", "assignment_parameter_override", "serial_number",
  "installed_at", "installed_mileage", "removed_at", "removed_mileage", "revision", "created_at",
];

describe("motorcycle component response contracts", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, body?: unknown, user?: string) => Promise<Result>;
  let bikeId: string;
  const owner = "component-contract-owner";
  const recipient = "component-contract-recipient";

  beforeAll(async () => {
    fixture = await createPhase1Database();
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

    for (const user of [owner, recipient]) {
      const result = await call("POST", "/account/bootstrap", { email: `${user}@component-contract.test` }, user);
      expect(result.status, JSON.stringify(result.body)).toBe(200);
    }
    const createdBike = await call(
      "POST",
      "/motorcycles",
      catalogMotorcycle({
        id: "component-response-contract-bike",
        configurationId: "test-catalog-honda-cb-2020",
        modelYear: 2020,
      }),
    );
    expect(createdBike.status, JSON.stringify(createdBike.body)).toBe(201);
    bikeId = createdBike.body.id;

    const { pool } = await import("@workspace/db");
    await pool.query(`
      insert into component_types (id,type_key,display_name)
      values ('component-contract-type','contract.filter','Contract filter')
      on conflict (id) do nothing
    `);
    await pool.query(`
      insert into component_profiles (id,component_type_id,profile_key,version_number,profile_data)
      values ('component-contract-profile','component-contract-type','contract.filter.standard',1,
         '{"schemaVersion":1,"parameters":[{"key":"grade","unit":"grade","input":{"type":"string","required":true},"baseline":"A","evidenceRequirements":[],"uncertainty":{"kind":"unknown"},"sourceRefs":[],"overridePolicy":{"allowed":true,"maxOverrides":2,"reasonRequired":true}}]}')
      on conflict (id) do nothing
    `);
    await pool.query(`
      insert into configuration_component_profiles
         (id,configuration_id,component_type_id,component_profile_id,slot_key,assignment_source,parameter_override,parameter_override_reason)
      values ('component-contract-assignment','test-catalog-honda-cb-2020','component-contract-type',
         'component-contract-profile','contract-slot','TEST_FIXTURE','{"grade":"A"}','Catalog fixture reason')
      on conflict (id) do nothing
    `);
    await pool.query(`
      insert into motorcycle_evidence (id,motorcycle_id,owner_id,created_by,evidence_type,source,confidence)
      values ('component-contract-evidence',$1,$2,$2,'DOCUMENT_PROVIDED','Owner packaging photo','HIGH')
    `, [bikeId, owner]);
  }, 120_000);

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  it("rejects owner truth upgrades across garage, component and sync without writes", async () => {
    for (const [method, path, body] of [
      ["POST", "/motorcycles", catalogMotorcycle({ id: "forbidden-truth-bike", verified: true })],
      ["PATCH", `/motorcycles/${bikeId}`, { expectedRevision: 1, verificationAuthority: "workshop" }],
      ["POST", `/motorcycles/${bikeId}/parts`, { name: "Claim", configurationTruth: { basis: "verified" } }],
      ["POST", "/motorcycles", catalogMotorcycle({ id: "forbidden-service-bike", initialService: { provenance: "DOCUMENT_VERIFIED" } })],
      ["POST", `/motorcycles/${bikeId}/components`, { operationId: "forbidden-component", component: { componentTypeId: "component-contract-type", source: "Owner", verificationAuthority: "manufacturer" } }],
      ["POST", "/sync/mutate", { operationId: "forbidden-sync", entityId: bikeId, entityType: "motorcycle", clearEpoch: 0, data: { verificationStatus: "verified" } }],
      ["POST", "/sync/mutate", { operationId: "forbidden-sync-part", entityId: "forbidden-part", motorcycleId: bikeId, entityType: "part", clearEpoch: 0, data: { configurationTruth: { basis: "verified" } } }],
    ] as const) {
      const response = await call(method, path, body);
      expect(response.status, JSON.stringify(response.body)).toBe(403);
      expect(response.body.code).toBe("CONFIGURATION_TRUTH_FORBIDDEN");
    }
    const { pool } = await import("@workspace/db");
    expect((await pool.query("select id from motorcycles where id like 'forbidden-%'")).rows).toEqual([]);
    expect((await pool.query("select operation_id from sync_operations where operation_id like 'forbidden-%'")).rows).toEqual([]);
    expect((await call("GET", `/motorcycles/${bikeId}`, undefined, recipient)).status).toBe(404);
  });

  it("projects catalog selection consistently without changing stored identity or sync payloads", async () => {
    const bike = await call("GET", `/motorcycles/${bikeId}`);
    expect(bike.body.configurationTruth).toMatchObject({
      basis: "catalog_selected", configurationId: "test-catalog-honda-cb-2020",
      verification: { status: "unverified", authority: null }, installation: "not_applicable",
    });
    const list = await call("GET", "/motorcycles");
    expect(list.body.find((row: any) => row.id === bikeId).configurationTruth).toEqual(bike.body.configurationTruth);
    const sync = await call("GET", "/sync/pull");
    expect(sync.status).toBe(200);
    expect(sync.body.changes.find((row: any) => row.entityId === bikeId).payload.configurationTruth).toEqual(bike.body.configurationTruth);
    const changed = await call("POST", "/sync/mutate", {
      operationId: "truth-owner-profile", entityId: bikeId, entityType: "motorcycle", operation: "upsert",
      clearEpoch: 0, expectedRevision: bike.body.revision, data: { nickname: "Owner nickname" },
    });
    expect(changed.status, JSON.stringify(changed.body)).toBe(200);
    expect(changed.body.entity.configurationTruth).toEqual(bike.body.configurationTruth);
    expect(changed.body.entity.currentMileage).toBe(bike.body.currentMileage);
    const { pool } = await import("@workspace/db");
    const stored = (await pool.query("select payload from sync_entities where entity_id=$1 and entity_type='motorcycle'", [bikeId])).rows[0];
    expect(stored.payload).not.toHaveProperty("configurationTruth");
    expect(stored.payload).not.toHaveProperty("evidenceAuthority");
    const ownerService = await call("POST", "/sync/mutate", {
      operationId: "truth-owner-service", entityId: "truth-owner-service", entityType: "maintenance-record",
      motorcycleId: bikeId, clearEpoch: 0, data: {
        completedMileage: 0, completedAt: "2024-01-01T00:00:00.000Z", verification: "owner_recorded",
      },
    });
    expect(ownerService.status, JSON.stringify(ownerService.body)).toBe(200);
    expect(ownerService.body.entity.verification).toBe("owner_recorded");
    expect(ownerService.body.entity.evidenceAuthority).toMatchObject({
      legacyLabels: { verification: "owner_recorded" },
      verification: { status: "unverified" }, authority: { status: "not_established", verifier: null },
    });
    const storedService = (await pool.query("select payload from sync_entities where entity_id=$1 and entity_type='maintenance-record'", ["truth-owner-service"])).rows[0];
    expect(storedService.payload).not.toHaveProperty("evidenceAuthority");
    const servicePull = await call("GET", "/sync/pull");
    expect(servicePull.body.changes.find((row: any) => row.entityId === "truth-owner-service").payload.evidenceAuthority)
      .toEqual(ownerService.body.entity.evidenceAuthority);
    for (const entityType of ["maintenance-record", "document"]) {
      const denied = await call("POST", "/sync/mutate", {
        operationId: `forbidden-evidence-${entityType}`, entityId: `forbidden-evidence-${entityType}`,
        entityType, motorcycleId: bikeId, clearEpoch: 0, data: { authority: "commercial partner" },
      });
      expect(denied).toMatchObject({ status: 403, body: { code: "EVIDENCE_AUTHORITY_FORBIDDEN" } });
    }
    expect((await call("GET", `/motorcycles/${bikeId}`)).body.configurationTruth).toEqual(bike.body.configurationTruth);
  });

  it("matches normal, mutation, detail, and post-transfer response projections", async () => {
    const catalog = await call("GET", `/motorcycles/${bikeId}/components/catalog`);
    expect(catalog.status).toBe(200);
    expect(catalog.body.configurationTruth).toMatchObject({
      basis: "catalog_selected", installation: "not_applicable", verification: { status: "unverified" },
    });
    expect(catalog.body.assignments[0]).toHaveProperty("parameter_override_reason");
    expect(catalog.body.assignments[0].parameter_override_reason === null ||
      typeof catalog.body.assignments[0].parameter_override_reason === "string").toBe(true);
    matchesContract(CreateMotorcycleComponentBody, {
      operationId: "contract-validate-supported-input",
      component: {
        componentTypeId: "component-contract-type",
        source: "Owner supplied",
        parameterOverrideReason: "Instance-specific reason",
      },
    });
    matchesContract(ReplaceMotorcycleComponentBody, {
      operationId: "contract-validate-revision",
      expectedRevision: 2,
      component: { componentTypeId: "component-contract-type", source: "Owner supplied" },
    });

    const created = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "component-contract-create",
      component: {
        componentTypeId: "component-contract-type",
        componentProfileId: "component-contract-profile",
        slotKey: "contract-slot",
        oemClassification: "UNKNOWN",
        fitmentStatus: "UNCONFIRMED",
        fitmentProvenance: "OWNER_REPORTED",
        source: "Owner supplied",
        parameterOverrides: { grade: "B" },
        parameterOverrideReason: "Verified against packaging",
        evidenceIds: ["component-contract-evidence"],
      },
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body.configurationTruth).toMatchObject({
      basis: "owner_claimed", installation: "staged", provenance: { recordedValue: "OWNER_REPORTED" },
      verification: { status: "unverified", authority: null },
    });
    matchesContract(CreateMotorcycleComponentResponse, created.body);
    expect(created.body).toMatchObject({
      idempotent: false,
      is_oem: null,
      parameter_override: { grade: "B" },
      parameter_override_reason: "Verified against packaging",
      assignment_parameter_override: { grade: "A" },
    });
    expect(created.body.assignment_parameter_override_reason === null ||
      typeof created.body.assignment_parameter_override_reason === "string").toBe(true);
    expect(created.body).toHaveProperty("parameter_override_reason", "Verified against packaging");
    expect(created.body).toHaveProperty("owner_id");
    expect(created.body).toHaveProperty("ownership_epoch");
    for (const key of componentFields) expect(created.body).toHaveProperty(key);

    const listed = await call("GET", `/motorcycles/${bikeId}/components`);
    expect(listed.status).toBe(200);
    matchesContract(ListMotorcycleComponentsResponse, listed.body);
    expect(listed.body.components).toHaveLength(1);
    expect(listed.body.components[0]).toMatchObject({
      id: created.body.id,
      is_oem: null,
      assignment_parameter_override: { grade: "A" },
    });
    for (const key of componentFields) expect(listed.body.components[0]).toHaveProperty(key);

    const activated = await call("POST", `/motorcycles/${bikeId}/components/${created.body.id}/activate`, {
      operationId: "component-contract-activate",
      expectedRevision: 1,
      effectiveAt: "2024-08-01T00:00:00.000Z",
      mileage: 0,
    });
    expect(activated.status, JSON.stringify(activated.body)).toBe(200);
    matchesContract(ActivateMotorcycleComponentResponse, activated.body);
    expect(activated.body).toMatchObject({ id: created.body.id, state: "CURRENT", revision: 2, idempotent: false });
    expect(activated.body.configurationTruth).toMatchObject({ installation: "installed", verification: { status: "unverified" } });
    const replay = await call("POST", `/motorcycles/${bikeId}/components/${created.body.id}/activate`, {
      operationId: "component-contract-activate", expectedRevision: 1,
      effectiveAt: "2024-08-01T00:00:00.000Z", mileage: 0,
    });
    expect(replay.status).toBe(200);
    expect(replay.body.idempotent).toBe(true);
    expect(replay.body.configurationTruth).toEqual(activated.body.configurationTruth);
    for (const key of componentFields) expect(activated.body).toHaveProperty(key);

    const detail = await call("GET", `/motorcycles/${bikeId}/components/${created.body.id}`);
    expect(detail.status).toBe(200);
    matchesContract(GetMotorcycleComponentResponse, detail.body);
    const parsedDetail = GetMotorcycleComponentResponse.parse(detail.body);
    expect(detail.body.odometerAuthority).toMatchObject({ semantic: "reported_mileage", verification: "unverified" });
    expect(detail.body.evidenceLinks).toHaveLength(1);
    expect(parsedDetail.odometerAuthority).toEqual(detail.body.odometerAuthority);
    expect(parsedDetail.evidenceLinks).toEqual(detail.body.evidenceLinks);
    expect(detail.body).toMatchObject({ id: created.body.id, state: "CURRENT" });
    expect(detail.body).toHaveProperty("assignment_parameter_override", { grade: "A" });
    expect(detail.body).not.toHaveProperty("owner_id");
    expect(detail.body).not.toHaveProperty("ownership_epoch");
    expect(detail.body).not.toHaveProperty("parameter_override_reason");
    expect(detail.body).not.toHaveProperty("assignment_parameter_override_reason");
    expect(detail.body.transitions.length).toBeGreaterThan(0);
    for (const transition of detail.body.transitions) {
      expect(transition).toHaveProperty("stateKey");
      expect(transition).toHaveProperty("sequenceNumber");
      expect(transition).toHaveProperty("beforeState");
      expect(transition).toHaveProperty("afterState");
      for (const privateKey of ["owner_id", "ownership_epoch", "operation_id", "operation_hash", "evidence_ids", "details", "actor_id"]) {
        expect(transition).not.toHaveProperty(privateKey);
      }
    }

    const replacement = await call("POST", `/motorcycles/${bikeId}/components/${created.body.id}/replace`, {
      operationId: "component-contract-replace",
      expectedRevision: 2,
      effectiveAt: "2024-09-01T00:00:00.000Z",
      mileage: 0,
      component: {
        componentTypeId: "component-contract-type",
        componentProfileId: "component-contract-profile",
        slotKey: "contract-slot",
        oemClassification: "UNKNOWN",
        fitmentStatus: "UNCONFIRMED",
        fitmentProvenance: "OWNER_REPORTED",
        source: "Owner supplied replacement",
      },
    });
    expect(replacement.status, JSON.stringify(replacement.body)).toBe(200);
    expect(replacement.body.removedComponent.configurationTruth.installation).toBe("removed");
    expect(replacement.body.component.configurationTruth).toMatchObject({ installation: "installed", verification: { status: "unverified" } });
    matchesContract(ReplaceMotorcycleComponentResponse, replacement.body);
    expect(replacement.body).toMatchObject({
      idempotent: false,
      removedComponent: { id: created.body.id, state: "REMOVED" },
      component: { state: "CURRENT", is_oem: null, assignment_parameter_override: { grade: "A" } },
    });
    for (const key of componentFields) expect(replacement.body.removedComponent).toHaveProperty(key);
    for (const key of componentFields) expect(replacement.body.component).toHaveProperty(key);
    const currentComponentId = replacement.body.component.id;

    const credential = await call("POST", `/motorcycles/${bikeId}/transfer-credentials`, {
      operationId: "component-contract-transfer-issue",
      expiresInMinutes: 30,
    });
    expect(credential.status, JSON.stringify(credential.body)).toBe(201);
    const transferred = await call("POST", `/ownership/transfers/${credential.body.credentialId}/confirm`, {
      credential: credential.body.credential,
      operationId: "component-contract-transfer-confirm",
    }, recipient);
    expect(transferred.status, JSON.stringify(transferred.body)).toBe(200);

    expect((await call("GET", `/motorcycles/${bikeId}/components`, undefined, owner)).status).toBe(404);
    const recipientList = await call("GET", `/motorcycles/${bikeId}/components`, undefined, recipient);
    expect(recipientList.status).toBe(200);
    matchesContract(ListMotorcycleComponentsResponse, recipientList.body);
    const transferredComponent = recipientList.body.components.find((item: any) => item.id === currentComponentId);
    expect(transferredComponent).toBeDefined();
    expect(transferredComponent.configurationTruth).toEqual(replacement.body.component.configurationTruth);
    expect(JSON.stringify(transferredComponent.configurationTruth)).not.toContain(owner);
    for (const key of componentFields) expect(transferredComponent).toHaveProperty(key);
    expect(transferredComponent.owner_id == null || transferredComponent.owner_id !== owner).toBe(true);
    expect(transferredComponent).toMatchObject({
      state: "CURRENT",
      is_oem: null,
      assignment_parameter_override: { grade: "A" },
    });

    const recipientDetail = await call("GET", `/motorcycles/${bikeId}/components/${currentComponentId}`, undefined, recipient);
    expect(recipientDetail.status).toBe(200);
    matchesContract(GetMotorcycleComponentResponse, recipientDetail.body);
    const parsedRecipientDetail = GetMotorcycleComponentResponse.parse(recipientDetail.body);
    expect(parsedRecipientDetail.odometerAuthority).toEqual(recipientDetail.body.odometerAuthority);
    expect(parsedRecipientDetail.measurementAdjudication).toEqual(recipientDetail.body.measurementAdjudication);
    expect(JSON.stringify(parsedRecipientDetail.measurementAdjudication)).not.toMatch(/component-contract-owner|component-contract-recipient|evidenceId|ownership_epoch/);
    expect(parsedRecipientDetail.evidenceLinks).toEqual(recipientDetail.body.evidenceLinks);
    expect(parsedRecipientDetail.evidenceLinks).toEqual([]);
    expect(recipientDetail.body).not.toHaveProperty("owner_id");
    expect(recipientDetail.body).not.toHaveProperty("ownership_epoch");
    expect(recipientDetail.body).not.toHaveProperty("parameter_override_reason");
    expect(recipientDetail.body).not.toHaveProperty("assignment_parameter_override_reason");
    expect(recipientDetail.body).toHaveProperty("assignment_parameter_override", { grade: "A" });
    for (const transition of recipientDetail.body.transitions) {
      expect(transition).not.toHaveProperty("ownerId");
      expect(transition).not.toHaveProperty("ownershipEpoch");
      expect(transition).not.toHaveProperty("operationId");
      expect(transition).not.toHaveProperty("operationHash");
      expect(transition).not.toHaveProperty("evidenceIds");
      expect(transition).not.toHaveProperty("details");
      expect(transition).not.toHaveProperty("actorId");
    }

    const unknownFitmentProvenance = await call("POST", `/motorcycles/${bikeId}/components`, {
      operationId: "component-contract-unknown-provenance",
      component: {
        componentTypeId: "component-contract-type",
        slotKey: "unprofiled-spare",
        source: "Owner supplied spare",
      },
    }, recipient);
    expect(unknownFitmentProvenance.status, JSON.stringify(unknownFitmentProvenance.body)).toBe(201);
    expect(unknownFitmentProvenance.body).toMatchObject({
      fitment_status: "UNCONFIRMED",
      provenance: "UNKNOWN",
      configurationTruth: { provenance: { recordedValue: "UNKNOWN" }, verification: { status: "unverified" } },
    });
    matchesContract(CreateMotorcycleComponentResponse, unknownFitmentProvenance.body);
    const spare = unknownFitmentProvenance.body.id;
    const spareActivated = await call("POST", `/motorcycles/${bikeId}/components/${spare}/activate`, {
      operationId: "truth-spare-activate", expectedRevision: 1, effectiveAt: "2024-10-01T00:00:00.000Z",
    }, recipient);
    expect(spareActivated.status).toBe(200);
    const spareRemoved = await call("POST", `/motorcycles/${bikeId}/components/${spare}/remove`, {
      operationId: "truth-spare-remove", expectedRevision: 2, effectiveAt: "2024-11-01T00:00:00.000Z",
    }, recipient);
    expect(spareRemoved.status).toBe(200);
    expect(spareRemoved.body.configurationTruth).toMatchObject({
      installation: "removed", verification: { status: "unverified" }, provenance: { recordedValue: "UNKNOWN" },
    });
  }, 120_000);
});