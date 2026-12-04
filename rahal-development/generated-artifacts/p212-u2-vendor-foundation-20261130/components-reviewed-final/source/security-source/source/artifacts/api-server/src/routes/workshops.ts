import { Router, type Request, type Response } from "express";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { recordAuditEvent } from "../lib/syncPrimitives";

const router = Router();
const PUBLIC_ID = /^RAHAL-WS-[A-F0-9]{32}$/;
const QR = /^RAHAL-WQR-[A-Za-z0-9_-]{43}$/;
const PROVENANCE = "WORKSHOP_ASSOCIATED";
const PUBLIC_RATE_LIMIT = 60;
const PUBLIC_RATE_WINDOW = 60_000;
const publicHits = new Map<string, { at: number; count: number }>();
const list = (value: unknown) => Array.isArray(value)
  ? [...new Set(value.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 160)).filter(Boolean))].slice(0, 50)
  : [];
const hashQr = (credential: string) => createHash("sha256").update(credential).digest("hex");
const publicId = () => `RAHAL-WS-${randomBytes(16).toString("hex").toUpperCase()}`;
const issueCredential = () => `RAHAL-WQR-${randomBytes(32).toString("base64url")}`;
function limited(req: Request) {
  const key = req.ip ?? req.socket.remoteAddress ?? "unknown";
  const now = Date.now();
  const prior = publicHits.get(key);
  if (!prior || now - prior.at >= PUBLIC_RATE_WINDOW) { publicHits.set(key, { at: now, count: 1 }); return false; }
  prior.count += 1;
  return prior.count > PUBLIC_RATE_LIMIT;
}

