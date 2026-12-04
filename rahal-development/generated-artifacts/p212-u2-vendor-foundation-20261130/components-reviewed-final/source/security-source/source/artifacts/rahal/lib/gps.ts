export type GpsPoint = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
  speed: number | null;
};

export type FilterResult =
  | { accepted: true; point: GpsPoint; distanceMeters: number; speedKmh: number }
  | { accepted: false; reason: 'invalid' | 'accuracy' | 'timestamp' | 'stationary' | 'speed' | 'inconsistent' };

const EARTH_RADIUS_METERS = 6_371_000;
const MAX_ACCURACY_METERS = 65;
const MAX_SPEED_KMH = 220;

/** Source acquisition time must be supplied, never coerced or fabricated. */
export function isValidSourceTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function haversineMeters(a: Pick<GpsPoint, 'latitude' | 'longitude'>, b: Pick<GpsPoint, 'latitude' | 'longitude'>) {
  const radians = (value: number) => (value * Math.PI) / 180;
  const latDelta = radians(b.latitude - a.latitude);
  const lonDelta = radians(b.longitude - a.longitude);
  const h = Math.sin(latDelta / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(lonDelta / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function filterGpsPoint(previous: GpsPoint | null, candidate: GpsPoint): FilterResult {
  if (!Number.isFinite(candidate.latitude) || !Number.isFinite(candidate.longitude) || Math.abs(candidate.latitude) > 90 || Math.abs(candidate.longitude) > 180) {
    return { accepted: false, reason: 'invalid' };
  }
  if (candidate.accuracy == null || !Number.isFinite(candidate.accuracy) || candidate.accuracy <= 0 || candidate.accuracy > MAX_ACCURACY_METERS) {
    return { accepted: false, reason: 'accuracy' };
  }
  if (!isValidSourceTimestamp(candidate.timestamp)) return { accepted: false, reason: 'timestamp' };
  if (!previous) return { accepted: true, point: candidate, distanceMeters: 0, speedKmh: 0 };
  const elapsedSeconds = (candidate.timestamp - previous.timestamp) / 1000;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return { accepted: false, reason: 'timestamp' };
  const distanceMeters = haversineMeters(previous, candidate);
  // A GPS point cannot prove movement inside its own combined uncertainty.
  const minimumDisplacement = Math.max(6, (previous.accuracy ?? 0) + candidate.accuracy);
  if (distanceMeters < minimumDisplacement) return { accepted: false, reason: 'stationary' };
  const speedKmh = (distanceMeters / elapsedSeconds) * 3.6;
  if (!Number.isFinite(speedKmh) || speedKmh > MAX_SPEED_KMH) return { accepted: false, reason: 'speed' };
  // When hardware reports a speed, reject points wildly inconsistent with the route-derived speed.
  if (candidate.speed != null && candidate.speed >= 0) {
    const reportedKmh = candidate.speed * 3.6;
    if (reportedKmh < 3 && speedKmh > 35) return { accepted: false, reason: 'inconsistent' };
    if (reportedKmh >= 3 && Math.abs(reportedKmh - speedKmh) > Math.max(45, reportedKmh * 2.5)) {
      return { accepted: false, reason: 'inconsistent' };
    }
  }
  return { accepted: true, point: candidate, distanceMeters, speedKmh };
}

export function qualityForAccuracy(accuracy: number | null) {
  if (accuracy == null || accuracy > MAX_ACCURACY_METERS) return 'poor' as const;
  if (accuracy > 25) return 'fair' as const;
  return 'good' as const;
}