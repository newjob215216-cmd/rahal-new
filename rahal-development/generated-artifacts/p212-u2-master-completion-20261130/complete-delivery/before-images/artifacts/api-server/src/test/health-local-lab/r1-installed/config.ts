import {defineConfig} from "vitest/config";
import {fileURLToPath} from "node:url";
const here=new URL("./",import.meta.url);
export default defineConfig({
 root:fileURLToPath(new URL("../../../../../../",here)),
 cacheDir:process.env.RAHAL_H4_LOCAL_CONFIG!.replace("h4-connection.json","r1-installed-cache"),
 test:{environment:"node",include:[fileURLToPath(new URL("../boundary/r1-installed.test.ts",here))],
  setupFiles:[fileURLToPath(new URL("../boundary/guard.ts",here))],
  fileParallelism:false,maxWorkers:1,minWorkers:1,testTimeout:40000,hookTimeout:20000},
});
