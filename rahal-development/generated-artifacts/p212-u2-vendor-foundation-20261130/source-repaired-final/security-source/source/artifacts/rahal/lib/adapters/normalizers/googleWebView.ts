import { fallbackPlaceLabel, type ProviderPlace } from '../../providers/places.ts';
import type { MapCoordinate } from '../../providers/map.ts';
import type { ProviderRoute, RouteOptions } from '../../providers/routes.ts';

type GooglePlaceLike = {
  place_id?: unknown;
  id?: unknown;
  name?: unknown;
  geometry?: { location?: { lat?: unknown; lng?: unknown } };
  latitude?: unknown;
  longitude?: unknown;
  formatted_address?: unknown;
  address?: unknown;
  formatted_phone_number?: unknown;
  phone?: unknown;
  website?: unknown;
  types?: unknown;
};

type GoogleBridgeRoute = {
  origin?: unknown;
  destination?: unknown;
  distanceMeters?: unknown;
  durationSeconds?: unknown;
  coordinates?: unknown;
  provider?: unknown;
};

const coordinate = (value: unknown): MapCoordinate | null => {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const latitude = typeof v.latitude === 'number' ? v.latitude : typeof v.lat === 'number' ? v.lat : NaN;
  const longitude = typeof v.longitude === 'number' ? v.longitude : typeof v.lng === 'number' ? v.lng : NaN;
  return Number.isFinite(latitude) && Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
};

export function normalizeGooglePlace(input: unknown): ProviderPlace | null {
  if (!input || typeof input !== 'object') return null;
  const place = input as GooglePlaceLike;
  const location = coordinate(place.geometry?.location) ?? coordinate(place);
  const id = typeof place.place_id === 'string' ? place.place_id : typeof place.id === 'string' ? place.id : null;
  const name = fallbackPlaceLabel(place.name);
  if (!location || !id) return null;
  const types = Array.isArray(place.types) ? place.types.find((item): item is string => typeof item === 'string') : undefined;
  return {
    ...location, id: `google:${id}`, name,
    address: typeof place.formatted_address === 'string' ? place.formatted_address : typeof place.address === 'string' ? place.address : null,
    phone: typeof place.formatted_phone_number === 'string' ? place.formatted_phone_number : typeof place.phone === 'string' ? place.phone : null,
    website: typeof place.website === 'string' ? place.website : null,
    category: types,
    source: 'google_places',
  };
}

export function normalizeGooglePlaces(input: unknown): ProviderPlace[] {
  return Array.isArray(input) ? input.map(normalizeGooglePlace).filter((place): place is ProviderPlace => place !== null) : [];
}

export function normalizeGoogleRoute(input: unknown, fallback?: { origin: MapCoordinate; destination: MapCoordinate }): ProviderRoute | null {
  if (!input || typeof input !== 'object') return null;
  const route = input as GoogleBridgeRoute;
  const coordinates = Array.isArray(route.coordinates) ? route.coordinates.map(coordinate).filter((point): point is MapCoordinate => point !== null) : [];
  const origin = coordinate(route.origin) ?? fallback?.origin;
  const destination = coordinate(route.destination) ?? fallback?.destination;
  const distanceMeters = typeof route.distanceMeters === 'number' && route.distanceMeters >= 0 ? route.distanceMeters : NaN;
  const durationSeconds = typeof route.durationSeconds === 'number' && route.durationSeconds >= 0 ? route.durationSeconds : NaN;
  if (!origin || !destination || coordinates.length < 2 || !Number.isFinite(distanceMeters) || !Number.isFinite(durationSeconds)) return null;
  const options: RouteOptions = { traffic: 'unsupported', voiceGuidance: 'unsupported', avoidTolls: 'unsupported', avoidHighways: 'unsupported', avoidFerries: 'unsupported' };
  return { origin, destination, distanceMeters, durationSeconds, coordinates, provider: typeof route.provider === 'string' ? route.provider : 'google_webview', options };
}