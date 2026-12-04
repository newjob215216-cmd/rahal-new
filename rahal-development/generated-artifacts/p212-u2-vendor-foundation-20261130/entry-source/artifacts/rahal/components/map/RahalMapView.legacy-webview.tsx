/**
 * NON-PRODUCTION ROLLBACK ARCHIVE — UNIMPORTED / UNRESOLVED.
 * Remove only after physical native validation. Production must use the SDK
 * implementation in RahalMapView.native.tsx; this file is never imported.
 */
import Constants from 'expo-constants';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { MapMetadata, MapPlace } from '@workspace/api-client-react';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import type { Coordinates, GoldenStreet } from '@/constants/goldenStreets';
import { MAP_LIGHT_STYLE, MAP_NIGHT_STYLE } from '@/constants/mapStyles';

const RIYADH_CENTER = { latitude: 24.7136, longitude: 46.6753 };
const RIYADH_ZOOM = 12;
const EXPO_PUBLIC_GOOGLE_MAPS_API_KEY =
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ??
  Constants.expoConfig?.extra?.googleMapsApiKey;

type Props = {
  theme: 'night' | 'day' | 'satellite';
  places: MapPlace[];
  goldenStreets: GoldenStreet[];
  showGoldenStreets: boolean;
  focusedGoldenStreet: GoldenStreet | null;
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
  routeRequest?: { key: number; origin: Coordinates | null; destination: Coordinates } | null;
  onPlacesResult?: (places: MapPlace[]) => void;
  onPlacesLoading?: (loading: boolean) => void;
  onPlacesError?: (status: string) => void;
  onRouteResult?: (summary: { key: number; origin: Coordinates | null; distanceMeters: number; durationSeconds: number; coordinates: Coordinates[] }) => void;
  onRouteError?: () => void;
};

type MapPayload = {
  theme: 'dark' | 'light' | 'satellite';
  places: Array<Pick<MapPlace, 'id' | 'name' | 'latitude' | 'longitude'>>;
  goldenStreets: Array<{
    id: string;
    name: string;
    markerLocation: Coordinates;
    coordinates: Coordinates[];
  }>;
  showGoldenStreets: boolean;
  focusedGoldenStreetId: string | null;
  focusPoint: Coordinates | null;
  routeCoordinates: Coordinates[];
  locationPoint: Coordinates | null;
  placeSearchRequest: { key: number; type: string; keyword?: string } | null;
  routeRequest: { key: number; origin: Coordinates | null; destination: Coordinates } | null;
};

type BridgeMessage =
  | { type: 'placePress'; id: string }
  | { type: 'goldenStreetPress'; id: string }
  | { type: 'routePress' }
  | { type: 'mapPress'; coordinate: Coordinates }
  | { type: 'placesLoading'; key: number }
  | { type: 'placesResult'; places: Array<{
      id: string;
      name: string;
      latitude: number;
      longitude: number;
      address?: string | null;
      phone?: string | null;
      website?: string | null;
      category?: MapPlace['category'];
    }>; key: number; status?: string }
  | { type: 'placesError'; key: number; status: string }
  | { type: 'routeResult'; key: number; origin: Coordinates | null; distanceMeters: number; durationSeconds: number; coordinates: Coordinates[] }
  | { type: 'routeError'; key: number; status: string }
  | { type: 'apiRestrictionError' }
  | { type: 'ready' }
  | { type: 'error'; message?: string };

function isValidCoordinate(value: unknown): value is Coordinates {
  if (!value || typeof value !== 'object') return false;
  const point = value as Partial<Coordinates>;
  return Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.latitude ?? 91) <= 90 &&
    Math.abs(point.longitude ?? 181) <= 180;
}

function sanitizeMapStyle(value: unknown): unknown[] {
  try {
    if (!Array.isArray(value)) return [];
    const parsed = JSON.parse(JSON.stringify(value)) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.every((entry) => {
      if (!entry || typeof entry !== 'object') return false;
      const candidate = entry as { stylers?: unknown };
      return candidate.stylers === undefined || Array.isArray(candidate.stylers);
    }) ? parsed : [];
  } catch (error) {
    console.error('RAHAL WebView map style validation failed.', error);
    return [];
  }
}

function serializeForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function buildMapHtml(apiKey: string, nightStyle: unknown[], lightStyle: unknown[]): string {
  const encodedKey = encodeURIComponent(apiKey);
  const encodedNightStyle = serializeForScript(nightStyle);
  const encodedLightStyle = serializeForScript(lightStyle);
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
  <style>
    html, body, #map {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      overflow: hidden;
      background: #121212;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    (function () {
      var map = null;
      var payload = null;
       var overlays = [];
       var goldenRenderers = [];
       var goldenMarkers = [];
       var routeRenderer = null;
       var placesService = null;
       var directionsService = null;
      var lastCameraKey = "";
       var lastGoldenKey = "";
       var lastPlacesRequestKey = 0;
       var lastRouteRequestKey = 0;
      var nightStyle = ${encodedNightStyle};
       var lightStyle = ${encodedLightStyle};

      function post(message) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(message));
        }
      }

      function point(value) {
        return { lat: value.latitude, lng: value.longitude };
      }

      function clearOverlays() {
        overlays.forEach(function (overlay) { overlay.setMap(null); });
        overlays = [];
      }

      function clearGoldenRenderers() {
         goldenRenderers.forEach(function (renderer) { renderer.setMap(null); });
          goldenMarkers.forEach(function (marker) { marker.setMap(null); });
         goldenRenderers = [];
          goldenMarkers = [];
       }

      function addOverlay(overlay) {
        overlay.setMap(map);
        overlays.push(overlay);
        return overlay;
      }

      function fit(points, cameraKey) {
        if (!map || points.length < 2 || lastCameraKey === cameraKey) return;
        var bounds = new google.maps.LatLngBounds();
        points.forEach(function (coordinate) { bounds.extend(point(coordinate)); });
        lastCameraKey = cameraKey;
        map.fitBounds(bounds, { top: 140, right: 72, bottom: 240, left: 72 });
      }

       function placeCategory(request) {
         if (request.type === "fuel") return "fuel";
         if (request.type === "wash") return "motorcycle_wash";
         if (request.type === "service") return "motorcycle_workshop";
         return null;
       }

       function updateMapStyle(themeType) {
         if (!map) return;
         if (themeType === "satellite") {
           map.setMapTypeId("hybrid");
           map.setOptions({ styles: [] });
         } else if (themeType === "dark") {
           map.setMapTypeId("roadmap");
           map.setOptions({ styles: nightStyle });
         } else {
           map.setMapTypeId("roadmap");
           map.setOptions({ styles: lightStyle });
         }
       }

       function searchPlaces(request) {
         if (!placesService || !map || !request || request.key === lastPlacesRequestKey) return;
         lastPlacesRequestKey = request.key;
         post({ type: "placesLoading", key: request.key });
          if (!payload || !payload.locationPoint) {
            console.warn("[RAHAL Places] nearbySearch status: GPS_UNAVAILABLE");
            post({ type: "placesError", key: request.key, status: "GPS_UNAVAILABLE" });
            return;
          }
          map.setCenter(point(payload.locationPoint));
          var searchLocation = map.getCenter();
         var search = {
            location: searchLocation,
           radius: 8000,
           type: request.type === "fuel" ? "gas_station" :
             request.type === "wash" ? "car_wash" :
             request.type === "service" ? "car_repair" : "cafe"
         };
         if (request.keyword) search.keyword = request.keyword;
         placesService.nearbySearch(search, function (results, status) {
           if (request.key !== lastPlacesRequestKey) return;
           if (status === google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
              console.warn("[RAHAL Places] nearbySearch status:", status);
              post({ type: "placesResult", places: [], key: request.key, status: String(status) });
             return;
           }
           if (status !== google.maps.places.PlacesServiceStatus.OK || !results) {
              console.warn("[RAHAL Places] nearbySearch status:", status);
              post({ type: "placesError", key: request.key, status: String(status || "UNKNOWN_ERROR") });
             return;
           }
           var places = results.filter(function (place) {
             return place.place_id && place.name && place.geometry && place.geometry.location;
           }).map(function (place) {
             var position = place.geometry.location;
             var mapped = {
               id: "google:" + place.place_id,
               name: String(place.name),
               latitude: position.lat(),
               longitude: position.lng(),
               address: place.vicinity || place.formatted_address || null,
               phone: place.formatted_phone_number || null,
               website: place.website || null
             };
             var category = placeCategory(request);
             if (category) mapped.category = category;
             return mapped;
           });
           post({ type: "placesResult", places: places, key: request.key });
         });
       }

       function renderGoldenStreet(street) {
         if (!directionsService || !payload || !payload.showGoldenStreets || !street.coordinates || street.coordinates.length < 2) return;
          var goldenKey = lastGoldenKey;
         var origin = point(street.coordinates[0]);
         var destination = point(street.coordinates[street.coordinates.length - 1]);
         var renderer = new google.maps.DirectionsRenderer({
           map: map,
           suppressMarkers: true,
           preserveViewport: true,
            polylineOptions: { strokeColor: "#FFD700", strokeOpacity: 0.9, strokeWeight: 6, zIndex: 50 }
         });
         goldenRenderers.push(renderer);
         directionsService.route({
           origin: origin,
           destination: destination,
           travelMode: google.maps.TravelMode.DRIVING
         }, function (result, status) {
            if (goldenKey !== lastGoldenKey || !payload || !payload.showGoldenStreets) {
              renderer.setMap(null);
              return;
            }
            if (status !== google.maps.DirectionsStatus.OK || !result.routes[0]) {
              renderer.setMap(null);
              if (status === google.maps.DirectionsStatus.REQUEST_DENIED) {
                post({ type: "apiRestrictionError" });
              }
              return;
            }
            renderer.setDirections(result);
            var path = result.routes[0].overview_path || [];
            if (path.length > 0) {
              var marker = new google.maps.Marker({
                map: map,
                position: path[Math.floor(path.length / 2)],
                title: street.name,
                label: { text: "★", color: "#FFD700", fontSize: "24px" },
                zIndex: 60
              });
              marker.addListener("click", function () {
                post({ type: "goldenStreetPress", id: street.id });
              });
              goldenMarkers.push(marker);
            }
         });
       }

       function syncGoldenStreets() {
         var nextKey = payload && payload.showGoldenStreets
           ? JSON.stringify(payload.goldenStreets.map(function (street) {
               return [street.id, street.coordinates[0], street.coordinates[street.coordinates.length - 1]];
             }))
           : "";
         if (nextKey === lastGoldenKey) return;
         clearGoldenRenderers();
         lastGoldenKey = nextKey;
         if (!nextKey) return;
         payload.goldenStreets.forEach(renderGoldenStreet);
       }

       function requestRoute(request) {
         if (!directionsService || !map || !request || request.key === lastRouteRequestKey) return;
         if (routeRenderer) routeRenderer.setMap(null);
         lastRouteRequestKey = request.key;
         var origin = request.origin ? point(request.origin) : map.getCenter();
         var renderer = new google.maps.DirectionsRenderer({
           map: map,
           suppressMarkers: true,
           preserveViewport: true,
           polylineOptions: { strokeColor: "#E53935", strokeOpacity: 1, strokeWeight: 6, zIndex: 110 }
         });
         routeRenderer = renderer;
         directionsService.route({
           origin: origin,
           destination: point(request.destination),
           travelMode: google.maps.TravelMode.DRIVING
         }, function (result, status) {
           if (request.key !== lastRouteRequestKey || renderer !== routeRenderer) {
             renderer.setMap(null);
             return;
           }
           if (status !== google.maps.DirectionsStatus.OK || !result.routes[0]) {
             renderer.setMap(null);
              post({ type: "routeError", key: request.key, status: String(status || "UNKNOWN_ERROR") });
             return;
           }
           renderer.setDirections(result);
           var leg = result.routes[0].legs && result.routes[0].legs[0];
           if (result.routes[0].overview_path && result.routes[0].overview_path.length > 1) {
             var bounds = new google.maps.LatLngBounds();
             result.routes[0].overview_path.forEach(function (coordinate) { bounds.extend(coordinate); });
             map.fitBounds(bounds, { top: 140, right: 72, bottom: 240, left: 72 });
           }
           post({
             type: "routeResult",
             key: request.key,
             origin: leg && leg.start_location
               ? { latitude: leg.start_location.lat(), longitude: leg.start_location.lng() }
               : (result.routes[0].overview_path && result.routes[0].overview_path.length > 0
                 ? { latitude: result.routes[0].overview_path[0].lat(), longitude: result.routes[0].overview_path[0].lng() }
                 : null),
             distanceMeters: leg && leg.distance ? leg.distance.value : 0,
             durationSeconds: leg && leg.duration ? leg.duration.value : 0,
             coordinates: (result.routes[0].overview_path || []).map(function (coordinate) {
               return { latitude: coordinate.lat(), longitude: coordinate.lng() };
             })
           });
         });
       }

      function render() {
        if (!map || !payload) return;
        clearOverlays();
         if (!payload.routeRequest && routeRenderer) {
           routeRenderer.setMap(null);
           routeRenderer = null;
           lastRouteRequestKey = 0;
         }
        updateMapStyle(payload.theme);

        payload.places.forEach(function (place) {
          var marker = addOverlay(new google.maps.Marker({
            position: { lat: place.latitude, lng: place.longitude },
            title: place.name
          }));
          marker.addListener("click", function () {
            post({ type: "placePress", id: place.id });
          });
        });

         syncGoldenStreets();

         if (payload.routeRequest) {
           requestRoute(payload.routeRequest);
        } else if (payload.focusedGoldenStreetId) {
          var focused = payload.goldenStreets.find(function (street) {
            return street.id === payload.focusedGoldenStreetId;
          });
          if (focused) fit(focused.coordinates, "golden:" + focused.id);
        } else if (payload.focusPoint) {
          var focusKey = "focus:" + payload.focusPoint.latitude + ":" + payload.focusPoint.longitude;
          if (lastCameraKey !== focusKey) {
            lastCameraKey = focusKey;
            map.panTo(point(payload.focusPoint));
            map.setZoom(Math.max(map.getZoom() || ${RIYADH_ZOOM}, 13));
          }
        }

        if (payload.locationPoint) {
          addOverlay(new google.maps.Marker({
            position: point(payload.locationPoint),
            clickable: false,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: "#4285F4",
              fillOpacity: 1,
              strokeColor: "#FFFFFF",
              strokeWeight: 2,
              scale: 7
            },
            zIndex: 999
          }));
        }
         if (payload.placeSearchRequest) searchPlaces(payload.placeSearchRequest);
      }

       function receiveNativeMessage(event) {
         try {
           var message = JSON.parse(event.data);
           if (message && message.type === "payload") {
             payload = message.payload;
             render();
           }
         } catch (error) {
           post({ type: "error", message: "Invalid native map payload" });
         }
       }

       window.addEventListener("message", receiveNativeMessage);
       document.addEventListener("message", receiveNativeMessage);

      window.RahalMap = {
        update: function (nextPayload) {
          payload = nextPayload;
          render();
        }
      };

      window.initRahalMap = function () {
        map = new google.maps.Map(document.getElementById("map"), {
          center: { lat: ${RIYADH_CENTER.latitude}, lng: ${RIYADH_CENTER.longitude} },
          zoom: ${RIYADH_ZOOM},
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: "greedy",
          mapTypeId: "roadmap",
          styles: nightStyle
        });
        map.addListener("click", function (event) {
          post({
            type: "mapPress",
            coordinate: { latitude: event.latLng.lat(), longitude: event.latLng.lng() }
          });
        });
         placesService = new google.maps.places.PlacesService(map);
         directionsService = new google.maps.DirectionsService();
        render();
        post({ type: "ready" });
      };

      window.addEventListener("error", function (event) {
        post({ type: "error", message: String(event.message || "Google Maps failed to load") });
      });
    })();
   </script>
   <script async defer src="https://maps.googleapis.com/maps/api/js?key=${encodedKey}&libraries=places,geometry&callback=initRahalMap"></script>
