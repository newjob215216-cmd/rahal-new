# Android Google auth: source diagnosis, not device reproduction

## Verified source facts

- Reviewed Clerk troubleshooting, setup/customization and Expo OAuth references.
- The Google button resolves `hooks/useGoogleAuthentication.android.ts`. Non-production calls stable `useSSO()` from `@clerk/expo`, then `startSSOFlow({ strategy: 'oauth_google' })`. It does not call `useHostedAuth` or deprecated `useOAuth`, and supplies no redirect override. The production native Google branch is unchanged.
- Installed version is `@clerk/expo` **4.6.8**. Its root export delegates to `dist/hooks/useSSO.js`, not `useSSO.experimental.js`. **Correction to the preliminary investigation:** stable useSSO returns `setActive`; only the unused experimental implementation auto-finalizes. The existing managed-result activation contract is correct. No speculative activation fix was applied; a regression test now verifies this distinction.
- Stable useSSO derives `AuthSession.makeRedirectUri({ path: "sso-callback" })`, sends it to Clerk, opens the returned external verification URL through `expo-web-browser.openAuthSessionAsync`, and reloads the sign-in using the callback nonce. RAHAL activates the returned session and marks its existing bootstrap path.
- This is browser-based OAuth using managed Development provider credentials, **not native Google Sign-In**. The exact provider URL is returned by Clerk at runtime, not hardcoded by RAHAL.
- Expo AuthSession delegates to Expo Linking. With the checked-in `scheme: "rahal"` and a standalone runtime without an Expo-hosted development URL, the source-derived default is **`rahal://sso-callback`**. Runtime execution environment/host URI can change the generated URI; this is not a measured device URL.
- The distinct default **`clerk://com.rahal.app.hosted-callback`** belongs to unused `useHostedAuth`; package-based hosted callback support does not mean this Google button uses it.
- Existing generated `android/app/src/main/AndroidManifest.xml` has exported singleTask MainActivity, VIEW/DEFAULT/BROWSABLE filters for `rahal`, `exp+rahal`, and `clerk` with host `com.rahal.app.hosted-callback`. The rahal filter is not path-restricted. `android/app/build.gradle` specifies namespace/applicationId `com.rahal.app`. These are workspace native-source facts, not inspection of the physically installed APK or its merged manifest.
- No `mailto:`, `intent://`, hardcoded Google accounts URL, or email-launch action was found in the Google hook, managed completion helper, diagnostics, or auth screen. This does **not** prove an external page or Android resolver cannot generate such an intent.

## Diagnostics added

Android managed Google flow now has passive diagnostics enabled only when `EXPO_PUBLIC_APP_ENV` is explicitly `development` or `preview`, for:

1. Independently derived default callback, using the same Expo API/default path (not passed into Clerk).
2. Linking URLs actually delivered to the running RAHAL app while the attempt is pending.
3. The returned browser result URL, when Clerk returns one.

Only fixed allowlisted scheme/host/path values are emitted. Unknown hosts/schemes/paths are redacted; query, fragment, userinfo, nonce, authorization code, session ID, email and raw errors are never logged. Observation is removed in `finally`, does not navigate, mutate redirects, wrap browser internals, or persist data. The physical `preview-maplibre-beta` uses release JS with EAS Development: explicit Development/preview environments emit sanitized logs even with `__DEV__` false, never debug UI. Production, undefined and all other environment values emit none of these URL diagnostics.

These probes cannot see intents delivered to Gmail/Outlook, browser-internal redirects, the chosen Android activity, or a cold-start callback before the hook is running. Absence of a RAHAL link event is not proof of any particular failure.

## Validation and remaining blocker

- **25/25 focused tests passed:** Android URL sanitization/environment gate/SDK contract, managed Google, native Google, Apple, auth navigation diagnostics, and auth/account acceptance.
- Focused diff whitespace check passed. No prebuild, export, workflow restart, EAS build, credentials/provider changes, or shared auth UI/layout edits performed.
- **Physical-device diagnosis remains blocked:** the actual callback delivered by the browser, Android intent action/data category and resolved component, installed APK manifest, and successful return-to-Home have not been observed here.
- Therefore the Gmail/Outlook chooser cannot yet be attributed to RAHAL, Clerk, Google, Android resolution, or an accidental email action. No smallest cause-specific fix can honestly be selected yet.
- Next device check: correlate these sanitized stages with a locally inspected, redacted Android intent-resolution trace at the chooser and verify the installed package/filter matches this source. Share only allowlisted URL shape and resolved package/activity, never raw URLs/logs containing credentials or PII. Check the observed callback's allowlisting if Clerk reports a redirect/nonce rejection; do not assume it is missing.
- Preserve this supported managed Development browser flow pending that evidence. True native Google requires the appropriate custom Google OAuth configuration/credentials and production setup outside this change; browser-based Development must not be represented as native.