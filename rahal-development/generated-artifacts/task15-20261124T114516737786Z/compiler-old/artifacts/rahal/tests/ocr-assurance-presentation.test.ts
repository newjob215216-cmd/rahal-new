import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const localization = fs.readFileSync('localization/index.ts', 'utf8');
const maintenance = fs.readFileSync('app/maintenance/[bikeId]/index.tsx', 'utf8');
const passport = fs.readFileSync('app/passport/[bikeId]/index.tsx', 'utf8');

// Evaluate the existing plain resource literals, without loading React Native.
function resources(name: string): Record<string, Record<string, string>> {
  const start = localization.indexOf(`const ${name}:`);
  assert.ok(start >= 0);
  const literalStart = localization.indexOf('= {', start) + 2;
  const closing = localization.slice(literalStart).match(/\n}(?: as [^;\n]+)?;/);
  assert.ok(closing?.index != null);
  const end = literalStart + closing.index + 2;
  return runInNewContext(`(${localization.slice(literalStart, end)})`);
}

const historyResources = resources('phase8Translations');
const maintenanceResources = resources('phase12Translations');
const qualifiers = {
  en: 'Document-associated record — independent verification not established.',
  ar: 'سجل مرتبط بمستند — لم يثبت التحقق المستقل.',
  tr: 'Belgeyle ilişkili kayıt — bağımsız doğrulama sağlandığı belirlenmemiştir.',
};

test('effective EN/AR/TR maintenance and legacy document provenance labels have the same conservative qualifier', () => {
  for (const [locale, qualifier] of Object.entries(qualifiers)) {
    assert.equal(historyResources[locale]['history.provenance.document_verified'], qualifier);
    assert.equal(maintenanceResources[locale]['maintenance.sourceVerified'], qualifier);
  }
  assert.match(localization, /Object\.assign\(commonTranslations\[locale\], phase8Translations\[locale\]\)/);
  assert.match(localization, /Object\.assign\(commonTranslations\[locale\], phase12Translations\[locale\]\)/);
  assert.match(localization, /commonTranslations\["ar-SA"\] = \{ \.\.\.commonTranslations\.ar/);
});

test('maintenance tier alone uses conservative wording for both proposal and ordinary completion records', () => {
  assert.match(maintenance, /record\.evidenceTier === 'VERIFIED_OCR' &&[\s\S]*?t\('maintenance\.sourceVerified'\)/);
  assert.doesNotMatch(maintenance, /Owner-confirmed receipt extraction|receiptProposal|completionOperationId/);
  assert.match(maintenance, /record\.evidenceTier === 'VERIFIED_OCR' && <Text style=\{\[styles\.small, \{ color: colors\.mutedForeground \}\]\}/);
  // Both producer paths reach this projection with only a tier; no origin is reconstructed.
  const context = fs.readFileSync('context/MaintenanceContext.tsx', 'utf8');
  const projection = context.slice(context.indexOf('function historyToRecord'), context.indexOf('export function maintenanceStatusKey'));
  assert.match(projection, /evidenceTier: entry\.evidenceTier/);
  assert.doesNotMatch(projection, /receiptProposal|completionOperationId/);
});

test('History list filters and event details retain enum-driven document localization', () => {
  const list = fs.readFileSync('app/history/[bikeId]/index.tsx', 'utf8');
  const detail = fs.readFileSync('app/history/[bikeId]/event/[eventId].tsx', 'utf8');
  assert.match(list, /t\(`history\.provenance\.\$\{prov\.toLowerCase\(\)\}`\)/);
  assert.match(detail, /t\(`history\.provenance\.\$\{event\.provenance\.toLowerCase\(\)\}`\)/);
});

function passportMeta(record: Record<string, unknown>): string {
  const line = passport.split('\n').find(value => value.includes('styles.serviceMeta'));
  assert.ok(line);
  const expression = line.slice(line.indexOf('>{') + 2, line.lastIndexOf('}</Text>'));
  const t = (key: string) => historyResources.en[key] ?? key;
  return new Function('record', 't', `return ${expression}`)(record, t);
}

test('Passport owner/public presentation qualifies legacy documents and preserves workshop association independently', () => {
  const record = { provenance: 'DOCUMENT_VERIFIED', workshopId: 'workshop-public-id' };
  const before = JSON.stringify(record);
  assert.equal(passportMeta(record), `${qualifiers.en} · passport.provenance.workshopAssociated`);
  assert.equal(JSON.stringify(record), before, 'presentation must not mutate the stored classification');
  assert.equal(passportMeta({ provenance: 'DOCUMENT_VERIFIED' }), qualifiers.en);
  assert.equal(passportMeta({ provenance: 'WORKSHOP_ASSOCIATED', workshopId: 'workshop-public-id' }), 'passport.provenance.workshopAssociated');
  assert.equal(passportMeta({ provenance: 'OWNER_REPORTED' }), 'passport.provenance.ownerReported');
});

test('existing proposal review does not declare independent verification or infer confirmed extraction from a tier', () => {
  const ai = fs.readFileSync('app/(tabs)/ai.tsx', 'utf8');
  assert.match(ai, /receiptProposal && receiptProposal\.motorcycleId === selectedMotorcycle\?\.id/);
  assert.match(ai, /await commitAiReceiptProposal\(proposalId\)/);
  assert.doesNotMatch(ai, /VERIFIED_OCR|DOCUMENT_VERIFIED|Owner-confirmed receipt extraction/);
});