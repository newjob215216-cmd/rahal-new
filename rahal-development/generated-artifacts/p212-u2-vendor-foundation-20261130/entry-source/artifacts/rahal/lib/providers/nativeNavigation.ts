/**
 * Native Navigation SDK adapter.
 *
 * SDK types stop at this module; the rest of RAHAL consumes provider-neutral
 * navigation contracts.  The 0.16.3 SDK supports two-wheeler routing, but
 * Google may reject it for a region, so callers must retain the driving
 * fallback in their resolved travel mode.
 */
import {
  TravelMode,
  type NavigationController,
  type TimeAndDistance,
  type Waypoint,
} from '@googlemaps/react-native-navigation-sdk';
import type { NavigationProvider, NavigationRequest } from './navigation.ts';

export const nativeNavigationProvider: NavigationProvider = {
  id: 'google-navigation-sdk-native',
  capabilities: { traffic: true, voiceGuidance: true, avoidance: true },
  async start(request: NavigationRequest) {
    // A controller is supplied by NavigationView's NavigationProvider at the
    // component boundary. This adapter intentionally never starts GPS itself.
    void request;
  },
  async stop() {
    // Lifecycle is owned by useNavigationController and Phase 17.
  },
};

export function waypointForRequest(request: NavigationRequest): Waypoint {
  return {
    position: { lat: request.destination.latitude, lng: request.destination.longitude },
    vehicleStopover: true,
  };
}

export function nativeTravelMode(mode: NavigationRequest['routeOptions'] extends { travelMode?: infer T } ? T : never): TravelMode {
  return mode === 'motorcycle' ? TravelMode.TWO_WHEELER : TravelMode.DRIVING;
}

export function canonicalNavigationSummary(value: TimeAndDistance) {
  return {
    distanceMeters: value.meters,
    durationSeconds: value.seconds,
  };
}

export type NativeNavigationController = NavigationController;