import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import * as loader from "../routes/maintenance";
import * as maintenance from "../lib/maintenanceEngine";
import * as health from "../lib/healthEngine";
const loadSpy=vi.spyOn(loader,"load"), maintenanceSpy=vi.spyOn(maintenance,"calculateMaintenance"), healthSpy=vi.spyOn(health,"calculateHealth");
let fixture:Awaited<ReturnType<typeof createPhase1Database>>, server:Server, db:typeof import("@workspace/db"), origin:string, original:any, recordId:string;
const bike="opaque-bike",owner="opaque-owner",manifest:any={pairs:[]};
async function call(path:string,method="GET",body?:unknown) {
  const r=await fetch(`${origin}/api${path}`,{method,headers:{...fixture.auth(owner),"content-type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:r.status,body:await r.json()};
}
async function save(value:unknown) {
  await db.pool.query("update maintenance_records set calculation_metadata=$1::jsonb where id=$2",[value===null?null:JSON.stringify(value),recordId]);
}
async function capture() {
  const start=healthSpy.mock.calls.length;
  const response=await call(`/motorcycles/${bike}/health`);
  const result=maintenanceSpy.mock.results.at(-1)!;
  return {
    loaded:structuredClone(await loadSpy.mock.results.at(-1)!.value),
    maintenanceInput:structuredClone(maintenanceSpy.mock.calls.at(-1)![0]),
    maintenance:result.type==="throw"?null:structuredClone(result.value),
    maintenanceError:result.type==="throw"?{name:result.value.name,message:result.value.message}:null,
    v9Input:healthSpy.mock.calls.length===start?null:structuredClone(healthSpy.mock.calls.at(-1)![0]),
    v9Result:healthSpy.mock.calls.length===start?null:structuredClone(healthSpy.mock.results.at(-1)!.value),
    response,
    records:(await db.pool.query("select *,calculation_metadata is null as sql_null from maintenance_records where motorcycle_id=$1 order by id",[bike])).rows,
    snapshots:(await db.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id",[bike])).rows,
    categories:(await db.pool.query("select * from health_category_results where snapshot_id in(select id from health_snapshots where motorcycle_id=$1) order by id",[bike])).rows,
  };
}
beforeAll(async()=>{
  fixture=await createPhase1Database();db=await import("@workspace/db");
  const {default:app}=await import("../app");
  server=createServer(app).listen(0);await new Promise<void>(r=>server.once("listening",r));
  origin=`http://127.0.0.1:${(server.address() as any).port}`;
  expect((await call("/account/bootstrap","POST",{email:"opaque@example.invalid"})).status).toBe(200);
  await db.pool.query("update motorcycle_configurations set engine_size='500 cc' where id=$1",[catalogMotorcycle().configurationId]);
  expect((await call("/motorcycles","POST",{...catalogMotorcycle(),id:bike,currentMileage:1000})).status).toBe(201);
  const c=(await db.pool.query("select c.* from motorcycle_configurations c join motorcycles m on m.configuration_id=c.id where m.id=$1",[bike])).rows[0];
  const applicability={manufacturer:c.manufacturer,model:c.model,modelYear:c.model_year,engineSize:c.engine_size,variant:c.variant,market:c.market,language:c.language};
  await db.pool.query(`insert into motorcycle_sources(id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
    values('opaque-source','OWNER_MANUAL','Manual',$1,$2,$3,$4,$5,$6,$7,'URL_RETRIEVED',$8,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://opaque.invalid/manual')`,
  [c.manufacturer,c.model,c.model_year,c.engine_size,c.variant,c.market,c.language,"d".repeat(64)]);
  await db.pool.query(`insert into manufacturer_source_versions(id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
    values('opaque-version','opaque-source',1,$1,'SHA256','ACTIVE','OFFICIAL_SOURCE')`,["d".repeat(64)]);
  const rule={schemaVersion:1,kind:"maintenance_rule",ruleKey:"opaque-rule",item:{key:"brake",label:"Brake inspection"},action:"inspect",
    interval:{mileageKm:5000,months:12,semantics:"mileage_or_time",resetPolicy:"theoretical_schedule",anchorDate:"2026-01-01T00:00:00.000Z"}};
  await db.pool.query(`insert into manufacturer_facts(id,source_id,source_version_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
    values('opaque-fact','opaque-source','opaque-version','maintenance_rule',$1,$2,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,[JSON.stringify(applicability),JSON.stringify(rule)]);
  vi.useFakeTimers({toFake:["Date"]});vi.setSystemTime(new Date("2026-10-03T12:00:00.000Z"));
  const overview=await call(`/motorcycles/${bike}/maintenance`);expect(overview.status).toBe(200);
  const item=overview.body.items[0];
  const completion=await call(`/motorcycles/${bike}/maintenance/complete`,"POST",{
    operationId:"opaque-complete",ruleId:item.ruleId,ruleKey:item.ruleKey,eventKey:item.eventKey,
    expectedRevision:overview.body.motorcycle.revision,applicability:overview.body.applicability,
    completionMileage:1000,completionDate:"2026-10-03T11:00:00.000Z",performedWork:"Inspection",
  });
  expect(completion.status,JSON.stringify(completion.body)).toBe(201);
  const record=(await db.pool.query("select * from maintenance_records where completion_operation_id='opaque-complete'")).rows[0];
  recordId=record.id;original=record.calculation_metadata;manifest.origin={rule,record};
});
afterAll(async()=>{
  await mkdir("../../docs/evidence",{recursive:true});
  await writeFile("../../docs/evidence/calculation-metadata-opaque-shapes.json",JSON.stringify(manifest,null,2));
  vi.useRealTimers();vi.restoreAllMocks();
  if(server?.listening)await new Promise<void>(r=>server.close(()=>r()));
  await fixture?.destroy();
});
type Case={name:string;make:(m:any)=>any;effect:"same"|"insufficient"|"overdue"|"error"};
const cases:Case[]=[
  {name:"SQL NULL root",make:()=>null,effect:"insufficient"},
  {name:"empty object",make:()=>({}),effect:"insufficient"},
  {name:"empty array",make:()=>[],effect:"insufficient"},
  {name:"string root",make:()=>"opaque",effect:"insufficient"},
  {name:"number root",make:()=>42,effect:"insufficient"},
  {name:"boolean root",make:()=>false,effect:"insufficient"},
  {name:"unknown root key",make:m=>({...m,extra:"opaque"}),effect:"same"},
  {name:"nested unknown object",make:m=>({...m,extra:{evidence:{verification:"VERIFIED",health:100}}}),effect:"same"},
  {name:"nested unknown array",make:m=>({...m,extra:[{ruleKey:"other",interval:{dueMileage:0}},null,[]]}),effect:"same"},
  {name:"interval unknown child",make:m=>({...m,interval:{...m.interval,extra:{dueMileage:0}}}),effect:"same"},
  {name:"output unknown child",make:m=>({...m,output:{...m.output,extra:["OVERDUE"]}}),effect:"same"},
  {name:"partial interval",make:m=>({...m,interval:{dueMileage:m.interval.dueMileage}}),effect:"insufficient"},
  {name:"partial output",make:m=>({...m,output:{eventKey:m.output.eventKey}}),effect:"same"},
  {name:"metadata ruleKey contradiction",make:m=>({...m,ruleKey:"other-rule"}),effect:"same"},
  {name:"metadata eventKey contradiction",make:m=>({...m,output:{...m.output,eventKey:"other:occurrence:99"}}),effect:"same"},
  {name:"metadata status contradiction",make:m=>({...m,output:{...m.output,status:"INSUFFICIENT_EVIDENCE"}}),effect:"same"},
  {name:"metadata resetPolicy contradiction",make:m=>({...m,resetPolicy:"completion"}),effect:"same"},
  {name:"current shape extra nested child",make:m=>({...m,extra:{nested:{extra:[1,"two",null]}}}),effect:"same"},
  {name:"invalid mileage child",make:m=>({...m,interval:{...m.interval,dueMileage:"bad"}}),effect:"insufficient"},
  {name:"invalid date string",make:m=>({...m,interval:{...m.interval,dueDate:"bad"}}),effect:"insufficient"},
  {name:"null interval",make:m=>({...m,interval:null}),effect:"insufficient"},
  {name:"empty array interval",make:m=>({...m,interval:[]}),effect:"insufficient"},
  {name:"empty output",make:m=>({...m,output:{}}),effect:"same"},
  {name:"interval-only partial object",make:m=>({interval:m.interval}),effect:"same"},
  {name:"opaque array in consumed date",make:m=>({...m,interval:{...m.interval,dueDate:["2020-01-01T00:00:00.000Z"]}}),effect:"overdue"},
  {name:"noncoercible object in consumed date",make:m=>({...m,interval:{...m.interval,dueDate:{toString:null}}}),effect:"error"},
  {name:"equal shape control",make:m=>m,effect:"same"},
];
it.each(cases)("$name",async({name,make,effect})=>{
  await save(original);const before=await capture();expect(before.response.status).toBe(200);
  const mutated=make(structuredClone(original));await save(mutated);const after=await capture();
  if(effect==="error"){
    expect(after.response.status).toBe(503);expect(after.v9Input).toBeNull();expect(after.v9Result).toBeNull();
    expect(after.maintenanceError?.name).toBe("TypeError");
    expect(after.snapshots).toStrictEqual(before.snapshots);
  }else{
    expect(after.response.status).toBe(200);
    if(!before.v9Input || !after.v9Input || !after.maintenance) throw new Error("Successful Health response must have complete causal captures");
    if(effect==="same"){
      expect(after.v9Input).toStrictEqual(before.v9Input);
      expect(after.v9Result).toStrictEqual(before.v9Result);
      expect(after.response).toStrictEqual(before.response);
    }else{
      expect(after.v9Input).not.toStrictEqual(before.v9Input);
      expect(after.maintenance.items[0].status).toBe(effect==="insufficient"?"INSUFFICIENT_EVIDENCE":"OVERDUE");
      expect(after.v9Input.currentMileage).toBe(before.v9Input.currentMileage);
      expect(after.v9Input.conflicts).toStrictEqual(before.v9Input.conflicts);
      expect(after.v9Input.uncertaintyEvents).toBe(before.v9Input.uncertaintyEvents);
    }
    expect(after.snapshots.length-before.snapshots.length).toBe(name==="equal shape control"?0:1);
  }
  for(const row of before.snapshots)expect(after.snapshots.find(r=>r.id===row.id)).toStrictEqual(row);
  for(const row of before.categories)expect(after.categories.find(r=>r.id===row.id)).toStrictEqual(row);
  expect({...after.records[0],calculation_metadata:null,sql_null:null}).toStrictEqual({...before.records[0],calculation_metadata:null,sql_null:null});
  manifest.pairs.push({name,effect,originalMetadata:original,mutatedMetadata:mutated,before,after,priorRowsEqual:true,
    newRows:after.snapshots.filter(r=>!before.snapshots.some(b=>b.id===r.id))});
});