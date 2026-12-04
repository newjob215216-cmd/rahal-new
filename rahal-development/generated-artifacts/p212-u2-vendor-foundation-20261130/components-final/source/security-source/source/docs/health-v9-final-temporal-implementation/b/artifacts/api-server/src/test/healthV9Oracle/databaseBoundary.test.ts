import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type {} from "pino-http";
import { createServer, type Server } from "node:http";
import { createHash } from "node:crypto";
import { createPhase1Database, catalogMotorcycle } from "../phase1Harness";
import type { Request } from "express";
import type { HealthEngineInput } from "../../lib/healthEngine";
import { requireDecodedTimestamp } from "./sourceAdmission";

let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
let server: Server;
let database: any;
let sql: (text: string, args?: unknown[]) => Promise<any[]>;
let calculate: typeof import("../../routes/healthIntelligence").calculateAndPersist;
let captured: HealthEngineInput[] = [];
let ownershipScalars: unknown[] = [];
let serial = 0;
let call: (method: string, path: string, body?: unknown, actor?: string) => Promise<{ status: number; body: any }>;
const owner = "oracle-db-owner", other = "oracle-db-other";
const request = { query: {} } as Request;
async function bike(actor = owner) {
  const id = `oracle-boundary-${++serial}`;
  const response = await call("POST", "/motorcycles", {
    ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb500-2020", model: "CB500" }),
    id, engineSize: "500 cc", currentMileage: 0,
  }, actor);
  expect(response.status, JSON.stringify(response.body)).toBe(201);
  return id;
}
async function transfer(id: string, from: string, to: string) {
  const issued = await call("POST", `/motorcycles/${id}/transfer-credentials`,
    { operationId: `oracle-transfer-${++serial}`, expiresInMinutes: 30 }, from);
  expect(issued.status).toBe(201);
  const response = await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`,
    { credential: issued.body.credential, operationId: `oracle-confirm-${serial}` }, to);
  expect(response.status, JSON.stringify(response.body)).toBe(200);
}
async function snapshotBytes(id: string) {
  return sql("select to_jsonb(s)::text as raw from health_snapshots s where motorcycle_id=$1 order by id", [id]);
}
// Every query and transaction still goes to real PostgreSQL. Only scheduling the
// first persistence transaction is intercepted to force a deterministic race.
function beforeTransaction(change: () => Promise<void>) {
  let fired = false;
  return new Proxy(database, {
    get(target, property) {
      if (property === "transaction") return async (fn: unknown) => {
        expect(captured.length).toBeGreaterThan(0);
        expect(fired).toBe(false); fired = true;
        await change();
        return target.transaction(fn);
      };
      const value = target[property];
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

describe("actual Health PostgreSQL selection and operation boundary", () => {
  beforeAll(async () => {
    fixture = await createPhase1Database();
    const storage = await import("@workspace/db");
    database = new Proxy(storage.db, {
      get(target: any, key) {
        if (key === "execute") return async (...args: unknown[]) => {
          const result = await target.execute(...args);
          for (const row of result.rows ?? []) {
            if (Object.keys(row).length === 2 && Object.hasOwn(row, "id") && Object.hasOwn(row, "started_at")) {
              ownershipScalars.push(row.started_at);
            }
          }
          return result;
        };
        const value = target[key];
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    sql = async (text, args = []) => (await storage.pool.query(text, args)).rows;
    expect((await sql("select current_database() as name"))[0].name).toMatch(/^phase1_test_\d+_[a-f0-9]+$/);
    await sql("update motorcycle_configurations set engine_size='500 cc' where id='test-catalog-honda-cb500-2020'");
    const engine = await import("../../lib/healthEngine");
    const original = engine.calculateHealth;
    vi.spyOn(engine, "calculateHealth").mockImplementation(input => {
      captured.push(input);
      return original(input);
    });
    calculate = (await import("../../routes/healthIntelligence")).calculateAndPersist;
    const app = (await import("../../app")).default;
    server = createServer(app).listen(0, "127.0.0.1");
    await new Promise<void>(resolve => server.once("listening", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw Error("TEST_SERVER_ADDRESS");
    call = async (method, path, body, actor = owner) => {
      const response = await fetch(`http://127.0.0.1:${address.port}/api${path}`, {
        method, headers: { ...fixture.auth(actor), ...(body === undefined ? {} : { "content-type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return { status: response.status, body: response.status === 204 ? null : await response.json() };
    };
    for (const actor of [owner, other]) {
      expect((await call("POST", "/account/bootstrap", { email: `${actor}@oracle.invalid` }, actor)).status).toBe(200);
    }
  }, 120000);
  afterAll(async () => {
    vi.restoreAllMocks();
    if (server?.listening) await new Promise<void>((resolve, reject) => server.close(e => e ? reject(e) : resolve()));
    await fixture?.destroy();
    if (fixture) console.log("DISPOSABLE_DATABASE_DESTROYED");
  }, 30000);

  it("selects exactly 500 subject-local services with timestamp/id descending order", async () => {
    const id = await bike(), foreign = await bike(other);
    await sql(`insert into maintenance_records (id,motorcycle_id,completed_mileage,completed_at,verification,performed_work)
      select 'oracle-service-'||lpad(n::text,3,'0'),$1,0,'2025-01-01T00:00:00Z','document_verified','fixture'
      from generate_series(0,500) n`, [id]);
    await sql(`insert into maintenance_records (id,motorcycle_id,completed_mileage,completed_at,verification,performed_work)
      values ('oracle-foreign-service',$1,0,'2026-01-01T00:00:00Z','workshop_verified','foreign')`, [foreign]);
    captured = [];
    ownershipScalars = [];
    expect(await calculate(database, id, owner, request)).not.toBeNull();
    expect(captured).toHaveLength(1);
    const services = captured[0].evidence.filter(e => e.id.startsWith("service:"));
    expect(services.map(e => e.id)).toEqual(Array.from({ length: 500 }, (_, i) =>
      `service:oracle-service-${String(500 - i).padStart(3, "0")}`));
    expect(services.every(e => e.provenance === "DOCUMENT_VERIFIED")).toBe(true);
    // Drizzle raw execute overrides pg's timestamp parser with identity strings.
    // Do not convert this to Date to make the earlier admission assumption pass.
    expect(services.every(e => typeof e.recordedAt === "string")).toBe(true);
    expect(ownershipScalars).toHaveLength(1);
    expect(typeof ownershipScalars[0]).toBe("string");
    expect(() => requireDecodedTimestamp(ownershipScalars[0])).toThrow("SOURCE_TIMESTAMP_BOUNDARY_MISMATCH");
    expect(() => requireDecodedTimestamp(services[0].recordedAt)).toThrow("SOURCE_TIMESTAMP_BOUNDARY_MISMATCH");
    expect(requireDecodedTimestamp(new Date("2025-01-01T00:00:00Z"))).toBe(1735689600000);
    console.log("IDENTITY_BOUNDARY_COUNTEREXAMPLE direct service recordedAt is raw string, not pg Date");
    expect(await sql("select * from health_category_results where snapshot_id in (select id from health_snapshots where motorcycle_id=$1)", [id])).toHaveLength(10);
  });

  it("excludes corrected originals and tombstones through actual history SQL", async () => {
    const id = await bike();
    const original = await call("POST", `/motorcycles/${id}/history/events`,
      { operationId: `history-${serial}`, eventType: "DAMAGE", title: "test damage", description: "fixture" });
    expect(original.status, JSON.stringify(original.body)).toBe(201);
    const corrected = await call("POST", `/motorcycles/${id}/history/events/${original.body.event.eventId}/correction`,
      { operationId: `correction-${serial}`, eventType: "DAMAGE", title: "removed", description: "fixture",
        tombstone: true, correctionReason: "qualification", expectedRevision: 1 });
    expect(corrected.status, JSON.stringify(corrected.body)).toBe(201);
    captured = [];
    await calculate(database, id, owner, request);
    expect(captured[0].uncertaintyEvents).toBe(0);
    expect(captured[0].warnings).not.toContain("DAMAGE_REPORTED");
  });

  it("denies wrong owner/foreign subject and preserves the independent snapshot baseline", async () => {
    const id = await bike(), foreign = await bike(other);
    await calculate(database, id, owner, request);
    const bytes = JSON.stringify(await snapshotBytes(id));
    expect(await calculate(database, id, other, request)).toBeNull();
    expect(await calculate(database, foreign, owner, request)).toBeNull();
    expect((await call("GET", `/motorcycles/${id}/health/history`, undefined, other)).status).toBe(404);
    expect(JSON.stringify(await snapshotBytes(id))).toBe(bytes);
    expect(await snapshotBytes(foreign)).toHaveLength(0);
  });

  it("applies the 200-event cap after timestamp/id ordering, not before filtering", async () => {
    const id = await bike();
    await sql(`insert into motorcycle_history_events
      (id,motorcycle_id,event_type,title,description,created_by,operation_id,operation_hash,created_at)
      select 'oracle-history-'||lpad(n::text,3,'0'),$1,
        case when n=0 then 'DAMAGE' when n=1 then 'INCIDENT' else 'NOTE' end,
        'fixture','fixture',$2,'oracle-history-op-'||n,'fixture','2025-01-01T00:00:00Z'
      from generate_series(0,200) n`, [id, owner]);
    captured = [];
    await calculate(database, id, owner, request);
    expect(captured[0].uncertaintyEvents).toBe(1);
    expect(captured[0].warnings).toContain("INCIDENT_REPORTED");
    expect(captured[0].warnings).not.toContain("DAMAGE_REPORTED");
  });

  it("uses saved applicability, excludes mismatched/retired sources, and selects real completion evidence", async () => {
    const id = await bike();
    for (const [key, variant, status] of [
      ["saved", "UNKNOWN", "ACTIVE"], ["wrong-variant", "ABS", "ACTIVE"], ["retired", "UNKNOWN", "RETIRED"],
      ["wrong-market", "UNKNOWN", "ACTIVE"], ["wrong-language", "UNKNOWN", "ACTIVE"],
      ["wrong-engine", "UNKNOWN", "ACTIVE"], ["wrong-year", "UNKNOWN", "ACTIVE"],
      ["wrong-model", "UNKNOWN", "ACTIVE"], ["wrong-manufacturer", "UNKNOWN", "ACTIVE"],
    ]) {
      const source = `oracle-source-${key}`, version = `oracle-version-${key}`, fact = `oracle-fact-${key}`;
      const checksum = createHash("sha256").update(key).digest("hex");
      const context = {
        manufacturer: key === "wrong-manufacturer" ? "Yamaha" : "Honda",
        model: key === "wrong-model" ? "Other" : "CB500",
        modelYear: key === "wrong-year" ? 2021 : 2020,
        engineSize: key === "wrong-engine" ? "600 cc" : "500 cc", variant,
        market: key === "wrong-market" ? "US" : "UNKNOWN",
        language: key === "wrong-language" ? "en" : "UNKNOWN",
      };
      await sql(`insert into motorcycle_sources
        (id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
        values ($1,'OWNER_MANUAL','qualification',$2,$3,$4,$5,$6,$7,$8,'URL_RETRIEVED',$9,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://oracle.invalid/manual')`,
      [source, context.manufacturer, context.model, context.modelYear, context.engineSize,
        context.variant, context.market, context.language, checksum]);
      await sql(`insert into manufacturer_source_versions
        (id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
        values ($1,$2,1,$3,'SHA256',$4,'OFFICIAL_SOURCE')`, [version, source, checksum, status]);
      await sql(`insert into manufacturer_extracted_chunks
        (id,source_version_id,chunk_index,text,heading,verification_state)
        values ($1,$2,0,'fixture','Maintenance','OFFICIAL_SOURCE')`, [`chunk-${key}`, version]);
      await sql(`insert into manufacturer_facts
        (id,source_id,source_version_id,source_chunk_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
        values ($1,$2,$3,$4,'maintenance_rule',$5,$6,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
      [fact, source, version, `chunk-${key}`, JSON.stringify(context), JSON.stringify({ schemaVersion: 1, kind: "maintenance_rule", ruleKey: `oracle-rule-${key}`,
        item: { key: "brake", label: "brake pads" }, action: "inspect",
        interval: { mileageKm: 1000, semantics: "mileage" } })]);
    }
    await sql(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,verification,maintenance_rule_id,maintenance_rule_key,maintenance_event_key,performed_work)
      values ('oracle-completion',$1,0,'2025-12-01T00:00:00.123456Z','document_verified',
        'oracle-fact-saved','oracle-rule-saved','oracle-rule-saved:occurrence:1','fixture')`, [id]);
    captured = [];
    await calculate(database, id, owner, { query: { variant: "ABS", market: "UNKNOWN", language: "UNKNOWN" } } as unknown as Request);
    const ids = captured[0].evidence.map(e => e.id);
    expect(ids).toContain("maintenance:oracle-rule-saved");
    for (const dimension of ["variant", "market", "language", "engine", "year", "model", "manufacturer"]) {
      expect(ids).not.toContain(`maintenance:oracle-rule-wrong-${dimension}`);
    }
    expect(ids).not.toContain("maintenance:oracle-rule-retired");
    const evidence = captured[0].evidence.find(e => e.id === "completion:oracle-rule-saved");
    expect(evidence).toMatchObject({ category: "brakes", provenance: "DOCUMENT_VERIFIED", health: 85 });
    expect(typeof evidence?.recordedAt).toBe("string");
    expect(String(evidence?.recordedAt)).toContain(".123456");
    const direct = captured[0].evidence.find(e => e.id === "service:oracle-completion");
    expect(typeof direct?.recordedAt).toBe("string");
    expect(String(direct?.recordedAt)).toContain(".123456");
    expect(() => requireDecodedTimestamp(direct?.recordedAt)).toThrow("SOURCE_TIMESTAMP_BOUNDARY_MISMATCH");
  });

  it("blocks midflight account deletion while ownership history is retained", async () => {
    const actor = `oracle-deleted-${++serial}`;
    expect((await call("POST", "/account/bootstrap", { email: `${actor}@oracle.invalid` }, actor)).status).toBe(200);
    const id = await bike(actor);
    captured = [];
    const raced = beforeTransaction(async () => {
      const response = await call("DELETE", "/account", undefined, actor);
      expect(response.status, JSON.stringify(response.body)).toBe(409);
      expect(response.body.code).toBe("OWNERSHIP_HISTORY_RETAINED");
    });
    // The owner was not deleted; successful calculation is not a stale-actor pass.
    expect(await calculate(raced, id, actor, request)).not.toBeNull();
    expect(await snapshotBytes(id)).toHaveLength(1);
  });

  it("denies an actually deleted actor rather than treating a failed deletion as deletion", async () => {
    const actor = `oracle-actually-deleted-${++serial}`;
    expect((await call("POST", "/account/bootstrap", { email: `${actor}@oracle.invalid` }, actor)).status).toBe(200);
    expect((await call("DELETE", "/account", undefined, actor)).status).toBe(204);
    const id = await bike();
    captured = [];
    expect(await calculate(database, id, actor, request)).toBeNull();
    expect(captured).toHaveLength(0);
    // The real garage middleware reports unavailable for a missing actor. It denies
    // data but does not currently return the cleaner not-found response.
    const denied = await call("GET", `/motorcycles/${id}/health/history`, undefined, actor);
    expect(denied.status).toBe(503);
    expect(denied.body).toEqual({ error: "Garage access storage unavailable" });
    expect(await snapshotBytes(id)).toHaveLength(0);
  });

  it("never returns a foreign snapshot through subject-scoped history", async () => {
    const id = await bike(), foreign = await bike(other);
    await calculate(database, id, owner, request);
    await calculate(database, foreign, other, request);
    const ownRows = await sql("select id from health_snapshots where motorcycle_id=$1", [id]);
    const foreignRows = await sql("select id from health_snapshots where motorcycle_id=$1", [foreign]);
    expect(ownRows[0].id).not.toBe(foreignRows[0].id);
    const before = JSON.stringify(await snapshotBytes(foreign));
    const response = await call("GET", `/motorcycles/${id}/health/history?snapshotId=${foreignRows[0].id}`);
    expect(response.status).toBe(200);
    expect(response.body.snapshots).toHaveLength(1);
    expect(JSON.stringify(response.body)).not.toContain(foreignRows[0].id);
    expect((await call("GET", `/motorcycles/${foreign}/health/history?snapshotId=${ownRows[0].id}`)).status).toBe(404);
    expect(JSON.stringify(await snapshotBytes(foreign))).toBe(before);
    // Force a genuine persisted-parent reassignment attack, not a mutated expected
    // object. The existing PostgreSQL immutability guard must reject the write.
    await expect(sql(`update health_category_results set snapshot_id=$1
      where snapshot_id=$2 and category_id='brakes'`, [foreignRows[0].id, ownRows[0].id])).rejects.toThrow(/immutable/i);
    expect(JSON.stringify(await snapshotBytes(foreign))).toBe(before);
  });

  it("orders and bounds actual snapshot history to 100 rows without rewriting them", async () => {
    const id = await bike();
    await calculate(database, id, owner, request);
    await sql(`insert into health_snapshots
      (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,
       calculated_at,overall_score,overall_status,evidence_coverage,confidence)
      select 'oracle-bounded-history-'||lpad(n::text,3,'0'),s.motorcycle_id,s.ownership_epoch,s.ownership_started_at,
        s.calculation_version,lpad(n::text,64,'0'),s.calculated_at + interval '1 second',
        n,'GOOD',90,90 from health_snapshots s cross join generate_series(0,100) n
      where s.motorcycle_id=$1`, [id]);
    const before = JSON.stringify(await snapshotBytes(id));
    const response = await call("GET", `/motorcycles/${id}/health/history`);
    expect(response.status).toBe(200);
    expect(response.body.snapshots).toHaveLength(100);
    expect(response.body.snapshots.map((s: any) => s.overallScore)).toEqual(Array.from({ length: 100 }, (_, i) => 100 - i));
    expect(JSON.stringify(await snapshotBytes(id))).toBe(before);
  });

  it.each([false, true])("rejects a paused old request after transfer; return=%s", async returns => {
    const id = await bike();
    captured = [];
    const raced = beforeTransaction(async () => {
      await transfer(id, owner, other);
      if (returns) await transfer(id, other, owner);
    });
    expect(await calculate(raced, id, owner, request)).toBeNull();
    expect(await snapshotBytes(id)).toHaveLength(0);
  });

  it("records whether current V9 fences same-epoch revision changes rather than assuming it does", async () => {
    const id = await bike();
    const originalRevision = (await sql("select revision from motorcycles where id=$1", [id]))[0].revision;
    captured = [];
    const raced = beforeTransaction(async () => {
      await sql("update motorcycles set revision=revision+1 where id=$1", [id]);
    });
    const result = await calculate(raced, id, owner, request);
    // Characterization only: existing V9 has an epoch fence, not a generic
    // revision/generation fence. A surviving attack must not be reported closed.
    expect(result).not.toBeNull();
    expect(await snapshotBytes(id)).toHaveLength(1);
    const currentRevision = (await sql("select revision from motorcycles where id=$1", [id]))[0].revision;
    // Even a forged expectation identical to the observed persisted state cannot
    // change the independently captured operation-generation precondition.
    const observed = { revision: currentRevision, snapshots: await snapshotBytes(id) };
    const forgedExpected = observed;
    const qualify = (_claimedExpected: unknown, actual: typeof observed) => {
      expect(actual.revision, "STALE_GENERATION_ACCEPTED").toBe(originalRevision);
    };
    expect(() => qualify(forgedExpected, observed)).toThrow("STALE_GENERATION_ACCEPTED");
    console.log("SURVIVING_OPERATION_ATTACK same-epoch revision changed after calculation before persistence");
  });
});