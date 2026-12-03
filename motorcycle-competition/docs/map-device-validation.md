# Beta map physical-device acceptance checklist

Status: **not yet tested on a physical iPhone or Android phone**. The separate MapLibre beta profile passed clean Expo prebuild on both platforms without Google keys; native compilation, signing, installation, and device behavior remain unverified. The Google-enabled default profile is separate and still requires its real platform keys. A browser export, prebuild, and provider contract tests do not complete this checklist. Record build/version, selected profile and server providers, OS/device, network state, location permission state, and each observed result. Keep the Google-enabled build available as the rollback path; Google guidance is not included in the renderer-only beta build.

For every check below, record **VERIFIED / FAILED / NOT TESTED / BLOCKED** and a screenshot, video, or log where relevant. A no-road Golden Roads state is a legitimate result: there are currently zero published roads. Never publish a research road solely to fill the device test.

## Exact local physical-device build path

Use the existing Expo `run:*` configuration in `artifacts/rahal/package.json`. This repository does **not** contain an EAS build profile. Work in `artifacts/rahal` on a build machine equipped for the target platform. Supply the development Clerk publishable key through `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` and a device-reachable HTTPS API origin through `EXPO_PUBLIC_DOMAIN` (hostname only), or `EXPO_PUBLIC_API_URL` (full origin) when that domain is unavailable. Set `EXPO_PUBLIC_APP_ENV=development`. The API origin is the **shared** app/API host, not the `.expo.` packager hostname or `localhost`; keep the API server accessible to the phone. Public values are inlined when Metro bundles the app, so restart Metro/rebuild after changing them. Configure `MAP_PROVIDER_STACK=photon-valhalla` and its HTTPS provider endpoints on the **API server** when testing Photon/Valhalla; confirm the actual selection using `/map/config`. The native beta build alone does not change the server providers.

For a connected iPhone, on macOS with Xcode and CocoaPods available:

```sh
cd artifacts/rahal
pnpm run prebuild:maplibre-beta
RAHAL_NATIVE_PROFILE=maplibre-beta EXPO_PUBLIC_MAP_STACK=beta pnpm exec expo run:ios --device
```

For a connected Android phone, with the Android SDK, JDK, and `adb` available:

```sh
cd artifacts/rahal
pnpm run prebuild:maplibre-beta
RAHAL_NATIVE_PROFILE=maplibre-beta EXPO_PUBLIC_MAP_STACK=beta pnpm exec expo run:android --device
```

For the non-public, **unverified** Golden Roads visual sample only, set `EXPO_PUBLIC_MAP_DEV_GOLDEN_ROAD_FIXTURE=1` for the beta development build. Never treat its provider-derived shape as a published road or proof of motorcycle access. The `prebuild:*` scripts clean only ignored, untracked generated `ios/` and `android/` directories after checking both guards. They overwrite generated native edits; preserve any intentional local native changes before running them. Do not reuse a native tree generated for the other profile.

**Signing and access:** iOS physical-device installation needs an Apple Development signing team/identity, provisioning for `com.rahal.app`, a registered/available device, and the appropriate Sign in with Apple capability and Clerk provider setup for the authentication test. Android's local `expo run:android` default debug variant uses development debug signing; no external release keystore is needed for this local acceptance run. Distribution/release signing needs separately managed Android keystore credentials. The **Google-default** profile additionally requires restricted `GOOGLE_MAPS_IOS_API_KEY` and `GOOGLE_MAPS_ANDROID_API_KEY` from the secure development environment; the beta prebuild does not. Never put signing material or Google keys in source, logs, or this checklist. To build the default profile, replace `prebuild:maplibre-beta` with `prebuild:google-default` and use `RAHAL_NATIVE_PROFILE=google-default EXPO_PUBLIC_MAP_STACK=default` with the same `expo run:* --device` command. These two profiles share the app identifier, so test each installed build separately rather than expecting an in-app switch between native binaries.

This Replit container has no `xcodebuild`, `adb`, JDK, Gradle, or EAS CLI available. Neither native binary nor either physical-device flow was built or exercised here. A Mac/Android-equipped build environment and actual phones are required for the remaining gates.

## Before either device

- Confirm the beta renderer, vector style, search, and router are enabled explicitly; confirm the default still uses the current map stack. No silent provider fallback.
- Generate and run the MapLibre beta native profile with the matching embedded beta stack, and set `MAP_PROVIDER_STACK=photon-valhalla` separately on the API. Check `/map/config.providers` and the in-app beta status before labeling search or routes Photon/Valhalla. A renderer-only beta with an OSM server must report the mismatch. Rebuild the native binary after plugin or native dependency changes; Expo Go is not a valid test.
- Confirm vector style attribution is visible, HTTPS resources load, and no server credential has been bundled into the app. Public OSM-derived services have usage limits and no assumed SLA.
- Use only a server-published road with canonical GeoJSON LineString geometry if one exists. Otherwise check the empty mode and validate geometry rendering against **development-only, clearly marked non-public fixtures** that cannot enter the published rider API. Do not report a fixture/unit test as a successful on-device overlay check.
- Use a safe, short real-world origin/destination with known road access. Record the actual Valhalla costing/profile and response provenance; generic routes do not establish motorcycle suitability across a region.
- Ensure server error logs and app diagnostics can be reviewed without logging raw GPS history or private motorcycle data.

