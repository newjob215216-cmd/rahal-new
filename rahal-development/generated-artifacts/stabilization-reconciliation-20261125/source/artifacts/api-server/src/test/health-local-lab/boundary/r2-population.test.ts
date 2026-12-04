import {beforeAll,afterAll,it,expect} from "vitest";
import pg from "pg";
import fs from "node:fs";
import {collect,account,assemble,type Frame} from "../r2-population/observer";
import {seed,expected} from "../r2-population/fixtures";
import {createHealthTransactionExecutor} from "../../../../../../lib/db/src/healthTransactionDisposition";
import {lockExistingHealthOwner} from "../../../lib/healthPublicationOwner";
import {readHealthAccess,readHealthEpoch,committedHealthValue} from "../../../lib/healthProtectedRead";

const c = JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG!,"utf8"));
const admin = new pg.Client({...c,user:c.adminUser,password:c.adminPassword,ssl:false,
  statement_timeout:5000,application_name:"r2-synthetic-observer"});
const pool = new pg.Pool({host:c.host,port:c.port,database:c.database,user:c.user,password:c.password,
  ssl:false,max:1,statement_timeout:5000,connectionTimeoutMillis:2000});
const nativeErrors:string[] = [];
admin.on("error",e=>nativeErrors.push((e as Error & { code?: string }).code ?? "client-error"));
pool.on("error",e=>nativeErrors.push((e as any).code ?? "pool-error"));
let frame:Frame;
beforeAll(async()=>{
  // Native guard is installed by the existing setup before these connections.
  const escaped = new pg.Client({host:"127.0.0.1",database:c.database,user:c.user});
  expect(()=>escaped.connect()).toThrow("Native target escape");
  await admin.connect();
  const identity = (await admin.query(`select current_database() database,current_user role,
    (pg_control_system()).system_identifier::text system_id,
    current_setting('data_directory') data_directory,
    current_setting('unix_socket_directories') socket,
    current_setting('listen_addresses') listeners,inet_server_addr() address,
    current_setting('server_version_num') server_version`)).rows[0];
  expect(identity).toMatchObject({database:"phase2_test_qualification",role:c.adminUser,
    system_id:c.systemId,data_directory:`${c.host}/data`,socket:c.host,listeners:"",address:null});
  console.log("R2_IDENTITY",JSON.stringify(identity)); // Before any fixture write.
  await seed(admin);
  frame = (await collect(admin,4)).frame;
});
afterAll(async()=>{
  await admin.end();
  await pool.end();
  expect(nativeErrors).toEqual([]);
  console.log("R2_CLIENT_DISPOSAL",JSON.stringify({adminEnded:true,poolEnded:true,nativeErrors}));
});

it("accounts for every native root with independent literal dispositions and three populations",async()=>{
  const receipt = await collect(admin,4);
  expect(receipt.receipt).toMatchObject({complete:true,expected:13,observed:13});
  expect(receipt.pageCount).toBe(4);
  expect(Object.fromEntries(receipt.accounting.rows.map(r=>[r.id,r.principal]))).toEqual(expected);
  expect(receipt.accounting.otherwiseEligible).toBe(7);
  expect(receipt.accounting.ownerStateMissing).toBe(1);
  expect(Object.values(receipt.accounting.dispositions).reduce((a,b)=>a+b,0)).toBe(13);
  const run = createHealthTransactionExecutor(pool,{});
  const probes = [];
  for(const root of frame.roots.filter(r=>receipt.accounting.rows.find(a=>a.id===r.id)!.otherwiseEligible)) {
    const result = await run(async tx=>{
      await lockExistingHealthOwner(tx,root.owner_id);
      const access = await readHealthAccess(tx,root.owner_id,root.id);
      if(!access) throw Error("Unexpected missing access");
      const epoch = await readHealthEpoch(tx,root.owner_id,root.id);
      if(!epoch) throw Error("Unexpected missing epoch");
      // No calculator, snapshot, implicit fixture repair or HTTP shortcut.
      return {id:root.id,epoch};
    });
    if(root.id === "r02") {
      expect(result).toMatchObject({kind:"ROLLED_BACK",outcome:"ROLLBACK_CONFIRMED",
        disposition:"RELEASED_CLEAN",rejection:{name:"HealthOwnerStateUnavailableError"}});
      expect(()=>committedHealthValue(result)).toThrow("Existing Health owner state is unavailable");
      probes.push({id:root.id,admitted:false,outcome:result.outcome});
    } else {
      expect(result).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN"});
      expect(committedHealthValue(result).id).toBe(root.id);
      probes.push({id:root.id,admitted:true,outcome:result.outcome});
    }
  }
  expect(probes).toHaveLength(7);
  expect(probes.filter(p=>p.admitted)).toHaveLength(6);
  expect((await collect(admin,3)).accounting.ownerStateMissing).toBe(1);
  console.log("R2_POPULATION",JSON.stringify({...receipt.accounting,operationallyAdmitted:6,
    admissionScope:"existing production O/access/epoch helpers and acknowledged transaction, not full HTTP calculation",
    probes}));
});

