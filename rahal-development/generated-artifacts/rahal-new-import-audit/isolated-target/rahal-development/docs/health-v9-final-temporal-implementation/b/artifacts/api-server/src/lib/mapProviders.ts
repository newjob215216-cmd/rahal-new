/**
 * Provider-neutral location primitives.  Product code only depends on this
 * interface; provider URLs and response quirks stay inside this adapter.
 */

export const MAP_CATEGORIES = [
  "fuel",
  "motorcycle_workshop",
  "motorcycle_wash",
  "motorcycle_dealer",
  "parts_store",
  "manufacturer_branch",
  "cafe",
  "rest_area",
] as const;

export type PlaceCategory = (typeof MAP_CATEGORIES)[number];
export type Coordinate = { latitude: number; longitude: number };

export type MapPlace = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  category: PlaceCategory;
  address: string | null;
  phone: string | null;
  website: string | null;
  distanceMeters?: number;
  source: "nominatim" | "photon" | "overpass" | "phase12_workshop";
  verificationStatus?: "UNVERIFIED" | "PENDING" | "VERIFIED" | null;
  manufacturer?: string | null;
  workshopId?: string;
};

export type RoutePreview = {
  origin: Coordinate;
  destination: Coordinate;
  distanceMeters: number;
  durationSeconds: number;
  coordinates: Coordinate[];
  provider: string;
  maneuvers?: MapManeuver[];
};
export type MapManeuver = { type: string; instruction: string; lengthMeters: number; timeSeconds: number };
export type MapGeocodeResult = {
  id: string; name: string; latitude: number; longitude: number; address: string | null; source: "nominatim" | "photon";
};

export type MapAvailability = {
  search: boolean;
  nearby: boolean;
  routing: boolean;
  tiles: boolean;
};

export type MapMetadata = {
  attribution: string;
  tileUrlTemplate: string;
  tileKind: "raster";
  providerStack: "osm" | "photon-valhalla";
  providers: { search: string; nearby: string; routing: string; guidance: "none" };
  availability: MapAvailability;
  capabilities: {
    forwardGeocoding: boolean; reverseGeocoding: boolean; waypoints: boolean;
    nearestSuitableEndpoint: boolean; turnInstructions: boolean; cancellation: boolean;
  };
};

export type MapProvider = {
  search(input: { query: string; near?: Coordinate; category?: PlaceCategory }): Promise<MapPlace[]>;
  nearby(input: { center: Coordinate; radiusMeters: number; category: PlaceCategory; manufacturer?: string }): Promise<MapPlace[]>;
  route(input: { origin: Coordinate; destination: Coordinate; waypoints?: Coordinate[]; nearestEndpoint?: boolean; signal?: AbortSignal }): Promise<RoutePreview>;
  forwardGeocode?(input: { query: string }): Promise<MapGeocodeResult[]>;
  reverseGeocode?(input: { point: Coordinate }): Promise<MapGeocodeResult[]>;
};

export const DEFAULT_NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
export const DEFAULT_OVERPASS_URL = "https://overpass-api.de/api/interpreter";
export const DEFAULT_OSRM_URL = "https://router.project-osrm.org/route/v1/driving";
export const DEFAULT_PHOTON_URL = "https://photon.komoot.io/api";
export const DEFAULT_VALHALLA_URL = "https://valhalla1.openstreetmap.de/route";
export const DEFAULT_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const DEFAULT_ATTRIBUTION = "© OpenStreetMap contributors";
export const MAX_RESULTS = 30;
export const MIN_RADIUS_METERS = 500;
export const MAX_RADIUS_METERS = 20_000;
export const MAX_ROUTE_DISTANCE_METERS = 500_000;
export const PROVIDER_TIMEOUT_MS = 9_000;
export const MAX_PROVIDER_RESPONSE_BYTES = 512_000;
export const MAX_ROUTE_COORDINATES = 6_000;
export const MAX_PROVIDER_CONCURRENCY = 4;

function configuredHttpsUrl(value: string | undefined, fallback: string, template = false): string {
  const configured = value !== undefined && value.trim() !== "";
  const candidate = configured ? value!.trim() : fallback;
  try {
    const parsed = new URL(template ? candidate.replace("{z}", "0").replace("{x}", "0").replace("{y}", "0") : candidate);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) throw new Error("unsafe URL");
    if (template && !["{z}", "{x}", "{y}"].every((token) => candidate.includes(token))) throw new Error("invalid tile template");
    return candidate.replace(/\/+$/, template ? "" : "");
  } catch {
    if (configured) throw new MapProviderError("invalid", "Map provider endpoint must be a valid HTTPS URL");
    return fallback;
  }
}

