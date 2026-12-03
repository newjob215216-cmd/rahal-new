# RAHAL device builds (clone-independent)

EAS cloud builds run from the Expo app directory, `artifacts/rahal`, inside
the pnpm workspace. A fresh clone needs Node.js, pnpm, the repository
dependencies, and an Expo/EAS project linked by the maintainer. EAS generates
native projects in its cloud builders; keep `ios/` and `android/` ignored and
do not run local clean-prebuild scripts as part of an EAS build.

```sh
pnpm install --frozen-lockfile
cd artifacts/rahal
pnpm dlx eas-cli@latest login
pnpm dlx eas-cli@latest init
```

The EAS project ID created by `init` is non-secret project metadata. Commit it
only after review. Signing credentials stay in EAS credential management.
No secret keys, signing files, or database credentials belong in source
control or an Expo public environment variable.

## Exact Android APK profiles

| Profile | Purpose | EAS environment | Native boundary |
| --- | --- | --- | --- |
| `development-google-default` | Development-client APK | `development` | Existing Google-default maps/navigation |
| `development-maplibre-beta` | Development-client APK | `development` | Existing MapLibre beta; excludes Google Navigation |
| `preview-maplibre-beta` | Standalone beta APK | `preview` | Existing MapLibre beta; excludes Google Navigation |
| `production-maplibre` | Standalone production APK | `production` | Existing MapLibre beta; excludes Google Navigation |

The first two profiles require the matching development backend and the
development Clerk tenant. Metro remains a development-only dependency for
development-client APKs. The standalone profiles bundle the JavaScript and
do not need Metro, Expo Go, localhost, or an open Replit workspace to launch.
They still require reachable API and Clerk services for online features.

## EAS public environment configuration

Set these names in each matching EAS environment using the EAS environment
settings or its interactive variable-management flow. The actual values are
environment-specific; they are intentionally not recorded in this repository.

| Environment | Required public variable names |
| --- | --- |
| `development` | `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` |
| `preview` | `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_CLERK_PROXY_URL`, `EXPO_PUBLIC_WEB_ORIGIN` |
| `production` | `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_CLERK_PROXY_URL`, `EXPO_PUBLIC_WEB_ORIGIN` |

For standalone builds, `EXPO_PUBLIC_API_URL` is an explicit HTTPS API origin
without a path. Beta and production reject missing values, localhost, and
`.replit.dev` development origins. `EXPO_PUBLIC_CLERK_PROXY_URL` must use the
same selected API origin and the `/api/__clerk` path. Use the Clerk **test**
publishable key for the isolated preview tenant and the Clerk **live**
publishable key for the isolated production tenant. EAS profile metadata
selects the app environment; do not override
`EXPO_PUBLIC_APP_ENV`, `EXPO_PUBLIC_MAP_STACK`, or `RAHAL_NATIVE_PROFILE`.
Leave `EXPO_PUBLIC_DOMAIN` unset for standalone profiles: runtime config uses
the explicit API URL and never lets that generic domain replace it.

Development Metro intentionally injects the active shared development API
origin via `EXPO_PUBLIC_DOMAIN` and `EXPO_PUBLIC_API_URL`. Keep the development
backend running/reachable for development-client testing only. For the
Google-default Android profile, configure `GOOGLE_MAPS_ANDROID_API_KEY`;
restrict that extractable native key to package `com.rahal.app` and the EAS
signing certificate. Neither standalone MapLibre APK requires a Google
Navigation key.

Public-prefixed values are compiled into the app and are not secrets. Never
place Clerk secret keys, provider private keys, tokens, or database credentials
in the Expo environment or source tree.

## Backend readiness is a release prerequisite

Build configuration cannot prove that a backend is ready. Before a beta or
production APK is considered usable, configure its API origin for the intended
stable backend and verify that the deployed backend's `/api/readyz` reports
ready, as well as the required API and Clerk-proxy routes. Do not use a
development workspace URL for a standalone build.

The current read-only production audit observed `/api/healthz` returning 200
but `/api/readyz` returning 503. Its production migration ledger showed 26
applied migrations versus 57 in the committed application. Do not treat that
deployment as beta-ready, point a beta APK at it as verified-ready, or build
around the mismatch with a guessed URL. The prerequisite is to publish the
current application/schema through the supported Publish flow, then repeat
the readiness check. Do not manually migrate the production database.
The stable beta backend origin is not yet established by this work; set it
externally in the EAS preview environment once it exists and passes readiness.

These profiles do not probe readiness during compilation and do not claim
production authentication or online behavior is verified.

