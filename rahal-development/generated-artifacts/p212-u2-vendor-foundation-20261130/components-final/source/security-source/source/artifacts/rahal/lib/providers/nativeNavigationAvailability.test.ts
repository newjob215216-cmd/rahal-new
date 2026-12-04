import assert from 'node:assert/strict';
import test from 'node:test';
import { hasNativeNavigationModule, isFatalNativeModuleError, resolveNativeMapStack } from './nativeNavigationAvailability.ts';

test('only native module absence is fatal; route/session errors recover', () => {
  assert.equal(isFatalNativeModuleError(new Error('TurboModule NativeNav is not available')), true);
  for (const message of ['NETWORK_ERROR', 'TERMS_NOT_ACCEPTED', 'QUOTA_CHECK_FAILED', 'LOCATION_DISABLED', 'ROUTE_SEGMENTS_UNAVAILABLE']) {
    assert.equal(isFatalNativeModuleError(new Error(message)), false);
  }
});

test('only a registered NavViewModule enables the native map', () => {
  const lookedUp: string[] = [];
  assert.equal(hasNativeNavigationModule((name) => { lookedUp.push(name); return null; }), false);
  assert.deepEqual(lookedUp, ['NavViewModule']);
  assert.equal(hasNativeNavigationModule(() => ({ navigationAvailable: true })), true);
  assert.equal(hasNativeNavigationModule(() => { throw new Error('TurboModule registry unavailable'); }), false);
});

test('native module availability selects the installed beta binary over a default Metro manifest', () => {
  const betaOnly = (name: string) => name === 'MLRNMapViewModule' ? {} : null;
  assert.equal(resolveNativeMapStack('google-default', betaOnly), 'beta');
  assert.equal(resolveNativeMapStack(undefined, betaOnly), 'beta');
  assert.equal(resolveNativeMapStack('maplibre-beta', betaOnly), 'beta');
  assert.equal(resolveNativeMapStack('unexpected', betaOnly), null);
});

test('Google-default keeps Google when both renderers are linked, and beta never requires Google', () => {
  const both = (name: string) => name === 'NavViewModule' || name === 'MLRNMapViewModule' ? {} : null;
  assert.equal(resolveNativeMapStack('google-default', both), 'default');
  assert.equal(resolveNativeMapStack('maplibre-beta', both), 'beta');
  assert.equal(resolveNativeMapStack('maplibre-beta', (name) => name === 'NavViewModule' ? {} : null), null);
  assert.equal(resolveNativeMapStack('google-default', () => null), null);
  assert.equal(resolveNativeMapStack('google-default', () => { throw new Error('unavailable'); }), null);
});