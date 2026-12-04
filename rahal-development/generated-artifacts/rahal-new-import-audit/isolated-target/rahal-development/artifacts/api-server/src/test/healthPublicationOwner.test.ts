import { verifyFocusedHealthIsolation } from "./helpers/focusedHealthIsolation";
import type { Request, Response } from "express";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  HealthOwnerStateUnavailableError,
  lockExistingHealthOwner,
} from "../lib/healthPublicationOwner";

const mocks = vi.hoisted(() => ({
  load: vi.fn(),
  readHealthAccess: vi.fn(),
  runHealthTransaction: vi.fn(),
  db: { execute: vi.fn(), transaction: vi.fn() },
}));
vi.mock("@workspace/db", () => ({ db: mocks.db, runHealthTransaction: mocks.runHealthTransaction }));
vi.mock("../routes/maintenance", () => ({ load: mocks.load }));
vi.mock("../lib/authenticatedUser", () => ({
  authenticatedUserId: () => "owner-test",
}));
vi.mock("../lib/healthProtectedRead", async (importOriginal) => ({
  ...await importOriginal<typeof import("../lib/healthProtectedRead")>(),
  // Access is deliberately stubbed: this suite verifies owner acquisition and
  // its route placement, NOT protected access evaluation or Authorization A.
  readHealthAccess: mocks.readHealthAccess,
}));

import router, { calculateAndPersist } from "../routes/healthIntelligence";
import { HEALTH_CATEGORIES } from "../lib/healthEngine";

const dialect = new PgDialect();
function compile(query: SQL) { return dialect.sqlToQuery(query); }
function queryText(query: SQL) {
  return compile(query).sql.replace(/\s+/g, " ").trim();
}

// All SQL goes to in-memory fakes. No real DB or HTTP server is used.
describe("Health existing-owner acquisition", () => {
  it("enforces shared I/O isolation even when forbidden exceptions are caught", verifyFocusedHealthIsolation);
  it("uses one parameterized SELECT FOR UPDATE NOWAIT and an execute-only facade", async () => {
    const ownerId = "owner' with SQL-like text";
    const execute = vi.fn(async (_query: SQL) => ({ rows: [{ owner_id: ownerId }] }));
    await lockExistingHealthOwner(Object.freeze({ execute }), ownerId);

    expect(execute).toHaveBeenCalledTimes(1);
    const query = execute.mock.calls[0][0] as SQL;
    expect(queryText(query)).toBe(
      "select owner_id from sync_owner_state where owner_id = $1 for update nowait",
    );
    expect(compile(query).params).toEqual([ownerId]);
  });

  it.each([
    { label: "missing O", rows: [] },
    { label: "wrong owner", rows: [{ owner_id: "someone-else" }] },
    { label: "malformed row", rows: [{}] },
    {
      label: "ambiguous population",
      rows: [{ owner_id: "owner-test" }, { owner_id: "owner-test" }],
    },
  ])("rejects $label without initialization or retry", async ({ rows }) => {
    const execute = vi.fn(async (_query: SQL) => ({ rows }));
    await expect(lockExistingHealthOwner({ execute }, "owner-test"))
      .rejects.toBeInstanceOf(HealthOwnerStateUnavailableError);
    expect(execute).toHaveBeenCalledTimes(1);
    expect(queryText(execute.mock.calls[0][0] as SQL)).toMatch(/^select /);
  });

  it("propagates contention without retry, fallback, or cleanup claims", async () => {
    const contention = Object.assign(new Error("row lock unavailable"), { code: "55P03" });
    const execute = vi.fn(async () => { throw contention; });
    await expect(lockExistingHealthOwner({ execute }, "owner-test")).rejects.toBe(contention);
    expect(execute).toHaveBeenCalledTimes(1);
  });
});