export function mapMetadata(): MapMetadata {
  return {
    attribution: (process.env.MAP_ATTRIBUTION?.trim() || DEFAULT_ATTRIBUTION).slice(0, 240),
    tileUrlTemplate: configuredHttpsUrl(process.env.MAP_TILE_URL_TEMPLATE, DEFAULT_TILE_URL, true),
    tileKind: "raster",
    providerStack: selectedMapProviderStack(),
    providers: selectedMapProviderStack() === "photon-valhalla"
      ? { search: "Photon", nearby: "Overpass", routing: "Valhalla", guidance: "none" }
      : { search: "Nominatim", nearby: "Overpass", routing: "OSRM", guidance: "none" },
    availability: {
      search: process.env.MAP_SEARCH_DISABLED !== "true",
      nearby: process.env.MAP_NEARBY_DISABLED !== "true",
      routing: process.env.MAP_ROUTING_DISABLED !== "true",
      tiles: process.env.MAP_TILES_DISABLED !== "true",
    },
    capabilities: {
      forwardGeocoding: process.env.MAP_SEARCH_DISABLED !== "true",
      reverseGeocoding: process.env.MAP_SEARCH_DISABLED !== "true",
      waypoints: selectedMapProviderStack() === "photon-valhalla",
      nearestSuitableEndpoint: false,
      turnInstructions: selectedMapProviderStack() === "photon-valhalla",
      cancellation: false,
    },
  };
}

export function normalizeCategory(value: unknown): PlaceCategory | null {
  if (typeof value !== "string") return null;
  const aliases: Record<string, PlaceCategory> = {
    fuel: "fuel",
    repair: "motorcycle_workshop",
    workshop: "motorcycle_workshop",
    maintenance: "motorcycle_workshop",
    service: "motorcycle_workshop",
    motorcycle_workshop: "motorcycle_workshop",
    wash: "motorcycle_wash",
    motorcycle_wash: "motorcycle_wash",
    dealer: "motorcycle_dealer",
    dealers: "motorcycle_dealer",
    motorcycle_dealer: "motorcycle_dealer",
    parts: "parts_store",
    parts_store: "parts_store",
    manufacturer_branch: "manufacturer_branch",
    branch: "manufacturer_branch",
    cafe: "cafe",
    cafes: "cafe",
    rest_area: "rest_area",
    rest_areas: "rest_area",
    rest_stop: "rest_area",
  };
  return aliases[value.trim().toLowerCase()] ?? null;
}

export function parseCoordinate(latitude: unknown, longitude: unknown): Coordinate | null {
  const lat = typeof latitude === "number" ? latitude : typeof latitude === "string" && latitude.trim() ? Number(latitude) : NaN;
  const lon = typeof longitude === "number" ? longitude : typeof longitude === "string" && longitude.trim() ? Number(longitude) : NaN;
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180
    ? { latitude: lat, longitude: lon }
    : null;
}

export function haversineMeters(a: Coordinate, b: Coordinate): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const x = Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(Math.max(0, 1 - x)));
}

export function normalizePlace(input: {
  id: string;
  name: unknown;
  latitude: unknown;
  longitude: unknown;
  category: PlaceCategory;
  source: MapPlace["source"];
  address?: unknown;
  phone?: unknown;
  website?: unknown;
  distanceMeters?: number;
  verificationStatus?: MapPlace["verificationStatus"];
  manufacturer?: unknown;
  workshopId?: unknown;
}): MapPlace | null {
  const point = parseCoordinate(input.latitude, input.longitude);
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 240) : "";
  if (!point || !name || !input.id) return null;
  const optionalText = (value: unknown, max: number) =>
    typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
  return {
    id: String(input.id).slice(0, 160),
    name,
    ...point,
    category: input.category,
    address: optionalText(input.address, 500),
    phone: optionalText(input.phone, 100),
    website: optionalText(input.website, 500),
    ...(typeof input.distanceMeters === "number" && Number.isFinite(input.distanceMeters) && input.distanceMeters >= 0
      ? { distanceMeters: Math.round(input.distanceMeters) }
      : {}),
    source: input.source,
    verificationStatus: input.verificationStatus ?? null,
    manufacturer: optionalText(input.manufacturer, 160),
    ...(typeof input.workshopId === "string" ? { workshopId: input.workshopId } : {}),
  };
}

