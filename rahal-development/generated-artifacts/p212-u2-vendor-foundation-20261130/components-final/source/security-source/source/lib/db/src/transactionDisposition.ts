import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Pool, PoolClient } from "pg";

type Phase = "ACQUIRING" | "SETUP" | "BEGIN_PENDING" | "ACTIVE_CALLBACK"
  | "COMMIT_PENDING" | "ROLLBACK_PENDING" | "FINALIZING" | "SETTLED";
type Outcome = "TERMINATION_UNPROVEN" | "ACTIVE" | "COMMIT_UNKNOWN"
  | "COMMIT_CONFIRMED" | "ROLLBACK_CONFIRMED";
type Disposition = "NO_LEASE" | "OWNED_UNPROVEN" | "OWNED_ACTIVE"
  | "OWNED_PENDING" | "CLEAN_OWNED" | "UNSAFE_OWNED" | "RELEASED_CLEAN"
  | "REMOVAL_REQUESTED" | "DISPOSITION_UNCONFIRMED";
type CallbackOutcome = "NOT_RUN" | "RETURNED" | "REJECTED";

export type D1TransactionQueries<TSchema extends Record<string, unknown>> = Pick<
  NodePgDatabase<TSchema>, "select" | "insert" | "update" | "delete" | "execute"
>;

// No business fields, SQL, transport error text, or callback cause are copied.
// Routes retain their existing error presentation; UNKNOWN is not a new DTO.
export class D1TransactionInfrastructureError extends Error {
  constructor(
    readonly phase: Phase,
    readonly outcome: Outcome,
    readonly disposition: Disposition,
    readonly callbackOutcome: CallbackOutcome,
  ) {
    super("D1 transaction infrastructure failure");
    this.name = "D1TransactionInfrastructureError";
  }
}

type StatusClient = PoolClient & { getTransactionStatus(): unknown };

function hasTransactionStatus(client: PoolClient): client is StatusClient {
  return "getTransactionStatus" in client
    && typeof client.getTransactionStatus === "function";
}

/**
 * Explicit opt-in for the five D1 producers, not a replacement for db.transaction.
 * The supported callbacks serialize/await their queries and never issue transaction
 * controls or retain the facade/builders after settlement. No recovery is attempted.
 */