describe("existing-owner acquisition in actual Health route callbacks", () => {
  const ownerId = "owner-test";
  const motorcycleId = "bike-test";
  let statements: string[];
  let ownerRows: { owner_id: string }[];
  let lockFailure: Error | undefined;
  let currentEpoch: string;
  let tx: { execute: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.clearAllMocks();
    statements = [];
    ownerRows = [{ owner_id: ownerId }];
    lockFailure = undefined;
    currentEpoch = "epoch-test";
    mocks.load.mockResolvedValue({
      bike: { id: motorcycleId, revision: 1, current_mileage: "100" },
      context: {
        manufacturer: "Test", model: "Model", modelYear: 2026,
        engineSize: "UNKNOWN", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
      },
      requestedSevereUseConditions: [],
      facts: [], conflicts: [], calculationHistory: [],
    });
    mocks.readHealthAccess.mockImplementation(async () => {
      statements.push("access");
      return { authorizationAt: new Date() };
    });
    mocks.db.execute.mockImplementation(async (query: SQL) => {
      const text = queryText(query);
      if (text.includes("from motorcycle_ownerships")) {
        return { rows: [{ id: "epoch-test", started_at: "2026-01-01T00:00:00.000Z" }] };
      }
      if (text.includes("from maintenance_records") || text.includes("from motorcycle_history_events")) {
        return { rows: [] };
      }
      throw new Error(`Unexpected detached query in fixture: ${text}`);
    });
    tx = {
      execute: vi.fn(async (query: SQL) => {
        const text = queryText(query);
        statements.push(text);
        if (text.includes("from sync_owner_state")) {
          if (lockFailure) throw lockFailure;
          return { rows: ownerRows };
        }
        if (text.includes("from motorcycle_ownerships")) return {
          rows: [{ id: currentEpoch, started_at: "2026-01-01T00:00:00.000Z" }],
        };
        if (text.includes("from maintenance_records") || text.includes("from motorcycle_history_events")) {
          return { rows: [] };
        }
        if (text.includes("from health_snapshots")) {
          return { rows: [{
            id: "snapshot-test", motorcycle_id: motorcycleId,
            overall_score: null, overall_status: "INSUFFICIENT_EVIDENCE",
            confidence: 0, evidence_coverage: 0, calculation_version: "9.0.0",
            calculated_at: "2026-01-01T00:00:00.000Z",
            warnings: [], positive_factors: [], negative_factors: [], missing_evidence: [],
          }] };
        }
        if (text.includes("from health_category_results")) {
          return { rows: HEALTH_CATEGORIES.map((category_id) => ({
            category_id, score: null, status: "INSUFFICIENT_EVIDENCE",
            confidence: 0, evidence_coverage: 0, evidence_count: 0,
            positive_factors: [], negative_factors: [], warnings: [], missing_evidence: [],
          })) };
        }
        throw new Error(`Unexpected publication query in fixture: ${text}`);
      }),
    };
    // This is not a simulated native transaction acknowledgement/disposition.
    mocks.runHealthTransaction.mockImplementation(async (work: (tx: unknown) => unknown) => {
      try {
        return { kind: "COMMITTED", outcome: "COMMIT_CONFIRMED", disposition: "RELEASED_CLEAN", value: await work(tx) };
      } catch (rejection) {
        return { kind: "ROLLED_BACK", outcome: "ROLLBACK_CONFIRMED", disposition: "RELEASED_CLEAN", rejection };
      }
    });
  });

  function request() {
    return { params: { motorcycleId }, query: {} } as unknown as Request;
  }

  it("acquires existing O before access and output reads without ORM initialization", async () => {
    const result = await calculateAndPersist(mocks.db, motorcycleId, ownerId, request());
    expect(result.motorcycleId).toBe(motorcycleId);
    expect(statements[0]).toMatch(/^select owner_id from sync_owner_state .*for update nowait$/);
    expect(statements[1]).toBe("access");
    expect(statements.some((text) => /\b(insert|update|delete)\b/.test(
      text.replace("for update nowait", ""),
    ))).toBe(false);
    expect(mocks.runHealthTransaction).toHaveBeenCalledTimes(2);
    expect(mocks.db.transaction).not.toHaveBeenCalled();
  });

  it("rejects missing O before access, snapshot lookup, or insertion", async () => {
    ownerRows = [];
    await expect(calculateAndPersist(mocks.db, motorcycleId, ownerId, request()))
      .rejects.toBeInstanceOf(HealthOwnerStateUnavailableError);
    expect(mocks.readHealthAccess).not.toHaveBeenCalled();
    expect(statements).toHaveLength(1);
  });

  it("rejects contended O without publication, retry, or snapshot fallback", async () => {
    lockFailure = Object.assign(new Error("row lock unavailable"), { code: "55P03" });
    await expect(calculateAndPersist(mocks.db, motorcycleId, ownerId, request()))
      .rejects.toBe(lockFailure);
    expect(mocks.readHealthAccess).not.toHaveBeenCalled();
    expect(statements).toHaveLength(1);
    expect(mocks.runHealthTransaction).toHaveBeenCalledTimes(1);
  });

  it("retains the existing epoch mismatch guard before output use", async () => {
    currentEpoch = "replacement-epoch";
    expect(await calculateAndPersist(mocks.db, motorcycleId, ownerId, request())).toBeNull();
    expect(statements.some((text) => text.includes("health_snapshots"))).toBe(false);
  });

  it("fails history closed on missing O before detached snapshot/category reads", async () => {
    ownerRows = [];
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
    const layer = router.stack.find((entry) => entry.route?.path === "/motorcycles/:motorcycleId/health/history");
    const handler = layer!.route!.stack[0].handle;
    await handler(request(), response as unknown as Response, vi.fn());

    expect(response.status).toHaveBeenCalledWith(503);
    expect(response.json).toHaveBeenCalledWith({
      error: "Health unavailable", code: "HEALTH_UNAVAILABLE",
    });
    expect(mocks.readHealthAccess).not.toHaveBeenCalled();
    expect(mocks.db.execute).not.toHaveBeenCalled();
    expect(statements).toHaveLength(1);
  });
});
