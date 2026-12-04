import {it,expect} from "vitest";
import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {sql} from "drizzle-orm";
import {buildContract,sha} from "../r1-installed/contract";
import {collect,queries} from "../r1-installed/catalog";
import {verify} from "../r1-installed/checker";
import {createLocalAuthority} from "./authority";
import {createHealthTransactionExecutor} from "../../../../../../lib/db/src/healthTransactionDisposition";

it("R1 closed installed dependency/privilege contract on the exact fresh local migration lineage",async()=>{
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../../../../../..");
 const contract=buildContract(root); // Before any target observation.
 console.log("R1_EXPECTED_CONTRACT",JSON.stringify(contract));
 const c=JSON.parse(fs.readFileSync(process.env.RAHAL_H4_LOCAL_CONFIG!,"utf8"));
 const wrong=new pg.Client({host:"127.0.0.1",database:c.database,user:c.user});
 expect(()=>wrong.connect()).toThrow("Native target escape");
 const admin=new pg.Client({...c,user:c.adminUser,password:c.adminPassword,ssl:false,
  statement_timeout:5000,application_name:"r1-read-only-collector"});
 const pool=new pg.Pool({host:c.host,port:c.port,database:c.database,user:c.user,password:c.password,
  ssl:false,connectionTimeoutMillis:2000,statement_timeout:5000,idle_in_transaction_session_timeout:10000,
  application_name:"h4-local-health",max:1});
 let key:Buffer|undefined,uninstall:undefined|(()=>void),adminConnected=false,backend=0;
 const originalLog=console.log;
 console.log=(...a:any[])=>{if(a[0]!=="CORRECTION_BOOTSTRAP"&&a[0]!=="CORRECTION_LEASE")originalLog(...a);};
 try{
  await admin.connect();adminConnected=true;
  const identity=(await admin.query(`select current_database() database,current_user role,
   (pg_control_system()).system_identifier::text system_id,current_setting('unix_socket_directories') socket,
   current_setting('listen_addresses') listeners,inet_server_addr() address,version()`)).rows[0];
  expect(identity).toMatchObject({database:"phase2_test_qualification",role:c.adminUser,system_id:c.systemId,
   socket:c.host,listeners:"",address:null});
  console.log("R1_IDENTITY",JSON.stringify({identity,runnerPid:process.pid}));
  // The accepted bootstrap is invoked only to materialize its four TEMP
  // dependencies, not to reserve/setup/publish or run a Health fault schedule.
  key=(await admin.query("select key from health_private.authority_key")).rows[0].key;
  uninstall=createLocalAuthority(key!).install(pool);
  const run=createHealthTransactionExecutor(pool,{});
  const result=await run(async tx=>{
   const row=(await tx.execute(sql`select pg_backend_pid() pid,pg_my_temp_schema() temp_schema,
    current_database() database,current_user role,current_setting('transaction_isolation') isolation,
    current_setting('search_path') search_path,current_setting('lock_timeout') lock_timeout,
    current_setting('statement_timeout') statement_timeout,
    current_setting('idle_in_transaction_session_timeout') idle_timeout,
    current_setting('transaction_read_only') read_only,current_setting('TimeZone') timezone,
    current_setting('DateStyle') datestyle,current_setting('session_replication_role') replication_role`)).rows[0];
   return row;
  });
  expect(result).toMatchObject({kind:"COMMITTED",outcome:"COMMIT_CONFIRMED",disposition:"RELEASED_CLEAN"});
  if(result.kind!=="COMMITTED")throw Error("Native settings probe unavailable");
  const sample=result.value;backend=Number(sample.pid);
  console.log("R1_ACTUAL_D1_SETTINGS",JSON.stringify(sample));
  expect(sample).toMatchObject({database:c.database,role:c.user,isolation:"read committed",
   search_path:'"$user", public',lock_timeout:"0",statement_timeout:"5s",idle_timeout:"10s",
   read_only:"off",timezone:"UTC",datestyle:"ISO, MDY",replication_role:"origin"});
  expect(Number(sample.temp_schema)).toBeGreaterThan(0);
  expect((await admin.query("BEGIN READ ONLY")).command).toBe("BEGIN");
  expect((await admin.query("show transaction_read_only")).rows[0].transaction_read_only).toBe("on");
  console.log("R1_QUERY_MANIFEST",JSON.stringify(Object.entries(queries).map(([name,text])=>({name,sha256:sha(text)}))));
  const facts=await collect(admin,Number(sample.temp_schema));
  const findings=verify(facts,contract);
  for(const finding of findings)console.log("R1_ASSERTION",JSON.stringify(finding));
  const failed=findings.filter(r=>!r.pass);
  console.log("R1_ASSERTION_SUMMARY",JSON.stringify({count:findings.length,passed:findings.length-failed.length,
   failed:failed.length,missingOrUnexpected:failed.map(r=>r.name),groups:Object.keys(facts).length}));
  expect((await admin.query("COMMIT")).command).toBe("COMMIT");
  expect(failed,"Missing/unexpected dependency or privilege; see named findings").toEqual([]);
  // Checker sensitivity only: mutate captured metadata, never installed SQL or
  // permissions. These are not native schema-corruption/fault qualifications.
  for(const [name,mutate] of [
   ["missing arbiter",(x:any)=>{x.indexes=x.indexes.filter((r:any)=>r.indexname!=="health_snapshots_input_unique");}],
   ["extra column grant",(x:any)=>{x.columnPrivileges.find((r:any)=>r.role==="health_parent_lock_owner"&&
    r.name==="motorcycles"&&r.column_name==="current_mileage"&&r.privilege==="UPDATE").allowed=true;}],
   ["disabled source guard",(x:any)=>{x.triggerDetails.find((r:any)=>r.tgname==="health_source_guard").enabled="D";}],
   ["unexpected function",(x:any)=>{x.privateFunctions.push({name:"unreviewed",owner:"health_boundary_owner",
    securityDefiner:true,settings:[],definition:"unreviewed"});}],
  ] as const){
   const copy=structuredClone(facts);mutate(copy);const rejected=verify(copy,contract).filter(r=>!r.pass);
   expect(rejected.length).toBeGreaterThan(0);
   const input=path.join(c.host,"r1-negative-input.json");
   fs.writeFileSync(input,JSON.stringify({facts:copy,contract}),{mode:0o600,flag:"wx"});
   try{
    const module=new URL("../r1-installed/checker.ts",import.meta.url).href;
    const script=`import fs from 'node:fs';import {verify} from ${JSON.stringify(module)};
     const x=JSON.parse(fs.readFileSync(process.argv[1],'utf8'));
     const failed=verify(x.facts,x.contract).filter(r=>!r.pass);
     console.log(JSON.stringify({failed:failed.map(r=>r.name)}));process.exit(failed.length?7:0);`;
    const negative=spawnSync(process.execPath,["--experimental-strip-types","--input-type=module","-e",script,input],
     {cwd:root,encoding:"utf8",timeout:10000,env:{PATH:process.env.PATH,NODE_ENV:"test"}});
    console.log("R1_CHECKER_SENSITIVITY",JSON.stringify({name,exit:negative.status,
     signal:negative.signal,output:negative.stdout.trim(),error:negative.error?.message??null,
     stderr:negative.status===7?undefined:negative.stderr.slice(-1000)}));
    expect(negative.status).toBe(7);
   }finally{fs.unlinkSync(input);}
  }
  // Independent observation, not pool-release alone, establishes no open
  // transaction/transaction locks remain on the inspected Health connection.
  const settled=(await admin.query(`select a.pid,a.state,a.xact_start,a.backend_xid::text,
   (select count(*)::int from pg_locks l where l.pid=a.pid and l.locktype in
    ('transactionid','virtualxid','advisory')) transaction_locks
   from pg_stat_activity a where a.pid=$1`,[backend])).rows[0];
  console.log("R1_SETTLED_SESSION",JSON.stringify(settled));
  expect(settled).toMatchObject({state:"idle",xact_start:null,backend_xid:null,transaction_locks:0});
 }finally{
  uninstall?.();await pool.end();key?.fill(0);console.log=originalLog;
  if(adminConnected){
   await admin.query("ROLLBACK");
   // Pool.end() settles before PostgreSQL necessarily reaps the backend.
   // Observe actual session AND OS absence; do not replace either with a delay.
   let remaining:any[]=[];
   try{
    for(let n=0;n<300;n++){
     await admin.query("select pg_stat_clear_snapshot()");
     remaining=(await admin.query("select pid from pg_stat_activity where pid=$1",[backend])).rows;
     if(!remaining.length&&(!backend||!fs.existsSync(`/proc/${backend}`)))break;
     await new Promise(r=>setTimeout(r,10));
    }
    console.log("R1_DISPOSAL_OBSERVATION",JSON.stringify({backend,remaining,
     processPresent:!!backend&&fs.existsSync(`/proc/${backend}`)}));
    expect(remaining).toEqual([]);
   }finally{await admin.end();}
  }
  for(let n=0;n<300&&backend&&fs.existsSync(`/proc/${backend}`);n++)await new Promise(r=>setTimeout(r,10));
  expect(!backend||!fs.existsSync(`/proc/${backend}`)).toBe(true);
  console.log("R1_TEST_CLEANUP",JSON.stringify({backend,sessionAbsent:true,processAbsent:true}));
 }
});
