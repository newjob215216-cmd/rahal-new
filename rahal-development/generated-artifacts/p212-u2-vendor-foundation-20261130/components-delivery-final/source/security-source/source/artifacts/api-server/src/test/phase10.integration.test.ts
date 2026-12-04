import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";

type ApiResponse = { status: number; body: any; headers: Headers };
type RawResponse = { status: number; text: string; headers: Headers };

/**
 * Phase 10 deliberately uses the same disposable PostgreSQL harness as the
 * earlier phases.  Passport rows are only settings and an ownership epoch;
 * every public assertion therefore exercises composition from live source
 * records rather than a mocked/snapshotted passport document.
 */
describe("Phase 10 real PostgreSQL Motorcycle Passport A–X", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, body?: unknown, user?: string, requestHeaders?: Record<string, string>) => Promise<ApiResponse>;
  let raw: (method: string, path: string, body?: unknown, user?: string, requestHeaders?: Record<string, string>) => Promise<RawResponse>;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;
  let sequence = 0;
  const ownerA = "phase10-owner-a";
  const ownerB = "phase10-owner-b";

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    raw = async (method, path, body, user = ownerA, requestHeaders = {}) => {
      const headers: Record<string, string> = { ...(user ? fixture.auth(user) : {}), ...requestHeaders };
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, text: await response.text(), headers: response.headers };
    };
    call = async (method, path, body, user = ownerA, requestHeaders = {}) => {
      const response = await raw(method, path, body, user, requestHeaders);
      let bodyValue: unknown = null;
      try { bodyValue = JSON.parse(response.text); } catch { /* HTML response */ }
      return { ...response, body: bodyValue };
    };
    for (const user of [ownerA, ownerB]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@phase10.invalid` }, user)).status).toBe(200);
    }
  });

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  async function bike(user = ownerA, identity: Record<string, unknown> = {}) {
    const id = `phase10-bike-${++sequence}`;
    const response = await call("POST", "/motorcycles", {
      ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb500-2020", model: "CB500" }), id,
      engineSize: "500 cc", currentMileage: 1_234, ...identity,
    }, user);
    expect(response, JSON.stringify(response.body)).toMatchObject({ status: 201 });
    return { id, ...response.body };
  }

  const sectionDefaults = {
    maintenance: false, parts: false, expenses: false, documents: false,
    damageIncidents: false, health: false, ownershipHistory: false, photos: false,
    selectedDocumentIds: [] as string[], selectedPhotoPaths: [] as string[],
  };
  function completeSections(overrides: Record<string, unknown> = {}) {
    return { ...sectionDefaults, ...overrides };
  }
  async function share(motorcycleId: string, settings: Record<string, unknown> = {}, operationId = `share-${++sequence}`) {
    const { profile = "PASSPORT_BASIC", expiresAt, expiresInDays, ...sections } = settings;
    const response = await call("POST", `/motorcycles/${motorcycleId}/passport/shares`, {
      operationId, profile, sections: completeSections(sections), ...(expiresAt === undefined ? {} : { expiresAt }), ...(expiresInDays === undefined ? {} : { expiresInDays }),
    });
    expect(response, JSON.stringify(response.body)).toMatchObject({ status: 201 });
    return response.body;
  }

  async function document(motorcycleId: string, name: string, isPrivate = true) {
    const id = randomUUID();
    await sql(`insert into motorcycle_documents
      (id,motorcycle_id,document_type,name,storage_key,mime_type,is_private)
      values ($1,$2,'RECEIPT',$3,$4,'application/pdf',$5)`,
    [id, motorcycleId, name, `/objects/phase10-${id}`, isPrivate]);
    return id;
  }

  async function maintenance(motorcycleId: string, verification = "owner_recorded") {
    await sql(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,provider_name,verification,performed_work)
      values ($1,$2,1000,'2025-01-01T00:00:00.000Z','Phase 10 Workshop',$3,'Oil and filter service')`,
    [randomUUID(), motorcycleId, verification]);
  }

  it("A: creates a server-authoritative share with a one-time random credential", async () => {
    const target = await bike();
    const created = await share(target.id, { maintenance: true });
    expect(created).toMatchObject({ profile: "PASSPORT_BASIC", tokenAvailable: true });
    expect(created.token).toMatch(/^RAHAL-PASSPORT-[A-Za-z0-9_-]{43}$/);
    expect(created.publicShareId).toMatch(/^RPS-[A-Za-z0-9_-]{16,32}$/);
    expect(created.canonicalUrl).toContain(`/passport/`);
    expect(created.canonicalUrl).toContain(`share=${created.publicShareId}`);
    expect(created.canonicalUrl).not.toContain(created.token);
    expect(created.shareId).not.toBe(target.id);
  });

  it("A1: resolves the short public URL while retaining legacy credential compatibility", async () => {
    const target = await bike();
    const created = await share(target.id, { maintenance: true });
    const short = await call("GET", `/passport/s/${created.publicShareId}.json`, undefined, "");
    const legacy = await call("GET", `/passport/${created.token}.json`, undefined, "");
    expect(short.status).toBe(200);
    expect(short.body).toEqual(legacy.body);
    expect(JSON.stringify(short.body)).not.toContain(created.token);
    const shortPage = await raw("GET", `/passport/s/${created.publicShareId}`, undefined, "");
    expect(shortPage.status).toBe(200);
    expect(shortPage.text).toContain(`rahal://passport/share/${created.publicShareId}`);
  });

  it("A2: resolves migration-backfilled 20-character public share identifiers", async () => {
    const target = await bike();
    const created = await share(target.id, { maintenance: true });
    const migratedPublicId = "RPS-abcdefghijklmnopqrst";
    const migratedShareId = randomUUID();
    await sql(
      `insert into motorcycle_passport_shares
        (id,motorcycle_id,ownership_epoch,created_by,operation_id,public_share_id,token_hash,profile,
         maintenance,parts,expenses,documents,damage_incidents,health,ownership_history,photos,
         selected_document_ids,selected_photo_paths,expires_at,expires_in_days)
       select $1,motorcycle_id,ownership_epoch,created_by,$2,$3,$4,profile,
         maintenance,parts,expenses,documents,damage_incidents,health,ownership_history,photos,
         selected_document_ids,selected_photo_paths,expires_at,expires_in_days
       from motorcycle_passport_shares where id=$5`,
      [migratedShareId, `migrated-${randomUUID()}`, migratedPublicId, "f".repeat(64), created.shareId],
    );

    const json = await call("GET", `/passport/s/${migratedPublicId}.json`, undefined, "");
    expect(json.status).toBe(200);
    expect(json.body.publicShareId).toBe(migratedPublicId);
    const page = await raw("GET", `/passport/s/${migratedPublicId}`, undefined, "");
    expect(page.status).toBe(200);
    expect(page.text).toContain(`rahal://passport/share/${migratedPublicId}`);
  });

  it("B: lets the current owner preview and retrieve share metadata", async () => {
    const target = await bike();
    const preview = await call("GET", `/motorcycles/${target.id}/passport/preview`);
    const shares = await call("GET", `/motorcycles/${target.id}/passport/shares`);
    expect(preview).toMatchObject({ status: 200, body: { identity: { publicId: target.rahalMotorcycleId }, attribution: expect.any(String) } });
    expect(shares).toMatchObject({ status: 200, body: expect.any(Array) });
    expect(shares.body.every((row: any) => row.tokenAvailable === false && !row.token)).toBe(true);
  });

  it("C: independently filters every section and honors basic/full/private profiles", async () => {
    const target = await bike();
    await maintenance(target.id);
    await document(target.id, "selected-receipt.pdf");
    const selected = await sql("select id from motorcycle_documents where motorcycle_id=$1", [target.id]);
    expect((await call("GET", `/motorcycles/${target.id}/health`)).status).toBe(200);
    const full = await share(target.id, {
      profile: "PASSPORT_FULL", maintenance: true, parts: true, expenses: true,
      documents: true, damageIncidents: true, health: true, ownershipHistory: true,
      photos: true, selectedDocumentIds: [selected[0].id],
    });
    const publicFull = await call("GET", `/passport/${full.token}.json`, undefined, "");
    expect(publicFull.status).toBe(200);
    expect(publicFull.body.sections).toEqual(expect.objectContaining({
      maintenance: expect.any(Array), parts: expect.any(Array), expenses: expect.any(Array),
      documents: expect.any(Array), damageIncidents: expect.any(Array), health: expect.any(Object),
      ownershipHistory: expect.any(Object), photos: expect.any(Array), history: expect.any(Array),
    }));
    const basic = await share(target.id, { profile: "PASSPORT_BASIC", maintenance: false, parts: false, health: false });
    const publicBasic = await call("GET", `/passport/${basic.token}.json`, undefined, "");
    expect(publicBasic.body.sections).not.toHaveProperty("maintenance");
    expect(publicBasic.body.sections).not.toHaveProperty("health");

    // Profiles are labels only. An explicit all-false sections object must
    // create a share that exposes no optional data, even for FULL.
    const allFalse = await share(target.id, { profile: "PASSPORT_FULL" });
    const allFalseView = await call("GET", `/passport/${allFalse.token}.json`, undefined, "");
    expect(allFalseView.body.sections).toEqual({});

    // Create requires the complete explicit sections contract; PRIVATE is an
    // owner-preview label and cannot become a bearer share.
    const omittedSections = await call("POST", `/motorcycles/${target.id}/passport/shares`, {
      operationId: `phase10-omitted-sections-${sequence}`, profile: "PASSPORT_BASIC",
    });
    const incompleteSections = await call("POST", `/motorcycles/${target.id}/passport/shares`, {
      operationId: `phase10-incomplete-sections-${sequence}`, profile: "PASSPORT_BASIC",
      sections: { maintenance: true },
    });
    const privateProfile = await call("POST", `/motorcycles/${target.id}/passport/shares`, {
      operationId: `phase10-private-create-${sequence}`, profile: "PRIVATE", sections: completeSections(),
    });
    expect(omittedSections.status).toBe(400);
    expect(incompleteSections.status).toBe(400);
    expect(privateProfile.status).toBe(400);

    const patchPartial = await call("PATCH", `/motorcycles/${target.id}/passport/shares/${allFalse.shareId}`, {
      sections: { maintenance: true },
    });
    expect(patchPartial.status).toBe(200);
    const afterPartial = (await call("GET", `/motorcycles/${target.id}/passport/shares`)).body
      .find((row: any) => row.shareId === allFalse.shareId);
    expect(afterPartial.settings).toEqual(completeSections({ maintenance: true }));

    const exactSections = completeSections({
      parts: true, documents: true, selectedDocumentIds: [selected[0].id],
    });
    const patchExact = await call("PATCH", `/motorcycles/${target.id}/passport/shares/${allFalse.shareId}`, {
      profile: "PASSPORT_BASIC", sections: exactSections,
    });
    expect(patchExact.status).toBe(200);
    const afterExact = (await call("GET", `/motorcycles/${target.id}/passport/shares`)).body
      .find((row: any) => row.shareId === allFalse.shareId);
    expect(afterExact).toMatchObject({ profile: "PASSPORT_BASIC", settings: exactSections });
    const privateUpdate = await call("PATCH", `/motorcycles/${target.id}/passport/shares/${allFalse.shareId}`, { profile: "PRIVATE" });
    expect(privateUpdate.status).toBe(400);
  });

  it("bounds composed section payloads and does not duplicate source records", async () => {
    const target = await bike();
    const sourceCount = Number((await sql("select count(*)::int as count from maintenance_records where motorcycle_id=$1", [target.id]))[0].count);
    for (let index = 0; index < 105; index += 1) {
      await maintenance(target.id);
    }
    const created = await share(target.id, { maintenance: true });
    const response = await call("GET", `/passport/${created.token}.json`, undefined, "");
    expect(response.status).toBe(200);
    expect(response.body.sections.maintenance).toHaveLength(100);
    expect(JSON.stringify(response.body).length).toBeLessThan(250_000);
    expect(Number((await sql("select count(*)::int as count from maintenance_records where motorcycle_id=$1", [target.id]))[0].count))
      .toBe(sourceCount + 105);
    expect((await sql("select count(*)::int as count from motorcycle_passport_shares where id=$1", [created.shareId]))[0].count).toBe(1);
  });

  it("D: expires shares and returns the same unavailable response", async () => {
    const target = await bike();
    const created = await share(target.id, { expiresInDays: 1 });
    await sql("update motorcycle_passport_shares set created_at=now()-interval '2 seconds', expires_at=now()-interval '1 second' where id=$1", [created.shareId]);
    const response = await call("GET", `/passport/${created.token}.json`, undefined, "");
    expect(response).toMatchObject({ status: 404, body: { code: "PASSPORT_UNAVAILABLE" } });
  });

  it("E: revokes a share and prevents subsequent public reads", async () => {
    const target = await bike();
    const created = await share(target.id);
    const revoked = await call("DELETE", `/motorcycles/${target.id}/passport/shares/${created.shareId}`, undefined, ownerA);
    expect(revoked).toMatchObject({ status: 200, body: { status: "REVOKED" } });
    expect((await call("GET", `/passport/${created.token}.json`, undefined, "")).status).toBe(404);
  });

  it("F: uses high-entropy credentials and stores only a digest", async () => {
    const target = await bike();
    const first = await share(target.id);
    const second = await share(target.id);
    expect(first.token).not.toBe(second.token);
    const rows = await sql("select token_hash from motorcycle_passport_shares where motorcycle_id=$1", [target.id]);
    expect(rows.every((row) => !String(row.token_hash).includes(first.token) && !String(row.token_hash).includes(second.token))).toBe(true);
    expect(rows.every((row) => /^[a-f0-9]{64}$/.test(row.token_hash))).toBe(true);
  });

  it("G: denies a different owner without disclosing the motorcycle", async () => {
    const target = await bike(ownerA);
    const response = await call("GET", `/motorcycles/${target.id}/passport/preview`, undefined, ownerB);
    expect(response).toMatchObject({ status: 404, body: { code: "MOTORCYCLE_NOT_FOUND" } });
  });

  it("H: serves both public JSON and escaped read-only HTML", async () => {
    const target = await bike(ownerA, {
      configurationId: "test-catalog-html-honda-2020",
      manufacturer: "<Honda>", model: 'CB"><script>alert(1)</script>', modelYear: 2020,
    });
    const created = await share(target.id);
    const json = await call("GET", `/passport/${created.token}.json`, undefined, "");
    const htmlAccept = await call("GET", `/passport/${created.token}.json`, undefined, "", { accept: "text/html" });
    const page = await raw("GET", `/passport/${created.token}/page`, undefined, "");
    expect(json.status).toBe(200);
    expect(htmlAccept.status).toBe(200);
    expect(htmlAccept.body).toEqual(json.body);
    expect(page).toMatchObject({ status: 200 });
    expect(page.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(page.headers.get("x-content-type-options")).toBe("nosniff");
    expect(page.headers.get("x-frame-options")).toBe("DENY");
    expect(page.headers.get("referrer-policy")).toBe("no-referrer");
    expect(page.text).toContain("&lt;Honda&gt;");
    expect(page.text).not.toContain("<script>alert");
  });

  it("I: never grants edit or ownership privileges through public access", async () => {
    const target = await bike();
    const created = await share(target.id);
    expect((await call("PATCH", `/passport/${created.token}.json`, { model: "changed" }, "")).status).toBe(404);
    expect((await call("POST", `/passport/${created.token}.json`, { ownerId: ownerB }, "")).status).toBe(404);
    expect((await call("GET", `/motorcycles/${target.id}`, undefined, ownerB)).status).toBe(404);
    const generatedClient = await readFile(new URL("../../../../lib/api-client-react/src/generated/api.ts", import.meta.url), "utf8");
    expect(generatedClient).not.toMatch(/useGetPublicMotorcyclePassport(?:<|\()/);
    expect(generatedClient).not.toMatch(/useGetPublicMotorcyclePassportPage(?:<|\()/);
    expect(generatedClient).toContain("useGetPublicMotorcyclePassportByPublicShareId");
  });

  it("J: redacts private fields, internal IDs, storage paths, location, and PII", async () => {
    const target = await bike(ownerA, { nickname: "PRIVATE_NICKNAME", vin: "PRIVATE_VIN" });
    const created = await share(target.id);
    const response = await call("GET", `/passport/${created.token}.json`, undefined, "");
    const serialized = JSON.stringify(response.body);
    expect(serialized).not.toContain("PRIVATE_NICKNAME");
    expect(serialized).not.toContain("PRIVATE_VIN");
    expect(serialized).not.toContain(target.id);
    expect(serialized).not.toMatch(/\/objects\/|storageKey|ownerId|location|latitude|longitude/i);
    expect(response.body.identity.publicId).toBe(target.rahalMotorcycleId);
  });

  it("K: includes only explicitly selected authorized documents and never their paths", async () => {
    const target = await bike();
    const included = await document(target.id, "included.pdf");
    await document(target.id, "private-not-selected.pdf");
    const created = await share(target.id, { documents: true, selectedDocumentIds: [included] });
    const response = await call("GET", `/passport/${created.token}.json`, undefined, "");
    expect(response.body.sections.documents).toEqual([{ type: "RECEIPT", name: "included.pdf", mimeType: "application/pdf" }]);
    expect(JSON.stringify(response.body)).not.toContain("/objects/");
  });

  it("L: composes the existing Phase 9 authoritative health calculation", async () => {
    const target = await bike();
    const preexisting = await call("GET", `/motorcycles/${target.id}/health`);
    expect(preexisting.status).toBe(200);
    const beforeSnapshots = Number((await sql("select count(*)::int as count from health_snapshots where motorcycle_id=$1", [target.id]))[0].count);
    const beforeMaintenance = Number((await sql("select count(*)::int as count from maintenance_records where motorcycle_id=$1", [target.id]))[0].count);
    const beforeHistory = Number((await sql("select count(*)::int as count from motorcycle_history_events where motorcycle_id=$1", [target.id]))[0].count);
    const beforeSources = {
      categories: Number((await sql("select count(*)::int as count from health_category_results where snapshot_id in (select id from health_snapshots where motorcycle_id=$1)", [target.id]))[0].count),
      parts: Number((await sql("select count(*)::int as count from parts where motorcycle_id=$1", [target.id]))[0].count),
      expenses: Number((await sql("select count(*)::int as count from expenses where motorcycle_id=$1", [target.id]))[0].count),
      documents: Number((await sql("select count(*)::int as count from motorcycle_documents where motorcycle_id=$1", [target.id]))[0].count),
      rides: Number((await sql("select count(*)::int as count from rides where motorcycle_id=$1", [target.id]))[0].count),
      fuel: Number((await sql("select count(*)::int as count from fuel_logs where motorcycle_id=$1", [target.id]))[0].count),
    };
    const created = await share(target.id, { health: true });
    const beforeAudits = Number((await sql("select count(*)::int as count from audit_logs where motorcycle_id=$1", [target.id]))[0].count);
    const response = await call("GET", `/passport/${created.token}.json`, undefined, "");
    expect(response).toMatchObject({ status: 200, body: { sections: { health: expect.objectContaining({ calculationVersion: expect.any(String) }) } } });
    expect(Number((await sql("select count(*)::int as count from health_snapshots where motorcycle_id=$1", [target.id]))[0].count)).toBe(beforeSnapshots);
    expect(Number((await sql("select count(*)::int as count from audit_logs where motorcycle_id=$1", [target.id]))[0].count)).toBe(beforeAudits);
    expect(Number((await sql("select count(*)::int as count from maintenance_records where motorcycle_id=$1", [target.id]))[0].count)).toBe(beforeMaintenance);
    expect(Number((await sql("select count(*)::int as count from motorcycle_history_events where motorcycle_id=$1", [target.id]))[0].count)).toBe(beforeHistory);
    expect(Number((await sql("select count(*)::int as count from health_category_results where snapshot_id in (select id from health_snapshots where motorcycle_id=$1)", [target.id]))[0].count)).toBe(beforeSources.categories);
    expect(Number((await sql("select count(*)::int as count from parts where motorcycle_id=$1", [target.id]))[0].count)).toBe(beforeSources.parts);
    expect(Number((await sql("select count(*)::int as count from expenses where motorcycle_id=$1", [target.id]))[0].count)).toBe(beforeSources.expenses);
    expect(Number((await sql("select count(*)::int as count from motorcycle_documents where motorcycle_id=$1", [target.id]))[0].count)).toBe(beforeSources.documents);
    expect(Number((await sql("select count(*)::int as count from rides where motorcycle_id=$1", [target.id]))[0].count)).toBe(beforeSources.rides);
    expect(Number((await sql("select count(*)::int as count from fuel_logs where motorcycle_id=$1", [target.id]))[0].count)).toBe(beforeSources.fuel);
  });

  it("M: honestly presents absent health when no current-epoch snapshot exists", async () => {
    const target = await bike();
    const created = await share(target.id, { health: true });
    const response = await call("GET", `/passport/${created.token}.json`, undefined, "");
    expect(response.status).toBe(200);
    expect(response.body.sections).not.toHaveProperty("health");
  });

  it("N: uses live Phase 8 history and hides corrected source events", async () => {
    const target = await bike();
    const original = await call("POST", `/motorcycles/${target.id}/history/events`, {
      operationId: `phase10-damage-${sequence}`, eventType: "DAMAGE", title: "ORIGINAL_PRIVATE_DAMAGE",
      description: "original", mileage: 100,
    });
    expect(original.status).toBe(201);
    const correction = await call("POST", `/motorcycles/${target.id}/history/events/${original.body.event.eventId}/correction`, {
      operationId: `phase10-correction-${sequence}`, eventType: "DAMAGE", title: "CORRECTED_DAMAGE",
      description: "corrected", mileage: 100, tombstone: true, correctionReason: "Entered in error", expectedRevision: 1,
    });
    expect(correction.status).toBe(201);
    const visibleDamage = await call("POST", `/motorcycles/${target.id}/history/events`, {
      operationId: `phase10-visible-damage-${sequence}`, eventType: "DAMAGE", title: "VISIBLE_DAMAGE",
      description: "visible", mileage: 200,
    });
    expect(visibleDamage.status).toBe(201);
    const note = await call("POST", `/motorcycles/${target.id}/history/events`, {
      operationId: `phase10-note-${sequence}`, eventType: "NOTE", title: "NOT_A_PASSPORT_CATEGORY",
      description: "note", mileage: 300,
    });
    expect(note.status).toBe(201);
    await sql(`insert into parts (id,motorcycle_id,name,brand,installed_at,installed_mileage)
      values ($1,$2,'UNSELECTED_PART','Phase 10','2025-01-02T00:00:00.000Z',400)`, [randomUUID(), target.id]);
    await sql(`insert into expenses (id,motorcycle_id,category,amount,mileage,description,occurred_at)
      values ($1,$2,'UNSELECTED_EXPENSE',12.50,500,'unselected','2025-01-03T00:00:00.000Z')`, [randomUUID(), target.id]);
    await sql(`insert into rides (id,motorcycle_id,started_at,distance_km)
      values ($1,$2,'2025-01-04T00:00:00.000Z',10.0)`, [randomUUID(), target.id]);
    await sql(`insert into fuel_logs (id,motorcycle_id,liters,price,mileage,fuel_type,recorded_at)
      values ($1,$2,5.0,10.0,600,'UNLEADED','2025-01-05T00:00:00.000Z')`, [randomUUID(), target.id]);
    const created = await share(target.id, { damageIncidents: true });
    const response = await call("GET", `/passport/${created.token}.json`, undefined, "");
    expect(JSON.stringify(response.body)).not.toContain("ORIGINAL_PRIVATE_DAMAGE");
    expect(response.body.sections.damageIncidents).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: "DAMAGE" }),
    ]));
    expect(response.body.sections.history.every((row: any) => row.category === "damageIncidents")).toBe(true);
    expect(JSON.stringify(response.body)).not.toMatch(/NOTE|RIDE|FUEL|UNSELECTED_PART|UNSELECTED_EXPENSE/);
  });

  it("O: preserves exact source provenance without upgrading owner evidence", async () => {
    const target = await bike();
    await maintenance(target.id, "document_verified");
    const created = await share(target.id, { maintenance: true });
    const response = await call("GET", `/passport/${created.token}.json`, undefined, "");
    expect(response.body.sections.maintenance[0].provenance).toBe("DOCUMENT_VERIFIED");
  });

  it("P: permits the new owner to manage shares after ownership transfer", async () => {
    const target = await bike(ownerA);
    const transfer = await call("POST", `/motorcycles/${target.id}/transfer-credentials`, {
      operationId: `phase10-transfer-${++sequence}`, expiresInMinutes: 30,
    }, ownerA);
    expect(transfer.status).toBe(201);
    const completed = await call("POST", `/ownership/transfers/${transfer.body.credentialId}/confirm`, {
      credential: transfer.body.credential, operationId: `phase10-confirm-${sequence}`,
    }, ownerB);
    expect(completed.status).toBe(200);
    expect((await call("POST", `/motorcycles/${target.id}/passport/shares`, {
      operationId: `phase10-new-owner-share-${sequence}`, profile: "PASSPORT_BASIC", sections: completeSections(),
    }, ownerB)).status).toBe(201);
  });

  it("Q: invalidates old-owner shares on transfer without disclosing their records", async () => {
    const target = await bike(ownerA);
    const oldShare = await share(target.id, {}, `phase10-old-share-${++sequence}`);
    const transfer = await call("POST", `/motorcycles/${target.id}/transfer-credentials`, {
      operationId: `phase10-transfer-q-${sequence}`, expiresInMinutes: 30,
    }, ownerA);
    await call("POST", `/ownership/transfers/${transfer.body.credentialId}/confirm`, {
      credential: transfer.body.credential, operationId: `phase10-confirm-q-${sequence}`,
    }, ownerB);
    const response = await call("GET", `/passport/${oldShare.token}.json`, undefined, "");
    expect(response).toMatchObject({ status: 404, body: { code: "PASSPORT_UNAVAILABLE" } });
    expect((await call("GET", `/motorcycles/${target.id}/passport/shares`, undefined, ownerA)).status).toBe(404);
  });

  it("R: makes duplicate creates retry-safe and rejects changed idempotent requests", async () => {
    const target = await bike();
    const body = { operationId: `phase10-idempotent-${++sequence}`, profile: "PASSPORT_BASIC", sections: completeSections({ maintenance: true }), expiresInDays: 2 };
    const first = await call("POST", `/motorcycles/${target.id}/passport/shares`, body);
    const replay = await call("POST", `/motorcycles/${target.id}/passport/shares`, body);
    const mismatch = await call("POST", `/motorcycles/${target.id}/passport/shares`, { ...body, sections: completeSections({ maintenance: false }) });
    expect(first.status).toBe(201);
    expect(replay).toMatchObject({ status: 200, body: { shareId: first.body.shareId, tokenAvailable: false } });
    expect(replay.body.token).toBeUndefined();
    expect(mismatch.status).toBe(409);
    expect((await sql("select count(*)::int as count from motorcycle_passport_shares where id=$1", [first.body.shareId]))[0].count).toBe(1);

    const concurrentBody = { operationId: `phase10-concurrent-idempotent-${++sequence}`, profile: "PASSPORT_BASIC", sections: completeSections({ maintenance: true }), expiresInDays: 2 };
    const concurrent = await Promise.all(Array.from({ length: 4 }, () =>
      call("POST", `/motorcycles/${target.id}/passport/shares`, concurrentBody)));
    expect(concurrent.map((response) => response.status).sort()).toEqual([200, 200, 200, 201]);
    expect(new Set(concurrent.map((response) => response.body.shareId)).size).toBe(1);
    expect(concurrent.filter((response) => response.body.tokenAvailable).length).toBe(1);
    expect((await sql("select count(*)::int as count from motorcycle_passport_shares where created_by=$1 and motorcycle_id=$2 and operation_id=$3", [ownerA, target.id, concurrentBody.operationId]))[0].count).toBe(1);
  });

  it("S: serializes concurrent create and revoke operations safely", async () => {
    const target = await bike();
    const creates = await Promise.all([1, 2, 3].map((n) => call("POST", `/motorcycles/${target.id}/passport/shares`, {
      operationId: `phase10-concurrent-create-${sequence}-${n}`, profile: "PASSPORT_BASIC", sections: completeSections(),
    })));
    expect(creates.every((response) => [200, 201].includes(response.status))).toBe(true);
    const created = creates.find((response) => response.status === 201)!.body;
    const revokes = await Promise.all(Array.from({ length: 4 }, () =>
      call("DELETE", `/motorcycles/${target.id}/passport/shares/${created.shareId}`)));
    expect(revokes.every((response) => response.status === 200)).toBe(true);
    expect((await sql("select revoked_at is not null as revoked from motorcycle_passport_shares where id=$1", [created.shareId]))[0].revoked).toBe(true);
  });

  it("T: records share audit events without a plaintext secret", async () => {
    const target = await bike();
    const created = await share(target.id);
    await call("DELETE", `/motorcycles/${target.id}/passport/shares/${created.shareId}`);
    const logs = await sql("select action,before,after from audit_logs where motorcycle_id=$1 and action like 'PASSPORT_SHARE_%' order by created_at", [target.id]);
    expect(logs.map((row) => row.action)).toEqual(expect.arrayContaining(["PASSPORT_SHARE_CREATED", "PASSPORT_SHARE_REVOKED"]));
    expect(JSON.stringify(logs)).not.toContain(created.token);

    const currentEpoch = (await sql("select id from motorcycle_ownerships where motorcycle_id=$1 and status='CURRENT'", [target.id]))[0].id;
    const otherBike = await bike();
    const otherEpoch = (await sql("select id from motorcycle_ownerships where motorcycle_id=$1 and status='CURRENT'", [otherBike.id]))[0].id;
    const insertRaw = (id: string, epoch: string, operationId: string) => sql(`
      insert into motorcycle_passport_shares
        (id,motorcycle_id,ownership_epoch,created_by,operation_id,token_hash,profile,
         maintenance,parts,expenses,documents,damage_incidents,health,ownership_history,photos,
         selected_document_ids,selected_photo_paths)
      values ($1,$2,$3,$4,$5,$6,'PASSPORT_BASIC',false,false,false,false,false,false,false,false,'[]','[]')
    `, [id, target.id, epoch, ownerA, operationId, `phase10-fk-${id}`]);
    await expect(insertRaw(randomUUID(), randomUUID(), `phase10-orphan-epoch-${sequence}`)).rejects.toThrow();
    await expect(insertRaw(randomUUID(), otherEpoch, `phase10-mismatched-epoch-${sequence}`)).rejects.toThrow();
    expect(currentEpoch).not.toBe(otherEpoch);
  });

  it("V: returns uniform non-disclosure for invalid, revoked, expired, and deleted shares", async () => {
    const revokedBike = await bike();
    const revoked = await share(revokedBike.id);
    await call("DELETE", `/motorcycles/${revokedBike.id}/passport/shares/${revoked.shareId}`);
    const expiredBike = await bike();
    const expired = await share(expiredBike.id);
    await sql("update motorcycle_passport_shares set created_at=now()-interval '2 seconds', expires_at=now()-interval '1 second' where id=$1", [expired.shareId]);
    const deletedBike = await bike();
    const deleted = await share(deletedBike.id);
    await call("DELETE", `/motorcycles/${deletedBike.id}`, { expectedRevision: 1 });
    const responses = await Promise.all([
      call("GET", "/passport/RAHAL-PASSPORT-invalid-invalid-invalid-invalid-invalid-invalid-invalid.json", undefined, ""),
      call("GET", `/passport/${revoked.token}.json`, undefined, ""),
      call("GET", `/passport/${expired.token}.json`, undefined, ""),
      call("GET", `/passport/${deleted.token}.json`, undefined, ""),
    ]);
    expect(responses.every((response) => response.status === 404 && response.body.code === "PASSPORT_UNAVAILABLE")).toBe(true);
    expect(new Set(responses.map((response) => JSON.stringify(response.body))).size).toBe(1);
    const invalidHtml = await raw(
      "GET",
      "/passport/RAHAL-PASSPORT-invalid-invalid-invalid-invalid-invalid-invalid-invalid/page",
      undefined,
      "",
      { Accept: "application/json" },
    );
    expect(invalidHtml.status).toBe(404);
    expect(invalidHtml.headers.get("content-type")).toContain("text/html");
    expect(invalidHtml.text).toContain("Passport unavailable");
    expect(invalidHtml.text).not.toContain("RAHAL-PASSPORT-invalid");
  });

  it("W: preserves the permanent rahalMotorcycleId across transfer without making it a bearer", async () => {
    const target = await bike(ownerA);
    const beforeId = target.rahalMotorcycleId;
    const transfer = await call("POST", `/motorcycles/${target.id}/transfer-credentials`, {
      operationId: `phase10-transfer-w-${++sequence}`, expiresInMinutes: 30,
    }, ownerA);
    const completed = await call("POST", `/ownership/transfers/${transfer.body.credentialId}/confirm`, {
      credential: transfer.body.credential, operationId: `phase10-confirm-w-${sequence}`,
    }, ownerB);
    expect(completed.body.motorcycle.rahalMotorcycleId).toBe(beforeId);
    expect((await call("GET", `/passport/${beforeId}.json`, undefined, "")).status).toBe(404);
  });

  it("X: never exposes or reuses transfer credentials through Passport sharing", async () => {
    const target = await bike(ownerA);
    const transfer = await call("POST", `/motorcycles/${target.id}/transfer-credentials`, {
      operationId: `phase10-transfer-x-${++sequence}`, expiresInMinutes: 30,
    }, ownerA);
    const passport = await share(target.id, {}, `phase10-transfer-passport-${sequence}`);
    const publicView = await call("GET", `/passport/${passport.token}.json`, undefined, "");
    expect(JSON.stringify(publicView.body)).not.toContain(transfer.body.credential);
    const completed = await call("POST", `/ownership/transfers/${transfer.body.credentialId}/confirm`, {
      credential: transfer.body.credential, operationId: `phase10-confirm-x-${sequence}`,
    }, ownerB);
    expect(completed.status).toBe(200);
    const reused = await call("POST", `/ownership/transfers/${transfer.body.credentialId}/confirm`, {
      credential: transfer.body.credential, operationId: `phase10-confirm-x-retry-${sequence}`,
    }, ownerA);
    expect([404, 409]).toContain(reused.status);
  });

  it("U: rate-limits repeated public Passport access", async () => {
    const responses = await Promise.all(Array.from({ length: 65 }, () =>
      call("GET", "/passport/RAHAL-PASSPORT-invalid-invalid-invalid-invalid-invalid-invalid-invalid.json", undefined, "")));
    expect(responses.some((response) => response.status === 429)).toBe(true);
    const limited = responses.find((response) => response.status === 429)!;
    expect(limited.body).toMatchObject({ code: "PASSPORT_RATE_LIMITED" });
    expect(limited.headers.get("retry-after")).toBe("60");
    const limitedPage = await raw(
      "GET",
      "/passport/RAHAL-PASSPORT-invalid-invalid-invalid-invalid-invalid-invalid-invalid/page",
      undefined,
      "",
      { Accept: "application/json" },
    );
    expect(limitedPage.status).toBe(429);
    expect(limitedPage.headers.get("content-type")).toContain("text/html");
    expect(limitedPage.text).toContain("Too many requests");
  });
});