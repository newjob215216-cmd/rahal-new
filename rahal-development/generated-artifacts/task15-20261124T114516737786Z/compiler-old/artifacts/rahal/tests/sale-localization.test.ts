import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';

const source = fs.readFileSync('localization/index.ts', 'utf8');
const component = fs.readFileSync('components/SaleListingScreen.tsx', 'utf8');
const context = fs.readFileSync('context/SaleContext.tsx', 'utf8');

test('Sale localization has exact EN/AR/TR parity', () => {
  const keys = [...new Set([...source.matchAll(/"((?:sale|passport)\.[^"]+)":\s*"/g)].map(match => match[1]))]
    .filter(key => key.startsWith('sale.'));
  assert.ok(keys.length >= 40, 'Sale flow should have a substantive localized vocabulary');
  for (const key of keys) {
    const occurrences = [...source.matchAll(new RegExp(`"${key.replace('.', '\\.')}"\\s*:\\s*"`, 'g'))];
    assert.equal(occurrences.length, 3, `${key} must have EN, AR, and TR values`);
  }
});

test('Sale UI consumes localized labels instead of visible literals', () => {
  const consumedKeys = [
    'sale.title', 'sale.create', 'sale.edit', 'sale.save', 'sale.activate',
    'sale.archive', 'sale.sold', 'sale.description', 'sale.contact',
    'sale.contactConsent', 'sale.sections', 'sale.preview', 'sale.offline',
    'sale.conflict', 'sale.error',
    'sale.relationship',
  ];
  for (const key of consumedKeys) {
    assert.match(component, new RegExp(`t\\(['"]${key.replace('.', '\\.')}['"]`), `${key} is not consumed by the Sale UI`);
  }
  assert.match(component, /t\(`passport\.setting\.\$\{key\}/, 'section labels must use localized Passport section keys');
  assert.doesNotMatch(component, />\s*(Sale Page|Create Sale Page|Activate|Archive|Mark as sold)\s*</, 'visible Sale labels must not be hardcoded');
});

test('SaleContext durable boundary and async result guard are present', () => {
  assert.match(context, /guardedSaleResult\(result, identityRef\.current, identity\)/);
  assert.match(context, /const safe = stripSaleCredential\(result\)/);
  assert.match(context, /const safeNext = sanitizeSaleCache\(next\)/);
  assert.match(context, /JSON\.stringify\(safeNext\)/);
  assert.match(context, /consumeReturnedListing/);
  assert.match(context, /if \(!current\(identity\)\) return/);
});

test('Sale Page is clearly distinguished as a Passport presentation layer', () => {
  assert.ok(source.includes('"sale.relationship": "صفحة البيع واجهة عرض للسجلات التي تختار مشاركتها من جواز سفر الدراجة'));
  assert.match(component, /<Notice text=\{t\('sale\.relationship'\)\} \/>/);
  assert.match(component, /t\(`passport\.setting\.\$\{key\}`\)/, 'sale sections should remain chosen from Passport records');
});