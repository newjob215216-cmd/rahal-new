import {defineConfig} from "vitest/config";
import {fileURLToPath} from "node:url";
const here=new URL("./",import.meta.url);
export default defineConfig({
 root:fileURLToPath(new URL("../../../../../../",here)),
 test:{environment:"node",include:[fileURLToPath(new URL("./offline-noninterference.test.ts",here))],
  fileParallelism:false,maxWorkers:1,minWorkers:1},
});
