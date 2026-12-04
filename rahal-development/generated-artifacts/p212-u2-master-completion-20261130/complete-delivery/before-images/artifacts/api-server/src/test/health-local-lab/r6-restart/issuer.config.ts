import {defineConfig} from "vitest/config";
import {fileURLToPath} from "node:url";
const here=new URL("./",import.meta.url);
if(!["original","fresh"].includes(process.env.R6_RESTART_MODE??""))throw Error("No issuer stage");
export default defineConfig({
 root:fileURLToPath(new URL("../../../../../../",here)),
 cacheDir:process.env.RAHAL_H4_LOCAL_CONFIG!.replace("h4-connection.json",`r6-restart-${process.env.R6_RESTART_MODE}-cache`),
 test:{environment:"node",include:[fileURLToPath(new URL("../boundary/r6-restart-issuer.test.ts",here))],
 setupFiles:[fileURLToPath(new URL("../boundary/guard.ts",here))],
 pool:"threads",fileParallelism:false,maxWorkers:1,minWorkers:1,testTimeout:20000,hookTimeout:15000},
});
