import type { MapMetadata } from '@workspace/api-client-react';

export type ClientMapStack = 'default' | 'beta';
export type NativeBuildProfile = 'google-default' | 'maplibre-beta';
export type ClientMapRenderer = 'google' | 'raster' | 'maplibre';
export type CapabilitySupport = 'supported' | 'unsupported' | 'unavailable';
export type BetaMapCapabilities = {
  routePreview: CapabilitySupport;
  routeGeometry: CapabilitySupport;
  distance: CapabilitySupport;
  eta: CapabilitySupport;
  turnInstructions: CapabilitySupport;
  rerouting: CapabilitySupport;
  mapMatching: CapabilitySupport;
  waypoints: CapabilitySupport;
  nearestSuitableEndpoint: CapabilitySupport;
  reverseGeocoding: CapabilitySupport;
  forwardGeocoding: CapabilitySupport;
  guidance: CapabilitySupport;
  cancellation: CapabilitySupport;
  retry: CapabilitySupport;
};

export type MapConfiguration = {
  stack: ClientMapStack;
  renderer: ClientMapRenderer;
  basemap: string;
  search: string;
  nearby: string;
  routing: string;
  guidance: string;
  mismatch: boolean;
  serverProviderStack: 'osm' | 'photon-valhalla' | 'unknown';
  betaCapabilities: BetaMapCapabilities;
};

/** The beta stack is opt-in; all other builds retain the Google/raster paths. */
export function getClientMapStack(value: unknown = typeof process !== 'undefined' ? process.env.EXPO_PUBLIC_MAP_STACK : undefined): ClientMapStack {
  return value === 'beta' ? 'beta' : 'default';
}

/** Native binaries are authoritative; an env flag must not cross profiles. */
export function getNativeMapStack(profile: unknown): ClientMapStack | null {
  if (profile === 'maplibre-beta') return 'beta';
  if (profile === 'google-default') return 'default';
  return null;
}

export function getMapConfiguration(
  metadata: MapMetadata | null,
  platform: 'web' | 'native',
  stack: ClientMapStack = getClientMapStack(),
): MapConfiguration {
  const providerStack = metadata?.providerStack;
  const beta = stack === 'beta';
  const renderer = beta ? 'maplibre' : platform === 'native' ? 'google' : 'raster';
  const routeAvailability: CapabilitySupport = !metadata
    ? 'unavailable'
    : metadata.availability.routing ? 'supported' : 'unavailable';
  const capability = (value: boolean | undefined): CapabilitySupport =>
    metadata === null ? 'unavailable' : value === true ? 'supported' : 'unsupported';
  return {
    stack,
    renderer,
    basemap: beta ? metadata ? `${metadata.tileKind} tiles (${metadata.attribution})` : 'Vector basemap (server metadata pending)' : platform === 'native' ? 'Google Maps' : 'OSM raster tiles',
    search: !metadata ? 'Unknown' : metadata.availability.search ? metadata.providers.search : 'Unavailable',
    nearby: !metadata ? 'Unknown' : metadata.availability.nearby ? metadata.providers.nearby : 'Unavailable',
    routing: !metadata ? 'Unknown' : metadata.availability.routing ? metadata.providers.routing : 'Unavailable',
    guidance: beta ? 'Unsupported (preview only)' : platform === 'native' ? metadata?.providers.guidance === 'none' ? 'Google Navigation' : metadata?.providers.guidance ?? 'Unavailable' : 'Preview only',
    mismatch: beta && metadata !== null && metadata.providers.routing.toLowerCase() !== 'valhalla',
    serverProviderStack: providerStack ?? 'unknown',
    betaCapabilities: {
      routePreview: routeAvailability,
      routeGeometry: routeAvailability,
      distance: routeAvailability,
      eta: routeAvailability,
      turnInstructions: capability(metadata?.capabilities.turnInstructions),
      rerouting: 'unsupported',
      mapMatching: 'unsupported',
      waypoints: capability(metadata?.capabilities.waypoints),
      nearestSuitableEndpoint: capability(metadata?.capabilities.nearestSuitableEndpoint),
      reverseGeocoding: capability(metadata?.capabilities.reverseGeocoding),
      forwardGeocoding: capability(metadata?.capabilities.forwardGeocoding),
      guidance: 'unsupported',
      cancellation: capability(metadata?.capabilities.cancellation),
      retry: 'unsupported',
    },
  };
}