import type { Coordinates, ResolvedTravelMode, Route } from '../mapDomain.ts';
export type NativeRouteStatus = 'OK' | 'NO_ROUTE_FOUND' | 'NETWORK_ERROR' | 'QUOTA_CHECK_FAILED' | 'ROUTE_CANCELED' | 'LOCATION_DISABLED' | 'LOCATION_UNKNOWN' | 'WAYPOINT_ERROR' | 'INVALID_PLACE_ID' | 'DUPLICATE_WAYPOINTS_ERROR' | 'UNKNOWN';

export type RouteDecision = { ok: true; fallback: false } | { ok: true; fallback: true; reason: 'unavailable' } | { ok: false; reason: string };
export type RouteMetrics = { distanceMeters: number; durationSeconds: number };

/** Provider metrics are authoritative; never substitute straight-line distance. */
export function chooseRouteByMetrics<T>(routes: Array<{ endpoint: T; value: RouteMetrics }>): T | null {
  const usable = routes.filter(({ value }) =>
    Number.isFinite(value.distanceMeters) && value.distanceMeters >= 0 &&
    Number.isFinite(value.durationSeconds) && value.durationSeconds >= 0,
  );
  if (!usable.length) return null;
  usable.sort((a, b) => a.value.distanceMeters - b.value.distanceMeters || a.value.durationSeconds - b.value.durationSeconds);
  return usable[0].endpoint;
}

/** Only regional two-wheeler unavailability is eligible for a driving retry. */
export function classifyNativeRouteStatus(status: string): RouteDecision {
  if (status === 'OK') return { ok: true, fallback: false };
  if (status === 'NO_ROUTE_FOUND') return { ok: true, fallback: true, reason: 'unavailable' };
  return { ok: false, reason: status };
}

export function flattenNativeSegments(
  segments: ReadonlyArray<{ segmentLatLngList?: ReadonlyArray<{ lat?: number; lng?: number }> }>,
): Coordinates[] | null {
  const result: Coordinates[] = [];
  for (const segment of segments) {
    for (const point of segment.segmentLatLngList ?? []) {
      if (typeof point.lat !== 'number' || typeof point.lng !== 'number' ||
          !Number.isFinite(point.lat) || !Number.isFinite(point.lng) ||
          Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180) return null;
      const next = { latitude: point.lat, longitude: point.lng };
      const previous = result[result.length - 1];
      if (!previous || previous.latitude !== next.latitude || previous.longitude !== next.longitude) result.push(next);
    }
  }
  return result.length >= 2 ? result : null;
}

export function resolveNativeRouteMode(fallback: boolean): ResolvedTravelMode {
  return fallback
    ? { mode: 'driving', requestedMode: 'motorcycle', source: 'fallback', fallbackReason: 'unavailable' }
    : { mode: 'motorcycle', requestedMode: 'motorcycle', source: 'requested' };
}

export function applyNativeMetrics(route: Route, distanceMeters: number, durationSeconds: number): Route {
  return route.providerManaged
    ? { ...route, distanceMeters, durationSeconds, metricsPending: false }
    : route;
}