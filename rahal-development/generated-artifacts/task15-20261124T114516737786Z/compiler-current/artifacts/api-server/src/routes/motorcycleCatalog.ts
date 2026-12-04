import { Router, type IRouter } from "express";
import { randomUUID } from "node:crypto";
import { and, asc, eq, sql } from "drizzle-orm";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { manufacturerMetadata } from "../lib/manufacturerMetadata";

const router: IRouter = Router();
const SELECTOR_LIMIT = 500;
const unknown = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : "UNKNOWN";
const required = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : null;
const exact = (column: any, value: string) => sql`lower(${column}) = lower(${value})`;
const bounded = (value: unknown, max: number) =>
  typeof value === "string" && value.trim() && value.trim().length <= max ? value.trim() : null;
const key = (manufacturer: string, model: string, year: number, a: string, b: string, c?: string, d?: string) => {
  // Keep the pre-task helper call shape source-compatible; new callers use all
  // seven dimensions and old calls explicitly mean variant/market.
  if (c === undefined && d === undefined) {
    return [manufacturer, model, year, a, b].map((v) => String(v).trim().toLocaleLowerCase()).join("|");
  }
  const [engineSize, variant, market, language] = d === undefined
    ? ["UNKNOWN", a, b, "UNKNOWN"] : [a, b, c ?? "UNKNOWN", d];
  return [manufacturer, model, year, engineSize, variant, market, language].map((v) => String(v).trim().toLocaleLowerCase()).join("|");
};
export function publicProfile(profile: any) {
  return profile?.status === "VERIFIED" ? profile : null;
}

router.get("/catalog/manufacturers", async (_req, res) => {
  try {
    const t: any = await import("@workspace/db");
    const rows = await t.db.select({ manufacturer: t.motorcycleConfigurationsTable.manufacturer })
      .from(t.motorcycleConfigurationsTable).where(eq(t.motorcycleConfigurationsTable.supported, true))
      .groupBy(t.motorcycleConfigurationsTable.manufacturer).orderBy(asc(t.motorcycleConfigurationsTable.manufacturer)).limit(SELECTOR_LIMIT);
    res.json(rows.map((row: any) => row.manufacturer));
  } catch { res.status(503).json({ error: "Catalog unavailable", code: "CATALOG_UNAVAILABLE" }); }
});

router.get("/catalog/requests", async (req, res) => {
  const ownerId = authenticatedUserId(req);
  if (!ownerId) { res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const rows = await t.db.select().from(t.motorcycleCatalogRequestsTable)
      .where(eq(t.motorcycleCatalogRequestsTable.ownerId, ownerId))
      .orderBy(sql`${t.motorcycleCatalogRequestsTable.createdAt} desc`).limit(100);
    res.json(rows);
  } catch { res.status(503).json({ error: "Catalog requests unavailable", code: "CATALOG_REQUESTS_UNAVAILABLE" }); }
});

