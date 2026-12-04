import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import {
  getRidePermissionNotice,
  requestRideNotificationPermission,
} from '../lib/ridePermission.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const config = JSON.parse(read('app.json')) as {
  expo: {
    ios: { infoPlist: Record<string, unknown> };
    android: { permissions: string[] };
    plugins: Array<string | [string, Record<string, unknown>]>;
  };
};

test('Phase 17 config enables native background location without force-kill claims', () => {
  assert.deepEqual(config.expo.ios.infoPlist.UIBackgroundModes, ['location', 'audio']);
  assert.equal(typeof config.expo.ios.infoPlist.NSLocationAlwaysAndWhenInUseUsageDescription, 'string');
  assert.ok(config.expo.android.permissions.includes('ACCESS_BACKGROUND_LOCATION'));
  assert.ok(config.expo.android.permissions.includes('FOREGROUND_SERVICE_LOCATION'));
  assert.ok(config.expo.android.permissions.includes('POST_NOTIFICATIONS'));
  const location = config.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-location') as
    | [string, Record<string, unknown>] | undefined;
  assert.equal(location?.[1].isIosBackgroundLocationEnabled, true);
  assert.equal(location?.[1].isAndroidBackgroundLocationEnabled, true);
  assert.doesNotMatch(read('lib/rideLocationTask.ts'), /force.?kill|guarantee/i);
});

test('Phase 17 connects the durable journal to the background task and shared foreground owner', () => {
  const task = read('lib/rideLocationTask.ts');
  const ride = read('app/(tabs)/ride.tsx');
  const coordinator = read('lib/activeRide.ts');
  const locationContext = read('context/LocationContext.tsx');
  assert.match(task, /TaskManager\.defineTask/);
  assert.match(task, /ingestRidePoint/);
  assert.match(ride, /startLocationUpdatesAsync/);
  assert.match(ride, /stopLocationUpdatesAsync/);
  assert.match(ride, /useLocationController/);
  assert.doesNotMatch(ride, /watchPositionAsync|navigator\.geolocation\.watchPosition/);
  assert.match(locationContext, /watchPositionAsync/);
  assert.match(locationContext, /navigator\.geolocation\.watchPosition/);
  assert.match(coordinator, /asFinalizedRide\(current, now\)/);
  assert.match(ride, /action: 'STOP'/);
  assert.match(ride, /archivePendingSavedRide/);
  assert.doesNotMatch(ride, /markFinalizedRideSaved/);
});

test('Phase 17 exposes truthful recovery, interruption, completion, and failure states', () => {
  const ride = read('app/(tabs)/ride.tsx');
  const lifecycle = read('lib/rideLifecycle.ts');
  const journal = read('lib/activeRide.ts');
  for (const state of ['active', 'background', 'interrupted', 'recovering', 'completed', 'failed']) {
    assert.match(lifecycle, new RegExp(`'${state}'`));
  }
  assert.match(ride, /hasStartedLocationUpdatesAsync/);
  assert.match(ride, /action: 'PAUSE'/);
  assert.match(journal, /command === 'PAUSE' && current\.status === 'riding'/);
  assert.match(read('localization/index.ts'), /TRACKING IN BACKGROUND/);
});

