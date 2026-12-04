import type { Pool } from "pg";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../../docs/health-v9-final-temporal-implementation/b/lib/db/src/schema/rahal";

// Static declaration of docs/health-v9-native-qualification/db-adapter.ts.
// That immutable runtime adapter uses createRequire for these two exports;
// preserve its archived schema rather than substituting the current schema.
export declare const pool: Pool;
export declare const db: NodePgDatabase<typeof schema>;
export * from "../../../docs/health-v9-final-temporal-implementation/b/lib/db/src/schema/rahal";
export * from "../../../lib/db/src/migrationReadiness";
