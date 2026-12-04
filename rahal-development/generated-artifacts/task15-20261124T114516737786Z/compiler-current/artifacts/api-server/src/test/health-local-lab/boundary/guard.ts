import fs from "node:fs";
import { expect } from "vitest";
if (/\/boundary\/.*\.test\.ts$/.test(expect.getState().testPath ?? "")) {
  const { default: pg } = await import("pg");
  const file=process.env.RAHAL_H4_LOCAL_CONFIG;
  if(!file || !/^\/tmp\/rhp-[^/]+\/h4-connection\.json$/.test(file))throw Error("No private target");
  const c=JSON.parse(fs.readFileSync(file,"utf8"));
  if(c.host!==file.replace("/h4-connection.json","") || c.database!=="phase2_test_qualification")throw Error("Target escape");
  const connect=pg.Client.prototype.connect;
  pg.Client.prototype.connect=function(this:InstanceType<typeof pg.Client>,...args:any[]){
    const p=(this as any).connectionParameters;
    if(p.host!==c.host || p.database!==c.database || p.port!==5432 ||
      ![c.user,c.adminUser].includes(p.user)||p.ssl)throw Error("Native target escape");
    return (connect as any).apply(this,args);
  } as any;
}
