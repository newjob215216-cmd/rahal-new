import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('passport QR presentation keeps the full encoded URL while using a centered quiet zone', () => {
  const source = readFileSync('app/passport/[bikeId]/share.tsx', 'utf8');
  assert.match(source, /QRCode value=\{url\}/);
  assert.match(source, /qrBrand/);
  assert.match(source, /padding: 18, backgroundColor: '#fff'/);
  assert.match(source, /accessibilityLabel=\{url\}/);
  assert.match(source, /primaryShare && !state\?\.stale && renderPassportLink/);
  assert.match(source, /testID="passport-share-link"/);
  assert.match(source, /testID="passport-copy-link"/);
  assert.match(source, /testID="passport-save-qr"/);
  assert.match(source, /refresh\(bikeId\)/);
  assert.match(source, /activeShares\.length === 0/);
  assert.match(source, /visibleNewShare \? renderNewShareResult\(\) : view === 'list' \? renderList\(\)/);
  assert.match(source, /!passportAvailable\(state\)/);
  assert.match(source, /share\.status === PassportShareMetadataStatus\.REVOKED/);
});

test('owner Passport screen shows the current public QR, share and copy, while the public web route checks the same identity', () => {
  const source = readFileSync('app/passport/[bikeId]/index.tsx', 'utf8');
  assert.match(source, /activeShares\.map\(s => s\.canonicalUrl && passportPublicUrl/);
  assert.match(source, /permanentPublicId: state\?\.preview\?\.identity\.publicId/);
  assert.match(source, /QRCode value=\{activeUrl\}/);
  assert.match(source, /Share\.share\(\{ url: authorized\.url, message: authorized\.url \}\)/);
  assert.match(source, /copyPassportUrl\(authorized\.url\)/);
  assert.match(source, /value\.identity\?\.publicId === publicId/);
});

test('garage and motorcycle profile cards constrain long values for RTL layouts', () => {
  const garage = readFileSync('app/(tabs)/garage.tsx', 'utf8');
  const profile = readFileSync('app/bike/[id].tsx', 'utf8');
  assert.match(garage, /minWidth: 0/);
  assert.match(garage, /numberOfLines=\{2\}/);
  assert.match(garage, /direction: rtl \? 'rtl' : 'ltr'/);
  assert.match(profile, /minWidth: 0/);
  assert.match(profile, /numberOfLines=\{3\}/);
  assert.match(profile, /textAlign: rtl \? 'right' : 'left'/);
});