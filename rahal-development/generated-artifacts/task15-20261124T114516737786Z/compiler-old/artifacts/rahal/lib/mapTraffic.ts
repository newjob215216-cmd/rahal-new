/** Traffic remains a separate adapter until a licensed live provider is configured. */
export type TrafficProvider = 'none';

export const BETA_TRAFFIC_PROVIDER: TrafficProvider = 'none';

export function isTrafficAvailable(provider: TrafficProvider = BETA_TRAFFIC_PROVIDER): boolean {
  return provider !== 'none';
}