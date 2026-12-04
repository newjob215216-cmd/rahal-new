import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { randomUUID } from "node:crypto";
import { GetPublicMotorcycleSaleListingResponse } from "@workspace/api-zod";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";

type ApiResponse = { status: number; body: any; headers: Headers };
type RawResponse = { status: number; text: string; headers: Headers };

/**
 * Phase 11 exercises the Sale Page against a disposable PostgreSQL database.
 * Nothing in this suite mocks the ownership ledger, source records, credential
 * digest, or public representation.
 */
describe("Phase 11 real PostgreSQL Sale Page security contract", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, body?: unknown, user?: string, headers?: Record<string, string>) => Promise<ApiResponse>;
  let raw: (method: string, path: string, body?: unknown, user?: string, headers?: Record<string, string>) => Promise<RawResponse>;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;
  let sequence = 0;
  const ownerA = "phase11-owner-a";
  const ownerB = "phase11-owner-b";
  const sections = {
    maintenance: false, parts: false, expenses: false, documents: false,
    damageIncidents: false, health: false, ownershipHistory: false, photos: false,
    selectedDocumentIds: [] as string[], selectedPhotoPaths: [] as string[],
  };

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
      const auth = user ? fixture.auth(user) : {};
      const requestHeadersWithBody: Record<string, string> = { ...auth, ...requestHeaders };
      if (body !== undefined) requestHeadersWithBody["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method, headers: requestHeadersWithBody, body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, text: await response.text(), headers: response.headers };
    };
    call = async (method, path, body, user = ownerA, requestHeaders = {}) => {
      const response = await raw(method, path, body, user, requestHeaders);
      let value: unknown = null;
      try { value = JSON.parse(response.text); } catch { /* stable HTML representation */ }
      return { ...response, body: value };
    };
    for (const user of [ownerA, ownerB]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@phase11.invalid` }, user)).status).toBe(200);
    }
  });

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  async function bike(user = ownerA, extra: Record<string, unknown> = {}) {
    const id = `phase11-bike-${++sequence}`;
    const response = await call("POST", "/motorcycles", {
      ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb500-2020", model: "CB500" }), id,
      engineSize: "500 cc", currentMileage: 1234, ...extra,
    }, user);
    expect(response, JSON.stringify(response.body)).toMatchObject({ status: 201 });
    return { id, ...response.body };
  }

  function createBody(overrides: Record<string, unknown> = {}) {
    return {
      operationId: `phase11-create-${++sequence}`,
      sellerDescription: "Seller-provided description",
      sections: { ...sections },
      ...overrides,
    };
  }

  async function listing(motorcycleId: string, user = ownerA, overrides: Record<string, unknown> = {}) {
    const response = await call("POST", `/motorcycles/${motorcycleId}/sale-listings`, createBody(overrides), user);
    expect(response, JSON.stringify(response.body)).toMatchObject({ status: 201, body: { credentialAvailable: true } });
    return response.body;
  }

  async function activate(motorcycleId: string, listingId: string, revision: number, user = ownerA) {
    return call("POST", `/motorcycles/${motorcycleId}/sale-listings/${listingId}/activate`, {
      operationId: `phase11-activate-${++sequence}`, expectedRevision: revision,
    }, user);
  }

  it("requires authentication, scopes management to the current owner, and creates one-time random credentials", async () => {
    const target = await bike();
    expect((await call("POST", `/motorcycles/${target.id}/sale-listings`, createBody(), "")).status).toBe(401);
    expect((await call("GET", `/motorcycles/${target.id}/sale-listings`, undefined, ownerB)).status).toBe(404);
    const first = await listing(target.id);
    const second = await listing(target.id);
    expect(first.credential).toMatch(/^RAHAL-SALE-[A-Za-z0-9_-]{43}$/);
    expect(second.credential).not.toBe(first.credential);
    const stored = await sql("select public_credential_hash from motorcycle_sale_listings where id=$1", [first.listingId]);
    expect(stored[0].public_credential_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(stored[0].public_credential_hash).not.toContain(first.credential);
    expect((await call("GET", `/motorcycles/${target.id}/sale-listings`, undefined, "")).status).toBe(401);
    expect((await call("PATCH", `/motorcycles/${target.id}/sale-listings/${first.listingId}`, {
      operationId: `phase11-unauth-update-${++sequence}`, expectedRevision: first.revision,
    }, "")).status).toBe(401);
  });

  it("supports owner update/privacy with merge semantics and CAS, while rejecting private overrides", async () => {
    const target = await bike();
    const created = await listing(target.id, ownerA, { sections: { ...sections, maintenance: true } });
    const updated = await call("PATCH", `/motorcycles/${target.id}/sale-listings/${created.listingId}`, {
      operationId: `phase11-update-${++sequence}`, expectedRevision: created.revision,
      sellerDescription: "Updated seller statement",
    });
    expect(updated).toMatchObject({ status: 200, body: { revision: created.revision + 1, sellerDescription: "Updated seller statement" } });
    expect(updated.body.sections.maintenance).toBe(true);
    const stale = await call("PATCH", `/motorcycles/${target.id}/sale-listings/${created.listingId}`, {
      operationId: `phase11-stale-${++sequence}`, expectedRevision: created.revision, sellerDescription: "stale",
    });
    expect(stale).toMatchObject({ status: 409, body: { code: "REVISION_CONFLICT" } });
    const privacy = await call("PATCH", `/motorcycles/${target.id}/sale-listings/${created.listingId}/privacy`, {
      operationId: `phase11-privacy-${++sequence}`, expectedRevision: updated.body.revision,
      sections: { maintenance: false, health: true },
    });
    expect(privacy).toMatchObject({ status: 200, body: { revision: updated.body.revision + 1 } });
    expect(privacy.body.sections).toMatchObject({ maintenance: false, health: true });
    const override = await call("PATCH", `/motorcycles/${target.id}/sale-listings/${created.listingId}`, {
      operationId: `phase11-override-${++sequence}`, expectedRevision: privacy.body.revision,
      manufacturer: "forged", currentMileage: 0, ownerId: ownerB, history: [], provenance: "VERIFIED",
    });
    expect(override.status).toBe(400);
  });

  it("activates, reads publicly as JSON, remains read-only, and exposes only explicit contact", async () => {
    const target = await bike(ownerA, { nickname: "PRIVATE_NICKNAME", vin: "PRIVATE_VIN" });
    const created = await listing(target.id, ownerA, {
      contactEnabled: true, contactMethod: "EMAIL", contactValue: "seller@example.invalid", contactConsent: true,
    });
    const active = await activate(target.id, created.listingId, created.revision);
    expect(active).toMatchObject({ status: 200, body: { status: "ACTIVE" } });
    const publicView = await call("GET", `/sale/${created.credential}.json`, undefined, "");
    expect(publicView).toMatchObject({ status: 200, body: { listingId: created.listingId, status: "ACTIVE" } });
    expect(GetPublicMotorcycleSaleListingResponse.safeParse(publicView.body).success).toBe(true);
    expect(GetPublicMotorcycleSaleListingResponse.safeParse({
      ...publicView.body, sale: { ...publicView.body.sale, contact: {} },
    }).success).toBe(false);
    expect((await call("GET", `/public/sale-listings/${created.credential}`, undefined, "")).body.listingId).toBe(created.listingId);
    expect(publicView.body.sale).toMatchObject({ description: "Seller-provided description", contact: { method: "EMAIL", value: "seller@example.invalid" } });
    const serialized = JSON.stringify(publicView.body);
    expect(serialized).not.toMatch(/PRIVATE_NICKNAME|PRIVATE_VIN|ownerId|latitude|longitude|storageKey|\/objects\//i);
    expect(serialized).not.toContain(target.id);
    expect((await call("PATCH", `/sale/${created.credential}.json`, { sellerDescription: "forged" }, "")).status).toBe(404);
    expect((await call("POST", `/sale/${created.credential}.json`, { ownerId: ownerB }, "")).status).toBe(404);
  });

  it("renders escaped seller text in stable HTML and gives no contact absent consent", async () => {
    const target = await bike(ownerA, {
      configurationId: "test-catalog-html-honda-2020",
      manufacturer: "<Honda>", model: 'CB"><script>alert(1)</script>', modelYear: 2020,
    });
    const created = await listing(target.id, ownerA, {
      sellerDescription: "<img src=x onerror=alert(1)>",
      contactEnabled: false, contactMethod: "EMAIL", contactValue: "secret@example.invalid", contactConsent: false,
    });
    await activate(target.id, created.listingId, created.revision);
    const json = await call("GET", `/sale/${created.credential}.json`, undefined, "");
    const html = await raw("GET", `/sale/${created.credential}/page`, undefined, "");
    expect(json.body.sale.contact).toBeNull();
    expect(html.status).toBe(200);
    expect(html.text).toContain("&lt;Honda&gt;");
    expect(html.text).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html.text).not.toContain("<script>alert");
    expect(html.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(html.headers.get("x-content-type-options")).toBe("nosniff");
    expect(html.headers.get("x-frame-options")).toBe("DENY");
    expect(html.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("renders explicitly consented seller contact even without a description", async () => {
    const target = await bike();
    const created = await listing(target.id, ownerA, {
      sellerDescription: null, sellerDisplayName: "Trusted Seller",
      showSellerName: true, contactEnabled: true, contactMethod: "EMAIL",
      contactValue: "contact@example.invalid", contactConsent: true,
    });
    await activate(target.id, created.listingId, created.revision);
    const page = await raw("GET", `/sale/${created.credential}/page`, undefined, "");
    expect(page.status).toBe(200);
    expect(page.text).toContain("Trusted Seller");
    expect(page.text).toContain("contact@example.invalid");
  });

  it("selects only safe public documents and never emits attachment storage paths", async () => {
    const target = await bike();
    const included = randomUUID();
    const privateDoc = randomUUID();
    await sql(`insert into motorcycle_documents
      (id,motorcycle_id,document_type,name,storage_key,mime_type,is_private)
      values ($1,$3,'RECEIPT','included.pdf',$4,'application/pdf',false),
             ($2,$3,'RECEIPT','private.pdf',$5,'application/pdf',true)`,
    [included, privateDoc, target.id, `/objects/phase11-${included}`, `/objects/phase11-${privateDoc}`]);
    const created = await listing(target.id, ownerA, {
      sections: { ...sections, documents: true, selectedDocumentIds: [included, privateDoc] },
    });
    await activate(target.id, created.listingId, created.revision);
    const view = await call("GET", `/sale/${created.credential}.json`, undefined, "");
    expect(view.body.sections.documents).toEqual([{ type: "RECEIPT", name: "included.pdf", mimeType: "application/pdf", provenance: "DOCUMENT_VERIFIED" }]);
    expect(JSON.stringify(view.body)).not.toContain("/objects/");
  });

  it("reads authoritative live mileage, source history, provenance, and persisted health without public writes", async () => {
    const target = await bike();
    await sql(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,provider_name,verification,performed_work)
      values ($1,$2,1000,'2025-01-01T00:00:00.000Z','Phase 11 Workshop','document_verified','Oil and filter service')`,
    [randomUUID(), target.id]);
    const created = await listing(target.id, ownerA, { sections: { ...sections, maintenance: true, health: true } });
    await activate(target.id, created.listingId, created.revision);
    const beforeSnapshots = Number((await sql("select count(*)::int as count from health_snapshots where motorcycle_id=$1", [target.id]))[0].count);
    const beforeRide = await call("GET", `/motorcycles/${target.id}`);
    expect(Number(beforeRide.body.currentMileage)).toBe(1234);
    const rideId = `phase11-mileage-${target.id}`;
    const ride = await call("POST", `/motorcycles/${target.id}/rides`, {
      id: rideId, clientRequestId: rideId,
      startedAt: "2025-01-02T00:00:00.000Z", endedAt: "2025-01-02T01:00:00.000Z",
      distanceKm: 2345 - Number(beforeRide.body.currentMileage),
    });
    expect(ride.status, JSON.stringify(ride.body)).toBe(201);
    const afterRide = await call("GET", `/motorcycles/${target.id}`);
    expect(Number(afterRide.body.currentMileage)).toBe(2345);
    expect(afterRide.body.revision).toBeGreaterThan(beforeRide.body.revision);
    const view = await call("GET", `/sale/${created.credential}.json`, undefined, "");
    expect(view.body.identity.currentMileage).toBe(2345);
    expect(view.body.sections.maintenance[0]).toMatchObject({ provenance: "DOCUMENT_VERIFIED", mileage: 1000 });
    expect(view.body.sections).not.toHaveProperty("health");
    expect(Number((await sql("select count(*)::int as count from health_snapshots where motorcycle_id=$1", [target.id]))[0].count)).toBe(beforeSnapshots);
  });

  it("invalidates old-owner management and public access on transfer, and archives the listing", async () => {
    const target = await bike(ownerA);
    const created = await listing(target.id, ownerA);
    await activate(target.id, created.listingId, created.revision, ownerA);
    const transfer = await call("POST", `/motorcycles/${target.id}/transfer-credentials`, {
      operationId: `phase11-transfer-${++sequence}`, expiresInMinutes: 30,
    }, ownerA);
    expect(transfer.status).toBe(201);
    const completed = await call("POST", `/ownership/transfers/${transfer.body.credentialId}/confirm`, {
      credential: transfer.body.credential, operationId: `phase11-confirm-${++sequence}`,
    }, ownerB);
    expect(completed.status).toBe(200);
    expect((await call("GET", `/motorcycles/${target.id}/sale-listings/${created.listingId}`, undefined, ownerA)).status).toBe(404);
    expect((await call("PATCH", `/motorcycles/${target.id}/sale-listings/${created.listingId}`, {
      operationId: `phase11-old-update-${++sequence}`, expectedRevision: created.revision + 1, sellerDescription: "old",
    }, ownerA)).status).toBe(404);
    expect((await call("GET", `/sale/${created.credential}.json`, undefined, "")).status).toBe(404);
    const row = await sql("select status from motorcycle_sale_listings where id=$1", [created.listingId]);
    expect(row[0].status).toBe("ARCHIVED");
    expect((await call("POST", `/motorcycles/${target.id}/sale-listings`, createBody(), ownerB)).status).toBe(201);
  });

  it("keeps SOLD listings public as trust history, disables contact, and permits only archive", async () => {
    const target = await bike();
    const created = await listing(target.id, ownerA, {
      contactEnabled: true, contactMethod: "PHONE", contactValue: "+1-555-0100", contactConsent: true,
    });
    const activated = await activate(target.id, created.listingId, created.revision);
    expect(activated.status).toBe(200);
    const sold = await call("POST", `/motorcycles/${target.id}/sale-listings/${created.listingId}/sold`, {
      operationId: `phase11-sold-${++sequence}`, expectedRevision: activated.body.revision,
    });
    expect(sold).toMatchObject({ status: 200, body: { status: "SOLD" } });
    expect(sold.body).toMatchObject({ contactEnabled: false, contactMethod: "NONE", contactValue: null, contactConsent: false });
    const publicSold = await call("GET", `/sale/${created.credential}.json`, undefined, "");
    expect(publicSold).toMatchObject({ status: 200, body: { status: "SOLD", sale: { status: "SOLD", contact: null } } });
    const soldPage = await raw("GET", `/sale/${created.credential}/page`, undefined, "");
    expect(soldPage.status).toBe(200);
    expect(soldPage.text).toContain("Sale status: SOLD");
    expect(soldPage.text).not.toContain("+1-555-0100");
    expect((await call("GET", `/motorcycles/${target.id}/sale-listings/${created.listingId}`, undefined, ownerA)).body.contactEnabled).toBe(false);
    const soldMutation = await call("PATCH", `/motorcycles/${target.id}/sale-listings/${created.listingId}`, {
      operationId: `phase11-sold-update-${++sequence}`, expectedRevision: sold.body.revision, contactEnabled: true,
    });
    expect(soldMutation).toMatchObject({ status: 409, body: { code: "SALE_LISTING_STATE_CONFLICT" } });
    const archived = await call("POST", `/motorcycles/${target.id}/sale-listings/${created.listingId}/archive`, {
      operationId: `phase11-sold-archive-${++sequence}`, expectedRevision: sold.body.revision,
    });
    expect(archived).toMatchObject({ status: 200, body: { status: "ARCHIVED" } });
    expect((await call("GET", `/sale/${created.credential}.json`, undefined, "")).status).toBe(404);
  });

  it("enforces the exact Sale Page lifecycle matrix", async () => {
    const target = await bike();
    const created = await listing(target.id);
    const draftSold = await call("POST", `/motorcycles/${target.id}/sale-listings/${created.listingId}/sold`, {
      operationId: `phase11-invalid-draft-sold-${++sequence}`, expectedRevision: created.revision,
    });
    expect(draftSold).toMatchObject({ status: 409, body: { code: "SALE_LISTING_STATE_CONFLICT" } });
    const active = await activate(target.id, created.listingId, created.revision);
    const activeAgain = await call("POST", `/motorcycles/${target.id}/sale-listings/${created.listingId}/activate`, {
      operationId: `phase11-invalid-active-active-${++sequence}`, expectedRevision: active.body.revision,
    });
    expect(activeAgain).toMatchObject({ status: 409, body: { code: "SALE_LISTING_STATE_CONFLICT" } });
    const sold = await call("POST", `/motorcycles/${target.id}/sale-listings/${created.listingId}/sold`, {
      operationId: `phase11-matrix-sold-${++sequence}`, expectedRevision: active.body.revision,
    });
    expect(sold.status).toBe(200);
    const soldAgain = await call("POST", `/motorcycles/${target.id}/sale-listings/${created.listingId}/sold`, {
      operationId: `phase11-invalid-sold-sold-${++sequence}`, expectedRevision: sold.body.revision,
    });
    expect(soldAgain).toMatchObject({ status: 409, body: { code: "SALE_LISTING_STATE_CONFLICT" } });
    const archived = await call("POST", `/motorcycles/${target.id}/sale-listings/${created.listingId}/archive`, {
      operationId: `phase11-matrix-archive-${++sequence}`, expectedRevision: sold.body.revision,
    });
    expect(archived.status).toBe(200);
    const archivedAgain = await call("POST", `/motorcycles/${target.id}/sale-listings/${created.listingId}/archive`, {
      operationId: `phase11-invalid-archived-archive-${++sequence}`, expectedRevision: archived.body.revision,
    });
    expect(archivedAgain).toMatchObject({ status: 409, body: { code: "SALE_LISTING_STATE_CONFLICT" } });
  });

  it("makes create and transition retries idempotent, rejects mismatches, and serializes CAS races", async () => {
    const target = await bike();
    const body = createBody({ operationId: `phase11-replay-${++sequence}` });
    const first = await call("POST", `/motorcycles/${target.id}/sale-listings`, body);
    const replay = await call("POST", `/motorcycles/${target.id}/sale-listings`, body);
    const mismatch = await call("POST", `/motorcycles/${target.id}/sale-listings`, { ...body, sellerDescription: "changed" });
    expect(first.status).toBe(201);
    expect(replay).toMatchObject({ status: 200, body: { listingId: first.body.listingId, credentialAvailable: false } });
    expect(replay.body.credential).toBeUndefined();
    expect(mismatch).toMatchObject({ status: 409, body: { code: "IDEMPOTENCY_HASH_MISMATCH" } });
    const raceBodies = Array.from({ length: 4 }, (_, index) => ({
      operationId: `phase11-race-${++sequence}-${index}`, expectedRevision: first.body.revision,
    }));
    const races = await Promise.all(raceBodies.map((body) => call(
      "POST", `/motorcycles/${target.id}/sale-listings/${first.body.listingId}/activate`, body,
    )));
    expect(races.filter((result) => result.status === 200)).toHaveLength(1);
    expect(races.filter((result) => result.status === 409).length).toBe(3);
    const winner = raceBodies[races.findIndex((result) => result.status === 200)];
    const transitionReplay = await call("POST", `/motorcycles/${target.id}/sale-listings/${first.body.listingId}/activate`, winner);
    expect(transitionReplay).toMatchObject({ status: 200, body: { listingId: first.body.listingId, status: "ACTIVE" } });
  });

  it("records complete listing audit actions without credentials or transfer secrets", async () => {
    const target = await bike();
    const created = await listing(target.id);
    const updated = await call("PATCH", `/motorcycles/${target.id}/sale-listings/${created.listingId}`, {
      operationId: `phase11-audit-update-${++sequence}`, expectedRevision: created.revision, sellerDescription: "audit",
    });
    const active = await activate(target.id, created.listingId, updated.body.revision);
    const archived = await call("POST", `/motorcycles/${target.id}/sale-listings/${created.listingId}/archive`, {
      operationId: `phase11-audit-archive-${++sequence}`, expectedRevision: active.body.revision,
    });
    expect(archived.status).toBe(200);
    const logs = await sql("select action,before,after from audit_logs where motorcycle_id=$1 and action like 'SALE_LISTING_%' order by created_at", [target.id]);
    expect(logs.map((row) => row.action)).toEqual(expect.arrayContaining([
      "SALE_LISTING_CREATED", "SALE_LISTING_UPDATED", "SALE_LISTING_ACTIVATED", "SALE_LISTING_ARCHIVED",
    ]));
    expect(JSON.stringify(logs)).not.toContain(created.credential);
  });

  it("returns uniform invalid JSON/HTML responses and rate limits public enumeration", async () => {
    const invalid = "RAHAL-SALE-invalid-invalid-invalid-invalid-invalid-invalid-invalid";
    const responses = await Promise.all([
      call("GET", `/sale/${invalid}.json`, undefined, ""),
      call("GET", `/sale/RAHAL-SALE-${"a".repeat(43)}.json`, undefined, ""),
    ]);
    expect(responses.every((result) => result.status === 404 && result.body.code === "SALE_LISTING_UNAVAILABLE")).toBe(true);
    expect(new Set(responses.map((result) => JSON.stringify(result.body))).size).toBe(1);
    const page = await raw("GET", `/sale/${invalid}/page`, undefined, "", { accept: "application/json" });
    expect(page.status).toBe(404);
    expect(page.headers.get("content-type")).toContain("text/html");
    expect(page.text).toContain("Sale Page unavailable");
    expect(page.text).not.toContain(invalid);
    const nonce = page.text.match(/<style nonce="([^"]+)">/)?.[1];
    expect(nonce).toBeTruthy();
    expect(page.headers.get("content-security-policy")).toContain(`style-src 'nonce-${nonce}'`);
    const many = await Promise.all(Array.from({ length: 65 }, () => call("GET", `/sale/${invalid}.json`, undefined, "")));
    const limited = many.find((result) => result.status === 429);
    expect(limited).toMatchObject({ body: { code: "SALE_LISTING_UNAVAILABLE" } });
    expect(limited?.headers.get("retry-after")).toBe("60");
  });
});