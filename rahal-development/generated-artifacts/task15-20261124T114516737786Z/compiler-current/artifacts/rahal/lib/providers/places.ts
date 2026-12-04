import type { MapCoordinate } from './map.ts';

export type PlaceCategory = string;

export type ProviderPlace = MapCoordinate & {
  id: string;
  name: string;
  category?: PlaceCategory;
  address?: string | null;
  phone?: string | null;
  website?: string | null;
  distanceMeters?: number;
  source?: string;
};

export type PlaceSearchRequest = {
  center: MapCoordinate;
  type?: string;
  keyword?: string;
  radiusMeters?: number;
};

export type PlacesProvider = {
  readonly id: string;
  search(request: PlaceSearchRequest): Promise<ProviderPlace[]>;
};

/** Stable UI text when a provider omits a human-readable name. */
export function fallbackPlaceLabel(name: unknown, fallback = 'Unnamed place'): string {
  return typeof name === 'string' && name.trim() ? name.trim() : fallback;
}