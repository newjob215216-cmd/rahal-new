# Google Maps Navigation SDK setup checklist

This checklist is for `@googlemaps/react-native-navigation-sdk@0.16.3` and a
real iOS/Android development build. Items are deliberately status-labelled so
an operator can distinguish repository configuration from Google Cloud work.

## Repository and environment

- **[IMPLEMENTED / REQUIRES GOOGLE CLOUD CONFIG]** The local config plugin is
  `plugins/withGoogleMapsNavigation.js`. It is idempotent and enables the new
  architecture, iOS 16, Android API 24,
  Jetifier, core-library desugaring, background modes, permissions, and native
  key injection during prebuild.
- **[IMPLEMENTED / REQUIRES GOOGLE CLOUD CONFIG]** Native keys use the
  non-public `GOOGLE_MAPS_IOS_API_KEY` and `GOOGLE_MAPS_ANDROID_API_KEY`.
  The web-only key is `EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY`; existing web
  development fallbacks are supported.
- **[BLOCKED: GOOGLE CLOUD]** Add all three names to environment secret stores.
  Native values are intentionally absent from Expo public/extra config.
- **[BLOCKED: DEVICE BUILD]** Run `npx expo prebuild --clean` only after reviewing native diffs,
  then use `npx expo run:ios` or `npx expo run:android`.

The repository currently uses Expo **57.0.24**, React Native **0.86.3**, and
Navigation SDK **0.16.3**. The plugin follows the installed SDK README,
including `desugar_jdk_libs_nio:2.0.4` (verified in the installed
`@googlemaps/react-native-navigation-sdk@0.16.3` README, line 96, which says
core-library desugaring is required). Expo 57 makes New Architecture the
default/mandatory setting, so it is enforced in the generated Podfile and
Gradle files rather than an unsupported app.json field. The
`expo.doctor.reactNativeDirectoryCheck` exclusion is limited to this package:
RN Directory metadata currently contradicts Google's package README requirement
for New Architecture. Other unknown packages remain visible to doctor.
Google’s official tested-version matrix should be checked before upgrading any
of these versions.

## Generated prebuild report

- **[IMPLEMENTED: PREBUILD VALIDATED]** A managed prebuild was exercised in a
  temporary copy with placeholder restricted keys. Expo IAP raises
  `ios/Podfile.properties.json` to an iOS deployment target of **17.0**; this
  is the effective generated project target (and is above the Google SDK
  minimum of iOS 16).
- **[IMPLEMENTED: PREBUILD VALIDATED]** Generated Android contains
  `minSdkVersion 24`, New Architecture enabled, the official
  `coreLibraryDesugaring 'com.android.tools:desugar_jdk_libs_nio:2.0.4'`
  dependency, and the Google Maps manifest placeholder.
- **[IMPLEMENTED: PREBUILD VALIDATED]** Generated iOS AppDelegate imports
  GoogleMaps exactly once and calls `GMSServices.provideAPIKey` inside
  `didFinishLaunchingWithOptions`, using the restricted placeholder key.
- **[BLOCKED: NATIVE COMPILATION/DEVICE]** Placeholder-key prebuild validation
  does not prove CocoaPods/Gradle compilation, API authorization, traffic
  data, or physical-device behavior. Those require real restricted keys,
  Google Cloud billing, native toolchains, and devices.

## Google Cloud project

- **[BLOCKED: GOOGLE CLOUD]** Create/select one Google Cloud project and enable billing.
- **[BLOCKED: GOOGLE CLOUD]** Enable Maps SDK for iOS, Maps SDK for Android, Navigation SDK
  (iOS and Android), Places API (if search is enabled), Routes API, and
  Geocoding API only when the corresponding feature is used.
- **[BLOCKED: GOOGLE CLOUD]** Create a Map ID for each native platform and configure the intended
  vector map style. Record the Map IDs in the release ticket and verify the
  style on a physical device.
- **[BLOCKED: GOOGLE CLOUD]** Create three API keys. Restrict the iOS key to **iOS apps** and
  the exact bundle ID `com.rahal.app`; restrict the Android key to **Android
  apps**, exact package `com.rahal.app`, and the release SHA-1 fingerprints.
  Restrict the web key to the deployed HTTPS referrers only (no wildcard
  production referrer). Apply API restrictions to only the APIs enabled above.
- **[BLOCKED: GOOGLE CLOUD]** Add release and development signing fingerprints separately where
  required. Rotate leaked keys immediately and monitor quota/billing alerts.

## Physical-device acceptance

- **[BLOCKED: DEVICE BUILD]** Install Xcode/ CocoaPods and Android Studio with an API-34+
  emulator/device, then connect a physical device with developer mode enabled.
- **[BLOCKED: DEVICE BUILD]** Build a development client; Expo Go cannot load this native SDK.
- **[BLOCKED: DEVICE BUILD]** Confirm map tiles, current-location permission, route preview, and
  navigation on iOS and Android while online.
- **[BLOCKED: DEVICE BUILD]** Start a ride, lock the screen, and verify location continuity.
  Verify audio/background behavior only after granting the required permissions.
  The `audio` background mode is required by the Navigation SDK's voice/audio
  guidance service; it does not promise operation after force-quit.
- **[BLOCKED: DEVICE BUILD]** Test denied, approximate, revoked, and background permissions; the
  app must show an actionable error rather than silently claiming navigation.
- **[BLOCKED: GOOGLE CLOUD]** Validate billing/quota alerts and key restriction failures using
  the staging keys before submitting a release.

## NavigationView 0.16.3 capability limits

- **[BLOCKED: REAL-DEVICE TRAFFIC VALIDATION]** Validate traffic overlays and
  live rerouting on a physical device with an authorized Navigation SDK key;
  emulator/web checks are not sufficient.
- **[NOT SUPPORTED BY GOOGLE RN SURFACE]** Neon Red active-route recoloring and
  a custom motorcycle marker are not exposed by Google's React Native
  NavigationView surface in 0.16.3.
- **[NOT SUPPORTED BY GOOGLE RN SURFACE]** Satellite imagery while using
  NavigationView and a custom turn-by-turn payload are not exposed by Google's
  React Native surface in 0.16.3. Do not describe these as pending key or
  styling configuration.