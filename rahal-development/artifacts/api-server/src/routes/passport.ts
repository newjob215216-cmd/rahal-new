import { Router, type Request, type Response } from "express";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { recordAuditEvent } from "../lib/syncPrimitives";
import { loadCurrentPersistedHealthForPassport } from "./healthIntelligence";
import { GarageLockedError, lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";
import { direction, enumText, localizedDate, localizedNumber, localizedUnit, negotiateLocale, text, type Locale } from "../lib/localization";

const router = Router();
const MAX_EVENTS = 100;
const MAX_SELECTED = 20;
const PUBLIC_RATE_LIMIT = 60;
const PUBLIC_RATE_WINDOW = 60_000;
const publicHits = new Map<string, { at: number; count: number }>();
const PROFILES = new Set(["PRIVATE", "PASSPORT_BASIC", "PASSPORT_FULL"]);
const BOOL_FIELDS = ["maintenance", "parts", "expenses", "documents", "damageIncidents", "health", "ownershipHistory", "photos"] as const;
const SETTING_FIELDS = new Set<string>(["profile", ...BOOL_FIELDS, "selectedDocumentIds", "selectedPhotoPaths"]);
type Settings = Record<typeof BOOL_FIELDS[number], boolean> & { selectedDocumentIds: string[]; selectedPhotoPaths: string[] };

function owner(req: Request, res: Response): string | null {
  const id = authenticatedUserId(req);
  if (!id) { const locale = negotiateLocale(req); res.status(401).json({ error: text(locale, "auth"), code: "AUTHENTICATION_REQUIRED" }); return null; }
  return id;
}
function tokenHash(token: string) { return createHash("sha256").update(token).digest("hex"); }
function publicShareId() { return `RPS-${randomBytes(12).toString("base64url")}`; }
const PUBLIC_SHARE_ID_PATTERN = /^RPS-[A-Za-z0-9_-]{16,32}$/;
function canonicalUrl(req: Request, permanentPublicId: string, id: string): string {
  const configured = process.env.PASSPORT_PUBLIC_BASE_URL?.trim() || process.env.PUBLIC_APP_URL?.trim();
  if (process.env.NODE_ENV === "production" && !configured) {
    throw new Error("Passport public base URL is not configured");
  }
  const base = (configured || `${req.protocol}://${req.get("host")}`).replace(/\/+$/, "");
  return `${base}/passport/${encodeURIComponent(permanentPublicId)}?share=${encodeURIComponent(id)}`;
}
function invalidPublic(res: Response, locale: Locale = "en") {
  res.status(404).json({ error: text(locale, "unavailable"), code: "PASSPORT_UNAVAILABLE" });
}
function escaped(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] as string));
}
function tokenFrom(req: Request) {
  const raw = Array.isArray(req.params.credential) ? req.params.credential[0] : req.params.credential;
  return typeof raw === "string" && /^RAHAL-PASSPORT-[A-Za-z0-9_-]{43}$/.test(raw) ? raw : null;
}
function limitedPublic(req: Request): boolean {
  const key = req.ip ?? req.socket.remoteAddress ?? "unknown";
  const now = Date.now();
  const prior = publicHits.get(key);
  if (!prior || now - prior.at >= PUBLIC_RATE_WINDOW) {
    publicHits.set(key, { at: now, count: 1 });
    return false;
  }
  prior.count += 1;
  return prior.count > PUBLIC_RATE_LIMIT;
}
function defaults(profile: string): Settings {
  const full = profile === "PASSPORT_FULL";
  const basic = profile === "PASSPORT_BASIC";
  return {
    maintenance: full || basic, parts: full, expenses: false, documents: false,
    damageIncidents: false, health: false, ownershipHistory: false, photos: false,
    selectedDocumentIds: [], selectedPhotoPaths: [],
  };
}
function parseSettings(body: any): { profile: string; settings: Settings } | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  // Passport settings are an allow-list.  Silently ignoring a misspelled
  // visibility flag can accidentally create a share with broader defaults.
  if (Object.keys(body).some((key) => !SETTING_FIELDS.has(key) && !["operationId", "expiresAt", "expiresInDays"].includes(key))) return null;
  const profile = typeof body?.profile === "string" ? body.profile : "PASSPORT_BASIC";
  if (!PROFILES.has(profile)) return null;
  // This parser is used for persisted public-share consent. Do not derive
  // visibility from the profile label; every boolean must be supplied by the
  // caller (parseCreateSettings enforces completeness).
  const settings: Settings = {
    maintenance: false, parts: false, expenses: false, documents: false,
    damageIncidents: false, health: false, ownershipHistory: false, photos: false,
    selectedDocumentIds: [], selectedPhotoPaths: [],
  };
  for (const field of BOOL_FIELDS) if (body?.[field] !== undefined) {
    if (typeof body[field] !== "boolean") return null;
    settings[field] = body[field];
  }
  for (const field of ["selectedDocumentIds", "selectedPhotoPaths"] as const) if (body?.[field] !== undefined) {
    if (!Array.isArray(body[field]) || body[field].length > MAX_SELECTED || body[field].some((x: unknown) => typeof x !== "string" || x.length < 1 || x.length > 200)) return null;
    settings[field] = [...new Set(body[field])];
  }
  return { profile, settings };
}
/** Public shares require an explicit, complete consent object. Profiles are
 * labels only and never supply omitted visibility booleans. */
