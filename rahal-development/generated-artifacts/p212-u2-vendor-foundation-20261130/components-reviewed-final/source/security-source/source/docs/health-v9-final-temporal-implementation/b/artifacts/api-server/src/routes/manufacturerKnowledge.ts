import { Router, type IRouter, type Request, type Response } from "express";
import { and, asc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { createHash, randomUUID } from "node:crypto";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { recordAuditEvent, requestHash } from "../lib/syncPrimitives";

const router: IRouter = Router();

const SOURCE_TYPES = ["OWNER_MANUAL", "SERVICE_MANUAL", "OFFICIAL_CATALOG", "OFFICIAL_SPECIFICATION", "OFFICIAL_SERVICE_DOCUMENT", "OFFICIAL_WEB_PAGE", "UNKNOWN"] as const;
const PROVENANCE_TYPES = ["URL_RETRIEVED", "MANUAL_UPLOAD", "MANUFACTURER_PORTAL", "LEGACY_IMPORT", "UNKNOWN"] as const;
const VERIFICATION_STATES = ["UNVERIFIED", "VERIFIED", "OFFICIAL_SOURCE", "MANUALLY_VERIFIED", "SYSTEM_EXTRACTED"] as const;
const LIFECYCLE_STATES = ["ACTIVE", "SUPERSEDED", "RETIRED"] as const;
const CONFLICT_TYPES = ["VALUE_DISAGREEMENT", "APPLICABILITY_DISAGREEMENT", "VERSION_DISAGREEMENT"] as const;
const CONFLICT_STATUSES = ["OPEN", "ACKNOWLEDGED", "RESOLVED"] as const;
const EVIDENCE_LEVELS = ["MANUFACTURER_PRIMARY", "MANUFACTURER_SECONDARY", "DOCUMENTARY", "WORKSHOP_VERIFIED", "DERIVED", "GENERAL", "INSUFFICIENT_EVIDENCE"] as const;
const MAX_CONTENT_BYTES = 10 * 1024 * 1024;

class KnowledgeError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}

function postgresErrorCode(error: unknown): string | undefined {
  let current: unknown = error;
  while (current && typeof current === "object") {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string") return code;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

function identity(req: Request, res: Response) {
  const userId = authenticatedUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" });
    return null;
  }
  return userId;
}

function operator(userId: string, res: Response) {
  const configured = (process.env.RAHAL_KNOWLEDGE_OPERATOR_IDS ?? "")
    .split(",").map((value) => value.trim()).filter(Boolean);
  if (!configured.includes(userId)) {
    res.status(403).json({ error: "Knowledge operator authorization required", code: "KNOWLEDGE_OPERATOR_REQUIRED" });
    return false;
  }
  return true;
}

function stringValue(value: unknown, name: string, required = true) {
  if (value == null && !required) return null;
  if (typeof value !== "string" || !value.trim()) throw new KnowledgeError(400, "INVALID_METADATA", `${name} must be a non-empty string`);
  return value.trim();
}
function nullableString(value: unknown, name: string) {
  return value == null ? null : stringValue(value, name);
}
function dateValue(value: unknown, name: string, required = false) {
  if (value == null && !required) return undefined;
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) throw new KnowledgeError(400, "INVALID_METADATA", `${name} must be an ISO date`);
  return new Date(value);
}
function enumValue<T extends readonly string[]>(value: unknown, name: string, values: T, fallback?: T[number]): T[number] {
  const result = value == null && fallback !== undefined ? fallback : value;
  if (typeof result !== "string" || !(values as readonly string[]).includes(result)) throw new KnowledgeError(400, "INVALID_METADATA", `${name} is not a controlled value`);
  return result as T[number];
}
function yearValue(value: unknown, required = false) {
  if (value == null && !required) return null;
  if (!Number.isInteger(value) || (value as number) < 1885 || (value as number) > 2200) throw new KnowledgeError(400, "INVALID_APPLICABILITY", "modelYear must be an integer between 1885 and 2200");
  return value as number;
}
function checksumValue(value: unknown, name = "contentChecksum") {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/i.test(value)) throw new KnowledgeError(400, "INVALID_CHECKSUM", `${name} must be a SHA-256 hexadecimal checksum`);
  return value.toLowerCase();
}
function contentAndChecksum(body: Record<string, unknown>, field = "content") {
  const content = body[field];
  if (content == null) return body.contentChecksum == null ? null : checksumValue(body.contentChecksum);
  if (typeof content !== "string" || Buffer.byteLength(content, "utf8") > MAX_CONTENT_BYTES) throw new KnowledgeError(400, "INVALID_CONTENT", "Content must be UTF-8 text no larger than 10 MB");
  const calculated = createHash("sha256").update(content, "utf8").digest("hex");
  if (body.contentChecksum != null && checksumValue(body.contentChecksum) !== calculated) throw new KnowledgeError(400, "CHECKSUM_MISMATCH", "contentChecksum does not match content");
  return calculated;
}
function validateVerification(state: string, provenance: string, url: string | null, documentUrl: string | null, subject = "Source") {
  const locator = url ?? documentUrl;
  if ((state === "OFFICIAL_SOURCE" || state === "VERIFIED") &&
    (!(provenance === "URL_RETRIEVED" || provenance === "MANUFACTURER_PORTAL") || !locator)) {
    throw new KnowledgeError(400, "INVALID_VERIFICATION_PROVENANCE", `${subject} verified/official state requires URL_RETRIEVED or MANUFACTURER_PORTAL provenance with a locator`);
  }
  if (state === "MANUALLY_VERIFIED" && provenance !== "MANUAL_UPLOAD") {
    throw new KnowledgeError(400, "INVALID_VERIFICATION_PROVENANCE", `${subject} manually verified state requires MANUAL_UPLOAD provenance`);
  }
  if ((provenance === "LEGACY_IMPORT" || provenance === "UNKNOWN") &&
    (state === "OFFICIAL_SOURCE" || state === "VERIFIED" || state === "MANUALLY_VERIFIED")) {
    throw new KnowledgeError(400, "INVALID_VERIFICATION_PROVENANCE", "Legacy or unknown provenance cannot claim verification");
  }
}
function applicabilityDimension(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : "UNKNOWN";
}
function idempotencyContext(req: Request) {
  return { method: req.method, route: req.path, resources: req.params, body: req.body };
}
function urlValue(value: unknown, name: string) {
  if (value == null) return null;
  if (typeof value !== "string") throw new KnowledgeError(400, "INVALID_URL", `${name} must be an HTTP(S) URL`);
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error();
  } catch {
    throw new KnowledgeError(400, "INVALID_URL", `${name} must be an HTTP(S) URL`);
  }
  return value;
}
function lifecycleTransition(from: string, to: string) {
  if (from === to) return;
  const allowed: Record<string, string[]> = { ACTIVE: ["SUPERSEDED", "RETIRED"], SUPERSEDED: ["ACTIVE", "RETIRED"], RETIRED: [] };
  if (!allowed[from]?.includes(to)) throw new KnowledgeError(409, "INVALID_LIFECYCLE_TRANSITION", `Cannot transition ${from} to ${to}`);
}