router.post("/catalog/requests", async (req, res) => {
  const ownerId = authenticatedUserId(req);
  if (!ownerId) { res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" }); return; }
  const body = req.body ?? {};
  const requestId = bounded(body.requestId, 120);
  const manufacturer = bounded(body.manufacturer, 120);
  const model = bounded(body.model, 200);
  const modelYear = Number(body.modelYear);
  const notes = body.notes == null ? null : bounded(body.notes, 1000);
  if (!requestId || !manufacturer || !model || !Number.isInteger(modelYear) || modelYear < 1885 || modelYear > 2200 || (body.notes != null && !notes)) {
    res.status(400).json({ error: "requestId, manufacturer, model and a valid modelYear are required", code: "INVALID_CATALOG_REQUEST" }); return;
  }
  const dimensions = {
    engineSize: bounded(body.engineSize, 120) ?? "UNKNOWN",
    variant: bounded(body.variant, 160) ?? "UNKNOWN",
    market: bounded(body.market, 80) ?? "UNKNOWN",
    language: bounded(body.language, 80) ?? "UNKNOWN",
  };
  try {
    const t: any = await import("@workspace/db");
    const inserted = await t.db.insert(t.motorcycleCatalogRequestsTable).values({
      id: randomUUID(), ownerId, requestId, manufacturer, model, modelYear, ...dimensions, notes,
    }).onConflictDoNothing({
      target: [t.motorcycleCatalogRequestsTable.ownerId, t.motorcycleCatalogRequestsTable.requestId],
    }).returning();
    const row = inserted[0] ?? (await t.db.select().from(t.motorcycleCatalogRequestsTable).where(and(
      eq(t.motorcycleCatalogRequestsTable.ownerId, ownerId),
      eq(t.motorcycleCatalogRequestsTable.requestId, requestId),
    )).limit(1))[0];
    const same = row && row.manufacturer === manufacturer && row.model === model && row.modelYear === modelYear
      && row.engineSize === dimensions.engineSize && row.variant === dimensions.variant
      && row.market === dimensions.market && row.language === dimensions.language && row.notes === notes;
    if (!same) { res.status(409).json({ error: "requestId was already used with different details", code: "CATALOG_REQUEST_CONFLICT" }); return; }
    res.status(inserted[0] ? 201 : 200).json(row);
  } catch { res.status(503).json({ error: "Catalog requests unavailable", code: "CATALOG_REQUESTS_UNAVAILABLE" }); }
});

/** Selector endpoints intentionally read only imported catalog rows. */
router.get("/catalog/models", async (req, res) => {
  try {
    const t: any = await import("@workspace/db");
    const manufacturer = required(req.query.manufacturer);
    const modelYear = req.query.modelYear === undefined ? undefined : Number(req.query.modelYear);
    if (!manufacturer) { res.status(400).json({ error: "manufacturer is required", code: "INVALID_CATALOG_QUERY" }); return; }
    if (modelYear !== undefined && !Number.isInteger(modelYear)) { res.status(400).json({ error: "modelYear must be an integer", code: "INVALID_CATALOG_QUERY" }); return; }
    const where = and(eq(t.motorcycleConfigurationsTable.supported, true), exact(t.motorcycleConfigurationsTable.manufacturer, manufacturer),
      ...(modelYear === undefined ? [] : [eq(t.motorcycleConfigurationsTable.modelYear, modelYear)]));
    const rows = await t.db.select({ model: t.motorcycleConfigurationsTable.model })
      .from(t.motorcycleConfigurationsTable).where(where)
      .groupBy(t.motorcycleConfigurationsTable.model).orderBy(asc(t.motorcycleConfigurationsTable.model)).limit(SELECTOR_LIMIT);
    res.json(rows.map((row: any) => row.model));
  } catch { res.status(503).json({ error: "Catalog unavailable", code: "CATALOG_UNAVAILABLE" }); }
});

router.get("/catalog/years", async (req, res) => {
  try {
    const t: any = await import("@workspace/db");
    const manufacturer = required(req.query.manufacturer), model = required(req.query.model);
    if (!manufacturer) { res.status(400).json({ error: "manufacturer is required", code: "INVALID_CATALOG_QUERY" }); return; }
    const conditions = [eq(t.motorcycleConfigurationsTable.supported, true), exact(t.motorcycleConfigurationsTable.manufacturer, manufacturer),
      ...(model ? [exact(t.motorcycleConfigurationsTable.model, model)] : [])];
    const rows = await t.db.select({ modelYear: t.motorcycleConfigurationsTable.modelYear })
      .from(t.motorcycleConfigurationsTable).where(and(...conditions))
      .groupBy(t.motorcycleConfigurationsTable.modelYear).orderBy(asc(t.motorcycleConfigurationsTable.modelYear)).limit(SELECTOR_LIMIT);
    res.json(rows.map((row: any) => row.modelYear));
  } catch { res.status(503).json({ error: "Catalog unavailable", code: "CATALOG_UNAVAILABLE" }); }
});

/** Resolve the hidden exact dimensions behind the simplified manufacturer/year/model flow. */
router.get("/catalog/configurations/resolve", async (req, res) => {
  const manufacturer = required(req.query.manufacturer), model = required(req.query.model);
  const modelYear = Number(req.query.modelYear);
  if (!manufacturer || !model || !Number.isInteger(modelYear)) {
    res.status(400).json({ error: "manufacturer, model and modelYear are required", code: "INVALID_CATALOG_QUERY" }); return;
  }
  try {
    const t: any = await import("@workspace/db");
    const rows = await t.db.select().from(t.motorcycleConfigurationsTable).where(and(
      eq(t.motorcycleConfigurationsTable.supported, true),
      exact(t.motorcycleConfigurationsTable.manufacturer, manufacturer),
      exact(t.motorcycleConfigurationsTable.model, model),
      eq(t.motorcycleConfigurationsTable.modelYear, modelYear),
    )).orderBy(asc(t.motorcycleConfigurationsTable.engineSize), asc(t.motorcycleConfigurationsTable.variant),
      asc(t.motorcycleConfigurationsTable.market), asc(t.motorcycleConfigurationsTable.language));
    const candidates = rows.map((row: any) => ({
      id: row.id, manufacturer: row.manufacturer, model: row.model, modelYear: row.modelYear,
      // These are intentionally technical but are only shown when disambiguation is unavoidable.
      distinguishingDetails: [row.engineSize, row.variant, row.market].filter((value: string) => value && value !== "UNKNOWN").join(" · ") || "Standard version",
      engineSize: row.engineSize, variant: row.variant, market: row.market, language: row.language,
      manufacturerMetadata: manufacturerMetadata(row.manufacturer),
    }));
    if (!candidates.length) { res.status(404).json({ error: "Not yet supported", code: "NOT_YET_SUPPORTED" }); return; }
    res.json({ status: candidates.length === 1 ? "UNIQUE" : "AMBIGUOUS", configuration: candidates.length === 1 ? candidates[0] : null, candidates });
  } catch { res.status(503).json({ error: "Catalog unavailable", code: "CATALOG_UNAVAILABLE" }); }
});

router.get("/catalog/variants", async (req, res) => selectorDimension(req, res, "variant"));
router.get("/catalog/markets", async (req, res) => selectorDimension(req, res, "market"));
router.get("/catalog/engine-sizes", async (req, res) => selectorDimension(req, res, "engineSize"));
router.get("/catalog/languages", async (req, res) => selectorDimension(req, res, "language"));

async function selectorDimension(req: any, res: any, dimension: "variant" | "market" | "engineSize" | "language") {
  try {
    const t: any = await import("@workspace/db");
    const manufacturer = required(req.query.manufacturer), model = required(req.query.model);
    const year = Number(req.query.modelYear);
    if (!manufacturer || !model || !Number.isInteger(year)) {
      res.status(400).json({ error: "manufacturer, model and modelYear are required", code: "INVALID_CATALOG_QUERY" }); return;
    }
    const conditions = [
      eq(t.motorcycleConfigurationsTable.supported, true),
      exact(t.motorcycleConfigurationsTable.manufacturer, manufacturer),
      exact(t.motorcycleConfigurationsTable.model, model),
      eq(t.motorcycleConfigurationsTable.modelYear, year),
    ];
    if (dimension === "market" || dimension === "language") {
      const variant = required(req.query.variant);
      if (!variant) { res.status(400).json({ error: "variant is required", code: "INVALID_CATALOG_QUERY" }); return; }
      conditions.push(exact(t.motorcycleConfigurationsTable.variant, unknown(variant)));
    }
    if (req.query.engineSize != null && dimension !== "engineSize") conditions.push(exact(t.motorcycleConfigurationsTable.engineSize, unknown(req.query.engineSize)));
    if (req.query.market != null && dimension !== "market") conditions.push(exact(t.motorcycleConfigurationsTable.market, unknown(req.query.market)));
    if (req.query.language != null && dimension !== "language") conditions.push(exact(t.motorcycleConfigurationsTable.language, unknown(req.query.language)));
    const rows = await t.db.select({ value: t.motorcycleConfigurationsTable[dimension] })
      .from(t.motorcycleConfigurationsTable).where(and(...conditions))
      .groupBy(t.motorcycleConfigurationsTable[dimension]).orderBy(asc(t.motorcycleConfigurationsTable[dimension])).limit(SELECTOR_LIMIT);
    res.json(rows.map((row: any) => row.value));
  } catch { res.status(503).json({ error: "Catalog unavailable", code: "CATALOG_UNAVAILABLE" }); }
}

router.get("/catalog/configurations", async (req, res) => {
  try {
    const t: any = await import("@workspace/db");
    const modelYear = req.query.modelYear === undefined ? undefined : Number(req.query.modelYear);
    if (req.query.modelYear !== undefined && !Number.isInteger(modelYear)) {
      res.status(400).json({ error: "modelYear must be an integer", code: "INVALID_CATALOG_QUERY" }); return;
    }
    if ((req.query.engineSize !== undefined || req.query.variant !== undefined || req.query.market !== undefined || req.query.language !== undefined) && (req.query.manufacturer === undefined || req.query.model === undefined || modelYear === undefined)) {
      res.status(400).json({ error: "manufacturer, model and modelYear are required before exact configuration dimensions", code: "INVALID_CATALOG_QUERY" }); return;
    }
    const conditions = [eq(t.motorcycleConfigurationsTable.supported, true)];
    if (req.query.manufacturer) conditions.push(exact(t.motorcycleConfigurationsTable.manufacturer, unknown(req.query.manufacturer)));
    if (req.query.model) conditions.push(exact(t.motorcycleConfigurationsTable.model, unknown(req.query.model)));
    if (modelYear !== undefined) conditions.push(eq(t.motorcycleConfigurationsTable.modelYear, modelYear));
    if (req.query.engineSize) conditions.push(exact(t.motorcycleConfigurationsTable.engineSize, unknown(req.query.engineSize)));
    if (req.query.variant) conditions.push(exact(t.motorcycleConfigurationsTable.variant, unknown(req.query.variant)));
    if (req.query.market) conditions.push(exact(t.motorcycleConfigurationsTable.market, unknown(req.query.market)));
    if (req.query.language) conditions.push(exact(t.motorcycleConfigurationsTable.language, unknown(req.query.language)));
    const where = and(...conditions);
    const rows = await t.db.select().from(t.motorcycleConfigurationsTable).where(where).orderBy(
      asc(t.motorcycleConfigurationsTable.manufacturer), asc(t.motorcycleConfigurationsTable.model),
      asc(t.motorcycleConfigurationsTable.modelYear), asc(t.motorcycleConfigurationsTable.engineSize),
       asc(t.motorcycleConfigurationsTable.variant), asc(t.motorcycleConfigurationsTable.market), asc(t.motorcycleConfigurationsTable.language),
     ).limit(SELECTOR_LIMIT);
    res.json(rows.map((row: any) => ({ ...row, manufacturerMetadata: manufacturerMetadata(row.manufacturer) })));
  } catch { res.status(503).json({ error: "Catalog unavailable", code: "CATALOG_UNAVAILABLE" }); }
});

router.get("/catalog/configurations/preview", async (req, res) => {
  const year = Number(req.query.modelYear);
  const manufacturer = required(req.query.manufacturer), model = required(req.query.model);
  const engineSize = required(req.query.engineSize), variant = required(req.query.variant), market = required(req.query.market), language = required(req.query.language);
  if (!manufacturer || !model || !engineSize || !variant || !market || !language || !Number.isInteger(year)) {
    res.status(400).json({ error: "manufacturer, model, modelYear, engineSize, variant, market and language are required", code: "INVALID_CONFIGURATION" }); return;
  }
  try {
    const t: any = await import("@workspace/db");
    const rows = await t.db.select().from(t.motorcycleConfigurationsTable).where(and(
      eq(t.motorcycleConfigurationsTable.supported, true),
      eq(t.motorcycleConfigurationsTable.normalizedKey, key(manufacturer, model, year, unknown(engineSize), unknown(variant), unknown(market), unknown(language))),
    )).limit(1);
    if (!rows[0]) { res.status(404).json({ error: "Not yet supported", code: "NOT_YET_SUPPORTED" }); return; }
    const profile = (await t.db.select().from(t.motorcycleKnowledgeProfilesTable)
      .where(eq(t.motorcycleKnowledgeProfilesTable.configurationId, rows[0].id)).limit(1))[0] ?? null;
    const source = (await t.db.select().from(t.catalogSourcesTable)
      .innerJoin(t.motorcycleConfigurationSourcesTable, eq(t.catalogSourcesTable.id, t.motorcycleConfigurationSourcesTable.sourceId))
      .where(eq(t.motorcycleConfigurationSourcesTable.configurationId, rows[0].id)).limit(1))[0]?.catalog_sources ?? null;
    const specs = (await t.db.select().from(t.motorcycleConfigurationSpecsTable)
      .where(eq(t.motorcycleConfigurationSpecsTable.configurationId, rows[0].id)).limit(1))[0] ?? { specs: {}, verificationStatus: "UNAVAILABLE" };
    const image = (await t.db.select().from(t.motorcycleConfigurationImagesTable)
      .where(eq(t.motorcycleConfigurationImagesTable.configurationId, rows[0].id)).limit(1))[0] ?? { imageUrl: null, licenseStatus: "UNAVAILABLE" };
    res.json({ configuration: { ...rows[0], manufacturerMetadata: manufacturerMetadata(rows[0].manufacturer) }, profile: publicProfile(profile), source, specs, image });
  } catch { res.status(503).json({ error: "Catalog unavailable", code: "CATALOG_UNAVAILABLE" }); }
});

router.get("/catalog/configurations/:id", async (req, res) => {
  try {
    const t: any = await import("@workspace/db");
    const row = (await t.db.select().from(t.motorcycleConfigurationsTable)
      .where(and(eq(t.motorcycleConfigurationsTable.id, req.params.id), eq(t.motorcycleConfigurationsTable.supported, true))).limit(1))[0];
    if (!row) { res.status(404).json({ error: "Not yet supported", code: "NOT_YET_SUPPORTED" }); return; }
    const profile = (await t.db.select().from(t.motorcycleKnowledgeProfilesTable)
      .where(eq(t.motorcycleKnowledgeProfilesTable.configurationId, row.id)).limit(1))[0] ?? null;
    const specs = (await t.db.select().from(t.motorcycleConfigurationSpecsTable)
      .where(eq(t.motorcycleConfigurationSpecsTable.configurationId, row.id)).limit(1))[0] ?? { specs: {}, verificationStatus: "UNAVAILABLE" };
    const image = (await t.db.select().from(t.motorcycleConfigurationImagesTable)
      .where(eq(t.motorcycleConfigurationImagesTable.configurationId, row.id)).limit(1))[0] ?? { imageUrl: null, licenseStatus: "UNAVAILABLE" };
    res.json({ configuration: { ...row, manufacturerMetadata: manufacturerMetadata(row.manufacturer) }, profile: publicProfile(profile), specs, image });
  } catch { res.status(503).json({ error: "Catalog unavailable", code: "CATALOG_UNAVAILABLE" }); }
});

/** Future aggregate boundary: owner checks happen before any aggregate lookup,
 * and suppressed/small samples are never observable. */
router.get("/motorcycles/:motorcycleId/knowledge-aggregates", async (req, res) => {
  const ownerId = authenticatedUserId(req);
  if (!ownerId) { res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const bike = (await t.db.select({ configurationId: t.motorcyclesTable.configurationId })
      .from(t.motorcyclesTable).where(and(eq(t.motorcyclesTable.id, req.params.motorcycleId), eq(t.motorcyclesTable.ownerId, ownerId))).limit(1))[0];
    if (!bike) { res.status(404).json({ error: "Not found", code: "NOT_FOUND" }); return; }
    const rows = await t.db.select().from(t.motorcycleKnowledgeAggregatesTable).where(and(
      eq(t.motorcycleKnowledgeAggregatesTable.configurationId, bike.configurationId),
      eq(t.motorcycleKnowledgeAggregatesTable.suppressed, false),
    ));
    res.json(rows.filter((row: any) => row.sampleSize >= 5).map((row: any) => ({ ...row, payload: row.payload })));
  } catch { res.status(503).json({ error: "Aggregate data unavailable", code: "AGGREGATE_UNAVAILABLE" }); }
});

/** Internal helper used by garage creation; exported for deterministic profile reuse. */
export { key as configurationKey };
export default router;