function parseCreateSettings(body: any): { profile: string; settings: Settings } | null {
  if (!body || typeof body !== "object" || Array.isArray(body) || !body.sections || typeof body.sections !== "object" || Array.isArray(body.sections)) return null;
  const sections = body.sections;
  if (Object.keys(sections).some((key) => ![...BOOL_FIELDS, "selectedDocumentIds", "selectedPhotoPaths"].includes(key))) return null;
  if (BOOL_FIELDS.some((field) => typeof sections[field] !== "boolean")) return null;
  const parsed = parseSettings({ ...sections, profile: typeof body.profile === "string" ? body.profile : "PASSPORT_BASIC", operationId: body.operationId, expiresAt: body.expiresAt, expiresInDays: body.expiresInDays });
  if (!parsed || parsed.profile === "PRIVATE") return null;
  return parsed;
}
/** PATCH is intentionally a merge against the locked persisted row. */
function parsePatchSettings(body: any, row: any) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const incoming = body.sections && typeof body.sections === "object" && !Array.isArray(body.sections) ? body.sections : body;
  if (Object.keys(incoming).some((key) => ![...BOOL_FIELDS, "selectedDocumentIds", "selectedPhotoPaths", "profile"].includes(key))) return null;
  const current = publicSettings(row);
  const merged: Settings = { ...current };
  for (const field of BOOL_FIELDS) if (incoming[field] !== undefined) {
    if (typeof incoming[field] !== "boolean") return null;
    merged[field] = incoming[field];
  }
  for (const field of ["selectedDocumentIds", "selectedPhotoPaths"] as const) if (incoming[field] !== undefined) {
    if (!Array.isArray(incoming[field]) || incoming[field].length > MAX_SELECTED || incoming[field].some((x: unknown) => typeof x !== "string" || x.length < 1 || x.length > 200)) return null;
    merged[field] = [...new Set(incoming[field])];
  }
  const profile = body.profile === undefined ? String(row.profile) : body.profile;
  if (typeof profile !== "string" || !PROFILES.has(profile) || profile === "PRIVATE") return null;
  return { profile, settings: merged };
}
function parsePreviewSettings(query: any): Settings | null {
  const settings = defaults("PASSPORT_FULL");
  for (const field of BOOL_FIELDS) {
    if (query?.[field] === undefined) continue;
    const value = Array.isArray(query[field]) ? query[field][0] : query[field];
    if (value !== "true" && value !== "false") return null;
    settings[field] = value === "true";
  }
  for (const field of ["selectedDocumentIds", "selectedPhotoPaths"] as const) {
    if (query?.[field] === undefined) continue;
    const values = Array.isArray(query[field]) ? query[field] : [query[field]];
    if (values.length > MAX_SELECTED || values.some((value: unknown) => typeof value !== "string" || value.length < 1 || value.length > 200)) return null;
    settings[field] = [...new Set(values)];
  }
  return settings;
}
function publicSettings(row: any): Settings {
  return {
    maintenance: Boolean(row.maintenance), parts: Boolean(row.parts), expenses: Boolean(row.expenses),
    documents: Boolean(row.documents), damageIncidents: Boolean(row.damage_incidents), health: Boolean(row.health),
    ownershipHistory: Boolean(row.ownership_history), photos: Boolean(row.photos),
    selectedDocumentIds: Array.isArray(row.selected_document_ids) ? row.selected_document_ids.slice(0, MAX_SELECTED) : [],
    selectedPhotoPaths: Array.isArray(row.selected_photo_paths) ? row.selected_photo_paths.slice(0, MAX_SELECTED) : [],
  };
}
function canonicalSettings(settings: Settings) {
  return {
    maintenance: settings.maintenance,
    parts: settings.parts,
    expenses: settings.expenses,
    documents: settings.documents,
    damageIncidents: settings.damageIncidents,
    health: settings.health,
    ownershipHistory: settings.ownershipHistory,
    photos: settings.photos,
    selectedDocumentIds: [...settings.selectedDocumentIds].sort(),
    selectedPhotoPaths: [...settings.selectedPhotoPaths].sort(),
  };
}
type ExpiryIntent = { expiresAt: string | null; expiresInDays: number | null };
function idempotencyRequestHash(profile: string, settings: Settings, expiry: ExpiryIntent) {
  // The resolved timestamp for expiresInDays is deliberately excluded: it is
  // evaluated at request time and would make an otherwise identical retry
  // appear to be a different operation.
  return createHash("sha256").update(JSON.stringify({ profile, settings: canonicalSettings(settings), expiry })).digest("hex");
}
function idempotentSettingsMatch(row: any, profile: string, settings: Settings, expiresAt: Date | null, expiresInDays: number | null) {
  const storedExpiryIntent: ExpiryIntent = {
    expiresAt: row.expires_in_days == null && row.expires_at != null ? new Date(row.expires_at).toISOString() : null,
    expiresInDays: row.expires_in_days == null ? null : Number(row.expires_in_days),
  };
  const requestedExpiryIntent: ExpiryIntent = {
    expiresAt: expiresInDays == null ? expiresAt?.toISOString() ?? null : null,
    expiresInDays,
  };
  const storedHash = idempotencyRequestHash(row.profile, {
    maintenance: Boolean(row.maintenance),
    parts: Boolean(row.parts),
    expenses: Boolean(row.expenses),
    documents: Boolean(row.documents),
    damageIncidents: Boolean(row.damage_incidents),
    health: Boolean(row.health),
    ownershipHistory: Boolean(row.ownership_history),
    photos: Boolean(row.photos),
    selectedDocumentIds: Array.isArray(row.selected_document_ids) ? row.selected_document_ids : [],
    selectedPhotoPaths: Array.isArray(row.selected_photo_paths) ? row.selected_photo_paths : [],
  }, storedExpiryIntent);
  const requestedHash = idempotencyRequestHash(profile, settings, requestedExpiryIntent);
  return storedHash === requestedHash;
}
function safeHealth(value: any) {
  if (!value) return null;
  const { motorcycleId: _motorcycleId, ...safe } = value;
  return safe;
}

