import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import { createManifestReadContext, loadCanonicalHealthInputManifest } from "../lib/canonicalHealthInputLoader";
import { loadSparseEvidenceEligibility } from "../lib/sparseEvidenceProjection";
import { causalRulePin, createCausalRuleRegistry } from "../lib/incidentCausalBoundary";
import { sparseFixture } from "./sparseEvidenceFixtures";

let fixture: Awaited<ReturnType<typeof createPhase1Database>>, server: Server;
let sql: (text: string, values?: unknown[]) => Promise<any[]>;
let call: (method: string, path: string, body?: unknown, user?: string) => Promise<{ status: number; body: any }>;
const owner = "d05-owner", recipient = "d05-recipient", other = "d05-other", bike = "d05-bike";
const context = createManifestReadContext({ purpose: "internal_boundary", implementation: "d05-read-only", version: "1" },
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
  await sql("insert into component_types(id,type_key,display_name) values ('d05-type','d05.test','D05 test-only')");
  await sql(`insert into component_profiles(id,component_type_id,profile_key,version_number,profile_data)
    values ('d05-profile','d05-type','d05.test',1,'{"schemaVersion":1,"parameters":[]}'::jsonb)`);
  await sql(`insert into configuration_component_profiles(id,configuration_id,component_type_id,component_profile_id,slot_key,assignment_source)
    values ('d05-assignment','test-catalog-honda-cb-2020','d05-type','d05-profile','test-slot','TEST_FIXTURE')`);
  await sql(`insert into motorcycle_evidence(id,motorcycle_id,owner_id,evidence_type,source,confidence,created_by)
    values ('d05-evidence',$1,$2,'DOCUMENT_PROVIDED','PRIVATE_D05_EVIDENCE','LOW',$2)`, [bike, owner]);
  const created = await call("POST", `/motorcycles/${bike}/components`, {
    operationId: "d05-create", component: {
      componentTypeId: "d05-type", componentProfileId: "d05-profile", slotKey: "test-slot", source: "TEST_FIXTURE",
      fitmentStatus: "UNCONFIRMED", fitmentProvenance: "OWNER_REPORTED", evidenceIds: ["d05-evidence"],
    },
  });
  expect(created.status, JSON.stringify(created.body)).toBe(201); componentId = created.body.id;
  expect((await call("POST", `/motorcycles/${bike}/components/${componentId}/activate`, {
    operationId: "d05-activate", effectiveAt: "2024-01-01T00:00:00Z",
  })).status).toBe(200);
}, 120000);
afterAll(async () => {
  if (server?.listening) await new Promise<void>((done) => server.close(() => done()));
  await fixture?.destroy();
});
it("authorized PostgreSQL loader combines D01 D02 D03 D04 and existing contribution/eligibility without fabricating pins", async () => {
  const { db } = await import("@workspace/db");
  const current = await loadCanonicalHealthInputManifest(db, owner, bike, context);
  expect(current).not.toBeNull();
  const f = sparseFixture(), m = current!.manifest;
  const scope = { motorcycleId: bike, epoch: m.scope.epoch.state === "present" ? m.scope.epoch.value : null, configuration: m.configuration };
  const component = { instanceId: componentId, typeId: "d05-type", profileId: "d05-profile", profileVersion: "1",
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
  f.request.configuration = m.configuration; f.request.manifestHash = current!.hash; f.request.component = component;
  f.request.bindings[0].nodeId = componentId; f.request.bindings[0].componentId = componentId;
  for (const q of f.request.requirements) q.sourceRefs = [componentId];
  const declaration = { request: f.request, graph: f.graph, rules: createCausalRuleRegistry([f.rule]) };
  const result = await loadSparseEvidenceEligibility(db, owner, bike, context, declaration);
  expect(result?.assessment?.eligibility.states.eligible).toBe(false);
  expect(result?.assessment?.reasons).toContainEqual({ requirement: "configuration.revision", code: "UNAVAILABLE_INPUT" });
  expect(result?.assessment?.causal.findings[0].applicability).toBe("unknown_applicability");
  expect(result?.assessment?.contribution.productionEligibility).toBe("NOT_ESTABLISHED");
  expect(result?.componentProfiles.components[0]).toMatchObject({
    savedProfileId: { state: "present", value: "d05-profile" }, savedProfileVersion: { state: "present", value: "1" },
    verifiedInstallation: false, profileReason: "SEMANTIC_CONTENT_PIN_NOT_RECORDED",
  });
  expect(await loadSparseEvidenceEligibility(db, other, bike, context, declaration)).toBeNull();
  expect(JSON.stringify(result)).not.toContain("PRIVATE_D05_EVIDENCE");
  await expect(loadSparseEvidenceEligibility(db, owner, bike, context, {
    ...declaration, request: { ...f.request, manifestHash: sparseFixture(99).input.hash },
  })).rejects.toThrow("D05_MANIFEST_IDENTITY_MISMATCH");
});
it("actual APIs reject unauthorized eligibility writes without modifying canonical rows", async () => {
  const before = await sql("select id,revision,state from motorcycle_components where motorcycle_id=$1", [bike]);
  for (const key of ["eligibility", "verified", "authoritative", "authenticated", "installed", "primary"]) {
    const response = await call("POST", `/motorcycles/${bike}/components/${componentId}/remove`, {
      operationId: `d05-forge-${key}`, [key]: true,
    });
    expect([400, 403], JSON.stringify(response)).toContain(response.status);
  }
  expect(await sql("select id,revision,state from motorcycle_components where motorcycle_id=$1", [bike])).toEqual(before);
  expect((await call("GET", `/motorcycles/${bike}/components`, undefined, other)).status).toBe(404);
});
it("active and revoked Passport grants never authorize private D05 access or disclose its ledger", async () => {
  const { db } = await import("@workspace/db");
  const share = await call("POST", `/motorcycles/${bike}/passport/shares`, {
    operationId: "d05-share", profile: "PASSPORT_BASIC", expiresInDays: 1,
    sections: { maintenance: false, parts: false, expenses: false, documents: false,
      damageIncidents: false, health: false, ownershipHistory: false, photos: false,
      selectedDocumentIds: [], selectedPhotoPaths: [] },
  });
  expect(share.status, JSON.stringify(share.body)).toBe(201);
  const publicRead = await call("GET", `/passport/${share.body.token}`, undefined, other);
  expect(publicRead.status).toBe(200); expect(JSON.stringify(publicRead.body)).not.toContain("health-eligibility-d05");
  expect(await loadSparseEvidenceEligibility(db, other, bike, context)).toBeNull();
  expect((await call("DELETE", `/motorcycles/${bike}/passport/shares/${share.body.shareId}`)).status).toBe(200);
  expect((await call("GET", `/passport/${share.body.token}`, undefined, other)).status).toBe(404);
  expect(await loadSparseEvidenceEligibility(db, other, bike, context)).toBeNull();
});
it("actual ownership transfer changes epoch, denies previous owner, excludes private evidence and measures loader time", async () => {
  const { db } = await import("@workspace/db");
  const previous = await loadCanonicalHealthInputManifest(db, owner, bike, context);
  const issued = await call("POST", `/motorcycles/${bike}/transfer-credentials`, { operationId: "d05-transfer", expiresInMinutes: 30 });
  expect(issued.status).toBe(201);
  expect((await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, {
    credential: issued.body.credential, operationId: "d05-confirm",
  }, recipient)).status).toBe(200);
  expect(await loadSparseEvidenceEligibility(db, owner, bike, context)).toBeNull();
  const start = performance.now(), cpu = process.cpuUsage(), memory = process.memoryUsage();
  const current = await loadCanonicalHealthInputManifest(db, recipient, bike, context);
  const result = await loadSparseEvidenceEligibility(db, recipient, bike, context);
  const used = process.cpuUsage(cpu);
  console.info("D05_DB_PERFORMANCE", JSON.stringify({ operations: 2, wallMs: performance.now() - start,
    cpuUserUs: used.user, cpuSystemUs: used.system, heapDeltaBytes: process.memoryUsage().heapUsed - memory.heapUsed,
    rssBytes: process.memoryUsage().rss }));
  expect(current!.manifest.scope.epoch).not.toEqual(previous!.manifest.scope.epoch);
  expect(current!.hash).not.toBe(previous!.hash);
  expect(current!.manifest.evidence.find((e) => e.id === "d05-evidence")).toBeUndefined();
  expect(result?.assessment).toBeNull(); expect(result?.productionEligibility).toBe("NOT_ESTABLISHED");
  expect(JSON.stringify(result)).not.toContain("PRIVATE_D05_EVIDENCE");
  expect((await call("GET", `/motorcycles/${bike}/components`, undefined, owner)).status).toBe(404);
});