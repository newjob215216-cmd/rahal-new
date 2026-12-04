import { isValidSourceTimestamp, type GpsPoint } from './gps.ts';

export type LocationSample = GpsPoint;
export type LocationConsumer = 'map' | 'ride' | 'navigation';
export type LocationPriority = 'balanced' | 'high';

export const LOCATION_SPEED_THRESHOLD_KMH = 35;

export function normalizeLocationSample(input: {
  latitude?: number;
  longitude?: number;
  accuracy?: number | null;
  timestamp?: number;
  speed?: number | null;
}): LocationSample | null {
  const latitude = Number(input.latitude);
  const longitude = Number(input.longitude);
  const accuracy = input.accuracy == null ? null : Number(input.accuracy);
  const timestamp = input.timestamp;
  if (!isValidSourceTimestamp(timestamp)) return null;
  const speed = input.speed == null ? null : Number(input.speed);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) return null;
  return {
    latitude,
    longitude,
    accuracy: accuracy != null && Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : null,
    timestamp,
    speed: speed != null && Number.isFinite(speed) && speed >= 0 ? speed : null,
  };
}

/** Time-independent EWMA, useful for deterministic location and UI tests. */
export function ewma(previous: number | null, next: number, alpha = 0.35): number {
  if (!Number.isFinite(next)) return previous ?? 0;
  const weight = Math.min(1, Math.max(0, alpha));
  return previous == null ? next : previous + weight * (next - previous);
}

export function calculateSmoothedSpeedKmh(
  previous: number | null,
  sample: Pick<LocationSample, 'speed'>,
  alpha = 0.35,
): number {
  return ewma(previous, Math.max(0, (sample.speed ?? 0) * 3.6), alpha);
}

export function applySpeedHysteresis(
  high: boolean,
  speedKmh: number,
  threshold = LOCATION_SPEED_THRESHOLD_KMH,
  margin = 5,
): boolean {
  if (!Number.isFinite(speedKmh)) return high;
  return high ? speedKmh > threshold - margin : speedKmh >= threshold + margin;
}

export const speedHysteresis = applySpeedHysteresis;