import { Router, type Request, type Response } from "express";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { recordAuditEvent } from "../lib/syncPrimitives";
import { composePassport } from "./passport";
import { GarageLockedError, lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";
import { direction, enumText, localizedDate, localizedNumber, localizedUnit, negotiateLocale, text, type Locale } from "../lib/localization";

const router = Router();
const MAX_SELECTED = 20;
const PUBLIC_RATE_LIMIT = 60;
const PUBLIC_RATE_WINDOW = 60_000;
const publicHits = new Map<string, { at: number; count: number }>();
const SECTIONS = ["maintenance", "parts", "expenses", "documents", "damageIncidents", "health", "ownershipHistory", "photos"] as const;
type Section = typeof SECTIONS[number];
type Settings = Record<Section, boolean> & { selectedDocumentIds: string[]; selectedPhotoPaths: string[] };
const METHODS = new Set(["NONE", "FORM", "EMAIL", "PHONE"]);
const MUTATION_KEYS = new Set([
  "operationId", "sellerDescription", "sellerDisplayName", "showSellerName", "contactEnabled",
  "contactMethod", "contactValue", "contactConsent", "sections", "expiresAt", "expectedRevision",
]);

function owner(req: Request, res: Response) {
  const id = authenticatedUserId(req);
  if (!id) { const locale = negotiateLocale(req); res.status(401).json({ error: text(locale, "auth"), code: "AUTHENTICATION_REQUIRED" }); return null; }
  return id;
}
function hash(value: string) { return createHash("sha256").update(value).digest("hex"); }
function unavailable(res: Response, html = false, status = 404, styleNonce = "", locale: Locale = "en") {
  if (!html) { res.status(status).json({ error: text(locale, "unavailableSale"), code: "SALE_LISTING_UNAVAILABLE" }); return; }
  res.status(status).type("html").send(`<!doctype html><html lang="${locale}" dir="${direction(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escaped(text(locale, "unavailableSale"))}</title><style nonce="${escaped(styleNonce)}">body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f7fa;color:#172033;font-family:system-ui,sans-serif}.card{max-width:32rem;margin:1.5rem;padding:2rem;border:1px solid #d9e0ea;border-radius:1rem;background:#fff;text-align:center}h1{margin:0 0 .75rem;font-size:1.5rem}p{margin:0;color:#5c667a}</style></head><body><main class="card"><h1>${escaped(text(locale, "unavailableSale"))}</h1><p>${escaped(text(locale, "unavailableDetail"))}</p></main></body></html>`);
}
function escaped(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}
function rateLimited(req: Request) {
  const key = req.ip ?? req.socket.remoteAddress ?? "unknown";
  const now = Date.now();
  const prior = publicHits.get(key);
  if (!prior || now - prior.at >= PUBLIC_RATE_WINDOW) { publicHits.set(key, { at: now, count: 1 }); return false; }
  prior.count += 1;
  return prior.count > PUBLIC_RATE_LIMIT;
}
function credentialFrom(req: Request) {
  const raw = Array.isArray(req.params.credential) ? req.params.credential[0] : req.params.credential;
  return typeof raw === "string" && /^RAHAL-SALE-[A-Za-z0-9_-]{43}$/.test(raw) ? raw : null;
}
function defaultSettings(): Settings {
  return { maintenance: false, parts: false, expenses: false, documents: false, damageIncidents: false, health: false, ownershipHistory: false, photos: false, selectedDocumentIds: [], selectedPhotoPaths: [] };
}
function settingsFrom(row: any): Settings {
  const d = defaultSettings();
  return {
    ...d,
    maintenance: Boolean(row.maintenance), parts: Boolean(row.parts), expenses: Boolean(row.expenses),
    documents: Boolean(row.documents), damageIncidents: Boolean(row.damage_incidents), health: Boolean(row.health),
    ownershipHistory: Boolean(row.ownership_history), photos: Boolean(row.photos),
    selectedDocumentIds: Array.isArray(row.selected_document_ids) ? row.selected_document_ids.slice(0, MAX_SELECTED) : [],
    selectedPhotoPaths: Array.isArray(row.selected_photo_paths) ? row.selected_photo_paths.slice(0, MAX_SELECTED) : [],
  };
}
function parseSettings(value: any, partial: boolean): Settings | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return partial ? defaultSettings() : null;
  const incoming = value.sections && typeof value.sections === "object" && !Array.isArray(value.sections) ? value.sections : value;
  if (Object.keys(incoming).some((key) => ![...SECTIONS, "selectedDocumentIds", "selectedPhotoPaths"].includes(key))) return null;
  const result = defaultSettings();
  for (const section of SECTIONS) {
    if (incoming[section] === undefined) { if (!partial) return null; continue; }
    if (typeof incoming[section] !== "boolean") return null;
    result[section] = incoming[section];
  }
  for (const field of ["selectedDocumentIds", "selectedPhotoPaths"] as const) {
    if (incoming[field] === undefined) { if (!partial) continue; else continue; }
    if (!Array.isArray(incoming[field]) || incoming[field].length > MAX_SELECTED || incoming[field].some((v: unknown) => typeof v !== "string" || v.length < 1 || v.length > 200)) return null;
    result[field] = [...new Set(incoming[field])];
  }
  return result;
}
function canonicalSettings(settings: Settings) {
  return { ...settings, selectedDocumentIds: [...settings.selectedDocumentIds].sort(), selectedPhotoPaths: [...settings.selectedPhotoPaths].sort() };
}
function canonicalBody(body: any) {
  const copy = { ...body };
  delete copy.operationId;
  if (copy.sections) copy.sections = canonicalSettings({ ...defaultSettings(), ...copy.sections, selectedDocumentIds: copy.sections.selectedDocumentIds ?? [], selectedPhotoPaths: copy.sections.selectedPhotoPaths ?? [] });
  return copy;
}
function parsedMutation(body: any, existing?: any) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => !MUTATION_KEYS.has(key))) return null;
  const operationId = typeof body.operationId === "string" ? body.operationId.trim() : "";
  if (!operationId || operationId.length > 128) return null;
  const current = existing ? {
    sellerDescription: existing.seller_description ?? null, sellerDisplayName: existing.seller_display_name ?? null,
    showSellerName: Boolean(existing.show_seller_name), contactEnabled: Boolean(existing.contact_enabled),
    contactMethod: existing.contact_method, contactValue: existing.contact_value ?? null, contactConsent: Boolean(existing.contact_consent),
    sections: settingsFrom(existing), expiresAt: existing.expires_at == null ? null : new Date(existing.expires_at).toISOString(),
  } : {
    sellerDescription: null, sellerDisplayName: null, showSellerName: false, contactEnabled: false,
    contactMethod: "NONE", contactValue: null, contactConsent: false, sections: defaultSettings(), expiresAt: null,
  };
  let sections = body.sections === undefined
    ? current.sections
    : parseSettings(body, Boolean(existing));
  // Updates are patches: an omitted visibility flag must retain the locked
  // persisted consent instead of silently resetting it to false.
  if (sections && existing && body.sections && typeof body.sections === "object") {
    const incoming = body.sections;
    sections = {
      ...current.sections,
      ...Object.fromEntries(SECTIONS.filter((section) => incoming[section] !== undefined).map((section) => [section, sections![section]])),
      ...(incoming.selectedDocumentIds === undefined ? {} : { selectedDocumentIds: sections.selectedDocumentIds }),
      ...(incoming.selectedPhotoPaths === undefined ? {} : { selectedPhotoPaths: sections.selectedPhotoPaths }),
    } as Settings;
  }
  if (!sections) return null;
  const result = {
    operationId, sellerDescription: body.sellerDescription === undefined ? current.sellerDescription : body.sellerDescription,
    sellerDisplayName: body.sellerDisplayName === undefined ? current.sellerDisplayName : body.sellerDisplayName,
    showSellerName: body.showSellerName === undefined ? current.showSellerName : body.showSellerName,
    contactEnabled: body.contactEnabled === undefined ? current.contactEnabled : body.contactEnabled,
    contactMethod: body.contactMethod === undefined ? current.contactMethod : body.contactMethod,
    contactValue: body.contactValue === undefined ? current.contactValue : body.contactValue,
    contactConsent: body.contactConsent === undefined ? current.contactConsent : body.contactConsent, sections,
    expiresAt: body.expiresAt === undefined ? current.expiresAt : body.expiresAt,
    expectedRevision: body.expectedRevision,
  };
  if (existing && (!Number.isSafeInteger(result.expectedRevision) || result.expectedRevision < 1)) return null;
  if (result.sellerDescription != null && (typeof result.sellerDescription !== "string" || result.sellerDescription.length > 5000)) return null;
  if (result.sellerDisplayName != null && (typeof result.sellerDisplayName !== "string" || result.sellerDisplayName.length > 200)) return null;
  if (typeof result.showSellerName !== "boolean" || typeof result.contactEnabled !== "boolean" || typeof result.contactConsent !== "boolean") return null;
  if (typeof result.contactMethod !== "string" || !METHODS.has(result.contactMethod)) return null;
  if (result.contactValue != null && (typeof result.contactValue !== "string" || result.contactValue.length > 320)) return null;
  if (result.expiresAt != null) {
    if (typeof result.expiresAt !== "string") return null;
    const expiry = new Date(result.expiresAt);
    if (Number.isNaN(expiry.getTime()) || expiry <= new Date()) return null;
    result.expiresAt = expiry;
  }
  if (!result.contactEnabled) { result.contactMethod = "NONE"; result.contactValue = null; result.contactConsent = false; }
  if (result.contactEnabled && (!result.contactConsent || result.contactMethod === "NONE")) return null;
  return result;
}
function response(row: any, credential?: string) {
  return {
    listingId: row.id, status: row.status, revision: Number(row.revision), sellerDescription: row.seller_description ?? null,
    sellerDisplayName: row.seller_display_name ?? null, showSellerName: Boolean(row.show_seller_name),
    contactEnabled: Boolean(row.contact_enabled), contactMethod: row.contact_method, contactValue: row.contact_value ?? null, contactConsent: Boolean(row.contact_consent),
    sections: settingsFrom(row), expiresAt: row.expires_at ?? null, createdAt: row.created_at, updatedAt: row.updated_at,
    ...(credential ? { credential, publicCredential: credential, credentialAvailable: true } : { credentialAvailable: false }),
  };
}
function operationHash(type: string, body: any) { return hash(JSON.stringify({ type, body: canonicalBody(body) })); }
function sameOperation(row: any, requestHash: string) {
  if (row.request_hash !== requestHash) throw Object.assign(new Error("Operation ID was already used with different settings"), { code: "IDEMPOTENCY_HASH_MISMATCH" });
  return row.response;
}
async function composeSale(db: any, row: any) {
  const settings = settingsFrom(row);
  const value = await composePassport(db, String(row.motorcycle_id), String(row.owner_id ?? row.created_by), { ...settings, documents: false, photos: false });
  if (!value) return null;
  if (settings.documents && settings.selectedDocumentIds.length) {
    const ids = sql.join(settings.selectedDocumentIds.map((id) => sql`${id}`), sql`, `);
    const docs = (await db.execute(sql`select document_type,name,mime_type from motorcycle_documents where motorcycle_id=${row.motorcycle_id} and is_private=false and id in (${ids}) limit ${MAX_SELECTED}`)).rows;
    value.sections.documents = docs.map((d: any) => ({ type: d.document_type, name: d.name, mimeType: d.mime_type ?? null, provenance: "DOCUMENT_VERIFIED" }));
  } else if (settings.documents) value.sections.documents = [];
  value.sale = {
    description: row.seller_description ?? null,
    sellerDisplayName: row.show_seller_name ? row.seller_display_name ?? null : null,
    // SOLD is a public historical/trust state, but seller contact expires
    // with the active sale and must never be rendered from a SOLD row.
    contact: row.status === "ACTIVE" && row.contact_enabled && row.contact_consent
      ? { method: row.contact_method, value: row.contact_value ?? null } : null,
    status: row.status,
  };
  value.attribution = "RAHAL presents records maintained by the seller and RAHAL";
  return value;
}
function htmlPage(value: any, styleNonce: string, locale: Locale = "en") {
  const i = value.identity ?? {}, sections = value.sections ?? {}, sale = value.sale ?? {};
  const list = (key: string, rows: any[], fields: string[]) => rows?.length ? `<section><h2>${escaped(text(locale, key))}</h2><ul>${rows.map((r) => `<li>${fields.map((f) => escaped(f.endsWith("At") ? localizedDate(r[f], locale) : f === "mileage" ? localizedNumber(r[f], locale) : enumText(locale, r[f]))).filter(Boolean).join(" · ")}</li>`).join("")}</ul></section>` : "";
  const health = sections.health ? `<section><h2>${escaped(text(locale, "health"))}</h2><p>${escaped(text(locale, "status"))}: ${escaped(enumText(locale, sections.health.overallStatus))}</p><p>${escaped(text(locale, "score"))}: ${escaped(sections.health.overallScore == null ? text(locale, "insufficient") : localizedNumber(sections.health.overallScore, locale))} · ${escaped(text(locale, "evidenceCoverage"))}: ${escaped(enumText(locale, sections.health.evidenceCoverage))} · ${escaped(text(locale, "confidence"))}: ${escaped(enumText(locale, sections.health.confidence))}</p><p>${escaped(text(locale, "inspection"))}</p></section>` : "";
  const contact = sale.contact ? `<p>${escaped(text(locale, "contact"))}: ${escaped(sale.contact.method)} ${escaped(sale.contact.value)}</p>` : "";
  const seller = sale.description || sale.sellerDisplayName || sale.contact
    ? `<section><h2>${escaped(text(locale, "seller"))}</h2>${sale.description ? `<p>${escaped(sale.description)}</p>` : ""}${sale.sellerDisplayName ? `<p>${escaped(text(locale, "sellerLabel"))}: ${escaped(sale.sellerDisplayName)}</p>` : ""}${contact}</section>` : "";
  return `<!doctype html><html lang="${locale}" dir="${direction(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escaped(`${i.manufacturer} ${i.model}`)} · ${escaped(text(locale, "sale"))}</title><meta name="description" content="${escaped(text(locale, "sale"))}"><style nonce="${escaped(styleNonce)}">body{margin:0;background:#10151c;color:#e9eef5;font:16px system-ui,sans-serif}main{max-width:900px;margin:auto;padding:24px}header,section{background:#18212c;border:1px solid #2d3b49;border-radius:14px;padding:20px;margin:14px 0}h1,h2{color:#f3b23c}ul{padding-left:20px;line-height:1.8}.identifier{unicode-bidi:isolate;direction:ltr}.muted{color:#a9b6c4}.status{color:#f3b23c;font-weight:700}.app-link{color:#f3b23c}</style></head><body><main><header><h1><bdi class="identifier">${escaped(i.manufacturer)} ${escaped(i.model)}</bdi></h1><p class="status">${escaped(text(locale, "saleStatus"))}: ${escaped(enumText(locale, sale.status))}</p><p><bdi class="identifier">${escaped(localizedNumber(i.year, locale))}</bdi>${i.engine ? ` · <bdi class="identifier">${escaped(i.engine)}</bdi>` : ""}</p><p>${escaped(text(locale, "mileage"))}: <bdi class="identifier">${escaped(localizedUnit(i.currentMileage, "kilometer", locale))}</bdi></p><p class="muted">${escaped(text(locale, "saleAttribution"))}</p></header>${seller}${health}${list("maintenance", sections.maintenance, ["completedAt","work","provenance"])}${list("parts", sections.parts, ["name","brand","installedAt","provenance"])}${list("history", sections.history, ["type","eventAt","provenance"])}${list("incidents", sections.damageIncidents, ["type","eventAt","provenance"])}${list("documents", sections.documents, ["type","name","mimeType","provenance"])}<footer class="muted">${escaped(text(locale, "readonlySale"))} · <a class="app-link" href="/"> ${escaped(text(locale, "open"))}</a></footer></main></body></html>`;
}

