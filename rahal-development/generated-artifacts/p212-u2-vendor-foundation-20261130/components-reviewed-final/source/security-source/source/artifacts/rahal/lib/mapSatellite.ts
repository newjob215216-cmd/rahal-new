/** Satellite imagery remains a separate adapter until a tested provider is configured. */
export type SatelliteProvider = 'none';

export const BETA_SATELLITE_PROVIDER: SatelliteProvider = 'none';

export function isSatelliteAvailable(provider: SatelliteProvider = BETA_SATELLITE_PROVIDER): boolean {
  return provider !== 'none';
}