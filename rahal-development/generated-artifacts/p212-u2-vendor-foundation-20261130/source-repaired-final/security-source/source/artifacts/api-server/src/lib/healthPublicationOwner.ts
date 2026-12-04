import { sql, type SQL } from "drizzle-orm";

type HealthOwnerLockQueries = {
  execute(query: SQL): PromiseLike<{ rows: { owner_id?: unknown }[] }>;
};

export class HealthOwnerStateUnavailableError extends Error {
  constructor() {
    super("Existing Health owner state is unavailable");
    this.name = "HealthOwnerStateUnavailableError";
  }
}

/**
 * Acquire existing O only, using the execute-only Health SQL interface.
 * Missing O rejects: no INSERT, reconciliation, U acquisition, or retry.
 * A conflicting row lock rejects via NOWAIT; the caller owns rollback and
 * disposition. Successful acquisition does not prove input-population coverage,
 * access authorization, transaction termination, or publication safety.
 */
export async function lockExistingHealthOwner(
  tx: HealthOwnerLockQueries,
  ownerId: string,
): Promise<void> {
  const result = await tx.execute(sql`
    select owner_id from sync_owner_state
    where owner_id = ${ownerId}
    for update nowait
  `);
  if (result.rows.length !== 1 || result.rows[0]?.owner_id !== ownerId) {
    throw new HealthOwnerStateUnavailableError();
  }
}