router.post("/motorcycles/:motorcycleId/sale-listings", async (req, res) => {
  const ownerId = owner(req, res); if (!ownerId) return;
  const parsed = parsedMutation(req.body);
  if (!parsed) { res.status(400).json({ error: "Valid sale listing fields and operationId are required", code: "INVALID_SALE_LISTING" }); return; }
  const requestHash = operationHash("CREATE", req.body);
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId, true);
      await resolveAccessibleMotorcycle(tx, t, ownerId, String(req.params.motorcycleId));
      const bike = (await tx.execute(sql`select id from motorcycles where id=${req.params.motorcycleId} and owner_id=${ownerId} and deleted_at is null for update`)).rows[0];
      if (!bike) throw Object.assign(new Error("Not found"), { code: "NOT_FOUND" });
      const epoch = (await tx.execute(sql`select id from motorcycle_ownerships where motorcycle_id=${bike.id} and owner_id=${ownerId} and status='CURRENT' limit 1`)).rows[0];
      if (!epoch) throw Object.assign(new Error("Not found"), { code: "NOT_FOUND" });
      const priorOp = (await tx.execute(sql`select request_hash,response from motorcycle_sale_listing_operations where owner_id=${ownerId} and operation_id=${parsed.operationId} for update`)).rows[0];
      if (priorOp) return { replay: true, response: sameOperation(priorOp, requestHash) };
      const id = randomUUID();
      const credential = `RAHAL-SALE-${randomBytes(32).toString("base64url")}`;
      const s = parsed.sections;
      const row = (await tx.execute(sql`insert into motorcycle_sale_listings (id,motorcycle_id,ownership_epoch,created_by,create_operation_id,public_credential_hash,seller_description,seller_display_name,show_seller_name,contact_enabled,contact_method,contact_value,contact_consent,maintenance,parts,expenses,documents,damage_incidents,health,ownership_history,photos,selected_document_ids,selected_photo_paths,expires_at) values (${id},${bike.id},${epoch.id},${ownerId},${parsed.operationId},${hash(credential)},${parsed.sellerDescription},${parsed.sellerDisplayName},${parsed.showSellerName},${parsed.contactEnabled},${parsed.contactMethod},${parsed.contactValue},${parsed.contactConsent},${s.maintenance},${s.parts},${s.expenses},${s.documents},${s.damageIncidents},${s.health},${s.ownershipHistory},${s.photos},${JSON.stringify(s.selectedDocumentIds)},${JSON.stringify(s.selectedPhotoPaths)},${parsed.expiresAt}) returning *`)).rows[0];
      // Keep the one-time plaintext credential out of the durable idempotency
      // receipt as well as the audit log. A retry must never recover it.
      const safeResult = response(row);
      await tx.execute(sql`insert into motorcycle_sale_listing_operations (id,listing_id,owner_id,operation_id,operation_type,request_hash,response) values (${randomUUID()},${id},${ownerId},${parsed.operationId},'CREATE',${requestHash},${JSON.stringify(safeResult)})`);
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: "SALE_LISTING_CREATED", entityType: "motorcycle_sale_listing", entityId: id, after: { status: "DRAFT", ownershipEpoch: epoch.id } });
      return { replay: false, response: { ...safeResult, credential, publicCredential: credential, credentialAvailable: true } };
    });
    res.status(result.replay ? 200 : 201).json(result.response);
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "NOT_FOUND") { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    if (error?.code === "IDEMPOTENCY_HASH_MISMATCH") { res.status(409).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, ownerId }, "Sale listing creation failed"); res.status(503).json({ error: "Sale Page unavailable", code: "SALE_LISTING_UNAVAILABLE" });
  }
});
router.post("/motorcycles/:motorcycleId/sale-listing", async (req, res) => {
  // Keep the singular resource spelling as a compatibility alias for owner
  // clients while the OpenAPI canonical path remains sale-listings.
  req.url = req.url.replace("/sale-listing", "/sale-listings");
  return (router as any).handle(req, res);
});