/**
 * Compose directly from Phase 7/8/9 source tables. This function intentionally
 * contains no passport records or copied history rows.
 */
async function compose(db: any, motorcycleId: string, currentOwnerId: string, settings: Settings) {
  const bike = (await db.execute(sql`select id, rahal_motorcycle_id, manufacturer, model, model_year, engine_size, current_mileage from motorcycles where id=${motorcycleId} and owner_id=${currentOwnerId} and deleted_at is null limit 1`)).rows[0];
  if (!bike) return null;
  const result: any = {
    identity: {
      publicId: bike.rahal_motorcycle_id, manufacturer: bike.manufacturer, model: bike.model,
      year: Number(bike.model_year), engine: bike.engine_size ?? null, currentMileage: Number(bike.current_mileage),
    },
    attribution: "Based on records maintained by RAHAL",
    sections: {},
  };
  if (settings.maintenance) {
    result.sections.maintenance = (await db.execute(sql`select m.completed_at, m.completed_mileage, m.provider_name, m.performed_work, m.verification, m.provenance, (m.workshop_id is not null) as has_workshop_association, w.public_id as workshop_public_id from maintenance_records m left join workshops w on w.id=m.workshop_id where m.motorcycle_id=${motorcycleId} order by m.completed_at desc, m.id desc limit ${MAX_EVENTS}`)).rows.map((r: any) => ({
      type: "MAINTENANCE", completedAt: r.completed_at, mileage: Number(r.completed_mileage), provider: r.provider_name ?? null,
      work: r.performed_work ?? "Maintenance completed", provenance: maintenanceProvenance(r),
      workshopId: r.workshop_public_id ?? null,
    }));
  }
  if (settings.parts) {
    result.sections.parts = (await db.execute(sql`select name, brand, part_number, installed_at, installed_mileage from parts where motorcycle_id=${motorcycleId} order by installed_at desc nulls last limit ${MAX_EVENTS}`)).rows.map((r: any) => ({
      name: r.name, brand: r.brand ?? null, partNumber: r.part_number ?? null, installedAt: r.installed_at,
      mileage: r.installed_mileage == null ? null : Number(r.installed_mileage), provenance: "OWNER_REPORTED",
    }));
  }
  if (settings.expenses) {
    result.sections.expenses = (await db.execute(sql`select category, amount, mileage, occurred_at from expenses where motorcycle_id=${motorcycleId} order by occurred_at desc, id desc limit ${MAX_EVENTS}`)).rows.map((r: any) => ({
      category: r.category, amount: r.amount == null ? null : Number(r.amount), mileage: r.mileage == null ? null : Number(r.mileage), occurredAt: r.occurred_at, provenance: "OWNER_REPORTED",
    }));
  }
  if (settings.damageIncidents) {
    result.sections.damageIncidents = (await db.execute(sql`select event_type, event_at, mileage, provenance from motorcycle_history_events h where motorcycle_id=${motorcycleId} and event_type in ('DAMAGE','INCIDENT') and tombstone=false and not exists (select 1 from motorcycle_history_events c where c.correction_of=h.id and c.motorcycle_id=h.motorcycle_id) order by event_at desc nulls last, created_at desc limit ${MAX_EVENTS}`)).rows.map((r: any) => ({
      type: r.event_type, eventAt: r.event_at, mileage: r.mileage == null ? null : Number(r.mileage), provenance: r.provenance,
    }));
  }
  if (settings.documents && settings.selectedDocumentIds.length) {
    result.sections.documents = (await db.execute(sql`select document_type, name, mime_type from motorcycle_documents where motorcycle_id=${motorcycleId} and id in (${sql.join(settings.selectedDocumentIds.map((id) => sql`${id}`), sql`, `)}) limit ${MAX_SELECTED}`)).rows.map((r: any) => ({
      type: r.document_type, name: r.name, mimeType: r.mime_type ?? null,
    }));
  } else if (settings.documents) result.sections.documents = [];
  // A safe public object-storage authorization mechanism is not available in
  // this phase. Never turn private object paths into public URLs.
  if (settings.photos) result.sections.photos = [];
  if (settings.ownershipHistory) {
    const ownership = (await db.execute(sql`select status, started_at, ended_at from motorcycle_ownerships where motorcycle_id=${motorcycleId} order by started_at asc limit ${MAX_EVENTS}`)).rows;
    result.sections.ownershipHistory = {
      periods: ownership.length,
      previousPeriods: ownership.filter((r: any) => r.status !== "CURRENT").length,
      currentSince: ownership.find((r: any) => r.status === "CURRENT")?.started_at ?? null,
    };
  }
  const history: any[] = [];
  // History is deliberately assembled by selected source category. A source
  // cannot make an unrelated section visible: NOTE, RIDE, and FUEL are never
  // included by this Passport composer. Maintenance/part/expense source rows
  // are represented by their dedicated section and therefore are not copied
  // into a second editable history system.
  if (settings.maintenance) history.push(...result.sections.maintenance.map((r: any) => ({ ...r, category: "maintenance" })));
  if (settings.parts) history.push(...result.sections.parts.map((r: any) => ({ ...r, category: "parts" })));
  if (settings.expenses) history.push(...result.sections.expenses.map((r: any) => ({ ...r, category: "expenses" })));
  if (settings.damageIncidents) history.push(...result.sections.damageIncidents.map((r: any) => ({ ...r, category: "damageIncidents" })));
  if (history.length) result.sections.history = history.slice(0, MAX_EVENTS);
  if (settings.health) {
    const health = safeHealth(await loadCurrentPersistedHealthForPassport(db, motorcycleId, currentOwnerId));
    if (health) result.sections.health = health;
  }
  return result;
}
function provenance(value: unknown) {
  if (value === "verified" || value === "workshop_verified") return "WORKSHOP_VERIFIED";
  if (value === "document_verified") return "DOCUMENT_VERIFIED";
  if (value === "owner_recorded") return "OWNER_REPORTED";
  if (value === "system_generated" || value === "SYSTEM_GENERATED") return "SYSTEM_GENERATED";
  if (value === "mixed_evidence" || value === "MIXED_EVIDENCE") return "MIXED_EVIDENCE";
  if (value === "UNKNOWN" || value === "unknown") return "UNKNOWN";
  return "UNKNOWN";
}
function maintenanceProvenance(row: any) {
  // The Phase 12 column defaults legacy rows to UNKNOWN. Only that
  // migration-default value may fall back to the pre-Phase 12 verification
  // field; an associated workshop must never be inferred as verified.
  if (row.provenance && row.provenance !== "UNKNOWN") return row.provenance;
  if (!row.has_workshop_association) return provenance(row.verification);
  return "UNKNOWN";
}

