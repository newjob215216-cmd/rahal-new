import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import * as loader from "../routes/maintenance";
import * as maintenance from "../lib/maintenanceEngine";
import * as health from "../lib/healthEngine";
const loadSpy=vi.spyOn(loader,"load"), maintenanceSpy=vi.spyOn(maintenance,"calculateMaintenance"), healthSpy=vi.spyOn(health,"calculateHealth");
let fixture:Awaited<ReturnType<typeof createPhase1Database>>, server:Server, db:typeof import("@workspace/db"), origin:string;
const bike="reset-bike",owner="reset-owner",policies=["completion","theoretical_schedule"] as const;
const originals:Record<string,any>={},manifest:any={originals,pairs:[]};
async function call(path:string,method="GET",body?:unknown) {
  const r=await fetch(`${origin}/api${path}`,{method,headers:{...fixture.auth(owner),"content-type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:r.status,body:await r.json()};
}
async function save(policy:string,metadata:unknown) {
  await db.pool.query("update maintenance_records set calculation_metadata=$1::jsonb where id=$2",[JSON.stringify(metadata),originals[policy].record.id]);
}
async function capture() {
  const response=await call(`/motorcycles/${bike}/health`);expect(response.status).toBe(200);
  return {
    loaded:structuredClone(await loadSpy.mock.results.at(-1)!.value),
    maintenanceInput:structuredClone(maintenanceSpy.mock.calls.at(-1)![0]),
    maintenance:structuredClone(maintenanceSpy.mock.results.at(-1)!.value),
    v9Input:structuredClone(healthSpy.mock.calls.at(-1)![0]),
    v9Result:structuredClone(healthSpy.mock.results.at(-1)!.value),response,
    records:(await db.pool.query("select * from maintenance_records where motorcycle_id=$1 order by id",[bike])).rows,
    snapshots:(await db.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id",[bike])).rows,
    categories:(await db.pool.query("select * from health_category_results where snapshot_id in(select id from health_snapshots where motorcycle_id=$1) order by id",[bike])).rows,
  };
}
function withoutMetadataReset(value:unknown) {
  return JSON.parse(JSON.stringify(value,(key,child)=>{
    if(key!=="calculationMetadata" || !child)return child;
    const {resetPolicy,...rest}=child;return rest;
  }));
}
beforeAll(async()=>{
  fixture=await createPhase1Database();db=await import("@workspace/db");
  const {default:app}=await import("../app");
  server=createServer(app).listen(0);await new Promise<void>(r=>server.once("listening",r));
  origin=`http://127.0.0.1:${(server.address() as any).port}`;
  expect((await call("/account/bootstrap","POST",{email:"reset@example.invalid"})).status).toBe(200);
  await db.pool.query("update motorcycle_configurations set engine_size='500 cc' where id=$1",[catalogMotorcycle().configurationId]);
  expect((await call("/motorcycles","POST",{...catalogMotorcycle(),id:bike,currentMileage:1000})).status).toBe(201);
  const c=(await db.pool.query("select c.* from motorcycle_configurations c join motorcycles m on m.configuration_id=c.id where m.id=$1",[bike])).rows[0];
  const applicability={manufacturer:c.manufacturer,model:c.model,modelYear:c.model_year,engineSize:c.engine_size,variant:c.variant,market:c.market,language:c.language};
  await db.pool.query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
    values('reset-source','OWNER_MANUAL','Manual',$1,$2,$3,$4,$5,$6,$7,'URL_RETRIEVED',$8,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://reset.invalid/manual')`,
  [c.manufacturer,c.model,c.model_year,c.engine_size,c.variant,c.market,c.language,"c".repeat(64)]);
  await db.pool.query(`insert into manufacturer_source_versions(id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
    values('reset-version','reset-source',1,$1,'SHA256','ACTIVE','OFFICIAL_SOURCE')`,["c".repeat(64)]);
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(new Date("2026-10-03T12:00:00.000Z"));
  for(const policy of policies) {
    const rule={schemaVersion:1,kind:"maintenance_rule",ruleKey:`reset-${policy}`,item:{key:"brake",label:"Brake inspection"},action:"inspect",
      interval:{mileageKm:5000,months:6,semantics:"mileage_or_time",resetPolicy:policy,anchorDate:"2026-01-01T00:00:00.000Z"}};
    await db.pool.query(`insert into manufacturer_facts(id,source_id,source_version_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
      values($1,'reset-source','reset-version','maintenance_rule',$2,$3,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,[rule.ruleKey,JSON.stringify(applicability),JSON.stringify(rule)]);
    const overview=await call(`/motorcycles/${bike}/maintenance`);expect(overview.status).toBe(200);
    const item=overview.body.items.find((i:any)=>i.ruleKey===rule.ruleKey);expect(item).toBeTruthy();
    const completion=await call(`/motorcycles/${bike}/maintenance/complete`,"POST",{
      operationId:rule.ruleKey,ruleId:item.ruleId,ruleKey:item.ruleKey,eventKey:item.eventKey,
      expectedRevision:overview.body.motorcycle.revision,applicability:overview.body.applicability,
      completionMileage:1000,completionDate:"2026-10-03T11:00:00.000Z",performedWork:"Inspection",
    });
    expect(completion.status,JSON.stringify(completion.body)).toBe(201);
    const record=(await db.pool.query("select * from maintenance_records where completion_operation_id=$1",[rule.ruleKey])).rows[0];
    expect(record.calculation_metadata).not.toHaveProperty("resetPolicy");
    originals[policy]={rule,record};
  }
});
afterAll(async()=>{
  await mkdir("../../docs/evidence",{recursive:true});
  await writeFile("../../docs/evidence/calculation-metadata-reset-policy.json",JSON.stringify(manifest,null,2));
  vi.useRealTimers();vi.restoreAllMocks();
  if(server?.listening)await new Promise<void>(r=>server.close(()=>r()));
  await fixture?.destroy();
});
for(const policy of policies) {
  it.each(["agree","contradiction","absent","null","equal-control"])("%s with authoritative "+policy,async(mode)=>{
    for(const p of policies)await save(p,originals[p].record.calculation_metadata);
    const original=originals[policy].record.calculation_metadata;
    const beforeMetadata=mode==="equal-control"?{...original,resetPolicy:policy}:structuredClone(original);
    await save(policy,beforeMetadata);const before=await capture();
    const mutated={...original};
    if(mode==="agree" || mode==="equal-control")mutated.resetPolicy=policy;
    if(mode==="contradiction")mutated.resetPolicy=policy==="completion"?"theoretical_schedule":"completion";
    if(mode==="null")mutated.resetPolicy=null;
    await save(policy,mutated);const after=await capture();
    expect(after.v9Input).toStrictEqual(before.v9Input);
    expect(withoutMetadataReset(after.maintenance)).toStrictEqual(withoutMetadataReset(before.maintenance));
    expect(after.v9Result).toStrictEqual(before.v9Result);
    expect(after.response).toStrictEqual(before.response);
    const item=after.maintenance.items.find((i:{ruleKey:string})=>i.ruleKey===`reset-${policy}`)!;
    expect(item.lastCompletion?.id).toBe(originals[policy].record.id);
    expect(item.dueMileage).toBe(policy==="completion"?6000:10000);
    expect(item.dueDate).toBe(policy==="completion"?"2027-04-03T11:00:00.000Z":"2027-01-01T00:00:00.000Z");
    for(const row of before.snapshots)expect(after.snapshots.find(r=>r.id===row.id)).toStrictEqual(row);
    for(const row of before.categories)expect(after.categories.find(r=>r.id===row.id)).toStrictEqual(row);
    for(const row of before.records)expect({...after.records.find(r=>r.id===row.id),calculation_metadata:null}).toStrictEqual({...row,calculation_metadata:null});
    const newRows=after.snapshots.filter(r=>!before.snapshots.some(b=>b.id===r.id));
    expect(newRows.length).toBe(["agree","contradiction","null"].includes(mode)?1:0);
    manifest.pairs.push({policy,mode,authoritativeRule:originals[policy].rule,originalMetadata:original,beforeMetadata,mutatedMetadata:mutated,
      before,after,currentItem:item,selectedCompletion:item.lastCompletion,newRows,priorRowsEqual:true});
  });
}