async function tables() {
  return import("@workspace/db") as Promise<any>;
}
async function audit(tx: any, t: any, userId: string, action: string, entityType: string, entityId: string, after?: unknown, before?: unknown) {
  // Internal operator subjects normally have an account row. Do not create an
  // account as a side effect of ingestion, but retain the normal audit shape
  // whenever the subject is an existing account.
  const account = (await tx.select({ id: t.usersTable.id }).from(t.usersTable).where(eq(t.usersTable.id, userId)).limit(1))[0];
  if (account) await recordAuditEvent(tx, t, { userId, action, entityType, entityId, after, before });
}
async function claim(tx: any, t: any, userId: string, operationId: string, context: unknown) {
  const hash = requestHash(context);
  const id = `knowledge:${operationId}`;
  const inserted = await tx.insert(t.syncOperationsTable).values({ ownerId: userId, operationId: id, requestHash: hash, response: {} }).onConflictDoNothing().returning();
  if (inserted[0]) return null;
  const previous = (await tx.select().from(t.syncOperationsTable).where(and(eq(t.syncOperationsTable.ownerId, userId), eq(t.syncOperationsTable.operationId, id))).limit(1))[0];
  if (!previous || previous.requestHash !== hash) throw new KnowledgeError(409, "IDEMPOTENCY_HASH_MISMATCH", "Operation ID was already used with a different request");
  return previous.response;
}
async function saveClaim(tx: any, t: any, userId: string, operationId: string, response: unknown) {
  await tx.update(t.syncOperationsTable).set({ response }).where(and(eq(t.syncOperationsTable.ownerId, userId), eq(t.syncOperationsTable.operationId, `knowledge:${operationId}`)));
}
async function visibleSource(tx: any, t: any, userId: string, sourceId: string) {
  const source = (await tx.select().from(t.motorcycleSourcesTable).where(eq(t.motorcycleSourcesTable.id, sourceId)).limit(1))[0];
  if (!source) throw new KnowledgeError(404, "NOT_FOUND", "Manufacturer source not found");
  if (source.motorcycleId) {
    const bike = (await tx.select({ id: t.motorcyclesTable.id }).from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, source.motorcycleId), eq(t.motorcyclesTable.ownerId, userId), isNull(t.motorcyclesTable.deletedAt))).limit(1))[0];
    if (!bike) throw new KnowledgeError(404, "NOT_FOUND", "Manufacturer source not found");
  }
  return source;
}
function publicVersion(row: any) {
  const {
    id, sourceId, versionNumber, contentChecksum, checksumAlgorithm, retrievedAt,
    effectiveAt, supersededAt, publicationDate, contentSizeBytes, status,
    verificationState, createdAt, sourceType, title, url, documentUrl, manufacturer,
    model, modelYear, engineSize, variant, market, language, documentIdentifier,
    provenanceType, legalUse, sourceVersion,
  } = row;
  return {
    id, sourceId, versionNumber, contentChecksum, checksumAlgorithm, retrievedAt,
    effectiveAt, supersededAt, publicationDate, contentSizeBytes, status,
    verificationState, createdAt, sourceType, title, url, documentUrl, manufacturer,
    model, modelYear, engineSize, variant, market, language, documentIdentifier,
    provenanceType, legalUse, sourceVersion,
  };
}
function sourceInput(body: Record<string, unknown>) {
  const sourceType = enumValue(body.sourceType, "sourceType", SOURCE_TYPES);
  const provenanceType = enumValue(body.provenanceType, "provenanceType", PROVENANCE_TYPES);
  const manufacturer = stringValue(body.manufacturer, "manufacturer");
  const model = stringValue(body.model, "model");
  const title = stringValue(body.title, "title");
  const legalUse = stringValue(body.legalUse ?? "UNKNOWN", "legalUse");
  const market = stringValue(body.market ?? "UNKNOWN", "market");
  const language = stringValue(body.language ?? "UNKNOWN", "language");
  const url = urlValue(body.url, "url");
  const documentUrl = urlValue(body.documentUrl, "documentUrl");
  if (provenanceType === "URL_RETRIEVED" && !url && !documentUrl) throw new KnowledgeError(400, "INVALID_PROVENANCE", "URL_RETRIEVED sources require url or documentUrl");
  const checksum = contentAndChecksum(body);
  if (!checksum) throw new KnowledgeError(400, "INVALID_CHECKSUM", "content or contentChecksum is required");
  const verificationState = enumValue(body.verificationState, "verificationState", VERIFICATION_STATES, "UNVERIFIED");
  validateVerification(verificationState, provenanceType, url, documentUrl);
  return {
    sourceType, provenanceType, legalUse, manufacturer, model, title, url, documentUrl, market, language,
    modelYear: yearValue(body.modelYear, true), engineSize: nullableString(body.engineSize, "engineSize"),
    variant: nullableString(body.variant, "variant"), documentIdentifier: nullableString(body.documentIdentifier, "documentIdentifier"),
    publicationDate: dateValue(body.publicationDate, "publicationDate"), retrievedAt: dateValue(body.retrievedAt, "retrievedAt") ?? new Date(),
    contentChecksum: checksum, checksumAlgorithm: "SHA256", status: "ACTIVE",
    verificationState,
    isVerified: false,
  };
}
async function exactSourceForBike(tx: any, t: any, userId: string, motorcycleId: string) {
  const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, motorcycleId), eq(t.motorcyclesTable.ownerId, userId), isNull(t.motorcyclesTable.deletedAt))).limit(1))[0];
  if (!bike) throw new KnowledgeError(404, "NOT_FOUND", "Motorcycle not found");
  return bike;
}
function exactApplicability(source: any, bike: any, context?: { market: string; language: string; variant: string }) {
  const expectedEngine = applicabilityDimension(bike.engineSize);
  const requestedMarket = context?.market ?? "UNKNOWN";
  const requestedLanguage = context?.language ?? "UNKNOWN";
  const requestedVariant = context?.variant ?? "UNKNOWN";
  return source.manufacturer === bike.manufacturer && source.model === bike.model && source.modelYear === bike.modelYear &&
    applicabilityDimension(source.engineSize) === expectedEngine &&
    applicabilityDimension(source.variant) === requestedVariant &&
    applicabilityDimension(source.market) === requestedMarket &&
    applicabilityDimension(source.language) === requestedLanguage;
}

router.get("/knowledge/sources/:sourceId", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables();
    const source = await visibleSource(t.db, t, userId, req.params.sourceId);
      res.json(source);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else { req.log?.error({ error, userId }, "Get manufacturer source failed"); res.status(503).json({ error: "Storage unavailable" }); } }
});

