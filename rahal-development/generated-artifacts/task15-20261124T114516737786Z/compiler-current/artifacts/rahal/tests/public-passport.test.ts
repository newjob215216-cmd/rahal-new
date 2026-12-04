import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const route = readFileSync(new URL('../app/passport/[bikeId]/index.tsx', import.meta.url), 'utf8');
const share = readFileSync(new URL('../lib/passportShare.ts', import.meta.url), 'utf8');
const server = readFileSync(new URL('../../api-server/src/routes/passport.ts', import.meta.url), 'utf8');

test('public Passport requires an RPS share and matches the permanent identity', () => {
  assert.match(route, /const \{ isSignedIn \} = useAuth\(\)/);
  assert.match(route, /!isSignedIn \|\| hasShareQuery/);
  assert.match(route, /: <SignedInPassportPreviewScreen \/>/);
  assert.match(route, /RPS-\[A-Za-z0-9_\-\]\{16,32\}/);
  assert.match(route, /\/api\/passport\/s\/\$\{encodeURIComponent\(publicShareId\)\}\.json/);
  assert.match(route, /value\.identity\?\.publicId === publicId/);
  assert.match(route, /setPassport\(null\)/);
  assert.match(route, /loadedKey ===/);
  assert.match(route, /t\('passport\.publicLinkHelp'\)/);
  assert.doesNotMatch(route, /JSON\.stringify\(passport\)/);
});

test('public Passport renders consented service and evidence fields without private paths', () => {
  assert.match(route, /t\('passport\.setting\.maintenance'\)/);
  assert.match(route, /record\.completedAt/);
  assert.match(route, /record\.work/);
  assert.match(route, /record\.provenance/);
  assert.match(route, /t\('passport\.provenance\.workshopAssociated'\)/);
  assert.match(route, /t\('passport\.publicEvidenceBody'\)/);
  assert.doesNotMatch(route, /storageKey|selectedPhotoPaths|privateObject/);
});

test('server-issued Passport links use the web route without removing legacy API routes', () => {
  assert.match(server, /\/passport\/\$\{encodeURIComponent\(permanentPublicId\)\}\?share=/);
  assert.match(server, /router\.get\("\/passport\/s\/:publicShareId\.json"/);
  assert.match(share, /canonicalUrl/);
});