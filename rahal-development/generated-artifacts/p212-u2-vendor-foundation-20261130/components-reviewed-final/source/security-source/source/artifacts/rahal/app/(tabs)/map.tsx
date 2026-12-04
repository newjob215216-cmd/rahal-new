import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, AppState, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TurboModuleRegistry, View } from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getMapConfiguration as getServerMapConfiguration,
  getMapRoute,
  geocodeMapLocation,
  postMapRoute,
  searchMapPlaces,
  listNearbyMapPlaces,
  type MapPlace,
  type MapPlaceCategory,
  type MapMetadata,
  type MapRouteRequest,
} from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { useGarage } from '@/context/GarageContext';
import { useLocationController } from '@/context/LocationContext';
import { createInteractionGuard } from '@/lib/interactionGuard';
import { GOLDEN_STREETS, type GoldenStreet } from '@/constants/goldenStreets';
import {
  classifyNativeProvider,
  classifyWebLocationCapability,
  formatRouteDistance,
  formatRouteDuration,
  isVerifiedWorkshop,
  type LocationState,
} from '@/lib/mapPhase13';
import { normalizePlace, normalizeRoute, type Coordinates, type NavigationSession, type Place } from '@/lib/mapDomain';
import { createNavigationSession, transitionNavigation } from '@/lib/navigationMachine';
import { normalizeGoogleRoute } from '@/lib/adapters/normalizers/googleWebView';
import { normalizeServerPlaces, normalizeServerRoute } from '@/lib/adapters/normalizers/serverMap';
import { DEFAULT_MAP_SETTINGS } from '@/lib/mapSettings';
import { isFatalNativeModuleError, resolveNativeMapStack } from '@/lib/providers/nativeNavigationAvailability';
import { NEON_RED } from '@/constants/colors';
import {
  getGoldenRoadRegions,
  getGoldenRoads,
  hasVerifiedPublishedGoldenRoad,
  riderVisibleGoldenRoadRegions,
  type GoldenRoad,
  type GoldenRoadRegion,
  roadCoordinates,
  sortGoldenRoadsByDistance,
} from '@/lib/goldenRoads';
import { getClientMapStack } from '@/lib/providers/mapConfiguration';
import { isTrafficAvailable } from '@/lib/mapTraffic';
import { chooseTextSearchResults, geocodeResultsToPlaces, shouldUseAuthenticatedGeocoding } from '@/lib/providers/mapSearchPolicy';
import type { DevGoldenRoadFixture } from '@/lib/goldenRoadDevFixture';
import { searchPublicMapPlaces } from '@workspace/api-client-react';
import { useCapabilities } from '@/hooks/useCapabilities';

// Keep the provider sample out of release bundles; Metro can eliminate this
// guarded require in production while native beta development builds retain it.
const devFixtureModule = typeof __DEV__ !== 'undefined' && __DEV__
  ? require('@/lib/goldenRoadDevFixture') as typeof import('@/lib/goldenRoadDevFixture')
  : null;