function htmlPage(value: any, styleNonce: string, publicId?: string, locale: Locale = "en"): string {
  const identity = value.identity ?? {};
  const sections = value.sections ?? {};
  const appHref = publicId && PUBLIC_SHARE_ID_PATTERN.test(publicId)
    ? `rahal://passport/share/${encodeURIComponent(publicId)}`
    : "rahal://";
  const list = (key: string, rows: any[], fields: string[]) => rows?.length
    ? `<section><h2>${escaped(text(locale, key))}</h2><ul>${rows.map((row) => `<li>${fields.map((field) => escaped(field.endsWith("At") ? localizedDate(row[field], locale) : field === "mileage" ? localizedNumber(row[field], locale) : enumText(locale, row[field]))).filter(Boolean).join(" · ")}</li>`).join("")}</ul></section>` : "";
  const health = sections.health ? `<section><h2>${escaped(text(locale, "health"))}</h2><p>${escaped(text(locale, "status"))}: ${escaped(enumText(locale, sections.health.overallStatus ?? text(locale, "insufficient")))}</p>${sections.health.overallScore == null ? `<p>${escaped(text(locale, "insufficient"))}</p>` : `<p>${escaped(text(locale, "score"))}: ${escaped(localizedNumber(sections.health.overallScore, locale))}</p>`}${sections.health.evidenceCoverage == null ? "" : `<p>${escaped(text(locale, "evidenceCoverage"))}: ${escaped(enumText(locale, sections.health.evidenceCoverage))}</p>`}${sections.health.confidence == null ? "" : `<p>${escaped(text(locale, "confidence"))}: ${escaped(enumText(locale, sections.health.confidence))}</p>`}</section>` : "";
  return `<!doctype html><html lang="${locale}" dir="${direction(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escaped(`${identity.manufacturer} ${identity.model}`)} · ${escaped(text(locale, "passport"))}</title><meta name="description" content="${escaped(text(locale, "passport"))}"><style nonce="${escaped(styleNonce)}">body{margin:0;background:#10151c;color:#e9eef5;font:16px system-ui,sans-serif}main{max-width:900px;margin:auto;padding:24px}header,section{background:#18212c;border:1px solid #2d3b49;border-radius:14px;padding:20px;margin:14px 0}h1{margin:0 0 8px;color:#f3b23c}h2{color:#f3b23c;font-size:1.15rem}ul{padding-left:20px;line-height:1.8}.identifier{unicode-bidi:isolate;direction:ltr}.attribution{color:#a9b6c4;font-size:.9rem}.app-link{color:#f3b23c}</style></head><body><main><header><h1><bdi class="identifier">${escaped(identity.manufacturer)} ${escaped(identity.model)}</bdi></h1><p><bdi class="identifier">${escaped(localizedNumber(identity.year, locale))}</bdi>${identity.engine ? ` · <bdi class="identifier">${escaped(identity.engine)}</bdi>` : ""} · <bdi class="identifier">${escaped(localizedUnit(identity.currentMileage, "kilometer", locale))}</bdi></p><p class="attribution">${escaped(text(locale, "attribution"))}</p></header>${list("maintenance", sections.maintenance, ["completedAt","work","provenance"])}${list("parts", sections.parts, ["name","brand","installedAt","provenance"])}${list("history", sections.history, ["type","eventAt","provenance"])}${list("incidents", sections.damageIncidents, ["type","eventAt","provenance"])}${list("documents", sections.documents, ["type","name","mimeType"])}${health}<footer class="attribution">${escaped(text(locale, "readonlyPassport"))} · <a class="app-link" href="${escaped(appHref)}">${escaped(text(locale, "open"))}</a></footer></main></body></html>`;
}