it("does not require snapshots or maintenance; missing history remains unknown",async()=>{
  for(const table of ["health_snapshots","health_category_results","maintenance_records",
    "billing_entitlements","billing_subscriptions"]) {
    // Fixed test-owned identifiers, not user input.
    expect(Number((await admin.query(`select count(*) n from ${table}`)).rows[0].n)).toBe(0);
  }
  const result = account(frame,true);
  for(const id of ["r08","r09"]) expect(result.rows.find(r=>r.id===id)!.otherwiseEligible).toBe(true);
  expect(result.rows.find(r=>r.id==="r01")!.history).toBe("UNKNOWN");
  expect(result.rows.filter(r=>r.history==="UNKNOWN")).toHaveLength(12);
});

it("retains native A to B to A epochs without multiplying root accounting",async()=>{
  const epochs = frame.epochs.filter(e=>e.motorcycle_id==="r10");
  expect(epochs.map(e=>[e.id,e.owner_id,e.status])).toEqual([
    ["e-r10","r2-u10","HISTORICAL"],["e-r10-b","r2-other","HISTORICAL"],
    ["e-r10-a2","r2-u10","CURRENT"]]);
  expect(account(frame,true).rows.filter(r=>r.id==="r10")).toHaveLength(1);
  const joined = Number((await admin.query(`select count(*) n from motorcycles m
    join motorcycle_ownerships e on e.motorcycle_id=m.id where m.id='r10'`)).rows[0].n);
  expect(joined).toBe(3);
  expect(frame.roots).toHaveLength(13);
});

it("proves native constraints without disabling them or persisting malformed rows",async()=>{
  const cases = [
    ["duplicate CURRENT",`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at)
      values('duplicate-current','r01','r2-u01','CURRENT','2023-01-01')`,"23505"],
    ["duplicate O",`insert into sync_owner_state(owner_id) values('r2-u01')`,"23505"],
    ["dangling config",`update motorcycles set configuration_id='absent' where id='r01'`,"23503"],
    ["duplicate config",`insert into motorcycle_configurations select * from motorcycle_configurations`,"23505"],
  ];
  for(const [label,statement,wanted] of cases) {
    await admin.query("BEGIN");
    try {
      await expect(admin.query(statement!)).rejects.toMatchObject({code:wanted});
      console.log("R2_NATIVE_REJECTION",JSON.stringify({label,sqlstate:wanted}));
    } finally {await admin.query("ROLLBACK");}
  }
  expect((await collect(admin,4)).accounting.observedRows).toBe(13);
});

it("keeps duplicate CURRENT epochs visible in adversarial extraction input",()=>{
  const f = structuredClone(frame);
  f.epochs.push({...f.epochs.find(e=>e.motorcycle_id==="r01")!,id:"injected-duplicate"});
  const result = account(f,true);
  expect(result.observedRows).toBe(13);
  expect(result.rows.find(r=>r.id==="r01")).toMatchObject({principal:"EPOCH_CONFLICT",currentCount:2});
});