function distanceKm(from: Coordinates, to: Coordinates): number {
  const rad = Math.PI / 180;
  const a = Math.sin((to.latitude - from.latitude) * rad / 2) ** 2 +
    Math.cos(from.latitude * rad) * Math.cos(to.latitude * rad) *
    Math.sin((to.longitude - from.longitude) * rad / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

type MapTheme = 'night' | 'day';
type ServiceFilter = 'fuel' | 'service' | 'dealer' | 'wash' | 'cafes' | 'restAreas';
type ActiveFilter = ServiceFilter | 'hotspots' | 'goldenRoads' | null;
const SPEED_MODE_THRESHOLD_KMH = DEFAULT_MAP_SETTINGS.speedModeThresholdKmh;

type NativeMapView = typeof import('@/components/map/RahalMapView').RahalMapView;

export default function MapScreen() {
  return <AuthenticatedMapScreen />;
}

function AuthenticatedMapScreen() {
  const selectedStack = Platform.OS === 'web'
    ? getClientMapStack()
    : resolveNativeMapStack(
        Constants.expoConfig?.extra?.nativeBuildProfile,
        (name) => TurboModuleRegistry.get(name),
      );
  if (selectedStack === null) return <NativeNavigationUnavailable />;
  const betaStack = selectedStack === 'beta';
  const nativeBetaProfile = betaStack && Platform.OS !== 'web';

  // Expo Router may evaluate this route while opening unrelated tabs. Require
  // the native SDK only after its binary capability is confirmed.
  let RahalMapView: NativeMapView;
  try {
    if (betaStack && Platform.OS !== 'web') {
      // Keep MapLibre out of the root/web module graph. This branch is reached
      // only after the explicit TurboModule capability probe above.
      ({ RahalMapLibreView: RahalMapView } = require('@/components/map/RahalMapLibreView.native') as { RahalMapLibreView: NativeMapView });
    } else {
      ({ RahalMapView } = require('@/components/map/RahalMapView') as { RahalMapView: NativeMapView });
    }
  } catch (error) {
    if (Platform.OS === 'web' || !isFatalNativeModuleError(error)) throw error;
    return <NativeNavigationUnavailable />;
  }
  return <MapContent RahalMapView={RahalMapView} isNativeBeta={betaStack && Platform.OS !== 'web'} isBetaStack={betaStack} nativeBetaProfile={nativeBetaProfile} />;
}

function NativeNavigationUnavailable() {
  const colors = useColors();
  const { t, rtl } = useLocalization();
  return (
    <View testID="native-navigation-unavailable" style={[styles.nativeUnavailable, { backgroundColor: colors.background }]}>
      <Text accessibilityRole="header" style={[styles.nativeUnavailableTitle, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>
        {t('map.nativeBuildRequired')}
      </Text>
      <Text style={[styles.nativeUnavailableBody, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>
        {t('map.nativeBuildInstruction')}
      </Text>
    </View>
  );
}

function MapContent({ RahalMapView, isNativeBeta, isBetaStack, nativeBetaProfile }: { RahalMapView: NativeMapView; isNativeBeta: boolean; isBetaStack: boolean; nativeBetaProfile: boolean }) {
  const { canPersistHistory, requireCapability } = useCapabilities();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, rtl, locale, formatNumber } = useLocalization();
  const { selectedMotorcycle, isGuestMode } = useGarage();
  const { snapshot, acquire, retry } = useLocationController();

  const [theme, setTheme] = useState<MapTheme>('night');
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locationState, setLocationState] = useState<LocationState>('idle');
  const [speedKmh, setSpeedKmh] = useState(0);
  const [isHighSpeed, setIsHighSpeed] = useState(false);

  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<MapPlace[]>([]);
  const [selected, setSelected] = useState<MapPlace | null>(null);
  const [selectedGoldenStreet, setSelectedGoldenStreet] = useState<GoldenStreet | null>(null);
  const [goldenRoads, setGoldenRoads] = useState<GoldenRoad[]>([]);
  const [selectedGoldenRoad, setSelectedGoldenRoad] = useState<GoldenRoad | null>(null);
  const [selectedDevGoldenRoad, setSelectedDevGoldenRoad] = useState<DevGoldenRoadFixture | null>(null);
  const [goldenRegions, setGoldenRegions] = useState<GoldenRoadRegion[]>([]);
  const [goldenRegionsLoaded, setGoldenRegionsLoaded] = useState(false);
  const [goldenRegion, setGoldenRegion] = useState('');
  const [goldenCity, setGoldenCity] = useState('');
  const [goldenGovernorate, setGoldenGovernorate] = useState('');
  const [goldenRoadsOpen, setGoldenRoadsOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>(null);
  const [focusPoint, setFocusPoint] = useState<Coordinates | null>(null);
  const [navigationSession, setNavigationSession] = useState<NavigationSession | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [searchSubmitted, setSearchSubmitted] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [placeSearchRequest, setPlaceSearchRequest] = useState<{ key: number; type: string; keyword?: string } | null>(null);
  const [routeRequest, setRouteRequest] = useState<{ key: number; origin: Coordinates | null; destination: Coordinates; comparison?: { start: Coordinates; end: Coordinates } } | null>(null);
  const [nativeRouteSummary, setNativeRouteSummary] = useState<{ distanceMeters: number; durationSeconds: number } | null>(null);
  const [guidanceActive, setGuidanceActive] = useState(false);
  const [guidanceAction, setGuidanceAction] = useState<'start' | 'stop' | null>(null);
  const [devFixtureVisible, setDevFixtureVisible] = useState(true);
  const [guidanceStatus, setGuidanceStatus] = useState<'idle' | 'starting' | 'active' | 'arrived' | 'rerouting' | 'error'>('idle');
  const [mapMetadata, setMapMetadata] = useState<MapMetadata | null>(null);
  const [mapConfigurationState, setMapConfigurationState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const mapRelease = useRef<(() => void) | null>(null);
  const tabBarReservation = Platform.OS === 'web' ? 84 : 49 + insets.bottom;
  const showDevGoldenRoadFixture = canPersistHistory && devFixtureVisible && Boolean(devFixtureModule?.devGoldenRoadFixtureEnabled(
    Platform.OS as 'web' | 'ios' | 'android', isNativeBeta && nativeBetaProfile,
  ));
  const publishedGoldenRegions = riderVisibleGoldenRoadRegions(goldenRegions);
  const hasPublishedGoldenRoads = hasVerifiedPublishedGoldenRoad(goldenRegions);
  const goldenRoadsGloballyEmpty = goldenRegionsLoaded && !hasPublishedGoldenRoads;

  const operation = useRef(0);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInFlight = useRef(false);
  const filterInFlight = useRef(false);
  const routeInFlight = useRef(createInteractionGuard());
  const webViewRequestKey = useRef(0);
  const routeGeneration = useRef(0);

  const clearNavigation = () => {
    if (navigationSession) {
      const result = transitionNavigation(navigationSession, { type: 'cancel' });
      if (result.accepted) setNavigationSession(null);
    }
    routeGeneration.current += 1;
    setNativeRouteSummary(null);
    setRouteRequest(null);
    setRouteLoading(false);
    routeInFlight.current.release();
  };

  const invalidateRouteRequests = () => {
    operation.current += 1;
    clearNavigation();
  };

  useEffect(() => () => {
    operation.current += 1;
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
  }, []);

  useEffect(() => {
    let active = true;
    void getServerMapConfiguration().then((value) => {
      if (active) {
        setMapMetadata(value);
        setMapConfigurationState('ready');
      }
    }).catch(() => {
      if (active) setMapConfigurationState('unavailable');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    operation.current += 1;
    setPlaces([]);
    setSelected(null);
    setSearchSubmitted(false);
    setSelectedGoldenStreet(null);
    setSelectedGoldenRoad(null);
    setSelectedDevGoldenRoad(null);
    clearNavigation();
    setError(false);
  }, [selectedMotorcycle?.id]);

  const isCurrent = (token: number) => operation.current === token;

  useEffect(() => {
    const point = snapshot.sample;
    if (point) {
      setLocation({ latitude: point.latitude, longitude: point.longitude });
      setSpeedKmh(snapshot.speedKmh);
      setIsHighSpeed(snapshot.speedKmh >= SPEED_MODE_THRESHOLD_KMH);
      setLocationState('granted');
    }
  }, [snapshot]);

  useEffect(() => {
    if (!snapshot.error || !mapRelease.current || snapshot.attempts >= 2) return;
    const timer = setTimeout(() => { void retry(); }, 250 * (snapshot.attempts + 1));
    return () => clearTimeout(timer);
  }, [retry, snapshot.error, snapshot.attempts]);

  useFocusEffect(useCallback(() => {
    let active = true;
    const startIfGranted = async () => {
      const permission = (Platform.OS === 'web'
        ? (typeof navigator !== 'undefined' && navigator.permissions
          ? await navigator.permissions.query({ name: 'geolocation' }).catch(() => null)
          : null)
        : await Location.getForegroundPermissionsAsync()) as { state?: string; granted?: boolean } | null;
      if (!active) return;
      if (Platform.OS === 'web' && permission?.state === 'denied') {
        setLocationState('denied');
        return;
      }
      if (Platform.OS !== 'web' && permission && !permission.granted) {
        setLocationState('denied');
        return;
      }
      if (!canPersistHistory && AppState.currentState !== 'active') return;
      mapRelease.current ??= acquire('map');
    };
    void startIfGranted();
    const subscription = !canPersistHistory ? AppState.addEventListener('change', state => {
      if (state !== 'active') {
        operation.current += 1;
        mapRelease.current?.();
        mapRelease.current = null;
      } else void startIfGranted();
    }) : null;
    return () => { active = false; operation.current += 1; subscription?.remove(); mapRelease.current?.(); mapRelease.current = null; };
  }, [acquire, canPersistHistory]));

  const requestLocation = async () => {
     await locateForAction(++operation.current, true);
  };

  const locateForAction = async (token: number, forceRefresh = false): Promise<Coordinates | null> => {
    if (location && !forceRefresh) return location;
    setLocationState('loading');
    try {
      let point: Coordinates;
      if (Platform.OS === 'web') {
        const geolocation = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
        if (classifyWebLocationCapability(geolocation) === 'unavailable') {
          if (isCurrent(token)) setLocationState('unavailable');
          return null;
        }
        const permission = typeof navigator !== 'undefined' && navigator.permissions
          ? await navigator.permissions.query({ name: 'geolocation' }).catch(() => null)
          : null;
        if (!isCurrent(token)) return null;
        if (permission?.state === 'denied') {
          setLocation(null);
          setLocationState('denied');
          return null;
        }
        point = await new Promise<Coordinates>((resolve, reject) => geolocation!.getCurrentPosition(
          ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
          reject,
          { enableHighAccuracy: false, timeout: 10_000, maximumAge: 30_000 },
        ));
      } else {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!isCurrent(token)) return null;
        if (!permission.granted) {
          setLocation(null);
          setLocationState('denied');
          return null;
        }
        const provider = await Location.getProviderStatusAsync();
        if (classifyNativeProvider(provider) === 'unavailable') {
          setLocation(null);
          setLocationState('unavailable');
          return null;
        }
        const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        // Permission/GPS can resolve after blur or backgrounding. Never
        // reacquire a watcher for an abandoned guest location request.
        if (!isCurrent(token) || (!canPersistHistory && AppState.currentState !== 'active')) return null;
        point = { latitude: current.coords.latitude, longitude: current.coords.longitude };
        mapRelease.current ??= acquire('map');
      }
      if (!isCurrent(token)) return null;
      setLocation(point);
      setFocusPoint(point);
      setLocationState('granted');
      return point;
    } catch (reason) {
      if (!isCurrent(token)) return null;
      const denied = Platform.OS === 'web' && typeof reason === 'object' && reason !== null &&
        'code' in reason && (reason as { code?: number }).code === 1;
      setLocationState(denied ? 'denied' : 'unavailable');
      setLocation(null);
      return null;
    }
  };

  const runSearch = async (overrideQuery?: string) => {
    if (searchInFlight.current) return;
    const text = (overrideQuery ?? query).trim();
    if (text.length < 2) {
      setSearchError(true);
      return;
    }
    setSearchError(false);
    setSearchSubmitted(true);
    setSelected(null);
    setSelectedGoldenStreet(null);
    setSelectedGoldenRoad(null);
    setSelectedDevGoldenRoad(null);
    invalidateRouteRequests();
    const token = ++operation.current;
    searchInFlight.current = true;
    setLoading(true);
    setError(false);
    setActiveFilter(null);
    try {
      if (!canPersistHistory) {
        const data = await searchPublicMapPlaces({ q: text });
        if (!isCurrent(token)) return;
        setPlaces(data.places);
        setSelected(null);
        if (data.places[0]) setFocusPoint(data.places[0]);
        return;
      }
      const params = location
        ? { q: text, lat: location.latitude, lon: location.longitude, ...(selectedMotorcycle?.id ? { motorcycleId: selectedMotorcycle.id } : {}) }
        : { q: text, ...(selectedMotorcycle?.id ? { motorcycleId: selectedMotorcycle.id } : {}) };
      const data = await searchMapPlaces(params);
      if (!isCurrent(token)) return;
      setMapMetadata(data.metadata);
      const normalizedPlaces = normalizeServerPlaces(data.places);
      const servicePlaces = data.places.filter((place) => normalizedPlaces.some((normalized) => normalized.id === place.id));
      let destinationPlaces: MapPlace[] = [];
      if (servicePlaces.length === 0 && shouldUseAuthenticatedGeocoding(isGuestMode)) {
        const geocoded = await geocodeMapLocation({ q: text });
        if (!isCurrent(token)) return;
        setMapMetadata(geocoded.metadata);
        destinationPlaces = geocodeResultsToPlaces(geocoded.results);
      }
      const selectedPlaces = chooseTextSearchResults(servicePlaces, destinationPlaces);
      setPlaces(selectedPlaces);
      setSelected(null);
      setSelectedGoldenStreet(null);
      if (selectedPlaces[0]) setFocusPoint(selectedPlaces[0]);
    } catch {
      if (isCurrent(token)) { setError(true); setPlaces([]); }
    } finally {
      searchInFlight.current = false;
      if (isCurrent(token)) setLoading(false);
    }
  };

  const submitSearch = () => {
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => {
      searchDebounce.current = null;
      void runSearch();
    }, 350);
  };

  const handleFilter = async (filter: ActiveFilter, force = false, override?: { region: string; city: string; governorate: string }) => {
    if (filterInFlight.current) return;
    setSearchSubmitted(false);
    const isDeactivating = !force && activeFilter === filter;

    invalidateRouteRequests();
    const token = ++operation.current;
    setActiveFilter(isDeactivating ? null : filter);
    setSelected(null);
    setSelectedGoldenStreet(null);
    setSelectedGoldenRoad(null);
    setNativeRouteSummary(null);
    setRouteRequest(null);
    setError(false);

    if (isDeactivating) {
      setPlaces([]);
      setPlaceSearchRequest(null);
      setLoading(false);
      return;
    }

    if (!filter) return;
    if (filter === 'goldenRoads') {
      setLoading(true);
      try {
        let regions = goldenRegions;
        if (!goldenRegionsLoaded) {
          regions = await getGoldenRoadRegions();
          if (regions.some((region) =>
            region.coverageStatus !== 'HAS_VERIFIED_GOLDEN_ROAD' &&
            region.coverageStatus !== 'NO_VERIFIED_GOLDEN_ROAD')) {
            throw new Error('Invalid Golden Roads coverage status');
          }
          setGoldenRegions(regions);
          setGoldenRegionsLoaded(true);
        }
        if (!hasVerifiedPublishedGoldenRoad(regions)) {
          setGoldenRoads([]);
          return;
        }
        const region = override?.region ?? goldenRegion;
        const city = (override?.city ?? goldenCity).trim();
        const governorate = (override?.governorate ?? goldenGovernorate).trim();
        const roads = (await getGoldenRoads({
          ...(region ? { region } : {}),
          ...(city ? { city } : {}),
          ...(governorate ? { governorate } : {}),
          ...(!region && !city && !governorate && location ? {
          bbox: `${location.longitude - 0.5},${location.latitude - 0.5},${location.longitude + 0.5},${location.latitude + 0.5}`,
          } : {}),
        })).filter((road) => road.motorcycleAccess);
        if (isCurrent(token)) {
          setGoldenRoads(sortGoldenRoadsByDistance(roads, location));
          if (roads[0]) setFocusPoint(roadCoordinates(roads[0])[0]);
        }
      } catch { if (isCurrent(token)) { setGoldenRoads([]); setError(true); } }
      finally { if (isCurrent(token)) setLoading(false); }
      return;
    }
    if (filter === 'hotspots') {
      setPlaces([]);
      if (location) setFocusPoint(location);
      else if (GOLDEN_STREETS.length > 0) setFocusPoint(GOLDEN_STREETS[0].coordinates[0]);
      return;
    }

    if (!canPersistHistory) {
      const publicQueries: Record<string, string> = { fuel: 'محطة وقود', service: 'ورشة دراجات نارية', dealer: 'دراجات نارية', wash: 'مغسلة', cafes: 'مقهى', restAreas: 'استراحة' };
      await runSearch(publicQueries[filter] ?? filter);
      return;
    }
    filterInFlight.current = true;
    setLoading(true);

    const origin = await locateForAction(token, true);
    if (!origin || !isCurrent(token)) {
      filterInFlight.current = false;
      if (isCurrent(token)) {
        setPlaces([]);
        setError(false);
        setLoading(false);
      }
      return;
    }

    try {
      let resultPlaces: MapPlace[] = [];
      let meta: MapMetadata | null = null;

       const nearbyCategory = {
         fuel: 'fuel',
         service: 'motorcycle_workshop',
         dealer: 'motorcycle_dealer',
         wash: 'motorcycle_wash',
         cafes: 'cafe',
         restAreas: 'rest_area',
       }[filter as Exclude<ServiceFilter, 'hotspots'>];
        const data = await listNearbyMapPlaces({
          lat: origin.latitude,
          lon: origin.longitude,
          radius: 10000,
          category: nearbyCategory as 'fuel' | 'motorcycle_workshop' | 'motorcycle_dealer' | 'motorcycle_wash' | 'cafe' | 'rest_area',
          ...(selectedMotorcycle?.id ? { motorcycleId: selectedMotorcycle.id } : {}),
        });
       resultPlaces = data.places;
       meta = data.metadata;

      if (!isCurrent(token)) return;
      if (meta) setMapMetadata(meta);
        const normalizedPlaces = normalizeServerPlaces(resultPlaces);
        const validIds = new Set(normalizedPlaces.map((place) => place.id));
        setPlaces(resultPlaces.filter((place) => validIds.has(place.id)));
       setError(false);
       if (resultPlaces[0]) setFocusPoint(resultPlaces[0]);
    } catch {
       if (isCurrent(token)) {
         setError(true);
         setPlaces([]);
       }
    } finally {
      filterInFlight.current = false;
      if (isCurrent(token)) setLoading(false);
    }
  };

  const selectService = (filter: ServiceFilter) => {
    setServicesOpen(false);
    void handleFilter(filter);
  };

  const toggleTheme = () => setTheme((prev) => prev === 'night' ? 'day' : 'night');

  const previewRoute = async (place: Coordinates, alreadyAcquired = false, comparison?: { start: Coordinates; end: Coordinates }) => {
    if (!requireCapability('canTrackRide')) return;
    if (!alreadyAcquired && !routeInFlight.current.tryAcquire()) return;
    let releaseImmediately = Platform.OS === 'web' || !alreadyAcquired;
    try {
      const token = ++operation.current;
      const nativeOrigin = Platform.OS === 'web' ? location : await locateForAction(token);
      if (Platform.OS !== 'web' && (!nativeOrigin || !isCurrent(token))) {
        if (isCurrent(token)) { setRouteLoading(false); setRouteError(true); }
        return;
      }
      const destination: Place = normalizePlace({
        id: selected?.id ?? selectedGoldenStreet?.id ?? selectedGoldenRoad?.id ?? `destination:${place.latitude}:${place.longitude}`,
        name: selected?.name ?? selectedGoldenStreet?.street_name ?? selectedGoldenRoad?.nameEn ?? 'Destination',
        coordinates: place,
        ...(selected?.address ? { address: selected.address } : {}),
      })!;
      const generation = ++routeGeneration.current;
      const session = createNavigationSession(
        `map-${token}`,
        nativeOrigin,
        destination,
        { mode: 'motorcycle', requestedMode: 'motorcycle', source: 'requested' },
      );
      setNavigationSession({ ...session, rerouteGeneration: generation });
      setRouteLoading(true);
      setRouteError(false);
      setNativeRouteSummary(null);
       if (Platform.OS !== 'web' && !isNativeBeta) {
        releaseImmediately = false;
        setRouteRequest({
          key: generation,
           origin: nativeOrigin,
          destination: place,
           ...(comparison ? { comparison } : {}),
        });
        setFocusPoint(place);
        return;
      }
      const origin = await locateForAction(token);
      if (!origin || !isCurrent(token)) {
        if (isCurrent(token)) {
          setRouteLoading(false);
          setRouteError(true);
        }
        return;
      }
      try {
      const routeRequest: MapRouteRequest = {
        origin: { latitude: origin.latitude, longitude: origin.longitude },
        destination: { latitude: place.latitude, longitude: place.longitude },
      };
      const data = isBetaStack
        ? await postMapRoute(routeRequest)
        : await getMapRoute({
            originLat: origin.latitude,
            originLon: origin.longitude,
            destinationLat: place.latitude,
            destinationLon: place.longitude,
          });
        if (!isCurrent(token)) return;
         const providerRoute = normalizeServerRoute(data);
         const domainRoute = providerRoute ? normalizeRoute({
           ...providerRoute,
           maneuvers: [],
           travelMode: session.travelMode,
         }) : null;
         if (!domainRoute) throw new Error('Invalid normalized server route');
         const transitioned = transitionNavigation(
           { ...session, rerouteGeneration: generation },
           { type: 'routeReady', route: domainRoute, generation },
         );
         if (!transitioned.accepted) return;
         setNavigationSession(transitioned.session);
         setMapMetadata(data.metadata);
        setFocusPoint(place);
      } catch {
        if (!isCurrent(token)) return;
        setRouteError(true);
      } finally {
        if (isCurrent(token)) setRouteLoading(false);
      }
    } finally {
      if (releaseImmediately) routeInFlight.current.release();
    }
  };

  const previewNearestRoadEndpoint = async (road: GoldenRoad) => {
    const endpoints = [road.startPoint, road.endPoint].filter((point): point is Coordinates => point !== null);
    if (endpoints.length < 2 || !location) return;
    const nearestEndpoint = [...endpoints].sort((a, b) => distanceKm(location, a) - distanceKm(location, b))[0];
    if (Platform.OS !== 'web') {
      void previewRoute(nearestEndpoint, false, { start: endpoints[0], end: endpoints[1] });
      return;
    }
    if (!routeInFlight.current.tryAcquire()) return;
    const token = ++operation.current;
    try {
      setRouteLoading(true);
      setRouteError(false);
      const routes = await Promise.all(endpoints.map(async (endpoint) => {
        const data = isBetaStack
          ? await postMapRoute({
              origin: { latitude: location.latitude, longitude: location.longitude },
              destination: { latitude: endpoint.latitude, longitude: endpoint.longitude },
            })
          : await getMapRoute({
              originLat: location.latitude,
              originLon: location.longitude,
              destinationLat: endpoint.latitude,
              destinationLon: endpoint.longitude,
            });
        const route = normalizeServerRoute(data);
        if (!route || !Number.isFinite(route.distanceMeters) || !Number.isFinite(route.durationSeconds)) {
          throw new Error('ROUTE_METRICS_UNAVAILABLE');
        }
        return { endpoint, value: { distanceMeters: route.distanceMeters, durationSeconds: route.durationSeconds } };
      }));
      if (!isCurrent(token)) return;
      await previewRoute(nearestEndpoint, true);
    } catch {
      if (isCurrent(token)) {
        setRouteLoading(false);
        setRouteError(true);
      }
      routeInFlight.current.release();
    }
  };

  const canonicalRoute = navigationSession?.route ?? null;
  const routeCoordinates: Coordinates[] | null = canonicalRoute ? [...canonicalRoute.coordinates] : null;
  const routeSummary = canonicalRoute?.metricsPending ? null : (canonicalRoute ?? nativeRouteSummary);

  const isUIHidden = isHighSpeed;
  return (
    <View style={[styles.container, { direction: rtl ? 'rtl' : 'ltr' }]}>
      <RahalMapView
        theme={theme}
        places={places}
        goldenStreets={GOLDEN_STREETS}
        showGoldenStreets={activeFilter === 'hotspots'}
        focusedGoldenStreet={selectedGoldenStreet}
         goldenRoads={goldenRoads}
         showGoldenRoads={activeFilter === 'goldenRoads'}
         focusedGoldenRoad={selectedGoldenRoad}
         devGoldenRoadFixture={showDevGoldenRoadFixture ? devFixtureModule?.DEV_GOLDEN_ROAD_FIXTURE ?? null : null}
         showDevGoldenRoadFixture={showDevGoldenRoadFixture}
         onSelectDevGoldenRoadFixture={(fixture) => {
           setSelected(null);
           setSelectedGoldenStreet(null);
           setSelectedGoldenRoad(null);
           setSelectedDevGoldenRoad(fixture);
           clearNavigation();
           setFocusPoint(fixture.coordinates[0]);
         }}
         onSelectGoldenRoad={(road) => {
           operation.current += 1;
           routeInFlight.current.release();
           setSelected(null);
           setSelectedGoldenStreet(null);
           setSelectedGoldenRoad(road);
           clearNavigation();
           setFocusPoint(roadCoordinates(road)[0]);
         }}
        focusPoint={focusPoint}
        routeCoordinates={routeCoordinates}
         placeSearchRequest={Platform.OS === 'web' || isNativeBeta ? null : placeSearchRequest}
         routeRequest={Platform.OS === 'web' || isNativeBeta ? null : routeRequest}
         guidanceAction={Platform.OS === 'web' || isNativeBeta ? null : guidanceAction}
          onGuidanceStateChange={(active) => {
            setGuidanceActive(active);
            setGuidanceAction(null);
            if (active && navigationSession) {
              // Navigation SDK owns active guidance location; release only
              // this screen's map lease (never Ride/Phase17 ownership).
              mapRelease.current?.();
              mapRelease.current = null;
              const transitioned = transitionNavigation(navigationSession, { type: 'start' });
              if (transitioned.accepted) setNavigationSession(transitioned.session);
              setGuidanceStatus(transitioned.accepted ? 'active' : 'error');
            } else if (!active) {
              if (!mapRelease.current) mapRelease.current = acquire('map');
              if (navigationSession) {
                const transitioned = transitionNavigation(navigationSession, { type: 'cancel' });
                if (transitioned.accepted) setNavigationSession(transitioned.session);
              }
              setGuidanceStatus('idle');
            }
          }}
         onArrival={() => {
           if (navigationSession) {
             const transitioned = transitionNavigation(navigationSession, { type: 'arrive' });
             if (transitioned.accepted) setNavigationSession(transitioned.session);
           }
           setGuidanceActive(false);
           setGuidanceAction(null);
           setGuidanceStatus('arrived');
           setRouteError(false);
         }}
          onRerouting={() => {
            if (navigationSession) {
              const transitioned = transitionNavigation(navigationSession, { type: 'rerouteRequested' });
              if (transitioned.accepted) setNavigationSession(transitioned.session);
            }
            setGuidanceStatus('rerouting');
            setRouteLoading(true);
          }}
        hasLocation={locationState === 'granted' || locationState === 'inaccurate'}
        locationPoint={location}
        metadata={mapMetadata}
        configurationState={mapConfigurationState}
        onSelect={(place) => {
          operation.current += 1;
           routeInFlight.current.release();
          setSelectedGoldenStreet(null);
           setSelectedGoldenRoad(null);
          setSelected(place);
           clearNavigation();
          setRouteError(false);
        }}
        onSelectGoldenStreet={(street) => {
          operation.current += 1;
           routeInFlight.current.release();
          setSelected(null);
           setSelectedGoldenRoad(null);
          setSelectedGoldenStreet(street);
           clearNavigation();
          setRouteError(false);
        }}
        onLocate={requestLocation}
         onPlacesLoading={setLoading}
         onPlacesResult={(livePlaces) => {
           setPlaces(livePlaces);
           setError(false);
           setSelected(null);
           setLoading(false);
         }}
          onPlacesError={(status) => {
            console.warn('Native Google Places search failed.', status);
           setPlaces([]);
           setError(true);
           setLoading(false);
         }}
         onRouteResult={(summary) => {
            if (routeRequest?.key !== summary.key || !navigationSession) return;
             if (navigationSession.route?.providerManaged) {
               setNavigationSession({
                 ...navigationSession,
                 route: {
                   ...navigationSession.route,
                   distanceMeters: summary.distanceMeters,
                   durationSeconds: summary.durationSeconds,
                   metricsPending: false,
                 },
               });
               setNativeRouteSummary(summary);
               setRouteLoading(false);
               setRouteError(false);
               return;
             }
             const effectiveOrigin = summary.origin ?? summary.coordinates[0] ?? location;
            if (!effectiveOrigin) {
              setRouteLoading(false);
              setRouteError(true);
              setRouteRequest(null);
              routeInFlight.current.release();
              return;
            }
            const sessionForRoute = { ...navigationSession, origin: effectiveOrigin };
            const providerRoute = normalizeGoogleRoute({
              ...summary,
              origin: effectiveOrigin,
              destination: sessionForRoute.destination.coordinates,
              coordinates: summary.coordinates,
            });
            const domainRoute = providerRoute
              ? normalizeRoute({ ...providerRoute, maneuvers: [], travelMode: sessionForRoute.travelMode })
              : null;
            if (!domainRoute) {
              setRouteLoading(false);
              setRouteError(true);
              setRouteRequest(null);
              routeInFlight.current.release();
              return;
            }
            const transitioned = transitionNavigation(sessionForRoute, {
              type: 'routeReady',
              route: domainRoute,
              generation: routeGeneration.current,
            });
            if (!transitioned.accepted) {
              setRouteLoading(false);
              setRouteError(true);
              setRouteRequest(null);
              routeInFlight.current.release();
              return;
            }
            setNavigationSession(transitioned.session);
           setNativeRouteSummary(summary);
           setRouteLoading(false);
           setRouteError(false);
           setRouteRequest(null);
           routeInFlight.current.release();
         }}
          onRoutePrepared={(prepared) => {
            if (!routeRequest || routeRequest.key !== prepared.key || !navigationSession) return;
            const effectiveOrigin = prepared.origin ?? location;
            if (!effectiveOrigin) {
              setRouteLoading(false);
              setRouteError(true);
              routeInFlight.current.release();
              return;
            }
            const routeDestination = prepared.destination ?? navigationSession.destination.coordinates;
            const nativeRoute = normalizeRoute({
              origin: effectiveOrigin,
              destination: routeDestination,
              coordinates: prepared.coordinates,
              distanceMeters: prepared.distanceMeters ?? 0,
              durationSeconds: prepared.durationSeconds ?? 0,
              maneuvers: [],
              travelMode: prepared.travelMode === 'motorcycle'
                ? { mode: 'motorcycle', requestedMode: 'motorcycle', source: 'requested' }
                : { mode: 'driving', requestedMode: 'motorcycle', source: 'fallback', fallbackReason: prepared.fallbackReason ?? 'unavailable' },
              providerManaged: true,
               metricsPending: prepared.distanceMeters === undefined || prepared.durationSeconds === undefined,
            });
            if (!nativeRoute) {
              setRouteError(true);
              setRouteLoading(false);
              routeInFlight.current.release();
              return;
            }
            const transitioned = transitionNavigation(
              { ...navigationSession, origin: effectiveOrigin,
                destination: { ...navigationSession.destination, coordinates: routeDestination },
                travelMode: prepared.travelMode === 'motorcycle'
                ? { mode: 'motorcycle', requestedMode: 'motorcycle', source: 'requested' }
                : { mode: 'driving', requestedMode: 'motorcycle', source: 'fallback', fallbackReason: prepared.fallbackReason ?? 'unavailable' } },
              { type: 'routeReady', route: nativeRoute, generation: routeGeneration.current },
            );
            if (!transitioned.accepted) return;
            setNavigationSession(transitioned.session);
            setRouteLoading(false);
            setRouteError(false);
            routeInFlight.current.release();
          }}
         onRouteError={() => {
           if (!routeRequest || routeRequest.key !== routeGeneration.current) return;
           setRouteLoading(false);
           setRouteError(true);
           setRouteRequest(null);
           routeInFlight.current.release();
         }}
      />

      {/* Top Floating UI */}
      {!isUIHidden && (
         <KeyboardAvoidingView behavior="padding" style={[styles.topUI, { top: insets.top + 16 }]}>
         <View style={{ flexDirection: rtl ? 'row-reverse' : 'row' }}>
           <View style={{ flex: 1, gap: 12 }}>
             <View style={[styles.searchRow, { flexDirection: rtl ? 'row-reverse' : 'row', backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="search" size={20} color={colors.mutedForeground} style={{ marginHorizontal: 12 }} />
                <TextInput
                  testID="map-search-input"
                  value={query}
                  onChangeText={setQuery}
                  onSubmitEditing={submitSearch}
                  placeholder={t('map.askPlaceholder')}
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.input, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}
                  returnKeyType="search"
                />
             </View>

             {searchError && <Text style={[styles.validation, { color: colors.destructive, textAlign: rtl ? 'right' : 'left' }]}>{t('map.searchTooShort')}</Text>}

              <View style={[styles.primaryActions, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                 <Pressable
                   testID="map-services"
                   onPress={() => setServicesOpen(true)}
                   style={[styles.primaryAction, { backgroundColor: activeFilter && activeFilter !== 'hotspots' && activeFilter !== 'goldenRoads' ? colors.primary : colors.card, borderColor: colors.border }]}
                 >
                   <Feather name="tool" size={18} color={activeFilter && activeFilter !== 'hotspots' && activeFilter !== 'goldenRoads' ? colors.primaryForeground : colors.foreground} />
                   <Text style={[styles.primaryActionText, { color: activeFilter && activeFilter !== 'hotspots' && activeFilter !== 'goldenRoads' ? colors.primaryForeground : colors.foreground }]}>{t('map.services')}</Text>
                 </Pressable>
                 <Pressable testID="map-golden-roads" onPress={() => {
                   if (activeFilter === 'goldenRoads') setGoldenRoadsOpen(true);
                   else { setGoldenRoadsOpen(true); void handleFilter('goldenRoads'); }
                 }}
                   style={[styles.primaryAction, { backgroundColor: '#D4AF37', borderColor: '#D4AF37', opacity: activeFilter === 'goldenRoads' ? 1 : .9 }]}>
                   <Feather name="map" size={18} color="#111" />
                   <Text style={[styles.primaryActionText, { color: '#111' }]}>{locale === 'ar' || locale === 'ar-SA' ? 'الطرق الذهبية' : locale === 'tr' ? 'Altın Yollar' : 'Golden Roads'}</Text>
                 </Pressable>
                  {!isNativeBeta && <Pressable
                    testID="map-hotspots"
                   onPress={() => void handleFilter('hotspots')}
                   style={[styles.primaryAction, styles.hotspotsAction, { backgroundColor: '#FFD700', borderColor: '#FFD700', opacity: activeFilter === 'hotspots' ? 1 : 0.92 }]}
                 >
                   <Feather name="star" size={18} color="#000" />
                   <Text style={[styles.primaryActionText, { color: '#000' }]}>{t('map.hotspots')}</Text>
                 </Pressable>}
             </View>
           </View>
       </View>
       </KeyboardAvoidingView>
      )}
      {/* Speed UI (shown when driving fast) */}
      {isUIHidden && (
        <View style={[styles.speedUI, { top: insets.top + 20 }]}>
           <Text style={styles.speedValue}>{Math.round(speedKmh)}</Text>
           <Text style={styles.speedLabel}>{t('map.kmh')}</Text>
        </View>
      )}

      {/* Floating Side Controls */}
       <View style={[styles.sideControls, { right: 16, bottom: tabBarReservation + (selected || selectedGoldenStreet || selectedGoldenRoad ? 220 : 24) }]}>
         <Pressable style={[styles.controlBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={toggleTheme} accessibilityLabel={t('map.themeSwitcher')}>
            <Feather name={theme === 'night' ? 'moon' : theme === 'day' ? 'sun' : 'map'} size={24} color={colors.foreground} />
         </Pressable>

         <Pressable testID="map-current-location" style={[styles.controlBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={requestLocation} accessibilityLabel={t('map.currentLocation')}>
            <Feather name="crosshair" size={24} color={locationState === 'granted' ? colors.primary : colors.foreground} />
         </Pressable>
          {!isNativeBeta && isTrafficAvailable() && <Pressable testID="map-traffic-toggle" style={[styles.controlBtn, { backgroundColor: colors.card, borderColor: colors.border }]} accessibilityLabel={t('map.trafficOn')}>
             <Feather name="activity" size={22} color={colors.primary} />
          </Pressable>}
          {showDevGoldenRoadFixture || devFixtureModule?.devGoldenRoadFixtureEnabled(
            Platform.OS as 'web' | 'ios' | 'android', isNativeBeta && nativeBetaProfile,
          ) ? (
            <Pressable testID="map-dev-golden-road-toggle" style={[styles.controlBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => setDevFixtureVisible((visible) => !visible)} accessibilityLabel={showDevGoldenRoadFixture ? 'Hide development Golden Road fixture' : 'Show development Golden Road fixture'}>
              <Feather name="flag" size={22} color={showDevGoldenRoadFixture ? '#F97316' : colors.mutedForeground} />
            </Pressable>
          ) : null}
      </View>
      {(locationState === 'denied' || locationState === 'unavailable') && !isUIHidden && (
        <View style={[styles.locationNotice, { bottom: tabBarReservation + 92, backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.detail, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>
            {locationState === 'denied' ? t('map.denied') : t('map.unavailable')}
          </Text>
        </View>
      )}

      {/* Loading & Empty States */}
      {(loading || routeLoading) && !selected && !selectedGoldenStreet && (
          <View style={[styles.statusOverlay, { bottom: tabBarReservation + 24 }]}>
            <View style={[styles.statusBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <ActivityIndicator color={colors.primary} />
              <Text style={{ color: colors.foreground, marginLeft: 8 }}>{routeLoading ? t('map.routeLoading') : t('map.loading')}</Text>
            </View>
         </View>
      )}

      {!loading && !error && (searchSubmitted || activeFilter) && (activeFilter === 'goldenRoads' ? goldenRoads.length === 0 : places.length === 0) &&
        activeFilter !== 'hotspots' && (searchSubmitted || activeFilter === 'goldenRoads' || locationState === 'granted' || locationState === 'inaccurate') && (
        <View style={[styles.statusOverlay, { bottom: tabBarReservation + 24 }]}>
          <View style={[styles.statusBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ color: colors.foreground }}>{activeFilter === 'goldenRoads'
              ? goldenRoadsGloballyEmpty
                ? (locale === 'ar' || locale === 'ar-SA'
                  ? 'نعمل على تجهيز طرق ذهبية موثقة للانطلاق.'
                  : locale === 'tr' ? 'Doğrulanmış Altın Yollar hazırlanıyor.' : 'Verified Golden Roads are being prepared.')
                : (locale === 'ar' || locale === 'ar-SA'
                  ? 'لا توجد طرق ذهبية منشورة في هذه المنطقة حاليًا.'
                  : locale === 'tr' ? 'Şu anda bu bölgede yayınlanmış Altın Yol yok.' : 'No published Golden Roads are available in this area right now.')
              : t(searchSubmitted ? 'map.empty' : 'map.nearbyEmpty')}</Text>
          </View>
        </View>
      )}
      {!loading && error && (searchSubmitted || activeFilter) && activeFilter !== 'hotspots' && (
        <View style={[styles.statusOverlay, { bottom: tabBarReservation + 24 }]}>
          <View style={[styles.statusBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ color: colors.destructive, textAlign: rtl ? 'right' : 'left' }}>{t('map.error')}</Text>
          </View>
        </View>
      )}

      {searchSubmitted && !loading && !error && places.length > 0 && !selected && (
        <View testID="map-search-results" style={[styles.bottomCard, { bottom: tabBarReservation, backgroundColor: colors.card, borderColor: colors.border, maxHeight: 220, direction: rtl ? 'rtl' : 'ltr' }]}>
          <ScrollView>
            {places.map(place => (
              <Pressable key={place.id} accessibilityRole="button" onPress={() => { setSelected(place); setFocusPoint(place); }} style={{ paddingVertical: 12 }}>
                <Text style={[styles.placeName, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{place.name}</Text>
                {place.address ? <Text style={{ color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }}>{place.address}</Text> : null}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Selected Place Bottom Card */}
      {(selected || selectedGoldenStreet || selectedGoldenRoad || selectedDevGoldenRoad) && (
         <View style={[styles.bottomCard, { bottom: tabBarReservation, backgroundColor: colors.card, borderColor: colors.border }]}>
          {selected && (
            <View style={styles.flex}>
              <Text style={[styles.placeName, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{selected.name}</Text>
              {isVerifiedWorkshop(selected) && <Text style={[styles.verified, { color: colors.success, textAlign: rtl ? 'right' : 'left' }]}>{t('map.verifiedWorkshop')}</Text>}
              {selected.address && <Text style={[styles.detail, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{selected.address}</Text>}
              {location && <Text style={[styles.distance, { color: colors.primary, textAlign: rtl ? 'right' : 'left' }]}>{t('map.distance', { distance: formatNumber(Number(distanceKm(location, selected).toFixed(1))) })}</Text>}
                {canonicalRoute?.metricsPending && <Text style={[styles.routeSummary, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('map.routeMetricsPending')}</Text>}
                {routeSummary && <Text style={[styles.routeSummary, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('map.routeSummary', { distance: formatRouteDistance(routeSummary.distanceMeters), duration: formatRouteDuration(routeSummary.durationSeconds) })}</Text>}

              <View style={[styles.placeActions, { marginTop: 16 }]}>
                <Pressable testID="map-route" accessibilityRole="button" onPress={() => void previewRoute(selected)} style={[styles.action, { backgroundColor: NEON_RED }]}>
                  <Feather name="navigation" size={18} color="#fff" />
                  <Text style={[styles.actionText, { color: '#fff' }]}>{t('map.route')}</Text>
                </Pressable>
                {navigationSession?.route && !routeLoading && !isNativeBeta && (
                  <Pressable accessibilityRole="button" onPress={() => { setGuidanceStatus(guidanceActive ? 'idle' : 'starting'); setGuidanceAction(guidanceActive ? 'stop' : 'start'); }} style={[styles.action, { backgroundColor: colors.secondary }]}>
                    <Text style={[styles.actionText, { color: colors.foreground }]}>{guidanceActive ? t('map.stopGuidance') : t('map.startGuidance')}</Text>
                  </Pressable>
                )}
              </View>
              {isNativeBeta && navigationSession?.route && <Text style={[styles.routeError, { color: colors.mutedForeground, marginTop: 8 }]}>{t('map.guidanceUnavailableBeta')}</Text>}
              {routeError && <Text style={[styles.routeError, { color: colors.mutedForeground, marginTop: 8 }]}>{t('map.routeUnavailable')}</Text>}
            </View>
          )}

          {selectedGoldenRoad && (
            <View style={styles.flex}>
              <Text style={[styles.placeName, { color: '#D4AF37', textAlign: rtl ? 'right' : 'left' }]}>{locale === 'ar' || locale === 'ar-SA' ? selectedGoldenRoad.nameAr : locale === 'tr' ? selectedGoldenRoad.nameTr : selectedGoldenRoad.nameEn}</Text>
              <Text style={[styles.detail, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{selectedGoldenRoad.city} · {selectedGoldenRoad.governorate}</Text>
              <Text style={[styles.detail, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>
                {locale === 'ar' || locale === 'ar-SA' ? 'البداية' : locale === 'tr' ? 'Başlangıç' : 'Start'}: {selectedGoldenRoad.startPoint ? `${selectedGoldenRoad.startPoint.latitude.toFixed(4)}, ${selectedGoldenRoad.startPoint.longitude.toFixed(4)}` : '—'}
                {'  ·  '}{locale === 'ar' || locale === 'ar-SA' ? 'النهاية' : locale === 'tr' ? 'Bitiş' : 'End'}: {selectedGoldenRoad.endPoint ? `${selectedGoldenRoad.endPoint.latitude.toFixed(4)}, ${selectedGoldenRoad.endPoint.longitude.toFixed(4)}` : '—'}
              </Text>
              <Text style={[styles.detail, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left', marginTop: 6 }]}>{selectedGoldenRoad.safetyNotes || selectedGoldenRoad.legalRestrictions}</Text>
              <Text style={[styles.distance, { color: colors.primary, textAlign: rtl ? 'right' : 'left' }]}>{(selectedGoldenRoad.routeLengthMeters / 1000).toFixed(1)} km · {Math.round(selectedGoldenRoad.estimatedRideTimeSeconds / 60)} min · {selectedGoldenRoad.category} · {selectedGoldenRoad.verificationStatus}</Text>
              <View style={[styles.placeActions, { marginTop: 16 }]}>
                {selectedGoldenRoad.startPoint && <Pressable accessibilityRole="button" onPress={() => void previewRoute(selectedGoldenRoad.startPoint!)} style={[styles.action, { backgroundColor: NEON_RED }]}><Text style={[styles.actionText, { color: '#fff' }]}>{locale === 'ar' || locale === 'ar-SA' ? 'اذهب للبداية' : locale === 'tr' ? 'BAŞLANGICA GİT' : 'GO TO START'}</Text></Pressable>}
                {selectedGoldenRoad.endPoint && <Pressable accessibilityRole="button" onPress={() => void previewRoute(selectedGoldenRoad.endPoint!)} style={[styles.action, { backgroundColor: colors.secondary }]}><Text style={[styles.actionText, { color: colors.foreground }]}>{locale === 'ar' || locale === 'ar-SA' ? 'اذهب للنهاية' : locale === 'tr' ? 'SONA GİT' : 'GO TO END'}</Text></Pressable>}
              </View>
              <Pressable accessibilityRole="button" onPress={() => {
                 void previewNearestRoadEndpoint(selectedGoldenRoad);
              }} style={[styles.action, { marginTop: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }]}><Text style={[styles.actionText, { color: colors.foreground }]}>{locale === 'ar' || locale === 'ar-SA' ? 'الأقرب' : locale === 'tr' ? 'EN YAKIN' : 'NEAREST'}</Text></Pressable>
              {routeError && <Text style={[styles.routeError, { color: colors.mutedForeground, marginTop: 8 }]}>{t('map.routeUnavailable')}</Text>}
            </View>
          )}

          {selectedGoldenStreet && (
            <View style={styles.flex}>
              <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Text style={{ fontSize: 20 }}>⭐</Text>
                <Text style={[styles.placeName, { color: '#FFD700', textAlign: rtl ? 'right' : 'left', marginBottom: 0 }]}>{selectedGoldenStreet.street_name}</Text>
              </View>
              <Text style={[styles.detail, { color: colors.foreground, textAlign: rtl ? 'right' : 'left', marginTop: 4, fontFamily: 'Inter_600SemiBold' }]}>{selectedGoldenStreet.city}</Text>
              <Text style={[styles.detail, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left', marginTop: 6 }]}>{selectedGoldenStreet.description}</Text>
              {location && <Text style={[styles.distance, { color: colors.primary, textAlign: rtl ? 'right' : 'left' }]}>{t('map.distance', { distance: formatNumber(Number(distanceKm(location, selectedGoldenStreet.markerLocation).toFixed(1))) })}</Text>}

               {canonicalRoute?.metricsPending && <Text style={[styles.routeSummary, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('map.routeMetricsPending')}</Text>}
               {routeSummary && <Text style={[styles.routeSummary, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('map.routeSummary', { distance: formatRouteDistance(routeSummary.distanceMeters), duration: formatRouteDuration(routeSummary.durationSeconds) })}</Text>}

              <View style={[styles.placeActions, { marginTop: 16 }]}>
                  <Pressable accessibilityRole="button" onPress={() => void previewRoute(selectedGoldenStreet.markerLocation)} style={[styles.action, { backgroundColor: NEON_RED }]}>
                  <Feather name="navigation" size={18} color="#fff" />
                  <Text style={[styles.actionText, { color: '#fff' }]}>{t('map.route')}</Text>
                </Pressable>
              </View>
              {routeError && <Text style={[styles.routeError, { color: colors.mutedForeground, marginTop: 8 }]}>{t('map.routeUnavailable')}</Text>}
            </View>
          )}
          {selectedDevGoldenRoad && (
            <View style={styles.flex}>
              <Text style={[styles.placeName, { color: '#F97316', textAlign: rtl ? 'right' : 'left' }]}>
                {selectedDevGoldenRoad.label}
              </Text>
              <Text style={[styles.detail, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left', marginTop: 6 }]}>
                {selectedDevGoldenRoad.source} · observed {selectedDevGoldenRoad.observedAt}
              </Text>
              <Text style={[styles.detail, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left', marginTop: 4 }]}>
                Start: {selectedDevGoldenRoad.startPoint.latitude.toFixed(4)}, {selectedDevGoldenRoad.startPoint.longitude.toFixed(4)} · End: {selectedDevGoldenRoad.endPoint.latitude.toFixed(4)}, {selectedDevGoldenRoad.endPoint.longitude.toFixed(4)}
              </Text>
              <Text style={[styles.routeError, { color: colors.mutedForeground, marginTop: 6 }]}>
                Development visualization only. Not published, not verified for motorcycle access, and not guidance.
              </Text>
              <View style={[styles.placeActions, { marginTop: 12 }]}>
                <Pressable accessibilityRole="button" onPress={() => void previewRoute(selectedDevGoldenRoad.endPoint)} style={[styles.action, { backgroundColor: NEON_RED }]}>
                  <Text style={[styles.actionText, { color: '#fff' }]}>ROUTE PREVIEW</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => void previewRoute(selectedDevGoldenRoad.startPoint)} style={[styles.action, { backgroundColor: colors.secondary }]}>
                  <Text style={[styles.actionText, { color: colors.foreground }]}>START</Text>
                </Pressable>
              </View>
              <Pressable accessibilityRole="button" onPress={() => {
                const nearest = location ? (
                  (location.latitude - selectedDevGoldenRoad.startPoint.latitude) ** 2 + (location.longitude - selectedDevGoldenRoad.startPoint.longitude) ** 2 <=
                  (location.latitude - selectedDevGoldenRoad.endPoint.latitude) ** 2 + (location.longitude - selectedDevGoldenRoad.endPoint.longitude) ** 2
                    ? selectedDevGoldenRoad.startPoint : selectedDevGoldenRoad.endPoint
                ) : selectedDevGoldenRoad.startPoint;
                void previewRoute(nearest);
              }} style={[styles.action, { marginTop: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }]}>
                <Text style={[styles.actionText, { color: colors.foreground }]}>APPROXIMATE NEAREST ENDPOINT</Text>
              </Pressable>
              {routeError && <Text style={[styles.routeError, { color: colors.mutedForeground, marginTop: 8 }]}>{t('map.routeUnavailable')}</Text>}
            </View>
          )}
        </View>
      )}

      <Modal transparent animationType="slide" visible={goldenRoadsOpen} onRequestClose={() => setGoldenRoadsOpen(false)}>
        <View style={styles.sheetLayer}>
          <Pressable style={styles.sheetBackdrop} accessibilityLabel={t('common.close')} onPress={() => setGoldenRoadsOpen(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'android' ? 'padding' : undefined} style={{ maxHeight: '82%' }}>
          <View style={[styles.servicesSheet, { backgroundColor: colors.card, borderColor: colors.border, maxHeight: '100%' }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.sheetTitle, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>
              {locale === 'ar' || locale === 'ar-SA' ? 'الطرق الذهبية' : locale === 'tr' ? 'Altın Yollar' : 'Golden Roads'}
            </Text>
            {goldenRoads.length > 0 && <Pressable accessibilityRole="button" onPress={() => { setGoldenRoadsOpen(false); void handleFilter('goldenRoads'); }} style={{ alignSelf: rtl ? 'flex-start' : 'flex-end', paddingVertical: 6 }}>
              <Text style={{ color: colors.mutedForeground }}>{locale === 'ar' || locale === 'ar-SA' ? 'إيقاف الطرق الذهبية' : locale === 'tr' ? 'Altın Yolları kapat' : 'Turn off Golden Roads'}</Text>
            </Pressable>}
            {goldenRoadsGloballyEmpty
              ? <Text testID="golden-roads-global-empty" style={{ color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left', paddingVertical: 18 }}>
                  {locale === 'ar' || locale === 'ar-SA'
                    ? 'نعمل على تجهيز طرق ذهبية موثقة للانطلاق.'
                    : locale === 'tr' ? 'Doğrulanmış Altın Yollar hazırlanıyor.' : 'Verified Golden Roads are being prepared.'}
                </Text>
              : <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
                  <Pressable accessibilityRole="button" onPress={() => { setGoldenRegion(''); void handleFilter('goldenRoads', true, { region: '', city: goldenCity, governorate: goldenGovernorate }); }} style={[styles.sheetOption, { minHeight: 42, paddingHorizontal: 12, borderColor: colors.border }]}><Text style={{ color: colors.foreground }}>{locale === 'ar' || locale === 'ar-SA' ? 'كل المناطق' : locale === 'tr' ? 'Tüm bölgeler' : 'All regions'}</Text></Pressable>
                  {publishedGoldenRegions.map((region) => <Pressable key={region.code} accessibilityRole="button" onPress={() => { setGoldenRegion(region.code); void handleFilter('goldenRoads', true, { region: region.code, city: goldenCity, governorate: goldenGovernorate }); }} style={[styles.sheetOption, { minHeight: 42, paddingHorizontal: 12, borderColor: goldenRegion === region.code ? colors.primary : colors.border }]}><Text style={{ color: colors.foreground }}>{locale === 'ar' || locale === 'ar-SA' ? region.nameAr : locale === 'tr' ? region.nameTr : region.nameEn}</Text></Pressable>)}
                </ScrollView>
                <TextInput value={goldenCity} onChangeText={setGoldenCity} onSubmitEditing={(event) => void handleFilter('goldenRoads', true, { region: goldenRegion, city: event.nativeEvent.text, governorate: goldenGovernorate })} placeholder={locale === 'ar' || locale === 'ar-SA' ? 'المدينة' : locale === 'tr' ? 'Şehir' : 'City'} placeholderTextColor={colors.mutedForeground} style={[styles.input, { color: colors.foreground, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, height: 44 }]} />
                <TextInput value={goldenGovernorate} onChangeText={setGoldenGovernorate} onSubmitEditing={(event) => void handleFilter('goldenRoads', true, { region: goldenRegion, city: goldenCity, governorate: event.nativeEvent.text })} placeholder={locale === 'ar' || locale === 'ar-SA' ? 'المحافظة' : locale === 'tr' ? 'Valilik' : 'Governorate'} placeholderTextColor={colors.mutedForeground} style={[styles.input, { color: colors.foreground, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, height: 44, marginTop: 8 }]} />
                <Pressable accessibilityRole="button" onPress={() => void handleFilter('goldenRoads', true)} style={[styles.action, { marginTop: 8, backgroundColor: '#D4AF37' }]}><Text style={[styles.actionText, { color: '#111' }]}>{locale === 'ar' || locale === 'ar-SA' ? 'تطبيق التصفية' : locale === 'tr' ? 'Filtreleri uygula' : 'Apply filters'}</Text></Pressable>
              </>}
            <ScrollView style={{ marginTop: 10 }} contentContainerStyle={{ gap: 10 }}>
              {goldenRoads.map((road) => <Pressable key={road.id} accessibilityRole="button" onPress={() => { setSelectedGoldenRoad(road); setGoldenRoadsOpen(false); setFocusPoint(roadCoordinates(road)[0]); }} style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 14 }}>
                <Text style={[styles.placeName, { color: '#D4AF37', fontSize: 17, textAlign: rtl ? 'right' : 'left' }]}>{locale === 'ar' ? road.nameAr : locale === 'tr' ? road.nameTr : road.nameEn}</Text>
                <Text style={[styles.detail, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{road.startPoint ? `${road.startPoint.latitude.toFixed(3)}, ${road.startPoint.longitude.toFixed(3)}` : '—'} → {road.endPoint ? `${road.endPoint.latitude.toFixed(3)}, ${road.endPoint.longitude.toFixed(3)}` : '—'}</Text>
                <Text style={[styles.detail, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{(road.routeLengthMeters / 1000).toFixed(1)} km · {Math.round(road.estimatedRideTimeSeconds / 60)} min · {road.category} · {road.verificationStatus}</Text>
                {road.safetyNotes ? <Text style={[styles.detail, { color: colors.mutedForeground, marginTop: 4, textAlign: rtl ? 'right' : 'left' }]}>{road.safetyNotes}</Text> : null}
              </Pressable>)}
                {!goldenRoadsGloballyEmpty && !loading && !error && goldenRoads.length === 0 && <Text style={{ color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }}>{locale === 'ar' || locale === 'ar-SA' ? 'لا توجد طرق ذهبية منشورة في هذه المنطقة حاليًا.' : locale === 'tr' ? 'Şu anda bu bölgede yayınlanmış Altın Yol yok.' : 'No published Golden Roads are available in this area right now.'}</Text>}
              {error && <Text style={{ color: colors.destructive, textAlign: rtl ? 'right' : 'left' }}>{locale === 'ar' || locale === 'ar-SA' ? 'تعذر تحميل الطرق الذهبية. حاول مجددًا.' : locale === 'tr' ? 'Altın Yollar yüklenemedi. Tekrar deneyin.' : 'Golden Roads could not be loaded. Try again.'}</Text>}
            </ScrollView>
          </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal
        transparent
        animationType="slide"
        visible={servicesOpen}
        onRequestClose={() => setServicesOpen(false)}
      >
        <View style={styles.sheetLayer}>
          <Pressable
            accessibilityLabel={t('common.close')}
            style={styles.sheetBackdrop}
            onPress={() => setServicesOpen(false)}
          />
          <KeyboardAvoidingView behavior={Platform.OS === 'android' ? 'padding' : undefined} style={{ maxHeight: '82%' }}>
          <View style={[styles.servicesSheet, { backgroundColor: colors.card, borderColor: colors.border, maxHeight: '100%' }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.sheetTitle, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t('map.services')}</Text>
            {([
              ['fuel', 'droplet', 'map.fuel'],
              ['service', 'tool', isBetaStack ? 'map.workshop' : 'map.maintenance'],
              ['dealer', 'briefcase', 'map.dealers'],
              ['wash', 'cloud-rain', isBetaStack ? 'map.wash' : 'map.washStations'],
              ['cafes', 'coffee', isBetaStack ? 'map.cafes' : 'map.cafesStops'],
              ['restAreas', 'map-pin', 'map.restAreas'],
            ] as const).map(([filter, icon, label]) => (
              <Pressable
                key={filter}
                onPress={() => selectService(filter)}
                style={[styles.sheetOption, {
                  flexDirection: rtl ? 'row-reverse' : 'row',
                  backgroundColor: activeFilter === filter ? colors.secondary : 'transparent',
                  borderColor: colors.border,
                }]}
              >
                <View style={[styles.sheetIcon, { backgroundColor: colors.background }]}>
                  <Feather name={icon} size={20} color={colors.primary} />
                </View>
                <Text style={[styles.sheetOptionText, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>{t(label)}</Text>
              </Pressable>
            ))}
          </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  nativeUnavailable: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, paddingBottom: 72, gap: 12 },
  nativeUnavailableTitle: { fontFamily: 'Inter_700Bold', fontSize: 20, lineHeight: 28 },
  nativeUnavailableBody: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 22 },
  topUI: { position: 'absolute', left: 16, right: 16, zIndex: 10 },
  mapProviderStatus: { position: 'absolute', left: 20, right: 20, zIndex: 9, fontFamily: 'Inter_400Regular', fontSize: 10, textAlign: 'center' },
  searchRow: { height: 60, borderRadius: 30, borderWidth: 1, alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5 },
  input: { flex: 1, height: 60, fontFamily: 'Inter_500Medium', fontSize: 16 },
  micBtn: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  validation: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 4, marginLeft: 16 },
  primaryActions: { gap: 10, marginTop: 12 },
  primaryAction: { flex: 1, minHeight: 48, borderWidth: 1, borderRadius: 24, paddingHorizontal: 14, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.12, shadowRadius: 5, elevation: 3 },
  primaryActionText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  hotspotsAction: { shadowColor: '#8A6D00', shadowOpacity: 0.28 },

  speedUI: { position: 'absolute', left: 24, zIndex: 10, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  speedValue: { fontFamily: 'Inter_700Bold', fontSize: 48, color: '#fff', letterSpacing: -1 },
  speedLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: '#FFD700' },

  sideControls: { position: 'absolute', zIndex: 10, gap: 12 },
  controlBtn: { width: 60, height: 60, borderRadius: 30, borderWidth: 1, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.2, shadowRadius: 6, elevation: 4 },

  statusOverlay: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 10, pointerEvents: 'none' },
  statusBox: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 24, borderWidth: 1, shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.15, shadowRadius: 8, elevation: 4 },
  locationNotice: { position: 'absolute', left: 16, right: 16, padding: 12, borderRadius: 14, borderWidth: 1, zIndex: 11 },

  bottomCard: { position: 'absolute', bottom: 0, left: 0, right: 0, borderWidth: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, zIndex: 20, shadowColor: '#000', shadowOffset: {width: 0, height: -4}, shadowOpacity: 0.1, shadowRadius: 12, elevation: 8 },
  flex: { flex: 1, minWidth: 0, maxWidth: '100%' },
  placeName: { minWidth: 0, maxWidth: '100%', flexShrink: 1, fontFamily: 'Inter_700Bold', fontSize: 20, marginBottom: 4 },
  detail: { minWidth: 0, maxWidth: '100%', flexShrink: 1, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },
  verified: { fontFamily: 'Inter_600SemiBold', fontSize: 13, marginBottom: 4 },
  distance: { minWidth: 0, maxWidth: '100%', flexShrink: 1, fontFamily: 'Inter_600SemiBold', fontSize: 13, marginTop: 6 },
  routeSummary: { fontFamily: 'Inter_600SemiBold', fontSize: 14, marginTop: 8 },
  placeActions: { flexDirection: 'row', gap: 12 },
  action: { height: 50, flex: 1, borderRadius: 25, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  routeError: { fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' },
  sheetLayer: { flex: 1, justifyContent: 'flex-end' },
  sheetBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.48)' },
  servicesSheet: { borderWidth: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 28, gap: 10 },
  sheetHandle: { width: 42, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 6 },
  sheetTitle: { fontFamily: 'Inter_700Bold', fontSize: 20, marginBottom: 4 },
  sheetOption: { minHeight: 58, borderWidth: 1, borderRadius: 18, alignItems: 'center', gap: 12, paddingHorizontal: 14 },
  sheetIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  sheetOptionText: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 15 },
});
