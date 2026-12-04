import { EventEmitter } from "node:events";
import { sql } from "drizzle-orm";
import type { Pool, PoolClient, QueryResult } from "pg";
import { describe, expect, it, vi } from "vitest";
import { createHealthTransactionExecutor } from "../../../../lib/db/src/healthTransactionDisposition";
import { D1TransactionInfrastructureError } from "../../../../lib/db/src/transactionDisposition";

// Exercises the real adapter, executor, and Drizzle facade with fake clients.
// No database/pool connections are created. These tests establish local
// classification behavior, not native ACK, termination, or publication proof.
function acknowledgement(command: string): QueryResult {
  return { command, rows: [], rowCount: 0, oid: 0, fields: [] };
}

class FakeClient extends EventEmitter {
  status = "I";
  commands: string[] = [];
  releases: boolean[] = [];
  onQuery?: (command: string) => Promise<QueryResult | undefined>;
  onRelease?: (destroy: boolean) => void;

  getTransactionStatus() { return this.status; }

  async query(command: string | { text: string }): Promise<QueryResult> {
    const text = typeof command === "string" ? command : command.text;
    this.commands.push(text);
    const override = await this.onQuery?.(text);
    if (override) return override;
    if (text === "BEGIN") this.status = "T";
    if (text === "COMMIT" || text === "ROLLBACK") this.status = "I";
    return acknowledgement(text.split(" ")[0].toUpperCase());
  }

  release(destroy = false) {
    this.releases.push(destroy);
    this.onRelease?.(destroy);
  }
}

