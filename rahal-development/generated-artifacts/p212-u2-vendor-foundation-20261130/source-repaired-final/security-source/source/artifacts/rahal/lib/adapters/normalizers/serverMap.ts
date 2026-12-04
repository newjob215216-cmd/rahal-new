import type { MapPlace, MapRouteResponse } from '@workspace/api-client-react';
import { fallbackPlaceLabel, type ProviderPlace } from '../../providers/places.ts';
import type { ProviderRoute } from '../../providers/routes.ts';

export function normalizeServerPlace(place: MapPlace): ProviderPlace | null {
  if (!place || !place.id?.trim() ||
      !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) return null;
  return { ...place, name: fallbackPlaceLabel(place.name), source: place.source ?? 'server' };
}

export function normalizeServerPlaces(places: MapPlace[]): ProviderPlace[] {
  return Array.isArray(places) ? places.map(normalizeServerPlace).filter((place): place is ProviderPlace => place !== null) : [];
}

export function normalizeServerRoute(route: MapRouteResponse): ProviderRoute | null {
  if (!route || !Array.isArray(route.coordinates) || route.coordinates.length < 2 ||
      !Number.isFinite(route.distanceMeters) || !Number.isFinite(route.durationSeconds)) return null;
  return {
    origin: route.origin, destination: route.destination, distanceMeters: route.distanceMeters,
    durationSeconds: route.durationSeconds, coordinates: route.coordinates, provider: route.provider,
    options: { traffic: 'unsupported', voiceGuidance: 'unsupported', avoidTolls: 'unsupported', avoidHighways: 'unsupported', avoidFerries: 'unsupported' },
  };
}