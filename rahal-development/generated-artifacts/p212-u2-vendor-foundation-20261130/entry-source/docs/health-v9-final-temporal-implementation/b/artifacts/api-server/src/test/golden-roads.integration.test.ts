import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { createPhase1Database } from "./phase1Harness";

type Result = { status: number; body: any };

describe("Golden Roads real API integration", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (method: string, path: string, user?: string, body?: unknown) => Promise<Result>;
  const admin = "golden-roads-test-admin";
  const member = "golden-roads-test-member";

  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { pool } = await import("@workspace/db");
    await pool.query(
      "insert into rahal_users (id,email) values ($1,$2),($3,$4) on conflict (id) do nothing",
      [admin, `${admin}@example.test`, member, `${member}@example.test`],
    );
    await pool.query("insert into admin_principals (user_id) values ($1) on conflict do nothing", [admin]);
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, user = member, body) => {
      const headers: Record<string, string> = user ? fixture.auth(user) : {};
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    };
  });

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  const geometry = {
    type: "LineString",
    coordinates: [[35.20, 31.70], [35.22, 31.73], [35.27, 31.75]],
  };
  const base = (id: string, city = "Golden Test City") => ({
    id, nameEn: `Golden Test Road ${id}`, nameAr: "طريق اختبار", nameTr: "Test yolu",
    region: "01", city, governorate: "Test Governorate", category: "SCENIC",
    difficulty: "MODERATE", roadType: "PAVED", motorcycleAccess: true,
    startPoint: { longitude: 35.20, latitude: 31.70 },
    endPoint: { longitude: 35.27, latitude: 31.75 }, routeGeometry: geometry,
    routeLengthMeters: 9000, estimatedRideTimeSeconds: 900,
    safetyNotes: "Test-only fixture", legalRestrictions: "",
    sourceUrls: ["https://example.test/golden-source"],
    sourceType: "OFFICIAL", evidenceLevel: "HIGH", verificationStatus: "DRAFT",
    geometryEvidenceUrl: "https://example.test/golden-geometry",
    motorcycleAccessProofUrls: ["https://example.test/motorcycle-access"],
    provenance: [{ source: "test-only", retrievedAt: "2025-01-01" }],
    verificationNotes: "Independent test review", isPublished: false,
  });

  it("exposes all 13 regions and keeps the three research candidates non-public", async () => {
    const regions = await call("GET", "/golden-roads/regions", "");
    expect(regions.status, JSON.stringify(regions.body)).toBe(200);
    expect(regions.body.regions).toHaveLength(13);
    expect(new Set(regions.body.regions.map((r: any) => r.code)).size).toBe(13);

    const publicRoads = await call("GET", "/golden-roads", "");
    expect(publicRoads.status).toBe(200);
    expect(publicRoads.body.roads).toEqual([]);
    for (const filter of ["?region=02", "?city=Riyadh", "?bbox=36,18,44,23"]) {
      const filtered = await call("GET", `/golden-roads${filter}`, "");
      expect(filtered.status).toBe(200);
      expect(filtered.body.roads).toEqual([]);
    }
    expect(regions.body.regions.every((r: any) => r.coverageStatus === "NO_VERIFIED_GOLDEN_ROAD")).toBe(true);
    const adminRoads = await call("GET", "/admin/golden-roads", admin);
    expect(adminRoads.status, JSON.stringify(adminRoads.body)).toBe(200);
    expect(adminRoads.body.roads).toHaveLength(3);
    expect(adminRoads.body.roads.every((r: any) => r.verificationStatus === "NEEDS_REVIEW" && !r.isPublished)).toBe(true);
  });

  it("allows admin reads and draft creation, but denies non-admin administration", async () => {
    const denied = await call("GET", "/admin/golden-roads", member);
    expect(denied.status).toBeGreaterThanOrEqual(401);
    expect(denied.status).toBeLessThan(500);
    const created = await call("POST", "/admin/golden-roads", admin, base("golden-test-draft"));
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body).toMatchObject({ id: "golden-test-draft", isPublished: false, verificationStatus: "DRAFT" });
    const publicRoads = await call("GET", "/golden-roads?region=01", "");
    expect(publicRoads.body.roads).toEqual([]);
    const review = await call("PATCH", "/admin/golden-roads/golden-test-draft", admin, { action: "review" });
    expect(review.status).toBe(200);
    expect((await call("GET", "/golden-roads?city=Golden%20Test%20City", "")).body.roads).toEqual([]);
  });

  it("rejects publication until independent access, geometry, and provenance evidence exists", async () => {
    const id = "golden-test-lifecycle";
    const draft = base(id);
    const missingAccess = { ...draft, motorcycleAccessProofUrls: [], provenance: [] };
    expect((await call("POST", "/admin/golden-roads", admin, { ...missingAccess, action: "publish" })).status).toBe(400);
    const created = await call("POST", "/admin/golden-roads", admin, draft);
    expect(created.status).toBe(201);
    expect((await call("PATCH", `/admin/golden-roads/${id}`, admin, { action: "publish" })).status).toBe(400);
    expect((await call("PATCH", `/admin/golden-roads/${id}`, admin, {
      action: "verify", motorcycleAccessProofUrls: [], provenance: [],
    })).status).toBe(400);
    expect((await call("PATCH", `/admin/golden-roads/${id}`, admin, {
      action: "publish", routeGeometry: null, sourceUrls: [], motorcycleAccessProofUrls: [], provenance: [],
    })).status).toBe(400);
    expect((await call("PATCH", `/admin/golden-roads/${id}`, admin, {
      verificationStatus: "PUBLISHED", isPublished: true,
    })).status).toBe(400);
    expect((await call("GET", "/golden-roads", "")).body.roads).toEqual([]);
  });

  it("publishes and serves read, list, region, city, bbox, and multiple-city-road results", async () => {
    for (const [id, city] of [["golden-test-published-a", "Golden Test City"], ["golden-test-published-b", "Golden Test City"], ["golden-test-published-c", "Other Test City"]]) {
      const created = await call("POST", "/admin/golden-roads", admin, base(id, city));
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      expect((await call("PATCH", `/admin/golden-roads/${id}`, admin, { action: "verify" })).status).toBe(200);
      // Publication must use precisely the evidence reviewed in the prior step.
      const published = await call("PATCH", `/admin/golden-roads/${id}`, admin, { action: "publish" });
      expect(published.status, JSON.stringify(published.body)).toBe(200);
    }
    const list = await call("GET", "/golden-roads", "");
    expect(list.status).toBe(200);
    expect(list.body.roads.filter((r: any) => r.id.startsWith("golden-test-published-"))).toHaveLength(3);
    const publicRoad = list.body.roads.find((r: any) => r.id === "golden-test-published-a");
    expect(publicRoad).toBeDefined();
    for (const privateField of ["sourceUrls", "sourceType", "evidenceLevel", "verifiedAt", "verificationNotes", "createdAt", "updatedAt"]) {
      expect(publicRoad).not.toHaveProperty(privateField);
    }
    expect(publicRoad).toMatchObject({ isPublished: true, verificationStatus: "PUBLISHED" });
    expect((await call("GET", "/golden-roads?region=01", "")).body.roads).toHaveLength(3);
    expect((await call("GET", "/golden-roads?city=Golden%20Test%20City", "")).body.roads).toHaveLength(2);
    expect((await call("GET", "/golden-roads?bbox=35.1,31.6,35.3,31.8", "")).body.roads).toHaveLength(3);
  });

  it("hides roads after unpublish and archive", async () => {
    for (const id of ["golden-test-unpublish", "golden-test-archive"]) {
      expect((await call("POST", "/admin/golden-roads", admin, base(id))).status).toBe(201);
      expect((await call("PATCH", `/admin/golden-roads/${id}`, admin, { action: "verify" })).status).toBe(200);
      expect((await call("PATCH", `/admin/golden-roads/${id}`, admin, { action: "publish" })).status).toBe(200);
      expect((await call("PATCH", `/admin/golden-roads/${id}`, admin, { action: id.endsWith("archive") ? "archive" : "unpublish" })).status).toBe(200);
    }
    const publicRoads = await call("GET", "/golden-roads", "");
    expect(publicRoads.body.roads.some((r: any) => /golden-test-(unpublish|archive)/.test(r.id))).toBe(false);
  });

  it("rejects cycling-only, restricted, malformed, endpoint-mismatched, and straight synthetic publication", async () => {
    const invalids = [
      { id: "golden-invalid-cycle", roadType: "BICYCLE_ONLY" },
      { id: "golden-invalid-restricted", legalRestrictions: "Restricted to pedestrians" },
      { id: "golden-invalid-linestring", routeGeometry: { type: "Point", coordinates: [35, 31] } },
      { id: "golden-invalid-endpoints", startPoint: { longitude: 0, latitude: 0 } },
      { id: "golden-invalid-straight", routeGeometry: { type: "LineString", coordinates: [[35.2, 31.7], [35.22, 31.72], [35.24, 31.74]] } },
    ];
    for (const change of invalids) {
      const result = await call("POST", "/admin/golden-roads", admin, { ...base(change.id), ...change });
      if (change.id === "golden-invalid-cycle") {
        expect(result.status, `${change.id}: ${JSON.stringify(result.body)}`).toBe(400);
        continue;
      }
      expect(result.status, `${change.id}: ${JSON.stringify(result.body)}`).toBe(201);
      const verify = await call("PATCH", `/admin/golden-roads/${change.id}`, admin, { action: "verify" });
      expect(verify.status, `${change.id}: ${JSON.stringify(verify.body)}`).toBe(400);
      expect((await call("PATCH", `/admin/golden-roads/${change.id}`, admin, { action: "publish" })).status).toBe(400);
    }
    const visible = await call("GET", "/golden-roads", "");
    expect(visible.body.roads.some((r: any) => r.id.startsWith("golden-invalid-"))).toBe(false);
  });
});