it("keeps malformed epoch and conflicting references visible before deduplication",()=>{
  const malformed = structuredClone(frame);
  malformed.epochs.find(e=>e.motorcycle_id==="r01")!.id = "";
  expect(account(malformed,true).rows.find(r=>r.id==="r01")!.principal).toBe("EPOCH_CONFLICT");
  const duplicateConfig = structuredClone(frame);
  duplicateConfig.configurations.push({id:"r2-cfg"});
  expect(account(duplicateConfig,true).rows.find(r=>r.id==="r01"))
    .toMatchObject({principal:"CONFIGURATION_CONFLICT",configurationCount:2});
  const duplicateO = structuredClone(frame);
  duplicateO.owners.push({owner_id:"r2-u01"});
  expect(account(duplicateO,true).rows.find(r=>r.id==="r01"))
    .toMatchObject({principal:"OWNER_STATE_CONFLICT",otherwiseEligible:true,ownerCount:2});
});

it("preserves duplicate root rows and does not certify them as a complete extraction",()=>{
  const f = structuredClone(frame);f.roots.push({...f.roots.find(r=>r.id==="r01")!});
  const page = assemble(14,[{offset:0,rows:f.roots}],true);
  expect(page).toMatchObject({complete:false,observed:14,expected:14});
  const result = account(f,page.complete);
  expect(result.otherwiseEligible).toBeNull();
  expect(result.rows.filter(r=>r.principal==="ROOT_CONFLICT")).toHaveLength(2);
  expect(Object.values(result.dispositions).reduce((a,b)=>a+b,0)).toBe(14);
});

it("detects inner-join losses rather than calling a filtered denominator complete",async()=>{
  const inner = Number((await admin.query(`select count(*) n from motorcycles m
    join sync_owner_state o on o.owner_id=m.owner_id`)).rows[0].n);
  expect(inner).toBe(12);expect(frame.roots).toHaveLength(13);
  const filtered = frame.roots.filter(r=>r.id!=="r02");
  const result = assemble(13,[{offset:0,rows:filtered}],true);
  expect(result.complete).toBe(false);expect(result.observed).toBe(12);
  expect(account({...frame,roots:filtered},result.complete).ownerStateMissing).toBeNull();
});

it("rejects missing pages, overlap, premature EOF and unknown denominators without zero fallbacks",()=>{
  const first = frame.roots.slice(0,4), last = frame.roots.slice(8);
  for(const receipt of [
    assemble(13,[{offset:0,rows:first},{offset:8,rows:last}],true),
    assemble(13,[{offset:0,rows:first},{offset:0,rows:first}],true),
    assemble(13,[{offset:0,rows:frame.roots}],false),
    assemble(null,[{offset:0,rows:frame.roots}],true),
  ]) {
    expect(receipt.complete).toBe(false);
    const result = account({...frame,roots:receipt.rows},receipt.complete);
    expect(result.otherwiseEligible).toBeNull();
    expect(result.ownerStateMissing).toBeNull();
    expect(result.operationallyAdmitted).toBeNull();
  }
  expect(()=>assemble(-1,[],true).complete).not.toThrow();
  expect(assemble(-1,[],true).complete).toBe(false);
});

it("reproduces the same population across repeated native runs and all pagination boundaries",async()=>{
  const baseline = await collect(admin,4);
  for(const size of [1,2,4,13,20,4]) {
    const next = await collect(admin,size);
    expect(next.accounting).toEqual(baseline.accounting);
    expect(next.receipt).toMatchObject({complete:true,expected:13,observed:13});
  }
  await expect(collect(admin,0)).rejects.toThrow("Invalid page size");
  // Prove the read-only extraction contract itself, not just its name.
  await admin.query("BEGIN READ ONLY");
  try {await expect(admin.query("update motorcycles set current_mileage=0")).rejects.toMatchObject({code:"25006"});}
  finally {await admin.query("ROLLBACK");}
  console.log("R2_REPEATABILITY",JSON.stringify({pageSizes:[1,2,4,13,20,4],identical:true,
    rootCount:13,historyUnknown:12,outputRows:0,serviceRows:0}));
});