export class MapProviderError extends Error {
  readonly kind: "timeout" | "unavailable" | "invalid" | "unsupported";
  readonly code: "MAP_PROVIDER_TIMEOUT" | "MAP_PROVIDER_UNAVAILABLE" | "MAP_PROVIDER_INVALID" | "MAP_CAPABILITY_UNSUPPORTED";
  constructor(kind: MapProviderError["kind"], message = "Map provider is temporarily unavailable") {
    super(message);
    this.name = "MapProviderError";
    this.kind = kind;
    this.code = kind === "timeout" ? "MAP_PROVIDER_TIMEOUT" : kind === "invalid" ? "MAP_PROVIDER_INVALID"
      : kind === "unsupported" ? "MAP_CAPABILITY_UNSUPPORTED" : "MAP_PROVIDER_UNAVAILABLE";
  }
}

function safeProviderError(error: unknown): MapProviderError {
  if (error instanceof MapProviderError) return error;
  return error instanceof Error && error.name === "AbortError"
    ? new MapProviderError("timeout", "Map provider timed out")
    : new MapProviderError("unavailable");
}

type JsonRecord = Record<string, unknown>;

export class OsmMapProvider implements MapProvider {
  private readonly fetcher: typeof fetch;
  private activeRequests = 0;
  private readonly waiters: Array<() => void> = [];
  private readonly nominatimUrl: string;
  private readonly overpassUrl: string;
  private readonly osrmUrl: string;
  constructor(fetcher: typeof fetch = fetch) {
    this.fetcher = fetcher;
    this.nominatimUrl = configuredHttpsUrl(process.env.MAP_SEARCH_PROVIDER_URL, DEFAULT_NOMINATIM_URL);
    this.overpassUrl = configuredHttpsUrl(process.env.MAP_NEARBY_PROVIDER_URL, DEFAULT_OVERPASS_URL);
    this.osrmUrl = configuredHttpsUrl(process.env.MAP_ROUTE_PROVIDER_URL, DEFAULT_OSRM_URL);
  }

