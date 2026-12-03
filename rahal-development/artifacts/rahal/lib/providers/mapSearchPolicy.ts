import type { MapGeocodeResult, MapPlace } from '@workspace/api-client-react';

/** Guest search must remain on the anonymous public-search contract. */
export function shouldUseAuthenticatedGeocoding(isGuestMode: boolean): boolean {
  return !isGuestMode;
}

/** Ordinary destinations deliberately have no service category or verification claim. */
export function geocodeResultsToPlaces(results: MapGeocodeResult[]): MapPlace[] {
  return results.map((result) => ({
    id: `geocode:${result.source}:${result.id}`,
    name: result.name,
    latitude: result.latitude,
    longitude: result.longitude,
    address: result.address,
    source: result.source,
  }));
}

/** Service/workshop search remains authoritative; geocoding only fills empty results. */
export function chooseTextSearchResults(servicePlaces: MapPlace[], destinationPlaces: MapPlace[]): MapPlace[] {
  return servicePlaces.length > 0 ? servicePlaces : destinationPlaces;
}