/** Bounded operator listing; never returns storage keys or source content. */
router.get("/knowledge/sources", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables();
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const conditions: any[] = [];
    for (const [field, column] of [["manufacturer", t.motorcycleSourcesTable.manufacturer], ["model", t.motorcycleSourcesTable.model], ["market", t.motorcycleSourcesTable.market], ["language", t.motorcycleSourcesTable.language], ["status", t.motorcycleSourcesTable.status]] as const) {
      if (typeof req.query[field] === "string" && req.query[field].trim()) conditions.push(eq(column, req.query[field].trim()));
    }
    const rows = await t.db.select({
      id: t.motorcycleSourcesTable.id, sourceType: t.motorcycleSourcesTable.sourceType,
      title: t.motorcycleSourcesTable.title, manufacturer: t.motorcycleSourcesTable.manufacturer,
      model: t.motorcycleSourcesTable.model, modelYear: t.motorcycleSourcesTable.modelYear,
      engineSize: t.motorcycleSourcesTable.engineSize, variant: t.motorcycleSourcesTable.variant,
      market: t.motorcycleSourcesTable.market, language: t.motorcycleSourcesTable.language,
      provenanceType: t.motorcycleSourcesTable.provenanceType, legalUse: t.motorcycleSourcesTable.legalUse,
      retrievedAt: t.motorcycleSourcesTable.retrievedAt, status: t.motorcycleSourcesTable.status,
      verificationState: t.motorcycleSourcesTable.verificationState,
    }).from(t.motorcycleSourcesTable).where(conditions.length ? and(...conditions) : undefined)
      .orderBy(asc(t.motorcycleSourcesTable.createdAt)).limit(limit);
    res.json({ items: rows, limit });
  } catch { res.status(503).json({ error: "Storage unavailable", code: "STORAGE_UNAVAILABLE" }); }
});

router.get("/knowledge/profiles", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables(); const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const rows = await t.db.select().from(t.motorcycleKnowledgeProfilesTable)
      .orderBy(asc(t.motorcycleKnowledgeProfilesTable.createdAt)).limit(limit);
    const items = await Promise.all(rows.map(async (profile: any) => {
      const configuration = (await t.db.select().from(t.motorcycleConfigurationsTable).where(eq(t.motorcycleConfigurationsTable.id, profile.configurationId)).limit(1))[0];
      const sources = await t.db.select().from(t.motorcycleKnowledgeProfileSourcesTable).where(eq(t.motorcycleKnowledgeProfileSourcesTable.profileId, profile.id));
      return { ...profile, configuration, sources };
    }));
    res.json({ items, limit });
  } catch { res.status(503).json({ error: "Storage unavailable", code: "STORAGE_UNAVAILABLE" }); }
});

router.post("/knowledge/profiles", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables(); const b = req.body ?? {};
    if (typeof b.operationId !== "string" || !b.operationId.trim()) throw new KnowledgeError(400, "INVALID_REQUEST", "operationId is required");
    const dimensions = {
      manufacturer: stringValue(b.manufacturer, "manufacturer"), model: stringValue(b.model, "model"),
      modelYear: yearValue(b.modelYear, true), engineSize: applicabilityDimension(b.engineSize),
      variant: applicabilityDimension(b.variant), market: applicabilityDimension(b.market),
      language: applicabilityDimension(b.language),
    };
    const normalizedKey = [dimensions.manufacturer, dimensions.model, dimensions.modelYear, dimensions.engineSize, dimensions.variant, dimensions.market, dimensions.language]
      .map((v) => String(v).trim().toLocaleLowerCase()).join("|");
    const result = await t.db.transaction(async (tx: any) => {
      const replay = await claim(tx, t, userId, b.operationId.trim(), idempotencyContext(req));
      if (replay) return { replay: true, response: replay };
      const existing = (await tx.select().from(t.motorcycleConfigurationsTable).where(eq(t.motorcycleConfigurationsTable.normalizedKey, normalizedKey)).limit(1))[0];
      const config = existing ?? (await tx.insert(t.motorcycleConfigurationsTable).values({ id: randomUUID(), ...dimensions, normalizedKey, supported: true }).returning())[0];
      const profile = (await tx.insert(t.motorcycleKnowledgeProfilesTable).values({ id: randomUUID(), configurationId: config.id, status: "PENDING" })
        .onConflictDoNothing({ target: t.motorcycleKnowledgeProfilesTable.configurationId }).returning())[0]
        ?? (await tx.select().from(t.motorcycleKnowledgeProfilesTable).where(eq(t.motorcycleKnowledgeProfilesTable.configurationId, config.id)).limit(1))[0];
      const sources = await tx.select().from(t.motorcycleKnowledgeProfileSourcesTable).where(eq(t.motorcycleKnowledgeProfileSourcesTable.profileId, profile.id));
      const response = { ...profile, configuration: config, sources };
      await saveClaim(tx, t, userId, b.operationId.trim(), response);
      return { replay: false, response };
    });
    res.status(result.replay ? 200 : 201).json(result.response);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else res.status(400).json({ error: "Invalid exact profile", code: "INVALID_PROFILE" }); }
});

router.patch("/knowledge/profiles/:profileId/status", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables(); const status = enumValue(req.body?.status, "status", ["PENDING", "VERIFIED", "STALE", "NOT_YET_SUPPORTED"] as const);
    const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
    if (!operationId) throw new KnowledgeError(400, "INVALID_REQUEST", "operationId is required");
    const result = await t.db.transaction(async (tx: any) => {
      const replay = await claim(tx, t, userId, operationId, idempotencyContext(req));
      if (replay) return replay;
      const current = (await tx.select().from(t.motorcycleKnowledgeProfilesTable).where(eq(t.motorcycleKnowledgeProfilesTable.id, req.params.profileId)).for("update").limit(1))[0];
      if (!current) throw new KnowledgeError(404, "NOT_FOUND", "Profile not found");
      if (status === "VERIFIED" && current.status !== "VERIFIED") {
        const readiness = await tx.execute(sql`
          SELECT
            (SELECT count(DISTINCT f.id)::int
             FROM motorcycle_knowledge_profile_sources ps
             JOIN motorcycle_sources s ON s.id = ps.source_id
             JOIN manufacturer_source_versions v ON v.source_id = s.id
             JOIN manufacturer_facts f ON f.source_id = s.id AND f.source_version_id = v.id
             WHERE ps.profile_id = ${current.id}
               AND s.status = 'ACTIVE' AND v.status = 'ACTIVE'
               AND s.verification_state IN ('OFFICIAL_SOURCE','VERIFIED','MANUALLY_VERIFIED')
               AND v.verification_state IN ('OFFICIAL_SOURCE','VERIFIED','MANUALLY_VERIFIED')
               AND f.verification_state IN ('OFFICIAL_SOURCE','VERIFIED','MANUALLY_VERIFIED')
               AND f.evidence_level <> 'INSUFFICIENT_EVIDENCE') AS fact_count,
            (SELECT count(DISTINCT c.id)::int
             FROM manufacturer_fact_conflicts c
             WHERE c.status <> 'RESOLVED'
               AND (EXISTS (
                 SELECT 1 FROM manufacturer_facts f
                 JOIN motorcycle_knowledge_profile_sources ps ON ps.source_id = f.source_id
                 WHERE ps.profile_id = ${current.id} AND f.id = c.fact_id
               ) OR EXISTS (
                 SELECT 1 FROM manufacturer_facts f
                 JOIN motorcycle_knowledge_profile_sources ps ON ps.source_id = f.source_id
                 WHERE ps.profile_id = ${current.id} AND f.id = c.conflicting_fact_id
               ))) AS open_conflict_count
        `);
        const ready = readiness.rows[0] as any;
        if (!ready || Number(ready.fact_count) < 1 || Number(ready.open_conflict_count) > 0) {
          throw new KnowledgeError(409, "PROFILE_NOT_READY", "Profile verification requires active reviewed source evidence and no unresolved conflicts");
        }
      }
      const row = status === current.status ? current : (await tx.update(t.motorcycleKnowledgeProfilesTable)
        .set({ status, updatedAt: new Date(), verifiedAt: status === "VERIFIED" ? new Date() : null })
        .where(eq(t.motorcycleKnowledgeProfilesTable.id, req.params.profileId)).returning())[0];
      await saveClaim(tx, t, userId, operationId, row);
      return row;
    });
    res.json(result);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else res.status(400).json({ error: "Invalid profile status", code: "INVALID_STATUS" }); } return;
});

