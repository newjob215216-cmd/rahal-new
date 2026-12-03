// R2 only. Existing fresh-cluster ownership and migration recipe; no app boot.
import fs from "node:fs";
import path from "node:path";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../../../..");
const require = createRequire(import.meta.url);
export async function qualifyPopulation(o) {
  const {admin,database,adminUser,adminPassword,appUser,appPassword,dir,cleanEnv,report,identity} = o;
  if (!/^\/tmp\/rhp-[^/]+$/.test(dir) || database !== "phase2_test_qualification" ||
      identity.data_directory !== path.join(dir,"data") || identity.listen_addresses !== "" ||
      identity.server_address !== null) throw Error("R2 target escape");
  // Only the owned synthetic cluster: the admission probe needs O row-lock privilege.
  await admin.query(`grant usage on schema public to ${appUser};
    grant select on all tables in schema public to ${appUser};
    grant update on sync_owner_state to ${appUser}`);
  const file = path.join(dir,"h4-connection.json");
  fs.writeFileSync(file,JSON.stringify({host:dir,port:5432,database,user:appUser,
    password:appPassword,adminUser,adminPassword,systemId:identity.system_id}),
    {mode:0o600,flag:"wx"});
  const args = [require.resolve("vitest/vitest.mjs"),"run","--config",path.join(here,"config.ts"),
    "--no-cache","--reporter=verbose","--bail=1"];
  try {
    report("r2_runner",{executable:process.execPath,args,cwd:root});
    const result = spawnSync(process.execPath,args,{cwd:root,
      env:{...cleanEnv,RAHAL_H4_LOCAL_CONFIG:file},stdio:"inherit",timeout:90000,killSignal:"SIGTERM"});
    report("r2_runner_exit",{status:result.status,signal:result.signal,error:result.error?.code});
    if(result.status !== 0) throw Error("R2 qualification failed; no automatic retry");
  } finally { fs.unlinkSync(file); }
  report("r2_receipt",{verdict:"PASS",scope:"synthetic isolated R2 population integrity",
    productionCensus:false,fullH4Closed:false,healthV9Closed:false});
}
