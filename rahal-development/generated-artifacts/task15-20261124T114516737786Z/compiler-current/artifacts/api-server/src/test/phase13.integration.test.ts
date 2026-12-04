import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import type { MapProvider, MapPlace } from "../lib/mapProviders";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { installLocalFetchGuard } from "./helpers/localFetchGuard";

describe("Phase 13 real PostgreSQL map security contract", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let server: Server;
  let call: (path: string, user?: string, init?: RequestInit) => Promise<{ status: number; body: any }>;
  let resetMapRuntimeState: () => void;
  let setMapProvider: (provider: MapProvider) => void;
  let fetchGuard: ReturnType<typeof installLocalFetchGuard>;
  const providerActors: Array<string | null> = [];
  let nearbyInput: any;
  const owner = "phase13-owner";
  const other = "phase13-other";
  const operator = "phase13-operator";
  const hondaBike = "phase13-honda";

  const place = (overrides: Partial<MapPlace> = {}): MapPlace => ({
    id: "osm:dealer:1", name: "Honda Moto", latitude: 31.951, longitude: 35.911,
    category: "motorcycle_dealer", address: null, phone: null, website: null,
    source: "overpass", verificationStatus: null, manufacturer: "Honda", ...overrides,
  });

  beforeAll(async () => {
    process.env.RAHAL_WORKSHOP_OPERATOR_IDS = operator;
    fixture = await createPhase1Database();
    const { createServer } = await import("node:http");
    server = createServer().listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    fetchGuard = installLocalFetchGuard(new URL(`http://127.0.0.1:${port}`));
    // Install the guard before import: providers can capture fetch at creation.
    const mapModule = await import("../routes/map");
    resetMapRuntimeState = mapModule.resetMapRuntimeState;
    setMapProvider = (provider) => mapModule.setMapProviderFactoryForTest((actor) => {
      providerActors.push(actor);
      return provider;
    });
    const { default: app } = await import("../app");
    server.on("request", app);
    call = async (path, user = owner, init: RequestInit = {}) => {
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        ...init,
        headers: { ...(user ? fixture.auth(user) : {}), ...(init.headers ?? {}) },
      });
      return { status: response.status, body: await response.json() };
    };
    for (const user of [owner, other, operator]) {
      const response = await fetch(`http://127.0.0.1:${port}/api/account/bootstrap`, {
        method: "POST", headers: { ...fixture.auth(user), "content-type": "application/json" },
        body: JSON.stringify({ email: `${user}@phase13.invalid` }),
      });
      expect(response.status).toBe(200);
    }
    for (const [user, id, manufacturer] of [[owner, hondaBike, "Honda"], [other, "phase13-yamaha", "Yamaha"]]) {
      const response = await fetch(`http://127.0.0.1:${port}/api/motorcycles`, {
        method: "POST", headers: { ...fixture.auth(user), "content-type": "application/json" },
        body: JSON.stringify({
          ...catalogMotorcycle({
            configurationId: manufacturer === "Honda" ? "test-catalog-honda-test-2024" : "test-catalog-yamaha-test-2024",
            manufacturer, model: "Test", modelYear: 2024,
          }),
          id, engineSize: "500 cc", currentMileage: 0,
        }),
      });
      expect(response.status).toBe(201);
    }
    const workshop = await fetch(`http://127.0.0.1:${port}/api/workshops`, {
      method: "POST", headers: { ...fixture.auth(operator), "content-type": "application/json" },
      body: JSON.stringify({ name: "Phase 13 Workshop", businessType: "repair", city: "Amman", country: "JO", latitude: 31.95, longitude: 35.91 }),
    });
    expect(workshop.status).toBe(201);
  }, 120_000);

  beforeEach(() => {
    resetMapRuntimeState();
    providerActors.length = 0;
    nearbyInput = null;
    setMapProvider({
      search: async () => [place(), place({ id: "osm:dealer:2", name: "Yamaha Moto", manufacturer: "Yamaha" })],
      nearby: async (input) => { nearbyInput = input; return [place()]; },
      route: async ({ origin, destination }) => ({ origin, destination, distanceMeters: 1200, durationSeconds: 180, coordinates: [origin, destination], provider: "osrm" }),
    });
  });

  afterEach(() => {
    expect(fetchGuard.blockedAttempts()).toBe(0);
  });

  afterAll(async () => {
    try {
      if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
      await fixture?.destroy();
    } finally {
      resetMapRuntimeState?.();
      fetchGuard?.restore();
      delete process.env.RAHAL_WORKSHOP_OPERATOR_IDS;
    }
  });

  it("requires authentication and rejects arbitrary provider URLs", async () => {
    const config = await call("/map/config", "");
    expect(config).toMatchObject({ status: 200, body: {
      attribution: expect.any(String), tileUrlTemplate: expect.stringContaining("{z}"), tileKind: "raster",
      providers: { search: "Nominatim", nearby: "Overpass", routing: "OSRM", guidance: "none" },
      capabilities: { cancellation: false, nearestSuitableEndpoint: false },
      availability: { search: true, nearby: true, routing: true, tiles: true },
    } });
    expect((await call("/map/search?q=fuel", "")).status).toBe(401);
    expect((await call("/map/nearby?lat=31.95&lon=35.91&radius=8000&category=fuel", "")).status).toBe(401);
    expect((await call("/map/routes?originLat=31.95&originLon=35.91&destinationLat=31.96&destinationLon=35.92", "")).status).toBe(401);
    expect((await call("/map/search?q=fuel&url=https://evil.invalid")).status).toBe(400);
  });

  it("provides a narrow anonymous provider-only search without account context", async () => {
    setMapProvider({
      search: async () => [
        place({ source: "nominatim", manufacturer: "Honda", verificationStatus: "VERIFIED", workshopId: "RAHAL-WS-PRIVATE" }),
        place({ id: "workshop:private", source: "phase12_workshop", workshopId: "RAHAL-WS-PRIVATE" }),
      ],
      nearby: async () => [],
      route: async ({ origin, destination }) => ({ origin, destination, distanceMeters: 1, durationSeconds: 1, coordinates: [origin, destination], provider: "test" }),
    });
    const response = await call("/map/public-search?q=moto", "");
    expect(response).toMatchObject({ status: 200, body: { places: [{ source: "nominatim", name: "Honda Moto" }] } });
    expect(response.body.places[0]).not.toHaveProperty("manufacturer");
    expect(response.body.places[0]).not.toHaveProperty("verificationStatus");
    expect(response.body.places[0]).not.toHaveProperty("workshopId");
    expect((await call("/map/public-search?q=moto&lat=31.95&lon=35.91", "")).body.code).toBe("INVALID_PUBLIC_MAP_SEARCH");
    expect((await call("/map/public-search?q=moto&url=https://evil.invalid", "")).status).toBe(400);
    expect(providerActors).toEqual([null]);
  });

  it("rate-limits public search by IP and returns deterministic provider failures", async () => {
    let last = 0;
    for (let i = 0; i < 31; i += 1) last = (await call(`/map/public-search?q=moto${i}`, "")).status;
    expect(last).toBe(429);
    resetMapRuntimeState();
    setMapProvider({ search: async () => { throw new Error("upstream secret"); }, nearby: async () => [], route: async () => { throw new Error("unused"); } });
    const failure = await call("/map/public-search?q=moto", "");
    expect(failure).toMatchObject({ status: 503, body: { code: "MAP_PROVIDER_UNAVAILABLE" } });
    expect(JSON.stringify(failure.body)).not.toContain("upstream secret");
  });

  it("returns provider-neutral metadata and never caches coordinate searches", async () => {
    let searches = 0;
    setMapProvider({
      search: async () => { searches += 1; return [place()]; },
      nearby: async () => [],
      route: async ({ origin, destination }) => ({ origin, destination, distanceMeters: 1, durationSeconds: 1, coordinates: [origin, destination], provider: "test" }),
    });
    const first = await call("/map/search?q=fuel&lat=31.95&lon=35.91");
    const second = await call("/map/search?q=fuel&lat=31.95&lon=35.91");
    expect(first.body.metadata).toMatchObject({ attribution: expect.any(String), availability: { search: true } });
    expect(second.status).toBe(200);
    expect(searches).toBe(2);
    const route = await call("/map/routes?originLat=31.95&originLon=35.91&destinationLat=31.96&destinationLon=35.92");
    expect(route.body).toMatchObject({
      provider: "test",
      coordinates: [
        { latitude: 31.95, longitude: 35.91 },
        { latitude: 31.96, longitude: 35.92 },
      ],
      metadata: { attribution: expect.any(String) },
    });
    const postRoute = await call("/map/routes", owner, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ origin: { latitude: 31.95, longitude: 35.91 }, destination: { latitude: 31.96, longitude: 35.92 }, waypoints: [{ latitude: 31.955, longitude: 35.915 }] }),
    });
    expect(postRoute).toMatchObject({ status: 200, body: { provider: "test" } });
    const tooFar = await call("/map/routes", owner, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ origin: { latitude: 0, longitude: 0 }, destination: { latitude: 0, longitude: 0 }, waypoints: [{ latitude: 10, longitude: 10 }] }),
    });
    expect(tooFar).toMatchObject({ status: 400, body: { code: "ROUTE_TOO_FAR" } });
  });

  it("uses privacy-safe POST geocoding and rejects mixed, extra, or invalid fields", async () => {
    setMapProvider({
      search: async () => [], nearby: async () => [], route: async ({ origin, destination }) => ({ origin, destination, distanceMeters: 1, durationSeconds: 1, coordinates: [origin, destination], provider: "test" }),
      forwardGeocode: async () => [{ id: "test:city", name: "Amman", latitude: 31.95, longitude: 35.91, address: "Amman", source: "photon" }],
      reverseGeocode: async ({ point }) => [{ id: "test:reverse", name: "Amman", ...point, address: "Amman", source: "photon" }],
    });
    const forward = await call("/map/geocode", owner, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: "Amman" }) });
    expect(forward).toMatchObject({ status: 200, body: { mode: "forward", results: [{ name: "Amman" }] } });
    const reverse = await call("/map/geocode", owner, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ point: { latitude: 31.95, longitude: 35.91 } }) });
    expect(reverse).toMatchObject({ status: 200, body: { mode: "reverse" } });
    for (const body of [{ q: "Amman", point: { latitude: 31.95, longitude: 35.91 } }, { q: "Amman", extra: true }, { point: { latitude: 95, longitude: 35.91 } }]) {
      expect((await call("/map/geocode", owner, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).status).toBe(400);
    }
  });

  it("owner-scopes manufacturer context for dealers and branches", async () => {
    const dealer = await call(`/map/nearby?lat=31.95&lon=35.91&radius=8000&category=motorcycle_dealer&motorcycleId=${hondaBike}`);
    expect(dealer.status).toBe(200);
    expect(providerActors).toEqual([owner]);
    expect(nearbyInput.manufacturer).toBe("Honda");
    const search = await call(`/map/search?q=moto&category=motorcycle_dealer&motorcycleId=${hondaBike}`);
    expect(search.body.places.map((item: MapPlace) => item.manufacturer)).toEqual(["Honda"]);
    expect((await call("/map/nearby?lat=31.95&lon=35.91&radius=8000&category=manufacturer_branch&motorcycleId=phase13-yamaha")).status).toBe(404);
    expect(providerActors).toEqual([owner, owner]);
  });

  it("merges authoritative workshops without exposing private fields or upgrading verification", async () => {
    const response = await call("/map/nearby?lat=31.95&lon=35.91&radius=8000&category=motorcycle_workshop");
    expect(response.status).toBe(200);
    const workshop = response.body.places.find((item: MapPlace) => item.source === "phase12_workshop");
    expect(workshop).toMatchObject({ name: "Phase 13 Workshop", category: "motorcycle_workshop", verificationStatus: "UNVERIFIED" });
    expect(workshop.workshopId).toMatch(/^RAHAL-WS-[A-F0-9]{32}$/);
    expect(JSON.stringify(workshop)).not.toMatch(/owner|private|motorcycleId/i);
  });

  it("expands nearby searches progressively and re-queries without caching precise rider coordinates", async () => {
    const radii: number[] = [];
    setMapProvider({
      search: async () => [],
      nearby: async (input) => {
        radii.push(input.radiusMeters);
        return [place({ id: `osm:fuel:${input.radiusMeters}`, category: "fuel", name: `Fuel ${input.radiusMeters}` })];
      },
      route: async ({ origin, destination }) => ({ origin, destination, distanceMeters: 1, durationSeconds: 1, coordinates: [origin, destination], provider: "test" }),
    });
    const first = await call("/map/nearby?lat=31.95&lon=35.91&radius=10000&category=fuel");
    expect(first.status).toBe(200);
    expect(radii).toEqual([3000, 5000, 10000]);
    expect(first.body.places.map((item: MapPlace) => item.distanceMeters)).toEqual(
      [...first.body.places].sort((a: MapPlace, b: MapPlace) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity)).map((item: MapPlace) => item.distanceMeters),
    );
    const second = await call("/map/nearby?lat=31.95&lon=35.91&radius=10000&category=fuel");
    expect(second.status).toBe(200);
    expect(radii).toEqual([3000, 5000, 10000, 3000, 5000, 10000]);
    expect(second.body.places.map((item: MapPlace) => item.distanceMeters)).toEqual(
      [...second.body.places].sort((a: MapPlace, b: MapPlace) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity)).map((item: MapPlace) => item.distanceMeters),
    );
  });

  it("bounds validation, failures, and per-user rate limiting", async () => {
    expect((await call("/map/nearby?lat=31.95&lon=35.91&radius=999999&category=fuel")).status).toBe(400);
    setMapProvider({
      search: async () => { throw new Error("private upstream detail"); },
      nearby: async () => [],
      route: async () => { throw new Error("private routing detail"); },
    });
    const failure = await call("/map/search?q=fuel");
    expect(failure).toMatchObject({ status: 503, body: { code: "MAP_PROVIDER_UNAVAILABLE" } });
    expect(JSON.stringify(failure.body)).not.toContain("private upstream detail");
    resetMapRuntimeState();
    setMapProvider({ search: async () => [], nearby: async () => [], route: async ({ origin, destination }) => ({ origin, destination, distanceMeters: 1, durationSeconds: 1, coordinates: [origin, destination], provider: "osrm" }) });
    let last = 0;
    for (let i = 0; i < 31; i += 1) last = (await call(`/map/search?q=fuel${i}`)).status;
    expect(last).toBe(429);
  });
});