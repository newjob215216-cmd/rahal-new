import type { GpsPoint } from './gps.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validate a batch of raw Expo Location samples without rejecting the rest of
 * the batch when an individual sample is malformed.
 */
export function validateGpsBatch(input: unknown): GpsPoint[] {
  if (!Array.isArray(input)) return [];

  const points: GpsPoint[] = [];
  for (const entry of input) {
    if (!isRecord(entry) || !isRecord(entry.coords)) continue;

    const { latitude, longitude, accuracy, speed } = entry.coords;
    const timestamp = entry.timestamp;
    if (
      typeof latitude !== 'number' ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      typeof longitude !== 'number' ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180 ||
      typeof timestamp !== 'number' ||
      !Number.isFinite(timestamp) ||
      timestamp <= 0
    ) {
      continue;
    }

    if (accuracy !== null && (typeof accuracy !== 'number' || !Number.isFinite(accuracy) || accuracy <= 0)) {
      continue;
    }
    points.push({
      latitude,
      longitude,
      accuracy,
      timestamp,
      // Some native providers use -1 for unknown speed. Distance is based on
      // position, so keep the usable fix without trusting that speed value.
      speed: typeof speed === 'number' && Number.isFinite(speed) && speed >= 0 ? speed : null,
    });
  }

  return points;
}