router.post("/knowledge/profiles/:profileId/sources/:sourceId", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables();
    const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
    if (!operationId) throw new KnowledgeError(400, "INVALID_REQUEST", "operationId is required");
    const result = await t.db.transaction(async (tx: any) => {
      const replay = await claim(tx, t, userId, operationId, idempotencyContext(req));
      if (replay) return { replay: true, response: replay };
      const profile = (await tx.select({ configurationId: t.motorcycleKnowledgeProfilesTable.configurationId }).from(t.motorcycleKnowledgeProfilesTable).where(eq(t.motorcycleKnowledgeProfilesTable.id, req.params.profileId)).limit(1))[0];
      const source = (await tx.select().from(t.motorcycleSourcesTable).where(eq(t.motorcycleSourcesTable.id, req.params.sourceId)).limit(1))[0];
      if (!profile || !source) throw new KnowledgeError(404, "NOT_FOUND", "Profile or source not found");
      const config = (await tx.select().from(t.motorcycleConfigurationsTable).where(eq(t.motorcycleConfigurationsTable.id, profile.configurationId)).limit(1))[0];
      const applicability = {
        manufacturer: config?.manufacturer, model: config?.model, modelYear: config?.modelYear,
        engineSize: applicabilityDimension(config?.engineSize), variant: applicabilityDimension(config?.variant),
        market: applicabilityDimension(config?.market), language: applicabilityDimension(config?.language),
      };
      if (!config || source.manufacturer !== config.manufacturer || source.model !== config.model || source.modelYear !== config.modelYear ||
        applicabilityDimension(source.engineSize) !== applicability.engineSize ||
        applicabilityDimension(source.variant) !== applicability.variant ||
        applicabilityDimension(source.market) !== applicability.market ||
        applicabilityDimension(source.language) !== applicability.language) {
        throw new KnowledgeError(400, "INVALID_APPLICABILITY", "Source applicability must exactly match profile");
      }
      if (req.body?.applicability && JSON.stringify(req.body.applicability) !== JSON.stringify(applicability)) throw new KnowledgeError(400, "INVALID_APPLICABILITY", "Link applicability must exactly match profile");
      const row = (await tx.insert(t.motorcycleKnowledgeProfileSourcesTable).values({
        profileId: req.params.profileId, sourceId: req.params.sourceId,
        applicability, isPrimary: req.body?.isPrimary === true,
      }).onConflictDoNothing().returning())[0]
        ?? (await tx.select().from(t.motorcycleKnowledgeProfileSourcesTable).where(and(
          eq(t.motorcycleKnowledgeProfileSourcesTable.profileId, req.params.profileId),
          eq(t.motorcycleKnowledgeProfileSourcesTable.sourceId, req.params.sourceId),
        )).limit(1))[0];
      await saveClaim(tx, t, userId, operationId, row);
      return { replay: false, response: row };
    });
    res.status(result.replay ? 200 : 201).json(result.response);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else res.status(400).json({ error: "Profile/source link is invalid", code: "INVALID_LINK" }); } return;
});

router.get("/motorcycles/:motorcycleId/manufacturer-sources", async (req, res) => {
  const userId = identity(req, res); if (!userId) return;
  try {
    const t = await tables();
    const bike = await exactSourceForBike(t.db, t, userId, req.params.motorcycleId);
    const contextKeys = ["market", "language", "variant"] as const;
    const supplied = contextKeys.map((key) => req.query[key] != null);
    if (supplied.some(Boolean) && !supplied.every(Boolean)) {
      throw new KnowledgeError(400, "INVALID_APPLICABILITY_CONTEXT", "market, language, and variant must be supplied together");
    }
    const context = supplied.every(Boolean) ? {
      market: stringValue(req.query.market, "market")!,
      language: stringValue(req.query.language, "language")!,
      variant: stringValue(req.query.variant, "variant")!,
    } : undefined;
    const candidates = await t.db.select().from(t.motorcycleSourcesTable).where(and(
      eq(t.motorcycleSourcesTable.manufacturer, bike.manufacturer), eq(t.motorcycleSourcesTable.model, bike.model),
      eq(t.motorcycleSourcesTable.modelYear, bike.modelYear), eq(t.motorcycleSourcesTable.status, "ACTIVE"),
    )).orderBy(asc(t.motorcycleSourcesTable.createdAt));
    const linkedIds = candidates.map((source: any) => source.motorcycleId).filter(Boolean);
    const ownedLinked = linkedIds.length
      ? await t.db.select({ id: t.motorcyclesTable.id }).from(t.motorcyclesTable).where(and(
        inArray(t.motorcyclesTable.id, linkedIds), eq(t.motorcyclesTable.ownerId, userId), isNull(t.motorcyclesTable.deletedAt),
      ))
      : [];
    const ownedIds = new Set(ownedLinked.map((row: any) => row.id));
    res.json(candidates.filter((source: any) =>
      (source.motorcycleId == null || ownedIds.has(source.motorcycleId)) &&
      exactApplicability(source, bike, context),
    ));
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else { req.log?.error({ error, userId }, "List applicable manufacturer sources failed"); res.status(503).json({ error: "Storage unavailable" }); } }
});

