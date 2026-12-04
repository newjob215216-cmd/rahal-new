import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import * as engine from "../lib/healthEngine";
import * as maintenance from "../routes/maintenance";
import { reserveCredits, commitCredits, refundCredits, ensureCreditAccount } from "../lib/aiCredits";
import { recoverAbandonedCredits } from "../lib/creditRecovery";
import * as credits from "../lib/aiCredits";
import * as identity from "../lib/authenticatedUser";
import * as access from "../lib/garageAccess";
const faults = vi.hoisted(() => ({ bypassAi: false }));
vi.mock("../middlewares/aiTruthBoundary", async importOriginal => {
  const actual = await importOriginal<typeof import("../middlewares/aiTruthBoundary")>();
  return { ...actual, aiTruthBoundary: (...args: Parameters<typeof actual.aiTruthBoundary>) =>
    faults.bypassAi ? args[2]() : actual.aiTruthBoundary(...args) };
});

// Observe real functions, not a constant result or a replacement loader.
// Missing regional lifecycle operations are intentionally NOT fabricated here.
describe("V9 deep closure: implemented HTTP/DB boundaries only", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let base: string;
  let t: typeof import("@workspace/db");
  const calculation = vi.spyOn(engine, "calculateHealth");
  const loader = vi.spyOn(maintenance, "load");
  const id = "deep-closure-bike";
  const owner = "deep-closure-owner";
  let baseline: any;
  let canonical: any;
  let input: any;
  let loaded: any;
  let responseFault: "score" | "version" | null = null;
  let observeRequest: ((path: string) => void) | null = null;
  async function call(path: string, method = "GET", body?: unknown, actor = owner) {
    const res = await fetch(`${base}/api${path}`, {
      method, headers: { ...fixture.auth(actor), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  }
  async function manifest() {
    const result: Record<string, unknown> = {};
    for (const table of ["motorcycles", "motorcycle_ownerships", "maintenance_records", "motorcycle_history_events", "health_snapshots"]) {
      result[table] = (await t.pool.query(`select * from ${table} where ${table === "motorcycles" ? "id" : "motorcycle_id"}=$1 order by id`, [id])).rows;
    }
    result.categories = (await t.pool.query(`select * from health_category_results where snapshot_id in
      (select id from health_snapshots where motorcycle_id=$1) order by id`, [id])).rows;
    return result;
  }
  beforeAll(async () => {
    fixture = await createPhase1Database();
    t = await import("@workspace/db");
    const { default: app } = await import("../app");
    // Inject only into this test server's actual response path.
    const { default: express } = await import("express");
    const wrapper = express();
    wrapper.use((req, res, next) => {
      observeRequest?.(req.path);
      const json = res.json.bind(res);
      res.json = ((value: any) => {
        if (req.path.endsWith("/health/recalculate") && res.statusCode === 200) {
          if (responseFault === "score") value = { ...value, overallScore: req.body.overallScore };
          if (responseFault === "version") value = { ...value, calculationVersion: req.body.calculationVersion };
        }
        return json(value);
      }) as typeof res.json;
      next();
    });
    wrapper.use(app);
    server = createServer(wrapper).listen(0);
    await new Promise<void>(resolve => server.once("listening", resolve));
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    expect((await call("/account/bootstrap", "POST", { email: "deep@example.invalid" })).status).toBe(200);
    expect((await call("/motorcycles", "POST", { ...catalogMotorcycle(), id, currentMileage: 1000 })).status).toBe(201);
    // Only Date is frozen: socket timers and PostgreSQL concurrency stay real.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-03T03:00:00.000Z"));
    baseline = await call(`/motorcycles/${id}/health`);
    expect(baseline.status).toBe(200);
    input = structuredClone(calculation.mock.calls.at(-1)![0]);
    loaded = structuredClone(await loader.mock.results.at(-1)!.value);
    canonical = await manifest();
  });
  afterAll(async () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    if (server?.listening) await new Promise<void>(resolve => server.close(() => resolve()));
    await fixture?.destroy();
  });

  const views: Record<string, string>[] = [
    { operatingCountry: "TR" }, { operatingCountry: "SA" }, { operatingMarket: "TR" },
    { locale: "ar" }, { formattingLocale: "tr" }, { displayTimezone: "Europe/Istanbul" },
    { displayUnit: "mi" }, { displayCurrency: "TRY" }, { timezone: "Europe/Istanbul" },
    { variant: "UNKNOWN", market: "TR", language: "ar", locale: "ar", operatingCountry: "SA", operatingMarket: "TR",
      formattingLocale: "tr", displayTimezone: "Asia/Riyadh", displayUnit: "mi", displayCurrency: "SAR" },
  ];
  it.each(views)("real loader/calculator and persisted rows ignore query presentation %j", async view => {
    const beforeCalls = calculation.mock.calls.length;
    const response = await call(`/motorcycles/${id}/health?${new URLSearchParams(view)}`);
    expect(response).toEqual(baseline);
    // This is an explicit Health GET, so its calculation is expected, not a
    // presentation mutation dispatch. Keep every domain-bearing timestamp.
    expect(calculation.mock.calls.length).toBe(beforeCalls + 1);
    expect(calculation.mock.calls.at(-1)![0]).toEqual(input);
    expect(await loader.mock.results.at(-1)!.value).toEqual(loaded);
    expect(await manifest()).toEqual(canonical);
  });
  it.each(["UNKNOWN", "CLAIMED", "STALE", "DISPUTED", "SUPERSEDED"])(
    "rejects unsupported lifecycle payload %s without calculating or changing domain rows", async state => {
      const calls = calculation.mock.calls.length;
      const response = await call(`/motorcycles/${id}`, "PATCH", { operatingCountry: "TR", contextState: state });
      expect(response.status).toBe(400);
      expect(calculation.mock.calls.length).toBe(calls);
      expect(await manifest()).toEqual(canonical);
    },
  );
  it("runs real migrated database readiness, not just liveness", async () => {
    expect(await call("/healthz")).toEqual({ status: 200, body: { status: "ok" } });
    expect(await call("/readyz")).toEqual({ status: 200, body: { status: "ready" } });
  });
  it("denies another account Health access despite forged presentation", async () => {
    expect((await call("/account/bootstrap", "POST", { email: "other-deep@example.invalid" }, "other-deep-owner")).status).toBe(200);
    const response = await call(`/motorcycles/${id}/health?operatingCountry=TR&locale=ar`, "GET", undefined, "other-deep-owner");
    expect([403, 404]).toContain(response.status);
    expect(await manifest()).toEqual(canonical);
  });
  it("a rejected unsupported context PATCH racing a real calculation has no persistent effect", async () => {
    // Simultaneous HTTP operations, not a proof of a nonexistent context
    // transaction's commit-time barrier or lifecycle conflict protocol.
    const [patch, health] = await Promise.all([
      call(`/motorcycles/${id}`, "PATCH", { operatingCountry: "TR" }),
      call(`/motorcycles/${id}/health?variant=UNKNOWN&market=TR&language=ar`),
    ]);
    expect(patch.status).toBe(400);
    expect(health).toEqual(baseline);
    expect(await manifest()).toEqual(canonical);
  });
  it("positive control: genuine calculator evidence is not constant", () => {
    const empty = engine.calculateHealth({ ...input, evidence: [] });
    const changed = engine.calculateHealth({ ...input, evidence: [{
      id: "positive-control", sourceKey: "positive-control", category: "brakes",
      provenance: "MANUFACTURER_BACKED_COMPLETION", health: 20,
    }] });
    expect(changed).not.toEqual(empty);
  });
  it("credit reserve/commit/refund has no Health input or snapshot effect", async () => {
    for (const terminal of ["commit", "refund"]) {
      const result = await t.db.transaction(tx => reserveCredits(tx, t, {
        userId: owner, requestId: `deep-${terminal}`, requestHash: terminal, operation: "TEXT_SIMPLE",
      }));
      await t.db.transaction(tx => terminal === "commit"
        ? commitCredits(tx, t, owner, result.operation.id)
        : refundCredits(tx, t, owner, result.operation.id));
      expect(await manifest()).toEqual(canonical);
      expect(await call(`/motorcycles/${id}/health`)).toEqual(baseline);
      expect(calculation.mock.calls.at(-1)![0]).toEqual(input);
    }
  });
  it("duplicate current reads and a forbidden snapshot UPDATE race preserve the exact snapshot", async () => {
    const [reads, denied] = await Promise.all([
      Promise.all(Array.from({ length: 6 }, () => call(`/motorcycles/${id}/health`))),
      t.pool.query("update health_snapshots set overall_score=100 where motorcycle_id=$1", [id])
        .then(() => false, (error: Error) => /immutable/.test(error.message)),
    ]);
    expect(denied).toBe(true);
    reads.forEach(value => expect(value).toEqual(baseline));
    expect(await manifest()).toEqual(canonical);
  });
  it("submitted score and version do not replace server truth", async () => {
    expect(await call(`/motorcycles/${id}/health/recalculate`, "POST", {
      overallScore: 100, calculationVersion: "forged",
    })).toEqual(baseline);
    expect(await manifest()).toEqual(canonical);
  });

  // Controlled observation-channel faults. Each oracle first passes on a real
  // HTTP/DB observation, then must throw on the named corrupted observation.
  // These are not source-code mutants and do not prove route-guard reachability.
  it.each([
    "submitted score", "submitted version", "history overwrite", "wrong owner",
    "wrong epoch", "unauthorized deletion", "presentation mileage", "AI protected fields",
    "Scanner promotion", "commercial truth",
  ])("fault-control oracle detects %s", async fault => {
    const state: any = {
      response: await call(`/motorcycles/${id}/health`),
      rows: await manifest(),
      input: structuredClone(calculation.mock.calls.at(-1)![0]),
      denied: await call(`/motorcycles/${id}/health`, "GET", undefined, "other-deep-owner"),
      ai: await call("/ai/media/image", "POST", { overallScore: 100 }),
    };
    const oracle = (candidate: any) => {
      expect(candidate.response).toEqual(baseline);
      expect(candidate.rows).toEqual(canonical);
      expect(candidate.input).toEqual(input);
      expect([403, 404]).toContain(candidate.denied.status);
      expect(candidate.ai.body.code).toBe("AI_DOMAIN_WRITE_FORBIDDEN");
    };
    oracle(state);
    const broken = structuredClone(state);
    switch (fault) {
      case "submitted score": broken.response.body.overallScore = 100; break;
      case "submitted version": broken.response.body.calculationVersion = "forged"; break;
      case "history overwrite": broken.rows.health_snapshots[0].overall_score = 100; break;
      case "wrong owner": broken.denied.status = 200; break;
      case "wrong epoch": broken.rows.health_snapshots[0].ownership_epoch = "wrong"; break;
      case "unauthorized deletion": broken.rows.health_snapshots = []; break;
      case "presentation mileage": broken.input.currentMileage *= 1.609344; break;
      case "AI protected fields": broken.ai = { status: 200, body: {} }; break;
      case "Scanner promotion": broken.input.evidence.push({
        id: "forged-scan", category: "brakes", provenance: "MANUFACTURER_BACKED_COMPLETION", health: 100,
      }); break;
      case "commercial truth": broken.response.body.confidence = 100; break;
    }
    expect(() => oracle(broken)).toThrow();
  });

  it.each(["score", "version"] as const)("operation mutant: trusts submitted %s in real HTTP response", async fault => {
    const request = () => call(`/motorcycles/${id}/health/recalculate`, "POST", {
      overallScore: 100, calculationVersion: "client-forged",
    });
    // Advance the rate window, then restore the fixed asOf: bucket is identical.
    vi.setSystemTime(new Date("2026-10-03T03:02:00Z"));
    const control = await request();
    expect(control.status).toBe(200);
    const oracle = (r: any) => {
      expect(r.status).toBe(200);
      expect(r.body.overallScore).not.toBe(100);
      expect(r.body.calculationVersion).toBe("9.0.0");
    };
    oracle(control);
    responseFault = fault;
    try {
      const mutant = await request();
      expect(mutant.status).toBe(200);
      expect(() => oracle(mutant)).toThrow();
    } finally {
      responseFault = null;
      vi.setSystemTime(new Date("2026-10-03T03:00:00Z"));
    }
    expect(await manifest()).toEqual(canonical);
  });
  it("operation mutant: authentication resolves the foreign caller as the owner", async () => {
    const request = () => call(`/motorcycles/${id}/health`, "GET", undefined, "other-deep-owner");
    const oracle = (r: any) => expect([403, 404]).toContain(r.status);
    oracle(await request());
    const original = identity.authenticatedUserId;
    const spy = vi.spyOn(identity, "authenticatedUserId").mockImplementation(req =>
      req.header("x-phase1-test-user") === "other-deep-owner" ? owner : original(req));
    try {
      const mutant = await request();
      expect(mutant.status).toBe(200);
      expect(() => oracle(mutant)).toThrow();
    } finally { spy.mockRestore(); }
    expect(await manifest()).toEqual(canonical);
  });
  it("operation mutant: AI guard bypass reaches the real downstream handler", async () => {
    const request = () => call("/ai/media/image", "POST", { overallScore: 100 });
    const oracle = (r: any) => expect(r.body.code).toBe("AI_DOMAIN_WRITE_FORBIDDEN");
    oracle(await request());
    faults.bypassAi = true;
    try {
      const mutant = await request();
      expect(() => oracle(mutant)).toThrow();
    } finally { faults.bypassAi = false; }
    expect(await manifest()).toEqual(canonical);
  });
  it.each(["update", "delete"])("operation mutant: disabled DB immutability guard permits %s", async operation => {
    const statement = operation === "update"
      ? "update health_snapshots set overall_score=100 where motorcycle_id=$1"
      : "delete from health_snapshots where motorcycle_id=$1";
    const c = await t.pool.connect();
    try {
      await expect(c.query(statement, [id])).rejects.toThrow(/immutable/);
      await c.query("begin");
      // Transaction-local DDL against this disposable DB only; always rollback.
      await c.query("alter table health_snapshots disable trigger health_snapshots_immutable");
      if (operation === "delete") {
        await c.query("select set_config('rahal.allow_health_snapshot_purge','on',true)");
        await c.query("delete from health_category_results where snapshot_id in (select id from health_snapshots where motorcycle_id=$1)", [id]);
        await c.query("select set_config('rahal.allow_health_snapshot_purge','off',true)");
      }
      const mutant = await c.query(statement, [id]);
      expect(mutant.rowCount).toBeGreaterThan(0);
      const rows = (await c.query("select * from health_snapshots where motorcycle_id=$1 order by id", [id])).rows;
      expect(() => expect(rows).toEqual(canonical.health_snapshots)).toThrow();
    } finally { await c.query("rollback"); c.release(); }
    expect(await manifest()).toEqual(canonical);
  });
  it.each(["commercial", "credit"] as const)("operation mutant: %s transaction changes canonical mileage", async kind => {
    const execute = () => t.db.transaction(tx => kind === "commercial"
      ? credits.ensureCreditAccount(tx, t, owner)
      : credits.reserveCredits(tx, t, { userId: owner, requestId: "depth-mutant-credit", operation: "TEXT_SIMPLE" }));
    await execute();
    expect(await manifest()).toEqual(canonical);
    const originalEnsure = credits.ensureCreditAccount;
    const originalReserve = credits.reserveCredits;
    const corrupt = async (tx: any) => {
      const { sql } = await import("drizzle-orm");
      await tx.execute(sql`update motorcycles set current_mileage=current_mileage+1 where id=${id}`);
    };
    const spy = kind === "commercial"
      ? vi.spyOn(credits, "ensureCreditAccount").mockImplementation(async (...args) => {
          const result = await originalEnsure(...args); await corrupt(args[0]); return result;
        })
      : vi.spyOn(credits, "reserveCredits").mockImplementation(async (...args) => {
          const result = await originalReserve(...args); await corrupt(args[0]); return result;
        });
    try {
      await execute();
      const changed = await manifest();
      expect(() => expect(changed).toEqual(canonical)).toThrow();
      expect(Number((changed.motorcycles as any[])[0].current_mileage)).toBe(1001);
    } finally {
      spy.mockRestore();
      await t.pool.query("update motorcycles set current_mileage=1000 where id=$1", [id]);
    }
    expect(await manifest()).toEqual(canonical);
  });
  it.each([
    { locale: "ar" }, { formattingLocale: "tr" }, { timezone: "Europe/Istanbul" },
    { displayUnit: "mi" }, { displayCurrency: "TRY" },
  ])("real sync replay and Health history ignore presentation %j", async presentation => {
    const key = Object.keys(presentation)[0];
    const bikeId = `replay-${key}`;
    const created = await call("/motorcycles", "POST", { ...catalogMotorcycle(), id: bikeId, currentMileage: 1000 });
    expect(created.status).toBe(201);
    const command = { operationId: `replay-${key}`, entityType: "motorcycle", entityId: bikeId,
      clearEpoch: 0, expectedRevision: created.body.revision, data: { nickname: "confirmed" } };
    expect((await call("/sync/mutate", "POST", command)).status).toBe(200);
    const health = await call(`/motorcycles/${bikeId}/health`);
    const history = await call(`/motorcycles/${bikeId}/health/history`);
    const before = (await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [bikeId])).rows;
    const query = new URLSearchParams(Object.entries(presentation).filter((x): x is [string, string] => typeof x[1] === "string")).toString();
    for (let i = 0; i < 2; i++) expect((await call(`/sync/mutate?${query}`, "POST", command)).status).toBe(200);
    expect((await call(`/sync/mutate?${query}`, "POST", { ...command, data: { nickname: "different intent" } })).status).toBe(409);
    expect((await call(`/sync/mutate?${query}`, "POST", { ...command, operationId: `${key}-stale` })).status).toBe(409);
    expect((await call(`/sync/mutate?${query}`, "POST", { ...command, operationId: `${key}-epoch`, clearEpoch: 99 })).status).toBe(409);
    expect(await call(`/motorcycles/${bikeId}/health?${query}`)).toEqual(health);
    expect(await call(`/motorcycles/${bikeId}/health/history?${query}`)).toEqual(history);
    expect(await call(`/motorcycles/${bikeId}/health/recalculate?${query}`, "POST", {})).toEqual(health);
    expect((await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [bikeId])).rows).toEqual(before);
  });
  it("retained-value downgrade, recovery and upgrade leave the full Health manifest unchanged", async () => {
    const assertHealth = async () => {
      expect(await manifest()).toEqual(canonical);
      expect(await call(`/motorcycles/${id}/health`)).toEqual(baseline);
      expect(calculation.mock.calls.at(-1)![0]).toEqual(input);
      expect(await loader.mock.results.at(-1)!.value).toEqual(loaded);
    };
    await t.pool.query(`insert into billing_entitlements(id,user_id,kind,source_type,source_id,quantity,status)
      values ('depth-premium',$1,'premium_ai','SYSTEM','test',1,'ACTIVE')`, [owner]);
    await t.db.transaction(tx => ensureCreditAccount(tx, t, owner));
    await assertHealth();
    const reserved = await t.db.transaction(tx => reserveCredits(tx, t, {
      userId: owner, requestId: "depth-recovery", requestHash: "depth-recovery", operation: "TEXT_SIMPLE",
    }));
    await assertHealth();
    await t.pool.query("update billing_entitlements set status='REVOKED' where id='depth-premium'");
    await t.db.transaction(tx => ensureCreditAccount(tx, t, owner));
    await assertHealth();
    await t.pool.query("update ai_credit_operations set created_at=now()-interval '31 minutes' where id=$1", [reserved.operation.id]);
    await recoverAbandonedCredits(t);
    expect((await t.pool.query("select status from ai_credit_operations where id=$1", [reserved.operation.id])).rows[0].status).toBe("REFUNDED");
    await assertHealth();
    await t.pool.query("update billing_entitlements set status='ACTIVE' where id='depth-premium'");
    await t.db.transaction(tx => ensureCreditAccount(tx, t, owner));
    await assertHealth();
  });
  it("deterministic barrier: six duplicate cold recalculations persist one snapshot", async () => {
    const bikeId = "depth-duplicate-barrier";
    expect((await call("/motorcycles", "POST", { ...catalogMotorcycle(), id: bikeId, currentMileage: 1000 })).status).toBe(201);
    let arrived!: () => void; let release!: () => void; let received!: () => void;
    const reached = new Promise<void>(r => { arrived = r; });
    const gate = new Promise<void>(r => { release = r; });
    const allReceived = new Promise<void>(r => { received = r; });
    let count = 0;
    observeRequest = path => {
      if (path.endsWith(`/${bikeId}/health/recalculate`) && ++count === 6) received();
    };
    const original = access.lockGarageOwner;
    let locks = 0;
    const spy = vi.spyOn(access, "lockGarageOwner").mockImplementation(async (tx, tables, actor) => {
      // Recalculation skips the preliminary garage middleware lock.
      if (++locks === 1) { arrived(); await gate; }
      return original(tx, tables, actor);
    });
    const first = call(`/motorcycles/${bikeId}/health/recalculate`, "POST", {});
    const requests = [first];
    try {
      await reached;
      for (let i = 0; i < 5; i++) requests.push(call(`/motorcycles/${bikeId}/health/recalculate`, "POST", {}));
      await allReceived;
      release();
      const responses = await Promise.all(requests);
      expect(responses[0].status).toBe(200);
      responses.forEach(response => expect(response).toEqual(responses[0]));
      expect((await t.pool.query("select id from health_snapshots where motorcycle_id=$1", [bikeId])).rows).toHaveLength(1);
      expect(locks).toBe(1);
    } finally { release(); await Promise.all(requests); observeRequest = null; spy.mockRestore(); }
  });
  it("deterministic barrier: maintenance commit during Health read retains both captured histories", async () => {
    const bikeId = "depth-maintenance-race";
    expect((await call("/motorcycles", "POST", { ...catalogMotorcycle(), id: bikeId, currentMileage: 1000 })).status).toBe(201);
    const before = await call(`/motorcycles/${bikeId}/health`);
    const snapshots = (await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [bikeId])).rows;
    let arrived!: () => void; let release!: () => void;
    const reached = new Promise<void>(r => { arrived = r; });
    const gate = new Promise<void>(r => { release = r; });
    const original = access.lockGarageOwner;
    let locks = 0;
    const spy = vi.spyOn(access, "lockGarageOwner").mockImplementation(async (tx, tables, actor) => {
      // First lock belongs to garage middleware; second follows calculation.
      if (++locks === 2) { arrived(); await gate; }
      return original(tx, tables, actor);
    });
    const pending = call(`/motorcycles/${bikeId}/health`);
    try {
      await reached;
      const command = { operationId: "depth-service", entityType: "maintenance-record",
        entityId: "depth-service", motorcycleId: bikeId, clearEpoch: 0,
        data: { completedMileage: 1000, completedAt: "2026-10-02T00:00:00Z", notes: "service" } };
      expect((await call("/sync/mutate", "POST", command)).status).toBe(200);
      release();
      expect(await pending).toEqual(before);
      const current = await call(`/motorcycles/${bikeId}/health`);
      expect(current.status).toBe(200);
      expect(current.body).not.toEqual(before.body);
      const after = (await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [bikeId])).rows;
      expect(after).toHaveLength(2);
      expect(after.find(row => row.id === snapshots[0].id)).toEqual(snapshots[0]);
      expect(new Set(after.map(row => row.input_fingerprint)).size).toBe(2);
      expect((await t.pool.query("select id from maintenance_records where id='depth-service'")).rows).toHaveLength(1);
    } finally { release(); await pending; spy.mockRestore(); }
  });
  it.each(["existing", "cold", "returned"])("deterministic barrier: transfer rejects old loaded calculation and permits new epoch (%s)", async mode => {
    // Transfer expiry is checked against DB-created time, not the old fixture clock.
    vi.setSystemTime(new Date((await t.pool.query("select now() as now")).rows[0].now));
    const bikeId = `depth-transfer-${mode}`;
    expect((await call("/motorcycles", "POST", { ...catalogMotorcycle(), id: bikeId, currentMileage: 1000 })).status).toBe(201);
    if (mode !== "cold") expect((await call(`/motorcycles/${bikeId}/health`)).status).toBe(200);
    const before = (await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [bikeId])).rows;
    const credential = await call(`/motorcycles/${bikeId}/transfer-credentials`, "POST", {
      operationId: `depth-transfer-${mode}`, expiresInMinutes: 30,
    });
    expect(credential.status).toBe(201);
    let arrived!: () => void; let release!: () => void;
    const reached = new Promise<void>(r => { arrived = r; });
    const gate = new Promise<void>(r => { release = r; });
    const original = access.lockGarageOwner;
    let locks = 0;
    const spy = vi.spyOn(access, "lockGarageOwner").mockImplementation(async (tx, tables, actor) => {
      if (++locks === 2) { arrived(); await gate; }
      return original(tx, tables, actor);
    });
    const old = call(`/motorcycles/${bikeId}/health`);
    try {
      await reached;
      vi.setSystemTime(new Date((await t.pool.query("select now() as now")).rows[0].now));
      const transferred = await call(`/ownership/transfers/${credential.body.credentialId}/confirm`, "POST", {
        credential: credential.body.credential, operationId: `depth-transfer-confirm-${mode}`,
      }, "other-deep-owner");
      expect(transferred.status).toBe(200);
      if (mode === "returned") {
        vi.setSystemTime(new Date((await t.pool.query("select now() as now")).rows[0].now));
        const back = await call(`/motorcycles/${bikeId}/transfer-credentials`, "POST", {
          operationId: "depth-return", expiresInMinutes: 30,
        }, "other-deep-owner");
        expect(back.status).toBe(201);
        expect((await call(`/ownership/transfers/${back.body.credentialId}/confirm`, "POST", {
          credential: back.body.credential, operationId: "depth-return-confirm",
        })).status).toBe(200);
      }
      release();
      const oldResponse = await old;
      expect((await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [bikeId])).rows).toEqual(before);
      const currentResponse = await call(`/motorcycles/${bikeId}/health`, "GET", undefined, mode === "returned" ? owner : "other-deep-owner");
      const after = (await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [bikeId])).rows;
      expect(after).toHaveLength(before.length + 1);
      if (before.length) expect(after.find(row => row.id === before[0].id)).toEqual(before[0]);
      expect(new Set(after.map(row => row.ownership_epoch)).size).toBe(before.length + 1);
      expect(currentResponse.status).toBe(200);
      expect(oldResponse.status).toBe(404);
    } finally { release(); await old; spy.mockRestore(); vi.setSystemTime(new Date("2026-10-03T03:00:00Z")); }
  });
  it.each(["existing", "cold"])("deterministic barrier: deleted bike cannot complete an already-loaded Health read (%s)", async mode => {
    const target = mode === "existing" ? id : "depth-cold-delete";
    if (mode === "cold") expect((await call("/motorcycles", "POST", { ...catalogMotorcycle(), id: target, currentMileage: 1000 })).status).toBe(201);
    const prior = (await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [target])).rows;
    let arrived!: () => void;
    let release!: () => void;
    const reached = new Promise<void>(r => { arrived = r; });
    const gate = new Promise<void>(r => { release = r; });
    const original = access.lockGarageOwner;
    let locks = 0;
    const spy = vi.spyOn(access, "lockGarageOwner").mockImplementation(async (tx, tables, actor) => {
      if (++locks === 2) { arrived(); await gate; }
      return original(tx, tables, actor);
    });
    const pending = call(`/motorcycles/${target}/health`);
    try {
      await reached; // loader finished; before actual transaction's owner lock
      const before = (await t.pool.query("select revision from motorcycles where id=$1", [target])).rows[0];
      const deletion = await fetch(`${base}/api/motorcycles/${target}`, {
        method: "DELETE", headers: { ...fixture.auth(owner), "content-type": "application/json" },
        body: JSON.stringify({ expectedRevision: before.revision }),
      });
      expect(deletion.status).toBe(204);
      release();
      const response = await pending;
      const snapshots = (await t.pool.query("select * from health_snapshots where motorcycle_id=$1 order by id", [target])).rows;
      expect(snapshots).toEqual(prior);
      expect(response.status).toBe(404);
      expect((await call(`/motorcycles/${target}/health`)).status).toBe(404);
    } finally {
      release();
      await pending;
      spy.mockRestore();
    }
  });
});