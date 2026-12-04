import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { GOLDEN_STREETS } from '../constants/goldenStreets.ts';

test('Golden Streets uses the exact dense Phase 3.1 route records', () => {
  assert.deepEqual(GOLDEN_STREETS.map((street) => street.id), [
    'riyadh_anas',
    'riyadh_tahlia',
    'riyadh_turki_first',
    'jeddah_corniche',
    'khobar_turki',
    'dammam_corniche',
    'jeddah_king_abdulaziz',
    'taif_al_hada',
    'abha_al_soudah',
  ]);
  assert.ok(GOLDEN_STREETS.every((street) => street.type === 'CRUISING_STREET'));
  assert.ok(GOLDEN_STREETS.every((street) => street.coordinates.length >= 3));
  assert.ok(GOLDEN_STREETS.every((street) => street.markerLocation));
});

test('Speed threshold and location options are correctly implemented in map.tsx', () => {
  const mapCode = fs.readFileSync('app/(tabs)/map.tsx', 'utf8');
  assert.match(mapCode, /SPEED_MODE_THRESHOLD_KMH\s*=\s*DEFAULT_MAP_SETTINGS\.speedModeThresholdKmh/);
  assert.match(mapCode, /setIsHighSpeed\(snapshot\.speedKmh >= SPEED_MODE_THRESHOLD_KMH\)/);
});

test('Native RahalMapView uses the official Navigation SDK surface', () => {
  const nativeCode = fs.readFileSync('components/map/RahalMapView.native.tsx', 'utf8');
  assert.match(nativeCode, /NavigationProvider/);
  assert.match(nativeCode, /useNavigation\(\)/);
  assert.match(nativeCode, /<NavigationView/);
  assert.match(nativeCode, /showTermsAndConditionsDialog/);
  assert.match(nativeCode, /NavigationSessionStatus/);
  assert.match(nativeCode, /RouteStatus/);
  assert.doesNotMatch(nativeCode, /react-native-webview|window\.ReactNativeWebView|DirectionsService/);
  /*
  assert.match(nativeCode, /lat: \$\{RIYADH_CENTER\.latitude\}, lng: \$\{RIYADH_CENTER\.longitude\}/);
  assert.match(nativeCode, /zoom: \$\{RIYADH_ZOOM\}/);
   assert.match(nativeCode, /libraries=places,geometry/);
   assert.match(nativeCode, /new google\.maps\.places\.PlacesService/);
   assert.match(nativeCode, /nearbySearch/);
   assert.match(nativeCode, /new google\.maps\.DirectionsService/);
   assert.match(nativeCode, /new google\.maps\.DirectionsRenderer/);
  assert.match(nativeCode, /preserveViewport: true/);
   assert.match(nativeCode, /polylineOptions: \{ strokeColor: "#FFD700", strokeOpacity: 0\.9, strokeWeight: 6, zIndex: 50 \}/);
   assert.doesNotMatch(nativeCode, /TrafficLayer/);
   assert.match(nativeCode, /function updateMapStyle\(themeType\)/);
   assert.match(nativeCode, /themeType === "satellite"/);
   assert.match(nativeCode, /map\.setMapTypeId\("hybrid"\)/);
   assert.match(nativeCode, /themeType === "dark"/);
   assert.match(nativeCode, /map\.setOptions\(\{ styles: lightStyle \}\)/);
   assert.match(nativeCode, /map\.setOptions\(\{ styles: nightStyle \}\)/);
   assert.match(nativeCode, /baseUrl: 'https:\/\/localhost'/);
   assert.match(nativeCode, /originWhitelist=\{\['\*'\]\}/);
   assert.match(nativeCode, /API Key Restriction Issue/);
   assert.match(nativeCode, /webViewRef\.current\?\.postMessage/);
   assert.match(nativeCode, /window\.addEventListener\("message", receiveNativeMessage\)/);
   assert.match(nativeCode, /document\.addEventListener\("message", receiveNativeMessage\)/);
  assert.match(nativeCode, /strokeColor: "#E53935"/);
  assert.match(nativeCode, /window\.ReactNativeWebView\.postMessage/);
  assert.match(nativeCode, /type: "placePress"/);
  assert.match(nativeCode, /type: "goldenStreetPress"/);
   assert.match(nativeCode, /type: "routeResult"/);
  assert.match(nativeCode, /html, body, #map/);
  assert.match(nativeCode, /renderToHardwareTextureAndroid/);
  assert.match(nativeCode, /style=\{\{ flex: 1, width: '100%', height: '100%' \}\}/);
  assert.match(nativeCode, /width: '100%', height: '100%'/);
  assert.match(nativeCode, /zIndex: 0/); */
});

