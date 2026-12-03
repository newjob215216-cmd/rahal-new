<p>
  <a href="https://docs.expo.dev/versions/latest/sdk/location/">
    <img
      src="../../.github/resources/expo-location.svg"
      alt="expo-location"
      height="64" />
  </a>
</p>

Allows reading geolocation information from the device. Your app can poll for the current location or subscribe to location update events.

# API documentation

- [Documentation for the latest stable release](https://docs.expo.dev/versions/latest/sdk/location/)
- [Documentation for the main branch](https://docs.expo.dev/versions/unversioned/sdk/location/)

# Installation in managed Expo projects

For [managed](https://docs.expo.dev/archive/managed-vs-bare/) Expo projects, please follow the installation instructions in the [API documentation for the latest stable release](https://docs.expo.dev/versions/latest/sdk/location/).

# Installation in bare React Native projects

For bare React Native projects, you must ensure that you have [installed and configured the `expo` package](https://docs.expo.dev/bare/installing-expo-modules/) before continuing.

### Add the package to your npm dependencies

```
npx expo install expo-location
```

### Configure for Android

This module requires the permissions for approximate and exact device location. It also needs the foreground service permission to subscribe to location updates, while the app is in use. These permissions are automatically added.

```xml
<!-- Added permissions -->
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />

<!-- Optional permissions -->
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
```

> [!note]
> On Android, you have to [submit your app for review and request access to use the background location permission](https://support.google.com/googleplay/android-developer/answer/9799150?hl=en) or [foreground location permissions](https://support.google.com/googleplay/android-developer/answer/13392821?hl=en).

### Configure for iOS

Add `NSLocationAlwaysAndWhenInUseUsageDescription`, `NSLocationAlwaysUsageDescription` and `NSLocationWhenInUseUsageDescription` keys to your `Info.plist`:

```xml
<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>Allow $(PRODUCT_NAME) to use your location</string>
<key>NSLocationAlwaysUsageDescription</key>
<string>Allow $(PRODUCT_NAME) to use your location</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>Allow $(PRODUCT_NAME) to use your location</string>
```

Run `npx pod-install` after installing the npm package.

## RAHAL Android Ride lifecycle fork

This workspace package is a private fork of the upstream `expo-location@57.0.19`
source (`gitHead` `7687b07947a5c866adeb11abbceae72403ccb188`). Its package name and
version remain `expo-location@57.0.19`; only the Android Ride lifecycle gate and
its JS API declarations/compiled JS are RAHAL-specific. `artifacts/rahal` depends
on it as `workspace:*`, and `pnpm-lock.yaml` resolves that dependency to
`link:../../lib/expo-location`. The root `pnpm-workspace.yaml` already includes
`lib/*`. Expo autolinking therefore reads
`lib/expo-location/expo-module.config.json` and compiles the fork's Android
source (the fork deliberately omits upstream's `publication` entry so
autolinking cannot substitute the bundled upstream AAR). Clean installs,
Expo prebuild, and EAS workspace installs must run from
the monorepo root using the checked-in frozen pnpm lockfile; do not copy changes
into generated `artifacts/rahal/android` files.

For Android Ride tracking, set `rideLifecycleEnabled: true` in the options passed
to `startLocationUpdatesAsync`. Such tasks require `foregroundService` options.
Native registration starts/keeps the existing Expo Location foreground service
first, then dispatches a restore request through the same TaskManager task with
`data.rideLifecycleEvent === 'restore-required'`. Registration deliberately
does not subscribe to fused location. The task handler must read the
authoritative scoped Ride journal first and call
`restoreRideLocationUpdatesAsync(taskName, 'riding' | 'paused' | 'stopped')`
only after that read succeeds. In particular, do not restore from the initial
START event before its Ride journal/current-scope commit has completed.

`pauseRideLocationUpdatesAsync(taskName)` resolves only after removal of that
task's fused subscription is confirmed; it retains its registration,
foreground service, and notification. While Pause/removal is pending, location
callbacks are rejected and the notification says recording is paused/checking,
not that the Ride is in progress.
`resumeRideLocationUpdatesAsync(taskName)` only resumes a paused Ride task.
The existing `stopLocationUpdatesAsync(taskName)` remains the terminal
unregister-and-stop operation. These methods are Android-only; generic Expo
Location tasks do not opt into or inherit Ride lifecycle behavior.

On Android service redelivery after process recreation, the existing service
rebuilds a safe notification and waits for the same task's JS journal restore
event; a remembered native notification status never starts GPS. If Android
does not redeliver/keep the service and background-start rules prevent binding
or starting it, restoration stays GPS-off until the host activity returns to
the foreground, which retries service startup and the restore event.

Rollback: change `artifacts/rahal/package.json` back to the registry pin
`expo-location: ~57.0.19`, regenerate the root lockfile, and run the root frozen
pnpm install. The workspace fork can then be removed if no other package uses
it.

# Contributing

Contributions are very welcome! Please refer to guidelines described in the [contributing guide](https://github.com/expo/expo#contributing).
