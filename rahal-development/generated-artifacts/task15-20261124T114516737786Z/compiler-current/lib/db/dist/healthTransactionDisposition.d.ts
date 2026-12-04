import type { Pool } from "pg";
import { D1TransactionInfrastructureError, type D1TransactionQueries } from "./transactionDisposition";
export type HealthTransactionQueries<TSchema extends Record<string, unknown>> = Pick<D1TransactionQueries<TSchema>, "execute">;
export declare class HealthQueryAdmissionError extends Error {
    readonly reason: "CLOSED" | "CONCURRENT" | "OUTSTANDING";
    constructor(reason: "CLOSED" | "CONCURRENT" | "OUTSTANDING");
}
export type HealthTransactionOutcome = "COMMIT_CONFIRMED" | "ROLLBACK_CONFIRMED" | "UNKNOWN";
export type HealthTransactionResult<T> = {
    kind: "COMMITTED";
    outcome: "COMMIT_CONFIRMED";
    disposition: "RELEASED_CLEAN";
    value: T;
} | {
    kind: "ROLLED_BACK";
    outcome: "ROLLBACK_CONFIRMED";
    disposition: "RELEASED_CLEAN";
    rejection: unknown;
} | {
    kind: "INFRASTRUCTURE_FAILURE";
    outcome: HealthTransactionOutcome;
    disposition: D1TransactionInfrastructureError["disposition"];
    phase: D1TransactionInfrastructureError["phase"] | "UNCLASSIFIED";
    executorOutcome: D1TransactionInfrastructureError["outcome"] | "UNCLASSIFIED";
};
/**
 * Health opt-in to the existing leased-client/command-ACK primitive.
 * Does not adopt D1 receipt, replay, owner initialization, or business semantics.
 *
 * Compatibility: the Health SQL path needs execute; this adapter exposes only
 * that method, never transaction controls, $client, or ORM/session internals.
 * Health admission is revocable and single-flight. Callback settlement closes
 * admission and drains admitted work before the underlying terminal command.
 * This is not a sandbox: transaction-control SQL remains prohibited.
 *
 * A private rejection signal preserves arbitrary callback failures while
 * distinguishing acknowledged rollback from executor infrastructure failures.
 * Only COMMITTED carries a value. A confirmed terminal outcome can coexist
 * with failed disposition; such a result remains INFRASTRUCTURE_FAILURE.
 *
 * No retry, fallback, additional cleanup, or termination proof is introduced.
 * Removal requested is not termination confirmed. This component performs no
 * access evaluation or domain locking and is not a publication authority.
 * No pool is created here; the caller supplies the existing pool and schema.
 */
export declare function createHealthTransactionExecutor<TSchema extends Record<string, unknown>>(pool: Pool, schema: TSchema): <T>(work: (tx: HealthTransactionQueries<TSchema>) => Promise<T>) => Promise<HealthTransactionResult<T>>;
//# sourceMappingURL=healthTransactionDisposition.d.ts.map