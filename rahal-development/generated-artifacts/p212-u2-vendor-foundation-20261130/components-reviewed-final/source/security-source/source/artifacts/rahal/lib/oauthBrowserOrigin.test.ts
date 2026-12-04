import assert from 'node:assert/strict';
import { test } from 'node:test';
import { oauthBrowserOrigin } from './oauthBrowserOrigin.ts';

test('native OAuth never reads the browser window before launching SSO', () => {
  assert.equal(oauthBrowserOrigin('native', () => {
    throw new TypeError('window.location does not exist on React Native');
  }), null);
});

test('web OAuth reads its browser origin', () => {
  assert.equal(oauthBrowserOrigin('web', () => 'https://example.com'), 'https://example.com');
});