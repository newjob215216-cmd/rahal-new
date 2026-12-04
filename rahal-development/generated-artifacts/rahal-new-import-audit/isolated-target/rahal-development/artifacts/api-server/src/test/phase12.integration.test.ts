import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { DELETION_CONFIRMATION, DELETION_DISCLOSURE_VERSION } from "../lib/accountDeletion";
import { deletionIdentity } from "../lib/accountDeletionIdentity";
import { expireAccountDeletionFixture } from "./expireAccountDeletionFixture";
import type { Server } from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";

type ApiResponse = { status: number; body: any; headers: Headers };
type RawResponse = { status: number; text: string; headers: Headers };

/**
 * Phase 12 deliberately uses the disposable PostgreSQL harness.  The suite
 * exercises the committed migration and real ownership/maintenance rows; it
 * never mocks QR digest lookup or public representations.
 */
describe("Phase 12 real PostgreSQL Workshop Network security contract", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, body?: unknown, user?: string) => Promise<ApiResponse>;
  let raw: (method: string, path: string, body?: unknown, user?: string) => Promise<RawResponse>;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;
  let pool: any;
  let sequence = 0;
  const operator = "phase12-workshop-operator";
  const ownerA = "phase12-owner-a";
  const ownerB = "phase12-owner-b";
  let workshop: any;
  let workshopPrivateId: string;
  let qr: string;

  beforeAll(async () => {
    process.env.RAHAL_WORKSHOP_OPERATOR_IDS = operator;
    fixture = await createPhase1Database();
    ({ pool } = await import("@workspace/db"));
    sql = async (text, values) => (await pool.query(text, values)).rows;
    // Authoritative maintenance requires a known canonical engine size.
    // The shared catalog test seed leaves this configuration unspecified.
    await sql("update motorcycle_configurations set engine_size='500 cc' where id='test-catalog-honda-cb500-2020'");
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    raw = async (method, path, body, user = ownerA) => {
      const headers: Record<string, string> = user ? fixture.auth(user) : {};
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, text: await response.text(), headers: response.headers };
    };
    call = async (method, path, body, user = ownerA) => {
      const response = await raw(method, path, body, user);
      let bodyValue: unknown = null;
      try { bodyValue = JSON.parse(response.text); } catch { /* HTML profile */ }
      return { ...response, body: bodyValue };
    };
    for (const user of [operator, ownerA, ownerB]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@phase12.invalid` }, user)).status).toBe(200);
    }
    const created = await call("POST", "/workshops", {
      name: "Phase 12 Moto Service", businessType: "repair",
      description: "Public-safe test workshop", city: "Amman", country: "JO",
      latitude: 31.95, longitude: 35.91,
      supportedServices: ["oil change", "brakes"],
      supportedManufacturers: ["Honda"], supportedModels: ["CB500"],
    }, operator);
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    workshop = created.body;
    workshopPrivateId = (await sql("select id from workshops where public_id=$1", [workshop.workshopId]))[0].id;
    const issued = await call("POST", `/workshops/${workshop.workshopId}/qr`, undefined, operator);
    expect(issued.status).toBe(201);
    qr = issued.body.credential;
  });

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
    delete process.env.RAHAL_WORKSHOP_OPERATOR_IDS;
  });

  async function bike(user = ownerA, mileage = 1_000) {
    const id = `phase12-bike-${++sequence}`;
    const result = await call("POST", "/motorcycles", {
      ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb500-2020", model: "CB500" }), id,
      engineSize: "500 cc", currentMileage: mileage,
    }, user);
    expect(result.status, JSON.stringify(result.body)).toBe(201);
    return { id, ...result.body };
  }

  async function associatedRecord(motorcycleId: string, ownerId = ownerA) {
    const id = randomUUID();
    await sql(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,verification,provenance,workshop_id,performed_work)
      values ($1,$2,0,now(),'owner_recorded','WORKSHOP_ASSOCIATED',
        (select id from workshops where public_id=$3),'Phase 12 service')`,
    [id, motorcycleId, workshop.workshopId]);
    return { id, motorcycleId, ownerId };
  }

  async function maintenanceFact(motorcycleId: string) {
    // The catalog owns the bike's canonical engine size; caller-supplied
    // engineSize is not authoritative for exact manufacturer applicability.
    const initial = await call("GET", `/motorcycles/${motorcycleId}/maintenance`);
    expect(initial.status).toBe(200);
    const context = initial.body.applicability;
    const sourceId = randomUUID(); const versionId = randomUUID(); const chunkId = randomUUID(); const factId = randomUUID();
    const checksum = createHash("sha256").update(factId).digest("hex");
    const rule = { schemaVersion: 1, kind: "maintenance_rule", ruleKey: `phase12-rule-${++sequence}`, item: { key: "inspection", label: "Inspection" }, action: "inspect", interval: { mileageKm: 1000 } };
    await sql(`insert into motorcycle_sources
      (id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
      values ($1,'OWNER_MANUAL','Phase 12 source',$2,$3,$4,$5,$6,$7,$8,'URL_RETRIEVED',$9,'SHA256','ACTIVE','OFFICIAL_SOURCE',$10)`,
    [sourceId, context.manufacturer, context.model, context.modelYear, context.engineSize, context.variant, context.market, context.language, checksum, `https://phase12.invalid/${factId}`]);
    await sql(`insert into manufacturer_source_versions
      (id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
      values ($1,$2,1,$3,'SHA256','ACTIVE','OFFICIAL_SOURCE')`, [versionId, sourceId, checksum]);
    await sql(`insert into manufacturer_extracted_chunks
      (id,source_version_id,chunk_index,text,heading,verification_state)
      values ($1,$2,0,'maintenance evidence','Maintenance','OFFICIAL_SOURCE')`, [chunkId, versionId]);
    await sql(`insert into manufacturer_facts
      (id,source_id,source_version_id,source_chunk_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
      values ($1,$2,$3,$4,'maintenance_rule',$5,$6,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
    [factId, sourceId, versionId, chunkId, JSON.stringify(context), JSON.stringify(rule)]);
    expect((await sql("select evidence_layer, evidence_level from manufacturer_facts where id=$1", [factId]))[0])
      .toEqual({ evidence_layer: "GENERAL", evidence_level: "GENERAL" });
    const overview = await call("GET", `/motorcycles/${motorcycleId}/maintenance`);
    const item = overview.body.items.find((entry: any) => entry.ruleKey === rule.ruleKey);
    expect(item, JSON.stringify({ context, overview: overview.body })).toBeTruthy();
    return { overview, item, factId, rule };
  }

  async function completeSelfReported(motorcycleId: string, fact: Awaited<ReturnType<typeof maintenanceFact>>, notes?: string) {
    const completed = await call("POST", `/motorcycles/${motorcycleId}/maintenance/complete`, {
      operationId: `phase12-self-reported-${++sequence}`,
      ruleId: fact.item.ruleId, ruleKey: fact.item.ruleKey, eventKey: fact.item.eventKey,
      expectedRevision: fact.overview.body.motorcycle.revision,
      applicability: fact.overview.body.applicability,
      completionDate: "2024-01-01T00:00:00.000Z",
      completionMileage: 0, performedWork: "Owner service", evidenceTier: "SELF_REPORTED",
      ...(notes ? { notes } : {}),
    });
    expect(completed.status, JSON.stringify(completed.body)).toBe(201);
    expect(completed.body.record).toMatchObject({
      provenance: "SELF_REPORTED", workshopId: null, verification: "owner_recorded",
    });
    expect((await sql("select maintenance_rule_key, maintenance_event_key from maintenance_records where id=$1", [completed.body.record.id]))[0])
      .toEqual({ maintenance_rule_key: fact.item.ruleKey, maintenance_event_key: fact.item.eventKey });
    return completed.body.record;
  }

  it("exposes a safe profile/HTML page and truthful verification state/count", async () => {
    const profile = await call("GET", `/workshops/${workshop.workshopId}`, undefined, "");
    expect(profile.status).toBe(200);
    expect(profile.body).toMatchObject({ workshopId: workshop.workshopId, verificationStatus: "UNVERIFIED", maintenanceCount: 0 });
    expect(JSON.stringify(profile.body)).not.toContain(workshopPrivateId);
    const page = await raw("GET", `/workshops/${workshop.workshopId}/page`, undefined, "");
    expect(page.status).toBe(200);
    expect(page.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(page.headers.get("content-security-policy")).toContain("style-src 'nonce-");
    expect(page.text).toContain("Phase 12 Moto Service");
  });

  it("rejects invalid, revoked, and rotated QR uniformly and resists enumeration", async () => {
    const invalid = await call("GET", "/workshops/qr/RAHAL-WQR-invalid", undefined, "");
    expect(invalid).toMatchObject({ status: 404, body: { code: "QR_NOT_FOUND", error: "QR unavailable" } });
    const rotated = await call("POST", `/workshops/${workshop.workshopId}/qr/rotate`, undefined, operator);
    expect(rotated.status).toBe(201);
    const old = await call("GET", `/workshops/qr/${qr}`, undefined, "");
    expect(old).toMatchObject({ status: 404, body: { code: "QR_NOT_FOUND", error: "QR unavailable" } });
    const newQr = rotated.body.credential;
    const revoked = await call("DELETE", `/workshops/${workshop.workshopId}/qr/${rotated.body.credentialId}`, undefined, operator);
    expect(revoked).toMatchObject({ status: 200, body: { status: "REVOKED" } });
    const revokedLookup = await call("GET", `/workshops/qr/${newQr}`, undefined, "");
    expect(revokedLookup).toMatchObject({ status: 404, body: { code: "QR_NOT_FOUND", error: "QR unavailable" } });
  });

  it("does not let scanning or a non-admin grant workshop administration", async () => {
    const issued = await call("POST", `/workshops/${workshop.workshopId}/qr`, undefined, operator);
    expect(issued.status).toBe(201);
    const resolved = await call("GET", `/workshops/qr/${issued.body.credential}`, undefined, "");
    expect(resolved).toMatchObject({ status: 200, body: { associationProvenance: "WORKSHOP_ASSOCIATED" } });
    expect((await call("POST", `/workshops/${workshop.workshopId}/qr`, undefined, ownerB)).status).toBe(403);
    expect((await call("POST", `/workshops/${workshop.workshopId}/verify`, { motorcycleId: "arbitrary" }, ownerB)).status).toBe(404);
  });

  it("associates through the authoritative locked/idempotent maintenance write", async () => {
    const target = await bike();
    const fact = await maintenanceFact(target.id);
    expect(fact.item).toBeTruthy();
    const invalidWrite = await call("POST", `/motorcycles/${target.id}/maintenance/complete`, {
      operationId: `phase12-invalid-qr-${++sequence}`, ruleId: fact.item.ruleId, ruleKey: fact.item.ruleKey,
      eventKey: fact.item.eventKey, expectedRevision: fact.overview.body.motorcycle.revision,
      applicability: fact.overview.body.applicability, completionDate: "2024-01-01T00:00:00.000Z",
      completionMileage: 0, performedWork: "Inspection", workshopQrCredential: "RAHAL-WQR-invalid",
    });
    expect(invalidWrite).toMatchObject({ status: 400, body: { code: "INVALID_WORKSHOP_QR" } });
    const body = {
      operationId: `phase12-association-${++sequence}`, ruleId: fact.item.ruleId, ruleKey: fact.item.ruleKey,
      eventKey: fact.item.eventKey, expectedRevision: fact.overview.body.motorcycle.revision,
      applicability: fact.overview.body.applicability, completionDate: "2024-01-01T00:00:00.000Z",
      completionMileage: 0, performedWork: "Inspection", workshopQrCredential: (await call("POST", `/workshops/${workshop.workshopId}/qr`, undefined, operator)).body.credential,
    };
    const results = await Promise.all([call("POST", `/motorcycles/${target.id}/maintenance/complete`, body), call("POST", `/motorcycles/${target.id}/maintenance/complete`, body)]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 201]);
    expect(results.find((result) => result.status === 201)?.body.record).toMatchObject({ provenance: "WORKSHOP_ASSOCIATED", workshopId: workshop.workshopId });
    expect((await sql("select count(*)::int as n from maintenance_records where motorcycle_id=$1", [target.id]))[0].n).toBe(1);
    expect((await call("GET", `/workshops/${workshop.workshopId}`, undefined, "")).body.maintenanceCount).toBe(1);
  });

  it("protects cross-owner reads/writes and prevents arbitrary workshop history mutation", async () => {
    const target = await bike();
    await associatedRecord(target.id);
    expect((await call("GET", `/motorcycles/${target.id}/history`, undefined, ownerB)).status).toBe(404);
    expect((await call("POST", `/motorcycles/${target.id}/history/events`, { operationId: "phase12-foreign", eventType: "NOTE", title: "bad", description: "bad" }, ownerB)).status).toBe(404);
    expect((await call("POST", `/motorcycles/${target.id}/history/events`, { operationId: "phase12-workshop-history", eventType: "NOTE", title: "bad", description: "bad" }, operator)).status).toBe(404);
    expect((await call("PATCH", `/motorcycles/${target.id}/maintenance-records/not-a-record`, { verification: "WORKSHOP_VERIFIED" }, ownerB)).status).toBe(404);
  });

  it("keeps secrets, private rider data, database IDs, and transfer credentials out of public/audit data", async () => {
    const target = await bike();
    await associatedRecord(target.id);
    const profile = await call("GET", `/workshops/${workshop.workshopId}`, undefined, "");
    const text = JSON.stringify(profile.body);
    expect(text).not.toContain(ownerA);
    expect(text).not.toContain("transfer");
    expect(text).not.toContain(qr);
    expect(text).not.toContain(workshopPrivateId);
    const audits = await sql("select action,after::text as after from audit_logs where entity_type='workshop_qr'");
    expect(audits.every((row) => !row.after.includes("RAHAL-WQR-") && !row.after.includes("credentialHash"))).toBe(true);
    const stored = await sql("select credential_hash from workshop_qr_credentials");
    expect(stored.every((row) => /^[a-f0-9]{64}$/.test(row.credential_hash) && !row.credential_hash.includes("RAHAL-WQR-"))).toBe(true);
  });

  it("retains association through ownership transfer and displays provenance in Passport and Sale", async () => {
    const target = await bike();
    await associatedRecord(target.id);
    const transfer = await call("POST", `/motorcycles/${target.id}/transfer-credentials`, { operationId: `phase12-transfer-${++sequence}`, expiresInMinutes: 30 }, ownerA);
    expect(transfer.status).toBe(201);
    expect((await call("POST", `/ownership/transfers/${transfer.body.credentialId}/confirm`, { credential: transfer.body.credential, operationId: `phase12-confirm-${sequence}` }, ownerB)).status).toBe(200);
    expect((await call("GET", `/motorcycles/${target.id}/history`, undefined, ownerA)).status).toBe(404);
    const share = await call("POST", `/motorcycles/${target.id}/passport/shares`, {
      operationId: `phase12-passport-${++sequence}`, profile: "PASSPORT_BASIC",
      sections: { maintenance: true, parts: false, expenses: false, documents: false, damageIncidents: false, health: false, ownershipHistory: false, photos: false, selectedDocumentIds: [], selectedPhotoPaths: [] },
    }, ownerB);
    expect(share.status).toBe(201);
    const passport = await call("GET", `/passport/${share.body.token}.json`, undefined, "");
    expect(passport.status).toBe(200);
    expect(passport.body.profile).toBe("PASSPORT_BASIC");
    expect(Array.isArray(passport.body.sections?.maintenance)).toBe(true);
    expect(passport.body.sections.maintenance[0]).toMatchObject({ provenance: "WORKSHOP_ASSOCIATED", workshopId: workshop.workshopId });
    expect(JSON.stringify(passport.body)).not.toContain(transfer.body.credential);
    const listing = await call("POST", `/motorcycles/${target.id}/sale-listings`, {
      operationId: `phase12-sale-${++sequence}`, sellerDescription: "sale", sections: { maintenance: true, parts: false, expenses: false, documents: false, damageIncidents: false, health: false, ownershipHistory: false, photos: false, selectedDocumentIds: [], selectedPhotoPaths: [] },
    }, ownerB);
    expect(listing.status).toBe(201);
    expect((await call("POST", `/motorcycles/${target.id}/sale-listings/${listing.body.listingId}/activate`, { operationId: `phase12-sale-activate-${sequence}`, expectedRevision: listing.body.revision }, ownerB)).status).toBe(200);
    const sale = await call("GET", `/sale/${listing.body.credential}.json`, undefined, "");
    expect(sale.status).toBe(200);
    expect(sale.body.status).toBe("ACTIVE");
    expect(Array.isArray(sale.body.sections?.maintenance)).toBe(true);
    expect(sale.body.sections.maintenance[0]).toMatchObject({ provenance: "WORKSHOP_ASSOCIATED", workshopId: workshop.workshopId });
    // Rate-limit enumeration only after all QR-dependent scenarios have run.
    for (let i = 0; i < 61; i++) await call("GET", `/workshops/qr/RAHAL-WQR-${"A".repeat(43)}`, undefined, "");
    expect((await call("GET", `/workshops/qr/RAHAL-WQR-${"B".repeat(43)}`, undefined, "")).status).toBe(429);
  });

  it("does not allow generic maintenance-record mutations to create or upgrade workshop verification", async () => {
    const target = await bike();
    const id = randomUUID();
    const created = await call("POST", `/motorcycles/${target.id}/maintenance-records`, {
      id, completedMileage: 0, completedAt: "2024-01-01T00:00:00.000Z",
      providerName: "Owner", verification: "WORKSHOP_VERIFIED",
    });
    expect(created.status).toBe(400);
    expect((await sql("select count(*)::int as n from maintenance_records where id=$1", [id]))[0].n).toBe(0);

    expect((await call("PUT", `/motorcycles/${target.id}/maintenance-records/${id}`, {
      verification: "WORKSHOP_VERIFIED",
    })).status).toBe(404);

    const ordinary = await call("POST", `/motorcycles/${target.id}/maintenance-records`, {
      id, completedMileage: 0, completedAt: "2024-01-01T00:00:00.000Z",
      providerName: "Owner", verification: "owner_recorded",
    });
    expect(ordinary.status).toBe(400);
    expect((await sql("select count(*)::int as n from maintenance_records where id=$1", [id]))[0].n).toBe(0);

    const fact = await maintenanceFact(target.id);
    const record = await completeSelfReported(target.id, fact);
    const upgraded = await call("PATCH", `/motorcycles/${target.id}/maintenance-records/${record.id}`, {
      expectedRevision: 1, verification: "WORKSHOP_VERIFIED",
    });
    expect(upgraded).toMatchObject({ status: 409, body: { code: "PHASE7_MAINTENANCE_IMMUTABLE" } });
    expect((await sql("select verification,provenance,workshop_id from maintenance_records where id=$1", [record.id]))[0])
      .toMatchObject({ verification: "owner_recorded", provenance: "SELF_REPORTED", workshop_id: null });

    // Authoritative completions cannot be removed through a generic route.
    expect((await call("DELETE", `/motorcycles/${target.id}/maintenance-records/${record.id}`, {
      expectedRevision: 1, verification: "WORKSHOP_VERIFIED",
    })).status).toBe(409);
    expect((await sql("select count(*)::int as n from maintenance_records where id=$1", [record.id]))[0].n).toBe(1);

    const authoritativeCases = [
      { name: "legacy verified", update: "verification='verified'", value: null },
      { name: "legacy document verified", update: "verification='document_verified'", value: null },
      { name: "authoritative provenance", update: "provenance='DOCUMENT_VERIFIED'", value: null },
      { name: "workshop association", update: "workshop_id=$2,provenance='WORKSHOP_ASSOCIATED'", value: workshopPrivateId },
      { name: "completion identity", update: "completion_operation_id=$2", value: `phase12-authoritative-${++sequence}` },
    ];
    for (const authoritative of authoritativeCases) {
      const authoritativeId = randomUUID();
      // Seed historical rows at the DB boundary; the generic create route
      // deliberately cannot create them under the current contract.
      await sql(`insert into maintenance_records
        (id,motorcycle_id,completed_mileage,completed_at,provider_name,verification,provenance)
        values ($1,$2,0,now(),$3,'owner_recorded','UNKNOWN')`,
      [authoritativeId, target.id, authoritative.name]);
      await sql(
        "insert into sync_entities (owner_id,entity_type,entity_id,revision) values ($1,'maintenance-record',$2,1)",
        [ownerA, authoritativeId],
      );
      await sql(
        `update maintenance_records set ${authoritative.update} where id=$1`,
        authoritative.value === null ? [authoritativeId] : [authoritativeId, authoritative.value],
      );
      const patch = await call("PATCH", `/motorcycles/${target.id}/maintenance-records/${authoritativeId}`, {
        expectedRevision: 1, notes: "must not mutate",
      });
      expect(patch.status, authoritative.name).toBe(409);
      expect(patch.body.code, authoritative.name).toBe("PHASE7_MAINTENANCE_IMMUTABLE");
      const remove = await call("DELETE", `/motorcycles/${target.id}/maintenance-records/${authoritativeId}`, {
        expectedRevision: 1,
      });
      expect(remove.status, authoritative.name).toBe(409);
      expect(remove.body.code, authoritative.name).toBe("PHASE7_MAINTENANCE_IMMUTABLE");
      expect((await sql("select count(*)::int as n from maintenance_records where id=$1", [authoritativeId]))[0].n)
        .toBe(1);
    }
  });

  it("accepts SELF_REPORTED and WORKSHOP_ASSOCIATED history provenance filters", async () => {
    const target = await bike();
    const selfId = randomUUID();
    await sql(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,verification,provenance,performed_work)
      values ($1,$2,0,now(),'owner_recorded','SELF_REPORTED','Self reported service')`, [selfId, target.id]);
    const associated = await associatedRecord(target.id);

    const self = await call("GET", `/motorcycles/${target.id}/history?eventType=MAINTENANCE&provenance=SELF_REPORTED`);
    expect(self.status).toBe(200);
    expect(self.body.events).toHaveLength(1);
    expect(self.body.events[0]).toMatchObject({ provenance: "SELF_REPORTED" });
    expect(self.body.events[0].eventId).toContain(createHash("md5").update(`MAINTENANCE:${selfId}`).digest("hex"));
    const workshopHistory = await call("GET", `/motorcycles/${target.id}/history?eventType=MAINTENANCE&provenance=WORKSHOP_ASSOCIATED`);
    expect(workshopHistory.status).toBe(200);
    expect(workshopHistory.body.events).toHaveLength(1);
    expect(workshopHistory.body.events[0].provenance).toBe("WORKSHOP_ASSOCIATED");
    expect(workshopHistory.body.events[0].eventId).toContain(createHash("md5").update(`MAINTENANCE:${associated.id}`).digest("hex"));
  });

  it("enforces workshop provenance and preserves legacy UNKNOWN verified rows at the database boundary", async () => {
    const target = await bike();
    for (const provenance of ["WORKSHOP_ASSOCIATED", "WORKSHOP_VERIFIED"]) {
      await expect(sql(`insert into maintenance_records
        (id,motorcycle_id,completed_mileage,completed_at,verification,provenance,workshop_id)
        values ($1,$2,0,now(),'owner_recorded',$3,null)`, [randomUUID(), target.id, provenance])).rejects.toThrow();
    }
    const legacyId = randomUUID();
    await sql(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,verification,provenance,workshop_id)
      values ($1,$2,0,now(),'verified','UNKNOWN',null)`, [legacyId, target.id]);
    expect((await sql("select verification,provenance,workshop_id from maintenance_records where id=$1", [legacyId]))[0])
      .toMatchObject({ verification: "verified", provenance: "UNKNOWN", workshop_id: null });
  });

  it("projects useful ownership continuity while excluding private, local, and operation fields", async () => {
    const target = await bike();
    const ids = {
      ride: randomUUID(), schedule: randomUUID(), maintenance: "",
      fuel: randomUUID(), expense: randomUUID(), part: randomUUID(), document: randomUUID(),
    };
    expect((await call("POST", `/motorcycles/${target.id}/rides`, {
      id: ids.ride, startedAt: "2024-01-01T00:00:00.000Z", endedAt: "2024-01-01T01:00:00.000Z",
      distanceKm: 12, durationSeconds: 3600, averageSpeedKmh: 12, maxSpeedKmh: 30,
      route: [{ latitude: 31.9, longitude: 35.9 }], startLocation: { city: "Amman" },
      endLocation: { city: "Madaba" }, clientRequestId: `phase12-route-${sequence}`,
    })).status).toBe(201);
    expect((await call("POST", `/motorcycles/${target.id}/maintenance-schedules`, {
      id: ids.schedule, name: "Oil service", mileageInterval: 5000,
    })).status).toBe(201);
    const fact = await maintenanceFact(target.id);
    ids.maintenance = (await completeSelfReported(target.id, fact, "private note")).id;
    expect((await call("POST", `/motorcycles/${target.id}/fuel-logs`, {
      id: ids.fuel, liters: 10, price: 1.5, mileage: 0, fuelType: "petrol",
      recordedAt: "2024-01-01T00:00:00.000Z",
    })).status).toBe(201);
    expect((await call("POST", `/motorcycles/${target.id}/expenses`, {
      id: ids.expense, category: "service", amount: 42, mileage: 0,
      description: "Useful continuity", occurredAt: "2024-01-01T00:00:00.000Z",
    })).status).toBe(201);
    expect((await call("POST", `/motorcycles/${target.id}/parts`, {
      id: ids.part, name: "Oil filter", brand: "Honda", partNumber: "OF-1",
      installedAt: "2024-01-01T00:00:00.000Z", installedMileage: 0, price: 12, notes: "Keep",
    })).status).toBe(201);
    await sql(`insert into motorcycle_documents
      (id,motorcycle_id,document_type,name,storage_key,mime_type,is_private)
      values ($1,$2,'manual','Service manual',$3,'application/pdf',true)`, [
      ids.document, target.id, "private/phase12-transfer/service-manual.pdf",
    ]);
    expect((await call("POST", `/motorcycles/${target.id}/history/events`, {
      operationId: `phase12-transfer-history-${++sequence}`, eventType: "NOTE",
      title: "Transfer note", description: "Useful service context",
    })).status).toBe(201);

    const transfer = await call("POST", `/motorcycles/${target.id}/transfer-credentials`, {
      operationId: `phase12-transfer-projection-${++sequence}`, expiresInMinutes: 30,
    }, ownerA);
    expect(transfer.status).toBe(201);
    expect((await call("POST", `/ownership/transfers/${transfer.body.credentialId}/confirm`, {
      credential: transfer.body.credential, operationId: `phase12-transfer-projection-confirm-${sequence}`,
    }, ownerB)).status).toBe(200);

    const changes = await sql(`select entity_type,payload from sync_changes
      where owner_id=$1
        and (entity_id=$2 or payload->>'motorcycleId'=$2)
        and payload is not null`, [ownerB, target.id]);
    const payloads = changes.map((row) => row.payload);
    expect(payloads.some((payload) => payload.name === "Oil service")).toBe(true);
    expect(payloads.some((payload) => Number(payload.distanceKm) === 12)).toBe(true);
    expect(payloads.some((payload) => payload.title === "Transfer note")).toBe(true);
    const serialized = JSON.stringify(payloads);
    for (const forbidden of [
      "receiptUrl", "notes", "cost", "clientRequestId", "operationId", "route",
      "startLocation", "endLocation", "storageKey", "photoUrl", "attachmentObjectPaths",
      "createdBy", "operationHash",
    ]) expect(serialized).not.toContain(`"${forbidden}"`);
  });

  it("serializes completion against QR lifecycle mutations in workshop-then-credential lock order", async () => {
    const target = await bike();
    const fact = await maintenanceFact(target.id);
    const issued = await call("POST", `/workshops/${workshop.workshopId}/qr`, undefined, operator);
    expect(issued.status).toBe(201);
    const credentialHash = createHash("sha256").update(issued.body.credential).digest("hex");
    const workshopRow = (await sql("select id from workshops where public_id=$1", [workshop.workshopId]))[0].id;
    const first = await pool.connect();
    const second = await pool.connect();
    try {
      await first.query("begin");
      await first.query("select id from workshops where id=$1 for update", [workshopRow]);
      await first.query("select id from workshop_qr_credentials where credential_hash=$1 for update", [credentialHash]);
      await second.query("begin");
      await second.query("set local lock_timeout = '100ms'");
      await expect(second.query("select id from workshops where id=$1 for update nowait", [workshopRow])).rejects.toMatchObject({ code: "55P03" });
      await second.query("rollback");
      await first.query("rollback");
    } finally {
      first.release();
      second.release();
    }

    const completion = {
      operationId: `phase12-lifecycle-revoke-${++sequence}`, ruleId: fact.item.ruleId, ruleKey: fact.item.ruleKey,
      eventKey: fact.item.eventKey, expectedRevision: fact.overview.body.motorcycle.revision,
      applicability: fact.overview.body.applicability, completionDate: "2024-01-01T00:00:00.000Z",
      completionMileage: 0, performedWork: "Inspection", workshopQrCredential: issued.body.credential,
    };
    expect((await call("DELETE", `/workshops/${workshop.workshopId}/qr/${issued.body.credentialId}`, undefined, operator)).status).toBe(200);
    expect((await call("POST", `/motorcycles/${target.id}/maintenance/complete`, completion)).status).toBe(400);

    const rotatedTarget = await bike();
    const rotatedFact = await maintenanceFact(rotatedTarget.id);
    const secondIssued = await call("POST", `/workshops/${workshop.workshopId}/qr`, undefined, operator);
    expect(secondIssued.status).toBe(201);
    const rotatedCompletion = {
      operationId: `phase12-lifecycle-rotate-${++sequence}`, ruleId: rotatedFact.item.ruleId, ruleKey: rotatedFact.item.ruleKey,
      eventKey: rotatedFact.item.eventKey, expectedRevision: rotatedFact.overview.body.motorcycle.revision,
      applicability: rotatedFact.overview.body.applicability, completionDate: "2024-01-01T00:00:00.000Z",
      completionMileage: 0, performedWork: "Inspection", workshopQrCredential: secondIssued.body.credential,
    };
    expect((await call("POST", `/workshops/${workshop.workshopId}/qr/rotate`, undefined, operator)).status).toBe(201);
    expect((await call("POST", `/motorcycles/${rotatedTarget.id}/maintenance/complete`, rotatedCompletion)).status).toBe(400);
  });

  it("restricts a pending workshop admin and retains workshop evidence until approved disposition", async () => {
    const before = await sql(`select
      (select count(*)::int from workshop_admins where user_id=$1) as admins,
      (select count(*)::int from workshop_qr_credentials where created_by=$1) as created,
      (select count(*)::int from workshop_qr_credentials where workshop_id=$2) as credentials,
      (select count(*)::int from maintenance_records where workshop_id=$2) as evidence`, [operator, workshopPrivateId]);
    expect(before[0].admins).toBeGreaterThan(0);
    expect(before[0].created).toBeGreaterThan(0);
    expect(before[0].credentials).toBeGreaterThan(0);
    expect(before[0].evidence).toBeGreaterThan(0);

    const verify = vi.spyOn(deletionIdentity, "verify").mockReturnValue(true);
    const revoke = vi.spyOn(deletionIdentity, "revokeBefore").mockResolvedValue();
    try {
      const accepted = await call("POST", "/account/deletion", {
        confirmation: DELETION_CONFIRMATION, disclosureVersion: DELETION_DISCLOSURE_VERSION,
      }, operator);
      expect(accepted).toMatchObject({ status: 202, body: { request: {
        lifecycleState: "DELETION_PENDING", canCancel: true, deletionComplete: false,
      } } });
      expect(await call("POST", `/workshops/${workshop.workshopId}/qr/rotate`, undefined, operator))
        .toMatchObject({ status: 423, body: { code: "ACCOUNT_DELETION_PENDING" } });
      const expired = await expireAccountDeletionFixture(await import("@workspace/db"), operator);
      expect(expired).toMatchObject({ deletionComplete: false, canCancel: false });
      expect(expired.operations).toEqual(expect.arrayContaining([
        expect.objectContaining({ category: "shared_history_and_media", status: "BLOCKED" }),
      ]));
    } finally { verify.mockRestore(); revoke.mockRestore(); }
    expect((await sql("select count(*)::int as n from rahal_users where id=$1", [operator]))[0].n).toBe(1);
    expect((await sql("select count(*)::int as n from workshop_admins where user_id=$1", [operator]))[0].n).toBe(before[0].admins);
    expect((await sql("select count(*)::int as n from workshop_qr_credentials where created_by=$1", [operator]))[0].n).toBe(before[0].created);
    expect((await sql("select count(*)::int as n from workshop_qr_credentials where workshop_id=$1", [workshopPrivateId]))[0].n)
      .toBe(before[0].credentials);
    expect((await sql("select count(*)::int as n from maintenance_records where workshop_id=$1", [workshopPrivateId]))[0].n)
      .toBe(before[0].evidence);
    expect((await sql("select count(*)::int as n from workshops where id=$1", [workshopPrivateId]))[0].n).toBe(1);
  });
});