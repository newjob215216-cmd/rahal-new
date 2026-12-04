import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';

const keys = [
  'map.fuel', 'map.workshop', 'map.wash', 'map.dealer', 'map.parts', 'map.branch',
  'map.optional', 'map.ready', 'map.denied', 'map.allow', 'map.unavailable', 'map.inaccurate',
  'map.route', 'map.routeLoading', 'map.routeSummary', 'map.routeUnavailable', 'map.externalMaps',
  'map.verifiedWorkshop', 'map.usingBike',
  'map.configurationLoading', 'map.configurationUnavailable',
  'map.startGuidance', 'map.stopGuidance', 'map.destination', 'map.nativeBuildRequired', 'map.nativeBuildInstruction',
  'map.satelliteUnavailable', 'map.trafficOn', 'map.trafficOff',
  'map.askPlaceholder', 'map.hotspots', 'map.service', 'map.kmh', 'map.speed', 'map.themeSwitcher', 'map.voiceSearch',
  'map.services', 'map.maintenance', 'map.washStations', 'map.cafesStops',
];

test('map experience has English, Arabic, and Turkish localization parity', () => {
  const source = fs.readFileSync('localization/index.ts', 'utf8');
  for (const key of keys) {
    assert.ok([...source.matchAll(new RegExp(`"${key.replaceAll('.', '\\.')}"\\s*:\\s*"`, 'g'))].length >= 3, `${key} must have EN, AR, and TR values`);
  }
});

test('web and native maps retain interaction, route, location, and attribution states', () => {
  const web = fs.readFileSync('components/map/RahalMapView.web.tsx', 'utf8');
  const native = fs.readFileSync('components/map/RahalMapView.native.tsx', 'utf8');
  const screen = fs.readFileSync('app/(tabs)/map.tsx', 'utf8');
  assert.match(web, /data-testid="web-interactive-map"/);
  assert.match(web, /onPointerMove/);
  assert.match(web, /onWheel/);
  assert.match(web, /<polyline/);
  assert.match(web, /metadata\.attribution/);
  assert.match(native, /<NavigationView/);
  assert.match(native, /onRoutePrepared/);
  assert.doesNotMatch(native, /react-native-webview|ReactNativeWebView/);
  assert.doesNotMatch(screen, /tile\.openstreetmap\.org/);
  assert.match(screen, /useState<MapMetadata \| null>\(null\)/);
  assert.match(web, /if \(!metadata\)/);
});

test('Arabic map localization remains true RTL', () => {
  const source = fs.readFileSync('localization/index.ts', 'utf8');
  assert.match(source, /isRTL = \(locale: LocaleCode\) => locale === "ar"/);
  assert.match(source, /document\.documentElement\.dir = rtl \? "rtl" : "ltr"/);
});