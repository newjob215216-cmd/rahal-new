import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, expect, it } from "vitest";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { createManifestReadContext, loadCanonicalHealthInputManifest } from "../lib/canonicalHealthInputLoader";
import { loadUsageEvidence } from "../lib/usageEvidenceProjection";
import { causalRulePin, createCausalRuleRegistry } from "../lib/incidentCausalBoundary";
import { sparseFixture } from "./sparseEvidenceFixtures";

let fixture: Awaited<ReturnType<typeof createPhase1Database>>, server: Server;
let sql: (text: string, values?: unknown[]) => Promise<any[]>;
let call: (method: string, path: string, body?: unknown, user?: string) => Promise<{ status: number; body: any }>;
const owner = "d06-owner", recipient = "d06-recipient", other = "d06-other", bike = "d06-bike";
let componentId: string;
const context = () => createManifestReadContext({ purpose: "internal_boundary", implementation: "d06-read-only", version: "1" }, new Date());
const command = (id: string, command: string, extra: Record<string, unknown> = {}) => ({
  clientRideId: id, command, operationId: `${id}-${command}`, recordedAt: new Date().toISOString(), ...extra,
});
async function saveRide(id: string, points = 2) {
  const start = new Date().toISOString();
  expect((await call("POST", "/ride/state", command(id, "START", { motorcycleId: bike, startedAt: start,
    deviceMetadata: { deviceId: "UNAUTHENTICATED_DEVICE", providerId: "UNAUTHENTICATED_PROVIDER",
      sourceVersion: "FORGED_VERSION", calibrated: true, home: "PRIVATE_HOME" } }))).status).toBe(200);
  expect((await call("POST", "/ride/state", command(id, "STOP", { distanceKm: 1.234, durationSeconds: 1 }))).status).toBe(200);
  const route = Array.from({ length: points }, (_, i) => ({
    latitude: 42.1234567 + (i % 10) / 10000, longitude: -71.7654321, timestamp: start,
  }));
  const request = command(id, "SAVE", { ride: { route } });
  const result = await call("POST", "/ride/state", request);
  expect(result.status, JSON.stringify(result.body)).toBe(200);
  return request;
}
beforeAll(async () => {
  fixture = await createPhase1Database();
  const { pool } = await import("@workspace/db"); sql = async (text, values) => (await pool.query(text, values)).rows;
  const { default: app } = await import("../app");
  server = createServer(app).listen(0); await new Promise<void>((done) => server.once("listening", done));
  const port = (server.address() as { port: number }).port;
  call = async (method, path, body, user = owner) => {
    const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
      method, headers: { ...fixture.auth(user), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  for (const user of [owner, recipient, other])
    expect((await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user)).status).toBe(200);
  expect((await call("POST", "/motorcycles", catalogMotorcycle({ id: bike }))).status).toBe(201);
  expect((await call("POST", "/motorcycles", catalogMotorcycle({ id: "d06-foreign-bike" }), other)).status).toBe(201);
  await sql("insert into component_types(id,type_key,display_name) values ('d06-type','d06.test','D06 test-only')");
  await sql(`insert into component_profiles(id,component_type_id,profile_key,version_number,profile_data)
    values ('d06-profile','d06-type','d06.test',1,'{"schemaVersion":1,"parameters":[]}'::jsonb)`);
  await sql(`insert into configuration_component_profiles(id,configuration_id,component_type_id,component_profile_id,slot_key,assignment_source)
    values ('d06-assignment','test-catalog-honda-cb-2020','d06-type','d06-profile','test-slot','TEST_FIXTURE')`);
  await sql(`insert into motorcycle_evidence(id,motorcycle_id,owner_id,evidence_type,source,confidence,created_by)
    values ('d06-evidence',$1,$2,'DOCUMENT_PROVIDED','PRIVATE_D06_EVIDENCE','LOW',$2)`, [bike, owner]);
  const created = await call("POST", `/motorcycles/${bike}/components`, {
    operationId: "d06-component", component: { componentTypeId: "d06-type", componentProfileId: "d06-profile",
      slotKey: "test-slot", source: "TEST_FIXTURE", fitmentStatus: "UNCONFIRMED", fitmentProvenance: "OWNER_REPORTED",
      evidenceIds: ["d06-evidence"] },
  });
  expect(created.status, JSON.stringify(created.body)).toBe(201); componentId = created.body.id;
  expect((await call("POST", `/motorcycles/${bike}/components/${componentId}/activate`, { operationId: "d06-active" })).status).toBe(200);
}, 120000);
afterAll(async () => {
  if (server?.listening) await new Promise<void>((done) => server.close(() => done()));
  await fixture?.destroy();
});
it("actual ride commands bind to authorized canonical D01-D05/D07 read; unrecorded provenance is never synthesized", async () => {
  const { db } = await import("@workspace/db");
  await saveRide("d06-recorded");
  const ctx = context(), current = (await loadCanonicalHealthInputManifest(db, owner, bike, ctx))!;
  const f = sparseFixture(), m = current.manifest;
  const scope = { motorcycleId: bike, epoch: m.scope.epoch.state === "present" ? m.scope.epoch.value : null, configuration: m.configuration };
  const component = { instanceId: componentId, typeId: "d06-type", profileId: "d06-profile", profileVersion: "1",
    slot: "test-slot", familyId: "review_family:brake_friction", lifecycle: "CURRENT" as const };
  const source = { collection: "components" as const, recordId: componentId, sourceClass: "component_record" as const };
  f.graph.manifestHash = current.hash; f.graph.scope = scope; f.graph.evaluatedAt = ctx.effectiveAt;
  f.graph.nodes[0].id = componentId; f.graph.nodes[0].source = source;
  f.graph.nodes[1].dependsOn = [componentId]; f.graph.edges[0].from = componentId;
  f.graph.incidents[0].originatingEvent = componentId; f.graph.incidents[0].source = source;
  f.graph.findings[0].supportingRefs = [componentId];
  for (const row of [...f.graph.nodes, ...f.graph.incidents, ...f.graph.findings]) row.scope = scope;
  f.graph.incidents[0].component = component; f.graph.findings[0].component = component;
  f.rule.configuration = m.configuration; f.graph.findings[0].rule = causalRulePin(f.rule);
  f.request.configuration = m.configuration; f.request.manifestHash = current.hash; f.request.component = component;
  f.request.bindings[0].nodeId = componentId; f.request.bindings[0].componentId = componentId;
  for (const q of f.request.requirements) q.sourceRefs = [componentId];
  const before = await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike]);
  const result = await loadUsageEvidence(db, owner, bike, ctx, { request: f.request, graph: f.graph, rules: createCausalRuleRegistry([f.rule]) });
  expect(result!.assessment.manifestHash).toBe(current.hash);
  expect(result!.assessment.provenance).toHaveLength(4);
  expect(result!.assessment.provenance.every((p) => p.ownershipEpoch === null && p.configurationId === null &&
    p.configurationRevision === null && p.providerId === null && p.deviceId === null && p.sourceVersion === null &&
    p.acquiredAt === null && p.effectiveAt === null && p.calibration === "unknown")).toBe(true);
  expect(result!.assessment.assessments.every((a) => !a.metadataEligible)).toBe(true);
  expect(result!.sparseEvidence!.eligibility.states.eligible).toBe(false);
  expect(result!.sparseEvidence!.causal.findings[0].applicability).toBe("unknown_applicability");
  expect(result!.sparseEvidence!.contribution.productionEligibility).toBe("NOT_ESTABLISHED");
  expect(result!.componentProfiles.components[0].profileReason).toBe("SEMANTIC_CONTENT_PIN_NOT_RECORDED");
  expect(result!.assessment.odometer.authority).toBe("application_current_value");
  expect(await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike])).toEqual(before);
  for (const privateText of ["latitude", "longitude", "42.1234567", "-71.7654321", "PRIVATE_HOME", "UNAUTHENTICATED_DEVICE",
    "UNAUTHENTICATED_PROVIDER", "FORGED_VERSION", "PRIVATE_D06_EVIDENCE"])
    expect(JSON.stringify(result)).not.toContain(privateText);
  expect(await loadUsageEvidence(db, other, bike, ctx)).toBeNull();
  expect(await loadUsageEvidence(db, owner, "d06-foreign-bike", ctx)).toBeNull();
  await expect(loadUsageEvidence(db, owner, bike, { ...ctx })).rejects.toThrow("Trusted server manifest context required");
});
it("actual 10000-point authorized route is evaluated, private output remains bounded and mileage unchanged", async () => {
  const { db } = await import("@workspace/db");
  await saveRide("d06-10000", 10000);
  expect((await sql("select jsonb_array_length(route) n from rides where id='d06-10000'"))[0].n).toBe(10000);
  const before = await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike]);
  const start = performance.now(), cpu = process.cpuUsage(), memory = process.memoryUsage();
  const result = await loadUsageEvidence(db, owner, bike, context());
  const used = process.cpuUsage(cpu);
  console.info("D06_DB_PERFORMANCE", JSON.stringify({ points: 10000, wallMs: performance.now() - start,
    cpuUserUs: used.user, cpuSystemUs: used.system, heapDeltaBytes: process.memoryUsage().heapUsed - memory.heapUsed,
    rssBytes: process.memoryUsage().rss }));
  expect(result!.assessment.provenance.find((p) => p.sourceId === "d06-10000:route")).toBeDefined();
  expect(result!.assessment.provenance.find((p) => p.sourceId === "d06-10000:route")!.reasons).toContain("GPS_TRACE_CONFLICT");
  expect(JSON.stringify(result)).not.toContain("latitude");
  expect(await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike])).toEqual(before);
});
it("duplicate actual SAVE replay does not add evidence or alter D07 authority; API forgeries do not authenticate", async () => {
  const { db } = await import("@workspace/db");
  const request = await saveRide("d06-replay");
  const before = await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike]);
  const replay = await call("POST", "/ride/state", request); expect(replay.status).toBe(200);
  const result = await loadUsageEvidence(db, owner, bike, context());
  expect(result!.assessment.provenance.filter((p) => p.recordId === "d06-replay")).toHaveLength(4);
  expect(await sql("select current_mileage::text,revision from motorcycles where id=$1", [bike])).toEqual(before);
  const forged = await call("POST", "/ride/state", { ...command("d06-forged", "START", { motorcycleId: bike }), authoritative: true });
  expect([400, 403]).toContain(forged.status);
});
it("deleted routes, home/private coordinates, imported unbound rides cannot be recovered through D06", async () => {
  const { db } = await import("@workspace/db");
  expect((await call("POST", "/ride/state", command("d06-replay", "DELETE_SAVED"))).status).toBe(200);
  // Authentic legacy schema row has no owner or epoch/session capture.
  await sql(`insert into rides(id,motorcycle_id,started_at,ended_at,distance_km,route)
    values ('d06-imported',$1,now(),now(),1,'[{"latitude":51.2345,"longitude":4.6789}]'::jsonb)`, [bike]);
  const result = await loadUsageEvidence(db, owner, bike, context());
  expect(result!.assessment.provenance.some((p) => ["d06-replay", "d06-imported"].includes(p.recordId))).toBe(false);
  expect(JSON.stringify(result)).not.toContain("51.2345");
  expect((await call("GET", `/motorcycles/${bike}/rides`, undefined, other)).status).toBe(404);
});
it("active, expired and revoked Passport sharing never authorizes D06 or location disclosure", async () => {
  const { db } = await import("@workspace/db");
  const share = await call("POST", `/motorcycles/${bike}/passport/shares`, {
    operationId: "d06-share", profile: "PASSPORT_BASIC", expiresInDays: 1,
    sections: { maintenance: false, parts: false, expenses: false, documents: false, damageIncidents: false,
      health: false, ownershipHistory: false, photos: false, selectedDocumentIds: [], selectedPhotoPaths: [] },
  });
  expect(share.status).toBe(201);
  const publicRead = await call("GET", `/passport/${share.body.token}`, undefined, other);
  expect(publicRead.status).toBe(200);
  for (const text of ["health-usage-d06", "latitude", "longitude", "42.1234567"]) expect(JSON.stringify(publicRead.body)).not.toContain(text);
  expect(await loadUsageEvidence(db, other, bike, context())).toBeNull();
  await sql("update motorcycle_passport_shares set created_at=now()-interval '1 day',expires_at=now()-interval '1 second' where id=$1", [share.body.shareId]);
  expect((await call("GET", `/passport/${share.body.token}`, undefined, other)).status).toBe(404);
  expect(await loadUsageEvidence(db, other, bike, context())).toBeNull();
  expect((await call("DELETE", `/motorcycles/${bike}/passport/shares/${share.body.shareId}`)).status).toBe(200);
  expect((await call("GET", `/passport/${share.body.token}`, undefined, other)).status).toBe(404);
  expect(await loadUsageEvidence(db, other, bike, context())).toBeNull();
});
it("catalog content revision DURING actual ride does not fabricate historical configuration pin", async () => {
  const { db } = await import("@workspace/db");
  expect((await call("POST", "/ride/state", command("d06-config", "START", { motorcycleId: bike }))).status).toBe(200);
  // There is no saved ride configuration revision column or catalog revision
  // column. A real current catalog mutation cannot reconstruct either pin.
  await sql("update motorcycle_configurations set language='FR' where id='test-catalog-honda-cb-2020'");
  expect((await call("POST", "/ride/state", command("d06-config", "STOP", { distanceKm: 0, durationSeconds: 0 }))).status).toBe(200);
  expect((await call("POST", "/ride/state", command("d06-config", "SAVE"))).status).toBe(200);
  const result = await loadUsageEvidence(db, owner, bike, context());
  expect(result!.currentConfiguration.language).toEqual({ state: "present", value: "FR" });
  expect(result!.currentConfiguration.revision).toEqual({ state: "unavailable", reason: "not_recorded" });
  const recorded = result!.assessment.provenance.filter((p) => p.recordId === "d06-config");
  expect(recorded.length).toBeGreaterThan(0);
  expect(recorded.every((p) => p.configurationRevision === null && p.configurationId === null)).toBe(true);
});
it("compressed PostgreSQL route storage cannot bypass the uncompressed transport budget", async () => {
  const { db } = await import("@workspace/db");
  await saveRide("d06-compressed");
  await sql(`update rides set route=jsonb_build_array(jsonb_build_object(
    'latitude',1,'longitude',2,'privateBlob',repeat('x',9000000))) where id='d06-compressed'`);
  try {
    const sizes = (await sql("select pg_column_size(route) compressed,octet_length(route::text) expanded from rides where id='d06-compressed'"))[0];
    expect(Number(sizes.compressed)).toBeLessThan(8388608);
    expect(Number(sizes.expanded)).toBeGreaterThan(8388608);
    await expect(loadUsageEvidence(db, owner, bike, context())).rejects.toThrow("D06_ROUTE_TRANSPORT_BUDGET");
  } finally {
    await sql("update rides set route=null where id='d06-compressed'");
  }
});
it("actual ownership transfer in middle of ride excludes old private history and spanning-epoch route", async () => {
  const { db } = await import("@workspace/db");
  const before = await loadCanonicalHealthInputManifest(db, owner, bike, context());
  const startedAt = new Date().toISOString();
  expect((await call("POST", "/ride/state", command("d06-mid-transfer", "START", { motorcycleId: bike, startedAt }))).status).toBe(200);
  const issued = await call("POST", `/motorcycles/${bike}/transfer-credentials`, { operationId: "d06-transfer", expiresInMinutes: 30 });
  expect(issued.status).toBe(201);
  expect((await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, {
    credential: issued.body.credential, operationId: "d06-confirm",
  }, recipient)).status).toBe(200);
  expect(await loadUsageEvidence(db, owner, bike, context())).toBeNull();
  expect((await call("POST", "/ride/state", command("d06-mid-transfer", "STOP"))).status).toBe(404);
  const current = await loadCanonicalHealthInputManifest(db, recipient, bike, context());
  expect(current!.manifest.scope.epoch).not.toEqual(before!.manifest.scope.epoch);
  expect(current!.manifest.evidence.find((e) => e.id === "d06-evidence")).toBeUndefined();
  expect((await loadUsageEvidence(db, recipient, bike, context()))!.assessment.provenance).toEqual([]);
  // New owner's real command can report a start before transfer; D06 must not
  // infer the new epoch merely because that owner uploaded it.
  expect((await call("POST", "/ride/state", command("d06-span", "START", { motorcycleId: bike, startedAt }), recipient)).status).toBe(200);
  expect((await call("POST", "/ride/state", command("d06-span", "STOP"), recipient)).status).toBe(200);
  expect((await call("POST", "/ride/state", command("d06-span", "SAVE", {
    ride: { route: [{ latitude: 12.34567, longitude: 45.6789, timestamp: startedAt }] },
  }), recipient)).status).toBe(200);
  expect((await sql("select count(*)::int n from rides where id='d06-span'"))[0].n).toBe(1);
  const result = await loadUsageEvidence(db, recipient, bike, context());
  expect(result!.assessment.provenance).toEqual([]);
  expect(JSON.stringify(result)).not.toContain("12.34567");
  expect((await call("GET", `/motorcycles/${bike}/rides`, undefined, owner)).status).toBe(404);
});