function identity(req: Request, res: Response) {
  const id = authenticatedUserId(req);
  if (!id) { res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" }); return null; }
  return id;
}
function safeProfile(row: any, maintenanceCount = 0) {
  return {
    workshopId: row.public_id, name: row.name, businessType: row.business_type ?? null,
    description: row.description ?? null, phone: row.phone ?? null, email: row.email ?? null,
    website: row.website ?? null, address: row.address ?? null, city: row.city ?? null, country: row.country ?? null,
    location: row.latitude == null || row.longitude == null ? null : { latitude: Number(row.latitude), longitude: Number(row.longitude) },
    openingInfo: row.opening_info ?? null, supportedServices: row.supported_services ?? [],
    supportedManufacturers: row.supported_manufacturers ?? [], supportedModels: row.supported_models ?? [],
    verificationStatus: row.verification_status, maintenanceCount, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}
function html(profile: any, nonce: string) {
  const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(profile.name)} · RAHAL Workshop</title><meta name="description" content="${esc(profile.name)} workshop profile"><style nonce="${nonce}">body{font-family:system-ui,sans-serif;max-width:720px;margin:3rem auto;padding:0 1rem;color:#17202a}h1{margin-bottom:.25rem}.muted{color:#64748b}.card{border:1px solid #dbe3ec;border-radius:12px;padding:1rem;margin-top:1rem}ul{padding-left:1.2rem}</style></head><body><main><h1>${esc(profile.name)}</h1><p class="muted">${esc(profile.verificationStatus)}</p><div class="card"><p>${esc(profile.description ?? "")}</p><p>${esc([profile.address, profile.city, profile.country].filter(Boolean).join(", "))}</p><p>${esc(profile.phone ?? profile.email ?? "")}</p><h2>Services</h2><ul>${(profile.supportedServices as string[]).map(esc).map((x) => `<li>${x}</li>`).join("")}</ul></div></main></body></html>`;
}
function adminIds() { return new Set((process.env.RAHAL_WORKSHOP_OPERATOR_IDS ?? "").split(",").map((x) => x.trim()).filter(Boolean)); }
async function isAdmin(db: any, workshopId: string, userId: string) {
  if (adminIds().has(userId)) return true;
  return Boolean((await db.execute(sql`select 1 from workshop_admins where workshop_id=${workshopId} and user_id=${userId} and role in ('WORKSHOP_ADMIN','WORKSHOP_OWNER') limit 1`)).rows[0]);
}
router.get("/workshops", async (req, res) => {
  const actor = identity(req, res); if (!actor) return;
  try {
    const t: any = await import("@workspace/db");
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 120) : "";
    const rows = (await t.db.execute(sql`select w.*, count(m.id)::int as maintenance_count from workshops w left join maintenance_records m on m.workshop_id=w.id where (${q}='' or w.name ilike ${`%${q}%`} or w.city ilike ${`%${q}%`}) group by w.id order by w.name asc limit 50`)).rows;
    res.json({ workshops: rows.map((row: any) => safeProfile(row, Number(row.maintenance_count))) });
  } catch (error) { req.log?.error({ error, actor }, "Workshop discovery failed"); res.status(503).json({ error: "Workshop discovery unavailable", code: "WORKSHOP_UNAVAILABLE" }); }
});

router.get("/workshops/:publicId/page", async (req, res) => {
  if (!PUBLIC_ID.test(req.params.publicId)) { res.status(404).send("Workshop unavailable"); return; }
  try {
    const t: any = await import("@workspace/db");
    const row = (await t.db.execute(sql`select w.*, count(m.id)::int as maintenance_count from workshops w left join maintenance_records m on m.workshop_id=w.id where w.public_id=${req.params.publicId} group by w.id limit 1`)).rows[0];
    if (!row) { res.status(404).send("Workshop unavailable"); return; }
    const nonce = randomBytes(16).toString("base64url");
    res.setHeader("Content-Security-Policy", `default-src 'none'; style-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'`);
    res.type("html").send(html(safeProfile(row, Number(row.maintenance_count)), nonce));
  } catch (error) { req.log?.error({ error }, "Public workshop page failed"); res.status(404).send("Workshop unavailable"); }
});
router.get("/workshops/:publicId", async (req, res) => {
  if (!PUBLIC_ID.test(req.params.publicId)) { res.status(404).json({ error: "Workshop unavailable", code: "WORKSHOP_NOT_FOUND" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const row = (await t.db.execute(sql`select w.*, count(m.id)::int as maintenance_count from workshops w left join maintenance_records m on m.workshop_id=w.id where w.public_id=${req.params.publicId} group by w.id limit 1`)).rows[0];
    if (!row) { res.status(404).json({ error: "Workshop unavailable", code: "WORKSHOP_NOT_FOUND" }); return; }
    res.json(safeProfile(row, Number(row.maintenance_count)));
  } catch (error) { req.log?.error({ error }, "Public workshop lookup failed"); res.status(404).json({ error: "Workshop unavailable", code: "WORKSHOP_NOT_FOUND" }); }
});

router.get("/workshops/qr/:credential", async (req, res) => {
  if (limited(req)) { res.setHeader("Retry-After", "60"); res.status(429).json({ error: "QR unavailable", code: "QR_UNAVAILABLE" }); return; }
  const credential = req.params.credential;
  if (!QR.test(credential)) { res.status(404).json({ error: "QR unavailable", code: "QR_NOT_FOUND" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const row = (await t.db.execute(sql`select w.public_id,w.name,w.business_type,w.description,w.phone,w.email,w.website,w.address,w.city,w.country,w.latitude,w.longitude,w.opening_info,w.supported_services,w.supported_manufacturers,w.supported_models,w.verification_status,w.created_at,w.updated_at from workshop_qr_credentials q join workshops w on w.id=q.workshop_id where q.credential_hash=${hashQr(credential)} and q.status='ACTIVE' limit 1`)).rows[0];
    if (!row) { res.status(404).json({ error: "QR unavailable", code: "QR_NOT_FOUND" }); return; }
    res.json({ workshop: safeProfile(row), associationProvenance: PROVENANCE });
  } catch (error) { req.log?.error({ error }, "Workshop QR resolution failed"); res.status(404).json({ error: "QR unavailable", code: "QR_NOT_FOUND" }); }
});

router.post("/workshops", async (req, res) => {
  const actor = identity(req, res); if (!actor) return;
  if (!adminIds().has(actor)) { res.status(403).json({ error: "Workshop operator authority required", code: "WORKSHOP_AUTHORITY_REQUIRED" }); return; }
  const body = req.body ?? {};
  if (typeof body.name !== "string" || !body.name.trim() || body.name.length > 200) { res.status(400).json({ error: "name is required", code: "INVALID_WORKSHOP" }); return; }
  try {
    const t: any = await import("@workspace/db");
    const created = await t.db.transaction(async (tx: any) => {
      const id = randomUUID(); const pub = publicId();
      const row = (await tx.execute(sql`insert into workshops (id,public_id,name,business_type,description,phone,email,website,address,city,country,latitude,longitude,opening_info,supported_services,supported_manufacturers,supported_models) values (${id},${pub},${body.name.trim()},${body.businessType ?? null},${body.description ?? null},${body.phone ?? null},${body.email ?? null},${body.website ?? null},${body.address ?? null},${body.city ?? null},${body.country ?? null},${body.latitude ?? null},${body.longitude ?? null},${JSON.stringify(body.openingInfo ?? null)},${JSON.stringify(list(body.supportedServices))},${JSON.stringify(list(body.supportedManufacturers))},${JSON.stringify(list(body.supportedModels))}) returning *`)).rows[0];
      await tx.execute(sql`insert into workshop_admins (workshop_id,user_id,role) values (${id},${actor},'WORKSHOP_OWNER') on conflict do nothing`);
      await recordAuditEvent(tx, t, { userId: actor, entityType: "workshop", entityId: id, action: "WORKSHOP_CREATED", after: { publicId: pub } });
      return safeProfile(row);
    });
    res.status(201).json(created);
  } catch (error) { req.log?.error({ error, actor }, "Workshop creation failed"); res.status(503).json({ error: "Workshop unavailable", code: "WORKSHOP_UNAVAILABLE" }); }
});

async function qrMutation(req: Request, res: Response, mode: "issue" | "rotate") {
  const actor = identity(req, res); if (!actor) return;
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      const workshop = (await tx.execute(sql`select * from workshops where public_id=${req.params.publicId} for update`)).rows[0];
      if (!workshop) throw Object.assign(new Error("not found"), { code: "WORKSHOP_NOT_FOUND" });
       // Every QR mutation takes locks in workshop-then-credential order.
       // Locking all existing credentials also serializes issue with rotate
       // and prevents a concurrent mutation from changing authorization state.
       await tx.execute(sql`select id,status from workshop_qr_credentials where workshop_id=${workshop.id} order by id for update`);
      if (!await isAdmin(tx, workshop.id, actor)) throw Object.assign(new Error("forbidden"), { code: "WORKSHOP_AUTHORITY_REQUIRED" });
      if (mode === "rotate") await tx.execute(sql`update workshop_qr_credentials set status='ROTATED',revoked_at=now() where workshop_id=${workshop.id} and status='ACTIVE'`);
      const credential = issueCredential();
      const row = (await tx.execute(sql`insert into workshop_qr_credentials (id,workshop_id,credential_hash,status,created_by) values (${randomUUID()},${workshop.id},${hashQr(credential)},'ACTIVE',${actor}) returning id,created_at`)).rows[0];
      await recordAuditEvent(tx, t, { userId: actor, entityType: "workshop_qr", entityId: row.id, action: mode === "rotate" ? "WORKSHOP_QR_ROTATED" : "WORKSHOP_QR_ISSUED", after: { workshopId: workshop.id, status: "ACTIVE" } });
      return { credential, credentialId: row.id, createdAt: row.created_at };
    });
    res.status(201).json(result);
  } catch (error: any) {
    if (error?.code === "WORKSHOP_NOT_FOUND") { res.status(404).json({ error: "Workshop not found", code: error.code }); return; }
    if (error?.code === "WORKSHOP_AUTHORITY_REQUIRED") { res.status(403).json({ error: "Workshop authority required", code: error.code }); return; }
    req.log?.error({ error, actor }, "Workshop QR mutation failed"); res.status(503).json({ error: "Workshop QR unavailable", code: "QR_UNAVAILABLE" });
  }
}
router.post("/workshops/:publicId/qr", (req, res) => { void qrMutation(req, res, "issue"); });
router.post("/workshops/:publicId/qr/rotate", (req, res) => { void qrMutation(req, res, "rotate"); });
router.delete("/workshops/:publicId/qr/:credentialId", async (req, res) => {
  const actor = identity(req, res); if (!actor) return;
  try {
    const t: any = await import("@workspace/db");
    const result = await t.db.transaction(async (tx: any) => {
      const workshop = (await tx.execute(sql`select id from workshops where public_id=${req.params.publicId} for update`)).rows[0];
      if (!workshop) throw Object.assign(new Error("not found"), { code: "QR_NOT_FOUND" });
      const row = (await tx.execute(sql`select id,workshop_id,status from workshop_qr_credentials where id=${req.params.credentialId} and workshop_id=${workshop.id} for update`)).rows[0];
      if (!row) throw Object.assign(new Error("not found"), { code: "QR_NOT_FOUND" });
      if (!await isAdmin(tx, workshop.id, actor)) throw Object.assign(new Error("forbidden"), { code: "WORKSHOP_AUTHORITY_REQUIRED" });
      if (row.status === "ACTIVE") {
        await tx.execute(sql`update workshop_qr_credentials set status='REVOKED',revoked_at=now() where id=${row.id} and status='ACTIVE'`);
        await recordAuditEvent(tx, t, { userId: actor, entityType: "workshop_qr", entityId: row.id, action: "WORKSHOP_QR_REVOKED", after: { workshopId: row.workshop_id, status: "REVOKED" } });
      }
      return { credentialId: row.id, status: "REVOKED" };
    });
    res.json(result);
   } catch (error: any) {
     if (error?.code === "QR_NOT_FOUND") { res.status(404).json({ error: "QR not found", code: error.code }); return; }
     if (error?.code === "WORKSHOP_AUTHORITY_REQUIRED") { res.status(403).json({ error: "Workshop authority required", code: error.code }); return; }
     req.log?.error({ error, actor }, "Workshop QR revoke failed"); res.status(503).json({ error: "Workshop QR unavailable", code: "QR_UNAVAILABLE" });
   }
});

export default router;