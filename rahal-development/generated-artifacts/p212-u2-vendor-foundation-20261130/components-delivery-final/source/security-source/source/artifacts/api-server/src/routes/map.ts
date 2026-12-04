import { Router, type Request } from "express";
import { sql } from "drizzle-orm";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { accountFetch } from "../lib/accountDeletionState";
import { isDeployedRuntime } from "../lib/deploymentRuntime";
import {
  MAX_RADIUS_METERS,
  MAX_RESULTS,
  MAX_ROUTE_DISTANCE_METERS,
  MapProviderError,
  MIN_RADIUS_METERS,
  createMapProvider,
  type Coordinate,
  type MapProvider,
  type MapPlace,
  normalizeCategory,
  normalizePlace,
  parseCoordinate,
  haversineMeters,
  mapMetadata,
} from "../lib/mapProviders";

const router = Router();
const publicProvider = createMapProvider();
type MapProviderFactory = (actor: string | null) => MapProvider;
let testProviderFactory: MapProviderFactory | undefined;

function isMapFixtureRuntime() {
  return process.env.NODE_ENV === "test" && !isDeployedRuntime();
}

async function providerFor(actor: string | null): Promise<MapProvider> {
  if (isMapFixtureRuntime() && testProviderFactory) return testProviderFactory(actor);
  if (actor === null) return publicProvider;
  return createMapProvider(accountFetch(await import("@workspace/db"), actor));
}
const CACHE_TTL_MS = 20_000;
const CACHE_MAX_ENTRIES = 100;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_KEYS = 10_000;
const RATE_LIMITS = { search: 30, geocode: 30, nearby: 30, route: 20 } as const;
const PUBLIC_SEARCH_RATE_LIMIT = 30;

export class BoundedTtlCache<T> {
  private readonly values = new Map<string, { value: T; expiresAt: number }>();
  constructor(private readonly ttlMs = CACHE_TTL_MS, private readonly maxEntries = CACHE_MAX_ENTRIES) {}
  get(key: string, now = Date.now()): T | undefined {
    const cached = this.values.get(key);
    if (!cached) return undefined;
    if (cached.expiresAt <= now) {
      this.values.delete(key);
      return undefined;
    }
    return cached.value;
  }
  set(key: string, value: T, now = Date.now()): void {
    this.values.delete(key);
    this.values.set(key, { value, expiresAt: now + this.ttlMs });
    while (this.values.size > this.maxEntries) this.values.delete(this.values.keys().next().value!);
  }
  clear(): void { this.values.clear(); }
  get size(): number { return this.values.size; }
}

export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, { startedAt: number; count: number }>();
  constructor(private readonly limit: number, private readonly windowMs = RATE_WINDOW_MS) {}
  consume(key: string, now = Date.now()): boolean {
    for (const [storedKey, hit] of this.hits) {
      if (now - hit.startedAt >= this.windowMs) this.hits.delete(storedKey);
    }
    const prior = this.hits.get(key);
    if (!prior || now - prior.startedAt >= this.windowMs) {
      while (this.hits.size >= RATE_MAX_KEYS) {
        const oldest = this.hits.keys().next().value;
        if (oldest === undefined) break;
        this.hits.delete(oldest);
      }
      this.hits.set(key, { startedAt: now, count: 1 });
      return true;
    }
    prior.count += 1;
    return prior.count <= this.limit;
  }
  clear(): void { this.hits.clear(); }
  get size(): number { return this.hits.size; }
}

const caches = {
  search: new BoundedTtlCache<MapPlace[]>(),
};
const limiters = {
  search: new SlidingWindowRateLimiter(RATE_LIMITS.search),
  publicSearch: new SlidingWindowRateLimiter(PUBLIC_SEARCH_RATE_LIMIT),
  geocode: new SlidingWindowRateLimiter(RATE_LIMITS.geocode),
  nearby: new SlidingWindowRateLimiter(RATE_LIMITS.nearby),
  route: new SlidingWindowRateLimiter(RATE_LIMITS.route),
};

