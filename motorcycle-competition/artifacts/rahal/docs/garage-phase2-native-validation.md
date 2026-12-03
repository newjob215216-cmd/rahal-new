# Garage Phase 2 — physical-device validation checklist

**Status: not performed.** Record build ID, platform/OS, date, tester, account
identifiers without credentials, and a pass/fail result for each item below.
Do not sign off based on web, config introspection, a simulator, or Expo Go.

## Build prerequisites

- [ ] Configure `GOOGLE_MAPS_IOS_API_KEY` and `GOOGLE_MAPS_ANDROID_API_KEY` as
  non-public environment secrets. Confirm Google Cloud billing and authorization
  for Maps SDK for iOS/Android and Navigation SDK, with iOS bundle ID
  `com.rahal.app` and Android package `com.rahal.app` plus the build signing
  SHA-1. Never paste or commit key values. See `google-maps-navigation-setup.md`.
- [ ] Confirm iOS native toolchain, Apple signing/provisioning and a physical
  iPhone; confirm Android native toolchain, signing fingerprint and a physical
  Android phone. Produce/install native development builds with the configured
  plugins. Expo Go and the browser do not contain these native modules.
- [ ] On the generated build, confirm iOS camera and photo-library usage messages;
  Android camera permission and platform-appropriate system photo picker/media
  access. Grant and deny each permission, including return from device settings.
- [ ] Record a successful native launch, signed-in account, authorized Google
  Maps/Navigation initialization, and any permission or native build errors.
  Source config and placeholder-key introspection alone are not build proof.

## iOS physical device

- [ ] Sign in; Garage loads the owner's bikes and correct selected bike.
- [ ] Open Garage card, details and Edit; verify identity and mileage remain
  authoritative. Edit nickname/color/description; test cancel, unsaved-change
  prompt, save, reload, and Garage-local back navigation.
- [ ] Test camera and library permission grant/denial, selection, preview,
  cancel, supported crop/rotate, upload, replace primary photo, remove,
  loading/success/error states, retry and offline recovery.
- [ ] Select Arabic and Saudi Arabic; inspect Garage, card, details, Edit,
  dialogs, errors, keyboard, text alignment and clipping. Check critical
  controls with VoiceOver and real-device keyboard.

## Android physical device

- [ ] Repeat the iOS Garage, details, Edit, unsaved/save/reload, identity,
  mileage, navigation, camera/library, photo lifecycle, Arabic/RTL and
  accessibility checks on Android. Use TalkBack and check media-picker,
  system-back and keyboard behavior explicitly.

## Two accounts, private photos and two devices

- [ ] Use two disposable development accounts. A and B see only their own
  Garage. A cannot read, edit or delete B's motorcycle, and vice versa.
- [ ] Upload/replace/remove an A photo and a B photo. Confirm both active
  private assets are owner-scoped, replaced/removed paths cannot authorize
  access, and failure/retry leaves no cross-account asset access.
- [ ] On two devices signed in as the same owner, edit on A and observe B
  refresh; repeat for photos. Attempt a stale-client edit and confirm revision
  protection. Check no duplicate bikes, no mileage shortcut, and unchanged
  permanent Motorcycle ID.

Record evidence and any blockers beside each item. **Do not mark Garage Phase 2
signed off** until iOS, Android, photo, two-account and visual RTL results have
actually been captured.