## Build commands

Run from `artifacts/rahal` after the EAS environments are configured:

```sh
pnpm dlx eas-cli@latest build --platform android --profile development-google-default
pnpm dlx eas-cli@latest build --platform android --profile development-maplibre-beta
pnpm dlx eas-cli@latest build --platform android --profile preview-maplibre-beta
pnpm dlx eas-cli@latest build --platform android --profile production-maplibre
```

EAS produces internal-distribution APKs for these profiles. With package
`com.rahal.app`, installing a different profile may replace the currently
installed app. A source tree or a newly configured build profile cannot
reveal which API origin, Clerk tenant, or JavaScript bundle is embedded in an
unknown APK already on a device; identify its EAS build/artifact provenance or
install a fresh build before drawing that conclusion.

## OAuth callback contract

The Expo scheme remains `rahal`; native SSO explicitly uses `rahal://auth`.
Allowlist that exact Mobile SSO redirect in the Clerk Native Application for
the same selected Clerk tenant and Android package `com.rahal.app`. It is
distinct from Clerk's hosted callback intent filter and must not be replaced
by an inferred package callback. Web OAuth requires an explicit
`EXPO_PUBLIC_WEB_ORIGIN` and an exact matching browser origin; no Replit
production-site fallback is embedded in application logic. Confirm the
tenant's native redirect and provider configuration before device testing.

No build or physical-device acceptance result is implied by these instructions.

## iPhone build and provisioning

An active Apple Developer Program membership with permission to manage
signing for `com.rahal.app` is required. The Apple team must enable
**Sign in with Apple** for the App ID and allow **Background Modes /
Location updates** as generated by the existing app configuration.
`ios.usesAppleSignIn` is explicit in `app.json`, so EAS can synchronize the
Apple capability and generate the entitlement during its cloud build.
Check the generated entitlements and provisioned capability on the actual
signed binary; the source config alone is not proof. EAS can create/manage
the Apple distribution certificate and an **ad hoc provisioning profile**
interactively using the Apple team's credentials; no local Xcode is needed.

Register each target iPhone's UDID (the device owner follows EAS's
registration link), then submit the build **interactively** so EAS can
include those devices in the ad hoc provisioning profile:

```sh
pnpm dlx eas-cli@latest device:create
pnpm dlx eas-cli@latest build --platform ios --profile development-google-default
```

To test MapLibre beta on iPhone instead:

```sh
pnpm dlx eas-cli@latest build --platform ios --profile development-maplibre-beta
```

After adding another iPhone, refresh/recreate the profile and rebuild; an
older IPA cannot install on an unlisted UDID. Download/install the signed
IPA using the completed EAS internal-distribution link on a registered
device. The beta profile omits only the Google navigation config plugin;
the default retains it and requires the iOS native Google key. Both
profiles retain Clerk and the existing native Apple/location plugins.
Apple's developer login/certificate/provisioning operations happen in
Expo/Apple's interactive flows; do not provide credentials in chat or
commit `.p8`, `.p12`, `.mobileprovision`, `credentials.json`, or keystores.

## Run the installed development client

A development client normally loads JavaScript from Metro. After installing
the APK/IPA, start Metro with `--dev-client` and a device-reachable tunnel
from a Windows checkout or an environment that supports Expo tunneling.
Keep the server and Replit API online:

```sh
cd artifacts/rahal
pnpm dlx eas-cli@latest env:pull --environment development --path .env.local
pnpm exec expo start --dev-client --tunnel
```

Expo tunneling needs `@expo/ngrok` installed once on the machine serving
Metro (Expo documents `npm install -g @expo/ngrok`). `.env.local` is ignored
by this app's `.gitignore`; do not commit it. The EAS profile pins the
**native** side, while Metro's environment supplies the JS renderer and
config. Start Metro with a matching profile:

```sh
# Bash (Replit or another Unix shell): Google-default binary
RAHAL_NATIVE_PROFILE=google-default EXPO_PUBLIC_MAP_STACK=default pnpm exec expo start --dev-client --tunnel

# Bash: MapLibre-beta binary
RAHAL_NATIVE_PROFILE=maplibre-beta EXPO_PUBLIC_MAP_STACK=beta pnpm exec expo start --dev-client --tunnel
```

On Windows PowerShell, set the corresponding two values in that shell first,
then run `pnpm exec expo start --dev-client --tunnel`:

