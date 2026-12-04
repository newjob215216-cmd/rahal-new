import {defineConfig} from "vitest/config";
import {fileURLToPath} from "node:url";
const here=new URL("./",import.meta.url);
export default defineConfig({
 root:fileURLToPath(new URL("../../../../../../",here)),
 cacheDir:process.env.RAHAL_H4_LOCAL_CONFIG!.replace("h4-connection.json","r7-http-cache"),
 test:{environment:"node",
  include:[fileURLToPath(new URL("../boundary/r7-http.test.ts",here))],
  setupFiles:[fileURLToPath(new URL("../boundary/guard.ts",here))],
  fileParallelism:false,maxWorkers:1,minWorkers:1,testTimeout:25000,hookTimeout:20000},
});
