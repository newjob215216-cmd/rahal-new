import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import { createManifestReadContext, loadCanonicalHealthInputManifest } from "../lib/canonicalHealthInputLoader";
import { loadCausalBoundary } from "../lib/incidentCausalProjection";
import { causalRulePin, createCausalRuleRegistry } from "../lib/incidentCausalBoundary";
import { causalFixture } from "./incidentCausalFixtures";

let fixture: Awaited<ReturnType<typeof createPhase1Database>>, server: Server;
let sql: (text: string, values?: unknown[]) => Promise<any[]>;
let call: (method: string, path: string, body?: unknown, user?: string) => Promise<{ status: number; body: any }>;
const owner = "d04-owner", recipient = "d04-recipient", other = "d04-other", bike = "d04-bike";
const context = createManifestReadContext({ purpose: "internal_boundary", implementation: "d04-read-only", version: "1" },
  new Date("2024-06-01T00:00:00Z"));
let componentId: string;
beforeAll(async () => {
  fixture = await createPhase1Database();
  const { pool } = await import("@workspace/db");
  sql = async (text, values) => (await pool.query(text, values)).rows;
  const { default: app } = await import("../app");
  server = createServer(app).listen(0);
  await new Promise<void>((done) => server.once("listening", done));
  const port = (server.address() as { port: number }).port;
  call = async (method, path, body, user = owner) => {
    const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
      method, headers: { ...fixture.auth(user), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };
  for (const user of [owner, recipient, other])
    expect((await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user)).status).toBe(200);
  expect((await call("POST", "/motorcycles", catalogMotorcycle({ id: bike }))).status).toBe(201);
  await sql("insert into component_types(id,type_key,display_name) values ('d04-type','d04.test','D04 test-only')");
  await sql(`insert into component_profiles(id,component_type_id,profile_key,version_number,profile_data)
    values ('d04-profile','d04-type','d04.test',1,'{"schemaVersion":1,"parameters":[]}'::jsonb)`);
  await sql(`insert into configuration_component_profiles(id,configuration_id,component_type_id,component_profile_id,slot_key,assignment_source)
    values ('d04-assignment','test-catalog-honda-cb-2020','d04-type','d04-profile','test-slot','TEST_FIXTURE')`);
  await sql(`insert into motorcycle_evidence(id,motorcycle_id,owner_id,evidence_type,source,confidence,created_by)
    values ('d04-evidence',$1,$2,'DOCUMENT_PROVIDED','PRIVATE_D04_EVIDENCE','LOW',$2)`, [bike, owner]);
  const created = await call("POST", `/motorcycles/${bike}/components`, {
    operationId: "d04-create", component: {
      componentTypeId: "d04-type", componentProfileId: "d04-profile", slotKey: "test-slot", source: "TEST_FIXTURE",
      fitmentStatus: "UNCONFIRMED", fitmentProvenance: "OWNER_REPORTED", evidenceIds: ["d04-evidence"],
    },
  });
  expect(created.status, JSON.stringify(created.body)).toBe(201); componentId = created.body.id;
  expect((await call("POST", `/motorcycles/${bike}/components/${componentId}/activate`, {
    operationId: "d04-activate", effectiveAt: "2024-01-01T00:00:00Z",
  })).status).toBe(200);
}, 120000);
afterAll(async () => {
  if (server?.listening) await new Promise<void>((done) => server.close(() => done()));
  await fixture?.destroy();
});
it("49 real routes and canonical loader preserve D02 pins, unknown revision and denied foreign access", async () => {
  const { db } = await import("@workspace/db");
  const current = await loadCanonicalHealthInputManifest(db, owner, bike, context);
  expect(current).not.toBeNull();
  const f = causalFixture(), m = current!.manifest;
  const scope = { motorcycleId: bike, epoch: m.scope.epoch.state === "present" ? m.scope.epoch.value : null, configuration: m.configuration };
  const component = { instanceId: componentId, typeId: "d04-type", profileId: "d04-profile", profileVersion: "1",
    slot: "test-slot", familyId: "review_family:brake_friction", lifecycle: "CURRENT" as const };
  const source = { collection: "components" as const, recordId: componentId, sourceClass: "component_record" as const };
  f.graph.manifestHash = current!.hash; f.graph.scope = scope;
  f.graph.nodes[0].id = componentId; f.graph.nodes[0].source = source;
  f.graph.nodes[1].dependsOn = [componentId]; f.graph.edges[0].from = componentId;
  f.graph.incidents[0].originatingEvent = componentId; f.graph.incidents[0].source = source;
  f.graph.findings[0].supportingRefs = [componentId];
  for (const row of [...f.graph.nodes, ...f.graph.incidents, ...f.graph.findings]) row.scope = scope;
  f.graph.incidents[0].component = component; f.graph.findings[0].component = component;
  f.rule.configuration = m.configuration; f.graph.findings[0].rule = causalRulePin(f.rule);
  const declaration = { graph: f.graph, rules: createCausalRuleRegistry([f.rule]) };
  const result = await loadCausalBoundary(db, owner, bike, context, declaration);
  expect(result?.assessment?.findings[0]).toMatchObject({ applicability: "unknown_applicability", physicalValue: null });
  expect(result?.componentProfiles.components[0]).toMatchObject({
    instanceId: componentId, savedProfileId: { state: "present", value: "d04-profile" },
    savedProfileVersion: { state: "present", value: "1" }, verifiedInstallation: false,
  });
  expect(await loadCausalBoundary(db, other, bike, context, declaration)).toBeNull();
  expect(JSON.stringify(result)).not.toContain("PRIVATE_D04_EVIDENCE");
  expect((await call("GET", `/motorcycles/${bike}/components`, undefined, other)).status).toBe(404);
  await expect(loadCausalBoundary(db, owner, bike, context, { ...declaration, graph: { ...f.graph, manifestHash: causalFixture(99).input.hash } }))
    .rejects.toThrow("MANIFEST_IDENTITY_MISMATCH");
});
it("49 forged actual component commands explicitly reject authority without writes", async () => {
  const before = await sql("select id,revision,state from motorcycle_components where motorcycle_id=$1", [bike]);
  for (const key of ["verified", "authoritative", "causal", "manufacturer_verified", "measurement_authority",
    "installed", "authenticated", "health_usable", "primary", "independent"]) {
    const result = await call("POST", `/motorcycles/${bike}/components/${componentId}/remove`, {
      operationId: `d04-forge-${key}`, [key]: true,
    });
    expect([400, 403], `${key}:${JSON.stringify(result)}`).toContain(result.status);
  }
  expect(await sql("select id,revision,state from motorcycle_components where motorcycle_id=$1", [bike])).toEqual(before);
});
it("49 revoked Passport grant is distinct from owner authority and cannot expose D04 internal findings", async () => {
  const { db } = await import("@workspace/db");
  const share = await call("POST", `/motorcycles/${bike}/passport/shares`, {
    operationId: "d04-share", profile: "PASSPORT_BASIC", expiresInDays: 1,
    sections: { maintenance: false, parts: false, expenses: false, documents: false,
      damageIncidents: false, health: false, ownershipHistory: false, photos: false,
      selectedDocumentIds: [], selectedPhotoPaths: [] },
  });
  expect(share.status, JSON.stringify(share.body)).toBe(201);
  const read = await call("GET", `/passport/${share.body.token}`, undefined, other);
  expect(read.status).toBe(200);
  expect(JSON.stringify(read.body)).not.toContain("causal-assessment");
  expect(await loadCausalBoundary(db, other, bike, context)).toBeNull();
  expect((await call("DELETE", `/motorcycles/${bike}/passport/shares/${share.body.shareId}`)).status).toBe(200);
  expect((await call("GET", `/passport/${share.body.token}`, undefined, other)).status).toBe(404);
  expect(await loadCausalBoundary(db, other, bike, context)).toBeNull();
});
it("49 transfer isolates old owner evidence, epoch and manifest identity; measures actual DB interaction", async () => {
  const { db } = await import("@workspace/db");
  const previous = await loadCanonicalHealthInputManifest(db, owner, bike, context);
  const issued = await call("POST", `/motorcycles/${bike}/transfer-credentials`, { operationId: "d04-transfer", expiresInMinutes: 30 });
  expect(issued.status).toBe(201);
  expect((await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, {
    credential: issued.body.credential, operationId: "d04-confirm",
  }, recipient)).status).toBe(200);
  expect(await loadCausalBoundary(db, owner, bike, context)).toBeNull();
  const start = performance.now(), cpu = process.cpuUsage(), memory = process.memoryUsage();
  const current = await loadCanonicalHealthInputManifest(db, recipient, bike, context);
  const projection = await loadCausalBoundary(db, recipient, bike, context);
  const used = process.cpuUsage(cpu);
  console.info("D04_DB_PERFORMANCE", JSON.stringify({ operations: 2, wallMs: performance.now() - start,
    cpuUserUs: used.user, cpuSystemUs: used.system, heapDeltaBytes: process.memoryUsage().heapUsed - memory.heapUsed,
    rssBytes: process.memoryUsage().rss }));
  expect(current!.manifest.scope.epoch).not.toEqual(previous!.manifest.scope.epoch);
  expect(current!.hash).not.toBe(previous!.hash);
  expect(current!.manifest.evidence.find((e) => e.id === "d04-evidence")).toBeUndefined();
  expect(projection?.assessment).toBeNull();
  expect(projection?.safety).toBe("NOT_ESTABLISHED");
  expect(JSON.stringify(projection)).not.toContain("PRIVATE_D04_EVIDENCE");
  expect((await call("GET", `/motorcycles/${bike}/components`, undefined, owner)).status).toBe(404);
});