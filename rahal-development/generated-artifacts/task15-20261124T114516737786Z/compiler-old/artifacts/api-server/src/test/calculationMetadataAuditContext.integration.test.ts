import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import * as loader from "../routes/maintenance";
import * as maintenance from "../lib/maintenanceEngine";
import * as health from "../lib/healthEngine";
const loadSpy = vi.spyOn(loader, "load");
const maintenanceSpy = vi.spyOn(maintenance, "calculateMaintenance");
const healthSpy = vi.spyOn(health, "calculateHealth");
let fixture: Awaited<ReturnType<typeof createPhase1Database>>, server: Server;
let db: typeof import("@workspace/db"), origin: string, recordId: string, original: any;
const bike = "audit-context-bike", owner = "audit-context-owner";
const manifest: any = { origin: {}, pairs: [] };
async function call(path: string, method = "GET", body?: unknown) {
  const r = await fetch(`${origin}/api${path}`, {method,headers:{...fixture.auth(owner),"content-type":"application/json"},body:body === undefined ? undefined : JSON.stringify(body)});
  return { status:r.status, body:await r.json() };
}
async function save(metadata: unknown) {
  await db.pool.query("update maintenance_records set calculation_metadata=$1::jsonb where id=$2", [JSON.stringify(metadata),recordId]);
}
async function capture() {
  const response = await call(`/motorcycles/${bike}/health`);
  expect(response.status).toBe(200);
  return {
    loader:structuredClone(await loadSpy.mock.results.at(-1)!.value),
    maintenanceInput:structuredClone(maintenanceSpy.mock.calls.at(-1)![0]),
    maintenanceProjection:structuredClone(maintenanceSpy.mock.results.at(-1)!.value),
    v9Input:structuredClone(healthSpy.mock.calls.at(-1)![0]),
    v9Result:structuredClone(healthSpy.mock.results.at(-1)!.value),response,
    snapshots:(await db.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id",[bike])).rows,
    categories:(await db.pool.query("select * from health_category_results where snapshot_id in(select id from health_snapshots where motorcycle_id=$1) order by id",[bike])).rows,
    records:(await db.pool.query("select * from maintenance_records where motorcycle_id=$1 order by id",[bike])).rows,
  };
}
// Remove only the four reviewed audit leaves for an intermediate comparison.
// This is a test assertion projection, not an identity serializer.
function withoutAuditLeaves(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value, (key, child) => {
    if(key !== "calculationMetadata" || !child) return child;
    const {currentMileage,currentDate,warningThreshold,output,...rest}=child;
    const {status,...outputRest}=output ?? {};
    return {...rest,...(output === undefined ? {} : {output:outputRest})};
  }));
}
beforeAll(async()=>{
  fixture=await createPhase1Database(); db=await import("@workspace/db");
  const {default:app}=await import("../app");
  server=createServer(app).listen(0); await new Promise<void>(r=>server.once("listening",r));
  origin=`http://127.0.0.1:${(server.address() as any).port}`;
  expect((await call("/account/bootstrap","POST",{email:"audit-context@example.invalid"})).status).toBe(200);
  await db.pool.query("update motorcycle_configurations set engine_size='500 cc' where id=$1",[catalogMotorcycle().configurationId]);
  expect((await call("/motorcycles","POST",{...catalogMotorcycle(),id:bike,currentMileage:4750})).status).toBe(201);
  const c=(await db.pool.query("select c.* from motorcycle_configurations c join motorcycles m on m.configuration_id=c.id where m.id=$1",[bike])).rows[0];
  const applicability={manufacturer:c.manufacturer,model:c.model,modelYear:c.model_year,engineSize:c.engine_size,variant:c.variant,market:c.market,language:c.language};
  await db.pool.query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
    values('audit-source','OWNER_MANUAL','Manual',$1,$2,$3,$4,$5,$6,$7,'URL_RETRIEVED',$8,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://audit.invalid/manual')`,
  [c.manufacturer,c.model,c.model_year,c.engine_size,c.variant,c.market,c.language,"b".repeat(64)]);
  await db.pool.query(`insert into manufacturer_source_versions(id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
    values('audit-version','audit-source',1,$1,'SHA256','ACTIVE','OFFICIAL_SOURCE')`,["b".repeat(64)]);
  await db.pool.query(`insert into manufacturer_facts(id,source_id,source_version_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
    values('audit-fact','audit-source','audit-version','maintenance_rule',$1,$2,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
  [JSON.stringify(applicability),JSON.stringify({schemaVersion:1,kind:"maintenance_rule",ruleKey:"audit-rule",item:{key:"brake",label:"Brake inspection"},action:"inspect",interval:{mileageKm:5000,resetPolicy:"theoretical_schedule"}})]);
  vi.useFakeTimers({toFake:["Date"]}); vi.setSystemTime(new Date("2026-10-03T12:02:00.000Z"));
  const overview=await call(`/motorcycles/${bike}/maintenance`);
  expect(overview.status).toBe(200);
  const item=overview.body.items[0];
  expect(item).toMatchObject({status:"APPROACHING",warningThreshold:250});
  const completion=await call(`/motorcycles/${bike}/maintenance/complete`,"POST",{
    operationId:"audit-complete",ruleId:item.ruleId,ruleKey:item.ruleKey,eventKey:item.eventKey,
    expectedRevision:overview.body.motorcycle.revision,applicability:overview.body.applicability,
    completionMileage:4750,completionDate:"2026-10-03T11:00:00.000Z",performedWork:"Inspection",
  });
  expect(completion.status,JSON.stringify(completion.body)).toBe(201);
  const row=(await db.pool.query("select * from maintenance_records where completion_operation_id='audit-complete'")).rows[0];
  recordId=row.id; original=row.calculation_metadata;
  expect(original).toMatchObject({currentMileage:4750,currentDate:"2026-10-03T12:02:00.000Z",warningThreshold:250,output:{status:"APPROACHING"}});
  manifest.origin={originalMetadata:original,commandItem:item,record:row};
  // Simulate later observation in disposable data, not an odometer command test.
  await db.pool.query("update motorcycles set current_mileage=4800 where id=$1",[bike]);
  vi.setSystemTime(new Date("2026-10-03T12:06:00.000Z"));
});
afterAll(async()=>{
  await mkdir("../../docs/evidence",{recursive:true});
  await writeFile("../../docs/evidence/calculation-metadata-audit-context.json",JSON.stringify(manifest,null,2));
  vi.useRealTimers();vi.restoreAllMocks();
  if(server?.listening) await new Promise<void>(r=>server.close(()=>r()));
  await fixture?.destroy();
});
const cases:[string,unknown,boolean][]=[
  ["currentMileage",4750,false],["currentMileage",1000,true],["currentMileage",9000,true],
  ["currentDate","2026-10-03T12:02:00.000Z",false],["currentDate","2025-10-03T12:02:00.000Z",true],["currentDate","2026-10-03T12:06:00.000Z",true],
  ["warningThreshold",250,false],["warningThreshold",50,true],["warningThreshold",500,true],
  ["output.status","APPROACHING",false],["output.status","OVERDUE",true],["output.status","INSUFFICIENT_EVIDENCE",true],
];
it.each(cases)("isolates %s = %s",async(path,value,changed)=>{
  await save(original);const before=await capture();
  const mutated=structuredClone(original);
  if(path === "output.status") mutated.output.status=value;else mutated[path]=value;
  await save(mutated);const after=await capture();
  // Primary oracle: unchanged complete arguments, not score/hash/result equality.
  expect(after.v9Input).toEqual(before.v9Input);
  expect(withoutAuditLeaves(after.maintenanceProjection)).toEqual(withoutAuditLeaves(before.maintenanceProjection));
  expect(after.v9Result).toEqual(before.v9Result);
  expect(after.response).toEqual(before.response);
  expect(after.v9Input.currentMileage).toBe(4800);
  expect(after.v9Input.asOf.toISOString()).toBe("2026-10-03T12:06:00.000Z");
  expect(after.maintenanceProjection.items[0].status).toBe("UPCOMING");
  expect(after.maintenanceProjection.items[0].lastCompletion.id).toBe(recordId);
  expect(after.snapshots.length-before.snapshots.length).toBe(changed?1:0);
  for(const row of before.snapshots) expect(after.snapshots.find(r=>r.id===row.id)).toEqual(row);
  for(const row of before.categories) expect(after.categories.find(r=>r.id===row.id)).toEqual(row);
  const originalRecord={...before.records[0],calculation_metadata:null};
  expect({...after.records[0],calculation_metadata:null}).toEqual(originalRecord);
  const newRows=after.snapshots.filter(r=>!before.snapshots.some(b=>b.id===r.id));
  manifest.pairs.push({path,originalMetadata:original,mutatedMetadata:mutated,before,after,newRows,
    priorRowsPreserved:true,completeV9InputEqual:true,changed});
});