  protected async request(url: string, init?: RequestInit, externalSignal?: AbortSignal): Promise<unknown> {
    // URLs are assembled only from fixed provider origins in this adapter.
    if (this.activeRequests >= MAX_PROVIDER_CONCURRENCY) {
      await new Promise<void>((resolve) => this.waiters.push(resolve));
    }
    this.activeRequests += 1;
    const controller = new AbortController();
    const abortExternal = () => controller.abort();
    externalSignal?.addEventListener("abort", abortExternal, { once: true });
    const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
    try {
      const response = await this.fetcher(url, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "User-Agent": "RAHAL-Motorcycle-Companion/1.0 (OpenStreetMap lookup)",
          ...init?.headers,
        },
      });
      if (!response.ok) throw new MapProviderError("unavailable", `Provider returned ${response.status}`);
      const declaredLength = Number(response.headers.get("content-length"));
      if (Number.isFinite(declaredLength) && declaredLength > MAX_PROVIDER_RESPONSE_BYTES) {
        throw new MapProviderError("invalid", "Provider response exceeded the safe size limit");
      }
      if (!response.body) throw new MapProviderError("invalid", "Provider returned an empty response");
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_PROVIDER_RESPONSE_BYTES) {
          await reader.cancel();
          controller.abort();
          throw new MapProviderError("invalid", "Provider response exceeded the safe size limit");
        }
        chunks.push(value);
      }
      const body = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        body.set(chunk, offset);
        offset += chunk.byteLength;
      }
      try {
        return JSON.parse(new TextDecoder().decode(body)) as unknown;
      } catch {
        throw new MapProviderError("invalid", "Provider returned invalid JSON");
      }
    } catch (error) {
      throw safeProviderError(error);
    } finally {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", abortExternal);
      this.activeRequests -= 1;
      this.waiters.shift()?.();
    }
  }

  async search(input: { query: string; near?: Coordinate; category?: PlaceCategory }): Promise<MapPlace[]> {
    const query = input.query.trim().replace(/\s+/g, " ");
    const params = new URLSearchParams({ q: query, format: "jsonv2", addressdetails: "1", extratags: "1", limit: "10" });
    if (input.near) {
      const { latitude, longitude } = input.near;
      params.set("viewbox", `${longitude - 0.3},${latitude + 0.3},${longitude + 0.3},${latitude - 0.3}`);
      params.set("bounded", "1");
    }
    const data = await this.request(`${this.nominatimUrl}?${params}`);
    if (!Array.isArray(data)) return [];
    return data.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const result = item as JsonRecord;
      const extras = result.extratags && typeof result.extratags === "object"
        ? result.extratags as Record<string, string>
        : {};
      const category = input.category ?? this.categoryFromNominatim(result);
      if (!category || (input.category && !this.matchesCategory(result, input.category))) return [];
      const place = normalizePlace({
        id: `nominatim:${String(result.place_id ?? "")}`,
        name: typeof result.name === "string" && result.name.trim() ? result.name : String(result.display_name ?? "").split(",")[0],
        latitude: result.lat,
        longitude: result.lon,
        category,
        source: "nominatim",
        address: result.display_name,
        phone: result.phone,
        website: result.website,
        manufacturer: extras.brand ?? extras.manufacturer ?? extras.operator ?? result.brand ?? result.manufacturer,
      });
      return place ? [place] : [];
    }).slice(0, MAX_RESULTS);
  }

  async forwardGeocode(input: { query: string }): Promise<MapGeocodeResult[]> {
    const params = new URLSearchParams({ q: input.query.trim(), format: "jsonv2", addressdetails: "1", limit: "10" });
    const data = await this.request(`${this.nominatimUrl}?${params}`);
    if (!Array.isArray(data)) return [];
    return data.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const value = item as JsonRecord;
      const point = parseCoordinate(value.lat, value.lon);
      if (!point) return [];
      const name = String(value.name ?? String(value.display_name ?? "").split(",")[0]).trim().slice(0, 240);
      return name ? [{ id: `nominatim:${String(value.place_id ?? value.osm_id ?? "")}`, name, ...point,
        address: typeof value.display_name === "string" ? value.display_name.slice(0, 500) : null, source: "nominatim" as const }] : [];
    }).slice(0, MAX_RESULTS);
  }

  async reverseGeocode(input: { point: Coordinate }): Promise<MapGeocodeResult[]> {
    const params = new URLSearchParams({ lat: String(input.point.latitude), lon: String(input.point.longitude), format: "jsonv2", addressdetails: "1" });
    const url = `${this.nominatimUrl.replace(/\/search\/?$/, "/reverse")}?${params}`;
    const data = await this.request(url) as JsonRecord;
    const point = parseCoordinate(data.lat, data.lon);
    if (!point) return [];
    const name = String(data.name ?? String(data.display_name ?? "").split(",")[0]).trim().slice(0, 240);
    return name ? [{ id: `nominatim:${String(data.place_id ?? data.osm_id ?? "reverse")}`, name, ...point,
      address: typeof data.display_name === "string" ? data.display_name.slice(0, 500) : null, source: "nominatim" }] : [];
  }

  async nearby(input: { center: Coordinate; radiusMeters: number; category: PlaceCategory; manufacturer?: string }): Promise<MapPlace[]> {
    const selectors = this.overpassFilters(input.category)
      .map((filter) => `nwr(around:${Math.round(input.radiusMeters)},${input.center.latitude},${input.center.longitude})${filter};`)
      .join("");
    // Overpass emits ID/quadtile order rather than distance order. Request the
    // complete result set for this bounded radius, then category-filter and
    // distance-sort locally before applying the product result cap. request()
    // bounds elapsed time and response bytes; exceeding either fails closed.
    const query = `[out:json][timeout:8];(${selectors});out center tags;`;
    const data = await this.request(this.overpassUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ data: query }).toString(),
    }) as JsonRecord;
    if (typeof data.remark === "string" && data.remark.trim()) {
      throw new MapProviderError("unavailable", "Overpass could not complete the nearby lookup");
    }
    if (!Array.isArray(data.elements)) {
      throw new MapProviderError("invalid", "Overpass returned an incomplete nearby response");
    }
    const elements = data.elements;
    return elements.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const value = item as JsonRecord;
      const tags = value.tags && typeof value.tags === "object" ? value.tags as Record<string, string> : {};
      if (!this.matchesNearbyCategory(tags, input.category)) return [];
      if (input.category === "manufacturer_branch" && !this.isOfficialBranch(tags)) return [];
      if (input.manufacturer && !this.matchesManufacturer(tags, input.manufacturer)) return [];
      const center = value.center && typeof value.center === "object" ? value.center as JsonRecord : {};
      const latitude = value.lat ?? center.lat;
      const longitude = value.lon ?? center.lon;
      const address = [tags["addr:housenumber"], tags["addr:street"], tags["addr:city"]].filter(Boolean).join(" ");
      const point = parseCoordinate(latitude, longitude);
      const place = normalizePlace({
        id: `osm:${String(value.type ?? "nwr")}:${String(value.id ?? "")}`,
        name: tags.name,
        latitude,
        longitude,
        category: input.category,
        source: "overpass",
        address,
        phone: tags.phone ?? tags["contact:phone"],
        website: tags.website ?? tags["contact:website"],
        distanceMeters: point ? haversineMeters(input.center, point) : undefined,
        manufacturer: tags.manufacturer ?? tags.brand,
      });
      return place ? [place] : [];
    }).sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity)).slice(0, MAX_RESULTS);
  }

  async route(input: { origin: Coordinate; destination: Coordinate; waypoints?: Coordinate[]; nearestEndpoint?: boolean; signal?: AbortSignal }): Promise<RoutePreview> {
    if (input.waypoints?.length || input.nearestEndpoint) {
      throw new MapProviderError("unsupported", "Waypoints and nearest suitable endpoint are unsupported on the OSM route provider");
    }
    const params = new URLSearchParams({ overview: "full", geometries: "geojson", steps: "false" });
    const url = `${this.osrmUrl}/${input.origin.longitude},${input.origin.latitude};${input.destination.longitude},${input.destination.latitude}?${params}`;
    const data = await this.request(url) as JsonRecord;
    const route = Array.isArray(data.routes) ? data.routes[0] as JsonRecord | undefined : undefined;
    if (!route || typeof route.distance !== "number" || typeof route.duration !== "number") {
      throw new MapProviderError("unavailable");
    }
    const geometry = route.geometry && typeof route.geometry === "object"
      ? route.geometry as JsonRecord
      : null;
    const rawCoordinates = geometry?.type === "LineString" && Array.isArray(geometry.coordinates)
      ? geometry.coordinates
      : null;
    if (!rawCoordinates || rawCoordinates.length < 2 || rawCoordinates.length > MAX_ROUTE_COORDINATES) {
      throw new MapProviderError("unavailable");
    }
    const coordinates = rawCoordinates.map((pair) => {
      if (!Array.isArray(pair) || pair.length < 2) throw new MapProviderError("unavailable");
      const point = parseCoordinate(pair[1], pair[0]);
      if (!point) throw new MapProviderError("unavailable");
      return point;
    });
    return {
      origin: input.origin,
      destination: input.destination,
      distanceMeters: route.distance,
      durationSeconds: route.duration,
      coordinates,
      provider: "osrm",
    };
  }

  private overpassFilters(category: PlaceCategory): string[] {
    switch (category) {
      case "fuel": return [`["amenity"="fuel"]["name"]`];
      // A plain shop=motorcycle is commonly a dealer. Require an explicit
      // repair/service semantic for maintenance so dealer-only businesses do
      // not leak into the maintenance result set.
      case "motorcycle_workshop": return [`["shop"="motorcycle_repair"]["name"]`, `["shop"="motorcycle"]["service:motorcycle"="yes"]["name"]`, `["amenity"="car_repair"]["service:motorcycle"="yes"]["name"]`];
      case "motorcycle_wash": return [`["amenity"="car_wash"]["name"]`, `["shop"="car_wash"]["name"]`];
      case "motorcycle_dealer": return [`["shop"="motorcycle"]["name"]`, `["amenity"="motorcycle_dealer"]["name"]`];
      case "parts_store": return [`["shop"="motorcycle"]["motorcycle:parts"="yes"]["name"]`, `["shop"="car_parts"]["name"]`];
      case "manufacturer_branch": return [`["shop"="motorcycle"]["official"~"yes|true",i]["name"]`, `["amenity"="motorcycle_dealer"]["official"~"yes|true",i]["name"]`];
      case "cafe": return [`["amenity"="cafe"]["name"]`];
      // Public-transport shelters are not rider rest areas.
      case "rest_area": return [`["highway"="rest_area"]["name"]`];
    }
  }

  private matchesNearbyCategory(tags: Record<string, string>, category: PlaceCategory): boolean {
    switch (category) {
      case "fuel": return tags.amenity === "fuel";
      case "motorcycle_workshop":
        return tags.shop === "motorcycle_repair" ||
          (tags.shop === "motorcycle" && tags["service:motorcycle"] === "yes") ||
          (tags.amenity === "car_repair" && tags["service:motorcycle"] === "yes");
      case "motorcycle_wash": return tags.amenity === "car_wash" || tags.shop === "car_wash";
      case "motorcycle_dealer":
        return (tags.shop === "motorcycle" || tags.amenity === "motorcycle_dealer") &&
          tags.shop !== "motorcycle_repair" && tags["service:motorcycle"] !== "yes";
      case "parts_store": return (tags.shop === "motorcycle" && tags["motorcycle:parts"] === "yes") || tags.shop === "car_parts";
      case "manufacturer_branch": return (tags.shop === "motorcycle" || tags.amenity === "motorcycle_dealer") && this.isOfficialBranch(tags);
      case "cafe": return tags.amenity === "cafe";
      case "rest_area": return tags.highway === "rest_area";
    }
  }

  private categoryFromNominatim(item: JsonRecord): PlaceCategory | null {
    const value = `${String(item.type ?? "")} ${String(item.class ?? "")} ${String(item.display_name ?? "")}`.toLowerCase();
    if (value.includes("fuel")) return "fuel";
    if (value.includes("motorcycle") || value.includes("motorbike")) return "motorcycle_dealer";
    if (value.includes("car wash") || value.includes("wash")) return "motorcycle_wash";
    if (value.includes("cafe") || value.includes("coffee")) return "cafe";
    if (value.includes("rest area") || value.includes("rest stop")) return "rest_area";
    return null;
  }

  private matchesCategory(item: JsonRecord, category: PlaceCategory): boolean {
    const value = `${String(item.type ?? "")} ${String(item.class ?? "")} ${String(item.display_name ?? "")}`.toLowerCase();
    if (category === "fuel") return value.includes("fuel");
    if (category === "motorcycle_wash") return value.includes("wash");
    if (category === "motorcycle_workshop") return value.includes("repair") || value.includes("workshop") || value.includes("motorcycle");
    if (category === "parts_store") return value.includes("part");
    if (category === "manufacturer_branch") {
      const extras = item.extratags && typeof item.extratags === "object"
        ? item.extratags as Record<string, string>
        : {};
      return this.isOfficialBranch(extras);
    }
    if (category === "cafe") return value.includes("cafe") || value.includes("coffee");
    if (category === "rest_area") return value.includes("rest area") || value.includes("rest stop");
    return value.includes("dealer") || value.includes("motorcycle");
  }

  private matchesManufacturer(tags: Record<string, string>, manufacturer: string): boolean {
    const needle = manufacturer.trim().toLowerCase();
    return [tags.manufacturer, tags.brand, tags.name, tags.operator].filter(Boolean)
      .some((value) => value!.toLowerCase().includes(needle));
  }

  private isOfficialBranch(tags: Record<string, string>): boolean {
    return /^(yes|true|official)$/i.test(tags.official ?? "") ||
      /^(yes|true|official)$/i.test(tags["brand:official"] ?? "");
  }
}

