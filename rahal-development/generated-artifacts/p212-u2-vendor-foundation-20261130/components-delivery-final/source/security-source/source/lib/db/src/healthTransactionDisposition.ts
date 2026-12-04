import type { Pool } from "pg";
import {
  createD1TransactionExecutor,
  D1TransactionInfrastructureError,
  type D1TransactionQueries,
} from "./transactionDisposition";

export type HealthTransactionQueries<TSchema extends Record<string, unknown>> =
  Pick<D1TransactionQueries<TSchema>, "execute">;

export class HealthQueryAdmissionError extends Error {
  constructor(readonly reason: "CLOSED" | "CONCURRENT" | "OUTSTANDING") {
    super(`Health query admission rejected: ${reason}`);
    this.name = "HealthQueryAdmissionError";
  }
}

export type HealthTransactionOutcome =
  | "COMMIT_CONFIRMED"
  | "ROLLBACK_CONFIRMED"
  | "UNKNOWN";

export type HealthTransactionResult<T> =
  | {
    kind: "COMMITTED";
    outcome: "COMMIT_CONFIRMED";
    disposition: "RELEASED_CLEAN";
    value: T;
  }
  | {
    kind: "ROLLED_BACK";
    outcome: "ROLLBACK_CONFIRMED";
    disposition: "RELEASED_CLEAN";
    rejection: unknown;
  }
  | {
    kind: "INFRASTRUCTURE_FAILURE";
    outcome: HealthTransactionOutcome;
    disposition: D1TransactionInfrastructureError["disposition"];
    phase: D1TransactionInfrastructureError["phase"] | "UNCLASSIFIED";
    executorOutcome: D1TransactionInfrastructureError["outcome"] | "UNCLASSIFIED";
  };

function classifyOutcome(
  outcome: D1TransactionInfrastructureError["outcome"],
): HealthTransactionOutcome {
  if (outcome === "COMMIT_CONFIRMED" || outcome === "ROLLBACK_CONFIRMED") {
    return outcome;
  }
  return "UNKNOWN";
}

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
export function createHealthTransactionExecutor<
  TSchema extends Record<string, unknown>,
>(pool: Pool, schema: TSchema) {
  const executeOwned = createD1TransactionExecutor(pool, schema);

  return async function runHealthTransaction<T>(
    work: (tx: HealthTransactionQueries<TSchema>) => Promise<T>,
  ): Promise<HealthTransactionResult<T>> {
    const rollbackSignal = Symbol("Health callback rejection");
    let callbackRejected = false;
    let rejection: unknown;

    try {
      const value = await executeOwned(async (tx) => {
        let state: "ACTIVE" | "CLOSING" | "CLOSED" = "ACTIVE";
        let pending: Promise<void> | undefined;
        let poisoned = false;
        let poison: unknown;
        const fail = (error: unknown) => {
          if (!poisoned) { poisoned = true; poison = error; }
        };
        const healthQueries: HealthTransactionQueries<TSchema> = Object.freeze({
          execute: ((query: Parameters<typeof tx.execute>[0]) => {
            if (state !== "ACTIVE") return Promise.reject(new HealthQueryAdmissionError("CLOSED"));
            if (pending) {
              const error = new HealthQueryAdmissionError("CONCURRENT");
              fail(error);
              return Promise.reject(error);
            }
            // Eagerly consume Drizzle's lazy thenable; no raw builder escapes.
            const operation = Promise.resolve().then(() => tx.execute(query));
            pending = operation.then(
              () => { pending = undefined; },
              error => { fail(error); pending = undefined; },
            );
            return operation;
          }) as typeof tx.execute,
        });
        let callbackFailed = false;
        let callbackFailure: unknown;
        let callbackValue!: T;
        try {
          callbackValue = await work(healthQueries);
        } catch (error) {
          callbackFailed = true;
          callbackFailure = error;
        }
        state = "CLOSING";
        if (pending) {
          fail(new HealthQueryAdmissionError("OUTSTANDING"));
          await pending; // Fulfilled settlement observer, never a detached query.
        }
        state = "CLOSED";
        if (callbackFailed || poisoned) {
          callbackRejected = true;
          rejection = callbackFailed ? callbackFailure : poison;
          throw rollbackSignal;
        }
        return callbackValue;
      });
      return {
        kind: "COMMITTED", outcome: "COMMIT_CONFIRMED",
        disposition: "RELEASED_CLEAN", value,
      };
    } catch (error) {
      // The executor rethrows this private signal only after acknowledged
      // ROLLBACK, verified idle status, and successful clean lease release.
      if (callbackRejected && error === rollbackSignal) {
        return {
          kind: "ROLLED_BACK", outcome: "ROLLBACK_CONFIRMED",
          disposition: "RELEASED_CLEAN", rejection,
        };
      }
      if (error instanceof D1TransactionInfrastructureError) {
        return {
          kind: "INFRASTRUCTURE_FAILURE",
          outcome: classifyOutcome(error.outcome),
          disposition: error.disposition,
          phase: error.phase,
          executorOutcome: error.outcome,
        };
      }
      // No unclassified exception is evidence of commit, rollback, or release.
      return {
        kind: "INFRASTRUCTURE_FAILURE", outcome: "UNKNOWN",
        disposition: "DISPOSITION_UNCONFIRMED", phase: "UNCLASSIFIED",
        executorOutcome: "UNCLASSIFIED",
      };
    }
  };
}
