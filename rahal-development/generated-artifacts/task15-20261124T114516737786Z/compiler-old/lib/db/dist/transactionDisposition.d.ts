import { type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";
type Phase = "ACQUIRING" | "SETUP" | "BEGIN_PENDING" | "ACTIVE_CALLBACK" | "COMMIT_PENDING" | "ROLLBACK_PENDING" | "FINALIZING" | "SETTLED";
type Outcome = "TERMINATION_UNPROVEN" | "ACTIVE" | "COMMIT_UNKNOWN" | "COMMIT_CONFIRMED" | "ROLLBACK_CONFIRMED";
type Disposition = "NO_LEASE" | "OWNED_UNPROVEN" | "OWNED_ACTIVE" | "OWNED_PENDING" | "CLEAN_OWNED" | "UNSAFE_OWNED" | "RELEASED_CLEAN" | "REMOVAL_REQUESTED" | "DISPOSITION_UNCONFIRMED";
type CallbackOutcome = "NOT_RUN" | "RETURNED" | "REJECTED";
export type D1TransactionQueries<TSchema extends Record<string, unknown>> = Pick<NodePgDatabase<TSchema>, "select" | "insert" | "update" | "delete" | "execute">;
export declare class D1TransactionInfrastructureError extends Error {
    readonly phase: Phase;
    readonly outcome: Outcome;
    readonly disposition: Disposition;
    readonly callbackOutcome: CallbackOutcome;
    constructor(phase: Phase, outcome: Outcome, disposition: Disposition, callbackOutcome: CallbackOutcome);
}
/**
 * Explicit opt-in for the five D1 producers, not a replacement for db.transaction.
 * The supported callbacks serialize/await their queries and never issue transaction
 * controls or retain the facade/builders after settlement. No recovery is attempted.
 */
export declare function createD1TransactionExecutor<TSchema extends Record<string, unknown>>(pool: Pool, schema: TSchema): <T>(work: (tx: D1TransactionQueries<TSchema>) => Promise<T>) => Promise<T>;
export {};
//# sourceMappingURL=transactionDisposition.d.ts.map