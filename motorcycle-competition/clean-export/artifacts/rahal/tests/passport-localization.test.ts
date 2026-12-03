import assert from 'node:assert';
import { test } from 'node:test';
import fs from 'node:fs';

test('Passport Localization Key Parity', () => {
  const content = fs.readFileSync('localization/index.ts', 'utf8');
  
  // Extract all passport.* keys from the file
  const passportKeysMatches = [...content.matchAll(/"passport\.[^"]+":\s*"/g)].map(m => m[0].split('"')[1]);
  const uniqueKeys = Array.from(new Set(passportKeysMatches));

  for (const key of uniqueKeys) {
    const regex = new RegExp(`"${key}":\\s*"([^"]+)"`, 'g');
    const matches = [...content.matchAll(regex)];
    
    assert.ok(matches.length >= 3, `Key ${key} does not have EN/AR/TR base translations. Found ${matches.length}`);
    
    const enVal = matches[0][1];
    const arVal = matches[1][1];
     const trVal = matches[2][1];

    // Assert that TR value is not a fallback to EN value
    if (enVal !== "" && isNaN(Number(enVal))) {
       assert.notStrictEqual(trVal, enVal, `Turkish translation for ${key} is identical to English: ${enVal}`);
    }
  }

  const composerSectionKeys = [
    'maintenance',
    'parts',
    'expenses',
    'documents',
    'damageIncidents',
    'health',
    'ownershipHistory',
    'photos',
    'history',
  ];
  for (const sectionKey of composerSectionKeys) {
    assert.ok(
      uniqueKeys.includes(`passport.setting.${sectionKey}`),
      `Missing localized Passport composer section: ${sectionKey}`,
    );
  }
  assert.ok(uniqueKeys.includes('passport.mileage'), 'Passport mileage label must be localized');
});

test('Passport, identity and transfer labels use the product terminology in Arabic', () => {
  const content = fs.readFileSync('localization/index.ts', 'utf8');
  for (const [key, value] of [
    ['passport.title', 'جواز سفر الدراجة'],
    ['passport.motorcycleIdentity', 'هوية الدراجة'],
    ['bike.transferCreate', 'إنشاء رمز نقل الملكية'],
    ['bike.transferShareCode', 'مشاركة هذا الرمز'],
    ['history.title', 'السجل الكامل'],
    ['bike.rideHistory', 'سجل الرحلات'],
    ['bike.serviceHistory', 'سجل الصيانة'],
    ['bike.fullHistory', 'السجل الكامل'],
    ['auth.continueGoogle', 'المتابعة باستخدام Google'],
    ['home.statusReady', 'جاهزة للانطلاق'],
  ]) {
    assert.ok(content.includes(`"${key}": "${value}"`), `${key} must use the approved Arabic wording`);
  }
});

test('Google retry and editable guest-entry copy are localized in EN/AR/TR', () => {
  const content = fs.readFileSync('localization/index.ts', 'utf8');
  const coreCatalogs = content.slice(content.indexOf('const coreTranslations'), content.indexOf('const startupAndTransferTranslations'));
  assert.equal(
    [...coreCatalogs.matchAll(/"auth\.googleRetry":\s*"([^"]+)"/g)].length,
    3,
    'Google retry copy must exist in English, Arabic, and Turkish',
  );
  assert.ok(content.includes('"auth.googleRetry": "تعذر تسجيل الدخول عبر Google. حاول مرة أخرى."'));

  for (const [key, value] of [
    ['auth.exploreGuest', 'Explore as a guest'],
    ['auth.exploreGuest', 'استكشاف بدون حساب'],
    ['auth.exploreGuest', 'Misafir olarak keşfet'],
  ]) {
    assert.ok(content.includes(`"${key}": "${value}"`), `${key} should describe guest exploration without read-only wording`);
  }
});

test('Passport QR is centered and accessible, with separate QR and URL actions', () => {
  const screen = fs.readFileSync('app/passport/[bikeId]/share.tsx', 'utf8');
  assert.match(screen, /useWindowDimensions\(\)/, 'QR size should adapt to narrow devices');
  assert.match(screen, /QRCode value=\{url\}/, 'QR must encode the complete public share link');
  assert.match(screen, /accessibilityLabel=\{t\('passport\.qrCode'\)/, 'QR must have an accessible label');
  assert.match(screen, /testID="passport-copy-link"/, 'the share URL must have a separate copy action');
  assert.match(screen, /testID="passport-save-qr"/, 'the QR image must have its own save action');
  assert.match(screen, /passportPublicUrl\(share\)/, 'the existing owner-authorized share URL remains authoritative');
});

test('ownership transfer has an explicit localized share action and preserves single-use handling', () => {
  const screen = fs.readFileSync('app/bike/[id].tsx', 'utf8');
  assert.match(screen, /expiresInMinutes: 60/);
  assert.match(screen, /testID="share-transfer-code"/);
  assert.match(screen, /Share\.share\(\{ message:/);
  assert.match(screen, /result\.credentialAvailable/);
  assert.match(screen, /t\('bike\.transferAlreadyCreated'\)/);
  assert.match(screen, /setShownCredential\(null\)/);
});

test('public Passport preserves localized health values and owner-reported maintenance provenance', () => {
  const screen = fs.readFileSync('app/passport/[bikeId]/index.tsx', 'utf8');
  const localization = fs.readFileSync('localization/index.ts', 'utf8');
  assert.match(screen, /healthStatusKeys:\s*Record<string/);
  assert.match(screen, /Object\.prototype\.hasOwnProperty\.call\(healthStatusKeys, health\.overallStatus\)/);
  assert.match(screen, /t\(healthStatusKey\)/);
  assert.match(screen, /health\.evidenceCoverage[\s\S]*formatPercent\(health\.evidenceCoverage\)/);
  assert.match(screen, /health\.confidence[\s\S]*formatPercent\(health\.confidence\)/);
  assert.match(screen, /record\.provenance === 'OWNER_REPORTED'[\s\S]*passport\.provenance\.ownerReported/);
  assert.doesNotMatch(screen, /String\(health\.(?:overallStatus|evidenceCoverage|confidence)\)/, 'never display raw status/metric payloads');
  assert.doesNotMatch(screen, /passport\.publicStatusAvailable/, 'do not replace real health values with generic availability text');
  for (const [key, arabic] of [
    ['passport.provenance.ownerReported', 'أبلغ به المالك'],
    ['passport.provenance.workshopAssociated', 'مرتبط بورشة، دون توثيق'],
    ['passport.provenance.workshopVerified', 'موثق من الورشة'],
  ]) {
    assert.ok(localization.includes(`"${key}": "${arabic}"`), `${key} must have the approved Arabic label`);
    const entries = [...localization.matchAll(new RegExp(`"${key.replaceAll('.', '\\.')}"\\s*:\\s*"`, 'g'))];
    assert.ok(entries.length >= 3, `${key} must be localized in English, Arabic, and Turkish`);
  }
});