router.get("/motorcycles/:motorcycleId/passport/preview", async (req, res): Promise<void> => {
  const ownerId = owner(req, res); if (!ownerId) return;
  const selected = parsePreviewSettings(req.query);
  if (!selected) { res.status(400).json({ error: "Invalid passport preview settings", code: "INVALID_PASSPORT_SETTINGS" }); return; }
  try {
    const { db } = await import("@workspace/db");
    const value = await db.transaction(async (tx: any) => {
      const t = await import("@workspace/db");
      await lockGarageOwner(tx, t, ownerId, true);
      if (!await resolveAccessibleMotorcycle(tx, t, ownerId, req.params.motorcycleId as string)) return null;
      return compose(tx, req.params.motorcycleId as string, ownerId, selected);
    });
    if (!value) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    res.json(value);
  } catch (error) { if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; } req.log?.error({ error, ownerId }, "Passport preview failed"); res.status(503).json({ error: "Passport unavailable", code: "PASSPORT_UNAVAILABLE" }); }
});

router.post("/motorcycles/:motorcycleId/passport/shares", async (req, res): Promise<void> => {
  const ownerId = owner(req, res); if (!ownerId) return;
  const operationId = typeof req.body?.operationId === "string" ? req.body.operationId.trim() : "";
  const parsed = parseCreateSettings(req.body);
  if (!operationId || operationId.length > 128 || !parsed) { res.status(400).json({ error: "operationId and valid passport settings are required", code: "INVALID_PASSPORT_SETTINGS" }); return; }
  if (req.body?.expiresAt != null && req.body?.expiresInDays != null) {
    res.status(400).json({ error: "Specify only one expiry", code: "INVALID_PASSPORT_EXPIRY" });
    return;
  }
  let expiresAt: Date | null = null;
  let expiresInDays: number | null = null;
  if (req.body?.expiresAt != null) {
    if (typeof req.body.expiresAt !== "string") { res.status(400).json({ error: "expiresAt must be a future ISO date", code: "INVALID_PASSPORT_EXPIRY" }); return; }
    expiresAt = new Date(req.body.expiresAt);
    if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) { res.status(400).json({ error: "expiresAt must be a future ISO date", code: "INVALID_PASSPORT_EXPIRY" }); return; }
  }
  if (req.body?.expiresInDays != null) {
    const days = Number(req.body.expiresInDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) { res.status(400).json({ error: "expiresInDays must be between 1 and 365", code: "INVALID_PASSPORT_EXPIRY" }); return; }
    expiresInDays = days;
    expiresAt = new Date(Date.now() + days * 86400000);
  }
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId, true);
      await resolveAccessibleMotorcycle(tx, t, ownerId, String(req.params.motorcycleId));
      await import("../lib/accountDeletionState").then(m => m.assertDeletionWriteAllowed(tx, ownerId));
      const bike = (await tx.execute(sql`select id, rahal_motorcycle_id from motorcycles where id=${req.params.motorcycleId} and owner_id=${ownerId} and deleted_at is null for update`)).rows[0];
      if (!bike) throw Object.assign(new Error("Not found"), { code: "NOT_FOUND" });
      const epoch = (await tx.execute(sql`select id from motorcycle_ownerships where motorcycle_id=${bike.id} and owner_id=${ownerId} and status='CURRENT' limit 1`)).rows[0];
      if (!epoch) throw Object.assign(new Error("Not found"), { code: "NOT_FOUND" });
       const prior = (await tx.execute(sql`select id, public_share_id, profile, maintenance, parts, expenses, documents, damage_incidents, health, ownership_history, photos, selected_document_ids, selected_photo_paths, expires_at, expires_in_days, revoked_at, created_at from motorcycle_passport_shares where created_by=${ownerId} and motorcycle_id=${bike.id} and operation_id=${operationId} limit 1`)).rows[0];
      if (prior) {
         if (!idempotentSettingsMatch(prior, parsed.profile, parsed.settings, expiresAt, expiresInDays)) throw Object.assign(new Error("Operation ID was already used with different settings"), { code: "IDEMPOTENCY_HASH_MISMATCH" });
         return { replay: true, response: { shareId: prior.id, publicShareId: prior.public_share_id, canonicalUrl: canonicalUrl(req, String(bike.rahal_motorcycle_id), prior.public_share_id), profile: prior.profile, expiresAt: prior.expires_at, revokedAt: prior.revoked_at, createdAt: prior.created_at, tokenAvailable: false } };
      }
      const id = randomUUID();
      const s = parsed.settings;
      let token = "";
      let row: any;
      for (let attempt = 0; attempt < 5 && !row; attempt += 1) {
        token = `RAHAL-PASSPORT-${randomBytes(32).toString("base64url")}`;
        const publicId = publicShareId();
        row = (await tx.execute(sql`insert into motorcycle_passport_shares (id,motorcycle_id,ownership_epoch,created_by,operation_id,public_share_id,token_hash,profile,maintenance,parts,expenses,documents,damage_incidents,health,ownership_history,photos,selected_document_ids,selected_photo_paths,expires_at,expires_in_days) values (${id},${bike.id},${epoch.id},${ownerId},${operationId},${publicId},${tokenHash(token)},${parsed.profile},${s.maintenance},${s.parts},${s.expenses},${s.documents},${s.damageIncidents},${s.health},${s.ownershipHistory},${s.photos},${JSON.stringify(s.selectedDocumentIds)},${JSON.stringify(s.selectedPhotoPaths)},${expiresAt},${expiresInDays}) on conflict do nothing returning id,public_share_id,profile,expires_at,revoked_at,created_at`)).rows[0];
      }
      if (!row) throw Object.assign(new Error("Unable to allocate Passport share identifier"), { code: "PASSPORT_ID_COLLISION" });
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: bike.id, action: "PASSPORT_SHARE_CREATED", entityType: "motorcycle_passport_share", entityId: id, after: { profile: parsed.profile, expiresAt, ownershipEpoch: epoch.id } });
       return { replay: false, token, response: { shareId: row.id, publicShareId: row.public_share_id, canonicalUrl: canonicalUrl(req, String(bike.rahal_motorcycle_id), row.public_share_id), profile: row.profile, expiresAt: row.expires_at, revokedAt: row.revoked_at, createdAt: row.created_at, token, tokenAvailable: true } };
    });
    res.status(result.replay ? 200 : 201).json(result.response);
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "NOT_FOUND") { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
    if (error?.code === "IDEMPOTENCY_HASH_MISMATCH") { res.status(409).json({ error: error.message, code: error.code }); return; }
    // A concurrent retry can win the operation unique index after the first
    // transaction commits. Resolve that race as the same safe replay response.
    if (error?.code === "23505") {
      try {
        const { db } = await import("@workspace/db");
          const prior = (await db.execute(sql`select id,public_share_id,profile,maintenance,parts,expenses,documents,damage_incidents,health,ownership_history,photos,selected_document_ids,selected_photo_paths,expires_at,expires_in_days,revoked_at,created_at from motorcycle_passport_shares where created_by=${ownerId} and motorcycle_id=${req.params.motorcycleId} and operation_id=${operationId} limit 1`)).rows[0];
        if (prior) {
           if (!idempotentSettingsMatch(prior, parsed.profile, parsed.settings, expiresAt, expiresInDays)) { res.status(409).json({ error: "Operation ID was already used with different settings", code: "IDEMPOTENCY_HASH_MISMATCH" }); return; }
           const bike = (await db.execute(sql`select rahal_motorcycle_id from motorcycles where id=${req.params.motorcycleId} and owner_id=${ownerId} and deleted_at is null limit 1`)).rows[0];
           if (!bike) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
           res.status(200).json({ shareId: prior.id, publicShareId: prior.public_share_id, canonicalUrl: canonicalUrl(req, String(bike.rahal_motorcycle_id), String(prior.public_share_id)), profile: prior.profile, expiresAt: prior.expires_at, revokedAt: prior.revoked_at, createdAt: prior.created_at, tokenAvailable: false }); return;
        }
      } catch { /* fall through to the uniform service error */ }
    }
    req.log?.error({ error, ownerId }, "Passport share creation failed"); res.status(503).json({ error: "Passport unavailable", code: "PASSPORT_UNAVAILABLE" });
  }
});

