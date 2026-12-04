// Qualification-only copy of the workspace DB bootstrap, using candidate schema.
// The private-cluster runner supplies the process-local DATABASE_URL.
import { createRequire } from "node:module";
import * as schema from "../health-v9-final-temporal-implementation/b/lib/db/src/schema/rahal";
const require = createRequire(new URL("../../lib/db/package.json", import.meta.url));
const { drizzle } = require("drizzle-orm/node-postgres");
const { Pool } = require("pg");
const url = new URL(process.env.DATABASE_URL ?? "");
if (process.env.NODE_ENV !== "test" || url.hostname !== "127.0.0.1" ||
    !/^\/phase1_test_[a-z0-9_]+$/.test(url.pathname) || url.port !== "55444") {
  throw Error("Qualification DB adapter refuses non-private fixture");
}
export const pool = new Pool({ connectionString: url.toString() });
export const db = drizzle(pool, { schema });
export * from "../health-v9-final-temporal-implementation/b/lib/db/src/schema/rahal";
export * from "../../lib/db/src/migrationReadiness";