/** Provider-neutral map primitives. Provider SDK types must not cross this boundary. */
import { isCoordinates, type Coordinates } from '../mapDomain.ts';

export type MapTheme = 'day' | 'night' | 'satellite';
export type MapCoordinate = Coordinates;

export type MapAvailability = {
  search: boolean;
  nearby: boolean;
  routing: boolean;
  tiles: boolean;
};

/** Support is deliberately tri-state: an SDK may know a feature but be offline. */
export type ProviderCapabilitySupport = 'supported' | 'unsupported' | 'unavailable';

export type MapCapabilities = {
  rendering: ProviderCapabilitySupport;
  basemap: ProviderCapabilitySupport;
  geocode: ProviderCapabilitySupport;
  reverseGeocode: ProviderCapabilitySupport;
  search: ProviderCapabilitySupport;
};
export type MapProviderCapabilities = MapCapabilities;

export type MapFailureState =
  | { kind: 'basemap'; reason: 'unsupported' | 'unavailable' | 'error'; message?: string }
  | { kind: 'search'; reason: 'unsupported' | 'unavailable' | 'error'; message?: string };

export type ProviderOperationState = 'idle' | 'pending' | 'succeeded' | 'failed' | 'cancelled';
export type ProviderRetryPolicy = {
  readonly retry?: () => Promise<void>;
  readonly cancel?: () => void;
};

export type MapProvider = {
  readonly id: string;
  readonly availability: MapAvailability;
  /** Optional additive detail; availability remains the legacy contract. */
  readonly capabilities?: MapCapabilities;
};

export function isMapCoordinate(value: unknown): value is MapCoordinate {
  return isCoordinates(value);
}