/** Test/support hook; it does not persist any coordinates or user data. */
export function resetMapRuntimeState(): void {
  testProviderFactory = undefined;
  Object.values(caches).forEach((cache) => cache.clear());
  Object.values(limiters).forEach((limiter) => limiter.clear());
}

export function setMapProviderFactoryForTest(next: MapProviderFactory): void {
  if (!isMapFixtureRuntime()) throw new Error("Map provider injection is test-only");
  testProviderFactory = next;
}

export function mapRateLimiterKeyCount(kind: keyof typeof limiters): number {
  return limiters[kind].size;
}

function requireActor(req: Request, res: any): string | null {
  const userId = authenticatedUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required", code: "AUTHENTICATION_REQUIRED" });
    return null;
  }
  return userId;
}

function limited(req: Request, kind: keyof typeof limiters, userId: string): boolean {
  const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
  const limiter = limiters[kind];
  return !limiter.consume(`${kind}:user:${userId}`) || !limiter.consume(`${kind}:ip:${ip}`);
}

function hasArbitraryProviderUrl(req: Request): boolean {
  return Object.keys(req.query).some((key) => /^(url|uri|endpoint|proxy|providerUrl|proxyUrl)$/i.test(key));
}

function point(req: Request, prefix = ""): Coordinate | null {
  const latKey = prefix ? `${prefix}Lat` : "lat";
  const lonKey = prefix ? `${prefix}Lon` : "lon";
  return parseCoordinate(req.query[latKey], req.query[lonKey]);
}

function validSearchQuery(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const query = value.trim().replace(/\s+/g, " ");
  return query.length >= 2 && query.length <= 100 ? query : null;
}

function publicProviderPlace(place: MapPlace): Omit<MapPlace, "manufacturer" | "verificationStatus" | "workshopId" | "distanceMeters"> {
  return {
    id: place.id,
    name: place.name,
    latitude: place.latitude,
    longitude: place.longitude,
    category: place.category,
    address: place.address,
    phone: place.phone,
    website: place.website,
    source: place.source,
  };
}

function providerFailure(error: unknown): { error: string; code: string } {
  if (error instanceof MapProviderError && error.kind === "unsupported") {
    return { error: "The selected map provider does not support this capability.", code: "MAP_CAPABILITY_UNSUPPORTED" };
  }
  if (error instanceof MapProviderError && error.kind === "invalid") {
    return { error: "Map provider returned invalid route data. Please retry.", code: "MAP_PROVIDER_INVALID" };
  }
  if (error instanceof MapProviderError && error.kind === "timeout") {
    return { error: "Map provider timed out. Please retry.", code: "MAP_PROVIDER_TIMEOUT" };
  }
  return { error: "Map provider is temporarily unavailable. Please retry.", code: "MAP_PROVIDER_UNAVAILABLE" };
}

router.get("/map/config", (_req, res) => {
  res.setHeader("Cache-Control", "public, max-age=300");
  res.json(mapMetadata());
});

/** Anonymous, read-only search. Deliberately has no coordinates or account context. */
router.get("/map/public-search", async (req, res) => {
  const keys = Object.keys(req.query);
  if (keys.some((key) => key !== "q") || keys.length !== 1) {
    res.status(400).json({ error: "Only a bounded q search parameter is accepted", code: "INVALID_PUBLIC_MAP_SEARCH" });
    return;
  }
  const query = validSearchQuery(req.query.q);
  if (!query) {
    res.status(400).json({ error: "Search query must contain 2 to 100 characters", code: "INVALID_PUBLIC_MAP_SEARCH" });
    return;
  }
  const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
  if (!limiters.publicSearch.consume(`public-search:ip:${ip}`)) {
    res.setHeader("Retry-After", "60");
    res.status(429).json({ error: "Public map search rate limit exceeded", code: "MAP_RATE_LIMITED" });
    return;
  }
  if (!mapMetadata().availability.search) {
    res.status(503).json({ error: "Map search is unavailable", code: "MAP_PROVIDER_UNAVAILABLE" });
    return;
  }
  try {
    const places = (await (await providerFor(null)).search({ query }))
      .filter((place) => place.source !== "phase12_workshop")
      .slice(0, MAX_RESULTS)
      .map(publicProviderPlace);
    res.json({ places });
  } catch (error) {
    // Provider errors can contain the guest's search query or a credentialed URL.
    req.log?.warn({ event: "PUBLIC_MAP_SEARCH_FAILED" }, "Public map search provider failed");
    res.status(503).json(providerFailure(error));
  }
});

