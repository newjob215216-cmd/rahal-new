const assert = require('node:assert/strict');
const test = require('node:test');
const { STARTUP_MARKER, injectWebStartupShell } = require('./webStartupShell');

test('injects visible startup content into an empty Expo root', () => {
  const html = injectWebStartupShell('<html><body><div id="root"></div><script defer></script></body></html>');
  assert.match(html, new RegExp(STARTUP_MARKER));
  assert.match(html, /Preparing RAHAL/);
  assert.match(html, /role="progressbar"/);
});

test('fails the build if the Expo root contract changes', () => {
  assert.throws(() => injectWebStartupShell('<html><body></body></html>'), /expected empty root/);
});

test('does not inject the startup shell twice', () => {
  const once = injectWebStartupShell('<div id="root"></div>');
  assert.equal(injectWebStartupShell(once), once);
});

test('renders Arabic startup copy with RTL metadata', () => {
  const html = injectWebStartupShell('<html><body><div id="root"></div></body></html>', 'ar');
  assert.match(html, /lang="ar"/);
  assert.match(html, /dir="rtl"/);
  assert.match(html, /جارٍ تجهيز RAHAL/);
  assert.doesNotMatch(html, />Preparing RAHAL</);
});