async function getOwn(req: Request, res: Response) {
  const ownerId = owner(req, res); if (!ownerId) return;
  try {
    const { db } = await import("@workspace/db");
    // Do not bind an untyped nullable parameter in the predicate. PostgreSQL
    // cannot infer its type for the collection endpoint and reports 42P18.
    // Splitting the two contract shapes also makes the by-id lookup explicit.
    const row = req.params.listingId
      ? (await db.execute(sql`select s.* from motorcycle_sale_listings s join motorcycle_ownerships o on o.id=s.ownership_epoch and o.motorcycle_id=s.motorcycle_id and o.owner_id=${ownerId} and o.status='CURRENT' where s.motorcycle_id=${req.params.motorcycleId} and s.created_by=${ownerId} and s.id=${req.params.listingId} order by s.created_at desc limit 1`)).rows[0]
      : (await db.execute(sql`select s.* from motorcycle_sale_listings s join motorcycle_ownerships o on o.id=s.ownership_epoch and o.motorcycle_id=s.motorcycle_id and o.owner_id=${ownerId} and o.status='CURRENT' where s.motorcycle_id=${req.params.motorcycleId} and s.created_by=${ownerId} order by s.created_at desc limit 1`)).rows[0];
    if (!row) { res.status(404).json({ error: "Sale listing not found", code: "SALE_LISTING_NOT_FOUND" }); return; }
    res.json(response(row));
  } catch (error) { req.log?.error({ error, ownerId }, "Sale listing lookup failed"); res.status(503).json({ error: "Sale Page unavailable", code: "SALE_LISTING_UNAVAILABLE" }); }
}
router.get("/motorcycles/:motorcycleId/sale-listings", getOwn);
router.get("/motorcycles/:motorcycleId/sale-listing", getOwn);
router.get("/motorcycles/:motorcycleId/sale-listings/:listingId", getOwn);
router.get("/motorcycles/:motorcycleId/sale-listing/:listingId", getOwn);

