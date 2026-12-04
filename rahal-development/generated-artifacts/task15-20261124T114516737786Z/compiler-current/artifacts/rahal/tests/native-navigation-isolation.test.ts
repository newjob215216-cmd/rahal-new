import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('Map route probes native capability before loading the SDK-backed view', () => {
  const screen = readFileSync('app/(tabs)/map.tsx', 'utf8');
  assert.doesNotMatch(screen, /^import\s+.*RahalMapView.*from\s+['"]@\/components\/map\/RahalMapView['"]/m);
  const guard = screen.indexOf('resolveNativeMapStack(');
  const google = screen.indexOf("require('@/components/map/RahalMapView')");
  const maplibre = screen.indexOf("require('@/components/map/RahalMapLibreView.native')");
  assert.ok(guard >= 0 && google > guard && maplibre > guard, 'both native SDKs must load only after the selected module probe');
  const resolver = readFileSync('lib/providers/nativeNavigationAvailability.ts', 'utf8');
  assert.match(resolver, /hasModule\(getModule, 'MLRNMapViewModule'\)/);
  assert.match(resolver, /hasNativeNavigationModule\(getModule\)/);
  assert.match(screen, /nativeBetaProfile = betaStack && Platform\.OS !== 'web'/);
  assert.match(screen, /function NativeNavigationUnavailable\(\)[\s\S]*?testID="native-navigation-unavailable"[\s\S]*?map\.nativeBuildRequired[\s\S]*?map\.nativeBuildInstruction/);
  assert.match(screen, /return <MapContent RahalMapView=\{RahalMapView\} isNativeBeta=\{/);
});

test('the Map fallback leaves root, Garage, and other tabs free of SDK imports', () => {
  for (const file of ['app/_layout.tsx', 'app/(tabs)/_layout.tsx', 'app/(tabs)/garage.tsx', 'app/(tabs)/index.tsx']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /@googlemaps\/react-native-navigation-sdk|RahalMapView\.native/);
  }
  assert.match(readFileSync('components/map/RahalMapView.native.tsx', 'utf8'), /<NavigationView/);
});

test('the MapLibre beta surface is a provider-neutral preview with published-only overlays', () => {
  const source = readFileSync('components/map/RahalMapLibreView.native.tsx', 'utf8');
  const screen = readFileSync('app/(tabs)/map.tsx', 'utf8');
   assert.doesNotMatch(source, /OPEN_FREEMAP_STYLE|tiles\.openfreemap\.org\/styles\/liberty/);
  assert.match(source, /routeCoordinates/);
  assert.match(source, /locationPoint/);
  assert.match(source, /r\.isPublished && r\.verificationStatus === 'PUBLISHED'/);
  assert.match(source, /NATIVE_PLACES_UNAVAILABLE/);
  assert.match(source, /MapLibre deliberately does not claim beta navigation support/);
  assert.match(screen, /isBetaStack\s*\?\s*await postMapRoute\(routeRequest\)/);
  assert.match(screen, /routeRequest=\{Platform\.OS === 'web' \|\| isNativeBeta \? null : routeRequest\}/);
});

test('development fixture is explicit and isolated from published Golden Roads', () => {
  const source = readFileSync('components/map/RahalMapLibreView.native.tsx', 'utf8');
  assert.match(source, /devGoldenRoadFixture/);
  assert.match(source, /showDevGoldenRoadFixture/);
  assert.match(source, /unverified/);
  const fixture = readFileSync('lib/goldenRoadDevFixture.ts', 'utf8');
  assert.doesNotMatch(fixture, /isPublished|verificationStatus|PUBLISHED/);
  assert.doesNotMatch(readFileSync('lib/goldenRoadsModel.ts', 'utf8'), /fixture|synthetic/i);
});