router.get("/knowledge/sources/:sourceId/versions/:versionId", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables();
    await visibleSource(t.db, t, userId, String(req.params.sourceId));
    const version = (await t.db.select().from(t.manufacturerSourceVersionsTable).where(and(eq(t.manufacturerSourceVersionsTable.id, req.params.versionId), eq(t.manufacturerSourceVersionsTable.sourceId, req.params.sourceId))).limit(1))[0];
    if (!version) throw new KnowledgeError(404, "NOT_FOUND", "Source version not found");
    res.json(publicVersion(version));
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else { req.log?.error({ error, userId }, "Get manufacturer source version failed"); res.status(503).json({ error: "Storage unavailable" }); } }
});
router.get("/knowledge/sources/:sourceId/versions", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables();
    await visibleSource(t.db, t, userId, String(req.params.sourceId));
    const versions = await t.db.select().from(t.manufacturerSourceVersionsTable)
      .where(eq(t.manufacturerSourceVersionsTable.sourceId, String(req.params.sourceId)))
      .orderBy(asc(t.manufacturerSourceVersionsTable.versionNumber));
    res.json(versions.map(publicVersion));
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else { req.log?.error({ error, userId }, "List manufacturer source versions failed"); res.status(503).json({ error: "Storage unavailable" }); } }
});

async function childRead(req: Request, res: Response, child: "chunks" | "facts" | "provenance") {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables();
    await visibleSource(t.db, t, userId, String(req.params.sourceId));
    if (child === "provenance") {
      const source = await visibleSource(t.db, t, userId, String(req.params.sourceId));
      const versions = await t.db.select().from(t.manufacturerSourceVersionsTable).where(eq(t.manufacturerSourceVersionsTable.sourceId, source.id)).orderBy(asc(t.manufacturerSourceVersionsTable.versionNumber));
      res.json({ source, versions: versions.map(publicVersion) }); return;
    }
    const versionId = req.params.versionId;
    if (!versionId) throw new KnowledgeError(400, "INVALID_REQUEST", "versionId is required");
    const version = (await t.db.select({ id: t.manufacturerSourceVersionsTable.id }).from(t.manufacturerSourceVersionsTable).where(and(eq(t.manufacturerSourceVersionsTable.id, versionId), eq(t.manufacturerSourceVersionsTable.sourceId, req.params.sourceId))).limit(1))[0];
    if (!version) throw new KnowledgeError(404, "NOT_FOUND", "Source version not found");
    const rows = child === "chunks"
      ? await t.db.select().from(t.manufacturerExtractedChunksTable).where(eq(t.manufacturerExtractedChunksTable.sourceVersionId, versionId)).orderBy(asc(t.manufacturerExtractedChunksTable.chunkIndex))
      : await t.db.select().from(t.manufacturerFactsTable).where(eq(t.manufacturerFactsTable.sourceVersionId, versionId)).orderBy(asc(t.manufacturerFactsTable.createdAt));
    res.json(rows);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else { req.log?.error({ error, userId }, "Read manufacturer provenance failed"); res.status(503).json({ error: "Storage unavailable" }); } }
}
router.get("/knowledge/sources/:sourceId/provenance", (req, res) => childRead(req, res, "provenance"));
router.get("/knowledge/sources/:sourceId/versions/:versionId/chunks", (req, res) => childRead(req, res, "chunks"));
router.get("/knowledge/sources/:sourceId/versions/:versionId/facts", (req, res) => childRead(req, res, "facts"));

router.post("/knowledge/sources", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
  if (!operationId) { res.status(400).json({ error: "operationId is required", code: "INVALID_REQUEST" }); return; }
  try {
    const input = sourceInput(req.body ?? {});
    const t = await tables();
    const result = await t.db.transaction(async (tx: any) => {
      const replay = await claim(tx, t, userId, operationId, idempotencyContext(req));
      if (replay) return { replay: true, response: replay };
      if (req.body.motorcycleId != null) {
        const bike = (await tx.select().from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, req.body.motorcycleId), isNull(t.motorcyclesTable.deletedAt))).limit(1))[0];
        if (!bike) throw new KnowledgeError(400, "INVALID_APPLICABILITY", "motorcycleId must refer to an existing motorcycle");
        if (!exactApplicability({ ...input }, bike)) throw new KnowledgeError(400, "INVALID_APPLICABILITY", "Source applicability must exactly match the motorcycle");
      }
      const row = (await tx.insert(t.motorcycleSourcesTable).values({ ...input, id: randomUUID(), motorcycleId: nullableString(req.body.motorcycleId, "motorcycleId") }).returning())[0];
      const response = row;
      await saveClaim(tx, t, userId, operationId, response);
      await audit(tx, t, userId, "KNOWLEDGE_SOURCE_CREATED", "manufacturer_source", row.id, { sourceType: row.sourceType, contentChecksum: row.contentChecksum, manufacturer: row.manufacturer, model: row.model });
      return { replay: false, response };
    });
    res.status(result.replay ? 200 : 201).json(result.response);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else if (postgresErrorCode(error) === "23505") res.status(409).json({ error: "Duplicate manufacturer source content", code: "DUPLICATE_CONTENT" }); else { req.log?.error({ error, userId }, "Create manufacturer source failed"); res.status(503).json({ error: "Storage unavailable" }); } }
});

router.post("/knowledge/sources/:sourceId/versions", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
  if (!operationId) { res.status(400).json({ error: "operationId is required", code: "INVALID_REQUEST" }); return; }
  try {
    const checksum = contentAndChecksum(req.body ?? {});
    if (!checksum) throw new KnowledgeError(400, "INVALID_CHECKSUM", "content or contentChecksum is required");
    const t = await tables();
    const result = await t.db.transaction(async (tx: any) => {
      const replay = await claim(tx, t, userId, operationId, idempotencyContext(req)); if (replay) return { replay: true, response: replay };
      const source = (await tx.select().from(t.motorcycleSourcesTable).where(eq(t.motorcycleSourcesTable.id, req.params.sourceId)).limit(1))[0];
      if (!source) throw new KnowledgeError(404, "NOT_FOUND", "Manufacturer source not found");
      // Serialize automatic allocation on the source row. Explicit gaps are
      // allowed, while concurrent automatic requests cannot receive the same
      // number.
      await tx.select({ id: t.motorcycleSourcesTable.id }).from(t.motorcycleSourcesTable)
        .where(eq(t.motorcycleSourcesTable.id, source.id)).for("update");
      const maxVersion = await tx.execute(sql`select coalesce(max(version_number), 0)::int as max from manufacturer_source_versions where source_id = ${source.id}`);
      const versionNumber = req.body.versionNumber == null ? Number(maxVersion.rows[0]?.max ?? 0) + 1 : req.body.versionNumber;
      if (!Number.isInteger(versionNumber) || versionNumber < 1) throw new KnowledgeError(400, "INVALID_METADATA", "versionNumber must be a positive integer");
      if (versionNumber === 1 && checksum !== source.contentChecksum) throw new KnowledgeError(400, "CHECKSUM_MISMATCH", "Version 1 checksum must match source checksum");
      const verificationState = enumValue(req.body.verificationState, "verificationState", VERIFICATION_STATES, "UNVERIFIED");
      validateVerification(verificationState, source.provenanceType, source.url, source.documentUrl, "Source version");
      const row = (await tx.insert(t.manufacturerSourceVersionsTable).values({
        id: randomUUID(), sourceId: source.id, versionNumber, contentChecksum: checksum,
        sourceType: source.sourceType, title: source.title, url: source.url, documentUrl: source.documentUrl,
        manufacturer: source.manufacturer, model: source.model, modelYear: source.modelYear,
        engineSize: applicabilityDimension(source.engineSize), variant: applicabilityDimension(source.variant),
        market: applicabilityDimension(source.market), language: applicabilityDimension(source.language),
        documentIdentifier: source.documentIdentifier, provenanceType: source.provenanceType,
        legalUse: source.legalUse, sourceVersion: nullableString(req.body.sourceVersion, "sourceVersion"),
        checksumAlgorithm: "SHA256", retrievedAt: dateValue(req.body.retrievedAt, "retrievedAt") ?? new Date(),
        effectiveAt: dateValue(req.body.effectiveAt, "effectiveAt"), publicationDate: dateValue(req.body.publicationDate, "publicationDate"),
        supersededAt: dateValue(req.body.supersededAt, "supersededAt"), storageKey: null,
        contentSizeBytes: typeof req.body.content === "string" ? Buffer.byteLength(req.body.content, "utf8") : req.body.contentSizeBytes,
        status: enumValue(req.body.status, "status", LIFECYCLE_STATES, "ACTIVE"),
        verificationState,
      }).returning())[0];
      const publicRow = publicVersion(row);
      await saveClaim(tx, t, userId, operationId, publicRow);
      await audit(tx, t, userId, "KNOWLEDGE_SOURCE_VERSION_CREATED", "manufacturer_source_version", row.id, { sourceId: row.sourceId, versionNumber: row.versionNumber, contentChecksum: row.contentChecksum });
      return { replay: false, response: publicRow };
    });
    res.status(result.replay ? 200 : 201).json(result.response);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else if (postgresErrorCode(error) === "23505") res.status(409).json({ error: "Duplicate source version or content", code: "DUPLICATE_CONTENT" }); else { req.log?.error({ error, userId }, "Create manufacturer source version failed"); res.status(503).json({ error: "Storage unavailable" }); } }
});

