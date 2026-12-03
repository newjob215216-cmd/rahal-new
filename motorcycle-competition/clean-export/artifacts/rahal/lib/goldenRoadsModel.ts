export type Coordinates = { latitude: number; longitude: number };

export type GoldenRoad = {
  id: string; nameEn: string; nameAr: string; nameTr: string; region: string; city: string; governorate: string;
  category: string; motorcycleAccess: boolean; startPoint: Coordinates | null; endPoint: Coordinates | null;
  routeGeometry: { type: 'LineString'; coordinates: number[][] }; routeLengthMeters: number;
  estimatedRideTimeSeconds: number; safetyNotes: string; legalRestrictions: string;
  isPublished: true; verificationStatus: 'PUBLISHED';
};
export type GoldenRoadRegion = {
  code: string;
  nameEn: string;
  nameAr: string;
  nameTr: string;
  coverageStatus: 'HAS_VERIFIED_GOLDEN_ROAD' | 'NO_VERIFIED_GOLDEN_ROAD';
};
export function hasVerifiedPublishedGoldenRoad(regions: GoldenRoadRegion[]): boolean {
  return regions.some((region) => region.coverageStatus === 'HAS_VERIFIED_GOLDEN_ROAD');
}
export function riderVisibleGoldenRoadRegions(regions: GoldenRoadRegion[]): GoldenRoadRegion[] {
  return regions.filter((region) => region.coverageStatus === 'HAS_VERIFIED_GOLDEN_ROAD');
}
function validPoint(value: unknown): value is Coordinates {
  if (!value || typeof value !== 'object') return false;
  const p = value as Coordinates;
  return Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180;
}
export function normalizeGoldenRoad(value: unknown): GoldenRoad | null {
  if (!value || typeof value !== 'object') return null;
  const r = value as Record<string, unknown>; const geometry = r.routeGeometry as Record<string, unknown> | undefined;
  if (typeof r.id !== 'string' || typeof r.nameEn !== 'string' || typeof r.nameAr !== 'string' || typeof r.nameTr !== 'string' ||
      typeof r.region !== 'string' || typeof r.city !== 'string' || typeof r.governorate !== 'string' ||
      r.isPublished !== true || r.verificationStatus !== 'PUBLISHED' || r.motorcycleAccess !== true ||
      !validPoint(r.startPoint) || !validPoint(r.endPoint) ||
      typeof r.routeLengthMeters !== 'number' || r.routeLengthMeters <= 0 ||
      typeof r.estimatedRideTimeSeconds !== 'number' || r.estimatedRideTimeSeconds <= 0 ||
       !geometry || geometry.type !== 'LineString' || !Array.isArray(geometry.coordinates) || geometry.coordinates.length < 2 ||
      geometry.coordinates.some((p) => !Array.isArray(p) || p.length !== 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || Math.abs(p[0]) > 180 || Math.abs(p[1]) > 90)) return null;
  const coordinates = geometry.coordinates as number[][];
  const [first, last] = [coordinates[0], coordinates[coordinates.length - 1]];
  if (Math.abs(first[0] - r.startPoint.longitude) > .01 || Math.abs(first[1] - r.startPoint.latitude) > .01 ||
      Math.abs(last[0] - r.endPoint.longitude) > .01 || Math.abs(last[1] - r.endPoint.latitude) > .01 ||
       new Set(coordinates.map((p) => JSON.stringify(p))).size < 2) return null;
  return { id: r.id, nameEn: r.nameEn, nameAr: r.nameAr, nameTr: r.nameTr, region: r.region, city: r.city, governorate: r.governorate,
    category: typeof r.category === 'string' ? r.category : '', motorcycleAccess: r.motorcycleAccess === true,
    startPoint: r.startPoint, endPoint: r.endPoint,
    routeGeometry: { type: 'LineString', coordinates: geometry.coordinates as number[][] },
    routeLengthMeters: typeof r.routeLengthMeters === 'number' ? r.routeLengthMeters : 0,
    estimatedRideTimeSeconds: typeof r.estimatedRideTimeSeconds === 'number' ? r.estimatedRideTimeSeconds : 0,
     safetyNotes: typeof r.safetyNotes === 'string' ? r.safetyNotes : '', legalRestrictions: typeof r.legalRestrictions === 'string' ? r.legalRestrictions : '',
     isPublished: true, verificationStatus: 'PUBLISHED' };
}
export function roadCoordinates(road: GoldenRoad): Coordinates[] {
  return road.routeGeometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude }));
}
function distanceMeters(a: Coordinates, b: Coordinates): number {
  const radians = Math.PI / 180;
  const lat = (b.latitude - a.latitude) * radians;
  const lon = (b.longitude - a.longitude) * radians;
  const h = Math.sin(lat / 2) ** 2 + Math.cos(a.latitude * radians) * Math.cos(b.latitude * radians) * Math.sin(lon / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function nearestRoadEndpoint(road: GoldenRoad, from: Coordinates | null): Coordinates {
  const points = [road.startPoint, road.endPoint].filter((point): point is Coordinates => point !== null);
  if (!from || points.length === 0) return points[0] ?? roadCoordinates(road)[0];
  return points.reduce((best, point) => distanceMeters(point, from) < distanceMeters(best, from) ? point : best, points[0]);
}
export function sortGoldenRoadsByDistance(roads: GoldenRoad[], from: Coordinates | null): GoldenRoad[] {
  if (!from) return [...roads];
  return [...roads].sort((a, b) => {
    const distance = (road: GoldenRoad) => distanceMeters(nearestRoadEndpoint(road, from), from);
    return distance(a) - distance(b);
  });
}