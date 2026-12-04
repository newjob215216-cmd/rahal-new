import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,"../../../../../.."),require=createRequire(import.meta.url);
const sha=b=>createHash("sha256").update(b).digest("hex");
export async function qualifyDurableAuthority(o){
 const {admin,database,adminUser,adminPassword,appUser,appPassword,dir,cleanEnv,report,identity}=o;
 if(!/^\/tmp\/rhp-[^/]+$/.test(dir)||database!=="phase2_test_qualification"||
  identity.data_directory!==path.join(dir,"data")||identity.listen_addresses!==""||
  identity.version_num!=="170011")throw Error("Target escape/version mismatch");
 const pins=JSON.parse(fs.readFileSync(path.join(root,
  "generated-artifacts/h4-r1-installed-20261028-251becc7/expected-contract-final.json")));
 const hashes={};
 function capture(p){
  if(fs.statSync(path.join(root,p)).isDirectory())
   for(const n of fs.readdirSync(path.join(root,p)).sort())capture(p+"/"+n);
  else hashes[p]=sha(fs.readFileSync(path.join(root,p)));
 }
 for(const p of ["artifacts/api-server/src","lib/db/src","lib/db/migrations","pnpm-lock.yaml"])capture(p);
 for(const [p,h] of Object.entries({...pins.runtimePins,...pins.sqlPins}))
  if(hashes[p]!==h)throw Error("Accepted source drift: "+p);
 if(pins.migrations.length!==68)throw Error("Accepted lineage size mismatch");
 for(const m of pins.migrations)
  if(hashes["lib/db/migrations/"+m.tag+".sql"]!==m.hash)throw Error("Migration drift: "+m.tag);
 report("durable_candidate",{identity,hashes,driver:require("pg/package.json").version,
  node:process.version,acceptedPins:{...pins.runtimePins,...pins.sqlPins}});
 // Same accepted private-cluster provisioning, no changed accepted SQL/grants.
 await admin.query(`grant usage on schema public to ${appUser};
  grant select,insert,update,delete on all tables in schema public to ${appUser};
  grant usage,select on all sequences in schema public to ${appUser};
  create schema lease_crypto; create extension pgcrypto with schema lease_crypto`);
 for(const f of ["0068_local_health_boundary.sql","payload-validation.sql"])
  await admin.query(fs.readFileSync(path.join(here,"../boundary",f),"utf8"));
 const ledger=(await admin.query("select hash,created_at::text from drizzle.__drizzle_migrations order by created_at")).rows;
 const expected=pins.migrations.map(m=>({hash:m.hash,created_at:String(m.when)}))
  .sort((a,b)=>Number(a.created_at)-Number(b.created_at));
 if(JSON.stringify(ledger)!==JSON.stringify(expected))throw Error("Installed lineage mismatch");
 const acceptedSurface=async()=>({
  roles:(await admin.query(`select rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,
   rolcanlogin,rolreplication,rolbypassrls from pg_roles
   where rolname in ('qual_app','health_boundary_owner','health_parent_lock_owner') order by rolname`)).rows,
  memberships:(await admin.query(`select roleid::regrole::text,member::regrole::text,admin_option
   from pg_auth_members order by roleid,member`)).rows,
  functions:(await admin.query(`select p.oid::regprocedure::text name,p.proowner::regrole::text owner,
   p.proacl::text acl,pg_get_functiondef(p.oid) definition from pg_proc p
   join pg_namespace n on n.oid=p.pronamespace where n.nspname='health_private' order by p.oid`)).rows,
 });
 const before=await acceptedSurface();
 await admin.query(fs.readFileSync(path.join(here,"prototype.sql"),"utf8"));
 if(JSON.stringify(before)!==JSON.stringify(await acceptedSurface()))
  throw Error("Prototype altered accepted role/function surface");
 report("durable_install",{migrations:ledger,exactMatch:true,acceptedSurfaceUnchanged:true,
  acceptedSurface:before,prototypeSha256:sha(fs.readFileSync(path.join(here,"prototype.sql")))});
 report("durable_catalog_seed",{
  counts:(await admin.query(`select count(*)::int configurations,
   count(*) filter(where supported)::int supported,
   count(distinct manufacturer)::int manufacturers,
   count(distinct (manufacturer,model))::int manufacturer_models from motorcycle_configurations`)).rows,
  contexts:(await admin.query("select market,language,count(*)::int count from motorcycle_configurations group by market,language order by market,language")).rows,
  specs:(await admin.query("select verification_status,count(*)::int count from motorcycle_configuration_specs group by verification_status order by verification_status")).rows,
  scope:"fresh disposable 68-migration seed, NOT live development/production data",
 });
 const config=path.join(dir,"h4-connection.json");
 fs.writeFileSync(config,JSON.stringify({host:dir,port:5432,database,user:appUser,password:appPassword,
  adminUser,adminPassword,systemId:identity.system_id}),{mode:0o600,flag:"wx"});
 const args=[require.resolve("vitest/vitest.mjs"),"run","--config",path.join(here,"config.ts"),
  "--no-cache","--reporter=verbose","--bail=1"];
 let status;
 try{
  report("durable_command",{executable:process.execPath,args,cwd:root});
  const r=spawnSync(process.execPath,args,{cwd:root,env:{...cleanEnv,NODE_ENV:"test",
   RAHAL_H4_LOCAL_CONFIG:config},stdio:"inherit",timeout:100000});
  status=r.status;report("durable_runner_exit",{status,signal:r.signal,error:r.error?.code});
 }finally{
  fs.unlinkSync(config);
  const changed=Object.keys(hashes).filter(p=>sha(fs.readFileSync(path.join(root,p)))!==hashes[p]);
  report("durable_integrity",{count:Object.keys(hashes).length,changed});
  if(changed.length)throw Error("Protected candidate drift during run");
 }
 if(status!==0)throw Error("Durable authority qualification failed; no automatic retry");
 report("durable_receipt",{boundedVerdict:"PASS",productionAuthorized:false,H4:"OPEN",HealthV9:"OPEN",Build0:"BLOCKED"});
}
