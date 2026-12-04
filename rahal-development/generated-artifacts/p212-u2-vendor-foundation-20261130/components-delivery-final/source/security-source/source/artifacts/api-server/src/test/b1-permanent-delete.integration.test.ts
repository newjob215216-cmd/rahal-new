import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import type { Server } from "node:http";
import pg from "pg";
import { createPhase1Database } from "./phase1Harness";

// Route-only authentication fixture: not Clerk or global middleware qualification.
vi.mock("../lib/authenticatedUser", () => ({
  authenticatedUserId: (req: any) => req.header("x-b1-owner") ?? null,
}));

describe("B1 permanent deletion — real disposable PostgreSQL transactions", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let observer: pg.Client;
  let pool: pg.Pool;
  let origin: string;
  let active = false;
  let trace: string[] = [];
  let fault: { match: RegExp; mode: "throw" | "zero" | "duplicate" } | undefined;
  let faultHits = 0;
  let routeError: any;

  const query = async (text: string, values: unknown[] = []) => (await observer.query(text, values)).rows;
  const targetDelete = /^delete from "motorcycles" /i;
  const pathRead = /select image_url as path/i;
  const ownerLock = /select owner_id from sync_owner_state .*for update/i;
  const targetLock = /^select .* from "motorcycles" .*for update/i;

  beforeAll(async () => {
    // The launcher supplies only a fresh private Unix socket, never an ambient DB.
    const socket = process.env.B1_PRIVATE_SOCKET;
    if (!socket || !/^\/tmp\/b1-[^/]+$/.test(socket)) throw new Error("Use the B1 private launcher");
    const configured = new URL(process.env.DATABASE_URL!);
    if (configured.searchParams.get("host") !== socket || configured.pathname !== "/postgres") {
      throw new Error("Not the B1 disposable target");
    }
    fixture = await createPhase1Database();
    const tables = await import("@workspace/db");
    pool = tables.pool;
    observer = new pg.Client({ connectionString: fixture.databaseUrl });
    await observer.connect();
    // Observe actual driver SQL. Inject callback failures, not fake DB rollback.
    pool.on("connect", (client: any) => {
      const original = client.query.bind(client);
      client.query = (...args: any[]) => {
        if (!active || args.some(arg => typeof arg === "function")) return original(...args);
        const text = String(typeof args[0] === "string" ? args[0] : args[0].text).replace(/\s+/g, " ").trim();
        trace.push(text);
        const chosen = fault?.match.test(text) ? fault : undefined;
        if (chosen) faultHits++;
        if (chosen?.mode === "throw") return Promise.reject(new Error("B1 injected dependent/lock failure"));
        if (chosen?.mode === "zero") return Promise.resolve({ rows: [], rowCount: 0 });
        const pending = original(...args);
        if (chosen?.mode === "duplicate") return pending.then((result: any) => ({
          ...result, rows: [...result.rows, ...result.rows], rowCount: result.rowCount * 2,
        }));
        return pending;
      };
    });
    const { default: express } = await import("express");
    const { createServer } = await import("node:http");
    const { default: garage } = await import("../routes/garage");
    const app = express();
    app.use(express.json());
    app.use((req: any, _res, next) => {
      req.log = { error: ({ error }: any) => { routeError = error; } };
      next();
    });
    app.use("/api", garage);
    server = createServer(app).listen(0, "127.0.0.1");
    await new Promise<void>(resolve => server.once("listening", resolve));
    origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  });

  afterAll(async () => {
    active = false;
    if (server?.listening) await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await observer?.end();
    await fixture?.destroy();
  });

  async function seed(purgeAt: string | null = "2099-02-03 04:05:06.987654+00", attachedSource = false) {
    const id = randomUUID(), owner = randomUUID(), epoch = randomUUID();
    const permanent = `RAHAL-MC-${randomBytes(16).toString("hex").toUpperCase()}`;
    const object = `/objects/uploads/${id}`;
    await query("insert into rahal_users(id,email) values($1,$2)", [owner, `${owner}@test.invalid`]);
    await query("insert into sync_owner_state(owner_id) values($1)", [owner]);
    await query(`insert into motorcycle_identity_reservations(rahal_motorcycle_id) values($1)`, [permanent]);
    await query(`insert into motorcycles(id,owner_id,manufacturer,model,model_year,rahal_motorcycle_id,
      garage_access_type,revision,deleted_at,purge_at,image_url)
      values($1,$2,'Honda','CB',2020,$3,'OWNED',7,'2026-10-20 01:02:03.123456+00',$4,$5)`,
    [id, owner, permanent, purgeAt, object]);
    await query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status) values($1,$2,$3,'CURRENT')`, [epoch, id, owner]);
    await query(`insert into health_snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,
      calculation_version,input_fingerprint,calculated_at,overall_status,evidence_coverage,confidence)
      values($1,$2,$3,now(),'9.0.0',$1,now(),'INSUFFICIENT_EVIDENCE',0,0)`, [id, id, epoch]);
    await query(`insert into health_category_results(id,snapshot_id,category_id,status,confidence,evidence_coverage)
      values($1,$1,'maintenance','INSUFFICIENT_EVIDENCE',0,0)`, [id]);
    await query(`insert into maintenance_records(id,motorcycle_id,completed_mileage,completed_at)
      values($1,$1,0,now())`, [id]);
    await query(`insert into motorcycle_sources(id,motorcycle_id,source_type,title,manufacturer,model)
      values($1,$2,'UNKNOWN','B1 shared source','Honda','CB')`, [id, attachedSource ? id : null]);
    await query(`insert into motorcycle_documents(id,motorcycle_id,document_type,name,storage_key)
      values($1,$1,'OTHER','B1',$2)`, [id, object]);
    return { id, owner, permanent, object };
  }

  type Bike = Awaited<ReturnType<typeof seed>>;
  async function state(bike: Bike) {
    const rows: Record<string, unknown> = {};
    for (const table of ["motorcycles", "health_snapshots", "health_category_results",
      "maintenance_records", "motorcycle_documents", "motorcycle_sources"]) {
      rows[table] = await query(`select to_jsonb(t) as row from ${table} t where id=$1`, [bike.id]);
    }
    rows.jobs = await query("select to_jsonb(t) as row from private_object_cleanup_jobs t where object_path=$1", [bike.object]);
    rows.owner = await query("select to_jsonb(t) as row from sync_owner_state t where owner_id=$1", [bike.owner]);
    rows.reservation = await query("select * from motorcycle_identity_reservations where rahal_motorcycle_id=$1", [bike.permanent]);
    return rows;
  }

  async function call(bike: Bike, body: unknown = { confirmation: "DELETE", expectedRevision: 7 }, actor: string | null = bike.owner) {
    trace = []; faultHits = 0; routeError = undefined; active = true;
    try {
      const response = await fetch(`${origin}/api/motorcycles/${bike.id}/permanent`, {
        method: "DELETE", headers: { "content-type": "application/json", ...(actor ? { "x-b1-owner": actor } : {}) },
        body: JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null),
        diagnostic: routeError ? String(routeError.cause?.message ?? routeError.message) : undefined };
    } finally { active = false; fault = undefined; }
  }

  async function rejectedWithoutEffects(bike: Bike, status: number, body?: unknown, actor?: string | null) {
    const before = await state(bike);
    const result = await call(bike, body, actor);
    expect(result.status, JSON.stringify(result.body)).toBe(status);
    expect(trace.some(text => pathRead.test(text))).toBe(false);
    expect(trace.some(text => /^delete |insert into "private_object_cleanup_jobs"|insert into private_object_cleanup_jobs|set_config/i.test(text))).toBe(false);
    expect(await state(bike)).toEqual(before);
  }

  it("rejects unauthenticated actor before database work", async () => {
    await rejectedWithoutEffects(await seed(), 401, undefined, null);
    expect(trace).toEqual([]);
  });
  it.each([{}, { confirmation: "delete" }, { confirmation: " DELETE" }])("requires exact confirmation: %j", async body => {
    await rejectedWithoutEffects(await seed(), 400, body);
    expect(trace).toEqual([]);
  });
  // Existing expectedRevision validation is mapped by this handler to 503.
  it.each([undefined, 0, "7", 1.5])("preserves invalid revision response for %s", async revision => {
    await rejectedWithoutEffects(await seed(), 503, { confirmation: "DELETE", expectedRevision: revision });
    expect(trace).toEqual([]);
  });
  it("keeps confirmation precedence over revision validation", async () => {
    await rejectedWithoutEffects(await seed(), 400, { expectedRevision: 0 });
  });
  it("returns private not-found for a missing target", async () => {
    const bike = await seed();
    await rejectedWithoutEffects({ ...bike, id: randomUUID() }, 404);
  });
  it("returns private not-found for the wrong owner", async () => {
    const bike = await seed(), other = await seed();
    await rejectedWithoutEffects(bike, 404, undefined, other.owner);
  });
  it("returns private not-found for a live target before checking stale revision", async () => {
    const bike = await seed();
    await query("update motorcycles set deleted_at=null where id=$1", [bike.id]);
    await rejectedWithoutEffects(bike, 404, { confirmation: "DELETE", expectedRevision: 6 });
  });
  it("rejects stale revision under the target lock", async () => {
    await rejectedWithoutEffects(await seed(), 409, { confirmation: "DELETE", expectedRevision: 6 });
    expect(trace.some(text => targetLock.test(text))).toBe(true);
  });
  it("fails closed on missing O without recreating it or touching the target", async () => {
    const bike = await seed();
    await query("delete from sync_owner_state where owner_id=$1", [bike.owner]);
    await rejectedWithoutEffects(bike, 503);
    expect(trace.some(text => targetLock.test(text))).toBe(false);
    expect(trace.some(text => /insert into.*sync_owner_state/i.test(text))).toBe(false);
  });
  it.each([["owner", ownerLock], ["target", targetLock]] as const)("rolls back simulated %s-lock failure before teardown", async (_, match) => {
    fault = { match, mode: "throw" };
    await rejectedWithoutEffects(await seed(), 503);
    expect(faultHits).toBe(1);
    expect(trace.at(-1)?.toUpperCase()).toBe("ROLLBACK");
  });

  it.each([null, "2099-02-03 04:05:06.987654+00"])("deletes eligible target without an expiry requirement (%s), preserving timestamp precision", async purgeAt => {
    const bike = await seed(purgeAt), unrelated = await seed();
    const unchanged = await state(unrelated);
    const result = await call(bike);
    expect(result.status, JSON.stringify(result)).toBe(204);
    const o = trace.findIndex(text => ownerLock.test(text));
    const t = trace.findIndex(text => targetLock.test(text));
    const paths = trace.findIndex(text => pathRead.test(text));
    expect(o).toBeGreaterThan(0);
    expect(t).toBeGreaterThan(o);
    expect(paths).toBeGreaterThan(t);
    expect(trace.at(-1)?.toUpperCase()).toBe("COMMIT");
    const final = trace.find(text => targetDelete.test(text))!;
    expect(final).toContain("returning");
    expect(final).toContain("is not distinct from");
    expect(final).toContain("rahal_motorcycle_id");
    const after = await state(bike);
    for (const table of ["motorcycles", "health_snapshots", "health_category_results", "maintenance_records", "motorcycle_documents"]) {
      expect(after[table]).toEqual([]);
    }
    expect((after.motorcycle_sources as any[])[0].row.motorcycle_id).toBeNull();
    expect((after.jobs as any[])[0].row.status).toBe("PENDING");
    expect((after.reservation as any[]).length).toBe(1);
    expect(await state(unrelated)).toEqual(unchanged);
    expect((await query("select count(*)::int as n from motorcycle_configurations"))[0].n).toBeGreaterThan(0);
  });

  it("records the existing attached-source immutability blocker without bypassing it; real trigger failure rolls everything back", async () => {
    const bike = await seed(null, true);
    const before = await state(bike);
    const result = await call(bike);
    expect(result.status).toBe(503);
    expect(result.diagnostic).toBe("manufacturer source evidence is immutable");
    expect(trace.at(-1)?.toUpperCase()).toBe("ROLLBACK");
    expect(await state(bike)).toEqual(before);
    expect(trace.some(text => targetDelete.test(text))).toBe(false);
  });

  const failures = [
    ["health category", /^delete from health_category_results/i, "throw"],
    ["health snapshot", /^delete from "health_snapshots"/i, "throw"],
    ["component dependency (injected, not an observed FK violation)", /^delete from component_transitions/i, "throw"],
    ["cleanup insert", /^insert into private_object_cleanup_jobs/i, "throw"],
    ["cleanup existing deadline", /^update private_object_cleanup_jobs/i, "throw"],
    ["late child", /^delete from "motorcycle_documents"/i, "throw"],
    ["final zero rows", targetDelete, "zero"],
    ["final unexpected multiple rows", targetDelete, "duplicate"],
  ] as const;
  it.each(failures)("independently verifies committed state after rollback: %s", async (label, match, mode) => {
    const bike = await seed();
    // Make enqueue both insert a new path and update an existing path.
    const documentPath = `${bike.object}-document`;
    await query("update motorcycle_documents set storage_key=$2 where id=$1", [bike.id, documentPath]);
    await query(`insert into private_object_cleanup_jobs(id,object_path,owner_scope,object_type,reason,next_retry_at)
      values($1,$2,$3,'PHOTO','B1_EXISTING','2099-01-01 00:00:00.654321+00')`,
    [randomUUID(), bike.object, bike.owner]);
    const before = await state(bike);
    const jobsBefore = await query("select to_jsonb(t) as row from private_object_cleanup_jobs t where object_path=any($1::text[]) order by object_path", [[bike.object, documentPath]]);
    fault = { match, mode };
    const result = await call(bike);
    expect(result.status, label).toBe(503);
    expect(faultHits, JSON.stringify({ label, diagnostic: result.diagnostic, trace })).toBe(1);
    expect(trace.at(-1)?.toUpperCase()).toBe("ROLLBACK");
    expect(await state(bike)).toEqual(before);
    expect(await query("select to_jsonb(t) as row from private_object_cleanup_jobs t where object_path=any($1::text[]) order by object_path", [[bike.object, documentPath]])).toEqual(jobsBefore);
  });
});
