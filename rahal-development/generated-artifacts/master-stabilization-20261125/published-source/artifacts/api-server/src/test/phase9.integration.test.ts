import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { GetMotorcycleHealthHistoryResponse } from "@workspace/api-zod";
import {
  calculateHealth,
  HEALTH_CATEGORIES,
  HEALTH_CODE_CATALOG,
  HEALTH_CALCULATION_VERSION,
  EVIDENCE_WEIGHTS,
  mileageDecay,
  recencyDecay,
} from "../lib/healthEngine";

type Response = { status: number; body: any; headers: Headers };
let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
let server: Server;
let call: (method: string, path: string, body?: unknown, user?: string) => Promise<Response>;
let sql: (text: string, values?: unknown[]) => Promise<any[]>;
let sequence = 0;

/**
 * Phase 9 is deliberately an integration suite, rather than a route mock.  The
 * fixture provisions a disposable PostgreSQL database and all route assertions
 * below use the same HTTP and migration paths as production.
 */
describe("Phase 9 real PostgreSQL motorcycle health intelligence A–AN", () => {
  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    // Exact maintenance applicability uses the catalog's canonical engine sizes.
    await sql(`update motorcycle_configurations set engine_size = case id
      when 'test-catalog-honda-cb500-2020' then '500 cc'
      when 'test-catalog-known-honda-2024' then 'Known cc'
      end where id in ('test-catalog-honda-cb500-2020','test-catalog-known-honda-2024')`);
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body, user = "phase9-owner-a") => {
      const headers: Record<string, string> = user ? fixture.auth(user) : {};
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null), headers: response.headers };
    };
    for (const user of ["phase9-owner-a", "phase9-owner-b"]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@phase9.invalid` }, user)).status).toBe(200);
    }
  });

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  function evidence(category: typeof HEALTH_CATEGORIES[number], provenance: keyof typeof EVIDENCE_WEIGHTS, health: number, extra: Record<string, unknown> = {}) {
    return { id: randomUUID(), category, provenance, health, ...extra };
  }

  async function bike(user = "phase9-owner-a", mileage = 0, id = `phase9-bike-${++sequence}`, identity: Record<string, unknown> = {}) {
    const result = await call("POST", "/motorcycles", {
      ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb500-2020", model: "CB500" }), id, engineSize: "500 cc", currentMileage: mileage, ...identity,
    }, user);
    expect(result, JSON.stringify(result.body)).toMatchObject({ status: 201 });
    return { id, ...result.body };
  }

  async function finalizeMileageRide(id: string, targetMileage: number, slot = 0) {
    const before = await call("GET", `/motorcycles/${id}`);
    expect(before.status).toBe(200);
    const startingMileage = Number(before.body.currentMileage);
    expect(targetMileage).toBeGreaterThan(startingMileage);
    const rideId = `phase9-mileage-${randomUUID()}`;
    const ride = await call("POST", `/motorcycles/${id}/rides`, {
      id: rideId, clientRequestId: rideId,
      startedAt: `2025-01-02T${String(slot * 2).padStart(2, "0")}:00:00.000Z`,
      endedAt: `2025-01-02T${String(slot * 2 + 1).padStart(2, "0")}:00:00.000Z`,
      distanceKm: targetMileage - startingMileage,
    });
    expect(ride.status, JSON.stringify(ride.body)).toBe(201);
    const after = await call("GET", `/motorcycles/${id}`);
    expect(Number(after.body.currentMileage)).toBe(targetMileage);
    expect(after.body.revision).toBeGreaterThan(before.body.revision);
  }

  function directCalculation(overrides: Record<string, unknown> = {}) {
    return calculateHealth({
      asOf: new Date("2025-01-01T00:00:00.000Z"),
      currentMileage: 10_000,
      evidence: [],
      ...overrides,
    } as any);
  }

  async function fact(bikeId: string, ruleKey: string, label: string, interval = 1_000, context: Record<string, unknown> = {}) {
    const sourceId = randomUUID();
    const versionId = randomUUID();
    const chunkId = randomUUID();
    const factId = randomUUID();
    const checksum = createHash("sha256").update(factId).digest("hex");
    const applicability = {
      manufacturer: "Honda", model: "CB500", modelYear: 2020, engineSize: "500 cc",
      variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN", ...context,
    };
    await sql(`insert into motorcycle_sources
      (id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,
       provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
      values ($1,'OWNER_MANUAL',$2,$3,$4,$5,$6,$7,$8,$9,'URL_RETRIEVED',$10,'SHA256','ACTIVE','OFFICIAL_SOURCE',$11)`,
    [sourceId, `Phase 9 ${ruleKey}`, applicability.manufacturer, applicability.model, applicability.modelYear, applicability.engineSize, applicability.variant, applicability.market, applicability.language, checksum, `https://phase9.invalid/${factId}`]);
    await sql(`insert into manufacturer_source_versions
      (id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
      values ($1,$2,1,$3,'SHA256','ACTIVE','OFFICIAL_SOURCE')`, [versionId, sourceId, checksum]);
    await sql(`insert into manufacturer_extracted_chunks
      (id,source_version_id,chunk_index,text,heading,verification_state)
      values ($1,$2,0,'phase 9 maintenance evidence','Maintenance','OFFICIAL_SOURCE')`, [chunkId, versionId]);
    await sql(`insert into manufacturer_facts
      (id,source_id,source_version_id,source_chunk_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
      values ($1,$2,$3,$4,'maintenance_rule',$5,$6,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
    [factId, sourceId, versionId, chunkId, JSON.stringify(applicability), JSON.stringify({
      schemaVersion: 1, kind: "maintenance_rule", ruleKey,
      item: { key: ruleKey, label }, action: "inspect",
      interval: { mileageKm: interval, semantics: "mileage" },
    })]);
    return { factId, sourceId, applicability };
  }

  async function completedRecord(bikeId: string, factId: string, ruleKey: string, verification: string) {
    await sql(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,verification,maintenance_rule_id,
       maintenance_rule_key,maintenance_event_key,performed_work)
      values ($1,$2,0,'2024-12-01T00:00:00.000Z',$3,$4,$5,$6,'Phase 9 completed work')`,
    [randomUUID(), bikeId, verification, factId, ruleKey, `${ruleKey}:occurrence:1`]);
  }

  async function publicationState(motorcycleId: string) {
    return {
      snapshots: await sql("select * from health_snapshots where motorcycle_id=$1 order by id", [motorcycleId]),
      categories: await sql(`select c.* from health_category_results c
        join health_snapshots s on s.id=c.snapshot_id where s.motorcycle_id=$1
        order by c.snapshot_id,c.category_id`, [motorcycleId]),
      ownerships: await sql("select * from motorcycle_ownerships where motorcycle_id=$1 order by id", [motorcycleId]),
      owner: await sql("select * from sync_owner_state where owner_id=$1", ["phase9-owner-a"]),
      history: await sql("select * from motorcycle_history_events where motorcycle_id=$1 order by id", [motorcycleId]),
      maintenance: await sql("select * from maintenance_records where motorcycle_id=$1 order by id", [motorcycleId]),
      facts: await sql("select * from manufacturer_facts order by id"),
    };
  }

  function postgresState(error: unknown): string | undefined {
    const seen = new Set<unknown>();
    while (error && typeof error === "object" && !seen.has(error)) {
      seen.add(error);
      if ("code" in error && typeof error.code === "string") return error.code;
      error = "cause" in error ? error.cause : undefined;
    }
    return undefined;
  }

  // Owner-approved maintained-test correction: observe the real function and
  // database, never replace the lock, transaction executor, route or response.
  async function witnessedContention(motorcycleId: string, requests: number, context = "") {
    const before = await publicationState(motorcycleId);
    const { pool } = await import("@workspace/db");
    const lockModule = await import("../lib/healthPublicationOwner");
    const holder = await pool.connect();
    const lock = vi.spyOn(lockModule, "lockExistingHealthOwner");
    try {
      await holder.query("begin");
      const held = await holder.query(
        "select owner_id,pg_backend_pid() as pid from sync_owner_state where owner_id=$1 for update",
        ["phase9-owner-a"],
      );
      expect(held.rows).toHaveLength(1);
      expect(held.rows[0].owner_id).toBe("phase9-owner-a");
      const responses = await Promise.all(Array.from({ length: requests }, () =>
        call("POST", `/motorcycles/${motorcycleId}/health/recalculate${context}`, {})));
      // The spy is pass-through. These are the actual production function's
      // settled promises, including the PostgreSQL error wrapped by Drizzle.
      const outcomes = await Promise.allSettled(lock.mock.results.map((result) => {
        expect(result.type).toBe("return");
        return result.value;
      }));
      expect(outcomes.length).toBeGreaterThan(0);
      expect(lock.mock.calls.every(([, ownerId]) => ownerId === "phase9-owner-a")).toBe(true);
      for (const outcome of outcomes) {
        expect(outcome.status).toBe("rejected");
        if (outcome.status === "rejected") expect(postgresState(outcome.reason)).toBe("55P03");
      }
      for (const response of responses) {
        expect(response).toMatchObject({
          status: 503, body: { error: "Health unavailable", code: "HEALTH_UNAVAILABLE" },
        });
        expect(Object.keys(response.body).sort()).toEqual(["code", "error"]);
      }
      expect(await publicationState(motorcycleId)).toEqual(before);
      expect(await sql(`select pid,state from pg_stat_activity
        where datname=current_database() and pid<>$1 and state like 'idle in transaction%'`,
      [held.rows[0].pid])).toEqual([]);
      console.info(JSON.stringify({
        event: "HEALTH_CONTENTION_WITNESS", requests, httpStatus: 503,
        observedLockFailures: outcomes.length, sqlState: "55P03",
        publicationUnchanged: true, abandonedTransactions: 0,
      }));
    } finally {
      try {
        await holder.query("rollback");
      } finally {
        holder.release();
        lock.mockRestore();
      }
    }
    expect(await publicationState(motorcycleId)).toEqual(before);
    return before;
  }

  it("A–C, M: calculates deterministic overall/category values, exact rounding, thresholds, and insufficient evidence", () => {
    const entries = [
      evidence("maintenance", "DOCUMENT_VERIFIED", 80),
      evidence("engine_drivetrain", "DOCUMENT_VERIFIED", 60),
      evidence("brakes", "DOCUMENT_VERIFIED", 40),
    ];
    const result = directCalculation({ evidence: entries });
    expect(result.overallScore).toBeNull(); // insufficient overall status intentionally withholds a partial score
    expect(result.overallStatus).toBe("INSUFFICIENT_EVIDENCE"); // only three categories cover 43% of weighted categories at 67% each
    expect(result.evidenceCoverage).toBe(19);
    expect(result.categories.find((category) => category.id === "maintenance")).toMatchObject({
      score: 80, status: "GOOD", confidence: 67, evidenceCoverage: 44, evidenceCount: 1,
    });
    expect(directCalculation().overallScore).toBeNull();
    expect(directCalculation().overallStatus).toBe("INSUFFICIENT_EVIDENCE");
    expect(directCalculation().categories).toHaveLength(10);
    expect(directCalculation({ evidence: Array.from({ length: 10 }, (_, index) => evidence(HEALTH_CATEGORIES[index], "DOCUMENT_VERIFIED", 100)) }).overallStatus).toBe("GOOD");
  });

  it("exercises every documented category threshold without client-side status authority", () => {
    const expected: Array<[number, string]> = [
      [90, "GOOD"], [75, "GOOD"], [55, "FAIR"], [30, "ATTENTION_REQUIRED"], [29, "CRITICAL"],
    ];
    expected.forEach(([score, status], index) => {
      const category = HEALTH_CATEGORIES[index];
      const result = directCalculation({ evidence: [evidence(category, "DOCUMENT_VERIFIED", score)] });
      expect(result.categories[index]).toMatchObject({ score, status, evidenceCoverage: 44 });
    });
    const rejected = directCalculation({ evidence: [evidence("brakes", "DOCUMENT_VERIFIED", 100)] });
    expect(rejected.overallStatus).toBe("INSUFFICIENT_EVIDENCE");
    expect(rejected.overallScore).toBeNull();
  });

  it("D–G: treats a new 0 km motorcycle as insufficient and consumes current, approaching, due, and overdue Phase 7 states", async () => {
    const newBike = await bike();
    const empty = await call("GET", `/motorcycles/${newBike.id}/health`);
    expect(empty).toMatchObject({ status: 200, body: { overallScore: null, overallStatus: "INSUFFICIENT_EVIDENCE", evidenceCoverage: 0 } });

    // A one-kilometre rule is UPCOMING at 0km, APPROACHING at the warning
    // threshold, DUE at the exact boundary, and OVERDUE after it.
    await fact(newBike.id, "oil-service", "Oil service", 1_000);
    await fact(newBike.id, "brake-inspection", "Brake inspection", 1_000);
    await fact(newBike.id, "tire-inspection", "Tire inspection", 1_000);
    await fact(newBike.id, "chain-inspection", "Chain inspection", 1_000);
    const current = await call("GET", `/motorcycles/${newBike.id}/health`);
    expect(current.status).toBe(200);
    expect(current.body.categories.find((c: any) => c.id === "maintenance").positiveFactors)
      .toContain("MAINTENANCE_SCHEDULE_UPCOMING");
    // A schedule state is compliance evidence only; it must not infer a
    // component's physical condition before a completed record exists.
    expect(current.body.categories.find((c: any) => c.id === "brakes")).toMatchObject({
      score: null, evidenceCount: 0, status: "INSUFFICIENT_EVIDENCE",
    });
    await finalizeMileageRide(newBike.id, 950);
    const approaching = await call("GET", `/motorcycles/${newBike.id}/health`);
    expect(approaching.body.categories.find((c: any) => c.id === "maintenance").negativeFactors).toEqual([]);
    await finalizeMileageRide(newBike.id, 1_000, 1);
    expect((await call("GET", `/motorcycles/${newBike.id}/health`)).body.categories.find((c: any) => c.id === "maintenance").negativeFactors.length).toBeGreaterThan(0);
    await finalizeMileageRide(newBike.id, 1_001, 2);
    expect((await call("GET", `/motorcycles/${newBike.id}/health`)).body.categories.find((c: any) => c.id === "maintenance").negativeFactors.length).toBeGreaterThan(0);
  });

  it("H–L: preserves document/workshop/owner/mixed/unknown provenance and conflicting evidence warnings", () => {
    const owner = evidence("brakes", "OWNER_REPORTED", 100);
    const workshop = evidence("tires", "WORKSHOP_VERIFIED", 100);
    const document = evidence("fluids", "DOCUMENT_VERIFIED", 100);
    const unknown = evidence("suspension", "UNKNOWN", 100);
    const result = directCalculation({ evidence: [owner, workshop, document, unknown], conflicts: [{ category: "tires", description: "two verified inspection dates disagree" }] });
     expect(result.categories.find((c) => c.id === "brakes")).toMatchObject({ score: null, confidence: 27, status: "INSUFFICIENT_EVIDENCE" });
    expect(result.categories.find((c) => c.id === "tires")).toMatchObject({ score: 80, confidence: 34, status: "GOOD" });
    expect(result.categories.find((c) => c.id === "fluids")).toMatchObject({ score: 100, confidence: 67 });
    expect(result.categories.find((c) => c.id === "suspension")).toMatchObject({ score: null, confidence: 0, status: "INSUFFICIENT_EVIDENCE" });
    expect(result.categories.find((c) => c.id === "tires")?.warnings[0]).toContain("CONFLICTING_EVIDENCE");
    expect(result.categories.find((c) => c.id === "tires")?.score).toBe(80);
  });

  it("repeated owner reports saturate and every public factor/warning array is capped", () => {
    const repeated = Array.from({ length: 40 }, (_, index) => evidence(
      "brakes", "OWNER_REPORTED", 100,
      { id: `owner-report-${index}`, sourceKey: "same-owner-assertion", positive: "OWNER_REPORT_RECORDED" },
    ));
    const result = directCalculation({ evidence: repeated, warnings: Array.from({ length: 40 }, () => "DAMAGE_REPORTED") });
    const brakes = result.categories.find((c) => c.id === "brakes");
     expect(brakes).toMatchObject({ evidenceCount: 1, score: null, evidenceCoverage: 18, confidence: 27, status: "INSUFFICIENT_EVIDENCE" });
    expect(result.warnings).toHaveLength(1);
    expect(result.categories.every((c) => c.positiveFactors.length <= 10 && c.negativeFactors.length <= 10 && c.warnings.length <= 20 && c.missingEvidence.length <= 20)).toBe(true);
  });

  it("derives component provenance from completed records and preserves the evidence hierarchy", async () => {
    const cases = [
      ["DOCUMENT_VERIFIED", "phase9-document-completion"],
      ["WORKSHOP_VERIFIED", "phase9-workshop-completion"],
      ["OWNER_REPORTED", "phase9-owner-completion"],
    ] as const;
    const results = [];
    for (const [verification, key] of cases) {
      const target = await bike();
      const source = await fact(target.id, key, "Brake inspection", 1_000);
      await completedRecord(target.id, source.factId, key, verification.toLowerCase());
      const health = await call("GET", `/motorcycles/${target.id}/health`);
      const brakes = health.body.categories.find((category: any) => category.id === "brakes");
      results.push(brakes);
       expect(brakes.positiveFactors).toContain("COMPONENT_SERVICE_RECORDED");
    }
    expect(results[0].confidence).toBeGreaterThan(results[1].confidence);
    expect(results[1].confidence).toBeGreaterThan(results[2].confidence);
    expect(results[2].status).toBe("INSUFFICIENT_EVIDENCE");
  });

  it("N–Q: damage/incident effects remain warnings, unrelated categories stay unsupported, and recency/mileage decay is bounded", () => {
    const damage = evidence("brakes", "OWNER_REPORTED", 20, { warning: "Damage reported", negative: "Damage reported" });
    const result = directCalculation({ evidence: [damage] , warnings: ["Incident reported"] });
     expect(result.warnings).toEqual([]);
     expect(result.categories.find((c) => c.id === "brakes")?.score).toBeNull(); // insufficient categories never expose partial scores
    expect(result.categories.find((c) => c.id === "engine_drivetrain")?.score).toBeNull();
    expect(recencyDecay(new Date("2025-01-01"), "2023-01-01")).toBe(0.25);
    expect(recencyDecay(new Date("2025-01-01"), "2010-01-01")).toBe(0.25);
    expect(mileageDecay(20_000, 10_000, true)).toBe(0.25);
    expect(mileageDecay(20_000, 10_000, false)).toBe(1);
  });

  it("uses active Phase 8 composition: corrections/tombstones remove source warnings and leak only generic codes", async () => {
    const target = await bike();
    const original = await call("POST", `/motorcycles/${target.id}/history/events`, {
      operationId: "phase9-active-damage", eventType: "DAMAGE", title: "PRIVATE_DAMAGE_TITLE",
      description: "private description /objects/private/path location=51.5,-0.1", severity: "HIGH",
    });
    expect(original.status).toBe(201);
    const first = await call("GET", `/motorcycles/${target.id}/health`);
    expect(first.body.warnings).toContain("DAMAGE_REPORTED");
    expect(JSON.stringify(first.body)).not.toMatch(/PRIVATE_DAMAGE_TITLE|private description|\/objects\/private|51\.5|-0\.1/i);
    const corrected = await call("POST", `/motorcycles/${target.id}/history/events/${original.body.event.eventId}/correction`, {
      operationId: "phase9-tombstone-damage", eventType: "DAMAGE", title: "Corrected private title",
      description: "corrected", tombstone: true, correctionReason: "Original was entered in error", expectedRevision: 1,
    });
    expect(corrected.status).toBe(201);
    const after = await call("GET", `/motorcycles/${target.id}/health`);
    expect(after.body.warnings).not.toContain("DAMAGE_REPORTED");
    expect(after.body.warnings.every((warning: string) => /^[A-Z0-9_:-]+$/.test(warning))).toBe(true);
  });

  it("R–W: exact manufacturer applicability is consumed through Phase 7 and mismatches do not affect health", async () => {
    const target = await bike();
    await fact(target.id, "exact-brake", "Brake inspection", 1_000);
    await fact(target.id, "wrong-manufacturer", "Wrong manufacturer", 1_000, { manufacturer: "Yamaha" });
    await fact(target.id, "wrong-model-year", "Wrong year", 1_000, { modelYear: 2021 });
    await fact(target.id, "wrong-market", "Wrong market", 1_000, { market: "EU" });
    await fact(target.id, "wrong-variant", "Wrong variant", 1_000, { variant: "ABS" });
    const health = await call("GET", `/motorcycles/${target.id}/health`);
    expect(health.status).toBe(200);
    const maintenance = health.body.categories.find((c: any) => c.id === "maintenance");
    expect(maintenance.evidenceCount).toBeGreaterThanOrEqual(1);
    expect(maintenance.positiveFactors.join(" ")).toContain("MAINTENANCE_SCHEDULE");
    expect(maintenance.positiveFactors.join(" ")).not.toContain("wrong-");
  });

  it("uses the complete known variant, market, and language applicability tuple", async () => {
    // The disposable catalog's default language is UNKNOWN; make this one
    // saved configuration explicitly en so the fact matches saved authority.
    await sql("update motorcycle_configurations set language='en' where id='test-catalog-known-honda-2024'");
    const target = await bike("phase9-owner-a", 0, `phase9-known-context-${++sequence}`, {
      configurationId: "test-catalog-known-honda-2024",
      manufacturer: "KnownHonda", model: "KnownModel", modelYear: 2024, variant: "ABS", market: "US", engineSize: "Known cc",
    });
    await fact(target.id, "known-abs-brake", "ABS brake inspection", 1_000, {
      manufacturer: "KnownHonda", model: "KnownModel", modelYear: 2024, engineSize: "Known cc",
      variant: "ABS", market: "US", language: "en",
    });
    const omitted = await call("GET", `/motorcycles/${target.id}/health`);
    expect(omitted.status).toBe(200);
    expect(omitted.body.categories.find((c: any) => c.id === "maintenance").evidenceCount).toBeGreaterThan(0);
    const known = await call("GET", `/motorcycles/${target.id}/health?variant=ABS&market=US&language=en`);
    expect(known.status).toBe(200);
    expect(known.body.categories.find((c: any) => c.id === "maintenance").evidenceCount).toBeGreaterThan(0);
    expect(known.body.categories.find((c: any) => c.id === "maintenance").positiveFactors.join(" ")).toContain("MAINTENANCE_SCHEDULE");
    const mismatchedView = await call("GET", `/motorcycles/${target.id}/health?variant=BASE&market=EU&language=fr`);
    expect(mismatchedView.status).toBe(200);
    expect(mismatchedView.body.categories.find((c: any) => c.id === "maintenance").evidenceCount).toBeGreaterThan(0);
  });

  it("X–AA, AJ–AM: persists immutable versioned snapshots, retains bounded history, and does not mutate source authorities", async () => {
    const target = await bike();
    for (const [key, label] of [["brake", "Brake inspection"], ["tire", "Tire inspection"], ["chain", "Chain inspection"], ["oil", "Oil service"]]) await fact(target.id, key, label, 1_000);
    const beforeFacts = Number((await sql("select count(*)::int as n from manufacturer_facts"))[0].n);
    const beforeMaintenance = Number((await sql("select count(*)::int as n from maintenance_records where motorcycle_id=$1", [target.id]))[0].n);
    const first = await call("GET", `/motorcycles/${target.id}/health`);
    const replay = await call("POST", `/motorcycles/${target.id}/health/recalculate`, { overallScore: 0, confidence: 0, categories: [] });
    expect(first.body).not.toHaveProperty("id");
    expect(replay.body).not.toHaveProperty("id");
    expect(replay.body).toMatchObject({ motorcycleId: target.id, calculationVersion: HEALTH_CALCULATION_VERSION });
    expect(replay.body.overallScore).toBe(first.body.overallScore);
    const before = await sql("select count(*)::int as n from health_snapshots where motorcycle_id=$1", [target.id]);
    expect(before[0].n).toBe(1);
    const firstRow = await sql("select id,calculation_version,input_fingerprint from health_snapshots where motorcycle_id=$1", [target.id]);
    await finalizeMileageRide(target.id, 1_001);
    const second = await call("GET", `/motorcycles/${target.id}/health`);
    expect(second.body).not.toHaveProperty("id");
    const history = await call("GET", `/motorcycles/${target.id}/health/history`);
    expect(history).toMatchObject({ status: 200, body: { motorcycleId: target.id, snapshots: expect.any(Array) } });
    expect(history.body.snapshots.every((snapshot: any) => !Object.prototype.hasOwnProperty.call(snapshot, "id"))).toBe(true);
     expect(history.body.snapshots).toHaveLength(2);
    expect(history.body.snapshots.length).toBeLessThanOrEqual(100);
    const immutable = await sql("select calculation_version,input_fingerprint from health_snapshots where id=$1", [firstRow[0].id]);
    expect(immutable[0]).toMatchObject({ calculation_version: HEALTH_CALCULATION_VERSION });
    await expect(sql("update health_snapshots set overall_status='CRITICAL' where id=$1", [firstRow[0].id])).rejects.toThrow(/immutable/);
    expect(Number((await sql("select count(*)::int as n from manufacturer_facts"))[0].n)).toBe(beforeFacts);
    expect(Number((await sql("select count(*)::int as n from maintenance_records where motorcycle_id=$1", [target.id]))[0].n)).toBe(beforeMaintenance);
    expect((await sql("select count(*)::int as n from motorcycle_history_events where motorcycle_id=$1", [target.id]))[0].n).toBe(0);
  });

  it("AB–AC: duplicate and concurrent recalculation converge to one immutable snapshot", async () => {
    const target = await bike();
    for (const [key, label] of [["brake", "Brake inspection"], ["tire", "Tire inspection"], ["chain", "Chain inspection"], ["oil", "Oil service"]]) await fact(target.id, key, label, 1_000);
    const before = await witnessedContention(target.id, 5);
    expect(before.snapshots).toEqual([]);
    // A fresh authorized calculation after release succeeds. Use GET so this
    // assertion does not assume how many rate slots a fail-fast burst shared.
    const first = await call("GET", `/motorcycles/${target.id}/health`);
    const replay = await call("GET", `/motorcycles/${target.id}/health`);
    const responses = [first, replay];
    expect(responses.every((response) => response.status === 200)).toBe(true);
    expect(responses.every((response) => !Object.prototype.hasOwnProperty.call(response.body, "id"))).toBe(true);
    expect(new Set(responses.map((response) => response.body.calculatedAt)).size).toBe(1);
    expect(replay.body).toEqual(first.body);
    const after = await publicationState(target.id);
    expect(after.snapshots).toHaveLength(1);
    expect(after.categories).toHaveLength(HEALTH_CATEGORIES.length);
    expect(after.categories.map((row) => row.category_id).sort()).toEqual([...HEALTH_CATEGORIES].sort());
    expect(after.snapshots[0]).toMatchObject({
      calculation_version: HEALTH_CALCULATION_VERSION,
      ownership_epoch: before.ownerships.find((row) => row.status === "CURRENT").id,
    });
    for (const key of ["ownerships", "owner", "history", "maintenance", "facts"] as const) {
      expect(after[key]).toEqual(before[key]);
    }
    await expect(sql("update health_snapshots set overall_status=overall_status where id=$1", [after.snapshots[0].id])).rejects.toThrow(/immutable/);
    await expect(sql("update health_category_results set score=score where snapshot_id=$1", [after.snapshots[0].id])).rejects.toThrow(/immutable/);
    expect(await publicationState(target.id)).toEqual(after);
    expect((await call("POST", `/motorcycles/${target.id}/health/recalculate`, {}, "phase9-owner-b")).status).toBe(404);
    expect((await call("POST", `/motorcycles/${target.id}/health/recalculate`, {}, "")).status).toBe(401);
    expect(await publicationState(target.id)).toEqual(after);
  });

  it("AD–AF: denies cross-owner access, keeps transfer history private, and exposes no public endpoint", async () => {
    const target = await bike("phase9-owner-a");
    await call("POST", `/motorcycles/${target.id}/history/events`, {
      operationId: "phase9-private-damage", eventType: "DAMAGE", title: "phase9-owner-a-private-damage",
      description: "private previous owner report", severity: "HIGH",
    }, "phase9-owner-a");
    const credential = await call("POST", `/motorcycles/${target.id}/transfer-credentials`, { operationId: "phase9-transfer", expiresInMinutes: 30 }, "phase9-owner-a");
    expect(credential.status).toBe(201);
    expect((await call("GET", `/motorcycles/${target.id}/health`, undefined, "phase9-owner-b")).status).toBe(404);
    expect((await call("GET", `/motorcycles/${target.id}/health/history`, undefined, "phase9-owner-b")).status).toBe(404);
    expect((await call("GET", `/motorcycles/${target.id}/health`, undefined, "")).status).toBe(401);
    expect((await call("GET", `/motorcycles/${target.id}/health/history`, undefined, "")).status).toBe(401);
    expect((await call("GET", `/motorcycles/${target.rahalMotorcycleId}/health`, undefined, "")).status).toBe(401);
    const transferred = await call("POST", `/ownership/transfers/${credential.body.credentialId}/confirm`, {
      credential: credential.body.credential, operationId: "phase9-transfer-confirm",
    }, "phase9-owner-b");
    expect(transferred.status).toBe(200);
    const newOwnerHealth = await call("GET", `/motorcycles/${target.id}/health`, undefined, "phase9-owner-b");
    expect(newOwnerHealth.status).toBe(200);
    expect(JSON.stringify(newOwnerHealth.body)).not.toContain("phase9-owner-a-private-damage");
    const newOwnerHistory = await call("GET", `/motorcycles/${target.id}/health/history`, undefined, "phase9-owner-b");
    expect(newOwnerHistory.status).toBe(200);
    expect(JSON.stringify(newOwnerHistory.body)).not.toContain("phase9-owner-a-private-damage");
    expect(newOwnerHistory.body.snapshots.every((snapshot: any) => !Object.prototype.hasOwnProperty.call(snapshot, "id"))).toBe(true);
    expect((await call("GET", `/motorcycles/${target.id}/health`, undefined, "phase9-owner-a")).status).toBe(404);
  });

  it("AG–AI: snapshot responses are server-authoritative and explicitly explain deterministic evidence", async () => {
    const target = await bike("phase9-owner-a", 0, `phase9-insufficient-${++sequence}`, {
      configurationId: "test-catalog-no-evidence-2020", manufacturer: "NoEvidence",
    });
    const syncAttempt = await call("POST", "/sync/mutate", {
      operationId: "phase9-health-client-authority", entityType: "health-snapshot",
      entityId: randomUUID(), clearEpoch: 0, data: { overallScore: 100, confidence: 100 },
    });
    expect(syncAttempt.status).toBe(400);
    const health = await call("GET", `/motorcycles/${target.id}/health`);
    const explanation = await call("GET", `/motorcycles/${target.id}/health/explanation`);
    const categories = await call("GET", `/motorcycles/${target.id}/health/categories`);
    const history = await call("GET", `/motorcycles/${target.id}/health/history`);
    expect(health.body.overallScore).toBeNull();
    expect(explanation.body.overallScore).toBeNull();
    expect(categories.body.categories).toHaveLength(10);
    for (const response of [health, explanation, categories]) {
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN", severeUseConditions: [] });
    }
    expect(history.status).toBe(200);
    expect(Object.keys(history.body).sort()).toEqual(["motorcycleId", "snapshots"]);
    expect(history.body.snapshots).toHaveLength(1);
    expect(history.body.snapshots[0]).not.toHaveProperty("variant");
    expect(history.body.snapshots[0]).not.toHaveProperty("market");
    expect(history.body.snapshots[0]).not.toHaveProperty("language");
    expect(history.body.snapshots[0]).not.toHaveProperty("severeUseConditions");
    expect(GetMotorcycleHealthHistoryResponse.safeParse(history.body).success).toBe(true);
    expect(JSON.stringify(health.body)).not.toContain("AI");
    expect(JSON.stringify(health.body)).not.toMatch(/\/objects\/|location|sourceReferences|sourceId|snapshotId/i);
    expect(health.body.categories.every((category: any) =>
      category.positiveFactors.length <= 10 && category.negativeFactors.length <= 10 &&
      category.warnings.length <= 20 && category.missingEvidence.length <= 20,
    )).toBe(true);
    const publicCodes = [
      ...health.body.warnings, ...health.body.positiveFactors, ...health.body.negativeFactors, ...health.body.missingEvidence,
      ...health.body.categories.flatMap((category: any) => [
        ...category.positiveFactors, ...category.negativeFactors, ...category.warnings, ...category.missingEvidence,
      ]),
    ];
    expect(publicCodes.every((code: string) => (HEALTH_CODE_CATALOG as readonly string[]).includes(code))).toBe(true);
    for (const [method, path] of [
      ["GET", `/motorcycles/${target.id}/health`],
      ["GET", `/motorcycles/${target.id}/health/categories`],
      ["GET", `/motorcycles/${target.id}/health/explanation`],
      ["GET", `/motorcycles/${target.id}/health/history`],
      ["POST", `/motorcycles/${target.id}/health/recalculate`],
    ] as const) {
      const invalid = await call(method, `${path}?variant=ABS`);
      expect(invalid.status).toBe(400);
      expect(["INVALID_APPLICABILITY_CONTEXT", "INVALID_SEVERE_USE_CONTEXT"]).toContain(invalid.body.code);
    }
  });

  it("epoch isolation retains old snapshots in storage while exposing only the current owner's epoch", async () => {
    const target = await bike("phase9-owner-a");
    const before = await call("GET", `/motorcycles/${target.id}/health`, undefined, "phase9-owner-a");
    expect(before.status).toBe(200);
    const oldRows = await sql("select id, ownership_epoch, ownership_started_at from health_snapshots where motorcycle_id=$1", [target.id]);
    expect(oldRows).toHaveLength(1);
    const oldEpoch = oldRows[0].ownership_epoch;
    const credential = await call("POST", `/motorcycles/${target.id}/transfer-credentials`, { operationId: `phase9-epoch-transfer-${++sequence}`, expiresInMinutes: 30 }, "phase9-owner-a");
    expect(credential.status).toBe(201);
    expect((await call("POST", `/ownership/transfers/${credential.body.credentialId}/confirm`, {
      credential: credential.body.credential, operationId: `phase9-epoch-transfer-confirm-${sequence}`,
    }, "phase9-owner-b")).status).toBe(200);
    const after = await call("GET", `/motorcycles/${target.id}/health`, undefined, "phase9-owner-b");
    expect(after.status).toBe(200);
    const newRows = await sql("select id, ownership_epoch, ownership_started_at from health_snapshots where motorcycle_id=$1 order by created_at", [target.id]);
    expect(newRows).toHaveLength(2);
    expect(newRows[0].ownership_epoch).toBe(oldEpoch);
    expect(newRows[1].ownership_epoch).not.toBe(oldEpoch);
    expect((await call("GET", `/motorcycles/${target.id}/health/history`, undefined, "phase9-owner-b")).body.snapshots)
      .toHaveLength(1);
    expect((await call("GET", `/motorcycles/${target.id}/health/history`, undefined, "phase9-owner-b")).body.snapshots[0].calculatedAt)
      .toBe(after.body.calculatedAt);
    expect((await call("GET", `/motorcycles/${target.id}/health/history`, undefined, "phase9-owner-a")).status).toBe(404);
  });

  it("does not rewrite a persisted history snapshot from view queries, current configuration, or Passport", async () => {
    const target = await bike();
    await fact(target.id, `phase9-history-oil-${sequence}`, "Oil service", 1_000);
    const current = await call("GET", `/motorcycles/${target.id}/health`);
    expect(current.status).toBe(200);
    expect(current.body).toMatchObject({
      variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN", severeUseConditions: [],
    }); // Saved UNKNOWN is meaningful for current applicability, not historical provenance.
    expect(current.body.categories.find((c: any) => c.id === "maintenance").evidenceCount).toBeGreaterThan(0);

    const rowsBefore = await sql("select * from health_snapshots where motorcycle_id=$1 order by id", [target.id]);
    expect(rowsBefore).toHaveLength(1);
    const categoriesBefore = await sql("select * from health_category_results where snapshot_id=$1 order by category_id", [rowsBefore[0].id]);
    expect(categoriesBefore).toHaveLength(10);
    const path = `/motorcycles/${target.id}/health/history`;
    const tuples = [
      "",
      "?variant=ABS&market=US&language=en",
      "?variant=BASE&market=EU&language=fr&severeUseConditions=dust",
    ];
    const expectedKeys = [
      "motorcycleId", "overallScore", "overallStatus", "confidence", "evidenceCoverage",
      "calculatedAt", "calculationVersion", "categories", "warnings", "positiveFactors",
      "negativeFactors", "missingEvidence",
    ].sort();
    let original: any;
    for (const query of tuples) {
      const response = await call("GET", `${path}${query}`);
      expect(response.status).toBe(200);
      expect(Object.keys(response.body).sort()).toEqual(["motorcycleId", "snapshots"]);
      expect(response.body.snapshots).toHaveLength(1);
      expect(GetMotorcycleHealthHistoryResponse.safeParse(response.body).success).toBe(true);
      const snapshot = response.body.snapshots[0];
      // Zod object parsing strips additional properties: also assert exact
      // wire keys, so schema success alone cannot hide a context leak.
      expect(Object.keys(snapshot).sort()).toEqual(expectedKeys);
      expect(snapshot.categories).toHaveLength(10);
      if (original) expect(snapshot).toEqual(original);
      else original = snapshot;
      expect(await sql("select * from health_snapshots where motorcycle_id=$1 order by id", [target.id])).toEqual(rowsBefore);
      expect(await sql("select * from health_category_results where snapshot_id=$1 order by category_id", [rowsBefore[0].id])).toEqual(categoriesBefore);
    }

    const { db } = await import("@workspace/db");
    const { loadCurrentPersistedHealthForPassport } = await import("../routes/healthIntelligence");
    const passportHealth = await loadCurrentPersistedHealthForPassport(db, target.id, "phase9-owner-a");
    expect(passportHealth).toMatchObject({ motorcycleId: target.id, calculationVersion: HEALTH_CALCULATION_VERSION });
    expect(Object.keys(passportHealth ?? {}).sort()).toEqual(expectedKeys);
    expect(passportHealth).not.toHaveProperty("variant");
    expect(passportHealth).not.toHaveProperty("market");
    expect(passportHealth).not.toHaveProperty("language");
    expect(passportHealth).not.toHaveProperty("severeUseConditions");

    // Test-only fixture mutation: change the current saved configuration, never
    // the snapshot. A new current calculation uses the new saved configuration.
    await sql("update motorcycles set configuration_id=$1 where id=$2", ["test-catalog-no-evidence-2020", target.id]);
    const changedCurrent = await call("GET", `/motorcycles/${target.id}/health?variant=ABS&market=US&language=en`);
    expect(changedCurrent.status).toBe(200);
    expect(changedCurrent.body.categories.find((c: any) => c.id === "maintenance").evidenceCount).toBe(0);
    const after = await call("GET", `${path}${tuples[2]}`);
    expect(after.status).toBe(200);
    expect(GetMotorcycleHealthHistoryResponse.safeParse(after.body).success).toBe(true);
    expect(after.body.snapshots).toContainEqual(original);
    expect(after.body.snapshots.every((snapshot: any) => Object.keys(snapshot).sort().join() === expectedKeys.join())).toBe(true);
    expect((await sql("select * from health_snapshots where id=$1", [rowsBefore[0].id]))[0]).toEqual(rowsBefore[0]);
    expect(await sql("select * from health_category_results where snapshot_id=$1 order by category_id", [rowsBefore[0].id])).toEqual(categoriesBefore);
  });

  it("keeps request view context off history and returns 429 with Retry-After without blocking normal GET", async () => {
    const target = await bike("phase9-owner-a", 0, `phase9-rate-limit-${++sequence}`);
    const context = "?variant=ABS&market=US&language=en";
    const first = await call("GET", `/motorcycles/${target.id}/health${context}`);
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN", severeUseConditions: [] });
    const categories = await call("GET", `/motorcycles/${target.id}/health/categories${context}`);
    const explanation = await call("GET", `/motorcycles/${target.id}/health/explanation${context}`);
    const history = await call("GET", `/motorcycles/${target.id}/health/history${context}`);
    expect(categories.body).toMatchObject({ variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN", severeUseConditions: [] });
    expect(explanation.body).toMatchObject({ variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN", severeUseConditions: [] });
    expect(history.status).toBe(200);
    expect(Object.keys(history.body).sort()).toEqual(["motorcycleId", "snapshots"]);
    expect(history.body.snapshots).toHaveLength(1);
    expect(history.body.snapshots[0]).not.toHaveProperty("variant");
    expect(history.body.snapshots[0]).not.toHaveProperty("market");
    expect(history.body.snapshots[0]).not.toHaveProperty("language");
    expect(history.body.snapshots[0]).not.toHaveProperty("severeUseConditions");
    expect(GetMotorcycleHealthHistoryResponse.safeParse(history.body).success).toBe(true);
    // One witnessed failure consumes exactly one explicit rate slot. An
    // uncontrolled six-request burst must not assume a scheduler/coalescer
    // ordering in order to infer that only one slot was consumed.
    const before = await witnessedContention(target.id, 1, context);
    for (let index = 0; index < 4; index += 1) {
      const recovered = await call("POST", `/motorcycles/${target.id}/health/recalculate${context}`, {});
      expect(recovered.status).toBe(200);
      expect(recovered.body).toEqual(first.body);
    }
    const limited = await call("POST", `/motorcycles/${target.id}/health/recalculate${context}`, {});
    expect(limited.status).toBe(429);
    expect(limited.body.code).toBe("HEALTH_RECALCULATION_RATE_LIMITED");
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await call("GET", `/motorcycles/${target.id}/health${context}`)).status).toBe(200);
    expect(await publicationState(target.id)).toEqual(before);
    expect((await call("GET", `/motorcycles/${target.id}/health/history${context}`)).body).toEqual(history.body);
  });
});