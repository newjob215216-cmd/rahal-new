'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { createReport } = require('./auth-diagnostic');

const reportPath = path.join(__dirname, '..', 'reports', 'auth-diagnostic.json');
const expectedFields = [
  'GOOGLE_NATIVE_MODULE',
  'GOOGLE_PROVIDER_CONFIG',
  'CLERK_NATIVE_APP_CONFIG',
  'ANDROID_PACKAGE',
  'EXPO_SCHEME',
  'PREVIEW_ENV',
  'REDIRECT_CONFIGURATION',
  'SESSION_ACTIVATION',
  'ACCOUNT_BOOTSTRAP',
];

test('diagnostic report has the exact field set and valid result entries', () => {
  const report = createReport();
  assert.deepEqual(Object.keys(report), expectedFields);
  for (const entry of Object.values(report)) {
    assert.deepEqual(Object.keys(entry), ['status', 'evidence', 'source']);
    assert.ok(['PASS', 'FAIL', 'NOT_VERIFIED'].includes(entry.status));
    assert.equal(typeof entry.evidence, 'string');
    assert.ok(entry.evidence.length > 0);
    assert.ok(Array.isArray(entry.source) && entry.source.length > 0);
  }
});

test('checked-in report matches the repeatable read-only checker', () => {
  const savedReport = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  assert.deepEqual(savedReport, createReport());
});

test('report does not contain common secret or credential markers', () => {
  const serialized = JSON.stringify(createReport());
  assert.doesNotMatch(serialized, /AIza|pk_(?:test|live)_|oauth[_-]?code|:\/\/[^/\s]*@/i);
});