</body>
</html>`;
}

export function RahalMapView({
  theme,
  places,
  goldenStreets,
  showGoldenStreets,
  focusedGoldenStreet,
  focusPoint,
  routeCoordinates,
  hasLocation,
  locationPoint,
  onSelect,
  onSelectGoldenStreet,
  placeSearchRequest = null,
  routeRequest = null,
  onPlacesResult,
  onPlacesLoading,
  onPlacesError,
  onRouteResult,
  onRouteError,
}: Props) {
  const colors = useColors();
  const { t, rtl } = useLocalization();
  const webViewRef = useRef<WebView>(null);
  const [failed, setFailed] = useState(false);
  const [apiRestrictionIssue, setApiRestrictionIssue] = useState(false);
  const nightStyle = useMemo(() => sanitizeMapStyle(MAP_NIGHT_STYLE), []);
  const lightStyle = useMemo(() => sanitizeMapStyle(MAP_LIGHT_STYLE), []);
  const safePlaces = useMemo(() => places.filter(isValidCoordinate), [places]);
  const safeGoldenStreets = useMemo(
    () => goldenStreets
      .map((street) => ({
        ...street,
        coordinates: street.coordinates.filter(isValidCoordinate),
      }))
      .filter((street) => street.coordinates.length >= 2 && isValidCoordinate(street.markerLocation)),
    [goldenStreets],
  );
  const safeRoute = useMemo(
    () => routeCoordinates?.filter(isValidCoordinate) ?? [],
    [routeCoordinates],
  );
  const safeFocusPoint = isValidCoordinate(focusPoint) ? focusPoint : null;
  const safeLocationPoint = hasLocation && isValidCoordinate(locationPoint) ? locationPoint : null;
  const payload = useMemo<MapPayload>(() => ({
    theme: theme === 'night' ? 'dark' : theme === 'day' ? 'light' : 'satellite',
    places: safePlaces.map(({ id, name, latitude, longitude }) => ({ id, name, latitude, longitude })),
    goldenStreets: safeGoldenStreets.map((street) => ({
      id: street.id,
      name: street.street_name,
      markerLocation: street.markerLocation,
      coordinates: street.coordinates,
    })),
    showGoldenStreets,
    focusedGoldenStreetId: focusedGoldenStreet?.id ?? null,
    focusPoint: safeFocusPoint,
    routeCoordinates: safeRoute,
    locationPoint: safeLocationPoint,
    placeSearchRequest,
    routeRequest,
  }), [
    focusedGoldenStreet?.id,
    safeFocusPoint,
    safeGoldenStreets,
    safeLocationPoint,
    safePlaces,
    safeRoute,
    showGoldenStreets,
    theme,
    placeSearchRequest,
    routeRequest,
  ]);
  const html = useMemo(
    () => EXPO_PUBLIC_GOOGLE_MAPS_API_KEY
      ? buildMapHtml(EXPO_PUBLIC_GOOGLE_MAPS_API_KEY, nightStyle, lightStyle)
      : '',
    [lightStyle, nightStyle],
  );
  const sendPayload = useCallback(() => {
    webViewRef.current?.postMessage(JSON.stringify({ type: 'payload', payload }));
  }, [payload]);

  useEffect(() => {
    sendPayload();
  }, [sendPayload]);

  const onMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data) as BridgeMessage;
      if (message.type === 'ready') {
        setFailed(false);
        sendPayload();
      } else if (message.type === 'placePress') {
        const selected = safePlaces.find((place) => place.id === message.id);
        if (selected) onSelect(selected);
      } else if (message.type === 'goldenStreetPress') {
        const selected = safeGoldenStreets.find((street) => street.id === message.id);
        if (selected) onSelectGoldenStreet(selected);
       } else if (message.type === 'placesLoading' && message.key === placeSearchRequest?.key) {
        onPlacesLoading?.(true);
       } else if (message.type === 'placesResult' && message.key === placeSearchRequest?.key) {
         setApiRestrictionIssue(false);
         if (message.status) console.info('Google Places search status:', message.status);
        const livePlaces = message.places.filter(isValidCoordinate).map((place) => ({
          id: place.id,
          name: place.name,
          latitude: place.latitude,
          longitude: place.longitude,
          address: place.address ?? null,
          phone: place.phone ?? null,
          website: place.website ?? null,
           ...(place.category ? { category: place.category } : {}),
          source: 'google_places' as const,
          verificationStatus: null,
          manufacturer: null,
        }));
        onPlacesLoading?.(false);
        onPlacesResult?.(livePlaces);
       } else if (message.type === 'placesError' && message.key === placeSearchRequest?.key) {
         console.warn('Google Places search failed.', message.status);
         if (message.status === 'REQUEST_DENIED') setApiRestrictionIssue(true);
        onPlacesLoading?.(false);
         onPlacesError?.(message.status);
       } else if (message.type === 'routeResult' && message.key === routeRequest?.key) {
         setApiRestrictionIssue(false);
        onRouteResult?.({ key: message.key, origin: message.origin, distanceMeters: message.distanceMeters, durationSeconds: message.durationSeconds, coordinates: message.coordinates });
       } else if (message.type === 'routeError' && message.key === routeRequest?.key) {
         console.warn('Google Directions route failed.', message.status);
         if (message.status === 'REQUEST_DENIED') setApiRestrictionIssue(true);
        onRouteError?.();
       } else if (message.type === 'apiRestrictionError') {
         setApiRestrictionIssue(true);
      } else if (message.type === 'error') {
        console.error('Google Maps WebView failed to render.', message.message);
        setFailed(true);
      }
    } catch (error) {
      console.error('Invalid Google Maps WebView message.', error);
    }
  }, [onPlacesError, onPlacesLoading, onPlacesResult, onRouteError, onRouteResult, onSelect, onSelectGoldenStreet, placeSearchRequest?.key, routeRequest?.key, safeGoldenStreets, safePlaces, sendPayload]);

  if (!EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || failed) {
    return (
      <View
        accessibilityRole="alert"
        style={[styles.fallback, { backgroundColor: colors.background }]}
      >
        <Feather name="map" size={28} color={colors.mutedForeground} />
        <Text style={[styles.fallbackText, { color: colors.mutedForeground }]}>
          {t('map.configurationUnavailable')}
        </Text>
      </View>
    );
  }

  return (
    <View
      accessibilityLabel={t('map.interactive')}
      renderToHardwareTextureAndroid
      style={[styles.container, {
        direction: rtl ? 'rtl' : 'ltr',
        backgroundColor: theme === 'night' ? '#121212' : '#f5f5f5',
      }]}
    >
      <WebView
        ref={webViewRef}
        source={{ html, baseUrl: 'https://localhost' }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled={false}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        onLoadEnd={sendPayload}
        onMessage={onMessage}
        onError={(event) => {
          console.error('Google Maps WebView navigation failed.', event.nativeEvent);
          setFailed(true);
        }}
        style={{ flex: 1, width: '100%', height: '100%' }}
      />
      {apiRestrictionIssue && (
        <View accessibilityRole="alert" style={[styles.apiWarning, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="alert-triangle" size={18} color={colors.destructive} />
          <Text style={[styles.apiWarningText, { color: colors.foreground }]}>API Key Restriction Issue</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  apiWarning: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  apiWarningText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 0,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  fallback: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 24,
  },
  fallbackText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    textAlign: 'center',
  },
});