router.post("/map/geocode", async (req, res) => {
  const actor = requireActor(req, res);
  if (!actor) return;
  if (!mapMetadata().availability.search) { res.status(503).json({ error: "Map geocoding is unavailable", code: "MAP_PROVIDER_UNAVAILABLE" }); return; }
  const geocodeLimited = limited(req, "geocode", actor);
  if (hasArbitraryProviderUrl(req) || geocodeLimited) {
    if (geocodeLimited) res.setHeader("Retry-After", "60"), res.status(429).json({ error: "Map request rate limit exceeded", code: "MAP_RATE_LIMITED" });
    else res.status(400).json({ error: "Provider URLs are not accepted", code: "INVALID_PROVIDER_URL" });
    return;
  }
  const body = req.body;
  const bodyKeys = body && typeof body === "object" ? Object.keys(body) : [];
  const query = body?.q;
  const forward = validSearchQuery(query);
  const reverse = body?.point && typeof body.point === "object"
    ? parseCoordinate(body.point.latitude, body.point.longitude) : null;
  if (!body || typeof body !== "object" || bodyKeys.some((key) => key !== "q" && key !== "point") ||
      (forward ? 1 : 0) + (reverse ? 1 : 0) !== 1) {
    res.status(400).json({ error: "Provide either a valid q or valid lat and lon", code: "INVALID_MAP_GEOCODE" }); return;
  }
  try {
    const provider = await providerFor(actor);
    const results = forward ? await provider.forwardGeocode?.({ query: forward }) : await provider.reverseGeocode?.({ point: reverse! });
    if (!results) { res.status(503).json({ error: "Selected provider does not support geocoding", code: "MAP_CAPABILITY_UNSUPPORTED" }); return; }
    res.json({ mode: forward ? "forward" : "reverse", results: results.slice(0, MAX_RESULTS), metadata: mapMetadata() });
  } catch (error) {
    req.log?.warn({ error }, "Map geocoding provider failed");
    res.status(503).json(providerFailure(error));
  }
});

async function ownedManufacturer(ownerId: string, motorcycleId: unknown): Promise<{ manufacturer: string | undefined; notFound: boolean }> {
  if (typeof motorcycleId !== "string" || !motorcycleId.trim()) return { manufacturer: undefined, notFound: false };
  if (motorcycleId.length > 160) return { manufacturer: undefined, notFound: true };
  try {
    const tables: any = await import("@workspace/db");
    const rows = (await tables.db.execute(sql`select manufacturer from motorcycles where id=${motorcycleId.trim()} and owner_id=${ownerId} and deleted_at is null limit 1`)).rows;
    return rows[0] ? { manufacturer: typeof rows[0].manufacturer === "string" ? rows[0].manufacturer : undefined, notFound: false } : { manufacturer: undefined, notFound: true };
  } catch {
    return { manufacturer: undefined, notFound: true };
  }
}

