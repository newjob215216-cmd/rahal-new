// Bundle-only entry for a future authorized disposable launcher.
// Importing the resulting bundle is NOT part of preparation validation.
import { pool, runD1Transaction } from "../../lib/db/src/index";
import { sql } from "drizzle-orm";

export { pool, sql };
export const run = runD1Transaction;
// The launcher must verify a private session, supply a whitelist child environment,
// and connect the public fixture modules. No CLI, campaign or auto-execution here.
