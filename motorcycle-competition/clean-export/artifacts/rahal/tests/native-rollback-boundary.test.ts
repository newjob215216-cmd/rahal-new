import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

test('legacy WebView is an unimported rollback archive only', () => {
  const native = fs.readFileSync('components/map/RahalMapView.native.tsx', 'utf8');
  const archive = fs.readFileSync('components/map/RahalMapView.legacy-webview.tsx', 'utf8');
  const files = fs.readdirSync('components/map').filter((file) => file.endsWith('.tsx'));
  const productionSources = files
    .filter((file) => file !== 'RahalMapView.legacy-webview.tsx')
    .map((file) => fs.readFileSync(`components/map/${file}`, 'utf8'))
    .join('\n');

  assert.match(archive, /NON-PRODUCTION/);
  assert.match(archive, /UNIMPORTED/);
  assert.match(archive, /react-native-webview/);
  assert.doesNotMatch(native, /react-native-webview/);
  assert.doesNotMatch(productionSources, /RahalMapView\.legacy-webview/);
});

test('recoverable native route catches do not replace NavigationView', () => {
  const native = fs.readFileSync('components/map/RahalMapView.native.tsx', 'utf8');
  assert.match(native, /if \(isFatalNativeModuleError\(error\)\)/);
  assert.match(native, /setSdkError\(null\)/);
  assert.match(native, /props\.onRouteError\?\.\(\)/);
});