/**
 * Optional provider-neutral beta stack. It is deliberately opt-in: the
 * existing OSM/Nominatim/Overpass/OSRM stack remains the default until the
 * deployment supplies and validates these endpoints.
 */
export class PhotonValhallaMapProvider extends OsmMapProvider {
  private readonly photonUrl: string;
  private readonly valhallaUrl: string;

  constructor(fetcher: typeof fetch = fetch) {
    super(fetcher);
    this.photonUrl = configuredHttpsUrl(process.env.MAP_PHOTON_URL, DEFAULT_PHOTON_URL);
    this.valhallaUrl = configuredHttpsUrl(process.env.MAP_VALHALLA_URL, DEFAULT_VALHALLA_URL);
  }

  async search(input: { query: string; near?: Coordinate; category?: PlaceCategory }): Promise<MapPlace[]> {
    const params = new URLSearchParams({ q: input.query.trim(), limit: "10" });
    if (input.near) params.set("lat", String(input.near.latitude)), params.set("lon", String(input.near.longitude));
    const data = await this.request(`${this.photonUrl}?${params}`) as JsonRecord;
    if (!Array.isArray(data.features)) return [];
    return data.features.flatMap((feature) => {
      if (!feature || typeof feature !== "object") return [];
      const item = feature as JsonRecord;
      const geometry = item.geometry && typeof item.geometry === "object" ? item.geometry as JsonRecord : {};
      const coordinates = Array.isArray(geometry.coordinates) ? geometry.coordinates : [];
      const properties = item.properties && typeof item.properties === "object" ? item.properties as JsonRecord : {};
      const category = input.category ?? photonCategory(properties);
      if (!category || (input.category && photonCategory(properties) !== input.category) || coordinates.length < 2) return [];
      const place = normalizePlace({
        id: `photon:${String(properties.osm_type ?? "feature")}:${String(properties.osm_id ?? properties.name ?? "")}`,
        name: properties.name ?? properties.street ?? properties.city,
        latitude: coordinates[1], longitude: coordinates[0], category, source: "photon",
        address: [properties.street, properties.housenumber, properties.city, properties.country].filter(Boolean).join(" "),
        website: properties.website,
        manufacturer: properties.brand ?? properties.operator,
      });
      return place ? [place] : [];
    }).slice(0, MAX_RESULTS);
  }

