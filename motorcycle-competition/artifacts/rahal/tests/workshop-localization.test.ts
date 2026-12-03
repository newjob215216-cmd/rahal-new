import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync('localization/index.ts', 'utf8');
const addScreen = fs.readFileSync('app/maintenance/[bikeId]/add.tsx', 'utf8');

test('Phase 12 rider flow is localized in English, Arabic, and Turkish', () => {
  const keys = [
    'maintenance.add.selectWorkshop',
    'maintenance.add.confirmWorkshop',
    'maintenance.add.confirmMileage',
    'maintenance.add.continueWithoutWorkshop',
  ];
  for (const key of keys) {
    assert.equal([...source.matchAll(new RegExp(`"${key.replaceAll('.', '\\.')}"\\s*:\\s*"`, 'g'))].length, 3, `${key} must have EN, AR, and TR values`);
  }
});

test('rider copy distinguishes association from verification', () => {
  assert.match(source, /"maintenance\.add\.associationConfirmed": "[^"]*not workshop-verified/i);
  assert.match(source, /"maintenance\.add\.associationConfirmed": "[^"]*لا يعني أن الورشة وثّقت تنفيذ الخدمة/);
  assert.match(source, /"maintenance\.add\.workshopAssociatedNotVerified": "مرتبطة بورشة · غير موثقة"/);
  assert.match(source, /"maintenance\.add\.provenanceNotice": "[^"]*QR credential alone does not verify/i);
  assert.match(source, /"maintenance\.add\.provenanceNotice": "[^"]*رمز QR وحده لا يوثق تنفيذ الورشة/);
  assert.match(addScreen, /t\('maintenance\.add\.workshopAssociatedNotVerified'\)/);
  assert.doesNotMatch(addScreen, /WORKSHOP_ASSOCIATED<\/Text>/, 'do not expose provenance enum in UI');
  assert.doesNotMatch(addScreen, /\{workshop\.workshopId\}<\/Text>/, 'do not display internal workshop IDs to riders');
});