import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { CommitAiReceiptProposalResponse, GetMaintenanceHistoryResponse, ListMotorcycleResourceResponse } from "@workspace/api-zod";

type ApiResponse = { status: number; body: any; text: string };

describe("Q06 OCR assurance presentation preserves PostgreSQL/wire/V9 contracts", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server | undefined;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;
  let call: (method: string, path: string, body?: unknown, user?: string) => Promise<ApiResponse>;
  const owner = "q06-owner";
  const operator = "q06-workshop-operator";
  const bikeId = "q06-bike";
  const proposalId = randomUUID();
  const legacyId = randomUUID();
  let canonical: any;
  let alternate: any;
  let associated: any;
  let workshop: any;
  let previousOperators: string | undefined;
  let storedBeforeRendering: any[];

  const documentLabels = {
    en: "Document-associated record — independent verification not established.",
    ar: "سجل مرتبط بمستند — لم يثبت التحقق المستقل.",
    tr: "Belgeyle ilişkili kayıt — bağımsız doğrulama sağlanmış değil.",
  };
  const workshopLabels = {
    en: "Workshop associated",
    ar: "ورشة مرتبطة بالسجل",
    tr: "Servisle ilişkili",
  };
  const sections = {
    maintenance: true, parts: false, expenses: false, documents: false,
    damageIncidents: false, health: true, ownershipHistory: false, photos: false,
    selectedDocumentIds: [], selectedPhotoPaths: [],
  };
  const stored = () => sql("select * from maintenance_records where motorcycle_id=$1 order by id", [bikeId]);

  beforeAll(async () => {
    previousOperators = process.env.RAHAL_WORKSHOP_OPERATOR_IDS;
    process.env.RAHAL_WORKSHOP_OPERATOR_IDS = operator;
    fixture = await createPhase1Database();
    const t = await import("@workspace/db");
    sql = async (text, values) => (await t.pool.query(text, values)).rows;
    // Match the existing Phase 12 authoritative-maintenance fixture pattern.
    await sql("update motorcycle_configurations set engine_size='500 cc' where id='test-catalog-honda-cb500-2020'");
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server!.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body, user = owner) => {
      const headers: Record<string, string> = user ? fixture.auth(user) : {};
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await response.text();
      let parsed: unknown = null;
      try { parsed = JSON.parse(text); } catch { /* Public HTML representation. */ }
      return { status: response.status, body: parsed, text };
    };
    for (const user of [owner, operator]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@q06.invalid` }, user)).status).toBe(200);
    }
    const bike = await call("POST", "/motorcycles", {
      ...catalogMotorcycle({ configurationId: "test-catalog-honda-cb500-2020", model: "CB500" }),
      id: bikeId, currentMileage: 1000,
    });
    expect(bike.status, bike.text).toBe(201);
    const receiptDate = new Date().toISOString().slice(0, 10);
    const ocr = {
      ownershipEpoch: (await sql("select id from motorcycle_ownerships where motorcycle_id=$1 and ended_at is null", [bikeId]))[0].id,
      issuer: "Q06 receipt issuer", invoiceNumber: "canonical-1", receiptDate,
      total: "20.00", currency: "USD", completedMileage: 1000, work: "Owner recorded oil service",
    };
    // Seed only the provider boundary: no live OCR/storage request or invented
    // authentication. The owner commit itself runs the real canonical command.
    const { reserveCredits } = await import("../lib/aiCredits");
    const credit = await t.db.transaction((tx) => reserveCredits(tx, t, {
      userId: owner, requestId: "q06-ocr", requestHash: "q06-ocr-hash",
      operation: "RECEIPT_OCR", motorcycleId: bikeId,
    }));
    await sql(`insert into ai_receipt_proposals
      (id,user_id,motorcycle_id,request_id,request_hash,object_path,expected_revision,credit_operation_id,status,ocr_data,expires_at)
      values ($1,$2,$3,'q06-ocr','q06-ocr-hash','/objects/q06-receipt',$4,$5,'PENDING',$6,now()+interval '15 minutes')`,
    [proposalId, owner, bikeId, bike.body.revision, credit.operation.id, JSON.stringify(ocr)]);
    const commit = await call("POST", `/ai/receipt-proposals/${proposalId}/commit`, {});
    expect(commit.status, commit.text).toBe(201);
    const parsedCommit = CommitAiReceiptProposalResponse.parse(commit.body);
    expect(parsedCommit.proposal.measurementAdjudication).toEqual(commit.body.proposal.measurementAdjudication);
    expect(parsedCommit.record?.measurementAdjudication).toEqual(commit.body.record.measurementAdjudication);
    expect(parsedCommit.proposal.healthEligibility).toEqual(commit.body.proposal.healthEligibility);
    expect(parsedCommit.record?.healthEligibility).toEqual(commit.body.record.healthEligibility);
    expect(parsedCommit.proposal.healthEligibility?.decision).toBe("undecided");
    expect(parsedCommit.proposal.measurementAdjudication?.states).toMatchObject({ documented: true, measured: false, adjudication_pending: false });
    canonical = commit.body.record;
    expect(commit.body.proposal.evidenceAuthority).toMatchObject({
      extraction: { status: "extracted", ownerConfirmation: "confirmed" },
      verification: { status: "unverified" }, authority: { status: "not_established", verifier: null },
    });
    expect(canonical.evidenceAuthority).toMatchObject({
      extraction: { status: "recorded_ocr", ownerConfirmation: "not_established" },
      legacyLabels: { verification: "owner_recorded", evidenceTier: "VERIFIED_OCR" },
      authority: { status: "not_established" },
    });

    // Real exact-applicability source/fact rows, as in phase12.integration.test.
    const overview = await call("GET", `/motorcycles/${bikeId}/maintenance`);
    expect(overview.status, overview.text).toBe(200);
    const context = overview.body.applicability;
    const sourceId = randomUUID(); const versionId = randomUUID();
    const chunkId = randomUUID(); const factId = randomUUID();
    const checksum = createHash("sha256").update(factId).digest("hex");
    const rule = {
      schemaVersion: 1, kind: "maintenance_rule", ruleKey: "q06-oil",
      item: { key: "oil", label: "Oil service" }, action: "replace", interval: { mileageKm: 1000 },
    };
    await sql(`insert into motorcycle_sources
      (id,source_type,title,manufacturer,model,model_year,engine_size,variant,market,language,provenance_type,content_checksum,checksum_algorithm,status,verification_state,url)
      values ($1,'OWNER_MANUAL','Q06 source',$2,$3,$4,$5,$6,$7,$8,'URL_RETRIEVED',$9,'SHA256','ACTIVE','OFFICIAL_SOURCE','https://q06.invalid/manual')`,
    [sourceId, context.manufacturer, context.model, context.modelYear, context.engineSize, context.variant, context.market, context.language, checksum]);
    await sql(`insert into manufacturer_source_versions
      (id,source_id,version_number,content_checksum,checksum_algorithm,status,verification_state)
      values ($1,$2,1,$3,'SHA256','ACTIVE','OFFICIAL_SOURCE')`, [versionId, sourceId, checksum]);
    await sql(`insert into manufacturer_extracted_chunks
      (id,source_version_id,chunk_index,text,heading,verification_state)
      values ($1,$2,0,'Oil service interval','Maintenance','OFFICIAL_SOURCE')`, [chunkId, versionId]);
    await sql(`insert into manufacturer_facts
      (id,source_id,source_version_id,source_chunk_id,fact_type,applicability,value_json,verification_state,evidence_layer,evidence_level)
      values ($1,$2,$3,$4,'maintenance_rule',$5,$6,'OFFICIAL_SOURCE','GENERAL','GENERAL')`,
    [factId, sourceId, versionId, chunkId, JSON.stringify(context), JSON.stringify(rule)]);

    const createdWorkshop = await call("POST", "/workshops", {
      name: "Q06 Associated Workshop", businessType: "repair", city: "Amman", country: "JO",
      latitude: 31.95, longitude: 35.91, supportedServices: ["oil change"],
      supportedManufacturers: ["Honda"], supportedModels: ["CB500"],
    }, operator);
    expect(createdWorkshop.status, createdWorkshop.text).toBe(201);
    workshop = createdWorkshop.body;
    const qr = await call("POST", `/workshops/${workshop.workshopId}/qr`, undefined, operator);
    expect(qr.status, qr.text).toBe(201);
    for (const withWorkshop of [false, true]) {
      const current = await call("GET", `/motorcycles/${bikeId}/maintenance`);
      expect(current.status, current.text).toBe(200);
      const item = current.body.items.find((entry: any) => entry.ruleKey === rule.ruleKey);
      expect(item).toBeTruthy();
      const completion = await call("POST", `/motorcycles/${bikeId}/maintenance/complete`, {
        operationId: withWorkshop ? "q06-associated" : "q06-alternate",
        ruleId: item.ruleId, ruleKey: item.ruleKey, eventKey: item.eventKey,
        expectedRevision: current.body.motorcycle.revision, applicability: current.body.applicability,
        completionDate: new Date().toISOString(), completionMileage: 1000,
        performedWork: withWorkshop ? "Owner recorded workshop-associated oil service" : "Owner recorded document-associated oil service",
        evidenceTier: "VERIFIED_OCR", receiptDate, invoiceIssuer: "Q06 supplied document",
        invoiceNumber: withWorkshop ? "associated-1" : "alternate-1", invoiceTotal: "30", invoiceCurrency: "USD",
        ...(withWorkshop ? { workshopQrCredential: qr.body.credential } : {}),
      });
      expect(completion.status, completion.text).toBe(201);
      if (withWorkshop) associated = completion.body.record;
      else alternate = completion.body.record;
    }
    await sql(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,verification,provenance,evidence_tier,performed_work)
      values ($1,$2,1000,'2025-01-01T00:00:00Z','document_verified','UNKNOWN','VERIFIED_OCR','Legacy document-associated service')`,
    [legacyId, bikeId]);
    storedBeforeRendering = await stored();
  });

  afterAll(async () => {
    vi.useRealTimers();
    if (server?.listening) await new Promise<void>((resolve) => server!.close(() => resolve()));
    await fixture?.destroy();
    if (previousOperators === undefined) delete process.env.RAHAL_WORKSHOP_OPERATOR_IDS;
    else process.env.RAHAL_WORKSHOP_OPERATOR_IDS = previousOperators;
  });

  it("preserves canonical owner-confirmed proposal lineage and distinguishes alternate producers", async () => {
    expect(canonical).toMatchObject({ provenance: "SELF_REPORTED", verification: "owner_recorded" });
    expect(alternate).toMatchObject({ provenance: "DOCUMENT_VERIFIED", verification: "owner_recorded" });
    expect(canonical.evidenceTier).toBe("VERIFIED_OCR");
    expect(canonical.completionOperationId).toBe(`receipt:${proposalId}`);
    expect(canonical.ocrEvidence).toMatchObject({ invoiceNumber: "canonical-1" });
    const rows = await stored();
    for (const id of [canonical.id, alternate.id, associated.id]) {
      expect(rows.find((row) => row.id === id)).toMatchObject({
        evidence_tier: "VERIFIED_OCR", verification: "owner_recorded",
      });
    }
    expect(rows.find((row) => row.id === alternate.id)).toMatchObject({
      completion_operation_id: "q06-alternate", ocr_evidence: null, provenance: "DOCUMENT_VERIFIED",
    });
    expect(rows.find((row) => row.id === associated.id)).toMatchObject({
      completion_operation_id: "q06-associated", ocr_evidence: null, provenance: "WORKSHOP_ASSOCIATED",
      workshop_id: expect.any(String), invoice_fingerprint: expect.any(String),
    });
    expect(associated).toMatchObject({
      provenance: "WORKSHOP_ASSOCIATED",
      verification: "owner_recorded", workshopId: workshop.workshopId,
    });
    expect((await sql("select status from ai_receipt_proposals where id=$1", [proposalId]))[0].status).toBe("COMMITTED");
    expect((await sql("select count(*)::int as n from ai_receipt_proposals where motorcycle_id=$1", [bikeId]))[0].n).toBe(1);
    const maintenanceHistory = await call("GET", `/motorcycles/${bikeId}/maintenance/history`);
    expect(maintenanceHistory.status, maintenanceHistory.text).toBe(200);
    for (const record of [canonical, alternate, associated]) {
      expect(maintenanceHistory.body.history).toEqual(expect.arrayContaining([
        expect.objectContaining({
          id: record.id, evidenceTier: "VERIFIED_OCR",
          provenance: record.provenance, verification: "owner_recorded",
        }),
      ]));
    }
    const replay = await call("POST", `/ai/receipt-proposals/${proposalId}/commit`, {});
    expect(replay).toMatchObject({ status: 200, body: { idempotent: true } });
    expect(await stored()).toEqual(storedBeforeRendering);
  });

  it("projects legacy document history conservatively without rewriting verification/provenance", async () => {
    const history = await call("GET", `/motorcycles/${bikeId}/history?eventType=MAINTENANCE`);
    expect(history.status, history.text).toBe(200);
    for (const id of [canonical.id, alternate.id, legacyId]) {
      const eventId = `h_${createHash("md5").update(`MAINTENANCE:${id}`).digest("hex")}`;
      expect(history.body.events).toEqual(expect.arrayContaining([
        expect.objectContaining({
          eventId, provenance: id === canonical.id ? "SELF_REPORTED" : "DOCUMENT_VERIFIED",
          details: expect.objectContaining({ verification: id === legacyId ? "document_verified" : "owner_recorded" }),
        }),
      ]));
    }
    expect(history.body.events).toEqual(expect.arrayContaining([
      expect.objectContaining({
        eventId: `h_${createHash("md5").update(`MAINTENANCE:${associated.id}`).digest("hex")}`,
        provenance: "WORKSHOP_ASSOCIATED", details: expect.objectContaining({ verification: "owner_recorded" }),
      }),
    ]));
    const legacy = (await stored()).find((row) => row.id === legacyId);
    expect(legacy).toMatchObject({ verification: "document_verified", provenance: "UNKNOWN", evidence_tier: "VERIFIED_OCR" });
    expect(await stored()).toEqual(storedBeforeRendering);
  });

  it("exposes maintenance/document association without authority and rejects new promotions", async () => {
    for (const path of [`/motorcycles/${bikeId}/maintenance-records`, `/motorcycles/${bikeId}/maintenance/history`]) {
      const result = await call("GET", path);
      expect(result.status).toBe(200);
      const rows = result.body.history ?? result.body;
      const parsedRows = result.body.history
        ? GetMaintenanceHistoryResponse.parse(result.body).history : ListMotorcycleResourceResponse.parse(result.body);
      expect(parsedRows.map((row) => row.measurementAdjudication)).toEqual(rows.map((row: any) => row.measurementAdjudication));
      expect(parsedRows.map((row) => row.healthEligibility)).toEqual(rows.map((row: any) => row.healthEligibility));
      for (const id of [canonical.id, alternate.id, legacyId, associated.id]) {
        const row = rows.find((entry: any) => entry.id === id);
        expect(row.evidenceAuthority).toMatchObject({
          scope: { motorcycleId: bikeId, ownerId: null, ownershipEpoch: null },
          verification: { status: "unverified" },
          authority: { status: "not_established", verifier: null },
        });
      }
    }
    const replay = await call("POST", `/ai/receipt-proposals/${proposalId}/commit`, {});
    expect(replay.body.proposal.evidenceAuthority.extraction.ownerConfirmation).toBe("confirmed");
    for (const path of [
      `/ai/receipt-proposals/${proposalId}/commit`,
      `/ai/receipt-proposals/${proposalId}/cancel`,
      `/motorcycles/${bikeId}/maintenance/complete`,
      `/motorcycles/${bikeId}/documents`,
      `/motorcycles/${bikeId}/mileage-events`,
    ]) {
      const result = await call("POST", path, { evidenceAuthority: { status: "verified" } });
      expect(result, path).toMatchObject({ status: 403, body: { code: "EVIDENCE_AUTHORITY_FORBIDDEN" } });
      expect(await call("POST", path, { authoritativeMeasurementStatus: false }), path)
        .toMatchObject({ status: 403, body: { code: "MEASUREMENT_ADJUDICATION_FORBIDDEN" } });
    }
    expect(await call("POST", "/motorcycles", {
      ...catalogMotorcycle(), id: "authority-initial-service-rejected",
      initialService: { evidenceAuthority: { status: "verified" } },
    })).toMatchObject({ status: 403, body: { code: "EVIDENCE_AUTHORITY_FORBIDDEN" } });
    const immutable = await call("PATCH", `/motorcycles/${bikeId}/maintenance-records/${canonical.id}`, {
      expectedRevision: 1, evidenceAuthority: { status: "verified" },
    });
    expect(immutable).toMatchObject({ status: 409, body: { code: "PHASE7_MAINTENANCE_IMMUTABLE" } });
    const syncImmutable = await call("POST", "/sync/mutate", {
      operationId: "evidence-authority-immutable", entityType: "maintenance-record", entityId: canonical.id,
      motorcycleId: bikeId, expectedRevision: 1, clearEpoch: 0, data: { evidenceAuthority: {} },
    });
    expect(syncImmutable).toMatchObject({ status: 409, body: { code: "PHASE7_MAINTENANCE_IMMUTABLE" } });
    const ownerClaim = await call("POST", `/motorcycles/${bikeId}/mileage-events`, {
      operationId: "evidence-owner-reported", mileage: 1000, provenance: "OWNER_REPORTED", source: "MANUAL_ENTRY",
    });
    expect(ownerClaim.status).toBe(201);
    expect(ownerClaim.body.evidenceAuthority).toMatchObject({
      provenance: { recordedValue: "OWNER_REPORTED" },
      verification: { status: "unverified" },
      scope: { ownerId: owner, motorcycleId: bikeId },
    });
    expect(await stored()).toEqual(storedBeforeRendering);
  });

  it("renders Passport and sale in en/ar/tr while retaining raw enums and identical persisted V9 output", async () => {
    // Freeze Date only: HTTP/socket timers stay real, and all reads use the same
    // 15-minute health bucket rather than comparing time-dependent evaluations.
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      const healthBefore = await call("GET", `/motorcycles/${bikeId}/health`);
      expect(healthBefore.status, healthBefore.text).toBe(200);
      expect(healthBefore.body.calculationVersion).toBe("9.0.0");
      expect(healthBefore.body.categories.find((row: any) => row.id === "service_history").evidenceCount).toBeGreaterThan(0);
      const snapshotsBefore = await sql("select * from health_snapshots where motorcycle_id=$1 order by id", [bikeId]);
      const categoriesBefore = await sql(`select * from health_category_results
        where snapshot_id in (select id from health_snapshots where motorcycle_id=$1) order by id`, [bikeId]);
      const share = await call("POST", `/motorcycles/${bikeId}/passport/shares`, {
        operationId: "q06-share", profile: "PASSPORT_BASIC", sections,
      });
      expect(share.status, share.text).toBe(201);
      const listing = await call("POST", `/motorcycles/${bikeId}/sale-listings`, {
        operationId: "q06-sale", sellerDescription: "Owner sale description", sections,
      });
      expect(listing.status, listing.text).toBe(201);
      const activate = await call("POST", `/motorcycles/${bikeId}/sale-listings/${listing.body.listingId}/activate`, {
        operationId: "q06-sale-activate", expectedRevision: listing.body.revision,
      });
      expect(activate.status, activate.text).toBe(200);
      for (const path of [`/passport/${share.body.token}`, `/sale/${listing.body.credential}`]) {
        for (const locale of ["en", "ar", "tr"] as const) {
          const json = await call("GET", `${path}.json?locale=${locale}`, undefined, "");
          expect(json.status, json.text).toBe(200);
          expect(json.body.sections.maintenance).toHaveLength(4);
          expect(json.body.sections.maintenance.filter((row: any) => row.provenance === "DOCUMENT_VERIFIED")).toHaveLength(2);
          expect(json.body.sections.maintenance).toEqual(expect.arrayContaining([
            expect.objectContaining({ provenance: "WORKSHOP_ASSOCIATED", workshopId: workshop.workshopId }),
          ]));
          const page = await call("GET", `${path}/page?locale=${locale}`, undefined, "");
          expect(page.status, page.text).toBe(200);
          expect(page.text).toContain(`lang="${locale}"`);
          expect(page.text).toContain(documentLabels[locale]);
          expect(page.text).toContain(workshopLabels[locale]);
          expect(page.text).not.toContain("DOCUMENT_VERIFIED");
          expect(page.text).not.toContain("WORKSHOP_VERIFIED");
          expect(page.text).not.toContain("Owner-confirmed receipt extraction");
        }
      }
      const healthAfter = await call("GET", `/motorcycles/${bikeId}/health`);
      expect(healthAfter.status, healthAfter.text).toBe(200);
      expect(healthAfter.body).toEqual(healthBefore.body);
      expect(await sql("select * from health_snapshots where motorcycle_id=$1 order by id", [bikeId])).toEqual(snapshotsBefore);
      expect(await sql(`select * from health_category_results
        where snapshot_id in (select id from health_snapshots where motorcycle_id=$1) order by id`, [bikeId])).toEqual(categoriesBefore);
      expect(await stored()).toEqual(storedBeforeRendering);
    } finally {
      vi.useRealTimers();
    }
  });
});