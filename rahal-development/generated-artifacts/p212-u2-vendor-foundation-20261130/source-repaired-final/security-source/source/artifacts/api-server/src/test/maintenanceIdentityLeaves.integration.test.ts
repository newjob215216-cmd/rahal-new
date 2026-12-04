import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import * as loader from "../routes/maintenance";
import * as schedule from "../lib/maintenanceEngine";
import * as health from "../lib/healthEngine";

let fixture: Awaited<ReturnType<typeof createPhase1Database>>, server: Server;
let t: typeof import("@workspace/db"), base: string;
const bike = "leaf-bike", owner = "leaf-owner";
const originalLoad = loader.load;
let title = "Owner manual", label = "Brake inspection";
let sourceChunk: string | null = null;
const loadSpy = vi.spyOn(loader, "load").mockImplementation(async (...args) => {
  const loaded = await originalLoad(...args);
  if (loaded) {
    // Source and fact text are immutable in production. This is an explicit
    // loaded-field counterfactual, never a DB immutability bypass.
    loaded.facts = structuredClone(loaded.facts);
    for (const fact of loaded.facts) {
      fact.source.title = title;
      fact.sourceChunkId = sourceChunk;
      (fact.valueJson as any).item.label = label;
    }
  }
  return loaded;
});
const maintenanceSpy = vi.spyOn(schedule, "calculateMaintenance");
const calculator = vi.spyOn(health, "calculateHealth");
const evidence: any[] = [];
async function call(path: string, method = "GET", body?: unknown) {
  const r = await fetch(`${base}/api${path}`, { method, headers: { ...fixture.auth(owner), "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}
async function capture() {
  const response = await call(`/motorcycles/${bike}/health`);
  expect(response.status).toBe(200);
  return {
    response, loaded: structuredClone(await loadSpy.mock.results.at(-1)!.value),
    maintenance: structuredClone(maintenanceSpy.mock.results.at(-1)!.value),
    input: structuredClone(calculator.mock.calls.at(-1)![0]),
    records: (await t.pool.query("select * from maintenance_records where motorcycle_id=$1 order by id", [bike])).rows,
    snapshots: (await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [bike])).rows,
    categories: (await t.pool.query("select * from health_category_results where snapshot_id in (select id from health_snapshots where motorcycle_id=$1) order by id", [bike])).rows,
  };
}
async function compare(name: string, operation: () => Promise<void>, sameInput: boolean, newIdentity: boolean) {
  const before = await capture(); await operation(); const after = await capture();
  expect(JSON.stringify(after.input) === JSON.stringify(before.input)).toBe(sameInput);
  if (sameInput) expect(after.response).toEqual(before.response);
  expect(after.snapshots.length - before.snapshots.length).toBe(newIdentity ? 1 : 0);
  for (const row of before.snapshots) expect(after.snapshots.find(r => r.id === row.id)).toEqual(row);
  for (const row of before.categories) expect(after.categories.find(r => r.id === row.id)).toEqual(row);
  evidence.push({ name, before, after, sameInput, newIdentity });
}
beforeAll(async () => {
  fixture = await createPhase1Database(); t = await import("@workspace/db");
  const { default: app } = await import("../app");
  server = createServer(app).listen(0); await new Promise<void>(r => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
  expect((await call("/account/bootstrap", "POST", { email: "leaf@example.invalid" })).status).toBe(200);
  // The default catalog fixture has unknown engine size and intentionally
  // cannot establish manufacturer applicability; this fixture needs a rule.
  await t.pool.query("update motorcycle_configurations set engine_size='500 cc' where id=$1", [catalogMotorcycle().configurationId]);
  expect((await call("/motorcycles", "POST", { ...catalogMotorcycle(), id: bike, currentMileage: 1000 })).status).toBe(201);
  const c = (await t.pool.query("select c.* from motorcycle_configurations c join motorcycles m on m.configuration_id=c.id where m.id=$1", [bike])).rows[0];
  const context = { manufacturer: c.manufacturer, model: c.model, modelYear: c.model_year, engineSize: c.engine_size,
    variant: c.variant, market: c.market, language: c.language };
  await t.pool.query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
    values ('leaf-source','OWNER_MANUAL','Owner manual',$1,$2,$3,$4,$5,$6,$7,'URL_RETRIEVED',$8,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://leaf.invalid/manual')`,
  [c.manufacturer,c.model,c.model_year,c.engine_size,c.variant,c.market,c.language,"a".repeat(64)]);
  await t.pool.query(`insert into manufacturer_source_versions(id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
    values ('leaf-version','leaf-source',1,$1,'SHA256','ACTIVE','OFFICIAL_SOURCE')`, ["a".repeat(64)]);
  await t.pool.query(`insert into manufacturer_extracted_chunks(id,source_version_id,chunk_index,text,heading,verification_state)
    values ('leaf-chunk','leaf-version',0,'Maintenance rule evidence','Maintenance','OFFICIAL_SOURCE')`);
  await t.pool.query(`insert into manufacturer_facts(id,source_id,source_version_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
    values ('leaf-fact','leaf-source','leaf-version','maintenance_rule',$1,$2,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
  [JSON.stringify(context),JSON.stringify({ schemaVersion: 1, kind: "maintenance_rule", ruleKey: "leaf-rule",
    item: { key: "component", label }, action: "inspect", interval: { mileageKm: 5000, resetPolicy: "completion" } })]);
  expect((await call("/sync/mutate", "POST", { operationId: "leaf-service", entityType: "maintenance-record", entityId: "leaf-service", motorcycleId: bike, clearEpoch: 0,
    data: { completedMileage: 1000, completedAt: new Date().toISOString() } })).status).toBe(200);
  await t.pool.query(`update maintenance_records set maintenance_rule_id='leaf-fact',maintenance_rule_key='leaf-rule',maintenance_event_key='leaf-rule:occurrence:1',
    performed_work='Inspected',verification='owner_recorded',provenance='SELF_REPORTED',evidence_tier='SELF_REPORTED' where id='leaf-service'`);
  vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date());
  const control = await capture();
  expect(control.maintenance.items.length).toBeGreaterThan(0);
  expect(control.input.evidence.some((e: any) => e.category === "brakes")).toBe(true);
});
afterAll(async () => {
  await mkdir("../../docs/evidence", { recursive: true });
  await writeFile("../../docs/evidence/maintenance-identity-leaves.json", JSON.stringify(evidence, null, 2));
  vi.useRealTimers(); vi.restoreAllMocks();
  if (server?.listening) await new Promise<void>(r => server.close(() => r()));
  await fixture?.destroy();
});
it.each([
  ["sourceTitle", true], ["performedWork", true], ["provenance", false], ["evidenceTier", false],
  ["sourceChunkId", true],
] as const)("%s: leaf-only comparison and fixed-leaf mileage positive control", async (field, changesIdentity) => {
  await compare(`${field}: A only leaf`, async () => {
    if (field === "sourceTitle") title = "Engine battery tire manual";
    else if (field === "sourceChunkId") sourceChunk = "leaf-chunk";
    else {
      const column = { performedWork: "performed_work", provenance: "provenance", evidenceTier: "evidence_tier" }[field];
      const value = { performedWork: "Engine battery tire work", provenance: "DOCUMENT_VERIFIED", evidenceTier: "VERIFIED_OCR" }[field];
      await t.pool.query(`update maintenance_records set ${column}=$1 where id='leaf-service'`, [value]);
    }
  }, true, changesIdentity);
  await compare(`${field}: B leaf fixed mileage changes`, async () => {
    await t.pool.query("update motorcycles set current_mileage=current_mileage+1000 where id=$1", [bike]);
  }, false, true);
});
it("adjacent verification: positive authority change and code-supported alias comparison", async () => {
  await compare("verification: authority changes", async () => {
    await t.pool.query("update maintenance_records set verification='DOCUMENT_VERIFIED' where id='leaf-service'");
  }, false, true);
  await compare("verification: equivalent lowercase alias", async () => {
    await t.pool.query("update maintenance_records set verification='document_verified' where id='leaf-service'");
  }, true, true);
  await compare("verification: B fixed leaf mileage changes", async () => {
    await t.pool.query("update motorcycles set current_mileage=current_mileage+1000 where id=$1", [bike]);
  }, false, true);
});
it("adjacent item.label: category change and code-supported lowercase equivalence", async () => {
  await compare("item.label: category changes", async () => { label = "Engine inspection"; }, false, true);
  await compare("item.label: uppercase mapping equivalent", async () => { label = "ENGINE INSPECTION"; }, true, true);
  await compare("item.label: B fixed leaf mileage changes", async () => {
    await t.pool.query("update motorcycles set current_mileage=current_mileage+1000 where id=$1", [bike]);
  }, false, true);
});