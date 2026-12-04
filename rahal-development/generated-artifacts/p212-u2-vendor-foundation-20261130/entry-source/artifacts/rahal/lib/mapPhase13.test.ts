import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAP_CATEGORIES,
  classifyNativeProvider,
  classifyWebLocationCapability,
  formatRouteDistance,
  formatRouteDuration,
  isVerifiedWorkshop,
  shouldPersistMapCoordinates,
} from './mapPhase13.ts';

test('keeps the six API map categories canonical', () => {
  assert.deepEqual(MAP_CATEGORIES, [
    'fuel', 'motorcycle_workshop', 'motorcycle_wash',
    'motorcycle_dealer', 'parts_store', 'manufacturer_branch',
  ]);
});

test('distinguishes optional web capability and native provider states', () => {
  assert.equal(classifyWebLocationCapability(undefined), 'unavailable');
  assert.equal(classifyWebLocationCapability({}), 'idle');
  assert.equal(classifyNativeProvider({ locationServicesEnabled: true, gpsAvailable: true }), 'granted');
  assert.equal(classifyNativeProvider({ locationServicesEnabled: false, gpsAvailable: true }), 'unavailable');
  assert.equal(classifyNativeProvider({ locationServicesEnabled: true, gpsAvailable: false }), 'unavailable');
});

test('formats route details and only marks authoritative workshops verified', () => {
  assert.equal(formatRouteDistance(12_300), '12.3 km');
  assert.equal(formatRouteDuration(3_660), '1 h 1 min');
  assert.equal(isVerifiedWorkshop({ category: 'motorcycle_workshop', source: 'phase12_workshop', verificationStatus: 'VERIFIED' }), true);
  assert.equal(isVerifiedWorkshop({ category: 'motorcycle_workshop', source: 'nominatim', verificationStatus: 'VERIFIED' }), false);
  assert.equal(shouldPersistMapCoordinates(), false);
});