```powershell
# Example for the MapLibre-beta binary; use google-default/default for the other build
$env:RAHAL_NATIVE_PROFILE = 'maplibre-beta'
$env:EXPO_PUBLIC_MAP_STACK = 'beta'
pnpm exec expo start --dev-client --tunnel
```

Use the development-client link/QR displayed by Metro, not the existing
Expo Go QR. Do not rely on the installed binary automatically configuring
Metro. If the profile, native plugins, or native dependencies change,
rebuild the app. If tunneling is unavailable in Replit, run Metro on the
Windows checkout instead; a local iOS toolchain is **not** required to serve
JS. `env:pull` does not supply EAS **secret** variables locally, which is
fine for the JavaScript bundle; native Google keys belong to the cloud
build.

## Device acceptance (still outstanding)

- **iPhone:** Apple and Google sign-in; new account and restored session;
  foreground/background GPS with screen lock and app switching; Ride Start,
  Pause/Resume, Stop, Save, Discard/Undo; MapLibre beta if that binary was
  selected. Capture build ID, iOS version, permission states, and redacted
  native logs for failures.
- **Android:** Google sign-in and new account; foreground/background GPS;
  Ride Start, Pause/Resume, Stop, Save, Discard/Undo; MapLibre beta and
  Valhalla provider route preview in the beta build. Its existing
  development-only Valhalla road fixture requires
  `EXPO_PUBLIC_MAP_DEV_GOLDEN_ROAD_FIXTURE` to be enabled in Metro **and** the
  native beta profile; label the result unverified and never publish it as a
  Golden Road.

No signed Android or iOS build or physical-device acceptance result has
been produced here. A successful cloud build would verify compilation and
signing only; it would not verify location or authentication behavior.

## Controlled data reset plan

Do not reset data as part of a build, profile switch, or routine acceptance
test. Ride journals, Garage motorcycles, photos, reference datasets, and
server history are intentionally retained while validating a development
build.

When moving **Development → Beta**, an authorized developer should first
export or record the acceptance evidence, then use the app's account-local
cleanup flow only for designated development test accounts. Remove only
those accounts' test motorcycles, rides, and uploaded test photos through the
supported account/data-management flow. Do not delete manufacturer knowledge,
Golden Roads, workshop data, configuration, or other shared reference data.
Verify the beta build with a fresh test account rather than clearing shared
storage.

When moving **Beta → Public**, preserve beta evidence and create a separate
production test account/tenant as required by the release environment. Do not
delete beta data automatically and do not run a global database or
`AsyncStorage.clear()` reset. Any approved cleanup must identify the exact
test-account records and be executed by an authorized operator with a
recoverable backup/audit trail.

### Background ride notification and iOS boundary

Android's ongoing Ride notification is the notification supplied by Expo
Location's `foregroundService` while
`rahal-background-ride-location` is running. Its title/body communicate that
the Ride is in progress. Starting/resuming the Ride starts this task; pause
and stop call `stopLocationUpdatesAsync`, so the notification is removed by
the owning service before the journal state is committed. Expo Location's
foreground-service options support notification text and color, but do not
provide Pause/Stop action callbacks. The app therefore does not display fake
notification actions; Pause and Stop remain in-app controls. Device validation
must confirm that the notification disappears after Stop, Save, or Discard.

On Android 13 and later, `POST_NOTIFICATIONS` is declared in the native
manifest and requested at runtime immediately before the background location
task starts. If the user denies it, RAHAL shows a localized notice that
notification visibility is disabled, but still starts Expo Location's
background foreground-service task so background Ride GPS behavior is
preserved. Android's normal `FOREGROUND_SERVICE` and
`FOREGROUND_SERVICE_LOCATION` permissions remain declared separately.
Permission prompts and notification rendering are device-only behaviors; source
and config tests cannot prove that a particular Android build displayed the
ongoing notification. Physical-device verification remains pending.

iOS has no equivalent Android foreground-service notification action surface
in this implementation. The existing background-location architecture remains
the source of truth, with the system location indicator while tracking. A
future Live Activity/Dynamic Island implementation may mirror the server-backed
Ride status and offer only actions supported by ActivityKit, but it requires
separate iOS device validation and is intentionally not faked or enabled here.

References: [Expo development builds](https://docs.expo.dev/develop/development-builds/create-a-build/),
[EAS monorepos](https://docs.expo.dev/build-reference/build-with-monorepos/),
[EAS internal distribution](https://docs.expo.dev/build/internal-distribution/),
[EAS environment variables](https://docs.expo.dev/eas/environment-variables/),
[Apple authentication capability](https://docs.expo.dev/versions/latest/sdk/apple-authentication/).