import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import * as loader from "../routes/maintenance";
import * as schedule from "../lib/maintenanceEngine";
import * as health from "../lib/healthEngine";
const loadSpy = vi.spyOn(loader, "load");
const maintenanceSpy = vi.spyOn(schedule, "calculateMaintenance");
const healthSpy = vi.spyOn(health, "calculateHealth");
let fixture: Awaited<ReturnType<typeof createPhase1Database>>, server: Server;
let t: typeof import("@workspace/db"), base: string, recordId: string, metadata: any;
const evidence: any = { paths: {}, comparisons: [] };
const bike = "metadata-bike", owner = "metadata-owner";
async function call(path: string, method = "GET", body?: unknown) {
  const res = await fetch(`${base}/api${path}`, { method, headers: { ...fixture.auth(owner), "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}
async function save(value: unknown) {
  await t.pool.query("update maintenance_records set calculation_metadata=$1::jsonb where id=$2", [value === null ? null : JSON.stringify(value), recordId]);
}
async function capture() {
  const response = await call(`/motorcycles/${bike}/health`);
  expect(response.status, JSON.stringify(response.body)).toBe(200);
  return {
    loader: structuredClone(await loadSpy.mock.results.at(-1)!.value),
    maintenanceInput: structuredClone(maintenanceSpy.mock.calls.at(-1)![0]),
    maintenance: structuredClone(maintenanceSpy.mock.results.at(-1)!.value),
    healthInput: structuredClone(healthSpy.mock.calls.at(-1)![0]),
    healthResult: structuredClone(healthSpy.mock.results.at(-1)!.value), response,
    snapshots: (await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [bike])).rows,
    categories: (await t.pool.query("select * from health_category_results where snapshot_id in(select id from health_snapshots where motorcycle_id=$1) order by id", [bike])).rows,
    persisted: (await t.pool.query("select calculation_metadata from maintenance_records where id=$1", [recordId])).rows[0],
  };
}
beforeAll(async () => {
  fixture = await createPhase1Database(); t = await import("@workspace/db");
  const { default: app } = await import("../app");
  server = createServer(app).listen(0); await new Promise<void>(r => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
  expect((await call("/account/bootstrap", "POST", { email: "metadata@example.invalid" })).status).toBe(200);
  await t.pool.query("update motorcycle_configurations set engine_size='500 cc' where id=$1", [catalogMotorcycle().configurationId]);
  expect((await call("/motorcycles", "POST", { ...catalogMotorcycle(), id: bike, currentMileage: 1000 })).status).toBe(201);
  const c = (await t.pool.query("select c.* from motorcycle_configurations c join motorcycles m on m.configuration_id=c.id where m.id=$1", [bike])).rows[0];
  const context = { manufacturer: c.manufacturer, model: c.model, modelYear: c.model_year, engineSize: c.engine_size, variant: c.variant, market: c.market, language: c.language };
  await t.pool.query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
    values ('metadata-source','OWNER_MANUAL','Manual',$1,$2,$3,$4,$5,$6,$7,'URL_RETRIEVED',$8,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://metadata.invalid/manual')`,
  [c.manufacturer,c.model,c.model_year,c.engine_size,c.variant,c.market,c.language,"a".repeat(64)]);
  await t.pool.query(`insert into manufacturer_source_versions(id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
    values ('metadata-version','metadata-source',1,$1,'SHA256','ACTIVE','OFFICIAL_SOURCE')`, ["a".repeat(64)]);
  await t.pool.query(`insert into manufacturer_facts(id,source_id,source_version_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
    values ('metadata-fact','metadata-source','metadata-version','maintenance_rule',$1,$2,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
  [JSON.stringify(context),JSON.stringify({ schemaVersion:1,kind:"maintenance_rule",ruleKey:"metadata-rule",item:{key:"brake",label:"Brake inspection"},action:"inspect",
    interval:{ mileageKm:5000,months:12,semantics:"mileage_or_time",resetPolicy:"theoretical_schedule",anchorDate:"2026-01-01T00:00:00.000Z" } })]);
  vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-10-03T12:00:00.000Z"));
  const overview = await call(`/motorcycles/${bike}/maintenance`);
  expect(overview.status).toBe(200);
  const item = overview.body.items[0]; expect(item).toBeTruthy();
  const result = await call(`/motorcycles/${bike}/maintenance/complete`, "POST", {
    operationId:"metadata-completion",ruleId:item.ruleId,ruleKey:item.ruleKey,eventKey:item.eventKey,
    expectedRevision:overview.body.motorcycle.revision,applicability:overview.body.applicability,
    completionMileage:1000,completionDate:"2026-10-03T11:00:00.000Z",performedWork:"Inspection",
  });
  expect(result.status, JSON.stringify(result.body)).toBe(201);
  evidence.paths.completionResponse = result.body;
  // Characterize the existing DTO separately from the persisted JSON. The
  // route reads a snake_case property from the helper's camelCase result.
  expect(result.body.record).not.toHaveProperty("calculationMetadata");
  const row = (await t.pool.query("select id,calculation_metadata from maintenance_records where completion_operation_id='metadata-completion'")).rows[0];
  recordId = row.id; metadata = row.calculation_metadata;
  evidence.paths.completion = metadata;
  expect(metadata.interval.dueMileage).toBe(5000);
  expect((await call("/sync/mutate", "POST", { operationId:"metadata-sync",entityType:"maintenance-record",entityId:"metadata-sync",motorcycleId:bike,clearEpoch:0,
    data:{completedMileage:1000,completedAt:"2026-10-03T10:00:00.000Z",calculationMetadata:{notAccepted:true}} })).status).toBe(200);
  evidence.paths.sync = (await t.pool.query("select calculation_metadata from maintenance_records where id='metadata-sync'")).rows[0];
  expect(evidence.paths.sync.calculation_metadata).toBeNull();
});
afterAll(async () => {
  await mkdir("../../docs/evidence",{recursive:true});
  await writeFile("../../docs/evidence/calculation-metadata.json",JSON.stringify(evidence,null,2));
  vi.useRealTimers(); vi.restoreAllMocks();
  if(server?.listening) await new Promise<void>(r=>server.close(()=>r()));
  await fixture?.destroy();
});
const cases: [string,unknown,boolean][] = [
  ["factId","other-fact",false],["sourceId","other-source",false],["sourceVersionId","other-version",false],
  ["sourceChunkId","other-chunk",false],["ruleKey","other-rule",false],["workshopId","public-workshop",false],
  ["historyAnchor","other-record",false],["currentMileage",2000,false],["currentDate","2025-01-01T00:00:00.000Z",false],
  ["completionDate","2025-01-01T00:00:00.000Z",false],["interval.dueMileage",-5000,true],
  ["interval.dueDate","2020-01-01T00:00:00.000Z",true],["interval.basis","time",false],
  ["severeUseConditions",["dust"],false],["severeUseApplied",true,false],["warningThreshold",125,false],
  ["output.status","DUE",false],["output.eventKey","other-event",false],["resetPolicy","completion",false],
  ["unknownKey",{ nested:["opaque",1] },false],
];
it.each(cases)("isolates metadata %s through the actual Health route",async(path,value,changesInput)=>{
  await save(metadata); const before=await capture();
  const next=structuredClone(metadata); const parts=path.split("."); const key=parts.pop()!;
  let parent=next; for(const p of parts) parent=parent[p]; parent[key]=value;
  await save(next); const after=await capture();
  expect(JSON.stringify(after.healthInput)!==JSON.stringify(before.healthInput)).toBe(changesInput);
  for(const row of before.snapshots) expect(after.snapshots.find(r=>r.id===row.id)).toEqual(row);
  for(const row of before.categories) expect(after.categories.find(r=>r.id===row.id)).toEqual(row);
  expect(after.snapshots.length).toBe(before.snapshots.length+1);
  evidence.comparisons.push({path,before,after,changesInput});
});
it.each([null,{},[], "opaque", 42, {interval:{dueMileage:"bad",dueDate:null}}, {interval:{dueMileage:5000,dueDate:"2027-01-01T00:00:00.000Z"}}])("captures alternate persisted shape %#",async(value)=>{
  await save(value); const observed=await capture();
  evidence.comparisons.push({shape:value,observed});
  expect(observed.persisted.calculation_metadata).toEqual(value);
});