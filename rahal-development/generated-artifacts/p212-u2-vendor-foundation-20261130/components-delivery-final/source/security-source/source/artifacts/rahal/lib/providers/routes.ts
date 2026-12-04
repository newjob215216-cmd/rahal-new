import type { MapCoordinate, ProviderCapabilitySupport } from './map.ts';

/** A capability is explicit so a consumer cannot silently enable an unsupported option. */
export type RouteOptionSupport = 'supported' | 'unsupported' | 'unavailable';
export type RouteOptions = {
  traffic: RouteOptionSupport;
  voiceGuidance: RouteOptionSupport;
  avoidTolls: RouteOptionSupport;
  avoidHighways: RouteOptionSupport;
  avoidFerries: RouteOptionSupport;
};

export type RouteCapabilities = {
  geometry: ProviderCapabilitySupport;
  eta: ProviderCapabilitySupport;
  distance: ProviderCapabilitySupport;
  turnInstructions: ProviderCapabilitySupport;
  reroute: ProviderCapabilitySupport;
  mapMatching: ProviderCapabilitySupport;
  nearestEndpoint: ProviderCapabilitySupport;
  waypoints: ProviderCapabilitySupport;
  cancellation: ProviderCapabilitySupport;
  retry: ProviderCapabilitySupport;
};
export type RoutesProviderCapabilities = RouteCapabilities;

export type RoutingFailureState = {
  kind: 'routing';
  reason: 'unsupported' | 'unavailable' | 'invalid-request' | 'network' | 'cancelled' | 'error';
  message?: string;
};

export type RouteRequest = {
  origin: MapCoordinate;
  destination: MapCoordinate;
  options?: Partial<RouteOptions>;
};

export type ProviderRoute = {
  origin: MapCoordinate;
  destination: MapCoordinate;
  distanceMeters: number;
  durationSeconds: number;
  coordinates: MapCoordinate[];
  provider: string;
  options: RouteOptions;
};

export type RoutesProvider = {
  readonly id: string;
  readonly options: RouteOptions;
  readonly capabilities?: RouteCapabilities;
  route(request: RouteRequest): Promise<ProviderRoute>;
  readonly controls?: import('./map.ts').ProviderRetryPolicy;
};