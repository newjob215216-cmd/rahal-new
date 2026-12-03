const root = new URL("../../", import.meta.url).pathname;
const candidate = root + "docs/health-v9-final-temporal-implementation/b/";
export default {
  resolve: { alias: [
    { find: /^@workspace\/db\/schema$/, replacement: candidate + "lib/db/src/schema/rahal.ts" },
    { find: /^@workspace\/db$/, replacement: root + "docs/health-v9-native-qualification/db-adapter.ts" },
    { find: /^drizzle-orm$/, replacement: root + "lib/db/node_modules/drizzle-orm/index.js" },
    { find: /^drizzle-orm\/(.+)$/, replacement: root + "lib/db/node_modules/drizzle-orm/$1" },
    { find: /^drizzle-zod$/, replacement: root + "lib/db/node_modules/drizzle-zod/index.mjs" },
    { find: /^zod\/v4$/, replacement: root + "lib/db/node_modules/zod/v4/index.js" },
  ] },
  test: {
    environment: "node",
    include: [process.env.HEALTH_NATIVE_DIAGNOSTIC === "catalog"
      ? root + "docs/health-v9-native-qualification/catalog-diagnostic.test.ts"
      : process.env.HEALTH_NATIVE_DIAGNOSTIC === "guards"
      ? root + "docs/health-v9-native-qualification/catalog-guards.test.ts"
      : process.env.HEALTH_NATIVE_DIAGNOSTIC === "occurrence"
      ? root + "docs/health-v9-native-qualification/occurrence-diagnostic.test.ts"
      : process.env.HEALTH_NATIVE_DIAGNOSTIC === "extended"
      ? root + "docs/health-v9-native-qualification/extended-native.test.ts"
      : candidate + "artifacts/api-server/src/lib/healthRuntime.integration.test.ts"],
    maxWorkers: 1, minWorkers: 1, fileParallelism: false,
    testTimeout: 120000, hookTimeout: 120000, bail: 1,
  },
};