async function updateListing(req: Request, res: Response) {
  const ownerId = owner(req, res); if (!ownerId) return;
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    res.status(400).json({ error: "Valid sale listing fields and operationId are required", code: "INVALID_SALE_LISTING" }); return;
  }
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId, true);
      await resolveAccessibleMotorcycle(tx, t, ownerId, String(req.params.motorcycleId));
      const row = (await tx.execute(sql`select s.* from motorcycle_sale_listings s join motorcycle_ownerships o on o.id=s.ownership_epoch and o.owner_id=${ownerId} and o.status='CURRENT' where s.id=${req.params.listingId} and s.motorcycle_id=${req.params.motorcycleId} and s.created_by=${ownerId} for update`)).rows[0];
      if (!row) throw Object.assign(new Error("Not found"), { code: "NOT_FOUND" });
       // State is authoritative. Check it before parsing mutable seller and
       // privacy fields so a stale/closed listing consistently returns a
       // conflict rather than a misleading validation error.
       if (!["DRAFT", "ACTIVE"].includes(row.status)) throw Object.assign(new Error("Listing is no longer editable"), { code: "STATE_CONFLICT" });
      const parsed = parsedMutation(req.body, row);
      if (!parsed) throw Object.assign(new Error("Invalid listing"), { code: "INVALID" });
      const operationType = req.path.endsWith("/privacy") ? "PRIVACY" : "UPDATE";
      const requestHash = operationHash(operationType, req.body);
      const prior = (await tx.execute(sql`select request_hash,response from motorcycle_sale_listing_operations where owner_id=${ownerId} and operation_id=${parsed.operationId} for update`)).rows[0];
      if (prior) return sameOperation(prior, requestHash);
       if (row.revision !== parsed.expectedRevision) throw Object.assign(new Error("Revision is stale"), { code: "REVISION_CONFLICT" });
      const s = parsed.sections;
       const updated = (await tx.execute(sql`update motorcycle_sale_listings set seller_description=${parsed.sellerDescription},seller_display_name=${parsed.sellerDisplayName},show_seller_name=${parsed.showSellerName},contact_enabled=${parsed.contactEnabled},contact_method=${parsed.contactMethod},contact_value=${parsed.contactValue},contact_consent=${parsed.contactConsent},maintenance=${s.maintenance},parts=${s.parts},expenses=${s.expenses},documents=${s.documents},damage_incidents=${s.damageIncidents},health=${s.health},ownership_history=${s.ownershipHistory},photos=${s.photos},selected_document_ids=${JSON.stringify(s.selectedDocumentIds)},selected_photo_paths=${JSON.stringify(s.selectedPhotoPaths)},expires_at=${parsed.expiresAt},revision=revision+1,updated_at=now() where id=${row.id} and revision=${parsed.expectedRevision} returning *`)).rows[0];
       if (!updated) throw Object.assign(new Error("Revision is stale"), { code: "REVISION_CONFLICT" });
      const out = response(updated);
      await tx.execute(sql`insert into motorcycle_sale_listing_operations (id,listing_id,owner_id,operation_id,operation_type,request_hash,response) values (${randomUUID()},${row.id},${ownerId},${parsed.operationId},${operationType},${requestHash},${JSON.stringify(out)})`);
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: row.motorcycle_id, action: operationType === "PRIVACY" ? "SALE_LISTING_PRIVACY_UPDATED" : "SALE_LISTING_UPDATED", entityType: "motorcycle_sale_listing", entityId: row.id, after: { revision: updated.revision } });
      return out;
    });
    res.json(result);
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "NOT_FOUND") { res.status(404).json({ error: "Sale listing not found", code: "SALE_LISTING_NOT_FOUND" }); return; }
    if (error?.code === "IDEMPOTENCY_HASH_MISMATCH") { res.status(409).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "REVISION_CONFLICT") { res.status(409).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "STATE_CONFLICT") { res.status(409).json({ error: error.message, code: "SALE_LISTING_STATE_CONFLICT" }); return; }
    if (error?.code === "TRANSITION") { res.status(409).json({ error: error.message, code: "SALE_LISTING_STATE_CONFLICT" }); return; }
    if (error?.code === "INVALID") { res.status(400).json({ error: "Invalid listing fields", code: "INVALID_SALE_LISTING" }); return; }
    req.log?.error({ error, ownerId }, "Sale listing update failed"); res.status(503).json({ error: "Sale Page unavailable", code: "SALE_LISTING_UNAVAILABLE" });
  }
}
router.patch("/motorcycles/:motorcycleId/sale-listings/:listingId", updateListing);
router.patch("/motorcycles/:motorcycleId/sale-listing/:listingId", updateListing);
router.patch("/motorcycles/:motorcycleId/sale-listings/:listingId/privacy", updateListing);
router.patch("/motorcycles/:motorcycleId/sale-listing/:listingId/privacy", updateListing);

