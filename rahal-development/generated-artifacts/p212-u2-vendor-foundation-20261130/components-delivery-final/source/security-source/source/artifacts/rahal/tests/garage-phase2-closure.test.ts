import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isGarageCapacityExceeded } from '../lib/garageCapacity.ts';

const read = (path: string) => readFileSync(path, 'utf8');

test('only the exact server capacity error shows the Garage capacity guidance', () => {
  assert.equal(isGarageCapacityExceeded({ status: 409, data: { code: 'GARAGE_CAPACITY_EXCEEDED' } }), true);
  for (const error of [
    { status: 409, data: { code: 'REVISION_CONFLICT' } },
    { status: 409, data: { code: 'IDEMPOTENCY_HASH_MISMATCH' } },
    { status: 423, data: { code: 'GARAGE_CAPACITY_EXCEEDED' } },
    { status: 409, message: 'GARAGE_CAPACITY_EXCEEDED' },
    new Error('409 capacity reached'),
    null,
  ]) {
    assert.equal(isGarageCapacityExceeded(error), false);
  }
});

test('capacity response displays translated guidance and opens the existing plan screen', () => {
  const source = read('app/add-bike.tsx');
  assert.match(source, /if \(isGarageCapacityExceeded\(saveError\)\) \{[\s\S]*?setCapacityExceeded\(true\);[\s\S]*?setSaveFeedback\(t\('garage\.capacityReached'\)\)/);
  assert.match(source, /testID="garage-capacity-action"[\s\S]*?accessibilityLabel=\{t\('garage\.viewCapacity'\)\}[\s\S]*?router\.push\('\/monetization'/);
  assert.match(source, /setCapacityExceeded\(false\)/);
});

test('Garage capacity and accessibility copy is present in EN, AR, TR and independently overridden for Saudi Arabic', () => {
  const source = read('localization/index.ts');
  const core = source.slice(source.indexOf('const coreTranslations'), source.indexOf('const commonTranslations'));
  const saudi = source.slice(source.indexOf('const saudiTranslations'), source.indexOf('commonTranslations["ar-SA"]'));
  for (const key of ['garage.capacityReached', 'garage.viewCapacity', 'garage.openProfile', 'garage.selectMotorcycle']) {
    const pattern = new RegExp(`"${key.replaceAll('.', '\\.')}"\\s*:`, 'g');
    assert.equal([...core.matchAll(pattern)].length, 3, `${key} missing from a base locale`);
    assert.match(saudi, pattern, `${key} missing from Saudi Arabic`);
  }
});

test('Garage motorcycle cards and detail actions have explicit roles, names and selection state', () => {
  const garage = read('app/(tabs)/garage.tsx');
  const detail = read('app/bike/[id].tsx');
  assert.match(garage, /testID=\{`garage-bike-\$\{motorcycle\.id\}`\}[\s\S]*?accessibilityRole="button"[\s\S]*?accessibilityLabel=[\s\S]*?garage\.openProfile[\s\S]*?accessibilityState=\{\{ selected: isSelected \}\}/);
  assert.match(detail, /testID="back-bike" accessibilityRole="button" accessibilityLabel=\{t\('bike\.back'\)\}/);
  assert.match(detail, /testID="switch-bike" accessibilityRole="button" accessibilityLabel=\{t\('garage\.selectMotorcycle'\)\}/);
  assert.match(read('app/add-bike.tsx'), /testID="close-add-bike" accessibilityRole="button" accessibilityLabel=\{t\('common\.close'\)\}/);
});