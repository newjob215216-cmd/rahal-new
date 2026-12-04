// Explicitly selected disposable-local campaign. No release or application boot.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,"../../../../../..");
const require=createRequire(import.meta.url);
export async function qualifyRollback(o){
 const {admin,database,adminUser,adminPassword,appUser,appPassword,dir,cleanEnv,report,identity}=o;
 if(!/^\/tmp\/rhp-[^/]+$/.test(dir)||database!=="phase2_test_qualification"||
  identity.data_directory!==path.join(dir,"data")||identity.listen_addresses!=="")throw Error("Target escape");
 const hashes={};
 function capture(p){
  const f=path.join(root,p);
  if(fs.statSync(f).isDirectory())for(const n of fs.readdirSync(f).sort())capture(p+"/"+n);
  else hashes[p]=crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
 }
 for(const p of ["artifacts/api-server/src","lib/db/src","lib/db/migrations","pnpm-lock.yaml"])capture(p);
 report("r6_rollback_candidate",{hashes,driver:require("pg/package.json").version,
  driverResolved:require.resolve("pg"),node:process.version,identity,applicationStarted:false});
 await admin.query(`grant usage on schema public to ${appUser};
  grant select,insert,update,delete on all tables in schema public to ${appUser};
  grant usage,select on all sequences in schema public to ${appUser};
  CREATE SCHEMA lease_crypto; CREATE EXTENSION pgcrypto WITH SCHEMA lease_crypto`);
 for(const f of ["0068_local_health_boundary.sql","payload-validation.sql"])
  await admin.query(fs.readFileSync(path.join(here,"../boundary",f),"utf8"));
 const file=path.join(dir,"h4-connection.json");
 fs.writeFileSync(file,JSON.stringify({host:dir,port:5432,database,user:appUser,password:appPassword,
  adminUser,adminPassword,systemId:identity.system_id}),{mode:0o600,flag:"wx"});
 const args=[require.resolve("vitest/vitest.mjs"),"run","--config",path.join(here,"config.ts"),
  "--no-cache","--reporter=verbose","--bail=1"];
 let status;
 try{
  report("r6_rollback_runner",{executable:process.execPath,args,cwd:root});
  const result=spawnSync(process.execPath,args,{cwd:root,
   env:{...cleanEnv,RAHAL_H4_LOCAL_CONFIG:file},stdio:"inherit",timeout:90000,killSignal:"SIGTERM"});
  status=result.status;
  report("r6_rollback_runner_exit",{status,signal:result.signal,error:result.error?.code});
 }finally{
  fs.unlinkSync(file);
  const changed=Object.keys(hashes).filter(p=>crypto.createHash("sha256")
   .update(fs.readFileSync(path.join(root,p))).digest("hex")!==hashes[p]);
  report("r6_rollback_integrity",{count:Object.keys(hashes).length,changed});
  if(changed.length)throw Error("Candidate changed during execution");
 }
 if(status!==0)throw Error("Rollback qualification failed; no automatic retry");
 report("r6_rollback_receipt",{verdict:"PASS",fullR6Closed:false,fullH4Closed:false,releaseApproved:false});
}
