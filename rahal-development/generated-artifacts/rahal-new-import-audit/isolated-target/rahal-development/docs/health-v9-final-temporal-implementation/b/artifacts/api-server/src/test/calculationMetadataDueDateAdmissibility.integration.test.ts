import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import * as loader from "../routes/maintenance";
import * as maintenance from "../lib/maintenanceEngine";
import * as health from "../lib/healthEngine";
const loads=vi.spyOn(loader,"load"), calculations=vi.spyOn(maintenance,"calculateMaintenance"), healthCalls=vi.spyOn(health,"calculateHealth");
let fixture:Awaited<ReturnType<typeof createPhase1Database>>, server:Server, db:typeof import("@workspace/db"), origin:string, original:any, id:string;
const bike="date-admit-bike", owner="date-admit-owner", manifest:any={pairs:[]};
async function call(path:string,method="GET",body?:unknown){
  const r=await fetch(`${origin}/api${path}`,{method,headers:{...fixture.auth(owner),"content-type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:r.status,body:await r.json()};
}
async function records(){return (await db.pool.query("select * from maintenance_records where motorcycle_id=$1 order by id",[bike])).rows;}
async function save(metadata:any){await db.pool.query("update maintenance_records set calculation_metadata=$1::jsonb where id=$2",[JSON.stringify(metadata),id]);}
function runtime(value:any){
  const result:any={type:Array.isArray(value)?"array":value===null?"null":typeof value,truthy:Boolean(value)};
  try{const n=Date.parse(value);result.parse=Number.isNaN(n)?"NaN":n;}catch(e:any){result.parseError={name:e.name,message:e.message};}
  try{const d=new Date(value);result.constructed=Number.isNaN(d.getTime())?"Invalid Date":d.toISOString();}catch(e:any){result.constructError={name:e.name,message:e.message};}
  return result;
}
async function capture(){
  const count=healthCalls.mock.calls.length;
  const response=await call(`/motorcycles/${bike}/health`);
  const m=calculations.mock.results.at(-1)!;
  return {response,loaded:structuredClone(await loads.mock.results.at(-1)!.value),
    maintenanceInput:structuredClone(calculations.mock.calls.at(-1)![0]),
    maintenance:m.type==="throw"?null:structuredClone(m.value),
    error:m.type==="throw"?{name:m.value.name,message:m.value.message}:null,
    v9Executions:healthCalls.mock.calls.length-count,
    v9Input:count===healthCalls.mock.calls.length?null:structuredClone(healthCalls.mock.calls.at(-1)![0]),
    v9Result:count===healthCalls.mock.calls.length?null:structuredClone(healthCalls.mock.results.at(-1)!.value),
    records:await records(),
    snapshots:(await db.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id",[bike])).rows,
    categories:(await db.pool.query("select * from health_category_results where snapshot_id in(select id from health_snapshots where motorcycle_id=$1) order by id",[bike])).rows};
}
beforeAll(async()=>{
  fixture=await createPhase1Database();db=await import("@workspace/db");
  const {default:app}=await import("../app");server=createServer(app).listen(0);await new Promise<void>(r=>server.once("listening",r));
  origin=`http://127.0.0.1:${(server.address() as any).port}`;
  expect((await call("/account/bootstrap","POST",{email:"date-admit@example.invalid"})).status).toBe(200);
  await db.pool.query("update motorcycle_configurations set engine_size='500 cc' where id=$1",[catalogMotorcycle().configurationId]);
  expect((await call("/motorcycles","POST",{...catalogMotorcycle(),id:bike,currentMileage:1000})).status).toBe(201);
  const c=(await db.pool.query("select c.* from motorcycle_configurations c join motorcycles m on m.configuration_id=c.id where m.id=$1",[bike])).rows[0];
  const applicability={manufacturer:c.manufacturer,model:c.model,modelYear:c.model_year,engineSize:c.engine_size,variant:c.variant,market:c.market,language:c.language};
  await db.pool.query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
    values('date-source','OWNER_MANUAL','Manual',$1,$2,$3,$4,$5,$6,$7,'URL_RETRIEVED',$8,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://date.invalid/manual')`,
  [c.manufacturer,c.model,c.model_year,c.engine_size,c.variant,c.market,c.language,"e".repeat(64)]);
  await db.pool.query(`insert into manufacturer_source_versions(id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
    values('date-version','date-source',1,$1,'SHA256','ACTIVE','OFFICIAL_SOURCE')`,["e".repeat(64)]);
  const rule={schemaVersion:1,kind:"maintenance_rule",ruleKey:"date-rule",item:{key:"brake",label:"Brake inspection"},action:"inspect",
    interval:{mileageKm:5000,months:12,resetPolicy:"theoretical_schedule",anchorDate:"2026-01-01T00:00:00.000Z"}};
  await db.pool.query(`insert into manufacturer_facts(id,source_id,source_version_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
    values('date-fact','date-source','date-version','maintenance_rule',$1,$2,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,[JSON.stringify(applicability),JSON.stringify(rule)]);
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(new Date("2026-10-03T12:00:00.000Z"));
  const overview=await call(`/motorcycles/${bike}/maintenance`);expect(overview.status).toBe(200);const item=overview.body.items[0];
  expect((await call(`/motorcycles/${bike}/maintenance/complete`,"POST",{
    operationId:"date-complete",ruleId:item.ruleId,ruleKey:item.ruleKey,eventKey:item.eventKey,
    expectedRevision:overview.body.motorcycle.revision,applicability:overview.body.applicability,
    completionMileage:1000,completionDate:"2026-10-03T11:00:00.000Z",performedWork:"Inspection",
  })).status).toBe(201);
  const row=(await records())[0];id=row.id;original=row.calculation_metadata;manifest.origin={rule,record:row};
});
afterAll(async()=>{
  await mkdir("../../docs/evidence",{recursive:true});
  await writeFile("../../docs/evidence/calculation-metadata-due-date-admissibility.json",JSON.stringify(manifest,null,2));
  vi.useRealTimers();vi.restoreAllMocks();if(server?.listening)await new Promise<void>(r=>server.close(()=>r()));await fixture?.destroy();
});
const cases:[string,any,"overdue"|"insufficient"|"error"|"same"][]=[
  ["ISO UTC","2020-01-01T00:00:00.000Z","overdue"],
  ["ISO explicit offset","2020-01-01T00:00:00+03:00","overdue"],
  ["date-only","2020-01-01","overdue"],
  ["numeric string","1577836800000","insufficient"],
  ["integer epoch",1577836800000,"insufficient"],
  ["decimal",1.5,"overdue"],
  ["boolean true",true,"insufficient"],
  ["null",null,"insufficient"],
  ["empty string","","insufficient"],
  ["empty array",[],"insufficient"],
  ["one-element ISO array",["2020-01-01T00:00:00.000Z"],"overdue"],
  ["multi-element date array",["2020-01-01","2021-01-01"],"insufficient"],
  ["ordinary object",{date:"2020-01-01T00:00:00.000Z"},"insufficient"],
  ["object with toString",{toString:"2020-01-01T00:00:00.000Z"},"error"],
  ["object with null toString",{toString:null},"error"],
  ["malformed string","not-a-date","insufficient"],
  ["very large number",1e100,"insufficient"],
  ["negative number",-1,"overdue"],
  ["boolean false",false,"insufficient"],
  ["zero",0,"insufficient"],
  ["absent member",undefined,"insufficient"],
  ["actual writer equal-value control","2027-01-01T00:00:00.000Z","same"],
];
it.each(cases)("%s",async(name,value,effect)=>{
  await save(original);const before=await capture();expect(before.response.status).toBe(200);
  const metadata=structuredClone(original);
  if(value===undefined)delete metadata.interval.dueDate;else metadata.interval.dueDate=value;
  await save(metadata);const storedBeforeRead=await records();const after=await capture();
  expect(after.records).toStrictEqual(storedBeforeRead);
  for(const r of before.snapshots)expect(after.snapshots.find(a=>a.id===r.id)).toStrictEqual(r);
  for(const r of before.categories)expect(after.categories.find(a=>a.id===r.id)).toStrictEqual(r);
  if(effect==="error"){
    expect(after.response.status).toBe(503);expect(after.v9Executions).toBe(0);
    expect(after.v9Input).toBeNull();expect(after.v9Result).toBeNull();
    expect(after.error?.name).toBe("TypeError");expect(after.snapshots).toStrictEqual(before.snapshots);
  }else{
    expect(after.response.status).toBe(200);expect(after.v9Executions).toBe(1);
    if(!after.v9Input || !after.v9Result || !after.maintenance)throw new Error("Missing fresh causal material");
    expect(after.maintenance.items[0].status).toBe(effect==="same"?"UPCOMING":effect==="overdue"?"OVERDUE":"INSUFFICIENT_EVIDENCE");
    if(effect==="same")expect(after.v9Input).toStrictEqual(before.v9Input);
    else expect(after.v9Input).not.toStrictEqual(before.v9Input);
    // Characterize actual behavior: invalid-anchor insufficiency still runs V9
    // and persists today. Do not pretend candidate fail-closed policy exists.
    expect(after.snapshots.length-before.snapshots.length).toBe(effect==="same"?0:1);
  }
  manifest.pairs.push({name,effect,rawMetadata:metadata,runtime:runtime(value),before,after,storedBeforeRead,
    newRows:after.snapshots.filter(a=>!before.snapshots.some(b=>b.id===a.id)),priorRowsPreserved:true,metadataPreservedDuringRead:true});
});