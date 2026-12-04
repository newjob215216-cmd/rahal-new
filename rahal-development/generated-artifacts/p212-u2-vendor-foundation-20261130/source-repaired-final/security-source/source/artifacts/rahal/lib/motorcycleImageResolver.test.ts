import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { resolveMotorcycleImageCandidates, verifiedCatalogImage, type MotorcycleImageIdentity, type MotorcycleImageMetadata } from './motorcycleImageResolver.ts';

const bike: MotorcycleImageIdentity = {
  configurationId: 'cfg-1', manufacturer: 'Honda', model: 'CBR600RR', year: '2024',
};
const catalog: MotorcycleImageMetadata = {
  configurationId: 'cfg-1', manufacturer: 'Honda', model: 'CBR600RR', year: '2024',
  image: { imageUrl: 'https://cdn.example/cbr.jpg', licenseStatus: 'LICENSED', sourceId: 'src-1', sourceUrl: 'https://source.example/cbr' },
};

test('verified catalog image requires exact identity and provenance', () => {
  assert.equal(verifiedCatalogImage(bike, catalog), 'https://cdn.example/cbr.jpg');
  assert.equal(verifiedCatalogImage(bike, { ...catalog, configurationId: 'other' }), undefined);
  assert.equal(verifiedCatalogImage(bike, { ...catalog, model: 'CBR1000RR' }), undefined);
  assert.equal(verifiedCatalogImage(bike, { ...catalog, year: '2023' }), undefined);
  assert.equal(verifiedCatalogImage(bike, { ...catalog, image: { ...catalog.image, licenseStatus: 'UNKNOWN' } }), undefined);
  assert.equal(verifiedCatalogImage(bike, { ...catalog, image: { ...catalog.image, sourceId: undefined } }), undefined);
  assert.equal(verifiedCatalogImage(bike, { ...catalog, image: { ...catalog.image, sourceUrl: 'http://source.example/cbr' } }), undefined);
  assert.equal(verifiedCatalogImage(bike, { ...catalog, image: { ...catalog.image, imageUrl: 'http://cdn.example/cbr.jpg' } }), undefined);
});

test('uploaded image has priority over verified model image and default', () => {
  const candidates = resolveMotorcycleImageCandidates({ ...bike, imageUri: 'file:///private/current.jpg' }, catalog);
  assert.deepEqual(candidates, [
    { kind: 'private', uri: 'file:///private/current.jpg' },
    { kind: 'catalog', uri: 'https://cdn.example/cbr.jpg' },
    { kind: 'default' },
  ]);
});

test('missing or unverified image resolves to neutral default', () => {
  assert.deepEqual(resolveMotorcycleImageCandidates(bike), [{ kind: 'default' }]);
  assert.deepEqual(resolveMotorcycleImageCandidates(bike, { ...catalog, manufacturer: 'Yamaha' }), [{ kind: 'default' }]);
});

test('pending replacement is first, and removal falls back to catalog then default', () => {
  const replacement = resolveMotorcycleImageCandidates({ ...bike, imageUri: 'https://private/old.jpg' }, catalog, 'file:///private/new.jpg');
  assert.equal(replacement[0].kind, 'private');
  assert.equal((replacement[0] as { uri: string }).uri, 'file:///private/new.jpg');

  const removed = resolveMotorcycleImageCandidates({ ...bike, imageUri: undefined }, catalog);
  assert.deepEqual(removed, [{ kind: 'catalog', uri: 'https://cdn.example/cbr.jpg' }, { kind: 'default' }]);
});

test('Garage, Home, Details, and Edit all use the same resolver-backed image view', () => {
  for (const screen of ['app/(tabs)/garage.tsx', 'app/(tabs)/index.tsx', 'app/bike/[id].tsx', 'app/bike/[id]/edit.tsx']) {
    const source = fs.readFileSync(screen, 'utf8');
    assert.match(source, /<MotorcycleImage[\s\S]*?motorcycle=\{/);
    assert.doesNotMatch(source, /garage-bike\.jpg/);
  }
  const edit = fs.readFileSync('app/bike/[id]/edit.tsx', 'utf8');
  assert.match(edit, /draftUri=\{photoFile\?\.uri\}/);
  assert.match(edit, /motorcycle\.imagePath && !photoUploading/);
});