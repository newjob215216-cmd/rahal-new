# Phase 17 background GPS validation report

Report date: 2026-09-19

## Outcome summary

| Area | Outcome | Evidence |
|---|---|---|
| Expo Location and TaskManager registration | PASS | `expo-location` 19.0.8 and `expo-task-manager` 14.0.8; task is defined at module scope in `lib/rideLocationTask.ts`. |
| iOS native configuration | PASS | `UIBackgroundModes: location`, foreground and always usage descriptions, and `isIosBackgroundLocationEnabled` are present in `app.json`. |
| Android native configuration, including Android 14+ | PASS (configuration) | Fine/coarse/background location plus `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_LOCATION` are declared. Expo's location plugin enables the location foreground-service type. |
| Runtime permissions | PASS (code audit) | Foreground permission is requested first, provider availability is checked, then background permission is requested. Denial degrades to truthful foreground-only tracking. |
| Journal, filtering, duplicate rejection, replay, isolation, finalization, mileage | PASS (automated) | Phase 17 mobile and API tests cover the shared serialized journal, GPS filters, stable replay IDs, owner boundaries, one final ride, and one mileage increment. |
| Truthful lifecycle status | PASS (code audit/automated) | UI distinguishes ACTIVE, TRACKING IN BACKGROUND, PAUSED / INTERRUPTED, RECOVERING, COMPLETED, and FAILED. Native task status is reconciled on hydration and foreground return. |
| Physical iPhone validation | BLOCKED | No physical iPhone, installable development build, device/OS identifier, or timestamped device evidence was available in this environment. No simulator/web substitution was used. |
| Physical Android validation | BLOCKED | No physical Android device, installable development build, device/OS identifier, or timestamped device evidence was available in this environment. No emulator/web substitution was used. |
| Force-kill/swipe-away | PLATFORM-LIMITED / DEVICE RUN BLOCKED | Expo documents that background location stops when the user terminates the app. Android does not automatically restart a terminated app for location events. RAHAL does not promise otherwise. |

## Documentation basis

- Expo SDK 54 Location: https://docs.expo.dev/versions/v54.0.0/sdk/location/
- Expo TaskManager: https://docs.expo.dev/versions/v54.0.0/sdk/task-manager/
- Android 14 foreground-service types: https://developer.android.com/about/versions/14/behavior-changes-14
- Android foreground-service location restrictions: https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start

Background location must be tested in a development or production native build, not Expo Go. The OS can suspend or terminate work. A force-quit is a separate limitation check, not part of the normal continuity promise.

## Corrections from the audit

1. Reopening a paused ride previously inferred “background active” from a persisted scope even when the native task had stopped. The UI now verifies permission, provider, and `hasStartedLocationUpdatesAsync`.
2. A failed resume previously set the durable journal to `riding` before native tracking started. Resume now starts tracking first and restores durable `paused` state on failure.
3. Generic PREPARING/RIDING/STOPPED labels did not meet the lifecycle contract. The localized UI now exposes all six required states and retains a completed ride after a save failure.

## Required physical-device evidence matrix

Fill one copy for each real device. Do not enter PASS without timestamped observations.

### Device/build record

- Platform: iOS / Android
- Device model:
- OS version:
- RAHAL version/build number or commit:
- Native build type and install source:
- Test account identifier (non-secret):
- Motorcycle identifier:
- Foreground permission:
- Background/Always permission:
- Precise location:
- Android battery policy (if applicable):
- Route start/end and expected approximate distance:
- Evidence directory or links:

### Scenario results

| Timestamp | Scenario | Expected | Actual observation/evidence | Result |
|---|---|---|---|---|
|  | Start Ride | ACTIVE; one scoped journal and stable ride ID |  | BLOCKED |
|  | Background app / use another app | TRACKING IN BACKGROUND before transition; points continue |  | BLOCKED |
|  | Lock screen and screen off while moving | Accepted points continue subject to OS delivery |  | BLOCKED |
|  | Reopen RAHAL | RECOVERING, then same active ride ID and route |  | BLOCKED |
|  | Poor/inaccurate and duplicate samples | Samples rejected without distance increase |  | BLOCKED |
|  | Disable provider or revoke permission | PAUSED / INTERRUPTED or FAILED; no false background-active claim |  | BLOCKED |
|  | Stop Ride repeatedly | One durable COMPLETED ride with stable final payload |  | BLOCKED |
|  | Offline Save | Completed ride and outbox remain locally buffered |  | BLOCKED |
|  | Restore network / replay | Stable operation ID; outbox drains once |  | BLOCKED |
|  | Account switch | Precise route is not displayed or replayed under another account |  | BLOCKED |
|  | Motorcycle switch | Ride remains isolated to its original motorcycle |  | BLOCKED |
|  | Server verification | Exactly one finalized ride row |  | BLOCKED |
|  | Mileage verification | Selected motorcycle mileage increases exactly once by ride distance |  | BLOCKED |
|  | Force-kill/swipe-away (separate) | Tracking may stop; UI recovers honestly after restart |  | PLATFORM-LIMITED / BLOCKED |

### Android-only observations

- Foreground-service notification appeared and remained visible:
- Notification title/body:
- Android 14+ service/permission exception observed: yes/no/not applicable
- Vendor battery-management behavior:

### Before/after rerun record

For any physical-device failure, record the original timestamp/evidence, narrow fix, new build identifier, rerun timestamp, and final result. Do not replace the original failed observation.