async function phase12Workshops(center: Coordinate, radiusMeters: number, manufacturer?: string): Promise<MapPlace[]> {
  const tables: any = await import("@workspace/db");
  const latitudeDelta = radiusMeters / 111_000;
  const longitudeDelta = radiusMeters / Math.max(11_100, 111_000 * Math.cos(center.latitude * Math.PI / 180));
  const rows = (await tables.db.execute(sql`
    select public_id,name,phone,website,address,city,country,latitude,longitude,verification_status
    from workshops
    where latitude is not null and longitude is not null
      and latitude between ${center.latitude - latitudeDelta} and ${center.latitude + latitudeDelta}
      and longitude between ${center.longitude - longitudeDelta} and ${center.longitude + longitudeDelta}
    order by name asc limit 200
  `)).rows;
  return rows.flatMap((row: any) => {
    const location = parseCoordinate(row.latitude, row.longitude);
    if (!location || haversineMeters(center, location) > radiusMeters) return [];
    if (manufacturer && !String(row.name ?? "").toLowerCase().includes(manufacturer.toLowerCase())) {
      // Workshops remain visible regardless of manufacturer support. This
      // filter only applies to dealer/branch categories.
    }
    const place = normalizePlace({
      id: `workshop:${row.public_id}`,
      workshopId: row.public_id,
      name: row.name,
      latitude: location.latitude,
      longitude: location.longitude,
      category: "motorcycle_workshop",
      source: "phase12_workshop",
      address: [row.address, row.city, row.country].filter(Boolean).join(", "),
      phone: row.phone,
      website: row.website,
      distanceMeters: haversineMeters(center, location),
      verificationStatus: row.verification_status === "VERIFIED" || row.verification_status === "PENDING" || row.verification_status === "UNVERIFIED"
        ? row.verification_status : null,
    });
    return place ? [place] : [];
  });
}

function mergePlaces(primary: MapPlace[], secondary: MapPlace[]): MapPlace[] {
  const result: MapPlace[] = [];
  for (const candidate of [...primary, ...secondary]) {
    const duplicate = result.find((existing) =>
      existing.name.toLowerCase() === candidate.name.toLowerCase() &&
      haversineMeters(existing, candidate) < 50);
    if (!duplicate) result.push(candidate);
  }
  return result.sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity)).slice(0, MAX_RESULTS);
}

export const NEARBY_SEARCH_RADII = [3_000, 5_000, 10_000] as const;
const MIN_USEFUL_NEARBY_RESULTS = 5;

export function normalizeNearbyResults(
  places: MapPlace[],
  center: Coordinate,
  radiusMeters: number,
  category: string,
): MapPlace[] {
  return places.flatMap((place) => {
    if (place.category !== category) return [];
    const point = parseCoordinate(place.latitude, place.longitude);
    if (!point) return [];
    const distanceMeters = haversineMeters(center, point);
    if (distanceMeters > radiusMeters) return [];
    return [{ ...place, ...point, distanceMeters: Math.round(distanceMeters) }];
  });
}

export async function queryNearbyProgressively(input: {
  provider: MapProvider;
  center: Coordinate;
  radiusMeters: number;
  category: MapPlace["category"];
  manufacturer?: string;
  workshopSearch?: (center: Coordinate, radiusMeters: number) => Promise<MapPlace[]>;
}): Promise<MapPlace[]> {
  const radii = Array.from(new Set([
    ...NEARBY_SEARCH_RADII.filter((value) => value <= input.radiusMeters),
    input.radiusMeters,
  ])).sort((a, b) => a - b);
  let places: MapPlace[] = [];
  for (const searchRadius of radii) {
    const external = await input.provider.nearby({
      center: input.center,
      radiusMeters: searchRadius,
      category: input.category,
      manufacturer: input.manufacturer,
    });
    const authoritative = input.workshopSearch
      ? await input.workshopSearch(input.center, searchRadius)
      : [];
    places = mergePlaces(
      places,
      mergePlaces(
        normalizeNearbyResults(authoritative, input.center, searchRadius, input.category),
        normalizeNearbyResults(external, input.center, searchRadius, input.category),
      ),
    );
    if (places.length >= MIN_USEFUL_NEARBY_RESULTS || searchRadius >= input.radiusMeters) break;
  }
  return places;
}