router.patch("/knowledge/sources/:sourceId/status", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  await transition(req, res, userId, false);
});
router.patch("/knowledge/sources/:sourceId", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  await transition(req, res, userId, false);
});
router.patch("/knowledge/sources/:sourceId/versions/:versionId/status", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  await transition(req, res, userId, true);
});
router.patch("/knowledge/sources/:sourceId/versions/:versionId", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  await transition(req, res, userId, true);
});
router.patch("/knowledge/sources/:sourceId/verification", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  await reviewVerification(req, res, userId, false);
});
router.patch("/knowledge/sources/:sourceId/versions/:versionId/verification", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  await reviewVerification(req, res, userId, true);
});
async function reviewVerification(req: Request, res: Response, userId: string, version: boolean) {
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
  if (!operationId) { res.status(400).json({ error: "operationId is required", code: "INVALID_REQUEST" }); return; }
  try {
    const next = enumValue(req.body?.verificationState, "verificationState", VERIFICATION_STATES);
    if (next === "SYSTEM_EXTRACTED") throw new KnowledgeError(400, "INVALID_VERIFICATION", "Source review cannot set SYSTEM_EXTRACTED");
    const t = await tables();
    const result = await t.db.transaction(async (tx: any) => {
      const replay = await claim(tx, t, userId, operationId, idempotencyContext(req));
      if (replay) return { replay: true, response: replay };
      const table = version ? t.manufacturerSourceVersionsTable : t.motorcycleSourcesTable;
      const where = version ? and(eq(table.id, req.params.versionId), eq(table.sourceId, req.params.sourceId)) : eq(table.id, req.params.sourceId);
      const row = (await tx.select().from(table).where(where).for("update").limit(1))[0];
      if (!row) throw new KnowledgeError(404, "NOT_FOUND", "Knowledge record not found");
      const source = version
        ? (await tx.select().from(t.motorcycleSourcesTable).where(eq(t.motorcycleSourcesTable.id, req.params.sourceId)).limit(1))[0]
        : row;
      validateVerification(next, source.provenanceType, source.url, source.documentUrl, version ? "Source version" : "Source");
      if (version && !["UNVERIFIED", next].includes(source.verificationState) &&
        !(next === "VERIFIED" && source.verificationState === "OFFICIAL_SOURCE")) {
        throw new KnowledgeError(400, "INVALID_VERIFICATION_PROVENANCE", "Source version verification cannot exceed its parent source");
      }
      const values: any = { verificationState: next };
      if (!version) {
        values.isVerified = next !== "UNVERIFIED";
        values.verifiedAt = next === "UNVERIFIED" ? null : new Date();
      }
      const updated = (await tx.update(table).set(values).where(eq(table.id, row.id)).returning())[0];
      const response = version ? publicVersion(updated) : updated;
      await saveClaim(tx, t, userId, operationId, response);
      await audit(tx, t, userId, "KNOWLEDGE_VERIFICATION_CHANGED", version ? "manufacturer_source_version" : "manufacturer_source", row.id, { verificationState: next }, { verificationState: row.verificationState });
      return { replay: false, response };
    });
    res.json(result.response);
  } catch (error: any) {
    if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code });
    else res.status(400).json({ error: "Invalid verification review", code: "INVALID_VERIFICATION" });
  }
}
async function transition(req: Request, res: Response, userId: string, version: boolean) {
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
  if (!operationId) { res.status(400).json({ error: "operationId is required", code: "INVALID_REQUEST" }); return; }
  try {
    const next = enumValue(req.body?.status, "status", LIFECYCLE_STATES);
    const t = await tables();
    const result = await t.db.transaction(async (tx: any) => {
      const replay = await claim(tx, t, userId, operationId, idempotencyContext(req)); if (replay) return { replay: true, response: replay };
      const table = version ? t.manufacturerSourceVersionsTable : t.motorcycleSourcesTable;
      const where = version ? and(eq(table.id, req.params.versionId), eq(table.sourceId, req.params.sourceId)) : eq(table.id, req.params.sourceId);
      const row = (await tx.select().from(table).where(where).for("update").limit(1))[0];
      if (!row) throw new KnowledgeError(404, "NOT_FOUND", "Knowledge record not found");
      lifecycleTransition(row.status, next);
      const values: any = { status: next };
      if (next === "SUPERSEDED") values.supersededAt = new Date();
      const updated = (await tx.update(table).set(values).where(eq(table.id, row.id)).returning())[0];
      const publicRow = version ? publicVersion(updated) : updated;
      await saveClaim(tx, t, userId, operationId, publicRow);
      await audit(tx, t, userId, "KNOWLEDGE_STATUS_CHANGED", version ? "manufacturer_source_version" : "manufacturer_source", row.id, { status: next }, { status: row.status });
      return { replay: false, response: publicRow };
    });
    res.json(result.response);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else { req.log?.error({ error, userId }, "Change manufacturer lifecycle failed"); res.status(503).json({ error: "Storage unavailable" }); } }
}

