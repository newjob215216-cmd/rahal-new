import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { knownMotorcycleColor, MOTORCYCLE_COLORS, selectableMotorcycleColor } from '../lib/motorcycleColors.ts';

const add = fs.readFileSync('app/add-bike.tsx', 'utf8');
const edit = fs.readFileSync('app/bike/[id]/edit.tsx', 'utf8');
const picker = fs.readFileSync('components/garage/MotorcycleColorPicker.tsx', 'utf8');
const locale = fs.readFileSync('localization/index.ts', 'utf8');

test('Add and Edit share the same controlled color selector with canonical values', () => {
  assert.match(add, /<MotorcycleColorPicker testID="color-picker"[^>]+value=\{color\} onChange=\{setColor\}/);
  assert.match(edit, /<MotorcycleColorPicker testID="edit-color-picker"[^>]+value=\{color\} onChange=\{setColor\}/);
  assert.doesNotMatch(edit, /<InputField label=\{t\('garage\.edit\.color'\)\}/);
  assert.deepEqual(MOTORCYCLE_COLORS.map((option) => option.value), [
    'Black', 'White', 'Red', 'Blue', 'Green', 'Silver', 'Gray', 'Yellow', 'Orange',
  ]);
  assert.match(picker, /onChange\(next\)/);
  assert.match(picker, /selectableMotorcycleColor\(next\)/);
  assert.match(add, /color: color\.trim\(\) \|\| undefined/);
  assert.match(edit, /changes\.color = color\.trim\(\)/);
});

test('Only canonical choices can be newly submitted; unknown legacy values remain unchanged on unrelated saves', () => {
  assert.equal(selectableMotorcycleColor('Red'), true);
  assert.equal(selectableMotorcycleColor('red'), false);
  assert.equal(selectableMotorcycleColor('ultra dark red'), false);
  assert.equal(selectableMotorcycleColor(''), true);
  assert.equal(knownMotorcycleColor('black'), 'Black');
  assert.equal(knownMotorcycleColor('Nebula Black'), null);
  assert.match(edit, /setColor\(motorcycle\.color \?\? ''\)/);
  assert.match(edit, /if \(color\.trim\(\) !== \(motorcycle\?\.color \|\| ''\)\) changes\.color = color\.trim\(\)/);
  assert.match(picker, /: value \|\| t\('catalog\.optional'\)/);
});

test('Color labels use the existing English, Arabic, Turkish catalog and Saudi Arabic inherits Arabic', () => {
  for (const { key } of MOTORCYCLE_COLORS) {
    assert.equal((locale.match(new RegExp(`"${key.replaceAll('.', '\\.')}"\\s*:`, 'g')) || []).length, 3, key);
    assert.match(picker, /label: t\(item\.key\)/);
  }
  assert.match(locale, /commonTranslations\["ar-SA"\] = \{ \.\.\.commonTranslations\.ar, \.\.\.saudiTranslations \}/);
});