router.get("/motorcycles/:motorcycleId/passport/shares", async (req, res): Promise<void> => {
  const ownerId = owner(req, res); if (!ownerId) return;
  try {
    const { db } = await import("@workspace/db");
    const rows = await db.transaction(async (tx: any) => {
      const t = await import("@workspace/db");
      await lockGarageOwner(tx, t, ownerId, true);
      if (!await resolveAccessibleMotorcycle(tx, t, ownerId, String(req.params.motorcycleId))) return null;
        return (await tx.execute(sql`select s.id,s.public_share_id,s.profile,s.maintenance,s.parts,s.expenses,s.documents,s.damage_incidents,s.health,s.ownership_history,s.photos,s.selected_document_ids,s.selected_photo_paths,s.expires_at,s.revoked_at,s.created_at,m.rahal_motorcycle_id from motorcycle_passport_shares s join motorcycles m on m.id=s.motorcycle_id and m.deleted_at is null join motorcycle_ownerships o on o.id=s.ownership_epoch and o.status='CURRENT' where s.motorcycle_id=${req.params.motorcycleId} and s.created_by=${ownerId} and o.owner_id=${ownerId} order by s.created_at desc limit 100`)).rows;
    });
    if (!rows) { res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
      res.json(rows.map((row: any) => ({ shareId: row.id, publicShareId: row.public_share_id, canonicalUrl: canonicalUrl(req, String(row.rahal_motorcycle_id), row.public_share_id), profile: row.profile, settings: publicSettings(row), expiresAt: row.expires_at, revokedAt: row.revoked_at, status: row.revoked_at ? "REVOKED" : row.expires_at && new Date(row.expires_at) <= new Date() ? "EXPIRED" : "ACTIVE", createdAt: row.created_at, tokenAvailable: false })));
  } catch (error) { if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; } req.log?.error({ error, ownerId }, "Passport shares list failed"); res.status(503).json({ error: "Passport unavailable", code: "PASSPORT_UNAVAILABLE" }); }
});