router.post("/knowledge/sources/:sourceId/versions/:versionId/chunks", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  await addChild(req, res, userId, "chunk");
});
router.post("/knowledge/sources/:sourceId/versions/:versionId/facts", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  await addChild(req, res, userId, "fact");
});
async function addChild(req: Request, res: Response, userId: string, kind: "chunk" | "fact") {
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
  if (!operationId) { res.status(400).json({ error: "operationId is required", code: "INVALID_REQUEST" }); return; }
  try {
    const t = await tables();
    const result = await t.db.transaction(async (tx: any) => {
      const replay = await claim(tx, t, userId, operationId, idempotencyContext(req)); if (replay) return { replay: true, response: replay };
      const source = (await tx.select().from(t.motorcycleSourcesTable).where(eq(t.motorcycleSourcesTable.id, req.params.sourceId)).limit(1))[0];
      const ver = (await tx.select().from(t.manufacturerSourceVersionsTable).where(and(eq(t.manufacturerSourceVersionsTable.id, req.params.versionId), eq(t.manufacturerSourceVersionsTable.sourceId, req.params.sourceId))).limit(1))[0];
      if (!source || !ver) throw new KnowledgeError(404, "NOT_FOUND", "Source version not found");
      const childVerificationState = enumValue(req.body.verificationState, "verificationState", VERIFICATION_STATES, kind === "chunk" ? "SYSTEM_EXTRACTED" : "UNVERIFIED");
      const parentStates = [source.verificationState, ver.verificationState];
      const compatible = childVerificationState === "UNVERIFIED" || childVerificationState === "SYSTEM_EXTRACTED" ||
        (childVerificationState === "OFFICIAL_SOURCE" && parentStates.every((state: string) => state === "OFFICIAL_SOURCE")) ||
        (childVerificationState === "VERIFIED" && parentStates.every((state: string) => state === "OFFICIAL_SOURCE" || state === "VERIFIED")) ||
        (childVerificationState === "MANUALLY_VERIFIED" && parentStates.every((state: string) => state === "MANUALLY_VERIFIED"));
      if (!compatible) throw new KnowledgeError(400, "INVALID_VERIFICATION_PROVENANCE", "Child verification state cannot exceed its source verification state");
      let row: any;
      if (kind === "chunk") {
        const text = stringValue(req.body.text, "text");
        if (!Number.isInteger(req.body.chunkIndex) || req.body.chunkIndex < 0) throw new KnowledgeError(400, "INVALID_METADATA", "chunkIndex must be a non-negative integer");
        row = (await tx.insert(t.manufacturerExtractedChunksTable).values({
          id: randomUUID(), sourceVersionId: ver.id, chunkIndex: req.body.chunkIndex, text,
          heading: nullableString(req.body.heading, "heading"), pageNumber: req.body.pageNumber == null ? null : req.body.pageNumber,
          startOffset: req.body.startOffset == null ? null : req.body.startOffset, endOffset: req.body.endOffset == null ? null : req.body.endOffset,
          verificationState: childVerificationState,
        }).returning())[0];
      } else {
        const suppliedApplicability = req.body.applicability;
        if (!suppliedApplicability || typeof suppliedApplicability !== "object" || Array.isArray(suppliedApplicability)) throw new KnowledgeError(400, "INVALID_APPLICABILITY", "Structured fact applicability is required");
        const applicability = {
          manufacturer: suppliedApplicability.manufacturer,
          model: suppliedApplicability.model,
          modelYear: suppliedApplicability.modelYear,
          engineSize: applicabilityDimension(suppliedApplicability.engineSize ?? source.engineSize),
          variant: applicabilityDimension(suppliedApplicability.variant ?? source.variant),
          market: applicabilityDimension(suppliedApplicability.market ?? source.market),
          language: applicabilityDimension(suppliedApplicability.language ?? source.language),
        };
        const expectedModelYear = source.modelYear == null ? "UNKNOWN" : source.modelYear;
        if (applicability.manufacturer !== source.manufacturer || applicability.model !== source.model || applicability.modelYear !== expectedModelYear ||
          applicability.engineSize !== applicabilityDimension(source.engineSize) || applicability.variant !== applicabilityDimension(source.variant) ||
          applicability.market !== applicabilityDimension(source.market) || applicability.language !== applicabilityDimension(source.language)) {
          throw new KnowledgeError(400, "INVALID_APPLICABILITY", "Fact applicability must exactly match its source");
        }
        if (req.body.valueText == null && req.body.valueNumeric == null && req.body.valueJson == null) {
          throw new KnowledgeError(400, "INVALID_VALUE", "A fact must contain valueText, valueNumeric, or valueJson");
        }
        if (req.body.sourceChunkId == null && req.body.sourceExcerpt == null) {
          throw new KnowledgeError(400, "INSUFFICIENT_EVIDENCE", "A structured fact requires a source excerpt or extracted source chunk");
        }
        if (req.body.confidence != null && (typeof req.body.confidence !== "number" || req.body.confidence < 0 || req.body.confidence > 1)) {
          throw new KnowledgeError(400, "INVALID_METADATA", "confidence must be between 0 and 1");
        }
        const hasValue = req.body.valueText != null || req.body.valueNumeric != null || req.body.valueJson != null;
        if (!hasValue) throw new KnowledgeError(400, "INVALID_FACT", "A fact requires valueText, valueNumeric, or valueJson");
        if (req.body.valueNumeric != null && (!Number.isFinite(Number(req.body.valueNumeric)))) throw new KnowledgeError(400, "INVALID_FACT", "valueNumeric must be finite");
        if (req.body.confidence != null && (!Number.isFinite(Number(req.body.confidence)) || Number(req.body.confidence) < 0 || Number(req.body.confidence) > 1)) throw new KnowledgeError(400, "INVALID_FACT", "confidence must be between 0 and 1");
        if (req.body.sourceChunkId != null) {
          const chunk = (await tx.select({ id: t.manufacturerExtractedChunksTable.id }).from(t.manufacturerExtractedChunksTable).where(and(eq(t.manufacturerExtractedChunksTable.id, req.body.sourceChunkId), eq(t.manufacturerExtractedChunksTable.sourceVersionId, ver.id))).limit(1))[0];
          if (!chunk) throw new KnowledgeError(400, "INVALID_PROVENANCE", "sourceChunkId must belong to source version");
        }
        const evidenceLevel = enumValue(req.body.evidenceLevel, "evidenceLevel", EVIDENCE_LEVELS, "DOCUMENTARY");
        if (evidenceLevel === "MANUFACTURER_PRIMARY" &&
          (source.verificationState !== "OFFICIAL_SOURCE" || ver.verificationState !== "OFFICIAL_SOURCE" ||
            !["URL_RETRIEVED", "MANUFACTURER_PORTAL"].includes(source.provenanceType) ||
            !["OWNER_MANUAL", "SERVICE_MANUAL", "OFFICIAL_CATALOG", "OFFICIAL_SPECIFICATION", "OFFICIAL_SERVICE_DOCUMENT", "OFFICIAL_WEB_PAGE"].includes(source.sourceType))) {
          throw new KnowledgeError(400, "INVALID_EVIDENCE_LEVEL", "Manufacturer-primary evidence requires official reviewed manufacturer provenance");
        }
        if (evidenceLevel === "MANUFACTURER_SECONDARY" &&
          (![source.verificationState, ver.verificationState].every((state: string) => ["OFFICIAL_SOURCE", "VERIFIED"].includes(state)))) {
          throw new KnowledgeError(400, "INVALID_EVIDENCE_LEVEL", "Manufacturer-secondary evidence requires reviewed source and version provenance");
        }
        row = (await tx.insert(t.manufacturerFactsTable).values({
          id: randomUUID(), sourceId: source.id, sourceVersionId: ver.id, sourceChunkId: req.body.sourceChunkId ?? null,
          factType: stringValue(req.body.factType, "factType"), applicability, valueText: req.body.valueText ?? null,
          valueNumeric: req.body.valueNumeric ?? null, valueJson: req.body.valueJson ?? null, unit: nullableString(req.body.unit, "unit"),
          sourceExcerpt: nullableString(req.body.sourceExcerpt, "sourceExcerpt"), confidence: req.body.confidence ?? null,
            verificationState: childVerificationState,
            evidenceLevel,
            evidenceLayer: evidenceLevel,
        }).returning())[0];
      }
      await saveClaim(tx, t, userId, operationId, row);
      await audit(tx, t, userId, kind === "chunk" ? "KNOWLEDGE_CHUNK_CREATED" : "KNOWLEDGE_FACT_CREATED", kind === "chunk" ? "manufacturer_chunk" : "manufacturer_fact", row.id, { sourceId: req.params.sourceId, sourceVersionId: req.params.versionId });
      return { replay: false, response: row };
    });
    res.status(result.replay ? 200 : 201).json(result.response);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else if (postgresErrorCode(error) === "23505") res.status(409).json({ error: "Duplicate knowledge record", code: "DUPLICATE_CONTENT" }); else { req.log?.error({ error, userId }, "Create manufacturer child record failed"); res.status(503).json({ error: "Storage unavailable" }); } }
}