  async forwardGeocode(input: { query: string }): Promise<MapGeocodeResult[]> {
    const params = new URLSearchParams({ q: input.query.trim(), limit: "10" });
    return this.photonGeocodeResults(await this.request(`${this.photonUrl}?${params}`) as JsonRecord);
  }

  async reverseGeocode(input: { point: Coordinate }): Promise<MapGeocodeResult[]> {
    const params = new URLSearchParams({ lat: String(input.point.latitude), lon: String(input.point.longitude) });
    const url = `${this.photonUrl.replace(/\/api\/?$/, "/reverse")}?${params}`;
    return this.photonGeocodeResults(await this.request(url) as JsonRecord);
  }

  private photonGeocodeResults(data: JsonRecord): MapGeocodeResult[] {
    if (!Array.isArray(data.features)) return [];
    return data.features.flatMap((feature) => {
      if (!feature || typeof feature !== "object") return [];
      const item = feature as JsonRecord;
      const geometry = item.geometry && typeof item.geometry === "object" ? item.geometry as JsonRecord : {};
      const coords = Array.isArray(geometry.coordinates) ? geometry.coordinates : [];
      const properties = item.properties && typeof item.properties === "object" ? item.properties as JsonRecord : {};
      const point = parseCoordinate(coords[1], coords[0]);
      if (!point) return [];
      const name = String(properties.name ?? properties.street ?? properties.city ?? "").trim().slice(0, 240);
      if (!name) return [];
      const address = [properties.street, properties.housenumber, properties.city, properties.state, properties.country]
        .filter(Boolean).join(" ").slice(0, 500) || null;
      return [{ id: `photon:${String(properties.osm_type ?? "feature")}:${String(properties.osm_id ?? name)}`,
        name, ...point, address, source: "photon" as const }];
    }).slice(0, MAX_RESULTS);
  }

