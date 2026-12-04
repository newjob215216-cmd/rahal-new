import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseTextSearchResults, geocodeResultsToPlaces, shouldUseAuthenticatedGeocoding } from './mapSearchPolicy.ts';

test('authenticated geocoding is never selected for Guest mode', () => {
  assert.equal(shouldUseAuthenticatedGeocoding(true), false);
  assert.equal(shouldUseAuthenticatedGeocoding(false), true);
});

test('geocoded destinations retain provenance without becoming motorcycle services', () => {
  const [place] = geocodeResultsToPlaces([{
    id: 'city-1', name: 'Amman', latitude: 31.95, longitude: 35.91,
    address: 'Amman, Jordan', source: 'photon',
  }]);
  assert.equal(place.source, 'photon');
  assert.equal(place.category, undefined);
  assert.equal(place.verificationStatus, undefined);
  assert.equal(place.latitude, 31.95);
});

test('existing service results retain precedence over generic destinations', () => {
  const service = { id: 'shop', name: 'Rider Workshop', latitude: 1, longitude: 2, category: 'motorcycle_workshop' as const };
  const destination = { id: 'city', name: 'Amman', latitude: 3, longitude: 4 };
  assert.deepEqual(chooseTextSearchResults([service], [destination]), [service]);
  assert.deepEqual(chooseTextSearchResults([], [destination]), [destination]);
  assert.equal(chooseTextSearchResults([], [destination])[0].category, undefined);
});