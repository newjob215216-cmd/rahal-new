import { verifyFocusedHealthIsolation } from "./helpers/focusedHealthIsolation";
import type { Request, Response, NextFunction } from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SQL } from "drizzle-orm";
import { AsyncLocalStorage } from "node:async_hooks";
import { deferred, HealthReadFixture } from "./helpers/healthProtectedReadFixture";

const mocks = vi.hoisted(() => ({
  load: vi.fn(), run: vi.fn(),
  db: { execute: vi.fn(), transaction: vi.fn(() => { throw new Error("No ORM transaction allowed"); }) },
}));
vi.mock("@workspace/db", () => ({ db: mocks.db, runHealthTransaction: mocks.run }));
vi.mock("../routes/maintenance", () => ({ load: mocks.load }));
vi.mock("../lib/authenticatedUser", () => ({
  authenticatedUserId: (req: any) => req.testOwner ?? "owner-test",
}));
import router from "../routes/healthIntelligence";
import { garageAccessMiddleware, provisionOutsideHealth } from "../middlewares/garageAccess";
import { HEALTH_CATEGORIES } from "../lib/healthEngine";
import * as accessDecision from "../lib/healthAccessDecision";
import { committedHealthValue, HealthReadUnavailableError, readHealthAccess } from "../lib/healthProtectedRead";
import { lockExistingHealthOwner } from "../lib/healthPublicationOwner";