router.get("/map/search", async (req, res) => {
  const actor = requireActor(req, res);
  if (!actor) return;
  if (!mapMetadata().availability.search) { res.status(503).json({ error: "Map search is unavailable", code: "MAP_PROVIDER_UNAVAILABLE" }); return; }
  if (hasArbitraryProviderUrl(req)) { res.status(400).json({ error: "Provider URLs are not accepted", code: "INVALID_PROVIDER_URL" }); return; }
  if (limited(req, "search", actor)) { res.setHeader("Retry-After", "60"); res.status(429).json({ error: "Map request rate limit exceeded", code: "MAP_RATE_LIMITED" }); return; }
  const query = validSearchQuery(req.query.q);
  const near = point(req);
  if (!query || ((req.query.lat !== undefined || req.query.lon !== undefined) && !near)) {
    res.status(400).json({ error: "Search query must contain 2 to 100 characters and coordinates must be valid", code: "INVALID_MAP_SEARCH" });
    return;
  }
  const categoryInput = req.query.category;
  const requestedCategory = categoryInput === undefined ? undefined : normalizeCategory(categoryInput);
  if (categoryInput !== undefined && !requestedCategory) { res.status(400).json({ error: "Unsupported map category", code: "INVALID_MAP_CATEGORY" }); return; }
  const category = requestedCategory ?? undefined;
  const context = await ownedManufacturer(actor, req.query.motorcycleId);
  if (context.notFound) { res.status(404).json({ error: "Motorcycle not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
  const key = near ? "" : `${actor}|${query.toLowerCase()}|${category ?? ""}|${context.manufacturer ?? ""}`;
  const cached = key ? caches.search.get(key) : undefined;
  if (cached) { res.json({ places: cached, metadata: mapMetadata() }); return; }
  try {
    const provider = await providerFor(actor);
    const external = (await provider.search({ query, near: near ?? undefined, category })).filter((place) =>
      !context.manufacturer ||
      (category !== "manufacturer_branch" && category !== "motorcycle_dealer") ||
      (place.manufacturer ?? "").toLowerCase().includes(context.manufacturer.toLowerCase()));
    const authoritative = category === "motorcycle_workshop" && near
      ? (await phase12Workshops(near, MAX_RADIUS_METERS)).filter((place) => place.name.toLowerCase().includes(query.toLowerCase()))
      : [];
    const bounded = mergePlaces(authoritative, external);
    if (key) caches.search.set(key, bounded);
    res.json({ places: bounded, metadata: mapMetadata() });
  } catch (error) {
    req.log?.warn({ error }, "Map search provider failed");
    res.status(503).json(providerFailure(error));
  }
});

router.get("/map/nearby", async (req, res) => {
  const actor = requireActor(req, res);
  if (!actor) return;
  if (!mapMetadata().availability.nearby) { res.status(503).json({ error: "Nearby map search is unavailable", code: "MAP_PROVIDER_UNAVAILABLE" }); return; }
  if (hasArbitraryProviderUrl(req)) { res.status(400).json({ error: "Provider URLs are not accepted", code: "INVALID_PROVIDER_URL" }); return; }
  if (limited(req, "nearby", actor)) { res.setHeader("Retry-After", "60"); res.status(429).json({ error: "Map request rate limit exceeded", code: "MAP_RATE_LIMITED" }); return; }
  const center = point(req);
  const radius = typeof req.query.radius === "string" ? Number(req.query.radius) : NaN;
  const category = normalizeCategory(req.query.category);
  if (!center || !Number.isFinite(radius) || radius < MIN_RADIUS_METERS || radius > MAX_RADIUS_METERS || !category) {
    res.status(400).json({ error: `Valid latitude, longitude, radius (${MIN_RADIUS_METERS}-${MAX_RADIUS_METERS}), and category are required`, code: "INVALID_MAP_NEARBY" });
    return;
  }
  const context = await ownedManufacturer(actor, req.query.motorcycleId);
  if (context.notFound) { res.status(404).json({ error: "Motorcycle not found", code: "MOTORCYCLE_NOT_FOUND" }); return; }
  const manufacturer = category === "motorcycle_dealer" || category === "manufacturer_branch" ? context.manufacturer : undefined;
  try {
    const places = await queryNearbyProgressively({
      provider: await providerFor(actor),
      center,
      radiusMeters: radius,
      category,
      manufacturer,
      ...(category === "motorcycle_workshop"
        ? { workshopSearch: (point: Coordinate, searchRadius: number) => phase12Workshops(point, searchRadius) }
        : {}),
    });
    res.json({ places, metadata: mapMetadata() });
  } catch (error) {
    req.log?.warn({ error, category }, "Nearby map provider failed");
    res.status(503).json(providerFailure(error));
  }
});

async function route(req: Request, res: any): Promise<void> {
  const actor = requireActor(req, res);
  if (!actor) return;
  if (!mapMetadata().availability.routing) { res.status(503).json({ error: "Map routing is unavailable", code: "MAP_PROVIDER_UNAVAILABLE" }); return; }
  if (hasArbitraryProviderUrl(req)) { res.status(400).json({ error: "Provider URLs are not accepted", code: "INVALID_PROVIDER_URL" }); return; }
  if (limited(req, "route", actor)) { res.setHeader("Retry-After", "60"); res.status(429).json({ error: "Map request rate limit exceeded", code: "MAP_RATE_LIMITED" }); return; }
  const input = req.method === "POST" ? req.body : req.query;
  const readPoint = (value: unknown, prefix: "origin" | "destination"): Coordinate | null =>
    req.method === "POST"
      ? value && typeof value === "object" ? parseCoordinate((value as any).latitude, (value as any).longitude) : null
      : point(req, prefix);
  const origin = readPoint(input?.origin, "origin");
  const destination = readPoint(input?.destination, "destination");
  if (!origin || !destination || haversineMeters(origin, destination) > MAX_ROUTE_DISTANCE_METERS) {
    res.status(400).json({ error: "Valid origin and destination within the route limit are required", code: "INVALID_MAP_ROUTE" });
    return;
  }
  const waypointValue = input?.waypoints;
  const waypoints = req.method === "POST" && Array.isArray(waypointValue)
    ? waypointValue.map((value: any) => value && parseCoordinate(value.latitude, value.longitude))
    : typeof waypointValue === "string" && waypointValue.trim()
    ? waypointValue.split(";").map((value) => {
      const [lat, lon] = value.split(",");
      return parseCoordinate(lat, lon);
    }) : [];
  const nearestEndpoint = req.method === "POST" ? input?.nearestEndpoint === true : req.query.nearestEndpoint === "true";
  const allowedBody = new Set(["origin", "destination", "waypoints", "nearestEndpoint"]);
  if (req.method === "POST" && (!input || typeof input !== "object" || Object.keys(input).some((key) => !allowedBody.has(key)))) {
    res.status(400).json({ error: "Only bounded route fields are accepted", code: "INVALID_MAP_ROUTE" }); return;
  }
  if (waypointValue !== undefined && (!Array.isArray(waypoints) || !waypoints.length || waypoints.some((value) => !value) || waypoints.length > 3)) {
    res.status(400).json({ error: "Waypoints must be at most 3 valid lat,lon pairs", code: "INVALID_MAP_ROUTE" }); return;
  }
  const points = [origin, ...(waypoints as Coordinate[]), destination];
  const totalDistance = points.slice(1).reduce((sum, value, index) => sum + haversineMeters(points[index], value), 0);
  if (totalDistance > MAX_ROUTE_DISTANCE_METERS) {
    res.status(400).json({ error: "Route legs exceed the maximum supported distance", code: "ROUTE_TOO_FAR" }); return;
  }
  try {
    const provider = await providerFor(actor);
    const result = await provider.route({ origin, destination, ...(waypoints.length ? { waypoints: waypoints as Coordinate[] } : {}), ...(nearestEndpoint ? { nearestEndpoint: true } : {}) });
    if (result.distanceMeters > MAX_ROUTE_DISTANCE_METERS) {
      res.status(400).json({ error: "Route exceeds the maximum supported distance", code: "ROUTE_TOO_FAR" });
      return;
    }
    res.json({ ...result, metadata: mapMetadata() });
  } catch (error) {
    req.log?.warn({ error }, "Map route provider failed");
    res.status(503).json(providerFailure(error));
  }
}

router.get("/map/routes", route);
router.post("/map/routes", route);
router.get("/map/route", route);
router.post("/map/route", route);

export { mergePlaces, phase12Workshops };
export default router;