test('Android ongoing ride notification is owned by Expo Location and follows task lifecycle', () => {
  const task = read('lib/rideLocationTask.ts');
  const ride = read('app/(tabs)/ride.tsx');
  assert.match(task, /foregroundService:\s*\{/);
  assert.match(task, /notificationTitle:\s*RIDE_NOTIFICATION_TITLE/);
  assert.match(task, /notificationBody:\s*RIDE_NOTIFICATION_BODY/);
  assert.match(task, /Do not add a second notifications service/);
  assert.match(ride, /startLocationUpdatesAsync\(BACKGROUND_LOCATION_TASK, backgroundLocationOptions\)/);
  assert.match(ride, /stopLocationUpdatesAsync\(BACKGROUND_LOCATION_TASK\)/);
  // Expo Location exposes title/body only; it does not expose notification
  // action callbacks. Pause and stop therefore remain app controls and stop
  // the one owning foreground service before committing journal state.
  assert.doesNotMatch(task, /notificationActions|onNotificationAction|addNotificationResponseReceivedListener/);
  assert.match(ride, /const pause = async/);
  assert.match(ride, /const stop = async/);
});

test('Android 13 notification permission is requested without gating background GPS', () => {
  const ride = read('app/(tabs)/ride.tsx');
  assert.match(ride, /PermissionsAndroid\.request/);
  assert.match(ride, /POST_NOTIFICATIONS/);
  assert.match(ride, /Platform\.Version\) >= 33/);
  assert.match(ride, /notificationAllowed/);
  assert.match(ride, /backgroundPermission\?\.granted\)/);
  assert.match(ride, /getRidePermissionNotice\(backgroundState, notificationAllowed\)/);
  assert.doesNotMatch(ride, /backgroundPermission\?\.granted && notificationAllowed/);
});

test('background permission warnings take precedence over notification denial', () => {
  assert.equal(getRidePermissionNotice('denied', false), 'ride.backgroundDenied');
  assert.equal(getRidePermissionNotice('unavailable', false), 'ride.backgroundUnavailable');
  assert.equal(getRidePermissionNotice('granted', false), 'ride.notificationDenied');
});

test('notification request errors do not block tracking or claim visibility', async () => {
  let called = false;
  const allowed = await requestRideNotificationPermission(async () => {
    called = true;
    throw new Error('native notification request unavailable');
  }, 'granted');
  assert.equal(called, true);
  assert.equal(allowed, false);
});

test('reopening an interrupted ride offers an explicit task retry without a new Ride command', () => {
  const ride = read('app/(tabs)/ride.tsx');
  const dashboard = read('components/ride/RideDashboard.tsx');
  const retry = ride.match(/const restartTracking = async \(\) => \{([\s\S]*?)\n  \};/);
  assert.ok(retry);
  assert.match(retry[1], /readActiveRide\(storage, scope\.accountId, scope\.motorcycleId\)/);
  assert.match(retry[1], /ride\?\.status !== 'riding'/);
  assert.match(retry[1], /await beginWatcher\(scope, generation, ride\.id\)/);
  assert.doesNotMatch(retry[1], /createActiveRide|enqueueRideCommand|setActiveRideStatus/);
  assert.match(dashboard, /testID="ride-restart-tracking"/);
  assert.match(ride, /onRetryTracking=\{\(\) => void restartTracking\(\)\}/);
  assert.match(ride, /ride\?\.status === 'riding' && \(!taskStarted/);
});

test('pending sync retries only while foregrounded and not on each GPS point', () => {
  const ride = read('app/(tabs)/ride.tsx');
  assert.match(ride, /if \(!appActive \|\| hydrating \|\| !scopeRef\.current\) return/);
  assert.match(ride, /coordinator\(\)\.execute\(\{ action: 'RESET', scope \}\)/);
  assert.match(read('lib/rideActionCoordinator.ts'), /inspectRideUiReset\(store, scope\.accountId, scope\.motorcycleId\)/);
  assert.match(ride, /const timer = setInterval\(\(\) => \{ void retryPending\(\); \}, 30000\)/);
  const pointHandler = ride.match(/const receivePoint = async \(point: GpsPoint\) => \{([\s\S]*?)\n  \};/);
  assert.ok(pointHandler);
  assert.doesNotMatch(pointHandler[1], /drainCommands/);
  assert.match(pointHandler[1], /mountedRef\.current/);
  assert.match(pointHandler[1], /generation !== hydrationGeneration\.current/);
});

test('background tracking warnings and retry action are localized', () => {
  const catalog = read('localization/index.ts');
  for (const text of ['Retry background tracking', 'إعادة محاولة التتبع في الخلفية', 'Arka plan takibini yeniden dene']) {
    assert.ok(catalog.includes(text));
  }
});