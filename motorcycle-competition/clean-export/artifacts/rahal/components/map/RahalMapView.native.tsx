/**
 * Native map implementation.
 *
 * This file deliberately uses the Navigation SDK's native surface.  In
 * particular, route geometry is not reconstructed here: NavigationView owns
 * rendering the route and the SDK's canonical distance/time events are the
 * only route metrics exposed to the domain.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  NavigationProvider,
  NavigationView,
  MapViewType,
  NavigationNightMode,
  NavigationUIEnabledPreference,
  TaskRemovedBehavior,
  TravelMode,
  useNavigation,
  NavigationSessionStatus,
  RouteStatus,
} from '@googlemaps/react-native-navigation-sdk';
import type { NavigationViewController, MapViewController } from '@googlemaps/react-native-navigation-sdk';
import type { MapMetadata, MapPlace } from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import type { Coordinates, GoldenStreet } from '@/constants/goldenStreets';
import { roadCoordinates, type GoldenRoad } from '@/lib/goldenRoads';
import { NEON_RED } from '@/constants/colors';
import { chooseRouteByMetrics, classifyNativeRouteStatus, flattenNativeSegments } from '@/lib/providers/nativeNavigationPolicy';
import { isFatalNativeModuleError } from '@/lib/providers/nativeNavigationAvailability';

type Props = {
  theme: 'night' | 'day' | 'satellite';
  places: MapPlace[];
  goldenStreets: GoldenStreet[];
  showGoldenStreets: boolean;
  focusedGoldenStreet: GoldenStreet | null;
  goldenRoads?: GoldenRoad[];
  showGoldenRoads?: boolean;
  focusedGoldenRoad?: GoldenRoad | null;
  onSelectGoldenRoad?: (road: GoldenRoad) => void;
  focusPoint: Coordinates | null;
  routeCoordinates: Coordinates[] | null;
  hasLocation: boolean;
  locationPoint: Coordinates | null;
  metadata: MapMetadata | null;
  configurationState: 'loading' | 'ready' | 'unavailable';
  onSelect: (place: MapPlace) => void;
  onLocate: () => void;
  onSelectGoldenStreet: (street: GoldenStreet) => void;
  placeSearchRequest?: { key: number; type: string; keyword?: string } | null;
  routeRequest?: { key: number; origin: Coordinates | null; destination: Coordinates; comparison?: { start: Coordinates; end: Coordinates } } | null;
  onPlacesResult?: (places: MapPlace[]) => void;
  onPlacesLoading?: (loading: boolean) => void;
  onPlacesError?: (status: string) => void;
  onRouteResult?: (summary: { key: number; origin: Coordinates | null; distanceMeters: number; durationSeconds: number; coordinates: Coordinates[] }) => void;
  onRouteError?: () => void;
  onRoutePrepared?: (summary: { key: number; origin: Coordinates | null; destination?: Coordinates; status: string; providerManaged: true; coordinates: Coordinates[]; travelMode: 'motorcycle' | 'driving'; distanceMeters?: number; durationSeconds?: number; fallbackReason?: 'unsupported' | 'unavailable' }) => void;
  trafficEnabled?: boolean;
  guidanceActive?: boolean;
  onGuidanceStateChange?: (active: boolean) => void;
  guidanceAction?: 'start' | 'stop' | null;
  onArrival?: () => void;
  onRerouting?: () => void;
};

const valid = (point: Coordinates | null | undefined): point is Coordinates =>
  Boolean(point && Number.isFinite(point.latitude) && Number.isFinite(point.longitude));

/** Only a missing linked native module/build is fatal to the map surface. */
function NativeNavigationMap(props: Props) {
  // Google Navigation SDK's private navigator location source cannot consume
  // Expo's watcher. RAHAL does not create a second watcher or feed SDK
  // samples into Phase 17; the shared controller remains sole mileage
  // authority. The map lease is released while SDK guidance is active.
  const colors = useColors();
  const { t, rtl } = useLocalization();
  const controllerRef = useRef<NavigationViewController | null>(null);
  const mapControllerRef = useRef<MapViewController | null>(null);
  const [mapController, setMapController] = useState<MapViewController | null>(null);
  const roadOverlayIds = useRef<string[]>([]);
  const roadMarkerIds = useRef<string[]>([]);
  const [sdkError, setSdkError] = useState<string | null>(null);
  const [customManeuverUnsupported, setCustomManeuverUnsupported] = useState(false);
  const guidanceActive = useRef(false);
  const guidanceGeneration = useRef(0);
  const callbacks = useRef(props);
  const currentRequest = useRef(props.routeRequest);
  callbacks.current = props;
  currentRequest.current = props.routeRequest;

  useEffect(() => {
    const controller = mapController;
    if (!controller) return;
    let active = true;
    const removeExisting = () => {
      roadOverlayIds.current.forEach((id) => controller.removePolyline(id));
      roadMarkerIds.current.forEach((id) => controller.removeMarker(id));
      roadOverlayIds.current = [];
      roadMarkerIds.current = [];
    };
    removeExisting();
    if (!props.showGoldenRoads) return;
    const roads = props.goldenRoads ?? [];
    void Promise.all(roads.map(async (road) => {
      const points = roadCoordinates(road).map((point) => ({ lat: point.latitude, lng: point.longitude }));
      if (points.length < 2) return;
      const selected = props.focusedGoldenRoad?.id === road.id;
      const line = await controller.addPolyline({
        id: `golden-road:${road.id}`,
        points,
        color: '#D4AF37',
        width: selected ? 10 : 6,
        visible: true,
      });
      if (!active) controller.removePolyline(line.id);
      else roadOverlayIds.current.push(line.id);
      for (const [kind, point] of [['start', road.startPoint], ['end', road.endPoint] ] as const) {
        if (!point) continue;
        const marker = await controller.addMarker({
          id: `golden-road:${road.id}:${kind}`,
          position: { lat: point.latitude, lng: point.longitude },
          title: kind === 'start' ? 'Start' : 'End',
          visible: true,
        });
        if (!active) controller.removeMarker(marker.id);
        else roadMarkerIds.current.push(marker.id);
      }
    })).catch(() => undefined);
    return () => { active = false; removeExisting(); };
  }, [mapController, props.goldenRoads, props.showGoldenRoads, props.focusedGoldenRoad]);
  const {
    navigationController,
    setOnStartGuidance,
    setOnArrival,
    setOnRouteChanged,
    setOnReroutingRequestedByOffRoute,
    setOnRemainingTimeOrDistanceChanged,
    setOnTurnByTurn,
    removeAllListeners,
  } = useNavigation();

  useEffect(() => {
    guidanceGeneration.current += 1;
    guidanceActive.current = false;
    setSdkError(null);
  }, [props.routeRequest?.key]);

  const emitMetrics = useCallback(async () => {
    const request = currentRequest.current;
    if (!request || !guidanceActive.current) return;
    try {
      const metrics = await navigationController.getCurrentTimeAndDistance();
      if (Number.isFinite(metrics.meters) && Number.isFinite(metrics.seconds)) {
        // The SDK renders geometry itself. An empty geometry is intentional.
      callbacks.current.onRouteResult?.({
          key: request.key,
          origin: request.origin,
          distanceMeters: metrics.meters,
          durationSeconds: metrics.seconds,
          coordinates: [],
        });
      }
    } catch {
      callbacks.current.onRouteError?.();
    }
  }, [navigationController]);

  useEffect(() => {
    let active = true;
    setOnArrival(() => {
      guidanceActive.current = false;
      const generation = guidanceGeneration.current;
      void navigationController.stopGuidance().catch(() => undefined)
        .then(() => navigationController.clearDestinations().catch(() => undefined))
        .then(() => {
          if (generation !== guidanceGeneration.current) return;
          callbacks.current.onGuidanceStateChange?.(false);
          callbacks.current.onArrival?.();
        });
    });
    setOnStartGuidance(() => {
      guidanceActive.current = true;
      guidanceGeneration.current += 1;
      callbacks.current.onGuidanceStateChange?.(true);
    });
    setOnRouteChanged(() => { void emitMetrics(); });
    setOnReroutingRequestedByOffRoute(() => {
      callbacks.current.onRerouting?.();
      void emitMetrics();
    });
    setOnRemainingTimeOrDistanceChanged((metrics) => {
      const request = currentRequest.current;
      if (!guidanceActive.current || !request) return;
      callbacks.current.onRouteResult?.({
        key: request.key,
        origin: request.origin,
        distanceMeters: metrics.meters,
        durationSeconds: metrics.seconds,
        coordinates: [],
      });
    });
    setOnTurnByTurn(() => { setCustomManeuverUnsupported(true); /* SDK UI owns maneuver rendering in 0.16.3. */ });
    return () => {
      active = false;
      removeAllListeners();
      void navigationController.stopGuidance().catch(() => undefined);
      void navigationController.cleanup().catch(() => undefined);
    };
  }, [emitMetrics, navigationController, removeAllListeners, setOnArrival, setOnStartGuidance, setOnRemainingTimeOrDistanceChanged, setOnReroutingRequestedByOffRoute, setOnRouteChanged, setOnTurnByTurn]);

  useEffect(() => {
    const request = props.routeRequest;
    if (props.theme === 'satellite') {
      props.onRouteError?.();
      return;
    }
    if (!request) {
      guidanceActive.current = false;
      void navigationController.stopGuidance().catch(() => undefined);
      void navigationController.clearDestinations().catch(() => undefined);
      props.onGuidanceStateChange?.(false);
      return;
    }
    void navigationController.showTermsAndConditionsDialog().then((accepted) => {
      if (!accepted) throw new Error('TERMS_NOT_ACCEPTED');
      return navigationController.init();
    }).then(async (initStatus) => {
      if (initStatus !== NavigationSessionStatus.OK) throw new Error(String(initStatus));
      if (guidanceActive.current) throw new Error('ROUTE_COMPARISON_DURING_GUIDANCE');
      const routeFor = async (destination: Coordinates) => {
        let travelMode: 'motorcycle' | 'driving' = 'motorcycle';
        let status = await navigationController.setDestination(
          { position: { lat: destination.latitude, lng: destination.longitude }, title: t('map.destination') },
          { routingOptions: { travelMode: TravelMode.TWO_WHEELER }, displayOptions: { showDestinationMarkers: true } },
        );
        if (classifyNativeRouteStatus(status).ok && status !== RouteStatus.OK) {
          status = await navigationController.setDestination(
            { position: { lat: destination.latitude, lng: destination.longitude }, title: t('map.destination') },
            { routingOptions: { travelMode: TravelMode.DRIVING }, displayOptions: { showDestinationMarkers: true } },
          );
          travelMode = 'driving';
        }
        if (status !== RouteStatus.OK) throw new Error(String(status));
        // The SDK documents this metric as unavailable before navigation
        // starts. Normal preview must still work without it; endpoint
        // comparison, however, must fail rather than guess from a straight line.
        const metrics = request.comparison ? await navigationController.getCurrentTimeAndDistance() : null;
        const segments = await navigationController.getRouteSegments();
        const coordinates = flattenNativeSegments(segments);
        if (!coordinates || (request.comparison && (!metrics || !Number.isFinite(metrics.meters) || !Number.isFinite(metrics.seconds)))) {
          throw new Error('ROUTE_METRICS_UNAVAILABLE');
        }
        return { destination, status, metrics, coordinates, travelMode };
      };
      const candidates = request.comparison
        ? [request.comparison.start, request.comparison.end]
        : [request.destination];
      const routes: Array<Awaited<ReturnType<typeof routeFor>>> = [];
      for (const destination of candidates) routes.push(await routeFor(destination));
      const selected = request.comparison ? chooseRouteByMetrics(routes.map((route) => ({
        endpoint: route,
        value: { distanceMeters: route.metrics?.meters ?? NaN, durationSeconds: route.metrics?.seconds ?? NaN },
      }))) : routes[0];
      if (!selected) throw new Error('ROUTE_METRICS_UNAVAILABLE');
      // The comparison leaves the SDK on the last candidate. Re-select the
      // winner so the preview and any subsequent guidance share one endpoint.
      return request.comparison ? routeFor(selected.destination) : selected;
    }).then(async (route) => {
      props.onRoutePrepared?.({
        key: request.key,
        origin: request.origin,
        destination: route.destination,
        status: route.status,
        providerManaged: true,
        coordinates: route.coordinates,
        travelMode: route.travelMode,
        ...(route.travelMode === 'driving' ? { fallbackReason: 'unavailable' as const } : {}),
        ...(route.metrics ? { distanceMeters: route.metrics.meters, durationSeconds: route.metrics.seconds } : {}),
      });
    }).catch((error: unknown) => {
      if (isFatalNativeModuleError(error)) {
        setSdkError(error instanceof Error ? error.message : 'NATIVE_BUILD_REQUIRED');
      }
      props.onRouteError?.();
    });
  }, [emitMetrics, navigationController, props.routeRequest, props.onRouteError, t]);

  useEffect(() => {
    if (props.guidanceAction === 'start') {
      void navigationController.startGuidance().catch(() => props.onRouteError?.());
    } else if (props.guidanceAction === 'stop') {
      guidanceActive.current = false;
      void navigationController.stopGuidance().then(() => props.onGuidanceStateChange?.(false)).catch(() => props.onRouteError?.());
    }
  }, [navigationController, props.guidanceAction, props.onGuidanceStateChange, props.onRouteError]);

  useEffect(() => {
    if (props.placeSearchRequest) {
      // PlacesService is not part of the 0.16.3 native view surface. The
      // screen must use its server search path instead of waiting for a
      // removed WebView callback.
      props.onPlacesLoading?.(false);
      props.onPlacesError?.('NATIVE_PLACES_UNAVAILABLE');
    }
  }, [props.placeSearchRequest, props.onPlacesError, props.onPlacesLoading]);

  if (sdkError) {
    return <View accessibilityRole="alert" style={[styles.fallback, { backgroundColor: colors.background }]}>
      <Text style={[styles.error, { color: NEON_RED }]}>{t('map.nativeBuildRequired')}</Text>
      <Text style={[styles.detail, { color: colors.mutedForeground }]}>{sdkError}</Text>
    </View>;
  }

  if (props.theme === 'satellite') {
    return <View accessibilityRole="alert" style={[styles.fallback, { backgroundColor: colors.background }]}>
      <Text style={[styles.error, { color: colors.foreground }]}>{t('map.satelliteUnavailable')}</Text>
    </View>;
  }

  return <View accessibilityLabel={t('map.interactive')} style={[styles.container, { direction: rtl ? 'rtl' : 'ltr' }]}>
    <NavigationView
      style={StyleSheet.absoluteFill}
      navigationNightMode={props.theme === 'night' ? NavigationNightMode.FORCE_NIGHT : NavigationNightMode.FORCE_DAY}
      navigationUIEnabledPreference={NavigationUIEnabledPreference.AUTOMATIC}
      mapType={MapViewType.NAVIGATION}
      trafficEnabled={props.trafficEnabled ?? true}
      headerEnabled
      footerEnabled
      speedometerEnabled
      tripProgressBarEnabled
      onNavigationViewControllerCreated={(controller) => {
        controllerRef.current = controller;
      }}
       onMapViewControllerCreated={(controller) => {
         mapControllerRef.current = controller;
         setMapController(controller);
       }}
      onMapReady={() => { props.onLocate(); }}
      onMarkerClick={(marker) => {
        const id = marker.id.replace('place:', '');
        const place = props.places.find((candidate) => candidate.id === id);
        if (place) props.onSelect(place);
         const roadId = marker.id.match(/^golden-road:([^:]+):/i)?.[1];
         const road = roadId ? props.goldenRoads?.find((candidate) => candidate.id === roadId) : undefined;
         if (road) props.onSelectGoldenRoad?.(road);
      }}
    />
    <View pointerEvents="none" style={styles.limitations}><Text style={[styles.detail, { color: colors.foreground }]}>{t('map.nativeLimitations')}</Text></View>
    {customManeuverUnsupported && <View style={styles.maneuverNotice}><Text style={[styles.detail, { color: colors.foreground }]}>{t('map.customManeuversUnavailable')}</Text></View>}
  </View>;
}

export function RahalMapView(props: Props) {
  return <NavigationProvider
    termsAndConditionsDialogOptions={{ title: 'RAHAL Navigation', companyName: 'RAHAL' }}
    // Continue service supports app switching/background guidance; Android
    // cannot guarantee continuation after an OS force-kill.
    taskRemovedBehavior={TaskRemovedBehavior.CONTINUE_SERVICE}
  >
    <NativeNavigationMap {...props} />
  </NavigationProvider>;
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  fallback: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 24 },
  error: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  detail: { marginTop: 8, fontSize: 12, textAlign: 'center' },
  maneuverNotice: { position: 'absolute', top: 12, left: 12, right: 12, padding: 8, backgroundColor: 'rgba(0,0,0,.65)', borderRadius: 8 },
  limitations: { position: 'absolute', bottom: 6, left: 8, right: 8, padding: 4, backgroundColor: 'rgba(0,0,0,.55)', borderRadius: 6 },
});