async function transition(req: Request, res: Response, status: "ACTIVE" | "ARCHIVED" | "SOLD") {
  const ownerId = owner(req, res); if (!ownerId) return;
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)
    || Object.keys(req.body).some((key) => !["operationId", "expectedRevision"].includes(key))) {
    res.status(400).json({ error: "operationId and expectedRevision are required", code: "INVALID_SALE_LISTING" }); return;
  }
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
  const expectedRevision = req.body?.expectedRevision;
  if (!operationId || operationId.length > 128 || !Number.isSafeInteger(expectedRevision) || expectedRevision < 1) { res.status(400).json({ error: "operationId and expectedRevision are required", code: "INVALID_SALE_LISTING" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId, true);
      await resolveAccessibleMotorcycle(tx, t, ownerId, String(req.params.motorcycleId));
      const row = (await tx.execute(sql`select s.* from motorcycle_sale_listings s join motorcycle_ownerships o on o.id=s.ownership_epoch and o.owner_id=${ownerId} and o.status='CURRENT' where s.id=${req.params.listingId} and s.motorcycle_id=${req.params.motorcycleId} and s.created_by=${ownerId} for update`)).rows[0];
      if (!row) throw Object.assign(new Error("Not found"), { code: "NOT_FOUND" });
      const type = status === "ACTIVE" ? "ACTIVATE" : status === "SOLD" ? "SOLD" : "ARCHIVE";
       const requestHash = operationHash(type, { status, operationId, expectedRevision });
      const prior = (await tx.execute(sql`select request_hash,response from motorcycle_sale_listing_operations where owner_id=${ownerId} and operation_id=${operationId} for update`)).rows[0];
      if (prior) return sameOperation(prior, requestHash);
       if (row.revision !== expectedRevision) throw Object.assign(new Error("Revision is stale"), { code: "REVISION_CONFLICT" });
      const validTransition =
        (row.status === "DRAFT" && (status === "ACTIVE" || status === "ARCHIVED")) ||
        (row.status === "ACTIVE" && (status === "SOLD" || status === "ARCHIVED")) ||
        (row.status === "SOLD" && status === "ARCHIVED");
      if (!validTransition) throw Object.assign(new Error("Invalid Sale Page state transition"), { code: "TRANSITION" });
       const updated = (await tx.execute(sql`update motorcycle_sale_listings set status=${status},contact_enabled=${status === "SOLD" ? false : row.contact_enabled},contact_method=${status === "SOLD" ? "NONE" : row.contact_method},contact_value=${status === "SOLD" ? null : row.contact_value},contact_consent=${status === "SOLD" ? false : row.contact_consent},revision=revision+1,updated_at=now() where id=${row.id} and revision=${expectedRevision} returning *`)).rows[0];
       if (!updated) throw Object.assign(new Error("Revision is stale"), { code: "REVISION_CONFLICT" });
      const out = response(updated);
      await tx.execute(sql`insert into motorcycle_sale_listing_operations (id,listing_id,owner_id,operation_id,operation_type,request_hash,response) values (${randomUUID()},${row.id},${ownerId},${operationId},${type},${requestHash},${JSON.stringify(out)})`);
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: row.motorcycle_id, action: `SALE_LISTING_${type === "ACTIVATE" ? "ACTIVATED" : type === "ARCHIVE" ? "ARCHIVED" : "MARKED_SOLD"}`, entityType: "motorcycle_sale_listing", entityId: row.id, before: { status: row.status }, after: { status } });
      return out;
    });
    res.json(result);
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "NOT_FOUND") { res.status(404).json({ error: "Sale listing not found", code: "SALE_LISTING_NOT_FOUND" }); return; }
    if (error?.code === "TRANSITION") { res.status(409).json({ error: error.message, code: "SALE_LISTING_STATE_CONFLICT" }); return; }
    if (error?.code === "IDEMPOTENCY_HASH_MISMATCH") { res.status(409).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "REVISION_CONFLICT") { res.status(409).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, ownerId }, "Sale listing transition failed"); res.status(503).json({ error: "Sale Page unavailable", code: "SALE_LISTING_UNAVAILABLE" });
  }
}
router.post("/motorcycles/:motorcycleId/sale-listings/:listingId/activate", (req, res) => { void transition(req, res, "ACTIVE"); });
router.post("/motorcycles/:motorcycleId/sale-listing/:listingId/activate", (req, res) => { void transition(req, res, "ACTIVE"); });
router.post("/motorcycles/:motorcycleId/sale-listings/:listingId/archive", (req, res) => { void transition(req, res, "ARCHIVED"); });
router.post("/motorcycles/:motorcycleId/sale-listing/:listingId/archive", (req, res) => { void transition(req, res, "ARCHIVED"); });
router.post("/motorcycles/:motorcycleId/sale-listings/:listingId/sold", (req, res) => { void transition(req, res, "SOLD"); });
router.post("/motorcycles/:motorcycleId/sale-listing/:listingId/sold", (req, res) => { void transition(req, res, "SOLD"); });