## Record on each physical device

- **Authentication/session:** Using a real development account, separately try Google sign-in and (on iPhone) native Apple sign-in. For Apple, confirm the previous strategy error does not recur. Confirm a Clerk session, a bearer-authenticated API bootstrap returning 200, authenticated Home, sign-out, sign-in again, and session restoration after a full app restart. Do not copy tokens into results. Record Android's available sign-in methods separately; do not infer its result from iOS.
- **Photon:** With the API actually reporting Photon, search a city and street address and request reverse geocoding; try representative English, Arabic, and Turkish queries. Record useful results, genuine empty results, and a provider/network failure separately. A few samples do not establish global search quality.
- **Valhalla:** With the API actually reporting Valhalla, record urban, intercity, and multi-turn motorcycle-costed previews, rendered road geometry, distance, ETA, and any returned maneuver/instruction structure. A bounded waypoint route can be tested against the authenticated route API; the current mobile screen does not provide waypoint planning. Mark a missing on-device waypoint UI **BLOCKED**, not VERIFIED. Nearest-suitable-endpoint routing, end-to-end cancellation, and replacement guidance remain unsupported.
- **Golden Roads:** Public count must remain zero. Enable only the explicit development fixture for native visual checks; record its real provider-derived LineString, curves/turns, on/off, selection, details, start/end, and route-preview behavior. Its label must remain unverified and it must never appear in the public rider API.
- **Public Passport/QR:** From an authorized test motorcycle, create a valid live share through the normal authenticated flow, scan its app-generated QR on a separate signed-out browser/device, verify the public URL through the server, and inspect only consented public data. Check that a bare permanent Motorcycle Identity without that live share context reveals no motorcycle data. Revoke the share and confirm it no longer works. Never record the share credential or owner-private data in test notes. If no authorized test share is available, mark this flow BLOCKED rather than using a fabricated credential.

## iPhone (signed iOS development build)

1. In a separate Google-default development build **after its platform keys are available**, confirm the existing native Google map and guidance remain available, including route cancel/retry. Do not expect Google guidance inside the MapLibre-only beta binary.
2. Install and launch the MapLibre beta development build. Confirm vector tiles render, labels and attribution remain visible, gestures (pan, zoom, rotate), app background/foreground and relaunch work without blank or crashing native views.
3. Grant location permission. Confirm current GPS position, custom motorcycle marker, and camera follow; deny permission and confirm an understandable GPS-unavailable state without guessed coordinates.
4. Search a destination and nearby fuel/workshops. Confirm bounded public/guest results and authenticated owner-aware results stay separated. Deny network and confirm explicit search-unavailable feedback.
5. Request a motorcycle-costed Valhalla preview. Inspect road-following geometry, distance in meters/km, ETA, origin/destination, and maneuver data **only if actually supplied**. Try waypoints, cancellation, retry, nearest endpoint and reroute as they become implemented; mark unsupported capabilities blocked rather than passing them.
6. Toggle Golden Roads mode off/on; verify a zero-published empty state today. If a real published road exists, confirm its entire canonical road-following LineString, road selection, details, start/end, nearest suitable endpoint, and navigation preparation. Do not draw a straight endpoint connector as the road.
7. Start a recorded ride, lock the screen, switch apps, restore foreground, lose and regain network, and finish. Confirm background GPS/recovery and server-authoritative mileage are unchanged; the beta renderer must not create a second ride journal.
8. Reinstall the separately generated Google-default development build and verify its guidance continuity once its keys and signing are available. Do not remove Google until replacement guidance/navigation passes all device gates.

## Android (signed Android development build)

Repeat steps 1–8 above on a physical Android phone, including location permission denial/restore, MapLibre rendering and gestures, background and screen-lock ride recording, network recovery, Golden Roads mode, Valhalla route preview, route cancel/retry, and the existing Google guidance path. Record any Android-specific tile loading, location, lifecycle, or native-module failures separately; iOS success does not imply Android success.

## Failure and release decisions

Force basemap unavailable, search unavailable, routing unavailable, navigation unavailable, and GPS unavailable separately. Each must produce the corresponding understandable state. Verify a provider failure is observable server-side where requests pass through the API and does not silently switch to an unrelated provider.

Keep Google native guidance until turn-by-turn navigation, route progress, rerouting, map matching, nearest-endpoint handling, route cancellation/retry, and background/offline behavior of its replacement are proven on **both** devices. A validated route preview is not validated guidance. Apple authentication remains **code corrected, device unverified**; Google authentication remains working by user report with device retest pending. These auth statuses are independent of map acceptance.