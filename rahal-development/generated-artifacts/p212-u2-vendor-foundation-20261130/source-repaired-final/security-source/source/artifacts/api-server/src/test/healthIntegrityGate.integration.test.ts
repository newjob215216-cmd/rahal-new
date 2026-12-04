import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import { reserveCredits, commitCredits, refundCredits, ensureCreditAccount } from "../lib/aiCredits";
import { recoverAbandonedCredits } from "../lib/creditRecovery";
import { ObjectStorageService } from "../lib/objectStorage";
import { setReceiptExtractorForTests } from "../routes/aiReceipt";
import * as scannerAccess from "../lib/scannerAccess";
import * as maintenanceCommand from "../lib/maintenanceCommand";
import { saveScannerDecision } from "../lib/scannerConsent";
import { createHash } from "node:crypto";
import { Readable } from "node:stream";

let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
let server: Server;
let t: typeof import("@workspace/db");
let base: string;
async function call(path: string, body?: unknown, owner = "integrity") {
  const response = await fetch(`${base}/api${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { ...fixture.auth(owner), "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}
async function proposal(id: string, epoch?: string | null, actor = "integrity", bikeId = "integrity-bike") {
  const bike = (await t.pool.query("select revision from motorcycles where id=$1", [bikeId])).rows[0];
  const current = (await t.pool.query("select id from motorcycle_ownerships where motorcycle_id=$1 and ended_at is null", [bikeId])).rows[0];
  const credit = await t.db.transaction(tx => reserveCredits(tx, t, {
    userId: actor, requestId: id, requestHash: id, operation: "RECEIPT_OCR", motorcycleId: bikeId,
  }));
  await t.pool.query(`insert into ai_receipt_proposals
    (id,user_id,motorcycle_id,request_id,request_hash,object_path,expected_revision,credit_operation_id,status,ocr_data,expires_at)
    values ($1,$5,$6,$1,$1,'/objects/uploads/test',$2,$3,'PENDING',$4,now()+interval '15 minutes')`,
  [id, bike.revision, credit.operation.id, JSON.stringify({
    ownershipEpoch: epoch === undefined ? current.id : epoch,
    issuer: "Owner receipt", invoiceNumber: id, receiptDate: new Date().toISOString().slice(0, 10),
    total: "10", currency: "USD", completedMileage: 1000, work: "Oil service",
  }), actor, bikeId]);
  return credit.operation.id;
}
describe("Health integrity gate — real PostgreSQL commands and races", () => {
  beforeAll(async () => {
    fixture = await createPhase1Database({ enforceBillingCapacity: true });
    t = await import("@workspace/db");
    const { default: app } = await import("../app");
    server = createServer(app).listen(0);
    await new Promise<void>(resolve => server.once("listening", resolve));
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    expect((await call("/account/bootstrap", { email: "integrity@test.invalid" })).status).toBe(200);
    expect((await call("/account/bootstrap", { email: "foreign@test.invalid" }, "foreign")).status).toBe(200);
    // Scanner-specific consent is a separate prerequisite, never an owner or
    // evidence-authority grant. Preserve these existing lifecycle oracles.
    await t.db.transaction(tx => saveScannerDecision(tx, t, "integrity", "GRANTED"));
    expect((await call("/motorcycles", { ...catalogMotorcycle(), id: "integrity-bike", currentMileage: 1000 })).status).toBe(201);
  }, 120_000);
  afterAll(async () => {
    if (server?.listening) await new Promise<void>(resolve => server.close(() => resolve()));
    await fixture?.destroy();
  });
  it("serializes duplicate reservations and mixed terminal transitions without caller locks", async () => {
    const input = { userId: "integrity", requestId: "race", requestHash: "same", operation: "TEXT_SIMPLE" };
    const results = await Promise.all(Array.from({ length: 8 }, () => t.db.transaction(tx => reserveCredits(tx, t, input))));
    expect(results.filter(r => !r.duplicate)).toHaveLength(1);
    const id = results[0].operation.id;
    await Promise.allSettled(Array.from({ length: 8 }, (_, i) => t.db.transaction(tx =>
      i % 2 ? commitCredits(tx, t, "integrity", id) : refundCredits(tx, t, "integrity", id))));
    const ledger = (await t.pool.query("select entry_type from ai_credit_ledger where operation_id=$1", [id])).rows;
    expect(ledger.filter(r => r.entry_type === "RESERVE")).toHaveLength(1);
    expect(ledger.filter(r => ["COMMIT", "REFUND"].includes(r.entry_type))).toHaveLength(1);
    await expect(t.db.transaction(tx => reserveCredits(tx, t, { ...input, requestHash: "different" }))).rejects.toMatchObject({ code: "IDEMPOTENCY_KEY_REUSED" });
  });
  it("preserves value across concurrent downgrade, releases, commits, recovery and re-upgrade", async () => {
    const userId = "downgrade";
    await call("/account/bootstrap", { email: "downgrade@test.invalid" }, userId);
    await t.pool.query(`insert into billing_entitlements(id,user_id,kind,source_type,source_id,quantity,status)
      values ('downgrade-plus',$1,'premium_ai','SYSTEM','test',1,'ACTIVE')`, [userId]);
    const initial = await t.db.transaction(tx => ensureCreditAccount(tx, t, userId));
    expect(initial.balance).toBe(140);
    const reservations = await Promise.all(Array.from({length: 10}, (_, i) =>
      t.db.transaction(tx => reserveCredits(tx, t, { userId, requestId: `down-${i}`, operation: "RECEIPT_OCR" }))));
    await t.pool.query("update billing_entitlements set status='REVOKED' where id='downgrade-plus'");
    await Promise.all([
      t.db.transaction(tx => ensureCreditAccount(tx, t, userId)),
      ...Array.from({length:4},(_,i)=>t.db.transaction(tx =>
        reserveCredits(tx, t, {userId, requestId:`concurrent-down-${i}`, operation:"TEXT_SIMPLE"}))),
    ]);
    let account = await t.db.transaction(tx => ensureCreditAccount(tx, t, userId));
    expect(account).toMatchObject({plan:"FREE", cap:40, balance:86, reserved:54, retainedCeiling:140});
    await t.db.transaction(tx => refundCredits(tx, t, userId, reservations[0].operation.id));
    await t.db.transaction(tx => commitCredits(tx, t, userId, reservations[1].operation.id));
    await t.pool.query("update ai_credit_operations set created_at=now()-interval '31 minutes' where user_id=$1 and status='RESERVED'", [userId]);
    await Promise.all([recoverAbandonedCredits(t), recoverAbandonedCredits(t)]);
    account = await t.db.transaction(tx => ensureCreditAccount(tx, t, userId));
    expect(account).toMatchObject({balance:135, reserved:0, cap:40});
    await t.pool.query("update billing_entitlements set status='ACTIVE' where id='downgrade-plus'");
    account = await t.db.transaction(tx => ensureCreditAccount(tx, t, userId));
    expect(account).toMatchObject({balance:135, reserved:0, cap:140});
    await expect(t.db.transaction(tx => commitCredits(tx, t, userId, reservations[0].operation.id))).rejects.toMatchObject({code:"CREDIT_OPERATION_REFUNDED"});
  });
  it("accepts an active proposal once, without promoting OCR to verified provenance", async () => {
    await proposal("accepted");
    const results = await Promise.all([call("/ai/receipt-proposals/accepted/commit", {}), call("/ai/receipt-proposals/accepted/commit", {})]);
    expect(results.map(r => r.status).sort()).toEqual([200, 201]);
    const rows = (await t.pool.query("select verification,provenance,ocr_evidence from maintenance_records where completion_operation_id='receipt:accepted'")).rows;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ verification: "owner_recorded", provenance: "SELF_REPORTED",
      ocr_evidence: { ownerConfirmed: true, artifactAuthenticity: "NOT_ESTABLISHED" } });
  });
  it("operation mutant: ignoring Scanner epoch validation is detected on actual commit", async () => {
    expect((await call("/account/bootstrap", { email: "epoch@test.invalid" }, "mutant-epoch-owner")).status).toBe(200);
    expect((await call("/motorcycles", { ...catalogMotorcycle(), id: "mutant-epoch-bike", currentMileage: 1000 }, "mutant-epoch-owner")).status).toBe(201);
    await proposal("mutant-epoch", "wrong-epoch", "mutant-epoch-owner", "mutant-epoch-bike");
    const request = () => call("/ai/receipt-proposals/mutant-epoch/commit", {}, "mutant-epoch-owner");
    const oracle = (r: any) => expect(r.status).toBe(409);
    oracle(await request());
    const original = scannerAccess.resolveScannerAccess;
    const spy = vi.spyOn(scannerAccess, "resolveScannerAccess").mockImplementation((tx, tables, owner, bike) =>
      original(tx, tables, owner, bike));
    try {
      const mutated = await request();
      expect(mutated.status).toBe(201);
      expect(() => oracle(mutated)).toThrow();
      expect((await t.pool.query("select id from maintenance_records where completion_operation_id='receipt:mutant-epoch'")).rows).toHaveLength(1);
    } finally { spy.mockRestore(); }
  });
  it("operation mutant: Scanner acceptance mapping promotes a real inserted record", async () => {
    expect((await call("/account/bootstrap", { email: "mapping@test.invalid" }, "mutant-mapping-owner")).status).toBe(200);
    expect((await call("/motorcycles", { ...catalogMotorcycle(), id: "mutant-mapping-bike", currentMileage: 1000 }, "mutant-mapping-owner")).status).toBe(201);
    await proposal("mutant-mapping", undefined, "mutant-mapping-owner", "mutant-mapping-bike");
    const control = (await t.pool.query("select verification,provenance from maintenance_records where completion_operation_id='receipt:accepted'")).rows[0];
    const oracle = (row: any) => expect(row).toMatchObject({ verification: "owner_recorded", provenance: "SELF_REPORTED" });
    oracle(control);
    const original = maintenanceCommand.insertAuthoritativeMaintenanceRecord;
    const spy = vi.spyOn(maintenanceCommand, "insertAuthoritativeMaintenanceRecord").mockImplementation(async (tx, tables, input) => {
      const row = await original(tx, tables, input);
      const { sql } = await import("drizzle-orm");
      await tx.execute(sql`update maintenance_records set verification='document_verified', provenance='DOCUMENT_VERIFIED' where id=${row.id}`);
      return row;
    });
    try {
      expect((await call("/ai/receipt-proposals/mutant-mapping/commit", {}, "mutant-mapping-owner")).status).toBe(201);
      const changed = (await t.pool.query("select verification,provenance from maintenance_records where completion_operation_id='receipt:mutant-mapping'")).rows[0];
      expect(() => oracle(changed)).toThrow();
    } finally { spy.mockRestore(); }
  });
  it("rejects locked preparation, retrieval, commit and cancellation", async () => {
    await proposal("locked");
    await t.pool.query("update motorcycles set garage_access_type='SUBSCRIPTION_ONLY' where id='integrity-bike'");
    // A retained OWNED row consumes permanent capacity so reconciliation cannot promote this bike.
    await t.pool.query(`insert into motorcycles(id,owner_id,manufacturer,model,model_year,current_mileage,rahal_motorcycle_id,garage_access_type)
      values ('capacity','integrity','Honda','CB',2020,0,'RAHAL-MC-99999999999999999999999999999999','OWNED')`);
    try {
      expect((await call("/ai/media/image", { motorcycleId: "integrity-bike", objectPath: "/objects/uploads/test", requestId: "locked-image" })).status).toBe(423);
      for (const action of ["", "/commit", "/cancel"]) expect((await call(`/ai/receipt-proposals/locked${action}`, action ? {} : undefined)).status).toBe(423);
    } finally {
      await t.pool.query("delete from motorcycles where id='capacity'");
      await t.pool.query("update motorcycles set garage_access_type='OWNED' where id='integrity-bike'");
    }
  });
  it("rejects wrong epoch, absent legacy epoch, wrong owner and trash", async () => {
    await proposal("wrong-epoch", "previous-epoch");
    await proposal("legacy", null);
    for (const id of ["wrong-epoch", "legacy"]) expect((await call(`/ai/receipt-proposals/${id}/commit`, {})).body.code).toBe("SCANNER_OWNERSHIP_EPOCH_MISMATCH");
    expect((await call("/ai/receipt-proposals/legacy/commit", {}, "foreign")).status).toBe(404);
    await t.pool.query("update motorcycles set deleted_at=now(),purge_at=now()+interval '30 days' where id='integrity-bike'");
    try { expect((await call("/ai/receipt-proposals/legacy/commit", {})).status).toBe(404); }
    finally { await t.pool.query("update motorcycles set deleted_at=null,purge_at=null where id='integrity-bike'"); }
  });
  it("recovers abandoned reservations exactly once and rejects late commit", async () => {
    const id = await proposal("abandoned");
    await t.pool.query("update ai_credit_operations set created_at=now()-interval '31 minutes' where id=$1", [id]);
    await Promise.all([recoverAbandonedCredits(t), recoverAbandonedCredits(t)]);
    await expect(t.db.transaction(tx => commitCredits(tx, t, "integrity", id))).rejects.toMatchObject({ code: "CREDIT_OPERATION_REFUNDED" });
    expect((await t.pool.query("select status from ai_receipt_proposals where id='abandoned'")).rows[0].status).toBe("EXPIRED");
    expect((await t.pool.query("select id from ai_credit_ledger where operation_id=$1 and entry_type='REFUND'", [id])).rows).toHaveLength(1);
  });
  it("rejects stale revision and expiry; cancellation releases once", async () => {
    await proposal("stale");
    await t.pool.query("update ai_receipt_proposals set expected_revision=expected_revision+1 where id='stale'");
    expect((await call("/ai/receipt-proposals/stale/commit", {})).body.code).toBe("STALE_MOTORCYCLE_STATE");
    const expired = await proposal("expired");
    await t.pool.query("update ai_receipt_proposals set expires_at=now()-interval '1 second' where id='expired'");
    expect((await call("/ai/receipt-proposals/expired/commit", {})).status).toBe(409);
    expect((await t.pool.query("select status from ai_credit_operations where id=$1", [expired])).rows[0].status).toBe("REFUNDED");
    const cancelled = await proposal("cancel");
    expect((await call("/ai/receipt-proposals/cancel/cancel", {})).status).toBe(200);
    expect((await call("/ai/receipt-proposals/cancel/cancel", {})).status).toBe(200);
    expect((await t.pool.query("select id from ai_credit_ledger where operation_id=$1 and entry_type='REFUND'", [cancelled])).rows).toHaveLength(1);
    expect((await call("/ai/receipt-proposals/cancel/commit", {})).status).toBe(409);
  });
  it("rejects protected AI command values before operational handlers", async () => {
    for (const key of ["overallScore", "healthSnapshot", "calculationVersion", "ownerId", "ownershipEpoch", "installedComponents"]) {
      expect((await call("/ai/media/image", { [key]: "forged" })).body.code).toBe("AI_DOMAIN_WRITE_FORBIDDEN");
    }
    expect((await t.pool.query("select count(*)::int as count from health_snapshots where motorcycle_id='integrity-bike'")).rows[0].count).toBe(0);
    const authoritative = await call("/motorcycles/integrity-bike/health/recalculate", { overallScore: 100, calculationVersion: "10.0.0" });
    expect(authoritative.status).toBe(200);
    expect(authoritative.body.calculationVersion).toBe("9.0.0");
    expect(authoritative.body.overallScore).not.toBe(100);
  });
  it("replays Scanner request without a provider call or additional reservation", async () => {
    const id = await proposal("request-replay");
    const objectPath = "/objects/uploads/test";
    const requestHash = (await import("node:crypto")).createHash("sha256")
      .update(JSON.stringify({ motorcycleId: "integrity-bike", objectPath, kind: "receipt" })).digest("hex");
    await t.pool.query("update ai_receipt_proposals set request_hash=$1 where id='request-replay'", [requestHash]);
    const body = { motorcycleId: "integrity-bike", objectPath, requestId: "request-replay" };
    const results = await Promise.all([call("/ai/media/image", body), call("/ai/media/image", body)]);
    expect(results.map(r => r.status)).toEqual([200, 200]);
    expect((await t.pool.query("select id from ai_credit_ledger where operation_id=$1 and entry_type='RESERVE'", [id])).rows).toHaveLength(1);
    expect((await call("/ai/media/image", { ...body, objectPath: "/objects/uploads/different" })).status).toBe(409);
    await call("/ai/receipt-proposals/request-replay/cancel", {});
  });
  it("waits for concurrent deletion and rejects acceptance using the new lifecycle state", async () => {
    await proposal("concurrent-delete");
    const { lockGarageOwner } = await import("../lib/garageAccess");
    let unlock!: () => void;
    let acquired!: () => void;
    const ready = new Promise<void>(resolve => { acquired = resolve; });
    const release = new Promise<void>(resolve => { unlock = resolve; });
    const deleting = t.db.transaction(async tx => {
      await lockGarageOwner(tx, t, "integrity");
      acquired();
      await release;
      await tx.execute((await import("drizzle-orm")).sql`update motorcycles set deleted_at=now(),purge_at=now()+interval '30 days' where id='integrity-bike'`);
    });
    await ready;
    const accepting = call("/ai/receipt-proposals/concurrent-delete/commit", {});
    unlock();
    await deleting;
    try { expect((await accepting).status).toBe(404); }
    finally { await t.pool.query("update motorcycles set deleted_at=null,purge_at=null where id='integrity-bike'"); }
    expect((await t.pool.query("select id from maintenance_records where completion_operation_id='receipt:concurrent-delete'")).rows).toHaveLength(0);
  });
  it("persists the current epoch and frozen version; rejects mutation and permits only explicit purge", async () => {
    const response = await call("/motorcycles/integrity-bike/health/recalculate", {});
    expect(response.status).toBe(200);
    const snapshot = (await t.pool.query("select * from health_snapshots where motorcycle_id='integrity-bike'")).rows[0];
    expect(snapshot.calculation_version).toBe("9.0.0");
    const epoch = (await t.pool.query("select id from motorcycle_ownerships where motorcycle_id='integrity-bike' and status='CURRENT'")).rows[0];
    expect(snapshot.ownership_epoch).toBe(epoch.id);
    await expect(t.pool.query("update health_snapshots set overall_score=100 where id=$1", [snapshot.id])).rejects.toThrow(/immutable/);
    await expect(t.pool.query("delete from health_snapshots where id=$1", [snapshot.id])).rejects.toThrow(/immutable/);
    await t.db.transaction(async tx => {
      const { sql } = await import("drizzle-orm");
      await tx.execute(sql`select set_config('rahal.allow_health_snapshot_purge','on',true)`);
      await tx.execute(sql`delete from health_category_results where snapshot_id=${snapshot.id}`);
      await tx.execute(sql`delete from health_snapshots where id=${snapshot.id}`);
    });
    expect((await t.pool.query("select id from health_snapshots where id=$1", [snapshot.id])).rows).toHaveLength(0);
  });
  it.each(["transfer", "lock", "delete", "epoch", "duplicate", "recovery", "failure"])(
    "rejects stale provider results and preserves one effect: %s", async scenario => {
      const owner = `flight-${scenario}`;
      const bike = `${owner}-bike`;
      await call("/account/bootstrap", { email: `${owner}@test.invalid` }, owner);
      await t.db.transaction(tx => saveScannerDecision(tx, t, owner, "GRANTED"));
      expect((await call("/motorcycles", { ...catalogMotorcycle(), id: bike, currentMileage:1000 }, owner)).status).toBe(201);
      const path = `/objects/uploads/${owner}`;
      const bytes = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aCb8AAAAASUVORK5CYII=", "base64");
      await t.db.insert(t.uploadClaimsTable).values({
        purpose: "smart_scanner_external_ai_processing", status: "COMPLETED", completedAt: new Date(),
        id: owner, ownerId:owner, motorcycleId:bike, objectPath:path, mimeType:"image/png",
        declaredSize:bytes.length, actualSize:bytes.length, detectedMimeType:"image/png",
        checksum:createHash("sha256").update(bytes).digest("hex"), providerGeneration:"1",
        expiresAt:new Date(Date.now()+900000),
      });
      vi.spyOn(ObjectStorageService.prototype, "file").mockResolvedValue({
        getMetadata:async () => [{size:bytes.length,contentType:"image/png",generation:"1"}],
        createReadStream:() => Readable.from([bytes]),
      });
      vi.spyOn(ObjectStorageService.prototype, "delete").mockResolvedValue();
      let dispatched!: () => void;
      let finish!: () => void;
      const ready = new Promise<void>(resolve => {dispatched=resolve;});
      const release = new Promise<void>(resolve => {finish=resolve;});
      setReceiptExtractorForTests(async () => {
        dispatched(); await release;
        if(scenario==="failure") throw new Error("simulated provider failure");
        return {issuer:"Owner receipt",invoiceNumber:owner,receiptDate:new Date().toISOString().slice(0,10),
          total:"10",currency:"USD",completedMileage:1000,work:"Oil service"};
      });
      try {
        const body = {motorcycleId:bike,objectPath:path,requestId:owner};
        const request = call("/ai/media/image",body,owner);
        await ready;
        if(scenario==="transfer") await t.pool.query("update motorcycles set owner_id='foreign' where id=$1",[bike]);
        if(scenario==="delete") await t.pool.query("update motorcycles set deleted_at=now(),purge_at=now()+interval '30 days' where id=$1",[bike]);
        if(scenario==="lock") {
          await t.pool.query("update motorcycles set garage_access_type='SUBSCRIPTION_ONLY' where id=$1",[bike]);
          await t.pool.query(`insert into motorcycles(id,owner_id,manufacturer,model,model_year,current_mileage,rahal_motorcycle_id,garage_access_type)
            values ($1,$2,'Honda','CB',2020,0,'RAHAL-MC-88888888888888888888888888888888','OWNED')`,[`${owner}-capacity`,owner]);
        }
        if(scenario==="epoch") {
          await t.pool.query("update motorcycle_ownerships set status='HISTORICAL',ended_at=now() where motorcycle_id=$1",[bike]);
          await t.pool.query("insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status) values ($1,$2,$3,'CURRENT')",[`${owner}-new`,bike,owner]);
        }
        if(scenario==="recovery") {
          await t.pool.query("update ai_credit_operations set created_at=now()-interval '31 minutes' where user_id=$1",[owner]);
          await Promise.all([recoverAbandonedCredits(t),recoverAbandonedCredits(t)]);
        }
        if(scenario==="duplicate") expect((await call("/ai/media/image",body,owner)).status).toBe(200);
        finish();
        const response = await request;
        const proposal = (await t.pool.query("select * from ai_receipt_proposals where user_id=$1",[owner])).rows[0];
        if(scenario==="duplicate") {
          expect(response.status).toBe(201);
          const url = `/ai/receipt-proposals/${proposal.id}/commit`;
          expect((await Promise.all([call(url,{},owner),call(url,{},owner)])).map(r=>r.status).sort()).toEqual([200,201]);
          expect((await t.pool.query("select id from maintenance_records where motorcycle_id=$1",[bike])).rows).toHaveLength(1);
        } else {
          expect(response.status).toBeGreaterThanOrEqual(400);
          expect(["FAILED","EXPIRED"]).toContain(proposal.status);
          expect((await t.pool.query("select id from maintenance_records where motorcycle_id=$1",[bike])).rows).toHaveLength(0);
          expect((await t.pool.query("select status from ai_credit_operations where user_id=$1",[owner])).rows[0].status).toBe("REFUNDED");
          if(scenario==="failure" || scenario==="recovery") {
            await call("/ai/media/image",body,owner);
            expect((await t.pool.query("select id from ai_credit_operations where user_id=$1",[owner])).rows).toHaveLength(1);
          }
        }
      } finally { finish?.(); setReceiptExtractorForTests(); vi.restoreAllMocks(); }
    }, 20000);
});