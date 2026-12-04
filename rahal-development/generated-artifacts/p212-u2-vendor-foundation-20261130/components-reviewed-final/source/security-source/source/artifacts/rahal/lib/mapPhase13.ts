import type { MapPlace, MapPlaceCategory } from '@workspace/api-client-react';

export type Coordinates = { latitude: number; longitude: number };
export type LocationState = 'idle' | 'loading' | 'granted' | 'inaccurate' | 'denied' | 'unavailable';

/** The API's six supported map categories, kept in one stable UI order. */
export const MAP_CATEGORIES = [
  'fuel',
  'motorcycle_workshop',
  'motorcycle_wash',
  'motorcycle_dealer',
  'parts_store',
  'manufacturer_branch',
] as const satisfies readonly MapPlaceCategory[];

export const NEARBY_RADIUS_METERS = 8_000;

export function classifyWebLocationCapability(
  geolocation: unknown,
): Extract<LocationState, 'idle' | 'unavailable'> {
  return geolocation ? 'idle' : 'unavailable';
}

export function classifyNativeProvider(
  provider: { locationServicesEnabled?: boolean; gpsAvailable?: boolean } | null | undefined,
): Extract<LocationState, 'granted' | 'unavailable'> {
  return provider?.locationServicesEnabled === true && provider.gpsAvailable !== false
    ? 'granted'
    : 'unavailable';
}

export function formatRouteDistance(distanceMeters: number): string {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) return '—';
  return distanceMeters >= 1_000
    ? `${(distanceMeters / 1_000).toFixed(distanceMeters >= 100_000 ? 0 : 1)} km`
    : `${Math.round(distanceMeters)} m`;
}

export function formatRouteDuration(durationSeconds: number): string {
  if (!Number.isFinite(durationSeconds) || durationSeconds < 0) return '—';
  const minutes = Math.round(durationSeconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function isVerifiedWorkshop(place: Pick<MapPlace, 'category' | 'source' | 'verificationStatus'>): boolean {
  return place.category === 'motorcycle_workshop' &&
    place.source === 'phase12_workshop' &&
    place.verificationStatus === 'VERIFIED';
}

/** Map coordinates are deliberately session-only; callers must not persist them. */
export function shouldPersistMapCoordinates(): false {
  return false;
}