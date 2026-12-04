import {defineConfig} from "vitest/config";
import {fileURLToPath} from "node:url";
const here=new URL("./",import.meta.url);
export default defineConfig({
 root:fileURLToPath(new URL("../../../../../../",here)),
 cacheDir:process.env.RAHAL_H4_LOCAL_CONFIG!.replace("h4-connection.json","boundary-full-cache"),
 test:{environment:"node",include:[fileURLToPath(new URL("protection.test.ts",here)),fileURLToPath(new URL("correction.test.ts",here)),fileURLToPath(new URL("post-boundary.test.ts",here)),fileURLToPath(new URL("multi-statement.test.ts",here)),fileURLToPath(new URL("parent-key-share.test.ts",here)),fileURLToPath(new URL("parent-helper.test.ts",here))],
 setupFiles:[fileURLToPath(new URL("guard.ts",here))],fileParallelism:false,
 maxWorkers:1,minWorkers:1,testTimeout:15000,hookTimeout:20000},
});
