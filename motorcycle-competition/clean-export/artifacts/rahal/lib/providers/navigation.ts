import type { MapCoordinate, ProviderCapabilitySupport } from './map.ts';
import type { RouteOptions } from './routes.ts';

export type NavigationRequest = {
  destination: MapCoordinate;
  routeOptions?: Partial<RouteOptions>;
};

export type NavigationCapability = {
  traffic: boolean;
  voiceGuidance: boolean;
  avoidance: boolean;
};

export type NavigationCapabilities = {
  gps: ProviderCapabilitySupport;
  turnInstructions: ProviderCapabilitySupport;
  reroute: ProviderCapabilitySupport;
  mapMatching: ProviderCapabilitySupport;
  nearestEndpoint: ProviderCapabilitySupport;
  waypoints: ProviderCapabilitySupport;
  cancellation: ProviderCapabilitySupport;
  retry: ProviderCapabilitySupport;
};
export type NavigationProviderCapabilities = NavigationCapabilities;

export type GpsFailureState = {
  kind: 'gps';
  reason: 'permission-denied' | 'unavailable' | 'timeout' | 'stale' | 'error';
  message?: string;
};

export type NavigationFailureState = {
  kind: 'navigation';
  reason: 'unsupported' | 'unavailable' | 'invalid-request' | 'cancelled' | 'error';
  message?: string;
};

export type NavigationProvider = {
  readonly id: string;
  readonly capabilities: NavigationCapability;
  /** Optional additive detail; the boolean capability contract is unchanged. */
  readonly support?: NavigationCapabilities;
  start(request: NavigationRequest): Promise<void>;
  stop(): Promise<void>;
  readonly controls?: import('./map.ts').ProviderRetryPolicy;
};