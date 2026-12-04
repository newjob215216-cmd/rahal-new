import assert from 'node:assert/strict';
import test from 'node:test';
import { getClientMapStack, getMapConfiguration, getNativeMapStack } from './mapConfiguration.ts';

const metadata = (providerStack: 'osm' | 'photon-valhalla') => ({
  attribution: 'OSM',
  tileUrlTemplate: 'https://tiles.example/{z}/{x}/{y}.png',
  tileKind: 'raster' as const,
  providerStack,
  providers: {
    search: providerStack === 'photon-valhalla' ? 'Photon' : 'Nominatim/Overpass',
    nearby: 'Overpass',
    routing: providerStack === 'photon-valhalla' ? 'Valhalla' : 'OSRM',
    guidance: 'none' as const,
  },
  availability: { search: true, nearby: true, routing: true, tiles: true },
  capabilities: {
    forwardGeocoding: true, reverseGeocoding: true, waypoints: true,
    nearestSuitableEndpoint: false, turnInstructions: true, cancellation: true,
  },
});

test('default stack preserves platform renderers', () => {
  assert.equal(getClientMapStack(undefined), 'default');
  assert.equal(getMapConfiguration(metadata('osm'), 'native').renderer, 'google');
  assert.equal(getMapConfiguration(metadata('osm'), 'web').renderer, 'raster');
});

test('native build profile is authoritative over stray environment flags', () => {
  assert.equal(getNativeMapStack('maplibre-beta'), 'beta');
  assert.equal(getNativeMapStack('google-default'), 'default');
  assert.equal(getNativeMapStack('unexpected'), null);
});

test('beta exposes actual server provider capabilities', () => {
  const config = getMapConfiguration(metadata('osm'), 'native', 'beta');
  assert.equal(config.renderer, 'maplibre');
  assert.equal(config.search, 'Nominatim/Overpass');
  assert.equal(config.routing, 'OSRM');
  assert.equal(config.mismatch, true);
  assert.equal(config.betaCapabilities.routePreview, 'supported');
  assert.equal(config.betaCapabilities.routeGeometry, 'supported');
  assert.equal(config.betaCapabilities.distance, 'supported');
  assert.equal(config.betaCapabilities.eta, 'supported');
  assert.equal(config.betaCapabilities.turnInstructions, 'supported');
  assert.equal(config.betaCapabilities.guidance, 'unsupported');
  assert.equal(getMapConfiguration(metadata('photon-valhalla'), 'native', 'beta').search, 'Photon');
  assert.equal(getMapConfiguration(metadata('photon-valhalla'), 'native', 'beta').nearby, 'Overpass');
  assert.equal(getMapConfiguration(metadata('photon-valhalla'), 'native', 'beta').betaCapabilities.forwardGeocoding, 'supported');
  assert.equal(getMapConfiguration(metadata('photon-valhalla'), 'native', 'beta').betaCapabilities.waypoints, 'supported');
  assert.equal(getMapConfiguration(metadata('photon-valhalla'), 'native', 'beta').betaCapabilities.nearestSuitableEndpoint, 'unsupported');
  assert.equal(getMapConfiguration(metadata('photon-valhalla'), 'native', 'beta').betaCapabilities.turnInstructions, 'supported');
});

test('beta does not claim route support before authoritative metadata arrives', () => {
  const config = getMapConfiguration(null, 'native', 'beta');
  assert.equal(config.serverProviderStack, 'unknown');
  assert.equal(config.betaCapabilities.routePreview, 'unavailable');
  assert.equal(config.betaCapabilities.distance, 'unavailable');
  assert.match(config.basemap, /metadata pending/);
});