async function updateShare(req: Request, res: Response) {
  const ownerId = owner(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    const updated = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId, true);
      await resolveAccessibleMotorcycle(tx, t, ownerId, String(req.params.motorcycleId));
       const row = (await tx.execute(sql`select s.*,m.rahal_motorcycle_id from motorcycle_passport_shares s join motorcycles m on m.id=s.motorcycle_id and m.deleted_at is null join motorcycle_ownerships o on o.id=s.ownership_epoch and o.status='CURRENT' and o.owner_id=${ownerId} where s.id=${req.params.shareId} and s.motorcycle_id=${req.params.motorcycleId} and s.created_by=${ownerId} for update`)).rows[0];
      if (!row) throw Object.assign(new Error("Not found"), { code: "NOT_FOUND" });
      const parsed = parsePatchSettings(req.body, row);
      if (!parsed) throw Object.assign(new Error("Valid non-private passport settings are required"), { code: "INVALID_PASSPORT_SETTINGS" });
      const s = parsed.settings;
       const next = (await tx.execute(sql`update motorcycle_passport_shares set profile=${parsed.profile},maintenance=${s.maintenance},parts=${s.parts},expenses=${s.expenses},documents=${s.documents},damage_incidents=${s.damageIncidents},health=${s.health},ownership_history=${s.ownershipHistory},photos=${s.photos},selected_document_ids=${JSON.stringify(s.selectedDocumentIds)},selected_photo_paths=${JSON.stringify(s.selectedPhotoPaths)},updated_at=now() where id=${row.id} returning id,public_share_id,profile,expires_at,revoked_at,created_at`)).rows[0];
      await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: row.motorcycle_id, action: "PASSPORT_SHARE_UPDATED", entityType: "motorcycle_passport_share", entityId: row.id, after: { profile: parsed.profile } });
       return { ...next, rahal_motorcycle_id: row.rahal_motorcycle_id };
    });
      res.json({ shareId: updated.id, publicShareId: updated.public_share_id, canonicalUrl: canonicalUrl(req, String(updated.rahal_motorcycle_id), updated.public_share_id), profile: updated.profile, expiresAt: updated.expires_at, revokedAt: updated.revoked_at, createdAt: updated.created_at, tokenAvailable: false });
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "NOT_FOUND") { res.status(404).json({ error: "Not found", code: "PASSPORT_SHARE_NOT_FOUND" }); return; }
    if (error?.code === "INVALID_PASSPORT_SETTINGS") { res.status(400).json({ error: error.message, code: error.code }); return; }
    req.log?.error({ error, ownerId }, "Passport share update failed"); res.status(503).json({ error: "Passport unavailable", code: "PASSPORT_UNAVAILABLE" });
  }
}
router.patch("/motorcycles/:motorcycleId/passport/shares/:shareId", (req, res) => { void updateShare(req, res); });
router.delete("/motorcycles/:motorcycleId/passport/shares/:shareId", async (req, res): Promise<void> => {
  const ownerId = owner(req, res); if (!ownerId) return;
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      await lockGarageOwner(tx, t, ownerId, true);
      await resolveAccessibleMotorcycle(tx, t, ownerId, String(req.params.motorcycleId));
      const row = (await tx.execute(sql`select s.id,s.motorcycle_id,s.revoked_at from motorcycle_passport_shares s join motorcycle_ownerships o on o.id=s.ownership_epoch and o.status='CURRENT' and o.owner_id=${ownerId} where s.id=${req.params.shareId} and s.motorcycle_id=${req.params.motorcycleId} and s.created_by=${ownerId} for update`)).rows[0];
      if (!row) throw Object.assign(new Error("Not found"), { code: "NOT_FOUND" });
      if (!row.revoked_at) {
        await tx.execute(sql`update motorcycle_passport_shares set revoked_at=now(),updated_at=now() where id=${row.id}`);
        await recordAuditEvent(tx, t, { userId: ownerId, motorcycleId: row.motorcycle_id, action: "PASSPORT_SHARE_REVOKED", entityType: "motorcycle_passport_share", entityId: row.id, before: { revokedAt: null }, after: { revoked: true } });
      }
      return { shareId: row.id, status: "REVOKED" };
    });
    res.json(result);
  } catch (error: any) {
    if (error instanceof GarageLockedError) { res.status(423).json({ error: error.message, code: error.code }); return; }
    if (error?.code === "NOT_FOUND") { res.status(404).json({ error: "Not found", code: "PASSPORT_SHARE_NOT_FOUND" }); return; }
    req.log?.error({ error, ownerId }, "Passport share revocation failed"); res.status(503).json({ error: "Passport unavailable", code: "PASSPORT_UNAVAILABLE" });
  }
});