router.post("/knowledge/conflicts", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
  if (!operationId) { res.status(400).json({ error: "operationId is required", code: "INVALID_REQUEST" }); return; }
  try {
    const t = await tables();
    const result = await t.db.transaction(async (tx: any) => {
      const replay = await claim(tx, t, userId, operationId, idempotencyContext(req)); if (replay) return { replay: true, response: replay };
      const factIds = [req.body.factId, req.body.conflictingFactId];
      if (factIds.some((id) => typeof id !== "string" || !id)) throw new KnowledgeError(400, "INVALID_REQUEST", "factId and conflictingFactId are required");
      if (factIds[0] === factIds[1]) throw new KnowledgeError(400, "INVALID_REQUEST", "Conflict facts must be distinct");
      const facts = await tx.select({ id: t.manufacturerFactsTable.id }).from(t.manufacturerFactsTable).where(inArray(t.manufacturerFactsTable.id, factIds));
      if (facts.length !== 2) throw new KnowledgeError(404, "NOT_FOUND", "Conflict fact not found");
      const row = (await tx.insert(t.manufacturerFactConflictsTable).values({
        id: randomUUID(), factId: factIds[0], conflictingFactId: factIds[1],
        conflictType: enumValue(req.body.conflictType, "conflictType", CONFLICT_TYPES, "VALUE_DISAGREEMENT"),
        status: enumValue(req.body.status, "status", CONFLICT_STATUSES, "OPEN"),
        rationale: nullableString(req.body.rationale, "rationale"), resolutionFactId: req.body.resolutionFactId ?? null,
        resolvedAt: req.body.status === "RESOLVED" ? new Date() : null,
      }).returning())[0];
      await saveClaim(tx, t, userId, operationId, row);
      await audit(tx, t, userId, "KNOWLEDGE_CONFLICT_CREATED", "manufacturer_fact_conflict", row.id, { factId: row.factId, conflictingFactId: row.conflictingFactId });
      return { replay: false, response: row };
    });
    res.status(result.replay ? 200 : 201).json(result.response);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else if (postgresErrorCode(error) === "23505") res.status(409).json({ error: "Conflict already exists", code: "DUPLICATE_CONFLICT" }); else { req.log?.error({ error, userId }, "Create manufacturer conflict failed"); res.status(503).json({ error: "Storage unavailable" }); } }
});

router.get("/knowledge/sources/:sourceId/conflicts", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables();
    await visibleSource(t.db, t, userId, String(req.params.sourceId));
    const facts = await t.db.select({ id: t.manufacturerFactsTable.id }).from(t.manufacturerFactsTable)
      .where(eq(t.manufacturerFactsTable.sourceId, String(req.params.sourceId)));
    if (!facts.length) { res.json([]); return; }
    const ids = facts.map((fact: any) => fact.id);
    const rows = await t.db.select().from(t.manufacturerFactConflictsTable).where(or(
      inArray(t.manufacturerFactConflictsTable.factId, ids),
      inArray(t.manufacturerFactConflictsTable.conflictingFactId, ids),
    ));
    res.json(rows);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else { req.log?.error({ error, userId }, "List manufacturer conflicts failed"); res.status(503).json({ error: "Storage unavailable" }); } }
});

router.patch("/knowledge/conflicts/:conflictId", async (req, res) => {
  const userId = identity(req, res); if (!userId || !operator(userId, res)) return;
  try {
    const t = await tables();
    const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
    if (!operationId) throw new KnowledgeError(400, "INVALID_REQUEST", "operationId is required");
    const status = enumValue(req.body?.status, "status", CONFLICT_STATUSES);
    const row = await t.db.transaction(async (tx: any) => {
      const replay = await claim(tx, t, userId, operationId, idempotencyContext(req));
      if (replay) return replay;
      const current = (await tx.select().from(t.manufacturerFactConflictsTable).where(eq(t.manufacturerFactConflictsTable.id, req.params.conflictId)).for("update").limit(1))[0];
      if (!current) throw new KnowledgeError(404, "NOT_FOUND", "Conflict not found");
      const updated = (await tx.update(t.manufacturerFactConflictsTable).set({
        status, rationale: req.body?.rationale == null ? undefined : nullableString(req.body.rationale, "rationale"),
        resolvedAt: status === "RESOLVED" ? new Date() : null,
      }).where(eq(t.manufacturerFactConflictsTable.id, req.params.conflictId)).returning())[0];
      await saveClaim(tx, t, userId, operationId, updated);
      return updated;
    });
    res.json(row);
  } catch (error: any) { if (error instanceof KnowledgeError) res.status(error.status).json({ error: error.message, code: error.code }); else res.status(400).json({ error: "Invalid conflict review", code: "INVALID_CONFLICT" }); } return;
});

export default router;