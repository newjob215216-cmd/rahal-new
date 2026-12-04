import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../../../../", import.meta.url));
export default defineConfig({
  root,
  cacheDir: (process.env.RAHAL_LOCAL_LAB_CONFIG ?? "/tmp/rahal-local/connection.json").replace(/connection\.json$/, "vitest-cache"),
  test: {
    environment: "node",
    include: [
      "artifacts/api-server/src/test/health-local-lab/contracts.test.ts",
      "artifacts/api-server/src/lib/canonicalHealthIdentity.test.ts",
    ],
    maxWorkers: 1, minWorkers: 1, fileParallelism: false,
    testTimeout: 20000, hookTimeout: 30000,
  },
});