async function publicSale(req: Request, res: Response, html: boolean) {
  const locale = negotiateLocale(req);
  const styleNonce = randomBytes(16).toString("base64url");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Security-Policy", `default-src 'none'; style-src 'nonce-${styleNonce}'; img-src 'none'; base-uri 'none'; frame-ancestors 'none'`);
  res.setHeader("X-Content-Type-Options", "nosniff"); res.setHeader("X-Frame-Options", "DENY"); res.setHeader("Referrer-Policy", "no-referrer"); res.setHeader("Permissions-Policy", "camera=(), geolocation=(), microphone=()");
  if (rateLimited(req)) { res.setHeader("Retry-After", "60"); unavailable(res, html, 429, styleNonce, locale); return; }
  const credential = credentialFrom(req);
  if (!credential) { unavailable(res, html, 404, styleNonce, locale); return; }
  try {
    const { db } = await import("@workspace/db");
    const result = await db.transaction(async (tx: any) => {
      const row = (await tx.execute(sql`select s.*,m.owner_id from motorcycle_sale_listings s join motorcycles m on m.id=s.motorcycle_id and m.deleted_at is null join motorcycle_ownerships o on o.id=s.ownership_epoch and o.motorcycle_id=m.id and o.status='CURRENT' and o.owner_id=m.owner_id where s.public_credential_hash=${hash(credential)} and s.status in ('ACTIVE','SOLD') and (s.expires_at is null or s.expires_at > now()) limit 1`)).rows[0];
      if (!row) return null;
      const t = await import("@workspace/db");
      await lockGarageOwner(tx, t, String(row.owner_id));
      if (!await resolveAccessibleMotorcycle(tx, t, String(row.owner_id), String(row.motorcycle_id))) return null;
      return { row, value: await composeSale(tx, row) };
    });
     if (!result) { unavailable(res, html, 404, styleNonce, locale); return; }
    const { row, value } = result;
     if (!value) { unavailable(res, html, 404, styleNonce, locale); return; }
     if (html) { res.type("html").send(htmlPage(value, styleNonce, locale)); return; }
    res.json({ ...value, listingId: row.id, status: row.status });
  } catch (error) { req.log?.error({ error }, "Public Sale Page lookup failed"); unavailable(res, html, 404, styleNonce, locale); }
}
router.get("/sale/:credential.json", (req, res) => { void publicSale(req, res, false); });
router.get("/sale/:credential/page", (req, res) => { void publicSale(req, res, true); });
router.get("/sale/:credential", (req, res) => { void publicSale(req, res, false); });
router.get("/sale-listings/:credential.json", (req, res) => { void publicSale(req, res, false); });
router.get("/sale-listings/:credential/page", (req, res) => { void publicSale(req, res, true); });
router.get("/sale-listings/:credential", (req, res) => { void publicSale(req, res, false); });
router.get("/public/sale-listings/:credential", (req, res) => { void publicSale(req, res, false); });

export { htmlPage as renderSaleHtml };
export default router;