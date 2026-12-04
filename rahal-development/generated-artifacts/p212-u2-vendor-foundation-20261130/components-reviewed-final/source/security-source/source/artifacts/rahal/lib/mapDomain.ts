/** Provider-neutral map and routing domain primitives. */

export type Coordinates = { latitude: number; longitude: number };

export type LocationSample = Coordinates & {
  accuracyMeters?: number;
  altitudeMeters?: number;
  headingDegrees?: number;
  speedMetersPerSecond?: number;
  timestamp: number;
};

export type Place = {
  id: string;
  name: string;
  coordinates: Coordinates;
  category?: string;
  address?: string;
};

export type TravelMode = 'driving' | 'walking' | 'cycling' | 'motorcycle';
export type TravelModeSource = 'requested' | 'fallback';
export type ResolvedTravelMode = {
  mode: TravelMode;
  requestedMode: TravelMode;
  source: TravelModeSource;
  fallbackReason?: 'unsupported' | 'unavailable';
};

export type Maneuver = {
  instruction: string;
  coordinates: Coordinates;
  distanceMeters?: number;
  durationSeconds?: number;
  type?: string;
};

export type Route = {
  id?: string;
  origin: Coordinates;
  destination: Coordinates;
  coordinates: readonly Coordinates[];
  distanceMeters: number;
  durationSeconds: number;
  maneuvers: readonly Maneuver[];
  travelMode: ResolvedTravelMode;
  /** Native navigation owns geometry; it is intentionally unavailable here. */
  providerManaged?: boolean;
  metricsPending?: boolean;
};

export type NavigationSession = {
  id: string;
  origin: Coordinates | null;
  destination: Place;
  travelMode: ResolvedTravelMode;
  route: Route | null;
  status: 'preview' | 'navigating' | 'arrived' | 'cancelled';
  rerouteGeneration: number;
};

export type CoordinateInput = { latitude?: unknown; longitude?: unknown };

export function isCoordinates(value: unknown): value is Coordinates {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as CoordinateInput;
  return typeof candidate.latitude === 'number' && Number.isFinite(candidate.latitude) &&
    typeof candidate.longitude === 'number' && Number.isFinite(candidate.longitude) &&
    candidate.latitude >= -90 && candidate.latitude <= 90 &&
    candidate.longitude >= -180 && candidate.longitude <= 180;
}

export function normalizeCoordinates(value: unknown): Coordinates | null {
  return isCoordinates(value)
    ? { latitude: value.latitude, longitude: value.longitude }
    : null;
}

export function normalizeLocationSample(value: unknown): LocationSample | null {
  if (!value || typeof value !== 'object' || !isCoordinates(value)) return null;
  const input = value as Record<string, unknown>;
  if (typeof input.timestamp !== 'number' || !Number.isFinite(input.timestamp) || input.timestamp < 0) return null;
  const optional = ['accuracyMeters', 'altitudeMeters', 'headingDegrees', 'speedMetersPerSecond'];
  if (optional.some((key) => input[key] !== undefined && (typeof input[key] !== 'number' || !Number.isFinite(input[key] as number)))) return null;
  if (input.accuracyMeters !== undefined && (input.accuracyMeters as number) < 0) return null;
  return {
    latitude: value.latitude, longitude: value.longitude, timestamp: input.timestamp,
    ...(input.accuracyMeters === undefined ? {} : { accuracyMeters: input.accuracyMeters as number }),
    ...(input.altitudeMeters === undefined ? {} : { altitudeMeters: input.altitudeMeters as number }),
    ...(input.headingDegrees === undefined ? {} : { headingDegrees: input.headingDegrees as number }),
    ...(input.speedMetersPerSecond === undefined ? {} : { speedMetersPerSecond: input.speedMetersPerSecond as number }),
  };
}

export function isLocationSample(value: unknown): value is LocationSample {
  return normalizeLocationSample(value) !== null;
}

export function normalizePlace(value: unknown): Place | null {
  if (!value || typeof value !== 'object') return null;
  const input = value as Record<string, unknown>;
  if (typeof input.id !== 'string' || input.id.length === 0 || typeof input.name !== 'string' ||
      input.name.length === 0 || !isCoordinates(input.coordinates)) return null;
  if (input.category !== undefined && typeof input.category !== 'string') return null;
  if (input.address !== undefined && typeof input.address !== 'string') return null;
  return {
    id: input.id, name: input.name, coordinates: normalizeCoordinates(input.coordinates)!,
    ...(input.category === undefined ? {} : { category: input.category }),
    ...(input.address === undefined ? {} : { address: input.address }),
  };
}

