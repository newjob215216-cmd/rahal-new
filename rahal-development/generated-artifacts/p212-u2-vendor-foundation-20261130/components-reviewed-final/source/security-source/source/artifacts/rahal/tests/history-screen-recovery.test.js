const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const test = require('node:test');

const source = readFileSync('app/history/[bikeId]/index.tsx', 'utf8');
const context = readFileSync('context/HistoryContext.tsx', 'utf8');

test('full history waits for garage hydration before rendering not found or fetching', () => {
  assert.match(source, /isLoading: garageLoading/);
  assert.match(source, /if \(garageLoading\) return \(\) => \{ active = false; \};/);
  assert.ok(source.indexOf('if (garageLoading) {') < source.indexOf('if (!motorcycle) {'));
  assert.match(source, /ActivityIndicator size="large"/);
});

test('history renders both empty and populated timeline states without forced navigation', () => {
  assert.match(source, /data=\{\[\.\.\.outboxEvents, \.\.\.allEvents\]\}/);
  assert.match(source, /ListEmptyComponent=/);
  assert.match(source, /history\.noEvents/);
  assert.doesNotMatch(source, /router\.(replace|dismiss|dismissAll)\(/);
});

test('history API failures show a retry and a localized message with safe HTTP status', () => {
  assert.match(source, /testID="history-retry"/);
  assert.match(source, /historyFailureDetail\(error\)/);
  assert.match(source, /accessibilityRole="alert"[^>]*>\{visibleLoadError\}/);
  assert.match(source, /loadError\.split\(' · '\)\[0\]/);
  assert.doesNotMatch(source, /accessibilityRole="alert"[^>]*>\{loadError\}/);
  assert.match(source, /testID="history-pagination-retry"/);
});

test('client history reads fail explicitly while authentication is unavailable', () => {
  assert.equal((context.match(/history-auth-required/g) ?? []).length, 4);
  assert.doesNotMatch(context, /if \(!identity\.userId\) return;/);
});