  async route(input: { origin: Coordinate; destination: Coordinate; waypoints?: Coordinate[]; nearestEndpoint?: boolean; signal?: AbortSignal }): Promise<RoutePreview> {
    if (input.nearestEndpoint) throw new MapProviderError("unsupported", "Nearest suitable endpoint is not supported by Valhalla adapter");
    const data = await this.request(this.valhallaUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locations: [
          { lat: input.origin.latitude, lon: input.origin.longitude },
          ...(input.waypoints ?? []).map((point) => ({ lat: point.latitude, lon: point.longitude })),
          { lat: input.destination.latitude, lon: input.destination.longitude },
        ],
        costing: "motorcycle",
        units: "kilometers",
        shape_format: "polyline6",
        directions_options: { units: "kilometers", language: "en-US" },
        // Ask Valhalla to generalize its own road geometry to a map-scale
        // preview. Keep the hard coordinate/response bounds below; a provider
        // that ignores this setting still fails closed instead of flooding clients.
        generalize: 10,
      }),
    }, input.signal) as JsonRecord;
    const trip = data.trip && typeof data.trip === "object" ? data.trip as JsonRecord : null;
    const summary = trip?.summary && typeof trip.summary === "object" ? trip.summary as JsonRecord : null;
    const legs = Array.isArray(trip?.legs) ? trip.legs : [];
    if (typeof summary?.length !== "number" || !Number.isFinite(summary.length) || summary.length < 0 ||
        typeof summary.time !== "number" || !Number.isFinite(summary.time) || summary.time < 0 ||
        !legs.length) {
      throw new MapProviderError("invalid", "Valhalla returned no usable trip");
    }
    const distanceMeters = summary.length * 1000;
    if (!Number.isFinite(distanceMeters) || distanceMeters <= 0 || distanceMeters > MAX_ROUTE_DISTANCE_METERS ||
        summary.time > 7 * 24 * 60 * 60) {
      throw new MapProviderError("invalid", "Valhalla returned invalid trip metrics");
    }
    const coordinates: Coordinate[] = [];
    for (const leg of legs) {
      if (!leg || typeof leg !== "object" || typeof (leg as JsonRecord).shape !== "string") {
        throw new MapProviderError("invalid", "Valhalla returned no usable road geometry");
      }
      const decoded = decodePolyline6((leg as JsonRecord).shape as string);
      if (!decoded.length || coordinates.length + decoded.length > MAX_ROUTE_COORDINATES) {
        throw new MapProviderError("invalid", "Valhalla returned invalid road geometry");
      }
      coordinates.push(...decoded);
    }
    if (coordinates.length < 2) throw new MapProviderError("invalid", "Valhalla returned no usable road geometry");
    const maneuvers: MapManeuver[] = [];
    for (const leg of legs) {
      const values = (leg as JsonRecord).maneuvers;
      if (!Array.isArray(values)) continue;
      for (const value of values) {
        if (!value || typeof value !== "object") throw new MapProviderError("invalid", "Valhalla returned malformed maneuver data");
        const item = value as JsonRecord;
        const instruction = typeof item.verbal_pre_transition_instruction === "string"
          ? item.verbal_pre_transition_instruction : typeof item.instruction === "string" ? item.instruction : "";
        const lengthMeters = typeof item.length === "number" ? item.length * 1000 : NaN;
        const timeSeconds = typeof item.time === "number" ? item.time : NaN;
        if (!instruction || !Number.isFinite(lengthMeters) || lengthMeters < 0 || !Number.isFinite(timeSeconds) || timeSeconds < 0) {
          throw new MapProviderError("invalid", "Valhalla returned invalid maneuver metrics");
        }
        maneuvers.push({ type: String(item.type ?? "unknown"), instruction: instruction.slice(0, 500), lengthMeters, timeSeconds });
        if (maneuvers.length > 200) throw new MapProviderError("invalid", "Valhalla returned too many maneuvers");
      }
    }
    return {
      origin: input.origin, destination: input.destination,
      distanceMeters, durationSeconds: summary.time,
      coordinates, provider: "valhalla",
      ...(maneuvers.length ? { maneuvers } : {}),
    };
  }
}

