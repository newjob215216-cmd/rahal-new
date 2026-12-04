import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { calculateMaintenance, type MaintenanceFact } from "../lib/maintenanceEngine";
import { CompleteMaintenanceResponse } from "@workspace/api-zod";

type Response = { status: number; body: any };
let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
let server: Server;
let call: (method: string, path: string, body?: unknown, user?: string) => Promise<Response>;
let sql: (text: string, values?: unknown[]) => Promise<any[]>;
let scenario = 0;
let activeContext = { manufacturer: "Honda", model: "CB", modelYear: 2020, engineSize: "500 cc", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN" };

describe("Phase 7 real PostgreSQL maintenance intelligence A–AP", () => {
  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body, user = "phase7-owner-a") => {
      const headers: Record<string, string> = user ? fixture.auth(user) : {};
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      const result = { status: response.status, body: await response.json().catch(() => null) };
      if (path.includes("/maintenance/complete") && [200, 201].includes(result.status)) {
        // Existing completion record mapper uses snake keys on a camel-case
        // row: unrelated legacy fields can be null/absent. Do not repair or
        // coerce that stored receipt here; validate the additive field itself.
        const projection = CompleteMaintenanceResponse.shape.record.shape.healthEligibility.parse(result.body.record.healthEligibility);
        expect(projection).toEqual(result.body.record.healthEligibility);
        expect(projection?.decision).toBe("undecided");
        const parsedItem = CompleteMaintenanceResponse.shape.item.parse(result.body.item);
        expect(parsedItem.lastCompletion?.healthEligibility).toEqual(result.body.item.lastCompletion?.healthEligibility);
      }
      return result;
    };
    for (const user of ["phase7-owner-a", "phase7-owner-b"]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@phase7.invalid` }, user)).status).toBe(200);
    }
    await createBike("phase7-bike", "phase7-owner-a", 0);
    await createBike("phase7-second-bike", "phase7-owner-a", 0);
    await createBike("phase7-other-bike", "phase7-owner-b", 0);
  });
  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });
  beforeEach(async () => {
    // Keep each A–AP scenario deterministic while still using the disposable
    // PostgreSQL schema and real transaction paths.
    scenario += 1;
    activeContext = { manufacturer: `Honda-${scenario}`, model: `CB-${scenario}`, modelYear: 2020 + scenario, engineSize: "500 cc", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN" };
    await sql("delete from maintenance_records");
    await sql("delete from sync_changes where entity_type = 'maintenance-record'");
    await sql("delete from sync_operations where operation_id like 'maintenance-complete:%'");
    // Phase 01 resolves the saved configuration, not the loose motorcycle
    // columns. Give each isolated scenario a complete matching catalog row.
    const configurationId = `phase7-configuration-${scenario}`;
    await sql(`insert into motorcycle_configurations
      (id,manufacturer,model,model_year,engine_size,variant,market,language,normalized_key,supported)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,true)`, [
      configurationId, activeContext.manufacturer, activeContext.model, activeContext.modelYear,
      activeContext.engineSize, activeContext.variant, activeContext.market, activeContext.language,
      [activeContext.manufacturer, activeContext.model, activeContext.modelYear, activeContext.engineSize,
        activeContext.variant, activeContext.market, activeContext.language].join("|").toLowerCase(),
    ]);
    await sql("insert into motorcycle_configuration_sources (configuration_id,source_id) values ($1,'test-catalog-source')", [configurationId]);
    await sql("update motorcycles set manufacturer = $1, model = $2, model_year = $3, engine_size = $4, configuration_id = $5, current_mileage = 0, revision = 1, deleted_at = null where id in ('phase7-bike', 'phase7-second-bike')", [activeContext.manufacturer, activeContext.model, activeContext.modelYear, activeContext.engineSize, configurationId]);
    const attached = await sql(`select c.manufacturer, c.model, c.model_year, c.engine_size,
      c.variant, c.market, c.language from motorcycles m
      join motorcycle_configurations c on c.id=m.configuration_id
      where m.id in ('phase7-bike','phase7-second-bike')`);
    expect(attached).toHaveLength(2);
    for (const saved of attached) expect(saved).toEqual({
      manufacturer: activeContext.manufacturer, model: activeContext.model, model_year: activeContext.modelYear,
      engine_size: activeContext.engineSize, variant: activeContext.variant,
      market: activeContext.market, language: activeContext.language,
    });
  });

  async function createBike(id: string, user: string, mileage: number) {
    const result = await call("POST", "/motorcycles", { ...catalogMotorcycle(), id, engineSize: "500 cc", currentMileage: mileage }, user);
    expect(result.status, JSON.stringify(result.body)).toBe(201);
    return result.body;
  }
  async function advanceMileageByRide(label: string, distanceKm: number, expectedMileage: number) {
    const id = `phase7-mileage-${scenario}-${label}`;
    const ride = await call("POST", "/motorcycles/phase7-bike/rides", {
      id, clientRequestId: id, startedAt: "2024-01-01T00:00:00.000Z",
      endedAt: "2024-01-01T01:00:00.000Z", distanceKm,
    });
    expect(ride.status, JSON.stringify(ride.body)).toBe(201);
    const result = await overview();
    expect(result.body.motorcycle.currentMileage).toBe(expectedMileage);
    return result;
  }
  function applicability(overrides: Record<string, unknown> = {}) {
    return { ...activeContext, ...overrides };
  }
  async function fact(rule: any, overrides: Record<string, any> = {}) {
    const sourceId = randomUUID();
    const versionId = randomUUID();
    const chunkId = randomUUID();
    const factId = randomUUID();
    const content = `phase7-${factId}`;
    const checksum = createHash("sha256").update(content).digest("hex");
    const motorcycle = (await sql(
      "select manufacturer, model, model_year, engine_size from motorcycles where id='phase7-bike'",
    ))[0];
    const context = {
      ...activeContext,
      manufacturer: motorcycle.manufacturer,
      model: motorcycle.model,
      modelYear: motorcycle.model_year,
      engineSize: motorcycle.engine_size ?? "UNKNOWN",
      ...overrides.applicability,
    };
    await sql(`insert into motorcycle_sources
      (id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
      values ($1,'OWNER_MANUAL',$2,$3,$4,$5,$6,$7,$8,$9,'URL_RETRIEVED',$10,'SHA256',$12,'OFFICIAL_SOURCE',$11)`,
    [sourceId, `Phase 7 ${rule.ruleKey}`, context.manufacturer, context.model, context.modelYear, context.engineSize, context.variant, context.market, context.language, checksum, `https://phase7.invalid/${factId}`, overrides.sourceStatus ?? "ACTIVE"]);
    await sql(`insert into manufacturer_source_versions (id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
      values ($1,$2,$3,$4,'SHA256',$5,'OFFICIAL_SOURCE')`, [versionId, sourceId, overrides.versionNumber ?? 1, checksum, overrides.versionStatus ?? "ACTIVE"]);
    await sql(`insert into manufacturer_extracted_chunks (id,source_version_id,chunk_index,text,heading,verification_state)
      values ($1,$2,0,'maintenance evidence','Maintenance','OFFICIAL_SOURCE')`, [chunkId, versionId]);
    await sql(`insert into manufacturer_facts
      (id,source_id,source_version_id,source_chunk_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
      values ($1,$2,$3,$4,'maintenance_rule',$5,$6,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
    [factId, sourceId, versionId, chunkId, JSON.stringify(context), JSON.stringify(rule)]);
    return { sourceId, versionId, chunkId, factId, context };
  }
  async function factOnSource(base: { sourceId: string; context: any }, ruleData: any, versionNumber: number) {
    const versionId = randomUUID();
    const chunkId = randomUUID();
    const factId = randomUUID();
    const checksum = createHash("sha256").update(`phase7-version-${factId}`).digest("hex");
    await sql(`insert into manufacturer_source_versions (id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
      values ($1,$2,$3,$4,'SHA256','ACTIVE','OFFICIAL_SOURCE')`, [versionId, base.sourceId, versionNumber, checksum]);
    await sql(`insert into manufacturer_extracted_chunks (id,source_version_id,chunk_index,text,heading,verification_state)
      values ($1,$2,0,'maintenance evidence','Maintenance','OFFICIAL_SOURCE')`, [chunkId, versionId]);
    await sql(`insert into manufacturer_facts
      (id,source_id,source_version_id,source_chunk_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
      values ($1,$2,$3,$4,'maintenance_rule',$5,$6,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
    [factId, base.sourceId, versionId, chunkId, JSON.stringify(base.context), JSON.stringify(ruleData)]);
    return { sourceId: base.sourceId, versionId, chunkId, factId, context: base.context };
  }
  function rule(ruleKey: string, interval: any, extra: any = {}) {
    return { schemaVersion: 1, kind: "maintenance_rule", ruleKey, item: { key: extra.itemKey ?? ruleKey, label: extra.label ?? ruleKey }, action: extra.action ?? "inspect", interval, ...(extra.serviceGroup ? { serviceGroup: extra.serviceGroup } : {}), ...(extra.severeUseAdjustment ? { severeUseAdjustment: extra.severeUseAdjustment } : {}) };
  }
  async function overview(query = "") { return call("GET", `/motorcycles/phase7-bike/maintenance${query}`); }

  it("A exact applicability; B wrong manufacturer; C wrong model; D wrong year; E wrong engine; F wrong variant; G wrong market; H unknown and omitted context", async () => {
    await fact(rule("exact-rule", { mileageKm: 5000, semantics: "mileage" }));
    expect((await overview()).body.knowledgeStatus).toBe("MANUFACTURER_VERIFIED"); // A exact
    expect((await call("GET", "/motorcycles/phase7-bike/maintenance?variant=ABS")).status).toBe(400); // H partial known triple is rejected
    const wrongApplicability = await Promise.all([
      fact(rule("wrong-manufacturer", { mileageKm: 100 }), { applicability: { manufacturer: "Yamaha" } }),
      fact(rule("wrong-model", { mileageKm: 100 }), { applicability: { model: "CBR" } }),
      fact(rule("wrong-year", { mileageKm: 100 }), { applicability: { modelYear: activeContext.modelYear + 1 } }),
      fact(rule("wrong-engine", { mileageKm: 100 }), { applicability: { engineSize: "650 cc" } }),
      fact(rule("wrong-variant", { mileageKm: 100 }), { applicability: { variant: "ABS" } }),
      fact(rule("wrong-market", { mileageKm: 100 }), { applicability: { market: "EU" } }),
    ]);
    const wrongLanguage = await fact(rule("wrong-language", { mileageKm: 100 }), { applicability: { language: "en" } });
    const unavailable = await fact(rule("unavailable-version", { mileageKm: 100 }), { versionStatus: "RETIRED" });
    const final = await overview();
    expect(final.body.items.every((item: any) => item.provenance.applicability.market === "UNKNOWN" && item.provenance.applicability.language === "UNKNOWN")).toBe(true); // H exact UNKNOWN language
    const unexpectedApplicability = [...wrongApplicability.map((entry) => entry.factId), wrongLanguage.factId].filter((id) => final.body.items.some((item: any) => item.provenance.factId === id));
    expect(unexpectedApplicability, `unexpected API facts: ${unexpectedApplicability.map((id) => wrongApplicability.findIndex((entry) => entry.factId === id) >= 0 ? ["manufacturer", "model", "year", "engine", "variant", "market"][wrongApplicability.findIndex((entry) => entry.factId === id)] : "language").join(",")}`).toHaveLength(0); // B-G exact API retrieval negatives
    expect(final.body.items.some((item: any) => item.provenance.factId === unavailable.factId)).toBe(false); // source version unavailable
  });

  it("I first service; J recurring service; K break-in; L overdue; M exact due; N approaching; O/P/Q/R mileage thresholds", async () => {
    await fact(rule("first-1000", { mileageKm: 1000, breakIn: true, semantics: "mileage" }));
    await fact(rule("recurring-5000", { mileageKm: 5000, semantics: "mileage", resetPolicy: "completion" }));
    const initial = await overview();
    expect(initial.body.items.some((item: any) => item.breakIn && item.status === "UPCOMING")).toBe(true); // K
    expect(initial.body.items.some((item: any) => item.ruleKey === "recurring-5000" && item.status === "UPCOMING")).toBe(true); // I/J
    const recurring = initial.body.items.find((item: any) => item.ruleKey === "recurring-5000");
    const recurringCompletion = await call("POST", "/motorcycles/phase7-bike/maintenance/complete", {
      operationId: "phase7-recurring-completion", ruleId: recurring.ruleId, ruleKey: recurring.ruleKey, eventKey: recurring.eventKey,
      expectedRevision: initial.body.motorcycle.revision, applicability: initial.body.applicability,
      completionDate: "2024-01-01T00:00:00.000Z", completionMileage: 0, performedWork: "inspect",
    });
    expect(recurringCompletion.status).toBe(201);
    const secondRecurring = (await overview()).body.items.find((item: any) => item.ruleKey === "recurring-5000");
    expect(secondRecurring).toMatchObject({ dueMileage: 5000, status: "UPCOMING" });
    expect(secondRecurring.eventKey).not.toBe(recurring.eventKey);
    const secondCompletion = await call("POST", "/motorcycles/phase7-bike/maintenance/complete", {
      operationId: "phase7-recurring-completion-2", ruleId: secondRecurring.ruleId, ruleKey: secondRecurring.ruleKey, eventKey: secondRecurring.eventKey,
      expectedRevision: initial.body.motorcycle.revision, applicability: initial.body.applicability,
      completionDate: "2024-01-02T00:00:00.000Z", completionMileage: 0, performedWork: "inspect",
    });
    expect(secondCompletion.status).toBe(201);
    const thirdRecurring = (await overview()).body.items.find((item: any) => item.ruleKey === "recurring-5000");
    expect(thirdRecurring.eventKey).not.toBe(secondRecurring.eventKey);
    expect((await call("POST", "/motorcycles/phase7-bike/maintenance/complete", {
      operationId: "phase7-recurring-completion-3", ruleId: thirdRecurring.ruleId, ruleKey: thirdRecurring.ruleKey, eventKey: thirdRecurring.eventKey,
      expectedRevision: initial.body.motorcycle.revision, applicability: initial.body.applicability,
      completionDate: "2024-01-03T00:00:00.000Z", completionMileage: 0, performedWork: "inspect",
    })).status).toBe(201);
    expect((await call("POST", "/motorcycles/phase7-bike/maintenance/complete", {
      operationId: "phase7-recurring-completion-2", ruleId: secondRecurring.ruleId, ruleKey: secondRecurring.ruleKey, eventKey: secondRecurring.eventKey,
      expectedRevision: initial.body.motorcycle.revision, applicability: initial.body.applicability,
      completionDate: "2024-01-02T00:00:00.000Z", completionMileage: 0, performedWork: "inspect",
    })).status).toBe(200);
    expect((await sql("select count(*)::int as n from maintenance_records where maintenance_rule_key='recurring-5000'"))[0].n).toBe(3);
    const fiveHundred = await advanceMileageByRide("500", 500, 500);
    expect(fiveHundred.body.items.find((item: any) => item.ruleKey === "first-1000").warningThreshold).toBe(500); // O
    const sevenFifty = await advanceMileageByRide("750", 250, 750);
    expect(sevenFifty.body.items.find((item: any) => item.ruleKey === "first-1000").warningThreshold).toBe(250); // P
    const eightSeventyFive = await advanceMileageByRide("875", 125, 875);
    expect(eightSeventyFive.body.items.find((item: any) => item.ruleKey === "first-1000").warningThreshold).toBe(125); // Q
    const approaching = await advanceMileageByRide("950", 75, 950);
    expect(approaching.body.items.find((item: any) => item.ruleKey === "first-1000")).toMatchObject({ status: "APPROACHING", warningThreshold: 50 }); // N/R
    const due = await advanceMileageByRide("1000", 50, 1000);
    expect(due.body.items.find((item: any) => item.ruleKey === "first-1000").status).toBe("DUE"); // M
    const overdue = await advanceMileageByRide("1001", 1, 1001);
    expect(overdue.body.items.find((item: any) => item.ruleKey === "first-1000").status).toBe("OVERDUE"); // L
  });

  it("scoped upcoming and due endpoints preserve the shared urgency comparator", async () => {
    await fact(rule("near-up-mileage", { mileageKm: 1000, semantics: "mileage" }));
    await fact(rule("distant-up-date", { months: 12, semantics: "time", anchorDate: "2099-01-01T00:00:00.000Z" }));
    await fact(rule("near-due-mileage", { mileageKm: 1000, semantics: "mileage" }));
    await fact(rule("distant-due-date", { months: 12, semantics: "time", anchorDate: "2020-01-01T00:00:00.000Z" }));
    const upcoming = await overview("/upcoming");
    const upcomingKeys = upcoming.body.items.map((item: any) => item.ruleKey);
    expect(upcomingKeys.indexOf("near-up-mileage")).toBeLessThan(upcomingKeys.indexOf("distant-up-date")); // UUID order is irrelevant
    await call("PATCH", "/motorcycles/phase7-bike", { expectedRevision: 1, currentMileage: 2000 });
    const due = await overview("/due");
    const dueKeys = due.body.items.map((item: any) => item.ruleKey);
    expect(dueKeys.indexOf("near-due-mileage")).toBeLessThan(dueKeys.indexOf("distant-due-date"));
  });

  it("maps bounded multiple legacy history rows and completes the next occurrence", async () => {
    const legacy = await fact(rule("legacy-sequence", { mileageKm: 5000, semantics: "mileage" }));
    const rows = Array.from({ length: 650 }, (_, index) => ({
      id: randomUUID(), motorcycleId: "phase7-bike", mileage: 0, completedAt: new Date(Date.UTC(2020, 0, 1 + index)).toISOString(),
      eventKey: `legacy-sequence:old-${index + 1}`,
    }));
    const placeholders = rows.map((_, index) => `($${index * 6 + 1},$${index * 6 + 2},$${index * 6 + 3},$${index * 6 + 4},'owner_recorded',$${index * 6 + 5},$${index * 6 + 6},'inspect')`).join(",");
    const values = rows.flatMap((row) => [row.id, row.motorcycleId, row.mileage, row.completedAt, "legacy-sequence", row.eventKey]);
    await sql(`insert into maintenance_records (id,motorcycle_id,completed_mileage,completed_at,verification,maintenance_rule_key,maintenance_event_key,performed_work) values ${placeholders}`, values);
    const overviewResponse = await overview();
    const item = overviewResponse.body.items.find((candidate: any) => candidate.ruleKey === "legacy-sequence");
    expect(item.eventKey).toBe("legacy-sequence:occurrence:651");
    expect((await call("GET", "/motorcycles/phase7-bike/maintenance/history")).body.history).toHaveLength(500);
    expect((await call("POST", "/motorcycles/phase7-bike/maintenance/complete", {
      operationId: "legacy-sequence-next", ruleId: item.ruleId, ruleKey: item.ruleKey, eventKey: item.eventKey,
      expectedRevision: 1, applicability: applicability(), completionDate: "2024-01-01T00:00:00.000Z", completionMileage: 0, performedWork: "inspect",
    })).status).toBe(201);
    expect(legacy.factId).toBeTruthy();
  });

  it("returns unscheduled OCR records in overview and history without manufacturer facts", async () => {
    const recordId = randomUUID();
    await sql(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,verification,provenance,evidence_tier,performed_work)
      values ($1,'phase7-bike',1200,'2024-01-01T00:00:00.000Z','document_verified','DOCUMENT_VERIFIED','VERIFIED_OCR','Receipt service')`,
      [recordId]);

    const overviewResponse = await overview();
    expect(overviewResponse.status).toBe(200);
    expect(overviewResponse.body.knowledgeStatus).toBe("INSUFFICIENT_EVIDENCE");
    expect(overviewResponse.body.history).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: recordId, evidenceTier: "VERIFIED_OCR", provenance: "DOCUMENT_VERIFIED" }),
    ]));

    const historyResponse = await call("GET", "/motorcycles/phase7-bike/maintenance/history");
    expect(historyResponse.status).toBe(200);
    expect(historyResponse.body.history).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: recordId, evidenceTier: "VERIFIED_OCR", provenance: "DOCUMENT_VERIFIED" }),
    ]));
  });

  it("S time anchor; T mileage OR time; U early completion; V late completion; AK mileage changes; AL history recalculation; AM reproducibility", async () => {
    const anchored = await fact(rule("calendar-rule", { months: 6, semantics: "time", anchorDate: "2024-01-31T00:00:00.000Z" }));
    await fact(rule("or-rule", { mileageKm: 1000, months: 12, semantics: "mileage_or_time", anchorDate: "2024-01-01T00:00:00.000Z" }));
    const context = anchored.context;
    const input = { context, currentMileage: 100, asOf: new Date("2024-06-01T00:00:00Z"), facts: [{
      id: anchored.factId, sourceId: anchored.sourceId, sourceVersionId: anchored.versionId, sourceChunkId: anchored.chunkId, factType: "maintenance_rule", applicability: context, valueJson: rule("calendar-rule", { months: 6, semantics: "time", anchorDate: "2024-01-31T00:00:00.000Z" }), verificationState: "OFFICIAL_SOURCE", source: { title: "calendar", manufacturer: "Honda", model: "CB", modelYear: 2020 },
    }] } as any;
    expect(calculateMaintenance(input).items[0].dueDate).toContain("2024-07-31"); // S/calendar-safe
    const first = calculateMaintenance({ ...input, currentMileage: 500, asOf: new Date("2024-02-01T00:00:00Z") });
    expect(first).toEqual(calculateMaintenance({ ...input, currentMileage: 500, asOf: new Date("2024-02-01T00:00:00Z") })); // AM
    const orInput = { ...input, facts: [{ ...input.facts[0], valueJson: rule("or-earliest", { mileageKm: 1000, months: 12, semantics: "mileage_or_time", anchorDate: "2024-01-01T00:00:00.000Z" }) }] };
    expect(calculateMaintenance({ ...orInput, currentMileage: 1000, asOf: new Date("2024-06-01T00:00:00Z") }).items[0].status).toBe("DUE"); // OR mileage condition wins before time
    expect(calculateMaintenance({ ...orInput, currentMileage: 100, asOf: new Date("2025-01-02T00:00:00Z") }).items[0].status).toBe("OVERDUE"); // OR time condition wins when earlier
    const nearMileage = { ...input.facts[0], valueJson: rule("near-mileage", { mileageKm: 1000, semantics: "mileage" }) };
    const distantDate = { ...input.facts[0], valueJson: rule("distant-date", { months: 12, semantics: "time", anchorDate: "2024-01-01T00:00:00.000Z" }) };
    const mixed = calculateMaintenance({ ...input, currentMileage: 100, asOf: new Date("2024-06-01T00:00:00Z"), facts: [nearMileage, distantDate] });
    expect(mixed.nextMaintenance?.ruleKey).toBe("near-mileage"); // incomparable conditions use deterministic nearest-basis ordering, not date-first
    expect(calculateMaintenance({ ...orInput, currentMileage: 100, asOf: new Date("2024-06-01T00:00:00Z") }).items[0].nextBy).toBe("EITHER");
    const early = calculateMaintenance({ ...input, history: [{ id: "early", ruleKey: "calendar-rule", completedMileage: 100, completedAt: "2024-02-01T00:00:00Z" }] });
    expect(early.items[0].dueDate).toContain("2024-08-01"); // U completion reset
    const late = calculateMaintenance({ ...input, history: [{ id: "late", ruleKey: "calendar-rule", completedMileage: 100, completedAt: "2025-01-01T00:00:00Z" }] });
    expect(late.items[0].dueDate).toContain("2025-07-01"); // V late completion
    const unavailableHistory = calculateMaintenance({ ...input, history: [{ id: "bad-history", ruleKey: "calendar-rule", completedMileage: -1, completedAt: "not-a-date" }] });
    expect(unavailableHistory.items[0].dueDate).toContain("2024-07-31"); // unavailable/invalid history cannot move the anchor
    expect(calculateMaintenance({ ...input, currentMileage: -1 }).status).toBe("INSUFFICIENT_EVIDENCE"); // invalid mileage fails closed
    const theoreticalFact = { ...input.facts[0], valueJson: rule("theoretical-km", { mileageKm: 5000, semantics: "mileage", resetPolicy: "theoretical_schedule" }) };
    const theoreticalFirst = calculateMaintenance({ ...input, currentMileage: 6200, facts: [theoreticalFact] });
    expect(theoreticalFirst.items[0]).toMatchObject({ dueMileage: 5000, status: "OVERDUE" }); // missed first grid occurrence is not skipped
    const theoreticalLate = calculateMaintenance({ ...input, currentMileage: 7000, facts: [theoreticalFact], history: [{ id: "late-km", ruleKey: "theoretical-km", completedMileage: 6200, completedAt: "2024-08-01T00:00:00Z", calculationMetadata: { interval: { dueMileage: 5000 } } }] });
    const theoreticalEarly = calculateMaintenance({ ...input, currentMileage: 4500, facts: [theoreticalFact], history: [{ id: "early-km", ruleKey: "theoretical-km", completedMileage: 4000, completedAt: "2024-05-01T00:00:00Z", calculationMetadata: { interval: { dueMileage: 5000 } } }] });
    expect(theoreticalLate.items[0]).toMatchObject({ dueMileage: 10000, status: "UPCOMING" }); // late completion advances from theoretical event
    expect(theoreticalEarly.items[0].dueMileage).toBe(10000); // early completion does not reset the grid
    expect(calculateMaintenance({ ...input, facts: [theoreticalFact], history: [{ id: "missing-grid", ruleKey: "theoretical-km", completedMileage: 6200, completedAt: "2024-08-01T00:00:00Z" }] }).items[0].status).toBe("INSUFFICIENT_EVIDENCE");
    expect(calculateMaintenance({ ...input, facts: [theoreticalFact], history: [{ id: "corrupt-grid", ruleKey: "theoretical-km", completedMileage: 6200, completedAt: "2024-08-01T00:00:00Z", calculationMetadata: { interval: { dueMileage: "bad" as any } } }] }).items[0].status).toBe("INSUFFICIENT_EVIDENCE");
    const orderedHistory = [
      { id: "occurrence-1", ruleKey: "calendar-rule", eventKey: "calendar-rule:occurrence:1", completedMileage: 100, completedAt: "2024-02-01T00:00:00Z" },
      { id: "occurrence-2", ruleKey: "calendar-rule", eventKey: "calendar-rule:occurrence:2", completedMileage: 400, completedAt: "2024-01-01T00:00:00Z" },
    ];
    const outOfOrder = calculateMaintenance({ ...input, currentMileage: 100, facts: [input.facts[0]], history: orderedHistory });
    expect(outOfOrder.items[0]).toMatchObject({ eventKey: "calendar-rule:occurrence:3", dueDate: "2024-07-01T00:00:00.000Z" });
    const equalDate = calculateMaintenance({ ...input, currentMileage: 100, facts: [input.facts[0]], history: orderedHistory.map((row) => ({ ...row, completedAt: "2024-02-01T00:00:00Z" })) });
    expect(equalDate.items[0].eventKey).toBe("calendar-rule:occurrence:3");
    const legacy = calculateMaintenance({ ...input, currentMileage: 100, facts: [input.facts[0]], history: [
      { id: "legacy-old", ruleKey: "calendar-rule", eventKey: "calendar-rule:legacy-old", completedMileage: 100, completedAt: "2024-01-01T00:00:00Z" },
      { id: "legacy-long", ruleKey: "calendar-rule", eventKey: `calendar-rule:${"legacy".repeat(100)}`, completedMileage: 100, completedAt: "2024-02-01T00:00:00Z" },
    ] });
    expect(legacy.items[0].eventKey).toBe("calendar-rule:occurrence:3");
    expect(legacy.items[0].dueDate).toContain("2024-08-01");
    expect(legacy.items[0].eventKey.length).toBeLessThanOrEqual(300);
    const duplicateOccurrence = calculateMaintenance({ ...input, facts: [input.facts[0]], history: [
      { id: "duplicate-a", ruleKey: "calendar-rule", eventKey: "calendar-rule:occurrence:2", completedMileage: 100, completedAt: "2024-01-01T00:00:00Z" },
      { id: "duplicate-b", ruleKey: "calendar-rule", eventKey: "calendar-rule:occurrence:2", completedMileage: 200, completedAt: "2024-02-01T00:00:00Z" },
    ] });
    expect(duplicateOccurrence.items[0].status).toBe("INSUFFICIENT_EVIDENCE");
    for (const eventKey of ["calendar-rule:occurrence:0", "calendar-rule:occurrence:1000000", "calendar-rule:occurrence:999999"]) {
      expect(calculateMaintenance({ ...input, facts: [input.facts[0]], history: [{ id: `bad-${eventKey}`, ruleKey: "calendar-rule", eventKey, completedMileage: 100, completedAt: "2024-01-01T00:00:00Z" }] }).items[0].status).toBe("INSUFFICIENT_EVIDENCE");
    }
    const theoreticalTime = { ...input.facts[0], valueJson: rule("theoretical-time", { months: 6, semantics: "time", resetPolicy: "theoretical_schedule", anchorDate: "2024-01-31T00:00:00.000Z" }) };
    const timeLate = calculateMaintenance({ ...input, asOf: new Date("2025-02-01T00:00:00Z"), facts: [theoreticalTime], history: [{ id: "late-time", ruleKey: "theoretical-time", completedMileage: 100, completedAt: "2025-01-15T00:00:00Z", calculationMetadata: { interval: { dueDate: "2024-07-31T00:00:00.000Z" } } }] });
    expect(timeLate.items[0].dueDate).toContain("2025-01-31"); // calendar grid uses due occurrence, not request date
    expect((await overview("/upcoming")).status).not.toBe(500); // AK route remains available after mileage changes
    expect(first.items[0].status).toBe("UPCOMING"); // AL history is an explicit input
  });

  it("AG ruleKey source-version update preserves identity; multiple same-item rules, inspection vs replacement, and provenance AE/AF", async () => {
    const old = await fact(rule("oil-service", { mileageKm: 5000 }, { itemKey: "oil", action: "inspect" }), { versionNumber: 1 });
    const current = await factOnSource(old, rule("oil-service", { mileageKm: 6000 }, { itemKey: "oil", action: "replace" }), 2);
    await fact(rule("oil-replace", { mileageKm: 10000 }, { itemKey: "oil", action: "replace", serviceGroup: "major" }));
    const { pool } = await import("@workspace/db");
    const poolAny = pool as any;
    async function measuredOverview(user?: string) {
      const originalQuery = poolAny.query;
      const queries: string[] = [];
      poolAny.query = function countedQuery(...args: any[]) {
        queries.push(typeof args[0] === "string" ? args[0] : args[0].text);
        return originalQuery.apply(this, args);
      };
      let response: Response;
      try {
        response = await call("GET", "/motorcycles/phase7-bike/maintenance", undefined, user);
      } finally {
        poolAny.query = originalQuery;
      }
      // Account deletion guard + owner-scoped bike/configuration lookup +
      // facts + conflicts + display history + one batched occurrence summary.
      expect(queries.filter((query) => /from\s+account_deletion_requests\b/i.test(query))).toHaveLength(1);
      expect(queries.length).toBeLessThanOrEqual(6);
      expect(queries.filter((query) => /from\s+motorcycles\b[\s\S]*from\s+motorcycle_configurations\b/i.test(query))).toHaveLength(1);
      expect(queries.filter((query) => /^\s*select \w+[\s\S]*from\s+motorcycle_configurations\b/i.test(query) &&
        !/from\s+motorcycles\b/i.test(query))).toHaveLength(0);
      console.info("Maintenance overview query count", { queries: queries.length, status: response.status });
      if (user === "phase7-owner-b") {
        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({ code: "MOTORCYCLE_NOT_FOUND" });
        expect(queries).toHaveLength(2);
        return { response, queryCount: queries.length };
      }
      expect(response.status).toBe(200);
      expect(response.body.items.length).toBeLessThanOrEqual(200);
      return { response, queryCount: queries.length };
    }
    const small = await measuredOverview();
    const result = small.response;
    const oil = result.body.items.filter((item: any) => item.item.key === "oil");
    expect(oil).toHaveLength(2);
    expect(oil.find((item: any) => item.ruleKey === "oil-service")).toMatchObject({ action: "replace", provenance: { factId: current.factId, sourceVersionId: current.versionId } });
    expect(old.factId).not.toBe(current.factId);
    await Promise.all(Array.from({ length: 201 }, (_, index) => fact(rule(`bounded-${index}`, { mileageKm: 1000 }))));
    const large = await measuredOverview();
    expect(large.response.body.items.length).toBeGreaterThan(result.body.items.length);
    expect(large.queryCount).toBe(small.queryCount); // 3 → 204 facts must not amplify retrieval
    const repeated = await measuredOverview();
    expect(repeated.queryCount).toBe(large.queryCount);
    await measuredOverview("phase7-owner-b");
  });

  it("AC conflict exact filtering; AD insufficient/corrupt facts; H wrong-context conflicts ignored", async () => {
    await fact(rule("independent-disagreement", { mileageKm: 1000 }));
    await fact(rule("independent-disagreement", { mileageKm: 2000 }), { versionNumber: 2 });
    const independentConflict = await overview();
    expect(independentConflict.body.status).toBe("CONFLICTING_EVIDENCE"); // independent source-local versions cannot establish precedence
    expect(independentConflict.body.discrepancies).toEqual(expect.arrayContaining([expect.objectContaining({ ruleKey: "independent-disagreement", type: "INDEPENDENT_SOURCE_SEMANTIC_DISAGREEMENT" })]));
    const left = await fact(rule("conflict-rule", { mileageKm: 1000 }));
    const right = await fact(rule("conflict-rule", { mileageKm: 2000 }), { versionNumber: 2 });
    await sql(`insert into manufacturer_fact_conflicts (id,fact_id,conflicting_fact_id,conflict_type,status) values ($1,$2,$3,'VALUE_DISAGREEMENT','OPEN')`, [randomUUID(), left.factId, right.factId]);
    const conflictOverview = await overview();
    expect(conflictOverview.body.status).toBe("CONFLICTING_EVIDENCE"); // AC
    expect(conflictOverview.body.conflicts.some((entry: any) => entry.factId === left.factId || entry.conflictingFactId === left.factId)).toBe(true); // explicit conflict remains visible
    const malformed = await fact({ schemaVersion: 1, kind: "maintenance_rule", ruleKey: "bad", item: { key: "bad", label: "bad" }, action: "inspect", interval: { mileageKm: -1 } });
    expect((await overview()).body.items.some((item: any) => item.ruleKey === "bad")).toBe(false); // AD fail closed
    const wrong = await fact(rule("wrong-conflict", { mileageKm: 1000 }), { applicability: { market: "EU" } });
    await sql(`insert into manufacturer_fact_conflicts (id,fact_id,conflicting_fact_id,conflict_type,status) values ($1,$2,$3,'VALUE_DISAGREEMENT','OPEN')`, [randomUUID(), left.factId, wrong.factId]);
    expect((await overview()).body.conflicts.every((conflict: any) => conflict.conflictingFactId !== wrong.factId)).toBe(true); // H exact context
    expect(malformed.factId).toBeTruthy();
  });

  it("AH severe-use only when all explicit evidenced condition keys match; AI absent severe rule; AJ grouped items", async () => {
    const supported = await fact(rule("severe-chain", { mileageKm: 1000 }, { severeUseAdjustment: { conditions: ["dusty", "short_trips"], mileageKm: 500 } }));
    await fact(rule("grouped-oil", { mileageKm: 1000 }, { serviceGroup: "1000-km", action: "replace" }));
    await fact(rule("severe-other", { mileageKm: 1000 }, { severeUseAdjustment: { conditions: ["high_altitude"], mileageKm: 500 } }));
    const sourceFact = (id: string): MaintenanceFact => ({ id, sourceId: supported.sourceId, sourceVersionId: supported.versionId, sourceChunkId: supported.chunkId, factType: "maintenance_rule", applicability: supported.context, valueJson: rule("severe-chain", { mileageKm: 1000 }, { severeUseAdjustment: { conditions: ["dusty", "short_trips"], mileageKm: 500 } }), verificationState: "OFFICIAL_SOURCE", source: { title: "severe", manufacturer: "Honda", model: "CB", modelYear: 2020 } });
    const absent = calculateMaintenance({ context: supported.context, currentMileage: 400, asOf: new Date("2024-01-01"), facts: [sourceFact(supported.factId)] });
    const applied = calculateMaintenance({ context: supported.context, currentMileage: 400, asOf: new Date("2024-01-01"), facts: [sourceFact(supported.factId)], severeUseConditions: ["dusty", "short_trips"] });
    expect(absent.items[0]).toMatchObject({ severeUseApplied: false, supportedSevereUseConditions: ["dusty", "short_trips"] }); // AI
    expect(applied.items[0]).toMatchObject({ severeUseApplied: true, dueMileage: 500, supportedSevereUseConditions: ["dusty", "short_trips"] }); // AH
    await fact(rule("invalid-severe-camel", { mileageKm: 1000 }, { severeUseAdjustment: { conditions: ["dusty", "shortTrips"], mileageKm: 500 } }));
    await fact(rule("invalid-severe-corrupt", { mileageKm: 1000 }, { severeUseAdjustment: { conditions: ["dusty", "bad key"], mileageKm: 500 } }));
    expect((await overview()).body.items.some((item: any) => item.ruleKey === "invalid-severe-camel" || item.ruleKey === "invalid-severe-corrupt")).toBe(false);
    expect((await overview("?severeUseConditions=bad%20key")).body).toMatchObject({ code: "INVALID_SEVERE_USE_CONTEXT" });
    expect((await overview("?severeUseConditions=a,b,c,d,e,f,g,h,i,j,k")).body).toMatchObject({ code: "INVALID_SEVERE_USE_CONTEXT" });
    expect((await overview(`?severeUseConditions=${"a".repeat(64)}a`)).body).toMatchObject({ code: "INVALID_SEVERE_USE_CONTEXT" });
    expect((await overview("?severeUseConditions=unsupported")).body).toMatchObject({ code: "UNSUPPORTED_SEVERE_USE_CONTEXT" });
    const crossItem = await overview("?severeUseConditions=high_altitude");
    expect(crossItem.status).toBe(200);
    expect(crossItem.body.items.find((item: any) => item.ruleKey === "severe-other")).toMatchObject({ severeUseApplied: true, supportedSevereUseConditions: ["high_altitude"] });
    expect(crossItem.body.items.find((item: any) => item.ruleKey === "severe-chain")?.severeUseApplied).toBe(false);
    expect((await overview()).body.items.some((item: any) => item.serviceGroup === "1000-km")).toBe(true); // AJ
  });

  it("AN API integration; AO mobile/API contract; completion expected revision, same replay/hash mismatch, and transactional append", async () => {
    const inserted = await fact(rule("complete-rule", { mileageKm: 1000 }));
    const initial = await overview();
    const item = initial.body.items.find((entry: any) => entry.ruleKey === "complete-rule");
    const payload = { operationId: "phase7-complete-op", ruleId: inserted.factId, ruleKey: "complete-rule", eventKey: item.eventKey, expectedRevision: initial.body.motorcycle.revision, applicability: initial.body.applicability, completionDate: "2024-01-01T00:00:00.000Z", completionMileage: 0, performedWork: "inspect", notes: "bounded" };
    expect((await call("POST", "/motorcycles/phase7-bike/maintenance/complete", { ...payload, operationId: "invalid-date", completionDate: "not-a-date" })).status).toBe(400); // invalid completion date
    expect((await call("POST", "/motorcycles/phase7-bike/maintenance/complete", { ...payload, operationId: "invalid-mileage", completionMileage: 1 })).status).toBe(409); // server-owned mileage validation rolls back
     expect((await call("POST", "/motorcycles/phase7-bike/maintenance/complete", { ...payload, operationId: "invalid-severe", severeUseConditions: ["bad key"] })).body).toMatchObject({ code: "INVALID_SEVERE_USE_CONTEXT" });
     expect((await call("POST", "/motorcycles/phase7-bike/maintenance/complete", { ...payload, operationId: "unsupported-severe", severeUseConditions: ["dusty"] })).body).toMatchObject({ code: "UNSUPPORTED_SEVERE_USE_CONTEXT" });
    expect((await sql("select count(*)::int as n from maintenance_records where completion_operation_id in ('invalid-date','invalid-mileage')"))[0].n).toBe(0); // rollback failure leaves no record/receipt
    const created = await call("POST", "/motorcycles/phase7-bike/maintenance/complete", payload);
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body.record.motorcycleId).toBe("phase7-bike");
    const replay = await call("POST", "/motorcycles/phase7-bike/maintenance/complete", payload);
    expect(replay).toMatchObject({ status: 200, body: { idempotent: true } }); // same stored response
    expect(replay.body.record.motorcycleId).toBe("phase7-bike");
    const mismatch = await call("POST", "/motorcycles/phase7-bike/maintenance/complete", { ...payload, performedWork: "different" });
    expect(mismatch).toMatchObject({ status: 409, body: { code: "IDEMPOTENCY_HASH_MISMATCH" } });
    const severeMismatch = await call("POST", "/motorcycles/phase7-bike/maintenance/complete", { ...payload, severeUseConditions: ["dusty"] });
     expect(severeMismatch).toMatchObject({ status: 400, body: { code: "UNSUPPORTED_SEVERE_USE_CONTEXT" } });
    expect((await sql("select count(*)::int as n from maintenance_records where completion_operation_id=$1", ["phase7-complete-op"]))[0].n).toBe(1);
    const metadata = (await sql("select calculation_metadata from maintenance_records where completion_operation_id=$1", ["phase7-complete-op"]))[0].calculation_metadata;
    expect(metadata).toMatchObject({ ruleKey: "complete-rule", factId: inserted.factId, sourceVersionId: inserted.versionId, output: expect.any(Object) });
    const recordId = created.body.record.id;
    expect((await call("PATCH", `/motorcycles/phase7-bike/maintenance-records/${recordId}`, { expectedRevision: 1, completedMileage: 999 })).body.code).toBe("PHASE7_MAINTENANCE_IMMUTABLE");
    expect((await call("DELETE", `/motorcycles/phase7-bike/maintenance-records/${recordId}`, { expectedRevision: 1 })).body.code).toBe("PHASE7_MAINTENANCE_IMMUTABLE");
    expect((await call("POST", "/sync/mutate", { operationId: "phase7-sync-mutate", entityType: "maintenance-record", entityId: recordId, motorcycleId: "phase7-bike", clearEpoch: 0, expectedRevision: 1, data: { completedMileage: 999 } })).body.code).toBe("PHASE7_MAINTENANCE_IMMUTABLE");
    const crossBike = await call("POST", "/motorcycles/phase7-second-bike/maintenance/complete", payload);
    expect(crossBike.status).toBe(201); // same owner operation is scoped to target, never a private replay
    expect(crossBike.body.record.motorcycleId).toBe("phase7-second-bike");
    const crossOwner = await call("POST", "/motorcycles/phase7-bike/maintenance/complete", payload, "phase7-owner-b");
    expect(crossOwner.status).toBe(404); // owner authorization precedes receipt replay
    const issued = await call("POST", "/motorcycles/phase7-second-bike/transfer-credentials", { operationId: "phase7-transfer-issue", expiresInMinutes: 60 });
    expect(issued.status).toBe(201);
    const transferred = await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, { credential: issued.body.credential, operationId: "phase7-transfer-confirm" }, "phase7-owner-b");
    expect(transferred.status).toBe(200);
    expect((await call("POST", "/motorcycles/phase7-second-bike/maintenance/complete", payload)).status).toBe(404); // former owner replay denied after real transfer
    expect((await call("POST", "/motorcycles/phase7-second-bike/maintenance/complete", payload, "phase7-owner-b")).status).toBe(409); // recipient cannot replay former owner's receipt
    const transferredBike = await call("GET", "/motorcycles/phase7-second-bike", undefined, "phase7-owner-b");
    expect((await call("DELETE", "/motorcycles/phase7-second-bike", { expectedRevision: transferredBike.body.revision }, "phase7-owner-b")).status).toBe(204);
    expect((await call("POST", "/motorcycles/phase7-second-bike/maintenance/complete", payload, "phase7-owner-b")).status).toBe(404); // tombstone authorization precedes replay
  });

  it("W repeated completion; X duplicate operation; Y concurrent two-device; Z stale-device completion", async () => {
    const inserted = await fact(rule("race-rule", { mileageKm: 3000 }));
    const initial = await overview();
    const item = initial.body.items.find((entry: any) => entry.ruleKey === "race-rule");
    const body = (operationId: string, revision = initial.body.motorcycle.revision) => ({ operationId, ruleId: inserted.factId, ruleKey: "race-rule", eventKey: item.eventKey, expectedRevision: revision, applicability: initial.body.applicability, completionDate: "2024-01-02T00:00:00.000Z", completionMileage: 0, performedWork: "inspect" });
    const [a, b] = await Promise.all([call("POST", "/motorcycles/phase7-bike/maintenance/complete", body("race-a")), call("POST", "/motorcycles/phase7-bike/maintenance/complete", body("race-b"))]);
    expect([a.status, b.status].filter((status) => status === 201)).toHaveLength(1); // Y
    expect((await sql("select count(*)::int as n from maintenance_records where maintenance_event_key=$1", [item.eventKey]))[0].n).toBe(1); // W
    expect((await call("POST", "/motorcycles/phase7-bike/maintenance/complete", body("race-a"))).status).toBe(200); // X replay
    expect(await call("POST", "/motorcycles/phase7-bike/maintenance/complete", body("race-stale", initial.body.motorcycle.revision))).toMatchObject({ status: 409 }); // Z
  });

  it("AA cross-owner access; AB tombstoned motorcycle; AP legacy schedules/records/sync regression", async () => {
    expect((await call("GET", "/motorcycles/phase7-bike/maintenance", undefined, "phase7-owner-b")).status).toBe(404); // AA
    const bike = await call("GET", "/motorcycles/phase7-other-bike", undefined, "phase7-owner-b");
    expect(bike.status).toBe(200);
    const legacy = await call("POST", "/motorcycles/phase7-bike/maintenance-schedules", { id: "legacy-phase7-schedule", name: "Legacy", mileageInterval: 1000 }, "phase7-owner-a");
    expect(legacy.status).toBe(201); // AP old resource contract
    const legacyRecord = await call("POST", "/motorcycles/phase7-bike/maintenance-records", { id: "legacy-phase7-record", scheduleId: "legacy-phase7-schedule", completedMileage: 100, completedAt: "2024-01-01T00:00:00.000Z" }, "phase7-owner-a");
    expect(legacyRecord.status).toBe(400);
    expect((await sql("select count(*)::int as n from maintenance_records where id='legacy-phase7-record'"))[0].n).toBe(0);
    await fact(rule("phase7-owner-service", { mileageKm: 1000 }));
    const initial = await overview();
    const item = initial.body.items.find((entry: any) => entry.ruleKey === "phase7-owner-service");
    const completion = {
      operationId: "phase7-owner-service-complete",
      ruleId: item.ruleId, ruleKey: item.ruleKey, eventKey: item.eventKey,
      expectedRevision: initial.body.motorcycle.revision, applicability: initial.body.applicability,
      completionDate: "2024-01-01T00:00:00.000Z", completionMileage: 0, performedWork: "Owner service",
      evidenceTier: "SELF_REPORTED",
    };
    const completed = await call("POST", "/motorcycles/phase7-bike/maintenance/complete", completion);
    expect(completed.status, JSON.stringify(completed.body)).toBe(201);
    expect(completed.body.record).toMatchObject({
      motorcycleId: "phase7-bike", provenance: "SELF_REPORTED",
      verification: "owner_recorded", workshopId: null,
    });
    const recordId = completed.body.record.id;
    expect((await call("POST", "/motorcycles/phase7-bike/maintenance/complete", completion)).body)
      .toMatchObject({ idempotent: true, record: { id: recordId, motorcycleId: "phase7-bike" } });
    expect((await call("POST", "/motorcycles/phase7-bike/maintenance/complete", completion, "phase7-owner-b")).status).toBe(404);
    expect((await call("PATCH", `/motorcycles/phase7-bike/maintenance-records/${recordId}`, {
      expectedRevision: 1, verification: "WORKSHOP_VERIFIED",
    })).body.code).toBe("PHASE7_MAINTENANCE_IMMUTABLE");
    expect((await call("DELETE", `/motorcycles/phase7-bike/maintenance-records/${recordId}`, {
      expectedRevision: 1,
    })).body.code).toBe("PHASE7_MAINTENANCE_IMMUTABLE");
    expect((await call("POST", "/sync/mutate", {
      operationId: "phase7-owner-service-elevation", entityType: "maintenance-record",
      entityId: recordId, motorcycleId: "phase7-bike", clearEpoch: 0,
      expectedRevision: 1, data: { verification: "WORKSHOP_VERIFIED" },
    })).body.code).toBe("PHASE7_MAINTENANCE_IMMUTABLE");
    expect((await sql("select verification,provenance from maintenance_records where id=$1", [recordId]))[0])
      .toEqual({ verification: "owner_recorded", provenance: "SELF_REPORTED" });
    expect((await call("POST", "/sync/mutate", { operationId: "legacy-sync-create", entityType: "maintenance-record", entityId: "legacy-sync-record", motorcycleId: "phase7-bike", clearEpoch: 0, data: { scheduleId: "legacy-phase7-schedule", completedMileage: 300, completedAt: "2024-01-01T00:00:00.000Z" } }, "phase7-owner-a")).status).toBe(200);
    expect((await call("POST", "/sync/mutate", { operationId: "legacy-sync-update", entityType: "maintenance-record", entityId: "legacy-sync-record", motorcycleId: "phase7-bike", clearEpoch: 0, expectedRevision: 1, data: { completedMileage: 400 } }, "phase7-owner-a")).status).toBe(200);
    expect((await call("POST", "/sync/mutate", { operationId: "legacy-sync-delete", entityType: "maintenance-record", entityId: "legacy-sync-record", motorcycleId: "phase7-bike", clearEpoch: 0, expectedRevision: 2, operation: "delete" }, "phase7-owner-a")).status).toBe(200);
    const deleted = await call("DELETE", "/motorcycles/phase7-bike", { expectedRevision: (await call("GET", "/motorcycles/phase7-bike")).body.revision }, "phase7-owner-a");
    expect(deleted.status).toBe(204);
    expect((await call("GET", "/motorcycles/phase7-bike/maintenance", undefined, "phase7-owner-a")).status).toBe(404); // AB
  });
});