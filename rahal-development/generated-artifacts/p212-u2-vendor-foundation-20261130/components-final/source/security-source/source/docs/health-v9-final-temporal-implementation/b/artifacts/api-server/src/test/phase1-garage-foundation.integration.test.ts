import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { readFileSync } from "node:fs";
import { createPhase1Database, catalogMotorcycle } from "./phase1Harness";
import { ObjectStorageService } from "../lib/objectStorage";
import { cleanupObject } from "../routes/storage";

type Response = { status: number; body: any };

describe("Phase 1 garage data foundation", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, body?: unknown, user?: string) => Promise<Response>;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;
  const originalFile = ObjectStorageService.prototype.file;
  const originalSeal = ObjectStorageService.prototype.seal;

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", () => resolve()));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body, user = "foundation-owner") => {
      const headers: Record<string, string> = user ? fixture.auth(user) : {};
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    };
    ObjectStorageService.prototype.file = async function () {
      return {
        async getMetadata() {
          return [{ size: "128", contentType: "image/jpeg", generation: "test-generation" }];
        },
      } as any;
    };
    ObjectStorageService.prototype.seal = async (path, generation) => ({ objectPath: path, generation });
  });

  afterAll(async () => {
    ObjectStorageService.prototype.file = originalFile;
    ObjectStorageService.prototype.seal = originalSeal;
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  async function bootstrap(user: string) {
    const result = await call("POST", "/account/bootstrap", { email: `${user}@example.test` }, user);
    expect(result.status, JSON.stringify(result.body)).toBe(200);
  }

  async function bike(user = "foundation-owner", id = `foundation-bike-${user}`) {
    await bootstrap(user);
    const result = await call("POST", "/motorcycles", catalogMotorcycle({ id }), user);
    expect(result.status, JSON.stringify(result.body)).toBe(201);
    return result.body;
  }

  async function pendingClaim({
    id,
    ownerId,
    motorcycleId,
    status = "PENDING",
    consumedAt = null,
    mimeType = "image/jpeg",
    declaredSize = 128,
  }: {
    id: string;
    ownerId: string;
    motorcycleId: string;
    status?: string;
    consumedAt?: Date | null;
    mimeType?: string;
    declaredSize?: number;
  }) {
    await sql(
      `insert into private_upload_claims
        (id, owner_id, motorcycle_id, object_path, mime_type, declared_name, declared_size,
         status, consumed_at, expires_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        id,
        ownerId,
        motorcycleId,
        `/objects/uploads/${id}`,
        mimeType,
        `${id}.bin`,
        declaredSize,
        status,
        consumedAt,
        new Date(Date.now() + 15 * 60 * 1000),
      ],
    );
  }

  it("allows profile fields, records each field audit, preserves description, and rejects immutable fields", async () => {
    const user = "profile-foundation-owner";
    const created = await bike(user);
    const updated = await call("PATCH", `/motorcycles/${created.id}`, {
      expectedRevision: created.revision,
      nickname: "Roadster",
      color: "red",
      description: "Daily ride",
      vin: "JYARM061000000000",
      plateNumber: "ABC-123",
      reason: "Owner correction",
    }, user);
    expect(updated.status).toBe(200);
    expect(updated.body.description).toBe("Daily ride");
    expect(updated.body.currentMileage).toBe(created.currentMileage);
    expect((await sql(
      `select field_name, before_value, after_value, revision
       from motorcycle_profile_change_events where motorcycle_id=$1 order by field_name`,
      [created.id],
    ))).toEqual(expect.arrayContaining([
      expect.objectContaining({ field_name: "nickname", after_value: "Roadster" }),
      expect.objectContaining({ field_name: "color", after_value: "red" }),
      expect.objectContaining({ field_name: "description", after_value: "Daily ride" }),
      expect.objectContaining({ field_name: "vin", after_value: "JYARM061000000000" }),
      expect.objectContaining({ field_name: "plateNumber", after_value: "ABC-123" }),
    ]));
    expect((await call("PATCH", `/motorcycles/${created.id}`, {
      expectedRevision: updated.body.revision,
      manufacturer: "Yamaha",
    }, user)).body.code).toBe("CATALOG_IDENTITY_IMMUTABLE");
    expect((await call("PATCH", `/motorcycles/${created.id}`, {
      expectedRevision: updated.body.revision,
      currentMileage: 42,
    }, user)).body.code).toBe("PROFILE_FIELD_IMMUTABLE");
    expect((await call("PATCH", `/motorcycles/${created.id}`, {
      expectedRevision: created.revision,
      nickname: "stale",
    }, user)).body.code).toBe("REVISION_CONFLICT");
    await bootstrap("another-foundation-owner");
    expect(await call("PATCH", `/motorcycles/${created.id}`, {
      expectedRevision: updated.body.revision,
      nickname: "intruder",
    }, "another-foundation-owner")).toMatchObject({ status: 404 });
  });

  it("retains a plate from create through owner reads, unrelated edits, trash, and restore", async () => {
    const owner = "plate-create-owner";
    const outsider = "plate-create-outsider";
    await bootstrap(owner);
    await bootstrap(outsider);
    const createPayload = {
      ...catalogMotorcycle({ id: "plate-create-bike" }),
      nickname: "Plate test", color: "Black", vin: "1HGBH41JXMN109186",
      plateNumber: "C1C-PLATE-74", currentMileage: 2468,
    };
    expect(createPayload.plateNumber).toBe("C1C-PLATE-74");
    const created = await call("POST", "/motorcycles", createPayload, owner);
    expect(created).toMatchObject({ status: 201, body: {
      plateNumber: "C1C-PLATE-74", color: "Black", vin: "1HGBH41JXMN109186",
      currentMileage: "2468.000", ownerId: owner,
    } });
    const id = created.body.id;
    expect((await sql("select plate_number from motorcycles where id=$1", [id]))[0].plate_number).toBe("C1C-PLATE-74");
    expect((await call("GET", `/motorcycles/${id}`, undefined, owner)).body.plateNumber).toBe("C1C-PLATE-74");
    expect((await call("GET", "/motorcycles", undefined, owner)).body)
      .toEqual(expect.arrayContaining([expect.objectContaining({ id, plateNumber: "C1C-PLATE-74" })]));
    expect((await call("GET", "/motorcycles", undefined, outsider)).body).toEqual([]);
    expect((await call("GET", `/motorcycles/${id}`, undefined, outsider)).status).toBe(404);
    expect(await call("PATCH", `/motorcycles/${id}`, {
      expectedRevision: created.body.revision, nickname: "Edited without plate", color: "Red",
    }, owner)).toMatchObject({ status: 200, body: {
      plateNumber: "C1C-PLATE-74", nickname: "Edited without plate", color: "Red",
    } });
    const edited = await call("GET", `/motorcycles/${id}`, undefined, owner);
    expect(edited.body).toMatchObject({
      plateNumber: "C1C-PLATE-74", nickname: "Edited without plate", color: "Red",
      vin: "1HGBH41JXMN109186", currentMileage: "2468.000", ownerId: owner,
    });
    expect((await call("PATCH", `/motorcycles/${id}`, {
      expectedRevision: edited.body.revision, nickname: "Unauthorized edit",
    }, outsider)).status).toBe(404);
    // A new authenticated read after bootstrap models the server side of a fresh sign-in.
    await bootstrap(owner);
    expect((await call("GET", `/motorcycles/${id}`, undefined, owner)).body)
      .toMatchObject({ plateNumber: "C1C-PLATE-74", nickname: "Edited without plate", color: "Red" });
    expect((await call("DELETE", `/motorcycles/${id}`, {
      expectedRevision: edited.body.revision,
    }, owner)).status).toBe(204);
    expect((await call("GET", `/motorcycles/${id}`, undefined, owner)).status).toBe(404);
    expect((await sql("select plate_number, deleted_at from motorcycles where id=$1", [id]))[0])
      .toMatchObject({ plate_number: "C1C-PLATE-74", deleted_at: expect.any(Date) });
    const restored = await call("POST", `/motorcycles/${id}/restore`, {
      expectedRevision: edited.body.revision + 1,
    }, owner);
    expect(restored).toMatchObject({ status: 200, body: { plateNumber: "C1C-PLATE-74" } });
    expect((await call("GET", `/motorcycles/${id}`, undefined, owner)).body.plateNumber).toBe("C1C-PLATE-74");
    expect((await call("GET", `/motorcycles/${id}`, undefined, outsider)).status).toBe(404);
  });

  it("enforces mileage values, trusted-source allowlists, idempotency, and evidence ownership", async () => {
    const user = "mileage-foundation-owner";
    const other = "mileage-other-owner";
    const created = await bike(user);
    const otherBike = await bike(other, "mileage-other-bike");
    await sql(
      `insert into motorcycle_evidence
        (id,motorcycle_id,owner_id,evidence_type,source,confidence,created_by)
       values ($1,$2,$3,'OWNER_REPORTED','OWNER_REPORTED','LOW',$3)`,
      ["mileage-evidence", created.id, user],
    );
    await sql(
      `insert into motorcycle_evidence
        (id,motorcycle_id,owner_id,evidence_type,source,confidence,created_by)
       values ($1,$2,$3,'OWNER_REPORTED','OWNER_REPORTED','LOW',$3)`,
      ["foreign-evidence", otherBike.id, other],
    );
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, {
      operationId: "mileage-negative", mileage: -1,
    }, user)).status).toBe(400);
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, {
      operationId: "mileage-forged", mileage: 10, source: "SYSTEM_TRACKED", provenance: "SYSTEM_TRACKED",
    }, user)).status).toBe(400);
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, {
      operationId: "mileage-foreign-evidence", mileage: 10, evidenceId: "foreign-evidence",
    }, user)).status).toBe(400);
    const event = await call("POST", `/motorcycles/${created.id}/mileage-events`, {
      operationId: "mileage-once", mileage: 10, evidenceId: "mileage-evidence",
    }, user);
    expect(event.status).toBe(201);
    const replay = await call("POST", `/motorcycles/${created.id}/mileage-events`, {
      operationId: "mileage-once", mileage: 10, evidenceId: "mileage-evidence",
    }, user);
    expect(replay.status).toBe(201);
    expect(replay.body.id).toBe(event.body.id);
    expect((await sql("select count(*)::int as n from motorcycle_mileage_events where operation_id=$1", ["mileage-once"]))[0].n).toBe(1);
    const correction = await call("POST", `/motorcycles/${created.id}/mileage-corrections`, {
      operationId: "correction-once", previousMileage: 0, correctedMileage: 12, reason: "Dashboard evidence",
    }, user);
    expect(correction.status).toBe(201);
    expect(correction.body.revision).toBe(created.revision);
    expect(correction.body.status).toBe("PENDING");
    expect((await sql("select current_mileage from motorcycles where id=$1", [created.id]))[0].current_mileage)
      .toBe("0.000");
    expect((await call("POST", `/motorcycles/${created.id}/mileage-corrections`, {
      operationId: "correction-wrong-previous", previousMileage: 999, correctedMileage: 12, reason: "Wrong baseline",
    }, user)).status).toBe(409);
    expect((await call("POST", `/motorcycles/${created.id}/mileage-corrections`, {
      operationId: "correction-once", previousMileage: 0, correctedMileage: 12, reason: "Dashboard evidence",
    }, user)).body.id).toBe(correction.body.id);
    await expect(sql("update motorcycle_mileage_events set mileage=99 where operation_id='mileage-once'")).rejects.toThrow();
    await expect(sql("delete from motorcycle_mileage_corrections where operation_id='correction-once'")).rejects.toThrow();
  });

  it("completes uploads only when provider metadata matches the claim and rejects replay/foreign claims", async () => {
    const user = "upload-foundation-owner";
    const other = "upload-other-owner";
    const created = await bike(user);
    const otherBike = await bike(other, "upload-other-bike");
    await pendingClaim({ id: "upload-good", ownerId: user, motorcycleId: created.id });
    const completed = await call("POST", "/storage/uploads/complete", { claimId: "upload-good" }, user);
    expect(completed).toMatchObject({ status: 200, body: { status: "COMPLETED" } });
    expect(await call("POST", "/storage/uploads/complete", { claimId: "upload-good" }, user)).toEqual(completed);
    await pendingClaim({ id: "upload-foreign", ownerId: other, motorcycleId: otherBike.id });
    expect((await call("POST", "/storage/uploads/complete", { claimId: "upload-foreign" }, user)).body.code).toBe("UPLOAD_CLAIM_INVALID");
    await pendingClaim({ id: "upload-expired", ownerId: user, motorcycleId: created.id });
    await sql("update private_upload_claims set expires_at=now()-interval '1 minute' where id='upload-expired'");
    expect((await call("POST", "/storage/uploads/complete", { claimId: "upload-expired" }, user)).body.code).toBe("UPLOAD_CLAIM_INVALID");
    await pendingClaim({ id: "upload-mismatch", ownerId: user, motorcycleId: created.id, declaredSize: 129 });
    expect((await call("POST", "/storage/uploads/complete", { claimId: "upload-mismatch" }, user)).body.code).toBe("UPLOAD_METADATA_MISMATCH");
  });

  it("issues owner-bound private photo claims and completes each receipt only once", async () => {
    const owner = "claim-request-owner";
    const outsider = "claim-request-outsider";
    const created = await bike(owner, "claim-request-bike");
    await bootstrap(outsider);
    const originalUploadUrl = ObjectStorageService.prototype.uploadUrl;
    ObjectStorageService.prototype.uploadUrl = async () => ({
      uploadURL: "https://uploads.example.test/one",
      objectPath: "/objects/uploads/claim-request-one",
    });
    try {
      const body = { motorcycleId: created.id, name: "bike.jpg", size: 128, contentType: "image/jpeg" };
      expect((await call("POST", "/storage/uploads/request-url", body, outsider)).status).toBe(404);
      const requested = await call("POST", "/storage/uploads/request-url", body, owner);
      expect(requested).toMatchObject({ status: 200, body: {
        objectPath: "/objects/uploads/claim-request-one",
        metadata: { name: "bike.jpg", size: 128, contentType: "image/jpeg" },
        expiresAt: expect.any(String),
      } });
      const claim = (await sql(
        `select id, owner_id, motorcycle_id, object_path, mime_type, declared_size, status, completed_at
         from private_upload_claims where object_path=$1`,
        [requested.body.objectPath],
      ))[0];
      expect(claim).toMatchObject({
        owner_id: owner, motorcycle_id: created.id,
        object_path: requested.body.objectPath, mime_type: "image/jpeg",
        declared_size: "128", status: "PENDING", completed_at: null,
      });
      expect((await call("POST", "/storage/uploads/complete", { claimId: claim.id }, outsider)).status).toBe(409);
      const completed = await call("POST", "/storage/uploads/complete", { claimId: claim.id }, owner);
      expect(completed).toMatchObject({ status: 200, body: { claimId: claim.id, status: "COMPLETED" } });
      expect(await call("POST", "/storage/uploads/complete", { claimId: claim.id }, owner)).toEqual(completed);
      const saved = (await sql("select status, completed_at from private_upload_claims where id=$1", [claim.id]))[0];
      expect(saved).toMatchObject({ status: "COMPLETED", completed_at: expect.any(Date) });
      expect((await sql("select count(*)::int as n from private_upload_claims where object_path=$1", [requested.body.objectPath]))[0].n).toBe(1);
    } finally {
      ObjectStorageService.prototype.uploadUrl = originalUploadUrl;
    }
  });

  it("rejects PDF claims when migrating an existing motorcycle image", async () => {
    const user = "migration-pdf-foundation-owner";
    await bootstrap(user);
    const motorcycleId = `${user}:pdf-migration-bike`;
    const created = await call("POST", "/account/migrate", {
      motorcycles: [{ id: "pdf-migration-bike", manufacturer: "Honda", model: "CB", year: "2020", mileage: 0 }],
    }, user);
    expect(created.status).toBe(200);
    await pendingClaim({
      id: "migration-pdf-claim",
      ownerId: user,
      motorcycleId,
      status: "COMPLETED",
      mimeType: "application/pdf",
    });
    await sql(
      `update private_upload_claims
       set actual_size=128, detected_mime_type='application/pdf', completed_at=now()
       where id='migration-pdf-claim'`,
    );
    const rejected = await call("POST", "/account/migrate", {
      motorcycles: [{
        id: "pdf-migration-bike",
        manufacturer: "Honda",
        model: "CB",
        year: "2020",
        mileage: 0,
        imageUrl: "/objects/uploads/migration-pdf-claim",
      }],
    }, user);
    expect(rejected.status).toBe(400);
    expect(rejected.body.error).toBe("Invalid motorcycle migration request.");
    expect((await sql("select image_url from motorcycles where id=$1", [motorcycleId]))[0].image_url).toBeNull();
  });

  it("installs a verified migration JPEG once and replays consumed-claim migration without mutation", async () => {
    const user = "migration-jpeg-foundation-owner";
    await bootstrap(user);
    const motorcycleId = `${user}:migration-jpeg-bike`;
    expect((await call("POST", "/account/migrate", {
      motorcycles: [{ id: "migration-jpeg-bike", manufacturer: "Honda", model: "CB", year: "2020", mileage: 0 }],
    }, user)).status).toBe(200);
    await pendingClaim({
      id: "migration-jpeg-claim",
      ownerId: user,
      motorcycleId,
      status: "COMPLETED",
      mimeType: "image/jpeg",
    });
    await sql(
      `update private_upload_claims
       set actual_size=128, detected_mime_type='image/jpeg', completed_at=now(), provider_generation='migration-jpeg'
       where id='migration-jpeg-claim'`,
    );
    const syncBeforeImage = (await sql(
      `select count(*)::int as n from sync_changes where owner_id=$1 and entity_id=$2`,
      [user, motorcycleId],
    ))[0].n;
    const payload = {
      motorcycles: [{
        id: "migration-jpeg-bike",
        manufacturer: "Honda",
        model: "CB",
        year: "2020",
        mileage: 0,
        imageUrl: "/objects/uploads/migration-jpeg-claim",
      }],
    };
    expect((await call("POST", "/account/migrate", payload, user)).status).toBe(200);
    const installed = (await sql(
      `select image_url, revision from motorcycles where id=$1`,
      [motorcycleId],
    ))[0];
    expect(installed).toMatchObject({ image_url: "/objects/uploads/migration-jpeg-claim", revision: 2 });
    expect((await sql(
      `select count(*)::int as n from motorcycle_assets where motorcycle_id=$1 and object_path=$2 and status='ACTIVE'`,
      [motorcycleId, "/objects/uploads/migration-jpeg-claim"],
    ))[0].n).toBe(1);
    expect((await sql(
      `select count(*)::int as n from motorcycle_profile_change_events where motorcycle_id=$1 and field_name='photoAsset'`,
      [motorcycleId],
    ))[0].n).toBe(1);
    expect((await sql(
      `select count(*)::int as n from sync_changes where owner_id=$1 and entity_id=$2`,
      [user, motorcycleId],
    ))[0].n).toBe(syncBeforeImage + 1);
    expect((await sql("select status, consumed_at from private_upload_claims where id='migration-jpeg-claim'"))[0])
      .toMatchObject({ status: "CONSUMED" });
    expect((await call("POST", "/account/migrate", payload, user)).status).toBe(200);
    expect((await sql(
      `select image_url, revision from motorcycles where id=$1`,
      [motorcycleId],
    ))[0]).toEqual(installed);
    expect((await sql(
      `select count(*)::int as n from motorcycle_assets where motorcycle_id=$1 and object_path=$2`,
      [motorcycleId, "/objects/uploads/migration-jpeg-claim"],
    ))[0].n).toBe(1);
    expect((await sql(
      `select count(*)::int as n from motorcycle_profile_change_events where motorcycle_id=$1 and field_name='photoAsset'`,
      [motorcycleId],
    ))[0].n).toBe(1);
    expect((await sql(
      `select count(*)::int as n from sync_changes where owner_id=$1 and entity_id=$2`,
      [user, motorcycleId],
    ))[0].n).toBe(syncBeforeImage + 1);
  });

  it("does not replace an existing cloud primary photo during migration and leaves the new claim pending", async () => {
    const user = "migration-existing-photo-foundation-owner";
    await bootstrap(user);
    const motorcycleId = `${user}:existing-photo-bike`;
    expect((await call("POST", "/account/migrate", {
      motorcycles: [{ id: "existing-photo-bike", manufacturer: "Honda", model: "CB", year: "2020", mileage: 0 }],
    }, user)).status).toBe(200);
    const existingPath = "/objects/uploads/existing-cloud-photo";
    await sql("update motorcycles set image_url=$1, revision=2 where id=$2", [existingPath, motorcycleId]);
    await sql(
      `insert into motorcycle_assets
        (id,owner_id,motorcycle_id,kind,object_path,requested_mime_type,detected_mime_type,
         declared_size,actual_size,provider_generation,operation_id,operation_hash,is_primary,status)
       values ('existing-cloud-asset',$1,$2,'PHOTO',$3,'image/jpeg','image/jpeg',128,128,'existing-generation',
         'existing-cloud-operation','existing-cloud-operation-hash',true,'ACTIVE')`,
      [user, motorcycleId, existingPath],
    );
    await pendingClaim({
      id: "migration-replacement-claim",
      ownerId: user,
      motorcycleId,
      status: "COMPLETED",
      mimeType: "image/jpeg",
    });
    await sql(
      `update private_upload_claims
       set actual_size=128, detected_mime_type='image/jpeg', completed_at=now(), provider_generation='replacement-generation'
       where id='migration-replacement-claim'`,
    );
    const result = await call("POST", "/account/migrate", {
      motorcycles: [{
        id: "existing-photo-bike",
        manufacturer: "Honda",
        model: "CB",
        year: "2020",
        mileage: 0,
        imageUrl: "/objects/uploads/migration-replacement-claim",
      }],
    }, user);
    expect(result.status).toBe(200);
    expect((await sql("select image_url, revision from motorcycles where id=$1", [motorcycleId]))[0])
      .toEqual({ image_url: existingPath, revision: 2 });
    expect((await sql(
      `select object_path, status, is_primary from motorcycle_assets where motorcycle_id=$1 order by id`,
      [motorcycleId],
    ))).toEqual([{ object_path: existingPath, status: "ACTIVE", is_primary: true }]);
    expect((await sql("select status, consumed_at from private_upload_claims where id='migration-replacement-claim'"))[0])
      .toMatchObject({ status: "COMPLETED", consumed_at: null });
  });

  it("attaches only completed image claims, uses CAS, retains replaced assets, and rolls back invalid claims", async () => {
    const user = "photo-foundation-owner";
    const created = await bike(user);
    await pendingClaim({ id: "photo-one", ownerId: user, motorcycleId: created.id, status: "COMPLETED" });
    await sql(
      `update private_upload_claims
       set actual_size=128, detected_mime_type='image/jpeg', completed_at=now(), provider_generation='one'
       where id='photo-one'`,
    );
    const first = await call("POST", `/motorcycles/${created.id}/photo`, {
      claimId: "photo-one", operationId: "photo-one-op", expectedRevision: created.revision,
    }, user);
    expect(first.status).toBe(201);
    expect(first.body.asset).toBeDefined();
    expect(first.body.asset.id).toEqual(expect.any(String));
    expect(first.body.revision).toEqual(expect.any(Number));
    const currentPhotoRevision = (await sql("select revision from motorcycles where id=$1", [created.id]))[0].revision;
    const replay = await call("POST", `/motorcycles/${created.id}/photo`, {
      claimId: "photo-one", operationId: "photo-one-op", expectedRevision: created.revision,
    }, user);
    expect(replay.status).toBe(201);
    expect(replay.body).toEqual(first.body);
    await pendingClaim({ id: "photo-pdf", ownerId: user, motorcycleId: created.id, status: "COMPLETED", mimeType: "application/pdf" });
    await sql(
      `update private_upload_claims
       set actual_size=128, detected_mime_type='application/pdf', completed_at=now()
       where id='photo-pdf'`,
    );
    const pdfAttach = await call("POST", `/motorcycles/${created.id}/photo`, {
      claimId: "photo-pdf", operationId: "photo-pdf-op", expectedRevision: currentPhotoRevision,
    }, user);
    expect(pdfAttach.status).toBe(409);
    expect(pdfAttach.body.error).toMatch(/photo|MIME|upload/i);
    const removed = await call("DELETE", `/motorcycles/${created.id}/photo`, {
      operationId: "photo-remove-op", expectedRevision: currentPhotoRevision,
    }, user);
    expect(removed.status).toBe(200);
    expect(removed.body.imageUrl).toBeNull();
    expect((await sql("select status from motorcycle_assets where object_path='/objects/uploads/photo-one'"))[0].status).toBe("REMOVED");
    const removedJob = (await sql(
      "select owner_scope, object_type, reason, next_retry_at from private_object_cleanup_jobs where object_path=$1",
      ["/objects/uploads/photo-one"],
    ))[0];
    expect(removedJob).toMatchObject({ owner_scope: user, object_type: "PHOTO", reason: "PHOTO_REMOVED" });
    expect(new Date(removedJob.next_retry_at).getTime()).toBeGreaterThan(Date.now() + 29 * 24 * 60 * 60 * 1000);
    const removeReplay = await call("DELETE", `/motorcycles/${created.id}/photo`, {
      operationId: "photo-remove-op", expectedRevision: currentPhotoRevision,
    }, user);
    expect(removeReplay.status).toBe(200);
    expect(removeReplay.body.revision).toBe(removed.body.revision);
    expect((await sql(
      "select count(*)::int as n from private_object_cleanup_jobs where object_path=$1",
      ["/objects/uploads/photo-one"],
    ))[0].n).toBe(1);
    const attachAfterRemove = await call("POST", `/motorcycles/${created.id}/photo`, {
      claimId: "photo-one", operationId: "photo-one-op", expectedRevision: created.revision,
    }, user);
    expect(attachAfterRemove.status).toBe(201);
    expect(attachAfterRemove.body).toEqual(first.body);
  });

  it("replaces a primary photo without changing mileage or exposing the bike to another owner", async () => {
    const owner = "replacement-photo-owner";
    const outsider = "replacement-photo-outsider";
    const created = await bike(owner, "replacement-photo-bike");
    await bootstrap(outsider);
    const originalMileage = created.currentMileage;
    const claim = async (id: string) => {
      await pendingClaim({ id, ownerId: owner, motorcycleId: created.id });
      const result = await call("POST", "/storage/uploads/complete", { claimId: id }, owner);
      expect(result).toMatchObject({ status: 200, body: { claimId: id, status: "COMPLETED" } });
    };
    await claim("replacement-photo-first");
    const first = await call("POST", `/motorcycles/${created.id}/photo`, {
      operationId: "replacement-first-op", claimId: "replacement-photo-first",
      expectedRevision: created.revision,
    }, owner);
    expect(first.status).toBe(201);
    await claim("replacement-photo-second");
    const denied = await call("POST", `/motorcycles/${created.id}/photo`, {
      operationId: "replacement-outsider-op", claimId: "replacement-photo-second",
      expectedRevision: first.body.revision,
    }, outsider);
    expect(denied.status).toBe(404);
    expect((await call("GET", `/motorcycles/${created.id}`, undefined, outsider)).status).toBe(404);
    expect((await call("PATCH", `/motorcycles/${created.id}`, {
      expectedRevision: first.body.revision, nickname: "stolen",
    }, outsider)).status).toBe(404);
    expect((await call("POST", `/motorcycles/${created.id}/mileage-events`, {
      operationId: "replacement-forged-mileage", mileage: 999,
    }, outsider)).status).toBe(404);
    expect((await call("DELETE", `/motorcycles/${created.id}/photo`, {
      operationId: "replacement-outsider-delete", expectedRevision: first.body.revision,
    }, outsider)).status).toBe(404);
    const stale = await call("POST", `/motorcycles/${created.id}/photo`, {
      operationId: "replacement-stale-op", claimId: "replacement-photo-second",
      expectedRevision: created.revision,
    }, owner);
    expect(stale.status).toBe(409);
    const second = await call("POST", `/motorcycles/${created.id}/photo`, {
      operationId: "replacement-second-op", claimId: "replacement-photo-second",
      expectedRevision: first.body.revision,
    }, owner);
    expect(second.status).toBe(201);
    expect((await call("POST", `/motorcycles/${created.id}/photo`, {
      operationId: "replacement-second-op", claimId: "replacement-photo-second",
      expectedRevision: first.body.revision,
    }, owner)).body).toEqual(second.body);
    expect((await call("GET", "/storage/objects/uploads/replacement-photo-second", undefined, outsider)).status).toBe(404);
    expect((await call("GET", "/storage/objects/uploads/replacement-photo-first", undefined, owner)).status).toBe(404);
    expect((await call("GET", "/storage/objects/uploads/not-an-issued-asset", undefined, owner)).status).toBe(404);
    const originalStream = ObjectStorageService.prototype.stream;
    ObjectStorageService.prototype.stream = async () =>
      new Response("image", { headers: { "Content-Type": "image/jpeg" } });
    try {
      expect((await call("GET", "/storage/objects/uploads/replacement-photo-second", undefined, owner)).status).toBe(200);
    } finally {
      ObjectStorageService.prototype.stream = originalStream;
    }
    const refreshed = await call("GET", `/motorcycles/${created.id}`, undefined, owner);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.imageUrl).toBe("/objects/uploads/replacement-photo-second");
    expect(refreshed.body.currentMileage).toBe(originalMileage);
    expect(refreshed.body.ownerId).toBe(owner);
    expect(await sql(
      `select object_path, status, is_primary from motorcycle_assets
       where motorcycle_id=$1 order by object_path`,
      [created.id],
    )).toEqual([
      { object_path: "/objects/uploads/replacement-photo-first", status: "REPLACED", is_primary: false },
      { object_path: "/objects/uploads/replacement-photo-second", status: "ACTIVE", is_primary: true },
    ]);
    expect((await sql(
      "select count(*)::int as n from motorcycles where id=$1 and image_url='/objects/uploads/replacement-photo-first'",
      [created.id],
    ))[0].n).toBe(0);
    expect((await sql("select count(*)::int as n from motorcycle_profile_change_events where motorcycle_id=$1 and field_name='photoAsset'", [created.id]))[0].n).toBe(2);
    expect((await sql("select status from private_upload_claims where id='replacement-photo-second'"))[0].status).toBe("CONSUMED");
    const replacementJob = (await sql(
      "select owner_scope, object_type, reason, next_retry_at from private_object_cleanup_jobs where object_path=$1",
      ["/objects/uploads/replacement-photo-first"],
    ))[0];
    expect(replacementJob).toMatchObject({ owner_scope: owner, object_type: "PHOTO", reason: "PHOTO_REPLACED" });
    expect(new Date(replacementJob.next_retry_at).getTime()).toBeGreaterThan(Date.now() + 29 * 24 * 60 * 60 * 1000);
    expect((await sql("select count(*)::int as n from private_object_cleanup_jobs where object_path=$1", ["/objects/uploads/replacement-photo-first"]))[0].n).toBe(1);
  });

  it("keeps photo/profile revisions linear and rejects a genuinely stale profile client", async () => {
    const owner = "photo-profile-revision-owner";
    const outsider = "photo-profile-revision-outsider";
    const created = await bike(owner, "photo-profile-revision-bike");
    await bootstrap(outsider);

    const completeClaim = async (id: string) => {
      await pendingClaim({ id, ownerId: owner, motorcycleId: created.id });
      await sql(
        `update private_upload_claims
         set actual_size=128, detected_mime_type='image/jpeg', completed_at=now(), provider_generation=$1
         where id=$2`,
        [`${id}-generation`, id],
      );
      expect(await call("POST", "/storage/uploads/complete", { claimId: id }, owner))
        .toMatchObject({ status: 200, body: { status: "COMPLETED" } });
    };

    const initial = await call("GET", `/motorcycles/${created.id}`, undefined, owner);
    expect(initial).toMatchObject({ status: 200, body: { revision: created.revision, imageUrl: null } });
    await completeClaim("photo-profile-revision-first");
    const first = await call("POST", `/motorcycles/${created.id}/photo`, {
      claimId: "photo-profile-revision-first",
      operationId: "photo-profile-revision-first-op",
      expectedRevision: initial.body.revision,
    }, owner);
    expect(first).toMatchObject({ status: 201, body: { revision: initial.body.revision + 1 } });

    const profile = await call("PATCH", `/motorcycles/${created.id}`, {
      expectedRevision: first.body.revision,
      nickname: "Revision-safe",
    }, owner);
    expect(profile).toMatchObject({ status: 200, body: { revision: first.body.revision + 1, nickname: "Revision-safe" } });

    await completeClaim("photo-profile-revision-second");
    const replacement = await call("POST", `/motorcycles/${created.id}/photo`, {
      claimId: "photo-profile-revision-second",
      operationId: "photo-profile-revision-second-op",
      expectedRevision: profile.body.revision,
    }, owner);
    expect(replacement).toMatchObject({ status: 201, body: { revision: profile.body.revision + 1 } });

    const originalStream = ObjectStorageService.prototype.stream;
    ObjectStorageService.prototype.stream = async () =>
      new Response("image", { headers: { "Content-Type": "image/jpeg" } });
    try {
      expect((await call("GET", "/storage/objects/uploads/photo-profile-revision-second", undefined, owner)).status).toBe(200);
      expect((await call("GET", "/storage/objects/uploads/photo-profile-revision-second", undefined, outsider)).status).toBe(404);
    } finally {
      ObjectStorageService.prototype.stream = originalStream;
    }

    const removed = await call("DELETE", `/motorcycles/${created.id}/photo`, {
      operationId: "photo-profile-revision-remove-op",
      expectedRevision: replacement.body.revision,
    }, owner);
    expect(removed).toMatchObject({ status: 200, body: { revision: replacement.body.revision + 1, imageUrl: null } });
    expect((await call("GET", `/motorcycles/${created.id}`, undefined, owner)).body.revision).toBe(removed.body.revision);
    expect((await call("GET", "/storage/objects/uploads/photo-profile-revision-first", undefined, owner)).status).toBe(404);
    expect((await call("GET", "/storage/objects/uploads/photo-profile-revision-second", undefined, owner)).status).toBe(404);
    expect((await call("GET", `/motorcycles/${created.id}`, undefined, outsider)).status).toBe(404);

    const staleBike = await bike(owner, "photo-profile-revision-stale-bike");
    const clientARevision = staleBike.revision;
    const clientB = await call("PATCH", `/motorcycles/${staleBike.id}`, {
      expectedRevision: clientARevision,
      nickname: "Client B",
    }, owner);
    expect(clientB).toMatchObject({ status: 200, body: { nickname: "Client B", revision: clientARevision + 1 } });
    expect(await call("PATCH", `/motorcycles/${staleBike.id}`, {
      expectedRevision: clientARevision,
      nickname: "Client A overwrite",
    }, owner)).toMatchObject({ status: 409, body: { code: "REVISION_CONFLICT" } });
    expect((await call("GET", `/motorcycles/${staleBike.id}`, undefined, owner)).body)
      .toMatchObject({ nickname: "Client B", revision: clientB.body.revision });
  });

  it("authorizes an asset-backed primary independently of the image_url mirror and rejects stale mirror paths", async () => {
    const owner = "asset-authority-photo-owner";
    const outsider = "asset-authority-photo-outsider";
    const created = await bike(owner, "asset-authority-photo-bike");
    await bootstrap(outsider);
    const assetPath = "/objects/uploads/asset-authority-photo";
    const stalePath = "/objects/uploads/stale-photo-mirror";
    await pendingClaim({
      id: "asset-authority-photo-claim",
      ownerId: owner,
      motorcycleId: created.id,
      status: "CONSUMED",
    });
    await sql(
      `update private_upload_claims
       set actual_size=128, detected_mime_type='image/jpeg', completed_at=now(), consumed_at=now(),
           provider_generation='asset-authority-generation'
       where id='asset-authority-photo-claim'`,
    );
    await sql(
      `insert into motorcycle_assets
        (id,owner_id,motorcycle_id,upload_claim_id,kind,object_path,requested_mime_type,detected_mime_type,
         declared_size,actual_size,provider_generation,operation_id,operation_hash,is_primary,status)
       values ('asset-authority-photo-asset',$1,$2,'asset-authority-photo-claim','PHOTO',$3,'image/jpeg','image/jpeg',
         128,128,'asset-authority-generation','asset-authority-photo-op','asset-authority-photo-hash',true,'ACTIVE')`,
      [owner, created.id, assetPath],
    );

    const originalStream = ObjectStorageService.prototype.stream;
    ObjectStorageService.prototype.stream = async () =>
      new Response("image", { headers: { "Content-Type": "image/jpeg" } });
    try {
      // The primary asset is the authorization authority even when its
      // compatibility mirror is null.
      expect((await call("GET", assetPath.replace("/objects", "/storage/objects"), undefined, owner)).status).toBe(200);
      expect((await call("GET", assetPath.replace("/objects", "/storage/objects"), undefined, outsider)).status).toBe(404);

      await sql("update motorcycles set image_url=$1 where id=$2", [stalePath, created.id]);
      // A stale mirror must not grant access to an object without an active
      // asset, while the asset-backed primary remains downloadable.
      expect((await call("GET", stalePath.replace("/objects", "/storage/objects"), undefined, owner)).status).toBe(404);
      expect((await call("GET", assetPath.replace("/objects", "/storage/objects"), undefined, owner)).status).toBe(200);
      const legacy = await bike(owner, "legacy-photo-only-bike");
      await sql("update motorcycles set image_url=$1 where id=$2", ["/objects/uploads/legacy-photo-only", legacy.id]);
      expect((await call("GET", "/storage/objects/uploads/legacy-photo-only", undefined, owner)).status).toBe(200);
      expect((await call("GET", "/storage/objects/uploads/legacy-photo-only", undefined, outsider)).status).toBe(404);
    } finally {
      ObjectStorageService.prototype.stream = originalStream;
    }
  });

  it("surfaces provider deletion failure and allows an explicit retry", async () => {
    const created = await bike("cleanup-retry");
    await pendingClaim({ id: "provider-delete-photo", ownerId: "cleanup-retry", motorcycleId: created.id });
    await sql("update private_upload_claims set expires_at=now()-interval '1 second' where id='provider-delete-photo'");
    const originalDelete = ObjectStorageService.prototype.delete;
    let attempts = 0;
    ObjectStorageService.prototype.delete = async () => {
      attempts++;
      if (attempts === 1) throw new Error("provider deletion unavailable");
    };
    try {
      await expect(cleanupObject("/objects/uploads/provider-delete-photo")).rejects.toThrow("provider deletion unavailable");
      // cleanupObject has no retry queue or implicit second attempt; callers
      // must explicitly retry after a provider failure.
      expect(attempts).toBe(1);
      await expect(cleanupObject("/objects/uploads/provider-delete-photo")).resolves.toBeUndefined();
      expect(attempts).toBe(2);
    } finally {
      ObjectStorageService.prototype.delete = originalDelete;
    }
  });
  it("defers stale cleanup while a canonical reference or reusable claim exists", async () => {
    const user = "cleanup-reference";
    const created = await bike(user);
    await pendingClaim({ id:"cleanup-reference",ownerId:user,motorcycleId:created.id });
    const path="/objects/uploads/cleanup-reference";
    await expect(cleanupObject(path)).rejects.toThrow("claim remains usable");
    await sql("update private_upload_claims set consumed_at=now() where id='cleanup-reference'");
    await sql("update motorcycles set image_url=$1 where id=$2",[path,created.id]);
    await expect(cleanupObject(path)).rejects.toThrow("remains referenced");
    await expect(cleanupObject("/objects/uploads/untracked")).rejects.toThrow("tracked upload claim");
  });
  it("binds completion to the sealed path once and does not commit provider-copy failure",async()=>{
    const user="sealed-upload";
    const created=await bike(user);
    await pendingClaim({id:"seal-success",ownerId:user,motorcycleId:created.id});
    await pendingClaim({id:"seal-failure",ownerId:user,motorcycleId:created.id});
    const previous=ObjectStorageService.prototype.seal;
    let copies=0;
    ObjectStorageService.prototype.seal=async(path)=>{
      copies++;
      if(path.endsWith("failure"))throw new Error("copy unavailable");
      return {objectPath:`${path}-sealed`,generation:"987"};
    };
    try{
      const response=await call("POST","/storage/uploads/complete",{claimId:"seal-success"},user);
      expect(response).toMatchObject({status:200,body:{objectPath:"/objects/uploads/seal-success-sealed"}});
      expect(await call("POST","/storage/uploads/complete",{claimId:"seal-success"},user)).toEqual(response);
      expect(copies).toBe(1);
      expect((await sql("select provider_generation from private_upload_claims where id='seal-success'"))[0].provider_generation).toBe("987");
      expect((await call("POST","/storage/uploads/complete",{claimId:"seal-failure"},user)).status).toBe(503);
      expect((await sql("select status from private_upload_claims where id='seal-failure'"))[0].status).toBe("PENDING");
    }finally{ObjectStorageService.prototype.seal=previous;}
  });

  it("queues document cleanup only after the authorized resource deletion commits", async () => {
    const owner = "cleanup-document-owner";
    const created = await bike(owner);
    const documentId = "cleanup-document";
    const objectPath = "/objects/uploads/cleanup-document";
    await sql(
      `insert into motorcycle_documents (id, motorcycle_id, document_type, name, storage_key, mime_type, is_private)
       values ($1, $2, 'registration', 'Registration', $3, 'application/pdf', true)`,
      [documentId, created.id, objectPath],
    );
    await sql(
      "insert into sync_entities (owner_id, entity_type, entity_id, revision) values ($1, 'document', $2, 1)",
      [owner, documentId],
    );
    expect((await call("POST", "/account/bootstrap", { email: "cleanup-document-outsider@test.invalid" }, "cleanup-document-outsider")).status).toBe(200);
    expect((await call("DELETE", `/motorcycles/${created.id}/documents/${documentId}`, { expectedRevision: 1 }, "cleanup-document-outsider")).status).toBe(404);
    expect((await sql("select count(*)::int as n from private_object_cleanup_jobs where object_path=$1", [objectPath]))[0].n).toBe(0);
    expect((await call("DELETE", `/motorcycles/${created.id}/documents/${documentId}`, { expectedRevision: 1 }, owner)).status).toBe(204);
    expect((await sql("select count(*)::int as n from motorcycle_documents where id=$1", [documentId]))[0].n).toBe(0);
    expect((await sql(
      "select owner_scope, object_type, reason from private_object_cleanup_jobs where object_path=$1",
      [objectPath],
    ))[0]).toEqual({ owner_scope: owner, object_type: "DOCUMENTS", reason: "GARAGE_RESOURCE_DELETE" });
  });

  it("purges foundation children while preserving the permanent identity reservation", async () => {
    const user = "purge-foundation-owner";
    const created = await bike(user);
    await sql(
      `insert into motorcycle_evidence
        (id,motorcycle_id,owner_id,evidence_type,source,confidence,created_by)
       values ('purge-evidence',$1,$2,'UNKNOWN','LEGACY','UNKNOWN',$2)`,
      [created.id, user],
    );
    await sql(
      `insert into motorcycle_mileage_events
        (id,motorcycle_id,owner_id,mileage,source,provenance,operation_id,operation_hash,recorded_at)
       values ('purge-mileage',$1,$2,0,'UNKNOWN','LEGACY','purge-mileage-op','purge-mileage-hash',now())`,
      [created.id, user],
    );
    await sql(
      `insert into motorcycle_profile_change_events
        (id,motorcycle_id,owner_id,actor_id,field_name,revision)
       values ('purge-profile',$1,$2,$2,'nickname',$3)`,
      [created.id, user, created.revision + 1],
    );
    await sql("update motorcycles set deleted_at=now(), purge_at=now()-interval '1 minute', image_url='/objects/uploads/purge-photo' where id=$1", [created.id]);
    await sql(
      `insert into motorcycle_assets
        (id,owner_id,motorcycle_id,operation_id,operation_hash,kind,object_path,
         requested_mime_type,detected_mime_type,declared_size,actual_size,status,is_primary)
       values ('purge-photo-asset',$2,$1,'purge-photo-op','purge-photo-hash','PHOTO',
         '/objects/uploads/purge-photo','image/jpeg','image/jpeg',128,128,'ACTIVE',true)`,
      [created.id, user],
    );
    const result = await call("DELETE", `/motorcycles/${created.id}/permanent`, {
      expectedRevision: created.revision, confirmation: "DELETE",
    }, user);
    expect(result.status).toBe(204);
    expect((await sql("select count(*)::int as n from motorcycle_mileage_events where id='purge-mileage'"))[0].n).toBe(0);
    expect((await sql("select count(*)::int as n from motorcycle_profile_change_events where id='purge-profile'"))[0].n).toBe(0);
    expect((await sql("select count(*)::int as n from motorcycle_identity_reservations where rahal_motorcycle_id=$1", [created.rahalMotorcycleId]))[0].n).toBe(1);
    expect((await sql(
      "select owner_scope, object_type, reason from private_object_cleanup_jobs where object_path=$1",
      ["/objects/uploads/purge-photo"],
    ))[0]).toEqual({ owner_scope: user, object_type: "MOTORCYCLE_ATTACHMENT", reason: "GARAGE_PERMANENT_PURGE" });
    expect((await sql("select count(*)::int as n from private_object_cleanup_jobs where object_path=$1", ["/objects/uploads/purge-photo"]))[0].n).toBe(1);
  });

  it("keeps migration checks, consumed-claim backfill, and append-only triggers explicit", async () => {
    const migration = readFileSync(
      new URL("../../../../lib/db/migrations/0047_phase1_garage_data_foundation.sql", import.meta.url),
      "utf8",
    );
    expect(migration).toMatch(/consumed_at"\s+IS NOT NULL THEN 'CONSUMED'/);
    expect(migration).toMatch(/motorcycle_mileage_events_append_only/);
    expect(migration).toMatch(/motorcycle_mileage_corrections_append_only/);
    expect(migration).toMatch(/motorcycle_profile_change_events_append_only/);
    expect(migration).toMatch(/motorcycle_evidence_append_only/);
    const checks = await sql(
      `select conname from pg_constraint
       where conname in (
         'upload_claim_status_check',
         'motorcycle_mileage_events_nonnegative_check',
         'motorcycle_assets_private_path_check'
       )`,
    );
    expect(checks.map((row) => row.conname)).toEqual(expect.arrayContaining([
      "upload_claim_status_check",
      "motorcycle_mileage_events_nonnegative_check",
      "motorcycle_assets_private_path_check",
    ]));
  });

  it("keeps sync profile mutations audited, replay-safe, and CAS-protected", async () => {
    const user = "sync-profile-foundation-owner";
    const created = await bike(user);
    const payload = {
      operationId: "sync-profile-once",
      entityType: "motorcycle",
      entityId: created.id,
      clearEpoch: 0,
      expectedRevision: created.revision,
      operation: "upsert",
      data: { nickname: "Synced", description: "Offline profile", color: "blue" },
    };
    const updated = await call("POST", "/sync/mutate", payload, user);
    expect(updated.status).toBe(200);
    expect(updated.body.entity.description).toBe("Offline profile");
    const replay = await call("POST", "/sync/mutate", payload, user);
    expect(replay.status).toBe(200);
    expect(replay.body.entity.revision).toBe(updated.body.entity.revision);
    const audit = await sql(
      "select field_name from motorcycle_profile_change_events where motorcycle_id=$1 order by field_name",
      [created.id],
    );
    expect(audit.map((row) => row.field_name)).toEqual(expect.arrayContaining(["nickname", "description", "color"]));
    const identityEcho = await call("POST", "/sync/mutate", {
      operationId: "sync-profile-identity-echo",
      entityType: "motorcycle",
      entityId: created.id,
      clearEpoch: 0,
      expectedRevision: updated.body.entity.revision,
      operation: "upsert",
      data: { manufacturer: created.manufacturer, model: created.model, modelYear: created.modelYear, nickname: "Echo accepted" },
    }, user);
    expect(identityEcho.status).toBe(200);
    expect(await call("POST", "/sync/mutate", {
      operationId: "sync-profile-identity-changed",
      entityType: "motorcycle",
      entityId: created.id,
      clearEpoch: 0,
      expectedRevision: identityEcho.body.entity.revision,
      operation: "upsert",
      data: { manufacturer: "Different", nickname: "rejected" },
    }, user)).toMatchObject({ status: 409, body: { code: "CATALOG_IDENTITY_IMMUTABLE" } });
    expect(await call("POST", "/sync/mutate", {
      ...payload,
      operationId: "sync-profile-stale",
      expectedRevision: updated.body.entity.revision,
      data: { nickname: "stale" },
    }, user)).toMatchObject({ status: 409, body: { code: "REVISION_CONFLICT" } });
    expect(await call("POST", "/sync/mutate", {
      ...payload,
      operationId: "sync-profile-identity",
      expectedRevision: identityEcho.body.entity.revision,
      data: { currentMileage: 99 },
    }, user)).toMatchObject({ status: 409, body: { code: "PROFILE_FIELD_IMMUTABLE" } });
  });

  it("rejects pending claims before sync can consume private attachments", async () => {
    const user = "sync-claim-foundation-owner";
    const created = await bike(user);
    const objectPath = "/objects/uploads/sync-pending-claim";
    await pendingClaim({
      id: "sync-pending-claim",
      ownerId: user,
      motorcycleId: created.id,
      status: "PENDING",
    });
    await sql(
      `insert into motorcycle_documents
        (id,motorcycle_id,document_type,name,storage_key,mime_type,is_private)
       values ($1,$2,'registration','Pending','/objects/uploads/legacy-pending','application/pdf',true)`,
      ["sync-pending-document", created.id],
    );
    const result = await call("POST", "/sync/mutate", {
      operationId: "sync-pending-attachment",
      entityType: "document",
      entityId: "sync-new-pending-document",
      motorcycleId: created.id,
      clearEpoch: 0,
      operation: "upsert",
      data: {
        documentType: "registration",
        name: "Pending",
        storageKey: objectPath,
        mimeType: "application/pdf",
        isPrivate: true,
      },
    }, user);
    expect(result).toMatchObject({ status: 400, body: { code: "INVALID_SYNC_ENTITY" } });
    expect((await sql("select count(*)::int as n from motorcycle_documents where id='sync-new-pending-document'"))[0].n).toBe(0);
    expect((await sql("select status, consumed_at from private_upload_claims where id='sync-pending-claim'"))[0]).toMatchObject({
      status: "PENDING",
      consumed_at: null,
    });
  });

  it("records one owner-scoped initial mileage event for sync-created motorcycles", async () => {
    const user = "sync-initial-mileage-owner";
    await bootstrap(user);
    const payload = {
      entityType: "motorcycle",
      entityId: "sync-initial-mileage-bike",
      clearEpoch: 0,
      operation: "upsert",
      data: { ...catalogMotorcycle(), currentMileage: 123.5 },
    };
    const created = await call("POST", "/sync/mutate", {
      ...payload,
      operationId: "sync-initial-mileage-once",
    }, user);
    expect(created.status).toBe(200);
    const events = await sql(
      "select mileage, source, provenance, owner_id, operation_id from motorcycle_mileage_events where motorcycle_id=$1",
      ["sync-initial-mileage-bike"],
    );
    expect(events).toEqual([expect.objectContaining({
      mileage: "123.5",
      source: "INITIAL_OWNER_REPORTED",
      provenance: "OWNER_REPORTED",
      owner_id: user,
      operation_id: "sync-initial-mileage-once",
    })]);
    const replay = await call("POST", "/sync/mutate", {
      ...payload,
      operationId: "sync-initial-mileage-once",
    }, user);
    expect(replay.status).toBe(200);
    expect((await sql(
      "select count(*)::int as n from motorcycle_mileage_events where motorcycle_id=$1",
      ["sync-initial-mileage-bike"],
    ))[0].n).toBe(1);

    const unknown = await call("POST", "/sync/mutate", {
      entityType: "motorcycle",
      entityId: "sync-initial-mileage-default-bike",
      operationId: "sync-initial-mileage-default",
      clearEpoch: 0,
      operation: "upsert",
      data: catalogMotorcycle(),
    }, user);
    expect(unknown.status).toBe(200);
    expect((await sql(
      "select mileage, source, provenance from motorcycle_mileage_events where motorcycle_id=$1",
      ["sync-initial-mileage-default-bike"],
    ))[0]).toMatchObject({ mileage: "0.0", source: "UNKNOWN", provenance: "OWNER_REPORTED" });

    for (const [operationId, value] of [["sync-initial-negative", -1], ["sync-initial-nan", "NaN"]]) {
      const invalid = await call("POST", "/sync/mutate", {
        entityType: "motorcycle",
        entityId: `${operationId}-bike`,
        operationId,
        clearEpoch: 0,
        operation: "upsert",
        data: { ...catalogMotorcycle(), currentMileage: value },
      }, user);
      expect(invalid).toMatchObject({ status: 400, body: { code: "INVALID_SYNC_ENTITY" } });
    }
  });
});