export function createD1TransactionExecutor<TSchema extends Record<string, unknown>>(
  pool: Pool,
  schema: TSchema,
) {
  return async function runD1Transaction<T>(
    work: (tx: D1TransactionQueries<TSchema>) => Promise<T>,
  ): Promise<T> {
    let phase: Phase = "ACQUIRING";
    let outcome: Outcome = "TERMINATION_UNPROVEN";
    let disposition: Disposition = "NO_LEASE";
    let callbackOutcome: CallbackOutcome = "NOT_RUN";
    let client: PoolClient | undefined;
    let releaseAttempted = false;
    let fatalObserved = false;
    let callbackError: unknown;
    let result!: T;

    let notifyPendingFailure: (() => void) | undefined;
    // Notification never rejects or disposes: settlement remains owned below.
    const onActiveError = (): void => {
      fatalObserved = true;
      notifyPendingFailure?.();
    };
    const failure = () => new D1TransactionInfrastructureError(
      phase, outcome, disposition, callbackOutcome,
    );
    const requireLive = (): void => {
      if (fatalObserved) throw failure();
    };
    const observePending = async <V>(operation: Promise<V>): Promise<V> => {
      // Both branches fulfill with a classified result, so a fatal notification
      // cannot detach an unobserved operation rejection.
      const settled = operation.then(
        (value) => ({ kind: "value" as const, value }),
        (error: unknown) => ({ kind: "error" as const, error }),
      );
      const notification = new Promise<"fatal" | "settled">((resolve) => {
        notifyPendingFailure = () => resolve("fatal");
        if (fatalObserved) resolve("fatal");
        // settled cannot reject; this observer only resolves our notification.
        void settled.then(() => resolve("settled"));
      });
      try {
        if (await notification === "fatal") disposition = "UNSAFE_OWNED";
        // Notification is not cleanup proof. Retain the lease even if this
        // settlement remains indefinitely pending after a fatal event.
        const completion = await settled;
        if (completion.kind === "error") throw completion.error;
        return completion.value;
      } finally {
        notifyPendingFailure = undefined;
      }
    };
    const release = (clean: boolean): void => {
      if (!client || releaseAttempted) throw failure();
      phase = "FINALIZING";
      releaseAttempted = true; // Must precede either public release call.
      try {
        if (clean) {
          client.release();
          disposition = "RELEASED_CLEAN";
        } else {
          client.release(true);
          // void release is not a native acknowledgement of completed shutdown.
          disposition = "REMOVAL_REQUESTED";
        }
        // Remove only our observer, after the pool has installed its idle owner.
        client.removeListener("error", onActiveError);
      } catch {
        // Ownership/accounting may now be ambiguous. Never release twice, close
        // a possibly handed-off client, or claim that cleanup completed.
        disposition = "DISPOSITION_UNCONFIRMED";
        throw failure();
      }
    };

    try {
      client = await pool.connect();
      disposition = "OWNED_UNPROVEN";
      phase = "SETUP";
      client.on("error", onActiveError);
      if (!hasTransactionStatus(client)) throw failure();
      const leasedClient = client;
      const database = drizzle(leasedClient, { schema });
      // Do not expose database.$client, transaction, or any session internals.
      const queries: D1TransactionQueries<TSchema> = Object.freeze({
        select: database.select.bind(database),
        insert: database.insert.bind(database),
        update: database.update.bind(database),
        delete: database.delete.bind(database),
        execute: database.execute.bind(database),
      });
      const acknowledge = async (
        command: "BEGIN" | "COMMIT" | "ROLLBACK",
        status: "T" | "I",
      ): Promise<void> => {
        requireLive();
        disposition = "OWNED_PENDING";
        // Proof belongs to this awaited command, never an earlier status sample.
        const completion = await observePending(leasedClient.query(command));
        requireLive();
        if (Array.isArray(completion) || completion.command !== command
          || leasedClient.getTransactionStatus() !== status) {
          throw failure();
        }
        requireLive();
      };

      phase = "BEGIN_PENDING";
      await acknowledge("BEGIN", "T");
      requireLive();
      outcome = "ACTIVE";
      disposition = "OWNED_ACTIVE";
      phase = "ACTIVE_CALLBACK";
      try {
        result = await observePending(work(queries));
        callbackOutcome = "RETURNED";
      } catch (error) {
        callbackOutcome = "REJECTED";
        callbackError = error;
      }
      requireLive();
      if (callbackOutcome === "REJECTED") {
        phase = "ROLLBACK_PENDING";
        outcome = "TERMINATION_UNPROVEN";
        await acknowledge("ROLLBACK", "I");
        outcome = "ROLLBACK_CONFIRMED";
      } else {
        phase = "COMMIT_PENDING";
        outcome = "COMMIT_UNKNOWN";
        await acknowledge("COMMIT", "I");
        outcome = "COMMIT_CONFIRMED";
      }
      disposition = "CLEAN_OWNED";
      requireLive();
      release(true);
      requireLive();
      phase = "SETTLED";
    } catch {
      if (client && !releaseAttempted) {
        disposition = "UNSAFE_OWNED";
        // The only unproven-termination branch. No reset/rollback retry/final.
        release(false);
      }
      // A release exception already set DISPOSITION_UNCONFIRMED; a successful
      // destructive release is only REMOVAL_REQUESTED, never "recovered".
      throw failure();
    }

    // Outside the infrastructure catch: preserve arbitrary callback rejection
    // identity (including a private Symbol or undefined) only after clean release.
    if (callbackOutcome === "REJECTED") throw callbackError;
    return result;
  };
}
