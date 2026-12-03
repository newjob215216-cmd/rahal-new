import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { capabilitiesFor, accountCapabilities, guestRouteAllowed, capabilityForRoute } from '../lib/capabilities.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
test('all account capabilities deny guests and allow authenticated sessions', () => {
  for (const key of accountCapabilities) {
    assert.equal(capabilitiesFor(false)[key], false, key);
    assert.equal(capabilitiesFor(true)[key], true, key);
  }
});
test('shared navigation permits exploration and temporary profile editing, not private routes', () => {
  for (const route of [['(tabs)'], ['(tabs)', 'garage'], ['(tabs)', 'map'], ['(tabs)', 'ride'], ['(tabs)', 'ai'], ['add-bike'], ['bike', '[id]'], ['bike', '[id]', 'edit'], ['auth']]) {
    assert.equal(guestRouteAllowed(route), true, route.join('/'));
  }
  for (const route of [['passport', 'id'], ['history', 'id'], ['maintenance', 'id'], ['sale', 'id'], ['monetization'], ['account'], ['ride-history', 'id']]) {
    assert.equal(guestRouteAllowed(route), false, route.join('/'));
  }
  const layout = read('app/_layout.tsx');
  assert.equal((layout.match(/<Stack screenOptions/g) ?? []).length, 1);
  assert.match(layout, /guestRouteAllowed\(segments\)/);
  assert.match(layout, /entry: 'protected'/);
});
test('root redirect keeps a navigator mounted and denied routes cannot mount domain effects', () => {
  const layout = read('app/_layout.tsx').split('function RootLayoutNav()')[1].split('export default function RootLayout()')[0];
  assert.doesNotMatch(layout, /return <Redirect/);
  assert.ok(layout.indexOf('<Stack screenOptions') < layout.indexOf('<Redirect'));
  assert.match(layout, /<Stack.Protected guard=\{canExplore\}>/);
  assert.match(layout, /<Stack.Protected guard=\{sessionIsSignedIn\}>/);
  for (const path of ['/account', '/health/id', '/maintenance/id', '/history/id', '/passport/id', '/sale/id', '/ride-history/id', '/monetization']) {
    const capability = capabilityForRoute(path);
    assert.ok(capability, path);
    assert.equal(capabilitiesFor(false)[capability], false);
  }
  for (const path of ['/map', '/ride', '/ai', '/add-bike', '/bike/id/edit']) assert.equal(capabilityForRoute(path), null);
  for (const path of ['app/(tabs)/index.tsx', 'app/bike/[id].tsx', 'app/(tabs)/ai.tsx', 'app/add-bike.tsx']) {
    assert.match(read(path), /const router = useCapabilityRouter\(\)/);
  }
});
test('temporary garage dispatch never invokes the authenticated create or persistence path', () => {
  const source = read('context/GarageContext.tsx');
  const adapter = source.slice(source.indexOf('const temporaryValue:'));
  assert.match(adapter, /guest.addMotorcycle/);
  assert.match(adapter, /guest.updateMotorcycle/);
  assert.match(adapter, /saveRide: deny/);
  assert.match(adapter, /saveMotorcyclePhoto: deny/);
  assert.doesNotMatch(adapter, /customFetch|AsyncStorage|bootstrap|enqueue|upload|createPassport|HealthScore/);
});
test('the existing catalog selections power guest addition; photo and requests require an account', () => {
  const add = read('app/add-bike.tsx');
  for (const api of ['listCatalogManufacturers', 'listCatalogYears', 'listCatalogModels', 'resolveCatalogConfiguration']) assert.ok(add.includes(api));
  assert.match(add, /if \(!isGuestMode && !isSessionReady\)/);
  assert.match(add, /const pickImage = async \(\) => \{\s*if \(isGuestMode\)/);
  assert.match(add, /const submitMissingBikeRequest = async \(\) => \{\s*if \(isGuestMode\)/);
});
test('map uses the same provider renderer and anonymous bounded search without guest motorcycle or coordinates', () => {
  const map = read('app/(tabs)/map.tsx');
  assert.match(map, /return <AuthenticatedMapScreen \/>/);
  assert.match(map, /searchPublicMapPlaces\(\{ q: text \}\)/);
  assert.match(map, /if \(!requireCapability\('canTrackRide'\)\) return/);
  assert.doesNotMatch(map, /AsyncStorage|startLocationUpdatesAsync|requestBackgroundPermissionsAsync/);
  const ride = read('app/(tabs)/ride.tsx');
  assert.match(ride, /if \(!selectedMotorcycle \|\| !canTrackRide\)/);
  assert.match(ride, /const start = async \(\) => \{\s*if \(!requireCapability\('canTrackRide'\)\) return/);
});