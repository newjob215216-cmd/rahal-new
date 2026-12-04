import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const router = Router();
const point = (v: any) => v == null ? null : { latitude: Number(v.latitude), longitude: Number(v.longitude) };
function road(r: any) {
  return { id: String(r.id), nameEn: r.name_en, nameAr: r.name_ar, nameTr: r.name_tr, region: r.region, city: r.city,
    governorate: r.governorate, category: r.category, difficulty: r.difficulty, roadType: r.road_type,
    motorcycleAccess: r.motorcycle_access, startPoint: point(r.start_point), endPoint: point(r.end_point),
    routeGeometry: r.route_geometry, routeLengthMeters: r.route_length_meters == null ? null : Number(r.route_length_meters),
    estimatedRideTimeSeconds: r.estimated_ride_time_seconds, safetyNotes: r.safety_notes, legalRestrictions: r.legal_restrictions,
    sourceUrls: r.source_urls, sourceType: r.source_type, evidenceLevel: r.evidence_level,
    verificationStatus: r.verification_status, verifiedAt: r.verified_at, verificationNotes: r.verification_notes,
    isPublished: r.is_published, createdAt: r.created_at, updatedAt: r.updated_at };
}
// Deliberately separate from the admin representation.  Research provenance,
// source URLs, review notes, and publication bookkeeping are never rider data.
function publicRoad(r: any) {
  return { id: String(r.id), nameEn: r.name_en, nameAr: r.name_ar, nameTr: r.name_tr, region: r.region,
    city: r.city, governorate: r.governorate, category: r.category, difficulty: r.difficulty,
    roadType: r.road_type, motorcycleAccess: true, startPoint: point(r.start_point), endPoint: point(r.end_point),
    routeGeometry: r.route_geometry, routeLengthMeters: r.route_length_meters == null ? null : Number(r.route_length_meters),
    estimatedRideTimeSeconds: r.estimated_ride_time_seconds, safetyNotes: r.safety_notes, legalRestrictions: r.legal_restrictions,
    isPublished: true, verificationStatus: "PUBLISHED" };
}
function canonicalPublicRoad(r: any): boolean {
  const c = r.route_geometry?.type === "LineString" ? r.route_geometry.coordinates : null;
  if (!Array.isArray(c) || c.length < 2 || c.some((p: any) => !Array.isArray(p) || p.length !== 2 ||
    !Number.isFinite(Number(p[0])) || !Number.isFinite(Number(p[1])) ||
    Number(p[0]) < -180 || Number(p[0]) > 180 || Number(p[1]) < -90 || Number(p[1]) > 90)) return false;
  const start = point(r.start_point), end = point(r.end_point);
  if (!start || !end || !(Number(r.route_length_meters) > 0) || !(Number(r.estimated_ride_time_seconds) > 0)) return false;
  const near = (p: any, q: number[]) => Math.abs(p.longitude - q[0]) < .01 && Math.abs(p.latitude - q[1]) < .01;
  if (!near(start, c[0]) || !near(end, c[c.length - 1])) return false;
  return new Set(c.map((p: number[]) => JSON.stringify(p))).size >= 2;
}
const publicPredicate = sql`is_published = true and verification_status = 'PUBLISHED' and motorcycle_access = true
  and route_geometry is not null and route_geometry->>'type' = 'LineString'
  and jsonb_array_length(case when jsonb_typeof(route_geometry->'coordinates') = 'array'
    then route_geometry->'coordinates' else '[]'::jsonb end) >= 2`;
function bounded(v: unknown, max = 120) { return v === undefined ? undefined : typeof v === "string" && v.length <= max ? v : null; }
function intersectsBox(coordinates: unknown, box: number[]): boolean {
  if (!Array.isArray(coordinates)) return false;
  const [west, south, east, north] = box;
  const inside = (p: number[]) => p[0] >= west && p[0] <= east && p[1] >= south && p[1] <= north;
  for (let i = 1; i < coordinates.length; i++) {
    const a = coordinates[i - 1] as number[];
    const b = coordinates[i] as number[];
    if (!Array.isArray(a) || !Array.isArray(b)) continue;
    if (inside(a) || inside(b)) return true;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    let enter = 0, leave = 1;
    const edges = [[-dx, a[0] - west], [dx, east - a[0]], [-dy, a[1] - south], [dy, north - a[1]]];
    let valid = true;
    for (const [p, q] of edges) {
      if (p === 0) { if (q < 0) valid = false; continue; }
      const t = q / p;
      if (p < 0) enter = Math.max(enter, t);
      else leave = Math.min(leave, t);
    }
    if (valid && enter <= leave) return true;
  }
  return false;
}

router.get("/golden-roads/regions", async (_req, res) => {
  try {
    const rows = (await db.execute(sql`select r.code,r.name_en,r.name_ar,r.name_tr from golden_road_regions r order by r.code`)).rows;
    const roads = (await db.execute(sql`select region,start_point,end_point,route_geometry,route_length_meters,estimated_ride_time_seconds
      from golden_roads where ${publicPredicate}`)).rows;
    const covered = new Set(roads.filter(canonicalPublicRoad).map((r: any) => r.region));
    res.json({ regions: rows.map((r: any) => ({ code: r.code, nameEn: r.name_en, nameAr: r.name_ar, nameTr: r.name_tr,
      coverageStatus: covered.has(r.code) ? "HAS_VERIFIED_GOLDEN_ROAD" : "NO_VERIFIED_GOLDEN_ROAD" })) });
  } catch { res.status(503).json({ error: "Golden road regions unavailable", code: "GOLDEN_ROADS_UNAVAILABLE" }); }
});
router.get("/golden-roads", async (req: Request, res: Response) => {
  try {
    const region = bounded(req.query.region), city = bounded(req.query.city), governorate = bounded(req.query.governorate);
    if (region === null || city === null || governorate === null) { res.status(400).json({ error: "Invalid filter", code: "INVALID_QUERY" }); return; }
    const conditions: any[] = [publicPredicate];
    if (region) conditions.push(sql`region = ${region}`);
    if (city) conditions.push(sql`city = ${city}`);
    if (governorate) conditions.push(sql`governorate = ${governorate}`);
    if (req.query.bbox !== undefined) {
      if (typeof req.query.bbox !== "string") { res.status(400).json({ error: "Invalid bbox", code: "INVALID_QUERY" }); return; }
      const n = req.query.bbox.split(",").map(Number);
      if (n.length !== 4 || n.some((x) => !Number.isFinite(x)) || n[0] >= n[2] || n[1] >= n[3] || n[0] < -180 || n[2] > 180 || n[1] < -90 || n[3] > 90) { res.status(400).json({ error: "Invalid bbox", code: "INVALID_QUERY" }); return; }
      conditions.push(sql`route_geometry is not null and route_geometry @> ${JSON.stringify({ type: "LineString" })}::jsonb`);
      // Geometry filtering is performed in application below; bbox is bounded and never broadens publication visibility.
    }
    const rows = (await db.execute(sql`select * from golden_roads where ${sql.join(conditions, sql` and `)} order by name_en,id limit 500`)).rows;
    const bbox = typeof req.query.bbox === "string" ? req.query.bbox.split(",").map(Number) : null;
    const filtered = bbox ? rows.filter((r: any) => intersectsBox(r.route_geometry?.coordinates, bbox)) : rows;
    res.json({ roads: filtered.filter(canonicalPublicRoad).map(publicRoad) });
  } catch { res.status(503).json({ error: "Golden roads unavailable", code: "GOLDEN_ROADS_UNAVAILABLE" }); }
});
export default router;