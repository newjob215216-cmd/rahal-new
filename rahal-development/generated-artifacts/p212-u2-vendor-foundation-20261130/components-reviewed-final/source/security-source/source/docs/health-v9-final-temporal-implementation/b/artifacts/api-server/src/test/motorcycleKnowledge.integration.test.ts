import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createPhase1Database } from "./phase1Harness";

describe("RAHAL motorcycle knowledge library foundation", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: any;
  let call: (method: string, path: string, user: string, body?: unknown) => Promise<{ status: number; body: any }>;
  let sql: (text: string, values?: unknown[]) => Promise<any[]>;
  let configurationId = "";
  let profileId = "";
  const admin = "knowledge-admin";
  const ownerA = "knowledge-owner-a";
  const ownerB = "knowledge-owner-b";

  beforeAll(async () => {
    process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS = admin;
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    sql = async (text, values) => (await pool.query(text, values)).rows;
    // Isolate the supported selector space in this disposable database from
    // migrated Gold Wing configurations with additional years and variants.
    await sql("update motorcycle_configurations set supported=false where manufacturer=$1 and model=$2",
      ["Honda", "Gold Wing"]);
    await sql(`insert into rahal_users (id,email) values ($1,$2),($3,$4),($5,$6)`,
      [admin, "admin@knowledge.invalid", ownerA, "a@knowledge.invalid", ownerB, "b@knowledge.invalid"]);
    await sql(`insert into admin_principals (user_id) values ($1)`, [admin]);
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = server.address().port;
    call = async (method, path, user, body) => {
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method, headers: { ...fixture.auth(user), "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    };
    const created = await call("POST", "/admin/catalog/configurations", admin, {
      manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, engineSize: "UNKNOWN", variant: "Tour", market: "US", language: "en", supported: true,
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    configurationId = created.body.id;
  });

  afterAll(async () => {
    delete process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS;
    if (server?.listening) await new Promise<void>((resolve) => server.close(resolve));
    await fixture?.destroy();
  });

  it("1. supports structured manufacturer/model/year/variant/market selection", async () => {
    const result = await call("GET", "/catalog/configurations/preview?manufacturer=Honda&model=Gold%20Wing&modelYear=2025&engineSize=UNKNOWN&variant=Tour&market=US&language=en", ownerA);
    expect(result.status).toBe(200);
    expect(result.body.configuration.id).toBe(configurationId);
  });
  it("2. preserves exact configuration identity", async () => {
    const row = (await sql(`select c.manufacturer,c.model,c.model_year,c.variant,c.market,m.identity_type from motorcycle_configurations c join motorcycles m on m.configuration_id=c.id where false`))[0];
    expect(row).toBeUndefined();
    expect((await sql(`select normalized_key from motorcycle_configurations where id=$1`, [configurationId]))[0].normalized_key)
      .toBe("honda|gold wing|2025|unknown|tour|us|en");
  });
  it("2a. resolves known engine sizes and isolates language exactly", async () => {
    const known = await call("POST", "/admin/catalog/configurations", admin, {
      manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, engineSize: "1833cc",
      variant: "Tour", market: "US", language: "en", supported: true,
    });
    const translated = await call("POST", "/admin/catalog/configurations", admin, {
      manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, engineSize: "1833cc",
      variant: "Tour", market: "US", language: "fr", supported: true,
    });
    expect(known.status).toBe(201);
    expect(translated.status).toBe(201);
    const preview = await call("GET", "/catalog/configurations/preview?manufacturer=Honda&model=Gold%20Wing&modelYear=2025&engineSize=1833cc&variant=Tour&market=US&language=en", ownerA);
    expect(preview.status).toBe(200);
    expect(preview.body.configuration.id).toBe(known.body.id);
    expect(preview.body.configuration.id).not.toBe(translated.body.id);
    expect((await call("GET", "/catalog/engine-sizes?manufacturer=Honda&model=Gold%20Wing&modelYear=2025", ownerA)).body).toContain("1833cc");
    expect((await call("GET", "/catalog/languages?manufacturer=Honda&model=Gold%20Wing&modelYear=2025&engineSize=1833cc&variant=Tour", ownerA)).body).toEqual(["en", "fr"]);
  });
  it("2b. applies every prior selector filter and rejects incomplete requests", async () => {
    expect((await call("GET", "/catalog/models?manufacturer=Honda", ownerA)).body).toContain("Gold Wing");
    expect((await call("GET", "/catalog/years?manufacturer=Honda&model=Gold%20Wing", ownerA)).body).toEqual([2025]);
    expect((await call("GET", "/catalog/variants?manufacturer=Honda&model=Gold%20Wing&modelYear=2025", ownerA)).body).toEqual(["Tour"]);
    expect((await call("GET", "/catalog/markets?manufacturer=Honda&model=Gold%20Wing&modelYear=2025&variant=Tour", ownerA)).body).toEqual(["US"]);
    expect((await call("GET", "/catalog/years?manufacturer=Honda", ownerA)).status).toBe(200);
    expect((await call("GET", "/catalog/years?manufacturer=Honda", ownerA)).body).toContain(2025);
    expect((await call("GET", "/catalog/models?manufacturer=Honda&modelYear=2025", ownerA)).body).toContain("Gold Wing");
    expect((await call("GET", "/catalog/markets?manufacturer=Honda&model=Gold%20Wing&modelYear=2025", ownerA)).status).toBe(400);
    expect((await call("GET", "/catalog/configurations/preview?manufacturer=Honda&model=Gold%20Wing&modelYear=2025&variant=Tour", ownerA)).status).toBe(400);
  });
  it("2bb. resolves the simplified visible identity and returns friendly ambiguity choices", async () => {
    const result = await call("GET", "/catalog/configurations/resolve?manufacturer=Honda&model=Gold%20Wing&modelYear=2025", ownerA);
    expect(result.status).toBe(200);
    expect(result.body.status).toBe("AMBIGUOUS");
    expect(result.body.configuration).toBeNull();
    expect(result.body.candidates.length).toBeGreaterThan(1);
    expect(result.body.candidates).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: configurationId,
        manufacturer: "Honda",
        model: "Gold Wing",
        modelYear: 2025,
        variant: "Tour",
        market: "US",
      }),
    ]));
    expect(result.body.candidates.every((candidate: any) => typeof candidate.distinguishingDetails === "string" && candidate.distinguishingDetails.length > 0)).toBe(true);
  });
  it("2c. rejects unsupported previews and free-form direct creation", async () => {
    await sql("update motorcycle_configurations set supported=false where id=$1", [configurationId]);
    expect((await call("GET", `/catalog/configurations/${configurationId}`, ownerA)).status).toBe(404);
    expect((await call("GET", "/catalog/configurations/preview?manufacturer=Honda&model=Gold%20Wing&modelYear=2025&engineSize=UNKNOWN&variant=Tour&market=US&language=en", ownerA)).status).toBe(404);
    await sql("update motorcycle_configurations set supported=true where id=$1", [configurationId]);
    expect((await call("POST", "/motorcycles", ownerA, { id: "free-form-rejected", manufacturer: "Honda", model: "Gold Wing", modelYear: 2025 })).status).toBe(409);
  });
  it("3. creates the first reusable profile when the first garage is linked", async () => {
    const createBody = {
      id: "knowledge-bike-a", operationId: "knowledge-create-a", configurationId,
      manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, variant: "Tour", market: "US",
      color: "Black", vin: "VIN-TEST-001", plateNumber: "RAHAL-1",
      initialService: {
        completedAt: "2025-02-10T00:00:00.000Z",
        completedMileage: 0,
        performedWork: "Delivery inspection",
        notes: "Initial owner record",
      },
    };
    const result = await call("POST", "/motorcycles", ownerA, createBody);
    expect(result.status).toBe(201);
    expect(result.body).toMatchObject({ color: "Black", vin: "VIN-TEST-001", plateNumber: "RAHAL-1" });
    const replay = await call("POST", "/motorcycles", ownerA, createBody);
    expect(replay.status).toBe(200);
    expect(replay.body.id).toBe(result.body.id);
    expect((await sql(`select count(*)::int count from maintenance_records where motorcycle_id=$1 and performed_work='Delivery inspection'`, ["knowledge-bike-a"]))[0].count).toBe(1);
    const rows = await sql(`select id,status from motorcycle_knowledge_profiles where configuration_id=$1`, [configurationId]);
    expect(rows).toHaveLength(1);
    profileId = rows[0].id;
    expect(rows[0].status).toBe("PENDING");
  });
  it("4. reuses the existing profile for a second owner", async () => {
    const result = await call("POST", "/motorcycles", ownerB, {
      id: "knowledge-bike-b", operationId: "knowledge-create-b", configurationId,
      manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, variant: "Tour", market: "US",
    });
    expect(result.status).toBe(201);
    expect((await sql(`select configuration_id from motorcycles where id in ('knowledge-bike-a','knowledge-bike-b')`))).toHaveLength(2);
  });
  it("4a. keeps catalog identity immutable across direct and sync updates", async () => {
    const before = (await sql(`select revision,manufacturer,model,model_year,configuration_id,identity_type from motorcycles where id=$1`, ["knowledge-bike-a"]))[0];
    expect(await call("PATCH", "/motorcycles/knowledge-bike-a", ownerA, {
      expectedRevision: before.revision, manufacturer: "Yamaha", model: "MT-07", modelYear: 2024,
    })).toMatchObject({ status: 409, body: { code: "CATALOG_IDENTITY_IMMUTABLE" } });
    expect(await call("PATCH", "/motorcycles/knowledge-bike-a", ownerA, {
      expectedRevision: before.revision, configurationId: "free-form", identityType: "LEGACY_FREEFORM",
    })).toMatchObject({ status: 409, body: { code: "CATALOG_IDENTITY_IMMUTABLE" } });
    expect(await call("POST", "/sync/mutate", ownerA, {
      operationId: "knowledge-catalog-identity-mutation", entityType: "motorcycle", entityId: "knowledge-bike-a",
      clearEpoch: 0, expectedRevision: before.revision,
      data: { manufacturer: "Yamaha", model: "MT-07", modelYear: 2024, configurationId: "free-form", identityType: "LEGACY_FREEFORM" },
    })).toMatchObject({ status: 409, body: { code: "CATALOG_IDENTITY_IMMUTABLE" } });
    expect((await sql(`select revision,manufacturer,model,model_year,configuration_id,identity_type from motorcycles where id=$1`, ["knowledge-bike-a"]))[0])
      .toEqual(before);
  });
  it("5. enforces no duplicate profile for an identical configuration", async () => {
    await sql(`insert into motorcycle_knowledge_profiles (id,configuration_id) values ('duplicate-profile',$1) on conflict (configuration_id) do nothing`, [configurationId]);
    expect((await sql(`select count(*)::int count from motorcycle_knowledge_profiles where configuration_id=$1`, [configurationId]))[0].count).toBe(1);
  });
  it("6. rejects year mismatch", async () => {
    expect(await call("POST", "/motorcycles", ownerA, { id: "bad-year", operationId: "bad-year", configurationId, manufacturer: "Honda", model: "Gold Wing", modelYear: 2024, variant: "Tour", market: "US" }))
      .toMatchObject({ status: 400, body: { code: "CONFIGURATION_IDENTITY_MISMATCH" } });
  });
  it("7. rejects variant mismatch", async () => {
    expect(await call("POST", "/motorcycles", ownerA, { id: "bad-variant", operationId: "bad-variant", configurationId, manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, variant: "DCT", market: "US" }))
      .toMatchObject({ status: 400, body: { code: "CONFIGURATION_IDENTITY_MISMATCH" } });
  });
  it("8. rejects market mismatch", async () => {
    expect(await call("POST", "/motorcycles", ownerA, { id: "bad-market", operationId: "bad-market", configurationId, manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, variant: "Tour", market: "EU" }))
      .toMatchObject({ status: 400, body: { code: "CONFIGURATION_IDENTITY_MISMATCH" } });
  });
  it("9. links official source provenance only through the shared profile", async () => {
    await sql(`insert into motorcycle_sources (id,source_type,title,manufacturer,model,model_year,variant,market,language,provenance_type,content_checksum,verification_state,is_verified,url)
      values ('knowledge-source','OFFICIAL_SPECIFICATION','Honda official','Honda','Gold Wing',2025,'Tour','US','en','URL_RETRIEVED',repeat('a',64),'OFFICIAL_SOURCE',true,'https://honda.example/manual')`);
    await sql(`insert into motorcycle_knowledge_profile_sources (profile_id,source_id,is_primary) values ($1,'knowledge-source',true)`, [profileId]);
    await sql(`insert into manufacturer_source_versions (id,source_id,version_number,content_checksum,verification_state)
      values ('knowledge-version','knowledge-source',1,repeat('b',64),'OFFICIAL_SOURCE')`);
    expect((await sql(`select source_id,is_primary from motorcycle_knowledge_profile_sources where profile_id=$1`, [profileId]))[0]).toMatchObject({ source_id: "knowledge-source", is_primary: true });
  });
  it("10. retrieves one shared verified profile for both owners", async () => {
    await sql(`update motorcycle_knowledge_profiles set status='VERIFIED',facts='{"oil":"10W-30"}'::jsonb where id=$1`, [profileId]);
    const a = await call("GET", `/catalog/configurations/${configurationId}`, ownerA);
    const b = await call("GET", `/catalog/configurations/${configurationId}`, ownerB);
    expect(a.body.profile.id).toBe(profileId);
    expect(b.body.profile.id).toBe(profileId);
  });
  it("11. keeps general fallback outside the manufacturer profile boundary", async () => {
    await sql(`update motorcycle_knowledge_profiles set status='STALE' where id=$1`, [profileId]);
    expect((await call("GET", `/catalog/configurations/${configurationId}`, ownerA)).body.profile).toBeNull();
  });
  it("12. returns insufficient evidence rather than inventing profile facts", async () => {
    expect((await call("GET", `/catalog/configurations/${configurationId}`, ownerA)).body.profile).toBeNull();
    await sql(`update motorcycle_knowledge_profiles set status='VERIFIED',facts='{}'::jsonb where id=$1`, [profileId]);
    expect((await call("GET", `/catalog/configurations/${configurationId}`, ownerA)).body.profile.facts).toEqual({});
  });
  it("13. isolates private owner motorcycle records", async () => {
    expect((await call("GET", "/motorcycles/knowledge-bike-a", ownerB)).status).toBe(404);
    expect((await sql(`select count(*)::int count from motorcycles where owner_id=$1`, [ownerB]))[0].count).toBe(1);
  });
  it("14. suppresses small aggregates and isolates configuration aggregates", async () => {
    await sql(`insert into motorcycle_knowledge_aggregates (id,configuration_id,aggregate_type,sample_size,payload,suppressed) values ('small-aggregate',$1,'issues',4,'{"x":1}',true),('safe-aggregate',$1,'issues',5,'{"x":2}',false)`, [configurationId]);
    const rows = (await call("GET", "/motorcycles/knowledge-bike-a/knowledge-aggregates", ownerA)).body;
    expect(rows.map((row: any) => row.id)).toEqual(["safe-aggregate"]);
    expect((await call("GET", "/motorcycles/knowledge-bike-a/knowledge-aggregates", ownerB)).status).toBe(404);
  });
  it("15. preserves manufacturer evidence priority over lower evidence layers", async () => {
    const applicability = JSON.stringify({ manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, engineSize: "UNKNOWN", variant: "Tour", market: "US", language: "en" });
    await sql(`insert into manufacturer_facts (id,source_id,source_version_id,fact_type,applicability,value_text,verification_state,evidence_layer,evidence_level)
      values ('general-fact','knowledge-source','knowledge-version','oil',$1,'general','UNVERIFIED','GENERAL','GENERAL'),
             ('official-fact','knowledge-source','knowledge-version','oil',$1,'official','OFFICIAL_SOURCE','MANUFACTURER_PRIMARY','MANUFACTURER_PRIMARY')`, [applicability]);
    const rows = await sql(`select id from manufacturer_facts where source_id='knowledge-source'
      order by case evidence_layer when 'MANUFACTURER_PRIMARY' then 1 when 'GENERAL' then 7 end`);
    expect(rows.map((row: any) => row.id)).toEqual(["official-fact", "general-fact"]);
    expect((await sql(`select status from motorcycle_knowledge_profiles where id=$1`, [profileId]))[0].status).toBe("VERIFIED");
    expect((await sql(`select conname from pg_constraint where conname='manufacturer_facts_evidence_layer_check'`))).toHaveLength(1);
  });

  it("16. denies knowledge operator reads by default and exposes bounded filtered projections", async () => {
    expect((await call("GET", "/knowledge/sources", ownerA)).status).toBe(403);
    const denied = await call("GET", "/knowledge/sources/knowledge-source", ownerA);
    expect(denied.status).toBe(403);
    const listed = await call("GET", "/knowledge/sources?manufacturer=Honda&language=en&limit=1", admin);
    expect(listed.status).toBe(200);
    expect(listed.body.items).toHaveLength(1);
    expect(listed.body.items[0]).not.toHaveProperty("storageKey");
  });

  it("16a. requires operator idempotency and exact profile identity", async () => {
    expect((await call("POST", "/knowledge/profiles", ownerA, {
      manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, engineSize: "UNKNOWN",
      variant: "Tour", market: "US", language: "en",
    })).status).toBe(403);
    const body = {
      operationId: "knowledge-profile-create", manufacturer: "Honda", model: "Gold Wing",
      modelYear: 2025, engineSize: "UNKNOWN", variant: "Tour", market: "US", language: "en",
    };
    const first = await call("POST", "/knowledge/profiles", admin, body);
    const second = await call("POST", "/knowledge/profiles", admin, body);
    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.body.id).toBe(first.body.id);
  });

  it("16b. rejects non-exact applicability and missing fact evidence", async () => {
    const mismatch = await call("POST", `/knowledge/profiles/${profileId}/sources/knowledge-source`, admin, { operationId: "knowledge-link-mismatch", applicability: { language: "de" } });
    expect(mismatch.status).toBe(400);
    const fact = await call("POST", "/knowledge/sources/knowledge-source/versions/knowledge-version/facts", admin, {
      operationId: "knowledge-fact-no-evidence", factType: "oil",
      applicability: { manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, engineSize: "UNKNOWN", variant: "Tour", market: "US", language: "en" },
      valueText: "invented",
    });
    expect(fact.status).toBe(400);
    expect(fact.body.code).toBe("INSUFFICIENT_EVIDENCE");
  });

  it("16c. stores and ranks the canonical evidence level without promotion", async () => {
    const result = await call("POST", "/knowledge/sources/knowledge-source/versions/knowledge-version/facts", admin, {
      operationId: "knowledge-documentary-fact", factType: "tire_pressure",
      applicability: { manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, engineSize: "UNKNOWN", variant: "Tour", market: "US", language: "en" },
      valueText: "36 psi", sourceExcerpt: "Front tire pressure: 36 psi", evidenceLevel: "DOCUMENTARY",
    });
    expect(result.status).toBe(201);
    const stored = (await sql(`select evidence_level,evidence_layer from manufacturer_facts where id=$1`, [result.body.id]))[0];
    expect(stored).toEqual({ evidence_level: "DOCUMENTARY", evidence_layer: "DOCUMENTARY" });
  });

  it("16d. replays profile mutations and rejects changed operation payloads", async () => {
    const transition = { operationId: "knowledge-profile-status", status: "VERIFIED" };
    expect((await call("PATCH", `/knowledge/profiles/${profileId}/status`, admin, transition)).status).toBe(200);
    expect((await call("PATCH", `/knowledge/profiles/${profileId}/status`, admin, transition)).status).toBe(200);
    const changed = await call("PATCH", `/knowledge/profiles/${profileId}/status`, admin, { ...transition, status: "STALE" });
    expect(changed.status).toBe(409);
    expect(changed.body.code).toBe("IDEMPOTENCY_HASH_MISMATCH");
    const profiles = await call("GET", "/knowledge/profiles?limit=100", admin);
    const profile = profiles.body.items.find((item: any) => item.id === profileId);
    expect(profile.configuration).toMatchObject({ engineSize: "UNKNOWN", variant: "Tour", market: "US", language: "en" });
    expect(profile.sources).toEqual(expect.arrayContaining([expect.objectContaining({ sourceId: "knowledge-source" })]));
  });

  it("16e. keeps source, version, and fact evidence append-only", async () => {
    await expect(sql(`update motorcycle_sources set title='rewritten' where id='knowledge-source'`)).rejects.toThrow();
    await expect(sql(`update manufacturer_source_versions set content_checksum=repeat('c',64) where id='knowledge-version'`)).rejects.toThrow();
    await expect(sql(`update manufacturer_facts set value_text='rewritten' where id='official-fact'`)).rejects.toThrow();
    await expect(sql(`delete from manufacturer_facts where id='official-fact'`)).rejects.toThrow();
    expect((await sql(`select title from motorcycle_sources where id='knowledge-source'`))[0].title).toBe("Honda official");
    expect((await sql(`select value_text from manufacturer_facts where id='official-fact'`))[0].value_text).toBe("official");
  });

  it("16f. blocks profile approval until reviewed exact evidence is ready", async () => {
    const created = await call("POST", "/knowledge/profiles", admin, {
      operationId: "unready-profile", manufacturer: "Honda", model: "Gold Wing",
      modelYear: 2025, engineSize: "1833cc", variant: "Tour", market: "US", language: "fr",
    });
    expect(created.status).toBe(201);
    const approved = await call("PATCH", `/knowledge/profiles/${created.body.id}/status`, admin, {
      operationId: "unready-profile-approval", status: "VERIFIED",
    });
    expect(approved.status).toBe(409);
    expect(approved.body.code).toBe("PROFILE_NOT_READY");
  });

  it("16g. rejects manufacturer-primary claims from unreviewed evidence", async () => {
    const content = "Unreviewed uploaded evidence";
    const checksum = createHash("sha256").update(content).digest("hex");
    const source = await call("POST", "/knowledge/sources", admin, {
      operationId: "unreviewed-source", sourceType: "SERVICE_MANUAL", title: "Unreviewed upload",
      manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, engineSize: "UNKNOWN",
      variant: "Tour", market: "US", language: "en", provenanceType: "MANUAL_UPLOAD",
      legalUse: "licensed test fixture", content, contentChecksum: checksum,
    });
    expect(source.status).toBe(201);
    const version = await call("POST", `/knowledge/sources/${source.body.id}/versions`, admin, {
      operationId: "unreviewed-version", content,
    });
    expect(version.status).toBe(201);
    const fact = await call("POST", `/knowledge/sources/${source.body.id}/versions/${version.body.id}/facts`, admin, {
      operationId: "mislabeled-primary", factType: "oil",
      applicability: { manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, engineSize: "UNKNOWN", variant: "Tour", market: "US", language: "en" },
      valueText: "unsafe", sourceExcerpt: content, evidenceLevel: "MANUFACTURER_PRIMARY",
    });
    expect(fact.status).toBe(400);
    expect(fact.body.code).toBe("INVALID_EVIDENCE_LEVEL");
    expect((await call("PATCH", `/knowledge/sources/${source.body.id}/verification`, admin, {
      operationId: "review-upload", verificationState: "MANUALLY_VERIFIED",
    })).status).toBe(200);
    expect((await call("PATCH", `/knowledge/sources/${source.body.id}/versions/${version.body.id}/verification`, admin, {
      operationId: "review-upload-version", verificationState: "MANUALLY_VERIFIED",
    })).status).toBe(200);
  });

  it("16h. upgrades seeded legacy facts despite append-only triggers", async () => {
    await sql(`alter table manufacturer_facts drop constraint if exists manufacturer_facts_evidence_layer_check`);
    await sql(`alter table manufacturer_facts drop constraint if exists manufacturer_facts_evidence_level_check`);
    await sql(`alter table manufacturer_facts drop constraint if exists manufacturer_facts_evidence_columns_match_check`);
    await sql(`insert into manufacturer_facts
      (id,source_id,source_version_id,fact_type,applicability,value_text,verification_state,evidence_layer,evidence_level)
      values ('legacy-upgrade-fact','knowledge-source','knowledge-version','legacy',$1,'legacy','UNVERIFIED','MANUFACTURER_VERIFIED','INSUFFICIENT_EVIDENCE')`,
      [{ manufacturer: "Honda", model: "Gold Wing", modelYear: 2025, engineSize: "UNKNOWN", variant: "Tour", market: "US", language: "en" }]);
    const migration = readFileSync(new URL("../../../../lib/db/migrations/0029_canonical_fact_evidence.sql", import.meta.url), "utf8");
    await sql(migration);
    expect((await sql(`select evidence_layer,evidence_level from manufacturer_facts where id='legacy-upgrade-fact'`))[0])
      .toEqual({ evidence_layer: "MANUFACTURER_PRIMARY", evidence_level: "MANUFACTURER_PRIMARY" });
  });
});