function fixture() {
  const client = new FakeClient();
  const connect = vi.fn(async () => client as unknown as PoolClient);
  const pool = { connect } as unknown as Pool;
  return { client, connect, run: createHealthTransactionExecutor(pool, {}) };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

describe("Health transaction disposition adapter (fake clients only)", () => {
  it("returns a value only after acknowledged COMMIT and clean release", async () => {
    const { client, connect, run } = fixture();
    const result = await run(async (tx) => {
      expect(Object.keys(tx)).toEqual(["execute"]);
      expect(Object.isFrozen(tx)).toBe(true);
      const query = await tx.execute(sql`select 1`);
      expect(query.rows).toEqual([]);
      return { snapshotId: "test-only" };
    });

    expect(result).toEqual({
      kind: "COMMITTED", outcome: "COMMIT_CONFIRMED",
      disposition: "RELEASED_CLEAN", value: { snapshotId: "test-only" },
    });
    expect(client.commands).toEqual(["BEGIN", "select 1", "COMMIT"]);
    expect(client.releases).toEqual([false]);
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it.each([
    { label: "Error", rejection: new Error("business rejection") },
    { label: "Symbol", rejection: Symbol("business rejection") },
    { label: "undefined", rejection: undefined },
    {
      label: "infrastructure-shaped callback error",
      rejection: new D1TransactionInfrastructureError(
        "COMMIT_PENDING", "COMMIT_UNKNOWN", "REMOVAL_REQUESTED", "RETURNED",
      ),
    },
  ])("preserves $label only after confirmed rollback", async ({ rejection }) => {
    const { client, run } = fixture();
    const result = await run(async () => { throw rejection; });

    expect(result.kind).toBe("ROLLED_BACK");
    expect(result.outcome).toBe("ROLLBACK_CONFIRMED");
    expect(result.disposition).toBe("RELEASED_CLEAN");
    if (result.kind === "ROLLED_BACK") expect(result.rejection).toBe(rejection);
    expect(client.commands).toEqual(["BEGIN", "ROLLBACK"]);
    expect(client.releases).toEqual([false]);
  });

  it("keeps lost COMMIT acknowledgement UNKNOWN without rollback or retry", async () => {
    const { client, connect, run } = fixture();
    client.onQuery = async (command) => {
      if (command === "COMMIT") {
        client.status = "I"; // Model server commit followed by lost ACK.
        throw new Error("transport detail must not escape");
      }
      return undefined;
    };

    const result = await run(async () => "must not escape");
    expect(result).toMatchObject({
      kind: "INFRASTRUCTURE_FAILURE", outcome: "UNKNOWN",
      executorOutcome: "COMMIT_UNKNOWN", disposition: "REMOVAL_REQUESTED",
    });
    expect(result).not.toHaveProperty("value");
    expect(JSON.stringify(result)).not.toContain("transport detail");
    expect(client.commands).toEqual(["BEGIN", "COMMIT"]);
    expect(client.releases).toEqual([true]);
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it.each(["wrong command", "non-idle status"])(
    "does not confirm COMMIT with %s",
    async (fault) => {
      const { client, run } = fixture();
      client.onQuery = async (command) => {
        if (command !== "COMMIT") return undefined;
        client.status = fault === "non-idle status" ? "T" : "I";
        return acknowledgement(fault === "wrong command" ? "ROLLBACK" : "COMMIT");
      };

      expect(await run(async () => 1)).toMatchObject({
        kind: "INFRASTRUCTURE_FAILURE", outcome: "UNKNOWN",
        disposition: "REMOVAL_REQUESTED",
      });
      expect(client.commands).toEqual(["BEGIN", "COMMIT"]);
      expect(client.releases).toEqual([true]);
    },
  );

  it("does not claim rollback when rollback acknowledgement is lost", async () => {
    const { client, run } = fixture();
    client.onQuery = async (command) => {
      if (command === "ROLLBACK") throw new Error("rollback ACK lost");
      return undefined;
    };

    const result = await run(async () => { throw new Error("business failure"); });
    expect(result).toMatchObject({
      kind: "INFRASTRUCTURE_FAILURE", outcome: "UNKNOWN",
      executorOutcome: "TERMINATION_UNPROVEN", disposition: "REMOVAL_REQUESTED",
    });
    expect(result).not.toHaveProperty("rejection");
    expect(client.commands).toEqual(["BEGIN", "ROLLBACK"]);
    expect(client.releases).toEqual([true]);
  });

  it.each(["COMMIT", "ROLLBACK"])(
    "retains known %s outcome but not success when clean release fails",
    async (command) => {
      const { client, run } = fixture();
      client.onRelease = () => { throw new Error("release failure"); };
      const result = await run(async () => {
        if (command === "ROLLBACK") throw new Error("business failure");
        return "not a success response";
      });

      expect(result).toMatchObject({
        kind: "INFRASTRUCTURE_FAILURE",
        outcome: command === "COMMIT" ? "COMMIT_CONFIRMED" : "ROLLBACK_CONFIRMED",
        disposition: "DISPOSITION_UNCONFIRMED",
      });
      expect(result).not.toHaveProperty("value");
      expect(result).not.toHaveProperty("rejection");
      expect(client.commands).toEqual(["BEGIN", command]);
      expect(client.releases).toEqual([false]); // No second release or cleanup.
    },
  );

  it("fails closed before BEGIN when native transaction status is unavailable", async () => {
    const { client, run } = fixture();
    Object.defineProperty(client, "getTransactionStatus", { value: undefined });
    const work = vi.fn(async () => 1);

    expect(await run(work)).toMatchObject({
      kind: "INFRASTRUCTURE_FAILURE", outcome: "UNKNOWN",
      // The existing executor records its last phase after removal request,
      // not the initial failing phase. Do not invent a preserved SETUP phase.
      phase: "FINALIZING", executorOutcome: "TERMINATION_UNPROVEN",
      disposition: "REMOVAL_REQUESTED",
    });
    expect(work).not.toHaveBeenCalled();
    expect(client.commands).toEqual([]);
    expect(client.releases).toEqual([true]);
  });

  it("reports acquisition failure without claiming a lease or rollback", async () => {
    const connect = vi.fn(async () => { throw new Error("acquisition failure"); });
    const run = createHealthTransactionExecutor({ connect } as unknown as Pool, {});
    const work = vi.fn(async () => 1);

    expect(await run(work)).toMatchObject({
      kind: "INFRASTRUCTURE_FAILURE", outcome: "UNKNOWN",
      disposition: "NO_LEASE", phase: "ACQUIRING",
    });
    expect(work).not.toHaveBeenCalled();
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("does not release or detach a pending COMMIT on fatal connection notification", async () => {
    const { client, run } = fixture();
    const commitStarted = deferred<void>();
    const commitCompletion = deferred<QueryResult>();
    client.onQuery = async (command) => {
      if (command !== "COMMIT") return undefined;
      commitStarted.resolve(undefined);
      return commitCompletion.promise;
    };
    let settled = false;
    const operation = run(async () => 1).then((result) => {
      settled = true;
      return result;
    });

    await commitStarted.promise;
    client.emit("error", new Error("fatal connection notification"));
    await Promise.resolve();
    expect(settled).toBe(false);
    expect(client.releases).toEqual([]);

    client.status = "I";
    commitCompletion.resolve(acknowledgement("COMMIT"));
    expect(await operation).toMatchObject({
      kind: "INFRASTRUCTURE_FAILURE", outcome: "UNKNOWN",
      disposition: "REMOVAL_REQUESTED", executorOutcome: "COMMIT_UNKNOWN",
    });
    expect(client.commands).toEqual(["BEGIN", "COMMIT"]);
    expect(client.releases).toEqual([true]);
  });

  it("does not turn failed removal into termination or try release twice", async () => {
    const { client, run } = fixture();
    client.onQuery = async (command) => {
      if (command === "COMMIT") throw new Error("lost ACK");
      return undefined;
    };
    client.onRelease = () => { throw new Error("removal failed"); };

    expect(await run(async () => 1)).toMatchObject({
      kind: "INFRASTRUCTURE_FAILURE", outcome: "UNKNOWN",
      disposition: "DISPOSITION_UNCONFIRMED",
    });
    expect(client.releases).toEqual([true]);
    expect(client.commands).toEqual(["BEGIN", "COMMIT"]);
  });
});
