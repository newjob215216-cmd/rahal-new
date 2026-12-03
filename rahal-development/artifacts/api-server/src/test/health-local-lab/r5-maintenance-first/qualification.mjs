// New maintenance-first rollback branch only. No accepted campaign is rerun.
import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,"../../../../../.."),require=createRequire(import.meta.url);
const sha=x=>createHash("sha256").update(x).digest("hex");
export async function qualifyMaintenanceFirst(o){
 const {admin,database,adminUser,adminPassword,appUser,appPassword,dir,cleanEnv,report,identity}=o;
 if(!/^\/tmp\/rhp-[^/]+$/.test(dir)||database!=="phase2_test_qualification"||
  identity.data_directory!==path.join(dir,"data")||identity.listen_addresses!==""||identity.version_num!=="170011")
  throw Error("Target escape or PostgreSQL version mismatch");
 const hashes={};
 const capture=p=>{
  const f=path.join(root,p);
  if(fs.statSync(f).isDirectory())for(const n of fs.readdirSync(f).sort())capture(p+"/"+n);
  else hashes[p]=sha(fs.readFileSync(f));
 };
 for(const p of ["artifacts/api-server/src","lib/db/src","lib/db/migrations","pnpm-lock.yaml"])capture(p);
 const accepted=JSON.parse(fs.readFileSync(path.join(root,
  "generated-artifacts/h4-r1-installed-20261028-251becc7/expected-contract-final.json"),"utf8"));
 for(const [file,hash] of Object.entries({...accepted.runtimePins,...accepted.sqlPins}))
  if(hashes[file]!==hash)throw Error("Accepted source/SQL drift: "+file);
 if(sha(fs.readFileSync(path.join(root,"lib/db/migrations/meta/_journal.json")))!==
  "cecd1b160dc429e013c53e62fb4671bcb28282578292d50fde9b4f5982a973b2")throw Error("Journal drift");
 if(accepted.migrations.length!==68)throw Error("Accepted migration count drift");
 for(const m of accepted.migrations)if(hashes["lib/db/migrations/"+m.tag+".sql"]!==m.hash)
  throw Error("Migration drift: "+m.tag);
 report("r5_first_candidate",{hashes,acceptedPins:{...accepted.runtimePins,...accepted.sqlPins},
  migrationCount:accepted.migrations.length,driver:require("pg/package.json").version,
  node:process.version,identity,applicationStarted:false});
 // Verbatim accepted private-local recipe. No new SQL or permission design.
 await admin.query(`grant usage on schema public to ${appUser};
  grant select,insert,update,delete on all tables in schema public to ${appUser};
  grant usage,select on all sequences in schema public to ${appUser};
  CREATE SCHEMA lease_crypto; CREATE EXTENSION pgcrypto WITH SCHEMA lease_crypto`);
 for(const file of ["0068_local_health_boundary.sql","payload-validation.sql"])
  await admin.query(fs.readFileSync(path.join(here,"../boundary",file),"utf8"));
 const ledger=(await admin.query("select hash,created_at::text from drizzle.__drizzle_migrations order by created_at")).rows;
 const expected=accepted.migrations.map(m=>({hash:m.hash,created_at:String(m.when)}))
  .sort((a,b)=>Number(a.created_at)-Number(b.created_at));
 if(JSON.stringify(ledger)!==JSON.stringify(expected))throw Error("Installed migration lineage mismatch");
 report("r5_first_installed_lineage",{count:ledger.length,ledger,exactMatch:true});
 const file=path.join(dir,"h4-connection.json");
 fs.writeFileSync(file,JSON.stringify({host:dir,port:5432,database,user:appUser,password:appPassword,
  adminUser,adminPassword,systemId:identity.system_id}),{mode:0o600,flag:"wx"});
 const args=[require.resolve("vitest/vitest.mjs"),"run","--config",path.join(here,"config.ts"),
  "--no-cache","--reporter=verbose","--bail=1"];
 let status;
 try{
  report("r5_first_command",{executable:process.execPath,args,cwd:root});
  const r=spawnSync(process.execPath,args,{cwd:root,env:{...cleanEnv,NODE_ENV:"test",
   RAHAL_H4_LOCAL_CONFIG:file},stdio:"inherit",timeout:90000});
  status=r.status;report("r5_first_runner_exit",{status,signal:r.signal,error:r.error?.code});
 }finally{
  fs.unlinkSync(file);
  const changed=Object.keys(hashes).filter(p=>sha(fs.readFileSync(path.join(root,p)))!==hashes[p]);
  report("r5_first_integrity",{count:Object.keys(hashes).length,changed});
  if(changed.length)throw Error("Candidate changed during campaign");
 }
 if(status!==0)throw Error("Maintenance-first qualification failed; no runtime repair or automatic retry");
 report("r5_first_receipt",{verdict:"PASS",fullR5Closed:false,fullH4Closed:false,releaseApproved:false});
}
