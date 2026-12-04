import type { Coordinates } from './goldenRoadsModel';

/**
 * Development-only provider sample. Geometry is fetched at runtime from a
 * bounded Valhalla request; this is not a Golden Road or legality claim.
 * © OpenStreetMap contributors (https://www.openstreetmap.org/copyright).
 */
export const DEV_GOLDEN_ROAD_FIXTURE_ID = 'dev-valhalla-amman-preview';
export const DEV_GOLDEN_ROAD_FIXTURE_SOURCE = 'Valhalla / OpenStreetMap contributors';
export const DEV_GOLDEN_ROAD_FIXTURE_OBSERVED_AT = '2026-09-23';
const requestStart = { latitude: 31.9539, longitude: 35.9106 };
const requestEnd = { latitude: 31.9632, longitude: 35.9304 };

export type DevGoldenRoadFixture = {
  id: string; label: string; coordinates: Coordinates[];
  startPoint: Coordinates; endPoint: Coordinates; source: string;
  observedAt: string; unverified: true;
};

export const DEV_GOLDEN_ROAD_FIXTURE: DevGoldenRoadFixture = {
  id: DEV_GOLDEN_ROAD_FIXTURE_ID,
  label: 'DEV ONLY · Valhalla road preview · UNVERIFIED',
  coordinates: [], startPoint: requestStart, endPoint: requestEnd,
  source: DEV_GOLDEN_ROAD_FIXTURE_SOURCE, observedAt: DEV_GOLDEN_ROAD_FIXTURE_OBSERVED_AT,
  unverified: true,
};

function decodePolyline6(encoded: string): Coordinates[] {
  let index = 0, latitude = 0, longitude = 0;
  const output: Coordinates[] = [];
  const next = () => {
    let result = 0, shift = 0, byte = 0;
    do {
      if (index >= encoded.length) throw new Error('Invalid development fixture geometry');
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift; shift += 5;
    } while (byte >= 0x20);
    return (result & 1) ? ~(result >> 1) : result >> 1;
  };
  while (index < encoded.length) {
    latitude += next(); longitude += next();
    output.push({ latitude: latitude / 1e6, longitude: longitude / 1e6 });
  }
  if (output.length < 2) throw new Error('Development fixture has no route geometry');
  return output;
}

export async function loadDevGoldenRoadFixture(): Promise<DevGoldenRoadFixture> {
  const params = new URLSearchParams({ json: JSON.stringify({
    locations: [{ lat: requestStart.latitude, lon: requestStart.longitude }, { lat: requestEnd.latitude, lon: requestEnd.longitude }],
    costing: 'motorcycle', units: 'kilometers', shape_format: 'polyline6', generalize: 1,
  }) });
  const response = await fetch(`https://valhalla1.openstreetmap.de/route?${params}`);
  if (!response.ok) throw new Error(`Development fixture provider unavailable (${response.status})`);
  const body = await response.json() as { trip?: { legs?: Array<{ shape?: string }> } };
  const shape = body.trip?.legs?.map((leg) => leg.shape).filter((value): value is string => Boolean(value)).join('');
  if (!shape) throw new Error('Development fixture provider returned no route geometry');
  const coordinates = decodePolyline6(shape);
  return { ...DEV_GOLDEN_ROAD_FIXTURE, coordinates, startPoint: coordinates[0], endPoint: coordinates.at(-1)! };
}

export function nearestDevFixtureEndpoint(from: Coordinates | null): Coordinates {
  if (!from) return DEV_GOLDEN_ROAD_FIXTURE.startPoint;
  const distance = (point: Coordinates) => (point.latitude - from.latitude) ** 2 + (point.longitude - from.longitude) ** 2;
  return distance(DEV_GOLDEN_ROAD_FIXTURE.startPoint) <= distance(DEV_GOLDEN_ROAD_FIXTURE.endPoint)
    ? DEV_GOLDEN_ROAD_FIXTURE.startPoint : DEV_GOLDEN_ROAD_FIXTURE.endPoint;
}

export function devGoldenRoadFixtureEnabled(
  platform: 'web' | 'ios' | 'android', betaNative: boolean,
  dev = typeof __DEV__ !== 'undefined' && __DEV__,
  value = typeof process !== 'undefined' ? process.env.EXPO_PUBLIC_MAP_DEV_GOLDEN_ROAD_FIXTURE : undefined,
): boolean {
  return platform !== 'web' && betaNative && dev && value === '1';
}