/** Decode Valhalla's documented precision-6 polyline without unbounded allocation. */
function decodePolyline6(encoded: string): Coordinate[] {
  if (!encoded || encoded.length > MAX_ROUTE_COORDINATES * 24) {
    throw new MapProviderError("invalid", "Valhalla returned an oversized road geometry");
  }
  const result: Coordinate[] = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;
  const next = (): number => {
    let value = 0;
    let shift = 0;
    while (true) {
      if (index >= encoded.length || shift > 30) throw new MapProviderError("invalid", "Valhalla returned malformed polyline");
      const byte = encoded.charCodeAt(index++) - 63;
      if (byte < 0 || byte > 63) throw new MapProviderError("invalid", "Valhalla returned malformed polyline");
      value |= (byte & 0x1f) << shift;
      shift += 5;
      if (byte < 0x20) break;
    }
    return (value & 1) ? ~(value >> 1) : value >> 1;
  };
  while (index < encoded.length) {
    latitude += next();
    longitude += next();
    const point = parseCoordinate(latitude / 1e6, longitude / 1e6);
    if (!point || result.length >= MAX_ROUTE_COORDINATES) throw new MapProviderError("invalid", "Valhalla returned invalid road geometry");
    result.push(point);
  }
  return result;
}

function photonCategory(properties: JsonRecord): PlaceCategory | null {
  const value = `${String(properties.osm_key ?? "")} ${String(properties.osm_value ?? "")} ${String(properties.type ?? "")}`.toLowerCase();
  if (value.includes("fuel")) return "fuel";
  if (value.includes("motorcycle") || value.includes("motorbike")) {
    return value.includes("repair") || value.includes("workshop") ? "motorcycle_workshop" : "motorcycle_dealer";
  }
  if (value.includes("wash")) return "motorcycle_wash";
  if (value.includes("part")) return "parts_store";
  return null;
}

export function createMapProvider(fetcher?: typeof fetch): MapProvider {
  return selectedMapProviderStack() === "photon-valhalla"
    ? new PhotonValhallaMapProvider(fetcher)
    : new OsmMapProvider(fetcher);
}

export function selectedMapProviderStack(): "osm" | "photon-valhalla" {
  const configured = process.env.MAP_PROVIDER_STACK?.trim().toLowerCase();
  if (!configured || configured === "osm") return "osm";
  if (configured === "photon-valhalla") return "photon-valhalla";
  throw new MapProviderError("invalid", "Unsupported map provider stack");
}