// Actual guard, SQL adapter, calculator/coalescer, route callbacks AND terminal
// executor. Only maintenance data loading, auth identity, pool and rows are fake.
describe("protected Health production call paths (database-free)", () => {
  it("enforces shared I/O isolation even when forbidden exceptions are caught", verifyFocusedHealthIsolation);
  let f: HealthReadFixture;
  const contexts = new AsyncLocalStorage<symbol>();
  const now = new Date("2026-10-11T12:00:00.000Z");
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(now);
    f = new HealthReadFixture();
    f.context = () => contexts.getStore();
    mocks.run.mockImplementation(work => f.run(work));
    mocks.db.execute.mockImplementation((query: SQL) => f.detached(query));
    mocks.load.mockResolvedValue({
      bike: { id: f.motorcycleId, revision: 1, current_mileage: "100" },
      context: {
        manufacturer: "Test", model: "Model", modelYear: 2026, engineSize: "UNKNOWN",
        variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
      },
      requestedSevereUseConditions: [], facts: [], conflicts: [], calculationHistory: [],
    });
  });
  afterEach(() => vi.useRealTimers());

  function invocation(suffix = "", method = "GET", query = {}, middleware = true, path = `/motorcycles/${f.motorcycleId}/health${suffix}`, routeMotorcycleId: string | string[] = f.motorcycleId) {
    const context = Symbol(suffix);
    const errors: unknown[] = [];
    const request = {
      method, path,
      params: { motorcycleId: routeMotorcycleId }, query,
      log: { error: ({ error }: { error: unknown }) => errors.push(error) },
    } as unknown as Request;
    let status = 200;
    const done = deferred();
    const response = {
      status: vi.fn((value: number) => { status = value; return response; }),
      setHeader: vi.fn(),
      json: vi.fn((_value: unknown) => {
        // Successful output cannot precede the relevant clean lease release.
        if (status === 200) expect(f.clients.filter(c => c.context === context).at(-1)?.released).toBe(true);
        done.resolve(); return response;
      }),
    };
    const layer = router.stack.find(entry => entry.route?.path === `/motorcycles/:motorcycleId/health${suffix}`);
    const handler = layer!.route!.stack[0].handle;
    const next: NextFunction = () => { void handler(request, response as unknown as Response, vi.fn()); };
    const start = async () => {
      if (middleware) await garageAccessMiddleware(request, response as unknown as Response, next);
      else next();
    };
    void contexts.run(context, start);
    return { request, response, errors, finished: done.promise.then(() => ({
      status, body: response.json.mock.calls[0]?.[0] as any,
    })) };
  }
  async function until(predicate: () => boolean) {
    for (let n = 0; n < 300 && !predicate(); n++) await Promise.resolve();
    expect(predicate()).toBe(true);
  }
  function noRepair() {
    expect(mocks.db.transaction).not.toHaveBeenCalled();
    const mutation = f.statements.filter(s => /\b(insert|update|delete)\b/.test(s.text.replace("for update nowait", "")));
    expect(mutation.every(s => s.text.startsWith("insert into health_snapshots") || s.text.startsWith("insert into health_category_results"))).toBe(true);
    expect(f.statements.filter(s => s.text.includes("sync_owner_state")).every(s => /^select .*for update nowait$/.test(s.text))).toBe(true);
  }

  it.each(["", "/categories", "/explanation", "/history", "/recalculate"])("serves %s only through protected SQL/clean ACK without settlement", async suffix => {
    const { status, body } = await invocation(suffix, suffix === "/recalculate" ? "POST" : "GET").finished;
    expect(status).toBe(200);
    expect(body.motorcycleId).toBe(f.motorcycleId);
    noRepair();
    expect(f.clients.every(client => client.released && client.releaseAttempts === 1)).toBe(true);
  });

  it.each(["missing empty target", "matching empty target", "empty population ID"])(
    "keeps protected-read refusal distinct for %s", async kind => {
      if (kind === "empty population ID") {
        f.bikes.push({ id: "", garage_access_type: "OWNED" });
      } else {
        f.motorcycleId = "";
        f.bikes = [{ id: "", garage_access_type: "OWNED" }];
        f.targetPresent = kind !== "missing empty target";
      }
      const decide = vi.spyOn(accessDecision, "evaluateHealthAccessDecision");
      try {
        const result = f.run(async tx => {
          await lockExistingHealthOwner(tx, f.ownerId);
          return readHealthAccess(tx, f.ownerId, f.motorcycleId);
        }).then(committedHealthValue);
        if (!f.targetPresent) {
          await expect(result).resolves.toBeUndefined();
          expect(decide).not.toHaveBeenCalled();
          expect(f.statements.map(s => s.text)).toHaveLength(2); // O, then target only.
          expect(f.statements[1].text).toMatch(/^select id from motorcycles/);
        } else {
          await expect(result).rejects.toBeInstanceOf(HealthReadUnavailableError);
          expect(decide).toHaveBeenCalledTimes(1);
          expect(decide).toHaveBeenCalledWith(expect.objectContaining({
            motorcycleId: f.motorcycleId,
            orderedLiveMotorcycles: f.bikes.map(bike => ({
              id: bike.id, garageAccessType: bike.garage_access_type,
            })),
          }));
          expect(decide.mock.results[0].value).toEqual({ kind: "INVALID_OBSERVATION" });
        }
        const targets = f.statements.filter(s => s.text.startsWith("select id from motorcycles"));
        expect(targets).toHaveLength(1);
        expect(targets[0].params).toEqual([f.motorcycleId, f.ownerId]);
        expect(f.statements.some(s => /health_(?:snapshots|category_results)/.test(s.text))).toBe(false);
        expect(f.clients).toHaveLength(1);
        expect(f.clients[0].released).toBe(true);
        noRepair();
      } finally {
        decide.mockRestore();
      }
    },
  );

  it.each(["", "/categories", "/explanation", "/history", "/recalculate"])(
    "withholds %s for a matching empty target at the handler seam", async suffix => {
      // Direct callback invocation, not a claim that Express routes an empty URL segment.
      f.motorcycleId = "";
      f.bikes = [{ id: "", garage_access_type: "OWNED" }];
      const call = invocation(suffix, suffix === "/recalculate" ? "POST" : "GET", {}, false);
      expect(await call.finished).toEqual({
        status: 503, body: { error: "Health unavailable", code: "HEALTH_UNAVAILABLE" },
      });
      expect(call.errors.some(error => error instanceof HealthReadUnavailableError)).toBe(true);
      expect(f.statements.some(s => s.text.includes("from billing_subscriptions"))).toBe(true);
      expect(f.statements.some(s => s.text.startsWith("select id,garage_access_type from motorcycles"))).toBe(true);
      expect(f.statements.some(s => /health_(?:snapshots|category_results)/.test(s.text))).toBe(false);
      expect(call.response.json).toHaveBeenCalledTimes(1);
      noRepair();
    },
  );

  it("returns missing-target history without evaluating an empty requested ID", async () => {
    f.motorcycleId = "";
    f.targetPresent = false;
    const decide = vi.spyOn(accessDecision, "evaluateHealthAccessDecision");
    try {
      const call = invocation("/history", "GET", {}, false);
      expect(await call.finished).toEqual({
        status: 404, body: { error: "Not found", code: "MOTORCYCLE_NOT_FOUND" },
      });
      expect(decide).not.toHaveBeenCalled();
      expect(f.statements).toHaveLength(2);
      expect(f.statements[1].params).toEqual(["", f.ownerId]);
      expect(f.statements.some(s => /health_(?:snapshots|category_results)/.test(s.text))).toBe(false);
      expect(call.response.json).toHaveBeenCalledTimes(1);
      noRepair();
    } finally {
      decide.mockRestore();
    }
  });

  it.each([
    ...["", "/categories", "/explanation", "/history"].map(suffix => ({ suffix, middleware: true })),
    ...["", "/categories", "/explanation", "/history", "/recalculate"].map(suffix => ({ suffix, middleware: false })),
  ])("withholds $suffix with middleware=$middleware for an empty population ID", async ({ suffix, middleware }) => {
    f.bikes.push({ id: "", garage_access_type: "OWNED" });
    const call = invocation(suffix, suffix === "/recalculate" ? "POST" : "GET", {}, middleware);
    expect(await call.finished).toEqual({
      status: 503,
      body: middleware
        ? { error: "Garage access storage unavailable" }
        : { error: "Health unavailable", code: "HEALTH_UNAVAILABLE" },
    });
    expect(call.errors.some(error => error instanceof HealthReadUnavailableError)).toBe(true);
    expect(f.statements.some(s => s.text.startsWith("select id,garage_access_type from motorcycles"))).toBe(true);
    expect(f.statements.some(s => /health_(?:snapshots|category_results)/.test(s.text))).toBe(false);
    expect(call.response.json).toHaveBeenCalledTimes(1);
    if (middleware) expect(mocks.load).not.toHaveBeenCalled();
    noRepair();
  });

  it.each(["", "/categories", "/explanation", "/history", "/recalculate"])(
    "retains the selected scalar motorcycle identity in the %s projection", async suffix => {
      const { status, body } = await invocation(
        suffix, suffix === "/recalculate" ? "POST" : "GET", {}, false, `/motorcycles/${f.motorcycleId}/health${suffix}`,
        [f.motorcycleId, "unselected-bike"],
      ).finished;
      expect(status).toBe(200);
      expect(body.motorcycleId).toBe(f.motorcycleId);
      if (suffix === "/history") {
        expect(body.snapshots).toHaveLength(1);
        expect(body.snapshots[0].motorcycleId).toBe(body.motorcycleId);
      }
      expect(f.statements.filter(s => s.text.startsWith("select id from motorcycles"))
        .length).toBeGreaterThan(0);
      expect(f.statements.filter(s => s.text.startsWith("select id from motorcycles"))
        .every(s => s.params[0] === f.motorcycleId)).toBe(true);
      expect(JSON.stringify(body)).not.toContain("unselected-bike");
      noRepair();
    },
  );

  it.each(["", "/categories", "/explanation", "/history", "/recalculate"])(
    "does not relabel protected %s output from a changed request parameter", async suffix => {
      const reached = deferred();
      const resume = deferred();
      let held = false;
      f.beforeQuery = async ({ text }) => {
        if (!held && text.startsWith("select id from motorcycles")) {
          held = true;
          reached.resolve();
          await resume.promise;
        }
      };
      const call = invocation(suffix, suffix === "/recalculate" ? "POST" : "GET", {}, false);
      await reached.promise;
      // The first access query proves the handler has captured its scalar ID.
      // Change only the request alias while that query is held, not the snapshot.
      call.request.params.motorcycleId = "unselected-bike";
      resume.resolve();
      const { status, body } = await call.finished;
      expect(status).toBe(200);
      expect(body.motorcycleId).toBe(f.motorcycleId);
      if (suffix === "/history") {
        expect(body.snapshots).toHaveLength(1);
        expect(body.snapshots[0].motorcycleId).toBe(body.motorcycleId);
      }
      expect(f.statements.filter(s => s.text.startsWith("select id from motorcycles"))
        .length).toBeGreaterThan(0);
      expect(f.statements.filter(s => s.text.startsWith("select id from motorcycles"))
        .every(s => s.params[0] === f.motorcycleId)).toBe(true);
      expect(JSON.stringify(body)).not.toContain("unselected-bike");
      noRepair();
    },
  );

  it.each(["/categories", "/explanation"])(
    "contains calculation-key coercion failures inside the %s handler", async suffix => {
      const error = vi.fn();
      const request = {
        params: { motorcycleId: f.motorcycleId },
        // A structured query node with a non-callable own toString causes
        // dimension's String conversion to throw, before any database work.
        query: { severeUseConditions: [{ toString: "blocked" }] },
        log: { error },
      } as unknown as Request;
      const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
      const layer = router.stack.find(entry => entry.route?.path === `/motorcycles/:motorcycleId/health${suffix}`);
      const handler = layer!.route!.stack[0].handle;
      await expect(handler(request, response as unknown as Response, vi.fn())).resolves.toBeUndefined();
      expect(response.status).toHaveBeenCalledWith(503);
      expect(response.json).toHaveBeenCalledWith({ error: "Health unavailable", code: "HEALTH_UNAVAILABLE" });
      expect(error).toHaveBeenCalledWith(
        { error: expect.any(TypeError), ownerId: "owner-test" }, "Health calculation failed",
      );
      expect(mocks.load).not.toHaveBeenCalled();
      expect(mocks.run).not.toHaveBeenCalled();
      expect(mocks.db.transaction).not.toHaveBeenCalled();
      expect(f.statements).toHaveLength(0);
    },
  );

  it.each([
    { prefix: "motorcycles", health: "health", history: "history" },
    { prefix: "motorcycles", health: "HeAlTh", history: "HiStOrY" },
    { prefix: "MOTORCYCLES", health: "HEALTH", history: "HISTORY" },
  ])("uses the actual nonmutating middleware for $prefix/$health/$history without changing ID casing", async ({ prefix, health, history }) => {
    f.motorcycleId = "Bike-MiXeD-ID";
    f.bikes[0].id = f.motorcycleId;
    f.records[0].motorcycle_id = f.motorcycleId;
    const path = `/${prefix}/${f.motorcycleId}/${health}/${history}`;
    const provision = vi.fn();
    const next = vi.fn();
    await provisionOutsideHealth(provision)({ path } as Request, {} as Response, next);
    expect(provision).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledTimes(1);
    const result = await invocation("/history", "GET", {}, true, path).finished;
    expect(result.status).toBe(200);
    expect(result.body.motorcycleId).toBe("Bike-MiXeD-ID");
    expect(f.clients).toHaveLength(2);
    expect(f.statements.filter(s => s.text.startsWith("select id from motorcycles"))
      .every(s => s.params[0] === "Bike-MiXeD-ID")).toBe(true);
    noRepair();
  });

  it.each(["/motorcycles/Bike-MiXeD-ID/HeAlTh/ReCaLcUlAtE", "/MOTORCYCLES/Bike-MiXeD-ID/HEALTH/RECALCULATE"])(
    "preserves recalculation's middleware bypass for %s", async path => {
      const next = vi.fn();
      await garageAccessMiddleware({ path, method: "POST" } as Request, {} as Response, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(mocks.run).not.toHaveBeenCalled();
      expect(mocks.db.transaction).not.toHaveBeenCalled();
      expect(f.statements).toHaveLength(0);
    },
  );

  it.each([
    "/MOTORCYCLES/Bike-MiXeD-ID/ownership",
    "/MoToRcYcLeS/Bike-MiXeD-ID/restore",
    "/MOTORCYCLES/Bike-MiXeD-ID/healthier",
    "/MOTORCYCLES/Bike-MiXeD-ID/health-recalculate",
  ])("preserves the historical non-Health prefix bypass for %s", async path => {
    const next = vi.fn();
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await garageAccessMiddleware({ path, method: "GET" } as Request, response as unknown as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(response.status).not.toHaveBeenCalled();
    expect(mocks.db.transaction).not.toHaveBeenCalled();
    expect(mocks.run).not.toHaveBeenCalled();
    expect(f.statements).toHaveLength(0);
  });

  it.each(["ownership", "healthier", "health-recalculate"])(
    "keeps lowercase non-Health %s on the ordinary guard", async suffix => {
      const next = vi.fn();
      const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
      await garageAccessMiddleware(
        { path: `/motorcycles/Bike-MiXeD-ID/${suffix}`, method: "GET" } as Request,
        response as unknown as Response, next,
      );
      // The fixture's ordinary transaction deliberately throws before any work.
      // Assert dispatch explicitly; a 503 alone cannot prove the branch taken.
      expect(mocks.db.transaction).toHaveBeenCalledTimes(1);
      expect(mocks.run).not.toHaveBeenCalled();
      expect(next).not.toHaveBeenCalled();
      expect(response.status).toHaveBeenCalledWith(503);
      expect(f.statements).toHaveLength(0);
    },
  );

  it.each(["", "/history", "/recalculate"])("fails %s pending classification before output, without initializing or promoting", async suffix => {
    f.bikes.push({ id: "pending-bike", garage_access_type: null });
    expect((await invocation(suffix, suffix === "/recalculate" ? "POST" : "GET").finished).status).toBe(503);
    expect(f.statements.some(s => /(?:from|into) health_(?:snapshots|category_results)/.test(s.text))).toBe(false);
    noRepair();
  });

  it("rejects a pending permanent promotion even when target is already OWNED", async () => {
    f.quantity = "1";
    f.bikes.push({ id: "promotion-pending", garage_access_type: "SUBSCRIPTION_ONLY" });
    expect((await invocation("/history").finished).status).toBe(503);
    noRepair();
  });

  it.each(["missing", "contended"])("fails %s O closed without repair, retry or stale fallback", async kind => {
    f.ownerPresent = kind !== "missing"; f.contention = kind === "contended";
    expect((await invocation().finished).status).toBe(503);
    expect(f.statements).toHaveLength(1);
    noRepair();
  });

  it("does not auto-provision any Health path; ordinary account provisioning is unchanged", async () => {
    const provision = vi.fn();
    const handler = provisionOutsideHealth(provision);
    const next = vi.fn();
    for (const path of ["/motorcycles/b/health", "/motorcycles/b/health/history", "/motorcycles/b/health/recalculate"]) {
      await handler({ path } as Request, {} as Response, next);
    }
    expect(provision).not.toHaveBeenCalled();
    await handler({ path: "/motorcycles/b/maintenance" } as Request, {} as Response, next);
    expect(provision).toHaveBeenCalledTimes(1);
  });

  it("coalesces producer work but independently authorizes both consumers; private epoch never enters DTO", async () => {
    const gate = deferred();
    mocks.load.mockImplementation(async () => {
      await gate.promise;
      return { bike: { id: f.motorcycleId, revision: 1, current_mileage: "100" },
        context: { variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN" },
        requestedSevereUseConditions: [], facts: [], conflicts: [], calculationHistory: [] };
    });
    const first = invocation("/categories");
    await until(() => mocks.load.mock.calls.length === 1);
    const second = invocation("/explanation");
    await until(() => f.clients.length === 2 && f.clients[1].released);
    gate.resolve();
    const results = await Promise.all([first.finished, second.finished]);
    expect(results.map(r => r.status), [...first.errors, ...second.errors].map(e => (e as Error).stack).join("\n")).toEqual([200, 200]);
    // One shared producer: detached capture plus its protected same-T reload.
    expect(mocks.load).toHaveBeenCalledTimes(2);
    // Two independent preflights, one producer, two consumer transactions.
    expect(f.clients).toHaveLength(5);
    expect(f.clients.filter(c => c.producer)).toHaveLength(1);
    expect(f.statements.filter(s => s.text.includes("from motorcycle_ownerships") && s.client)).toHaveLength(4);
    expect(JSON.stringify(results)).not.toMatch(/ownershipEpoch|ownerId|epoch-test/);
    noRepair();
  });

  it.each(["epoch", "revocation", "unsettled", "ambiguous"])("withholds the coalesced result after %s changes", async kind => {
    f.plus(new Date(now.getTime() + 60_000));
    f.afterProducerCommit = () => {
      if (kind === "epoch") f.epoch = "returned-to-same-owner-new-epoch";
      if (kind === "revocation") f.subscriptions[0].status = "REVOKED";
      if (kind === "unsettled") f.bikes[0].garage_access_type = null;
      if (kind === "ambiguous") f.epochCount = 2;
    };
    const result = await invocation().finished;
    expect(result.status).toBe({ epoch: 404, revocation: 423, unsettled: 503, ambiguous: 503 }[kind]);
    expect(f.clients.filter(c => c.producer)).toHaveLength(1);
    expect(result.body).not.toHaveProperty("categories");
    noRepair();
  });

  it("uses fresh consumer A and denies equality at expiry without changing producer T or immutable DTO time", async () => {
    const end = new Date(now.getTime() + 1);
    f.plus(end);
    f.afterProducerCommit = () => vi.setSystemTime(end);
    expect((await invocation().finished).status).toBe(423);
    expect(f.records[0].calculated_at).toBe("2026-01-01T00:00:00.000Z");
    expect(f.records[0].calculation_version).toBe("9.0.0");
  });

  it("does not replace A with commit/delivery time; a later operation obtains new A", async () => {
    const end = new Date(now.getTime() + 1);
    f.plus(end);
    let producerCommitted = false;
    f.afterProducerCommit = () => { producerCommitted = true; };
    f.beforeCommit = client => {
      if (!client.producer && producerCommitted) vi.setSystemTime(new Date(end.getTime() + 1));
    };
    const first = await invocation().finished;
    expect(first.status).toBe(200);
    expect(first.body.calculatedAt).toBe("2026-01-01T00:00:00.000Z");
    expect((await invocation().finished).status).toBe(423);
  });

  it("retains legitimate atomic snapshot/category insertion under the same producer transaction", async () => {
    f.records = []; f.categories.clear();
    // Publication is shared by GET and explicit recalculation; this atomicity
    // control must not inherit other tests' module-level explicit POST quota.
    const result = await invocation().finished;
    expect(result.status).toBe(200);
    const writes = f.statements.filter(s => s.text.startsWith("insert"));
    expect(writes).toHaveLength(1 + HEALTH_CATEGORIES.length);
    expect(new Set(writes.map(s => s.client)).size).toBe(1);
    expect(result.body.calculatedAt).toBe(now.toISOString());
    noRepair();
  });

  it("differential snapshot keys separate motorcycle namespaces and ownership inputs deterministically", async () => {
    async function evaluate(motorcycleId: string, epoch: string, startedAt: string) {
      // Fresh explicit rows force independent real calculations/inserts, rather
      // than comparing a cached result or implementing a second fingerprint.
      f = new HealthReadFixture();
      f.context = () => contexts.getStore();
      f.motorcycleId = motorcycleId;
      f.epoch = epoch;
      f.bikes = [{ id: motorcycleId, garage_access_type: "OWNED" }];
      f.records = [];
      f.categories.clear();
      mocks.load.mockResolvedValue({
        bike: { id: motorcycleId, revision: 1, current_mileage: "100" },
        context: {
          manufacturer: "Test", model: "Model", modelYear: 2026, engineSize: "UNKNOWN",
          variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
        },
        requestedSevereUseConditions: [], facts: [], conflicts: [], calculationHistory: [],
      });
      const originalRows = f.rows.bind(f);
      vi.spyOn(f, "rows").mockImplementation(async statement => {
        const rows = await originalRows(statement);
        if (statement.text.includes("from motorcycle_ownerships")) {
          expect(statement.params).toEqual([motorcycleId, f.ownerId]);
          return rows.map(row => ({ ...row, started_at: startedAt }));
        }
        return rows;
      });
      const call = invocation();
      const result = await call.finished;
      expect(result.status, call.errors.map(String).join("\n")).toBe(200);
      expect(result.body.motorcycleId).toBe(motorcycleId);
      expect(result.body.calculatedAt).toBe(now.toISOString());
      expect(call.errors).toEqual([]);
      const writes = f.statements.filter(s => s.text.startsWith("insert into health_snapshots"));
      expect(writes).toHaveLength(1);
      const write = writes[0];
      expect(write.text).toContain("on conflict (motorcycle_id,calculation_version,input_fingerprint) do nothing returning *");
      expect(write.params.slice(1, 5)).toEqual([motorcycleId, epoch, startedAt, "9.0.0"]);
      expect(write.params[5]).toMatch(/^[a-f0-9]{64}$/);
      expect(write.params[6]).toBe(now.toISOString());
      const reads = f.statements.filter(s => s.text.startsWith("select") && s.text.includes("from health_snapshots"));
      expect(reads).toHaveLength(2);
      for (const read of reads) {
        expect(read.text).toContain("where motorcycle_id=$1 and ownership_epoch=$2 and calculation_version=$3 and input_fingerprint=$4 limit 1");
        expect(read.params).toEqual([motorcycleId, epoch, "9.0.0", write.params[5]]);
      }
      expect(mocks.load.mock.calls.at(-1)?.slice(0, 2)).toEqual([f.ownerId, motorcycleId]);
      noRepair();
      return {
        // Observe the real SQL key fields; no duplicate hashing/serialization.
        storageKey: [write.params[1], write.params[4], write.params[5]],
        fingerprint: write.params[5],
        health: { ...result.body, motorcycleId: undefined },
      };
    }
    const start = "2026-01-01T00:00:00.000Z";
    const baseline = await evaluate("bike-test", "epoch-test", start);
    const repeated = await evaluate("bike-test", "epoch-test", start);
    const otherMotorcycle = await evaluate("other-bike", "epoch-test", start);
    const otherEpoch = await evaluate("bike-test", "replacement-epoch", start);
    const otherStart = await evaluate("bike-test", "epoch-test", "2026-01-02T00:00:00.000Z");
    expect(repeated).toEqual(baseline);
    expect(otherMotorcycle.fingerprint).toBe(baseline.fingerprint);
    expect(otherMotorcycle.storageKey).not.toEqual(baseline.storageKey);
    expect(otherMotorcycle.storageKey.slice(1)).toEqual(baseline.storageKey.slice(1));
    for (const changed of [otherEpoch, otherStart]) {
      expect(changed.fingerprint).not.toBe(baseline.fingerprint);
      expect(changed.storageKey).not.toEqual(baseline.storageKey);
      expect(changed.storageKey.slice(0, 2)).toEqual(baseline.storageKey.slice(0, 2));
    }
    for (const observation of [repeated, otherMotorcycle, otherEpoch, otherStart]) {
      expect(observation.health).toEqual(baseline.health);
    }
  });

  it.each(["current", "older"] as const)(
    "snapshot identity conflict branch rereads the canonical key for a %s epoch winner", async epochKind => {
      // Explicit query-response injection, not an emulation of PostgreSQL
      // uniqueness or proof that an old-epoch row can naturally share this hash.
      const winner: Record<string, unknown> = { ...f.records[0], ownership_epoch: epochKind === "current" ? f.epoch : "older-epoch" };
      const originalRows = f.rows.bind(f);
      let insertParams: unknown[] | undefined;
      let keyedReads = 0;
      let conflictReads = 0;
      vi.spyOn(f, "rows").mockImplementation(async statement => {
        const { text, params, client } = statement;
        if (!text.includes("health_snapshots")) return originalRows(statement);
        f.statements.push(statement);
        expect(client).toBeDefined();
        client!.producer = true;
        if (text.startsWith("insert into health_snapshots")) {
          expect(keyedReads).toBe(1);
          expect(text).toContain("on conflict (motorcycle_id,calculation_version,input_fingerprint) do nothing returning *");
          expect(params.slice(1, 5)).toEqual([
            f.motorcycleId, f.epoch, winner.ownership_started_at, "9.0.0",
          ]);
          expect(params[5]).toMatch(/^[a-f0-9]{64}$/);
          insertParams = params;
          return []; // Exercise the actual producer's conflict path.
        }
        expect(text.startsWith("select")).toBe(true);
        if (text.includes("ownership_epoch=")) {
          keyedReads++;
          expect(text).toContain("where motorcycle_id=$1 and ownership_epoch=$2 and calculation_version=$3 and input_fingerprint=$4 limit 1");
          expect(params.slice(0, 3)).toEqual([f.motorcycleId, f.epoch, "9.0.0"]);
          if (keyedReads === 1) return []; // Initial cache miss.
          expect(params[3]).toBe(insertParams![5]);
          return epochKind === "current" ? [winner] : [];
        }
        conflictReads++;
        expect(insertParams).toBeDefined();
        expect(text).toContain("where motorcycle_id=$1 and calculation_version=$2 and input_fingerprint=$3 limit 1");
        expect(params).toEqual([f.motorcycleId, "9.0.0", insertParams![5]]);
        return [winner];
      });
      const call = invocation();
      const result = await call.finished;
      expect(keyedReads).toBe(2);
      expect(conflictReads).toBe(1);
      expect(f.statements.filter(s => s.text.startsWith("insert into health_category_results"))).toHaveLength(0);
      expect(f.clients).toHaveLength(epochKind === "current" ? 3 : 2);
      if (epochKind === "current") {
        expect(result.status).toBe(200);
        expect(result.body.motorcycleId).toBe(f.motorcycleId);
        expect(result.body.categories).toHaveLength(HEALTH_CATEGORIES.length);
        expect(call.errors).toEqual([]);
      } else {
        expect(result.status).toBe(503);
        expect(result.body).toEqual({ error: "Health unavailable", code: "HEALTH_UNAVAILABLE" });
        expect(call.errors).toHaveLength(1);
        expect(call.errors[0]).toBeInstanceOf(HealthReadUnavailableError);
        expect(f.statements.some(s => s.text.includes("from health_category_results"))).toBe(false);
      }
      noRepair();
    },
  );

  it.each(["producer ACK", "consumer ACK", "disposition"])("does not deliver Health on uncertain %s", async mode => {
    if (mode === "producer ACK") f.badCommitFor = c => c.producer;
    if (mode === "consumer ACK") f.badCommitFor = c => !c.producer && f.clients.some(p => p.producer && p.released);
    if (mode === "disposition") f.failReleaseFor = c => c.producer;
    const result = await invocation().finished;
    expect(result.status).toBe(503);
    expect(result.body).not.toHaveProperty("overallScore");
    expect(f.clients.some(c => c.producer)).toBe(true);
    expect(f.statements.some(s => s.text.includes("from health_category_results"))).toBe(true);
    expect(f.clients).toHaveLength(mode === "consumer ACK" ? 3 : 2);
    expect(f.clients.every(c => c.releaseAttempts === 1)).toBe(true);
    noRepair();
  });

  it("never converts an unacknowledged rollback into a settled locked denial", async () => {
    f.plus(new Date(now.getTime() - 1)); f.badRollback = true;
    expect((await invocation("/history").finished).status).toBe(503);
    expect(f.statements.some(s => s.text.includes("from billing_subscriptions"))).toBe(true);
    expect(f.clients[0].removed).toBe(true);
  });

  it("reads/assembles history and categories on one protected client; emits only after its clean release", async () => {
    const result = await invocation("/history").finished;
    expect(result.status).toBe(200);
    expect(result.body.snapshots).toHaveLength(1);
    expect(result.body.snapshots[0].categories).toHaveLength(HEALTH_CATEGORIES.length);
    expect(mocks.db.execute).not.toHaveBeenCalled();
    const reads = f.statements.filter(s => /from health_(snapshots|category_results)/.test(s.text));
    expect(new Set(reads.map(s => s.client)).size).toBe(1);
    const client = reads[0].client!;
    expect(client).toBe(f.clients[1]);
    expect(client.released).toBe(true);
    expect(f.statements.filter(s => s.client === client && s.text.includes("from motorcycle_ownerships"))).toHaveLength(2);
    noRepair();
  });

  it.each(["transfer", "revocation", "unsettled", "ambiguous"])("rechecks history after the preflight/%s gap", async kind => {
    f.plus(new Date(now.getTime() + 60_000));
    f.beforeCommit = client => {
      if (client !== f.clients[0]) return;
      if (kind === "transfer") f.targetPresent = false;
      if (kind === "revocation") f.subscriptions[0].status = "REVOKED";
      if (kind === "unsettled") f.bikes[0].garage_access_type = null;
      if (kind === "ambiguous") f.epochCount = 2;
    };
    expect((await invocation("/history").finished).status).toBe({ transfer: 404, revocation: 423, unsettled: 503, ambiguous: 503 }[kind]);
    expect(f.statements.some(s => s.text.includes("from health_snapshots"))).toBe(false);
  });

  it("withholds torn historical interpretation if the epoch changes during category reads", async () => {
    f.beforeQuery = ({ text }) => {
      if (text.includes("from health_category_results")) f.epoch = "changed-epoch";
    };
    const result = await invocation("/history").finished;
    expect(result.status).toBe(503);
    expect(result.body).not.toHaveProperty("snapshots");
  });

  it("withholds history when category read fails, rather than returning partially assembled rows", async () => {
    f.beforeQuery = ({ text }) => {
      if (text.includes("from health_category_results")) throw new Error("category read failed");
    };
    expect((await invocation("/history").finished).status).toBe(503);
    expect(f.clients.at(-1)?.released).toBe(true);
  });

  it("does not emit assembled history while its COMMIT acknowledgement is pending", async () => {
    const ack = deferred();
    f.beforeCommit = async client => { if (client === f.clients[1]) await ack.promise; };
    const call = invocation("/history");
    await until(() => f.statements.some(s => s.text.includes("from health_category_results")));
    expect(call.response.json).not.toHaveBeenCalled();
    ack.resolve();
    expect((await call.finished).status).toBe(200);
  });

  it("preserves empty history for known absent current epoch and validation before reads", async () => {
    f.epochCount = 0;
    expect((await invocation("/history").finished).body).toEqual({ motorcycleId: f.motorcycleId, snapshots: [] });
    expect((await invocation("/history", "GET", { variant: "partial" }).finished).status).toBe(400);
  });

  it.each([
    { label: "object", values: [{ condition: "off_road" }] },
    { label: "nested array", values: [["off_road"]] },
    { label: "number", values: [1] },
    { label: "null", values: [null] },
    { label: "mixed valid and malformed entries", values: ["off_road", { condition: "cold" }] },
  ])("rejects $label severe-use history entries instead of silently dropping them", async ({ values }) => {
    const result = await invocation("/history", "GET", { severeUseConditions: values }, false).finished;
    expect(result.status).toBe(400);
    expect(result.body.code).toBe("INVALID_SEVERE_USE_CONTEXT");
    expect(result.body).not.toHaveProperty("snapshots");
    expect(mocks.run).not.toHaveBeenCalled();
    expect(f.statements).toHaveLength(0);
  });

  it.each([
    { label: "comma-separated", severeUseConditions: "off_road,cold" },
    { label: "string array", severeUseConditions: ["off_road", "cold"] },
  ])(
    "keeps valid $label severe-use history view input accepted without inventing snapshot context", async ({ severeUseConditions }) => {
      f.epochCount = 0;
      const result = await invocation("/history", "GET", { severeUseConditions }, false).finished;
      expect(result.status).toBe(200);
      expect(result.body).toEqual({ motorcycleId: f.motorcycleId, snapshots: [] });
      noRepair();
    },
  );

  it("does not settle or return fallback Health when the complete access observation is invalid", async () => {
    f.quantity = "not-a-number";
    expect((await invocation("/history").finished).status).toBe(503);
    noRepair();
  });

  it("authorizes a late coalesced waiter independently after the producer's consumer has completed", async () => {
    const gate = deferred();
    const loaded = await mocks.load();
    mocks.load.mockClear().mockImplementation(async () => { await gate.promise; return loaded; });
    f.beforeBegin = async client => {
      if (f.clients.indexOf(client) === 4) {
        await until(() => f.clients[3].released);
        f.epoch = "same-owner-new-epoch";
      }
    };
    const first = invocation("/categories");
    await until(() => mocks.load.mock.calls.length === 1);
    const second = invocation("/explanation");
    await until(() => f.clients.length === 2 && f.clients[1].released);
    gate.resolve();
    const results = await Promise.all([first.finished, second.finished]);
    expect(results.map(r => r.status), [...first.errors, ...second.errors].map(e => (e as Error).stack).join("\n")).toEqual([200, 404]);
    expect(mocks.load).toHaveBeenCalledTimes(2);
    expect(results[1].body).not.toHaveProperty("categories");
  });

  it("withholds assembled history on UNKNOWN acknowledgement without fallback or retry", async () => {
    f.badCommitFor = client => client === f.clients[1];
    const result = await invocation("/history").finished;
    expect(result.status).toBe(503);
    expect(result.body).not.toHaveProperty("snapshots");
    expect(f.clients).toHaveLength(2);
    expect(f.clients[1].removed).toBe(true);
  });

  it("retains historical version/time and does not invent original configuration from view parameters", async () => {
    f.records[0].calculation_version = "8.0.0";
    const result = await invocation("/history", "GET", { variant: "view", market: "view", language: "view" }).finished;
    expect(result.status).toBe(200);
    expect(result.body.snapshots[0].calculationVersion).toBe("8.0.0");
    expect(result.body.snapshots[0].calculatedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(JSON.stringify(result.body)).not.toContain('"variant":"view"');
    expect(mocks.load).not.toHaveBeenCalled();
  });

  it("preserves explicit recalculation quota: shared work consumes one event, not two", async () => {
    vi.setSystemTime(new Date(now.getTime() + 120_000));
    const gate = deferred();
    const loaded = await mocks.load();
    mocks.load.mockClear().mockImplementation(async () => { await gate.promise; return loaded; });
    const first = invocation("/recalculate", "POST");
    await until(() => mocks.load.mock.calls.length === 1);
    const second = invocation("/recalculate", "POST");
    // Let the second route reach the shared promise while the producer is held.
    for (let n = 0; n < 20; n++) await Promise.resolve();
    gate.resolve();
    const results = await Promise.all([first.finished, second.finished]);
    expect(results.map(r => r.status), [...first.errors, ...second.errors].map(e => (e as Error).stack).join("\n")).toEqual([200, 200]);
    expect(mocks.load).toHaveBeenCalledTimes(2);
    for (let n = 0; n < 4; n++) expect((await invocation("/recalculate", "POST").finished).status).toBe(200);
    const denied = await invocation("/recalculate", "POST").finished;
    expect(denied.status).toBe(429);
    expect(denied.body.code).toBe("HEALTH_RECALCULATION_RATE_LIMITED");
    expect(mocks.load).toHaveBeenCalledTimes(10);
  });
});
