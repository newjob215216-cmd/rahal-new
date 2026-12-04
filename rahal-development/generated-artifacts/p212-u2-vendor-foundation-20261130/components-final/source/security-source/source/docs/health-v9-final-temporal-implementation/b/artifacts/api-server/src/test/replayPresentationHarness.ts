import { createServer, type Server } from "node:http";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, vi } from "vitest";
import { catalogMotorcycle } from "./phase1Harness";
import { createReplayDatabase } from "./replayPresentationDatabase";
import { ReplayReset, HarnessBlocked, type FixtureCheckpoint } from "./replayPresentationReset";
import * as engine from "../lib/healthEngine";
import * as maintenance from "../routes/maintenance";
import { R2SnapshotAllocation } from "./replayPresentationR2Allocation";
import { L2CredentialAllocation, type L2Fault } from "./replayPresentationL2Allocation";

export const Q = "?locale=ar&formattingLocale=tr&timezone=Europe/Istanbul&displayUnit=mi&displayCurrency=TRY";
export const output = "test-results/replay-presentation";
export class Adjudication extends Error {}
export function status(response: any, expected: number) {
  if (response.status !== expected) throw new Adjudication(`Expected HTTP ${expected}, observed ${JSON.stringify(response)}`);
}
// Independent implementation, not the application's requestHash import.
export function hash(body: unknown): string {
  function canonical(value: any): string {
    if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
    if (value && typeof value === "object") return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}`;
    return JSON.stringify(value);
  }
  return createHash("sha256").update(canonical(body)).digest("hex");
}
export const json = (x: any) => JSON.parse(JSON.stringify(x));
export { comparePair } from "./replayPresentationComparison";

export class ReplayHarness {
  fixture!: Awaited<ReturnType<typeof createReplayDatabase>>;
  reset!: ReplayReset;
  clean!: FixtureCheckpoint;
  evidenceOutput = output;
  t!: typeof import("@workspace/db");
  server!: Server;
  base = "";
  owner = "";
  other = "";
  bike = "";
  semanticTime = 0;
  events: any[] = [];
  r2Allocation?: R2SnapshotAllocation;
  l2Allocation?: L2CredentialAllocation;
  calculation = vi.spyOn(engine, "calculateHealth");
  loader = vi.spyOn(maintenance, "load");
  async start() {
    // Refuse every inherited target except the test runner's private cluster.
    const target = new URL(process.env.DATABASE_URL!);
    if (target.hostname !== "127.0.0.1" || target.port !== "55439" || target.pathname !== "/postgres") {
      throw new Error("BLOCKED: private test cluster required");
    }
    this.fixture = await createReplayDatabase();
    this.t = await import("@workspace/db");
    this.reset = new ReplayReset(this.t.pool, this.fixture.databaseUrl, this.t.migrationReady);
    this.clean = await this.reset.checkpoint();
    const { default: app } = await import("../app");
    this.server = createServer((req, res) => this.l2Allocation
      ? this.l2Allocation.dispatch(req, () => app(req, res))
      : this.r2Allocation ? this.r2Allocation.dispatch(req, () => app(req, res)) : app(req, res)).listen(0, "127.0.0.1");
    await new Promise<void>(resolve => this.server.once("listening", resolve));
    this.base = `http://127.0.0.1:${(this.server.address() as any).port}`;
    mkdirSync(this.evidenceOutput, { recursive: true });
    writeFileSync(`${this.evidenceOutput}/environment.json`, JSON.stringify({
      commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
      worktree: execFileSync("git", ["status", "--short"], { encoding: "utf8" }),
      database: (await this.sql("select current_database() as name, inet_server_addr() as address, inet_server_port() as port"))[0],
      isolation: "New initdb cluster, loopback only; generated phase1_test database; committed migrations applied only there",
      auth: "existing signed test identity, never production authentication",
      migrationInvocations: this.fixture.migrationInvocations,
    }, null, 2));
  }
  async stop() {
    this.disableL2Allocation();
    this.disableR2Allocation();
    vi.useRealTimers();
    vi.restoreAllMocks();
    if (this.server?.listening) await new Promise<void>(resolve => this.server.close(() => resolve()));
    await this.fixture?.destroy();
  }
  async sql(text: string, values: any[] = []) { return (await this.t.pool.query(text, values)).rows; }
  async call(path: string, method = "GET", body?: any, actor = this.owner) {
    this.reset.guard();
    if (method === "POST" && path.split("?")[0] === "/motorcycles") {
      try { await this.reset.verifyReady(); await this.reset.verifyCatalog(); }
      catch (error) { this.reset.poisoned = true; throw new HarnessBlocked("HARNESS_SETUP_FAILURE: motorcycle prerequisites unavailable", error); }
    }
    const response = await fetch(`${this.base}/api${path}`, {
      method, headers: { ...this.fixture.auth(actor), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    const result = { status: response.status, body: text ? JSON.parse(text) : null };
    const redact = (value: any) => value?.credential ? { ...value, credential: "[ephemeral fixture credential omitted]" } : value;
    this.events.push({ kind: "http", path, method, actor, request: redact(body), response: redact(result.body), status: result.status });
    return result;
  }
  async setup(id: string) {
    this.disableL2Allocation();
    this.disableR2Allocation();
    this.reset.guard();
    await this.reset.restore(this.clean);
    vi.useRealTimers();
    this.events = [];
    this.owner = `rp-${id}-A`; this.other = `rp-${id}-B`; this.bike = `rp-${id}-bike`;
    try {
      status(await this.call("/account/bootstrap", "POST", { email: `${this.owner}@example.invalid` }), 200);
      status(await this.call("/account/bootstrap", "POST", { email: `${this.other}@example.invalid` }, this.other), 200);
      status(await this.call("/motorcycles", "POST", { ...catalogMotorcycle(), id: this.bike, currentMileage: 1000 }), 201);
    } catch (error) { this.reset.poisoned = true; throw new HarnessBlocked("HARNESS_SETUP_FAILURE: baseline creation failed", error); }
    // Freeze after all DB-generated ownership start times, not before them.
    this.semanticTime = new Date((await this.sql("select now() as now"))[0].now).getTime() + 60_000;
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(this.semanticTime);
  }
  command(type: string, id: string, data: any, revision?: number, operation = "upsert") {
    return json({ operationId: `${id}-${operation}-${revision ?? 0}`, entityType: type, entityId: id,
      motorcycleId: type === "motorcycle" ? undefined : this.bike,
      expectedRevision: revision, clearEpoch: 0, operation, data });
  }
  async manifest(label: string, actor = this.owner) {
    const h0 = this.calculation.mock.calls.length;
    const health = await this.call(`/motorcycles/${this.bike}/health`, "GET", undefined, actor);
    const history = await this.call(`/motorcycles/${this.bike}/health/history`, "GET", undefined, actor);
    const state: any = {};
    for (const table of ["motorcycles", "motorcycle_ownerships", "maintenance_schedules", "maintenance_records",
      "rides", "motorcycle_documents", "private_upload_claims", "motorcycle_history_events", "health_snapshots"]) {
      state[table] = await this.sql(`select * from ${table} where ${table === "motorcycles" ? "id" : "motorcycle_id"}=$1 order by id`, [this.bike]);
    }
    state.categories = await this.sql(`select * from health_category_results where snapshot_id in
      (select id from health_snapshots where motorcycle_id=$1) order by snapshot_id, category_id`, [this.bike]);
    for (const table of ["sync_operations", "sync_changes", "sync_entities", "sync_owner_state"]) {
      state[table] = await this.sql(`select * from ${table} where owner_id=any($1::text[]) order by to_jsonb(${table})::text`, [[this.owner, this.other]]);
    }
    state.audit = await this.sql("select * from audit_logs where motorcycle_id=$1 order by created_at,id", [this.bike]);
    const result = json({ semanticTime: new Date().toISOString(), actor, health, history, state,
      inputs: this.calculation.mock.calls.length > h0 ? this.calculation.mock.calls.at(-1)![0] : null,
      maintenance: this.calculation.mock.calls.length > h0 ? await this.loader.mock.results.at(-1)!.value : null });
    this.events.push({ kind: "manifest", label, manifest: result });
    return result;
  }
  async submit(body: any, query: string) {
    const response = await this.call(`/sync/mutate${query}`, "POST", body);
    status(response, 200);
    const receipts = await this.sql("select * from sync_operations where owner_id=$1 and operation_id=$2", [this.owner, body.operationId]);
    expect(receipts).toHaveLength(1);
    expect(receipts[0].request_hash).toBe(hash(body));
    this.events.push({ kind: "command", actor: this.owner, serialized: JSON.stringify(body), hash: hash(body), receipt: receipts[0], response });
    return response;
  }
  async replay(body: any, original: any) {
    const before = await this.manifest("before-replay");
    for (const query of ["", Q]) {
      expect(await this.submit(body, query)).toEqual(original);
      expect(await this.manifest(`after-replay${query ? "-Q" : "-absent"}`)).toEqual(before);
    }
    return before;
  }
  async reject(body: any, code: string, expectedStatus = 409, query = Q) {
    const before = await this.manifest("before-rejection");
    const response = await this.call(`/sync/mutate${query}`, "POST", body);
    status(response, expectedStatus);
    if (response.body.code !== code) throw new Adjudication(`Expected ${code}, observed ${JSON.stringify(response)}`);
    expect(await this.manifest("after-rejection")).toEqual(before);
  }
  async transfer(from: string, to: string, suffix: string) {
    const prepared = await this.call(`/motorcycles/${this.bike}/transfer-credentials`, "POST", { operationId: `transfer-${suffix}`, expiresInMinutes: 30 }, from);
    status(prepared, 201);
    const accepted = await this.call(`/ownership/transfers/${prepared.body.credentialId}/confirm`, "POST",
      { credential: prepared.body.credential, operationId: `accept-${suffix}` }, to);
    status(accepted, 200);
  }
  async checkpoint() {
    return this.reset.checkpoint();
  }
  async restore(dump: FixtureCheckpoint) {
    await this.reset.restore(dump);
    vi.setSystemTime(this.semanticTime);
  }
  enableR2Allocation(fault: "none" | "swap-query-baseline-create" = "none") {
    if (this.l2Allocation) throw new Error("L2 controller must close before R2");
    const guard = () => {
      this.reset.guard();
      const target = new URL(this.fixture.databaseUrl);
      if (this.bike !== "rp-R2-bike" || this.owner !== "rp-R2-A" ||
          target.hostname !== "127.0.0.1" || target.port !== "55439" ||
          !/^\/phase1_test_replay_[a-z0-9_]+$/.test(target.pathname))
        throw new Error("R2 allocation refused outside exact private R2 fixture");
    };
    if (this.r2Allocation) throw new Error("R2 allocation already enabled");
    this.r2Allocation = new R2SnapshotAllocation(guard, e => this.events.push(e), fault);
    return this.r2Allocation;
  }
  async beginR2AllocationLeg(leg: "control" | "query") {
    if (!this.r2Allocation) throw new Error("R2 allocation is not enabled");
    const rows = await this.sql("select count(*)::int as count from health_snapshots where motorcycle_id=$1", [this.bike]);
    this.r2Allocation.begin(leg, rows[0].count);
  }
  setR2AllocationRole(role: "baseline" | "create" | "update" | "delete") {
    if (!this.r2Allocation) throw new Error("R2 role outside enabled fixture");
    this.r2Allocation.setRole(role);
  }
  disableR2Allocation() {
    this.r2Allocation?.close();
    this.r2Allocation = undefined;
  }
  enableL2Allocation(fault: L2Fault = "none") {
    const guard = () => {
      this.reset.guard();
      const target = new URL(this.fixture.databaseUrl);
      if (this.bike !== "rp-L2-bike" || this.owner !== "rp-L2-A" ||
          target.hostname !== "127.0.0.1" || target.port !== "55439" ||
          !/^\/phase1_test_replay_[a-z0-9_]+$/.test(target.pathname))
        throw new Error("L2 refused outside exact private disposable fixture");
    };
    if (this.r2Allocation || this.l2Allocation) throw new Error("Overlapping allocation controller");
    this.l2Allocation = new L2CredentialAllocation(guard, e => this.events.push(e), fault);
    return this.l2Allocation;
  }
  async beginL2AllocationLeg(leg: "control" | "query") {
    if (!this.l2Allocation) throw new Error("L2 controller not enabled");
    const rows = await this.sql("select count(*)::int as count from motorcycle_transfer_credentials where motorcycle_id=$1", [this.bike]);
    this.l2Allocation.begin(leg, rows[0].count);
  }
  disableL2Allocation() {
    this.l2Allocation?.close();
    this.l2Allocation = undefined;
  }
}