export function resolveTravelMode(
  requestedMode: TravelMode,
  supportedModes: readonly TravelMode[],
  fallback: TravelMode = 'driving',
): ResolvedTravelMode {
  if (supportedModes.includes(requestedMode)) return { mode: requestedMode, requestedMode, source: 'requested' };
  if (!supportedModes.includes(fallback)) {
    return { mode: fallback, requestedMode, source: 'fallback', fallbackReason: 'unavailable' };
  }
  return { mode: fallback, requestedMode, source: 'fallback', fallbackReason: 'unsupported' };
}

const EARTH_RADIUS_METERS = 6_371_008.8;
export function haversineDistanceMeters(a: Coordinates, b: Coordinates): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDelta = radians(b.latitude - a.latitude);
  const longitudeDelta = radians(b.longitude - a.longitude);
  const latitudeA = radians(a.latitude);
  const latitudeB = radians(b.latitude);
  const x = Math.sin(latitudeDelta / 2) ** 2 +
    Math.sin(longitudeDelta / 2) ** 2 * Math.cos(latitudeA) * Math.cos(latitudeB);
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function normalizeRoute(value: unknown): Route | null {
  if (!value || typeof value !== 'object') return null;
  const input = value as Record<string, unknown>;
  if (!isCoordinates(input.origin) || !isCoordinates(input.destination) || !Array.isArray(input.coordinates) ||
      (!(input.providerManaged === true && input.coordinates.length === 0) && input.coordinates.length < 2) ||
      input.coordinates.some((point) => !isCoordinates(point)) ||
      typeof input.distanceMeters !== 'number' || !Number.isFinite(input.distanceMeters) || input.distanceMeters < 0 ||
      typeof input.durationSeconds !== 'number' || !Number.isFinite(input.durationSeconds) || input.durationSeconds < 0 ||
      !Array.isArray(input.maneuvers) || !input.travelMode || typeof input.travelMode !== 'object') return null;
  const mode = input.travelMode as Record<string, unknown>;
  if (!['driving', 'walking', 'cycling', 'motorcycle'].includes(mode.mode as string) ||
      !['driving', 'walking', 'cycling', 'motorcycle'].includes(mode.requestedMode as string) ||
      (mode.source !== 'requested' && mode.source !== 'fallback') ||
      (mode.source === 'requested' && mode.fallbackReason !== undefined) ||
      (mode.source === 'fallback' && mode.fallbackReason !== 'unsupported' && mode.fallbackReason !== 'unavailable')) return null;
  const maneuvers: Maneuver[] = [];
  for (const item of input.maneuvers) {
    if (!item || typeof item !== 'object') return null;
    const maneuver = item as Record<string, unknown>;
    if (typeof maneuver.instruction !== 'string' || !isCoordinates(maneuver.coordinates)) return null;
    if (maneuver.distanceMeters !== undefined && (typeof maneuver.distanceMeters !== 'number' || !Number.isFinite(maneuver.distanceMeters) || maneuver.distanceMeters < 0)) return null;
    if (maneuver.durationSeconds !== undefined && (typeof maneuver.durationSeconds !== 'number' || !Number.isFinite(maneuver.durationSeconds) || maneuver.durationSeconds < 0)) return null;
    maneuvers.push({ instruction: maneuver.instruction, coordinates: normalizeCoordinates(maneuver.coordinates)!, ...(maneuver.distanceMeters === undefined ? {} : { distanceMeters: maneuver.distanceMeters as number }), ...(maneuver.durationSeconds === undefined ? {} : { durationSeconds: maneuver.durationSeconds as number }), ...(typeof maneuver.type === 'string' ? { type: maneuver.type } : {}) });
  }
  return {
    ...(typeof input.id === 'string' ? { id: input.id } : {}),
    origin: normalizeCoordinates(input.origin)!, destination: normalizeCoordinates(input.destination)!,
    coordinates: (input.coordinates as unknown[]).map((point) => normalizeCoordinates(point)!),
    distanceMeters: input.distanceMeters, durationSeconds: input.durationSeconds, maneuvers,
      travelMode: { mode: mode.mode as TravelMode, requestedMode: mode.requestedMode as TravelMode, source: mode.source as TravelModeSource, ...(typeof mode.fallbackReason === 'string' ? { fallbackReason: mode.fallbackReason as 'unsupported' | 'unavailable' } : {}) },
      ...(input.providerManaged === true ? { providerManaged: true, metricsPending: input.metricsPending === true } : {}),
  };
}

export function isRoute(value: unknown): value is Route {
  return normalizeRoute(value) !== null;
}

/** Alias kept provider-neutral for callers that use the shorter domain name. */
export const haversineDistance = haversineDistanceMeters;