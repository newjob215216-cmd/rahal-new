import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasVerifiedPublishedGoldenRoad,
  normalizeGoldenRoad,
  riderVisibleGoldenRoadRegions,
  roadCoordinates,
  type GoldenRoadRegion,
} from './goldenRoadsModel.ts';

const published = {
  id: 'road-1', nameEn: 'Coastal Loop', nameAr: 'حلقة الساحل', nameTr: 'Sahil Döngüsü',
  region: 'R1', city: 'City', governorate: 'Gov', category: 'scenic', motorcycleAccess: true,
  startPoint: { latitude: 1, longitude: 2 }, endPoint: { latitude: 3, longitude: 4 },
  routeGeometry: { type: 'LineString', coordinates: [[2, 1], [3, 2.1], [4, 3]] },
  routeLengthMeters: 1000, estimatedRideTimeSeconds: 60, safetyNotes: '', legalRestrictions: '',
  sourceUrls: ['https://example.test/source'], verificationStatus: 'PUBLISHED', isPublished: true,
};

test('Golden Roads accept only published authentic LineString geometry', () => {
  const road = normalizeGoldenRoad(published);
  assert.ok(road);
  assert.deepEqual(roadCoordinates(road), [
    { latitude: 1, longitude: 2 }, { latitude: 2.1, longitude: 3 }, { latitude: 3, longitude: 4 },
  ]);
  assert.equal(normalizeGoldenRoad({ ...published, isPublished: false }), null);
  assert.equal(normalizeGoldenRoad({ ...published, routeGeometry: { type: 'Point', coordinates: [2, 1] } }), null);
  assert.ok(normalizeGoldenRoad({ ...published, routeGeometry: { type: 'LineString', coordinates: [[2, 1], [4, 3]] } }));
  assert.equal(normalizeGoldenRoad({ ...published, routeGeometry: { type: 'LineString', coordinates: [[2, 1], [2, 1]] } }), null);
  assert.equal(normalizeGoldenRoad({ ...published, motorcycleAccess: false }), null);
  assert.equal(normalizeGoldenRoad({ ...published, verificationStatus: 'NEEDS_REVIEW' }), null);
  for (const status of ['DRAFT', 'RESEARCHED', 'GEOMETRY_VERIFIED', 'ACCESS_VERIFIED', 'NEEDS_REVIEW', 'ARCHIVED']) {
    assert.equal(normalizeGoldenRoad({ ...published, verificationStatus: status }), null);
  }
  assert.equal(normalizeGoldenRoad({ ...published, isPublished: false, verificationStatus: 'PUBLISHED' }), null);
});

test('Golden Roads rider coverage keeps only verified regions and exposes a global empty state', () => {
  const regions: GoldenRoadRegion[] = [
    { code: 'R1', nameEn: 'Region One', nameAr: 'المنطقة الأولى', nameTr: 'Bölge Bir', coverageStatus: 'NO_VERIFIED_GOLDEN_ROAD' },
    { code: 'R2', nameEn: 'Region Two', nameAr: 'المنطقة الثانية', nameTr: 'Bölge İki', coverageStatus: 'HAS_VERIFIED_GOLDEN_ROAD' },
  ];
  assert.equal(hasVerifiedPublishedGoldenRoad([]), false);
  assert.equal(hasVerifiedPublishedGoldenRoad([regions[0]]), false);
  assert.equal(hasVerifiedPublishedGoldenRoad(regions), true);
  assert.deepEqual(riderVisibleGoldenRoadRegions(regions), [regions[1]]);
});