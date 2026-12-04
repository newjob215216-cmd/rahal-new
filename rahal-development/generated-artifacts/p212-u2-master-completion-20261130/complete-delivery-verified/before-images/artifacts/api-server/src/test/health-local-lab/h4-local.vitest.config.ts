import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
const here = new URL("./", import.meta.url);
export default defineConfig({
  root: fileURLToPath(new URL("../../../../../", import.meta.url)),
  cacheDir: process.env.RAHAL_H4_LOCAL_CONFIG!.replace("h4-connection.json","vitest-cache"),
  test: {
    environment: "node",
    include: [
      fileURLToPath(new URL("h4-local.test.ts", here)),
      fileURLToPath(new URL("../../lib/healthEngine.test.ts", here)),
      fileURLToPath(new URL("../../lib/canonicalHealthIdentity.test.ts", here)),
      fileURLToPath(new URL("../healthAccessDecision.test.ts", here)),
      fileURLToPath(new URL("../healthPublicationOwner.test.ts", here)),
      fileURLToPath(new URL("../healthProtectedOutput.test.ts", here)),
      fileURLToPath(new URL("../healthTransactionDisposition.test.ts", here)),
      fileURLToPath(new URL("../healthAuthorizationA.contract.test.ts", here)),
      fileURLToPath(new URL("../../lib/healthAuthorizationExpiry.test.ts", here)),
    ],
    setupFiles: [fileURLToPath(new URL("h4-local.guard.ts", here))],
    maxWorkers: 1, minWorkers: 1, fileParallelism: false,
    testTimeout: 15000, hookTimeout: 20000,
  },
});
