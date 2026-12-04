import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {spawnSync} from "node:child_process";
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,"../../../../../..");
const require=createRequire(import.meta.url);
export async function qualifyBoundary(o){
 const {admin,database,adminUser,adminPassword,appUser,appPassword,dir,cleanEnv,report,identity}=o;
 if(!/^\/tmp\/rhp-[^/]+$/.test(dir)||database!=="phase2_test_qualification"||
  identity.data_directory!==path.join(dir,"data")||identity.listen_addresses!=="")throw Error("Not disposable");
 const native=(await admin.query("select (pg_control_system()).system_identifier::text as system,current_database() as database")).rows[0];
 if(native.system!==identity.system_id||native.database!==database)throw Error("Target mismatch");
 const sources={};
 const capture=relative=>{
  const p=path.join(root,relative);
  if(fs.statSync(p).isDirectory())for(const n of fs.readdirSync(p).sort())capture(relative+"/"+n);
  else sources[relative]=crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
 };
 for(const p of ["artifacts/api-server/src","lib/db/src","lib/db/migrations","pnpm-lock.yaml"])capture(p);
 report("boundary_candidate",{files:sources,startedAt:new Date().toISOString(),identity:native});
 await admin.query(`grant usage on schema public to ${appUser};
  grant select,insert,update,delete on all tables in schema public to ${appUser};
  grant usage,select on all sequences in schema public to ${appUser}`);
 const file=path.join(dir,"h4-connection.json");
 fs.writeFileSync(file,JSON.stringify({host:dir,port:5432,database,user:appUser,password:appPassword,
  adminUser,adminPassword,systemId:identity.system_id}),{mode:0o600,flag:"wx"});
  const run=(config,extra=[],retainFailure=false)=>{
  const args=[require.resolve("vitest/vitest.mjs"),"run","--config",config,"--no-cache","--reporter=verbose",...extra];
  report("boundary_command",{executable:process.execPath,args,cwd:root});
  const p=spawnSync(process.execPath,args,{cwd:root,env:{...cleanEnv,NODE_ENV:"test",
   RAHAL_H4_LOCAL_CONFIG:file},stdio:"inherit",timeout:110000});
  report("boundary_exit",{config,status:p.status,signal:p.signal,error:p.error?.code});
   if(p.status!==0&&!retainFailure)throw Error("Boundary stage failed");
   return p.status===0;
 };
 run(path.join(here,"executor.config.ts"));
 // Later prototype stages are installed only after focused executor success.
 if(fs.existsSync(path.join(here,"full.config.ts"))){
  run(path.join(here,"../h4-local.vitest.config.ts"),["--testNamePattern",
   "^(?!.*(?:retained facade can issue late SQL|concurrent callback SQL is queued)).*$"]);
  const {qualifyLeaseGuard}=await import("../lease-guard-qualification.mjs");
  const guard=await qualifyLeaseGuard(o);if(guard.verdict!=="PASS")throw Error("V2 failed");
  report("before_parent_helper",{functions:(await admin.query(`select n.nspname,p.proname,p.prosecdef,
    p.proowner::regrole::text as owner,p.proacl,pg_get_functiondef(p.oid) as definition
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' order by p.oid`)).rows,
   memberships:(await admin.query("select roleid::regrole::text,member::regrole::text,admin_option,inherit_option,set_option from pg_auth_members")).rows,
   defaults:(await admin.query("select defaclrole::regrole::text,defaclnamespace::regnamespace::text,defaclobjtype,defaclacl from pg_default_acl")).rows,
   schemas:(await admin.query("select nspname,nspowner::regrole::text,nspacl from pg_namespace where nspname='public'")).rows});
  const migration=fs.readFileSync(path.join(here,"0068_local_health_boundary.sql"),"utf8");
  report("boundary_migration",{path:"boundary/0068_local_health_boundary.sql",sha256:crypto.createHash("sha256").update(migration).digest("hex"),journalActivation:false});
  await admin.query(migration);
  const validation=fs.readFileSync(path.join(here,"payload-validation.sql"),"utf8");
  report("boundary_validation",{path:"boundary/payload-validation.sql",sha256:crypto.createHash("sha256").update(validation).digest("hex"),journalActivation:false});
  await admin.query(validation);
  const schema={};
  for(const [name,query] of Object.entries({
   functions:`select p.proname,p.prosecdef,p.proconfig,p.proacl,r.rolname as owner,pg_get_functiondef(p.oid) definition
    from pg_proc p join pg_roles r on r.oid=p.proowner where p.pronamespace='health_private'::regnamespace order by p.proname`,
   triggers:`select c.relname,t.tgname,t.tgenabled,pg_get_triggerdef(t.oid,true) definition
    from pg_trigger t join pg_class c on c.oid=t.tgrelid where t.tgname like 'health_%' order by c.relname,t.tgname`,
   roles:`select rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolbypassrls from pg_roles
    where rolname in('lab_admin','qual_app','health_boundary_owner','health_parent_lock_owner') order by rolname`,
   memberships:`select roleid::regrole::text,member::regrole::text,admin_option,inherit_option,set_option from pg_auth_members`,
   tables:`select c.relname,c.relowner::regrole::text as owner,c.relacl,
    has_table_privilege('qual_app',c.oid,'INSERT') ins,has_table_privilege('qual_app',c.oid,'DELETE') del,
    has_table_privilege('qual_app',c.oid,'TRUNCATE') trunc from pg_class c where
    c.relnamespace='health_private'::regnamespace or c.oid in('health_snapshots'::regclass,'health_category_results'::regclass) order by c.relname`,
   defaults:`select defaclrole::regrole::text,defaclnamespace::regnamespace::text,defaclobjtype,defaclacl from pg_default_acl`,
  }))schema[name]=(await admin.query(query)).rows;
  report("boundary_installed",{schema,sha256:crypto.createHash("sha256").update(JSON.stringify(schema)).digest("hex"),
   observedAt:(await admin.query("select clock_timestamp()::text as t")).rows[0].t});
  run(path.join(here,"full.config.ts"),["--testNamePattern","^HELPER 1"]);
  run(path.join(here,"full.config.ts"),["--testNamePattern","^HELPER [23]"]);
  run(path.join(here,"full.config.ts"),["--testNamePattern","^PARENT Case A"]);
  run(path.join(here,"full.config.ts"),["--testNamePattern","^PARENT Case [BCD]"]);
  run(path.join(here,"full.config.ts"),["--testNamePattern","^native microsecond epoch authority is checked without changing the frozen V9 decoder/fingerprint$"]);
  run(path.join(here,"full.config.ts"),["--testNamePattern","critical:|UNKNOWN|bootstrap:"]);
  run(path.join(here,"full.config.ts"),["--testNamePattern","malformed|complete valid winner"]);
  run(path.join(here,"full.config.ts"),["--testNamePattern","^POST "]);
   run(path.join(here,"full.config.ts"),["--testNamePattern","^MULTI (?!PROBE)"]);
   run(path.join(here,"full.config.ts"),["--testNamePattern","^MULTI PROBE"]);
   report("historical_probe",{test:"MULTI PROBE root tuple then owner O reverses publication implicit FK order",
    assertionUnchanged:true,schedule:"recognize actual early 55P03 or retain original observed-wait/cycle branch"});
   run(path.join(here,"full.config.ts"));
 }
 for(const [p,hash] of Object.entries(sources))if(crypto.createHash("sha256").update(fs.readFileSync(path.join(root,p))).digest("hex")!==hash)throw Error("Candidate changed during campaign");
 fs.unlinkSync(file);
 report("boundary_result",{verdict:"PASS",productionActivated:false,fullH4Closed:false});
}
