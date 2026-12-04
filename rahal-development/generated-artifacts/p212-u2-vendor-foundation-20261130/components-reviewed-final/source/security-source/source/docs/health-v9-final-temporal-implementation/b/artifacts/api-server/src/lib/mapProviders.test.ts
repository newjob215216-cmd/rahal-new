import { describe, expect, it, vi } from "vitest";
import {
  MAX_RADIUS_METERS,
  MAX_RESULTS,
  MapProviderError,
  type MapProvider,
  type MapPlace,
  OsmMapProvider,
  PhotonValhallaMapProvider,
  createMapProvider,
  DEFAULT_PHOTON_URL,
  DEFAULT_VALHALLA_URL,
  mapMetadata,
  normalizeCategory,
  normalizePlace,
  parseCoordinate,
} from "./mapProviders";
import {
  BoundedTtlCache,
  NEARBY_SEARCH_RADII,
  SlidingWindowRateLimiter,
  normalizeNearbyResults,
  queryNearbyProgressively,
} from "../routes/map";

describe("Phase 13 provider-neutral map foundation", () => {
  it("normalizes the canonical categories while accepting legacy aliases", () => {
    expect(normalizeCategory("repair")).toBe("motorcycle_workshop");
    expect(normalizeCategory("maintenance")).toBe("motorcycle_workshop");
    expect(normalizeCategory("dealer")).toBe("motorcycle_dealer");
    expect(normalizeCategory("dealers")).toBe("motorcycle_dealer");
    expect(normalizeCategory("parts")).toBe("parts_store");
    expect(normalizeCategory("motorcycle_wash")).toBe("motorcycle_wash");
    expect(normalizeCategory("unknown")).toBeNull();
  });

  it("validates coordinates and never fabricates optional fields", () => {
    expect(parseCoordinate("31.95", "35.91")).toEqual({ latitude: 31.95, longitude: 35.91 });
    expect(parseCoordinate("91", "35")).toBeNull();
    expect(normalizePlace({
      id: "osm:1", name: "Fuel", latitude: 31.95, longitude: 35.91,
      category: "fuel", source: "overpass",
    })).toMatchObject({ name: "Fuel", address: null, phone: null, website: null });
  });

  it("uses only fixed OSM adapter endpoints and normalizes nearby results", async () => {
    const calls: string[] = [];
    const fetcher = vi.fn(async (url: string) => {
      calls.push(url);
      return new Response(JSON.stringify({ elements: [{
        type: "node", id: 1, lat: 31.95, lon: 35.91,
        tags: { name: "Honda Dealer", shop: "motorcycle", manufacturer: "Honda" },
      }] }), { status: 200, headers: { "content-type": "application/json" } });
    });
    const adapter = new OsmMapProvider(fetcher as typeof fetch);
    const result = await adapter.nearby({
      center: { latitude: 31.95, longitude: 35.91 }, radiusMeters: 500,
      category: "motorcycle_dealer", manufacturer: "Honda",
    });
    expect(result).toHaveLength(1);
    expect(calls[0]).toBe("https://overpass-api.de/api/interpreter");
    expect(calls[0]).not.toContain("http://");
    expect(MAX_RADIUS_METERS).toBe(20_000);
  });

  it("maps every rider service category to an explicit Overpass selector", async () => {
    const bodies: string[] = [];
    const fetcher = vi.fn(async (_url: string, init?: RequestInit) => {
      bodies.push(String(init?.body ?? ""));
      return new Response(JSON.stringify({ elements: [] }), { status: 200 });
    });
    const adapter = new OsmMapProvider(fetcher as typeof fetch);
    for (const category of ["fuel", "motorcycle_workshop", "motorcycle_dealer", "motorcycle_wash", "cafe", "rest_area"] as const) {
      await adapter.nearby({ center: { latitude: 31.95, longitude: 35.91 }, radiusMeters: 3_000, category });
    }
    expect(bodies).toHaveLength(6);
    const queries = bodies.map((body) => new URLSearchParams(body).get("data") ?? "");
    expect(queries[0]).toContain('["amenity"="fuel"]');
    expect(queries[1]).toContain('["service:motorcycle"="yes"]');
    expect(queries[2]).toContain('["shop"="motorcycle"]');
    expect(queries[3]).toContain('["amenity"="car_wash"]');
    expect(queries[4]).toContain('["amenity"="cafe"]');
    expect(queries[5]).toContain('["highway"="rest_area"]');
    expect(queries[1]).not.toContain('["shop"="motorcycle"]["name"]');
    expect(queries[5]).not.toContain('["amenity"="shelter"]');
  });

  it("excludes dealer-only motorcycle shops from maintenance and transit shelters from rest areas", async () => {
    const responses: Record<string, unknown[]> = {
      motorcycle_workshop: [
        { type: "node", id: 1, lat: 31.95, lon: 35.91, tags: { name: "Dealer Only", shop: "motorcycle" } },
        { type: "node", id: 2, lat: 31.951, lon: 35.911, tags: { name: "Repair Shop", shop: "motorcycle_repair" } },
      ],
      rest_area: [
        { type: "node", id: 3, lat: 31.95, lon: 35.91, tags: { name: "Bus Shelter", amenity: "shelter", shelter_type: "public_transport" } },
        { type: "node", id: 4, lat: 31.951, lon: 35.911, tags: { name: "Road Rest Area", highway: "rest_area" } },
      ],
    };
    let category = "";
    const fetcher = vi.fn(async (_url: string, init?: RequestInit) => {
      const query = new URLSearchParams(String(init?.body ?? "")).get("data") ?? "";
      category = query.includes('["highway"="rest_area"]') ? "rest_area" : "motorcycle_workshop";
      return new Response(JSON.stringify({ elements: responses[category] }), { status: 200 });
    });
    const adapter = new OsmMapProvider(fetcher as typeof fetch);
    await expect(adapter.nearby({
      center: { latitude: 31.95, longitude: 35.91 }, radiusMeters: 3_000, category: "motorcycle_workshop",
    })).resolves.toMatchObject([{ name: "Repair Shop" }]);
    await expect(adapter.nearby({
      center: { latitude: 31.95, longitude: 35.91 }, radiusMeters: 3_000, category: "rest_area",
    })).resolves.toMatchObject([{ name: "Road Rest Area" }]);
  });

  it.each([
    ["fuel", { amenity: "fuel" }, { amenity: "cafe" }],
    ["motorcycle_workshop", { shop: "motorcycle_repair" }, { amenity: "cafe" }],
    ["motorcycle_dealer", { shop: "motorcycle" }, { shop: "motorcycle_repair", "service:motorcycle": "yes" }],
    ["motorcycle_wash", { amenity: "car_wash" }, { shop: "car_repair" }],
    ["cafe", { amenity: "cafe" }, { shop: "bakery" }],
    ["rest_area", { highway: "rest_area" }, { amenity: "shelter", shelter_type: "public_transport" }],
  ] as const)("returns only the matching OSM category: %s", async (category, matching, unrelated) => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ elements: [
      { type: "node", id: 1, lat: 31.95, lon: 35.91, tags: { name: "Matching place", ...matching } },
      { type: "node", id: 2, lat: 31.951, lon: 35.911, tags: { name: "Unrelated place", ...unrelated } },
    ] }))) as typeof fetch;
    const adapter = new OsmMapProvider(fetcher);
    await expect(adapter.nearby({
      center: { latitude: 31.95, longitude: 35.91 },
      radiusMeters: 3_000,
      category,
    })).resolves.toMatchObject([{ name: "Matching place", category }]);
  });

  it("keeps the nearest nearby POIs when they occur beyond the former Overpass limit of 120", async () => {
    const center = { latitude: 31.95, longitude: 35.91 };
    const elements = Array.from({ length: 140 }, (_, index) => ({
      type: "node",
      id: index + 1,
      lat: center.latitude + (1_500 + index * 5) / 111_194.93,
      lon: center.longitude,
      tags: { name: `Farther POI ${index + 1}`, amenity: "fuel" },
    }));
    elements.push({
      type: "node",
      id: 141,
      lat: center.latitude + 100 / 111_194.93,
      lon: center.longitude,
      tags: { name: "Closest POI after first 120", amenity: "fuel" },
    });
    const fetcher = vi.fn(async (_url: string, init?: RequestInit) => {
      const query = new URLSearchParams(String(init?.body ?? "")).get("data") ?? "";
      expect(query).toContain("out center tags;");
      expect(query).not.toMatch(/out center tags \d+/);
      return new Response(JSON.stringify({ elements }), { status: 200 });
    }) as typeof fetch;
    const provider = new OsmMapProvider(fetcher);
    const places = await queryNearbyProgressively({
      provider,
      center,
      radiusMeters: 3_000,
      category: "fuel",
    });
    expect(places).toHaveLength(MAX_RESULTS);
    expect(places[0]).toMatchObject({ name: "Closest POI after first 120", category: "fuel" });
    expect(places.map((place) => place.distanceMeters)).toEqual(
      [...places.map((place) => place.distanceMeters)].sort((a, b) => (a ?? Infinity) - (b ?? Infinity)),
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("rejects Overpass responses that indicate an incomplete nearby result set", async () => {
    const provider = new OsmMapProvider(vi.fn(async () => new Response(JSON.stringify({
      remark: "runtime error: Query timed out",
      elements: [{ type: "node", id: 1, lat: 31.95, lon: 35.91, tags: { name: "Partial", amenity: "fuel" } }],
    }), { status: 200 })) as typeof fetch);
    await expect(provider.nearby({
      center: { latitude: 31.95, longitude: 35.91 },
      radiusMeters: 10_000,
      category: "fuel",
    })).rejects.toMatchObject({ kind: "unavailable", code: "MAP_PROVIDER_UNAVAILABLE" });
  });

  it("escalates nearby radius only until enough real in-radius results exist and sorts by requested-coordinate distance", async () => {
    expect(NEARBY_SEARCH_RADII).toEqual([3_000, 5_000, 10_000]);
    const calls: number[] = [];
    const distancesByRadius: Record<number, number[]> = {
      3_000: [900],
      5_000: [900, 1_200],
      10_000: [900, 1_200, 1_500, 1_800, 2_100],
    };
    const nearby = vi.fn(async ({ center, radiusMeters, category }: {
      center: { latitude: number; longitude: number }; radiusMeters: number; category: MapPlace["category"];
    }) => {
      calls.push(radiusMeters);
      return distancesByRadius[radiusMeters].map((distanceMeters) => ({
        id: `poi-${distanceMeters}`,
        name: `POI ${distanceMeters}`,
        latitude: center.latitude + distanceMeters / 111_194.93,
        longitude: center.longitude,
        category,
        address: null,
        phone: null,
        website: null,
        // A provider-supplied distance must never override the requested origin.
        distanceMeters: 1,
        source: "overpass" as const,
      }));
    });
    const places = await queryNearbyProgressively({
      provider: { nearby } as unknown as MapProvider,
      center: { latitude: 31.95, longitude: 35.91 },
      radiusMeters: 10_000,
      category: "fuel",
    });
    expect(calls).toEqual([3_000, 5_000, 10_000]);
    expect(places).toHaveLength(5);
    const actualDistances = places.map((place) => place.distanceMeters ?? 0);
    expect(actualDistances).toEqual([...actualDistances].sort((a, b) => a - b));
    [900, 1_200, 1_500, 1_800, 2_100].forEach((distance, index) => {
      expect(Math.abs(actualDistances[index] - distance)).toBeLessThan(1);
    });
  });

  it("rejects unrelated, distant, and invalid nearby provider results", () => {
    const center = { latitude: 31.95, longitude: 35.91 };
    const candidate = (id: string, category: MapPlace["category"], longitude: number): MapPlace => ({
      id, name: id, latitude: center.latitude, longitude, category,
      address: null, phone: null, website: null, source: "overpass",
    });
    const places = normalizeNearbyResults([
      candidate("near fuel", "fuel", 35.911),
      candidate("cafe", "cafe", 35.911),
      candidate("far fuel", "fuel", 36),
      candidate("bad coordinate", "fuel", 181),
    ], center, 3_000, "fuel");
    expect(places).toHaveLength(1);
    expect(places[0]).toMatchObject({ name: "near fuel", distanceMeters: expect.any(Number) });
  });

  it("supports deployment-controlled HTTPS origins and rejects unsafe tile configuration", async () => {
    process.env.MAP_SEARCH_PROVIDER_URL = "https://maps.example.test/geocode";
    process.env.MAP_TILE_URL_TEMPLATE = "http://unsafe.invalid/{z}/{x}/{y}.png";
    const calls: string[] = [];
    const adapter = new OsmMapProvider(vi.fn(async (url: string) => {
      calls.push(url);
      return new Response("[]");
    }) as typeof fetch);
    await adapter.search({ query: "fuel" });
    expect(calls[0]).toMatch(/^https:\/\/maps\.example\.test\/geocode\?/);
     expect(() => mapMetadata()).toThrow("valid HTTPS URL");
    delete process.env.MAP_SEARCH_PROVIDER_URL;
    delete process.env.MAP_TILE_URL_TEMPLATE;
  });

  it("maps timeout and provider failures to safe typed errors", async () => {
    const adapter = new OsmMapProvider(vi.fn(async () => {
      throw Object.assign(new Error("aborted"), { name: "AbortError" });
    }) as typeof fetch);
    await expect(adapter.search({ query: "fuel" })).rejects.toMatchObject({ kind: "timeout" });
  });

  it("rejects oversized nearby responses before fully allocating them", async () => {
    let cancelled = false;
    let pulls = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        controller.enqueue(new Uint8Array(300_000));
        if (pulls > 3) controller.close();
      },
      cancel() { cancelled = true; },
    });
    const adapter = new OsmMapProvider(vi.fn(async () => new Response(stream)) as typeof fetch);
    await expect(adapter.nearby({
      center: { latitude: 31.95, longitude: 35.91 },
      radiusMeters: 3_000,
      category: "fuel",
    })).rejects.toMatchObject({ kind: "invalid", code: "MAP_PROVIDER_INVALID" });
    expect(cancelled).toBe(true);
    expect(pulls).toBeLessThanOrEqual(3);
  });

  it("requires explicit official metadata for manufacturer branch search", async () => {
    const results = [
      { place_id: 1, name: "Honda Dealer", display_name: "Honda Dealer", lat: "31.95", lon: "35.91", type: "motorcycle", extratags: { brand: "Honda" } },
      { place_id: 2, name: "Honda Official", display_name: "Honda Official", lat: "31.96", lon: "35.92", type: "motorcycle", extratags: { brand: "Honda", official: "yes" } },
    ];
    const adapter = new OsmMapProvider(vi.fn(async () => new Response(JSON.stringify(results))) as typeof fetch);
    const places = await adapter.search({ query: "Honda", category: "manufacturer_branch" });
    expect(places.map((item) => ({ name: item.name, manufacturer: item.manufacturer })))
      .toEqual([{ name: "Honda Official", manufacturer: "Honda" }]);
    const dealers = await adapter.search({ query: "Honda", category: "motorcycle_dealer" });
    expect(dealers).toHaveLength(2);
    expect(dealers.every((item) => item.manufacturer === "Honda")).toBe(true);
  });

  it("supports OSRM route previews without accepting a URL from callers", async () => {
    const fetcher = vi.fn(async (url: string) => {
      expect(url.startsWith("https://router.project-osrm.org/route/v1/driving/")).toBe(true);
      expect(url).toContain("geometries=geojson");
      return new Response(JSON.stringify({
        routes: [{
          distance: 1200,
          duration: 180,
          geometry: { type: "LineString", coordinates: [[35.91, 31.95], [35.92, 31.96]] },
        }],
      }), { status: 200 });
    });
    const route = await new OsmMapProvider(fetcher as typeof fetch).route({
      origin: { latitude: 31.95, longitude: 35.91 },
      destination: { latitude: 31.96, longitude: 35.92 },
    });
    expect(route).toMatchObject({
      distanceMeters: 1200,
      durationSeconds: 180,
      coordinates: [
        { latitude: 31.95, longitude: 35.91 },
        { latitude: 31.96, longitude: 35.92 },
      ],
      provider: "osrm",
    });
  });

  it("keeps ordinary Photon geocoding separate from motorcycle-service categories", async () => {
    const provider = new PhotonValhallaMapProvider(vi.fn(async (url: string) => {
      expect(url).toContain("q=Amman");
      return new Response(JSON.stringify({
        features: [{ geometry: { type: "Point", coordinates: [35.91, 31.95] },
          properties: { osm_id: 8, name: "Amman", city: "Amman", country: "Jordan" } }],
      }));
    }) as typeof fetch);
    await expect(provider.forwardGeocode({ query: "Amman" })).resolves.toEqual([{
      id: "photon:feature:8", name: "Amman", latitude: 31.95, longitude: 35.91,
      address: "Amman Jordan", source: "photon",
    }]);
    await expect(provider.search({ query: "Amman" })).resolves.toEqual([]);
  });

  it("normalizes Photon reverse geocoding and bounded empty results", async () => {
    const fetcher = vi.fn(async (url: string) => new Response(url.includes("/reverse")
      ? JSON.stringify({ features: [{ geometry: { coordinates: [35.91, 31.95] }, properties: { name: "Amman", city: "Amman" } }] })
      : JSON.stringify({ features: [] })));
    const provider = new PhotonValhallaMapProvider(fetcher as typeof fetch);
    await expect(provider.reverseGeocode({ point: { latitude: 31.95, longitude: 35.91 } })).resolves.toHaveLength(1);
    await expect(provider.forwardGeocode({ query: "不存在" })).resolves.toEqual([]);
  });

  it("passes bounded Valhalla waypoints and exposes only valid turn structure", async () => {
    let body: any;
    const provider = new PhotonValhallaMapProvider(vi.fn(async (_url: string, init?: RequestInit) => {
      body = JSON.parse(String(init?.body));
      return new Response(JSON.stringify({ trip: { summary: { length: 1.2, time: 180 }, legs: [{
        shape: "_ja}{@_vwncA_pR_pR",
        maneuvers: [{ type: 10, verbal_pre_transition_instruction: "Turn right", length: 0.2, time: 30 }],
      }] } }));
    }) as typeof fetch);
    const route = await provider.route({
      origin: { latitude: 31.95, longitude: 35.91 }, destination: { latitude: 31.97, longitude: 35.93 },
      waypoints: [{ latitude: 31.96, longitude: 35.92 }],
    });
    expect(body.locations).toHaveLength(3);
    expect(route.maneuvers).toEqual([{ type: "10", instruction: "Turn right", lengthMeters: 200, timeSeconds: 30 }]);
  });

  it("maps an aborted Valhalla request to a timeout error", async () => {
    const controller = new AbortController();
    const provider = new PhotonValhallaMapProvider(vi.fn(async (_url: string, init?: RequestInit) => {
      await new Promise<void>((resolve) => init?.signal?.addEventListener("abort", () => resolve(), { once: true }));
      throw Object.assign(new Error("aborted"), { name: "AbortError" });
    }) as typeof fetch);
    const pending = provider.route({
      origin: { latitude: 31.95, longitude: 35.91 }, destination: { latitude: 31.96, longitude: 35.92 }, signal: controller.signal,
    });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: "MAP_PROVIDER_TIMEOUT" });
  });

  it("rejects malformed OSRM GeoJSON route coordinates", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({
      routes: [{
        distance: 1200,
        duration: 180,
        geometry: { type: "LineString", coordinates: [[35.91, 31.95], [999, 31.96]] },
      }],
    }), { status: 200 }));
    await expect(new OsmMapProvider(fetcher as typeof fetch).route({
      origin: { latitude: 31.95, longitude: 35.91 },
      destination: { latitude: 31.96, longitude: 35.92 },
    })).rejects.toMatchObject({ name: "MapProviderError" });
  });

  it("keeps Photon/Valhalla opt-in and normalizes only provider-supplied results", async () => {
    delete process.env.MAP_PROVIDER_STACK;
    expect(createMapProvider()).toBeInstanceOf(OsmMapProvider);
    process.env.MAP_PROVIDER_STACK = "photon-valhalla";
    const fetcher = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith(DEFAULT_PHOTON_URL)) return new Response(JSON.stringify({
        features: [{ geometry: { type: "Point", coordinates: [35.91, 31.95] }, properties: { osm_id: 7, name: "Moto Repair", osm_key: "shop", osm_value: "motorcycle_repair" } }],
      }));
      expect(url).toBe(DEFAULT_VALHALLA_URL);
      expect(init?.method).toBe("POST");
       expect(JSON.parse(String(init?.body))).toMatchObject({ shape_format: "polyline6", costing: "motorcycle", units: "kilometers" });
       return new Response(JSON.stringify({
         trip: {
           summary: { length: 1.2, time: 180 },
           legs: [{ shape: "_ja}{@_vwncA_pR_pR" }],
         },
       }));
    });
    const provider = createMapProvider(fetcher as typeof fetch);
    expect(provider).toBeInstanceOf(PhotonValhallaMapProvider);
    await expect(provider.search({ query: "repair", category: "motorcycle_workshop" })).resolves.toHaveLength(1);
     await expect(provider.route({ origin: { latitude: 31.95, longitude: 35.91 }, destination: { latitude: 31.96, longitude: 35.92 } })).resolves.toMatchObject({
       provider: "valhalla", distanceMeters: 1200, durationSeconds: 180,
       coordinates: [{ latitude: 31.95, longitude: 35.91 }, { latitude: 31.96, longitude: 35.92 }],
     });
    delete process.env.MAP_PROVIDER_STACK;
  });

  it("rejects Valhalla responses without native trip geometry", async () => {
    const provider = new PhotonValhallaMapProvider(vi.fn(async () => new Response(JSON.stringify({
      trip: { summary: { length: 1, time: 60 }, legs: [{ shape: "not-a-valid-polyline" }] },
    }))) as typeof fetch);
    await expect(provider.route({ origin: { latitude: 31.95, longitude: 35.91 }, destination: { latitude: 31.96, longitude: 35.92 } })).rejects.toMatchObject({ kind: "invalid", code: "MAP_PROVIDER_INVALID" });
  });

  it("normalizes valid Valhalla multi-turn maneuver structure", async () => {
    const requests: Array<{ body: any }> = [];
    const provider = new PhotonValhallaMapProvider(vi.fn(async (_url: string, init?: RequestInit) => {
      requests.push({ body: JSON.parse(String(init?.body)) });
      return new Response(JSON.stringify({
        trip: {
          summary: { length: 2.5, time: 300 },
            legs: [{ shape: "_ja}{@_vwncA_pR_pR", maneuvers: [
              { type: 26, verbal_pre_transition_instruction: "Turn left", length: 0.4, time: 45 },
              { type: 24, verbal_pre_transition_instruction: "Enter roundabout", length: 0.2, time: 20 },
            ] }],
        },
      }));
    }) as typeof fetch);
    const route = await provider.route({
      origin: { latitude: 31.95, longitude: 35.91 },
      destination: { latitude: 31.96, longitude: 35.92 },
    });
    expect(requests[0].body.locations).toHaveLength(2);
    expect(requests[0].body.locations[0]).toEqual({ lat: 31.95, lon: 35.91 });
    expect(requests[0].body.locations[1]).toEqual({ lat: 31.96, lon: 35.92 });
    expect(requests[0].body.costing).toBe("motorcycle");
    expect(route.maneuvers).toEqual([
      { type: "26", instruction: "Turn left", lengthMeters: 400, timeSeconds: 45 },
      { type: "24", instruction: "Enter roundabout", lengthMeters: 200, timeSeconds: 20 },
    ]);
  });

  it("reports nearest suitable endpoint as explicitly unsupported", async () => {
    const provider = new PhotonValhallaMapProvider(vi.fn() as typeof fetch);
    await expect(provider.route({
      origin: { latitude: 31.95, longitude: 35.91 },
      destination: { latitude: 31.96, longitude: 35.92 },
      nearestEndpoint: true,
    })).rejects.toMatchObject({ kind: "unsupported", code: "MAP_CAPABILITY_UNSUPPORTED" });
  });

  it("rejects oversized Valhalla decoded geometry before returning it", async () => {
    const provider = new PhotonValhallaMapProvider(vi.fn(async () => new Response(JSON.stringify({
      trip: { summary: { length: 1, time: 60 }, legs: [{ shape: "??".repeat(6001) }] },
    }))) as typeof fetch);
    await expect(provider.route({
      origin: { latitude: 31.95, longitude: 35.91 },
      destination: { latitude: 31.96, longitude: 35.92 },
    })).rejects.toMatchObject({ kind: "invalid", code: "MAP_PROVIDER_INVALID" });
  });

  it.each([
    ["no trip", { status: 200, body: {} }],
    ["provider failure", { status: 503, body: {} }],
    ["missing geometry", { status: 200, body: { trip: { summary: { length: 1, time: 60 }, legs: [] } } }],
    ["invalid distance", { status: 200, body: { trip: { summary: { length: -1, time: 60 }, legs: [{ shape: "_ja}{@_vwncA_pR_pR" }] } } }],
    ["invalid ETA", { status: 200, body: { trip: { summary: { length: 1, time: -1 }, legs: [{ shape: "_ja}{@_vwncA_pR_pR" }] } } }],
  ])("fails closed for Valhalla %s responses", async (_name, fixture) => {
    const provider = new PhotonValhallaMapProvider(vi.fn(async () =>
      new Response(JSON.stringify(fixture.body), { status: fixture.status }),
    ) as typeof fetch);
    await expect(provider.route({
      origin: { latitude: 31.95, longitude: 35.91 },
      destination: { latitude: 31.96, longitude: 35.92 },
    })).rejects.toMatchObject({ name: "MapProviderError" });
  });

  it("maps Valhalla timeout and malformed JSON to typed provider errors", async () => {
    const timeout = new PhotonValhallaMapProvider(vi.fn(async () => {
      throw Object.assign(new Error("aborted"), { name: "AbortError" });
    }) as typeof fetch);
    await expect(timeout.route({
      origin: { latitude: 31.95, longitude: 35.91 },
      destination: { latitude: 31.96, longitude: 35.92 },
    })).rejects.toMatchObject({ kind: "timeout", code: "MAP_PROVIDER_TIMEOUT" });

    const malformed = new PhotonValhallaMapProvider(vi.fn(async () => new Response("{not-json")) as typeof fetch);
    await expect(malformed.route({
      origin: { latitude: 31.95, longitude: 35.91 },
      destination: { latitude: 31.96, longitude: 35.92 },
    })).rejects.toMatchObject({ kind: "invalid", code: "MAP_PROVIDER_INVALID" });
  });

  it("fails closed for an explicitly invalid provider selection", () => {
    process.env.MAP_PROVIDER_STACK = "unknown";
    expect(() => createMapProvider()).toThrow("Unsupported map provider stack");
    delete process.env.MAP_PROVIDER_STACK;
  });

  it("bounds cache entries and rate limits per key", () => {
    const cache = new BoundedTtlCache<string>(10, 2);
    cache.set("a", "a", 0); cache.set("b", "b", 0); cache.set("c", "c", 0);
    expect(cache.size).toBe(2);
    expect(cache.get("a", 1)).toBeUndefined();
    expect(cache.get("c", 11)).toBeUndefined();
    const limiter = new SlidingWindowRateLimiter(2, 100);
    expect(limiter.consume("user:a", 0)).toBe(true);
    expect(limiter.consume("user:a", 1)).toBe(true);
    expect(limiter.consume("user:a", 2)).toBe(false);
    expect(limiter.consume("user:b", 2)).toBe(true);
    expect(limiter.consume("user:a", 101)).toBe(true);
  });
});