function unavailablePublic(res: Response, html: boolean, styleNonce: string, locale: Locale = "en") {
  if (!html) {
    invalidPublic(res, locale);
    return;
  }
  res.status(404).type("html").send(`<!doctype html><html lang="${locale}" dir="${direction(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escaped(text(locale, "unavailable"))}</title><style nonce="${styleNonce}">body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f7fa;color:#172033;font-family:system-ui,sans-serif}.card{max-width:32rem;margin:1.5rem;padding:2rem;border:1px solid #d9e0ea;border-radius:1rem;background:#fff;text-align:center}h1{margin:0 0 .75rem;font-size:1.5rem}p{margin:0;color:#5c667a}</style></head><body><main class="card"><h1>${escaped(text(locale, "unavailable"))}</h1><p>${escaped(text(locale, "unavailableDetail"))}</p></main></body></html>`);
}

function rateLimitedPublic(res: Response, html: boolean, styleNonce: string, locale: Locale = "en") {
  res.setHeader("Retry-After", "60");
  if (!html) {
    res.status(429).json({ error: text(locale, "tooMany"), code: "PASSPORT_RATE_LIMITED" });
    return;
  }
  res.status(429).type("html").send(`<!doctype html><html lang="${locale}" dir="${direction(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escaped(text(locale, "tooMany"))}</title><style nonce="${styleNonce}">body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f7fa;color:#172033;font-family:system-ui,sans-serif}.card{max-width:32rem;margin:1.5rem;padding:2rem;border:1px solid #d9e0ea;border-radius:1rem;background:#fff;text-align:center}h1{margin:0 0 .75rem;font-size:1.5rem}p{margin:0;color:#5c667a}</style></head><body><main class="card"><h1>${escaped(text(locale, "tooMany"))}</h1><p>${escaped(text(locale, "wait"))}</p></main></body></html>`);
}

async function publicPassport(req: Request, res: Response, html: boolean, byPublicId = false) {
  const locale = negotiateLocale(req);
  const styleNonce = randomBytes(16).toString("base64url");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Security-Policy", `default-src 'none'; style-src 'nonce-${styleNonce}'; img-src 'none'; base-uri 'none'; frame-ancestors 'none'`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), geolocation=(), microphone=()");
   if (limitedPublic(req)) { rateLimitedPublic(res, html, styleNonce, locale); return; }
   const token = byPublicId ? null : tokenFrom(req);
    const publicId = byPublicId
     ? String(Array.isArray(req.params.publicShareId) ? req.params.publicShareId[0] : req.params.publicShareId).replace(/\.json$/, "")
     : null;
     if ((!token && !publicId) || (publicId && !PUBLIC_SHARE_ID_PATTERN.test(publicId))) { unavailablePublic(res, html, styleNonce, locale); return; }
  try {
    const { db } = await import("@workspace/db");
    const result = await db.transaction(async (tx: any) => {
       const share = (await tx.execute(sql`select s.*,m.owner_id from motorcycle_passport_shares s join motorcycles m on m.id=s.motorcycle_id and m.deleted_at is null join motorcycle_ownerships o on o.id=s.ownership_epoch and o.motorcycle_id=m.id and o.status='CURRENT' and o.owner_id=m.owner_id where ${byPublicId ? sql`s.public_share_id=${publicId}` : sql`s.token_hash=${tokenHash(token!)}`} and s.revoked_at is null and (s.expires_at is null or s.expires_at > now()) limit 1`)).rows[0];
      if (!share) return null;
      await lockGarageOwner(tx, await import("@workspace/db"), String(share.owner_id));
      if (!await resolveAccessibleMotorcycle(tx, await import("@workspace/db"), String(share.owner_id), String(share.motorcycle_id))) return null;
      const value = await compose(tx, String(share.motorcycle_id), String(share.owner_id), publicSettings(share));
      return { share, value };
    });
     if (!result) { unavailablePublic(res, html, styleNonce, locale); return; }
    const { share, value } = result;
     if (!value) { unavailablePublic(res, html, styleNonce, locale); return; }
     if (html) { res.type("html").send(htmlPage(value, styleNonce, share.public_share_id, locale)); return; }
     res.json({ ...value, profile: share.profile, expiresAt: share.expires_at, publicShareId: share.public_share_id, canonicalUrl: canonicalUrl(req, String(value.identity.publicId), share.public_share_id) });
   } catch (error) { req.log?.error({ error }, "Public passport lookup failed"); unavailablePublic(res, html, styleNonce, locale); }
}
router.get("/passport/:credential.json", (req, res) => { void publicPassport(req, res, false); });
router.get("/passport/:credential/page", (req, res) => { void publicPassport(req, res, true); });
router.get("/passport/:credential", (req, res) => { void publicPassport(req, res, false); });
router.get("/public/passports/:credential", (req, res) => { void publicPassport(req, res, false); });
router.get("/public/passport/:credential", (req, res) => { void publicPassport(req, res, false); });
router.get("/passport/s/:publicShareId.json", (req, res) => { void publicPassport(req, res, false, true); });
router.get("/passport/s/:publicShareId/page", (req, res) => { void publicPassport(req, res, true, true); });
router.get("/passport/s/:publicShareId", (req, res) => { void publicPassport(req, res, true, true); });

export { compose as composePassport };
export { htmlPage as renderPassportHtml };
export default router;