test('Expo config injects the Google Maps key into both native platforms', () => {
  const configCode = fs.readFileSync('app.config.js', 'utf8');
  assert.match(configCode, /googleMaps/);
  assert.doesNotMatch(configCode, /react-native-maps/);
  assert.doesNotMatch(configCode, /throw new Error/);
});

test('Map cameras fit the complete route when route geometry arrives', () => {
  const nativeCode = fs.readFileSync('components/map/RahalMapView.native.tsx', 'utf8');
  const webCode = fs.readFileSync('components/map/RahalMapView.web.tsx', 'utf8');
  assert.match(nativeCode, /NavigationView/);
  assert.match(nativeCode, /providerManaged: true/);
  assert.match(nativeCode, /coordinates: \[\]/);
  assert.match(webCode, /const fittedZoom =/);
  assert.match(webCode, /setCenter\(fitted\.center\)/);
  assert.match(webCode, /setZoom\(fitted\.fittedZoom\)/);
});

test('Web RahalMapView uses CSS filters for themes and avoids react-native-maps', () => {
  const webCode = fs.readFileSync('components/map/RahalMapView.web.tsx', 'utf8');
  assert.doesNotMatch(webCode, /react-native-maps/);
  assert.match(webCode, /stroke="#FFD700"/);
  assert.match(webCode, /filter: themeFilter/);
});

test('Native location foreground tracking does not persist', () => {
  const mapPhase13 = fs.readFileSync('lib/mapPhase13.ts', 'utf8');
  assert.match(mapPhase13, /shouldPersistMapCoordinates\(\): false/);
});

test('Native routing stays inside RAHAL while web retains server routing', () => {
  const mapCode = fs.readFileSync('app/(tabs)/map.tsx', 'utf8');
  assert.doesNotMatch(mapCode, /Linking\.openURL|canOpenURL|openExternalMaps|map-directions/);
  assert.match(mapCode, /getMapRoute\(/);
  assert.match(mapCode, /canonicalRoute \? \[\.\.\.canonicalRoute\.coordinates\] : null/);
  assert.doesNotMatch(mapCode, /decodePolyline|route\?\.polyline/);
});

test('Map UI exposes two primary actions and native live service requests', () => {
  const mapCode = fs.readFileSync('app/(tabs)/map.tsx', 'utf8');
  const nativeCode = fs.readFileSync('components/map/RahalMapView.native.tsx', 'utf8');
  assert.match(mapCode, /testID="map-services"/);
  assert.match(mapCode, /testID="map-hotspots"/);
  assert.doesNotMatch(mapCode, /styles\.chipsRow|styles\.chip/);
  assert.match(mapCode, /\['fuel', 'droplet', 'map\.fuel'\]/);
  assert.match(mapCode, /\['service', 'tool', 'map\.maintenance'\]/);
  assert.match(mapCode, /\['wash', 'cloud-rain', 'map\.washStations'\]/);
  assert.match(mapCode, /\['cafes', 'coffee', 'map\.cafesStops'\]/);
  assert.match(mapCode, /placeSearchRequest/);
  assert.match(nativeCode, /NavigationView/);
  assert.match(nativeCode, /onRoutePrepared/);
  assert.match(mapCode, /onPlacesResult/);
  assert.match(nativeCode, /showTermsAndConditionsDialog/);
  assert.match(nativeCode, /RouteStatus/);
  assert.doesNotMatch(mapCode, /mapFallbackPlaces|local_fallback/);
});
