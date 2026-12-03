# RAHAL Phase 17 Completion Report

Date: 2026-09-15

Verdict: **PASS WITH REAL-DEVICE VALIDATION**

Phase 17 is implemented in code and automated tests. No code, architecture, or
security blocker remains. Native locked-screen/background behavior must still be
validated on physical iPhone and Android devices using development or production
builds; Expo Go and web previews are not valid evidence for that behavior.

## 1. What changed

- Added a durable, account-and-motorcycle-scoped active-ride journal.
- Registered a module-scope Expo background location task that continues normal
  ride collection while the app is backgrounded or the screen is locked.
- Routed foreground and background GPS samples through the same serialized
  deduplication, quality, drift, and implausible-speed filters.
- Added crash/reopen recovery, lifecycle-safe hydration, weak-signal status,
  background-permission handling, and balanced battery settings.
- Made Stop a durable, repeatable journal commit. A stopped unsaved ride survives
  reopening until Save/Discard is explicitly completed.
- Reused the existing durable history outbox for offline finalization and replay.
  Stable operation and client request IDs prevent duplicate submission.
- Hardened server ride validation, duplicate translation, concurrent replay,
  ownership isolation, and active-to-finalized mileage handling.
- Added scope-generation guards and serialized Start/Save acknowledgements so a
  stale account or motorcycle read cannot expose or persist another scope's route.

## 2. Files changed

Primary mobile implementation:

- `artifacts/rahal/lib/activeRide.ts`
- `artifacts/rahal/lib/rideLocationTask.ts`
- `artifacts/rahal/lib/rideOutbox.ts`
- `artifacts/rahal/app/(tabs)/ride.tsx`
- `artifacts/rahal/context/GarageContext.tsx`
- `artifacts/rahal/lib/historySync.ts`
- `artifacts/rahal/app/_layout.tsx`
- `artifacts/rahal/app.json`
- `artifacts/rahal/package.json`
- `artifacts/rahal/localization/index.ts`
- `artifacts/rahal/PHASE17_MOBILE_TESTING.md`

Primary API/contract implementation:

- `artifacts/api-server/src/lib/privateHistory.ts`
- `artifacts/api-server/src/routes/sync.ts`
- `artifacts/api-server/src/routes/garage.ts`
- `artifacts/api-server/src/routes/account.ts`
- `lib/api-spec/openapi.yaml`
- `lib/api-spec/orval.config.ts`
- `lib/api-client-react/tsconfig.json`
- regenerated `lib/api-client-react/src/generated/*`
- regenerated `lib/api-zod/src/generated/*`
- package test scripts and `pnpm-lock.yaml`

## 3. Database/schema changes

No database migration was required. Phase 17 reuses the existing rides,
motorcycles, synchronization operation receipts, sync entities, sync changes, and
owner clear-epoch tables.

The existing unique ride client request identity and owner-scoped operation
receipt are now enforced consistently for background/offline ride finalization.

## 4. API changes

- Ride sync mutations now strictly validate route size, coordinates, optional
  telemetry, timestamps, date ordering, duration, distance, and finite numbers.
- Stable operation-ID replay returns the original result; payload reuse with
  different semantics returns an idempotency conflict.
- Duplicate/concurrent ride client requests resolve to one authoritative ride.
- Mileage increments atomically only on the first finalized insert or the first
  active-to-finalized transition.
- Explicit active/pending/recording ride states remain mileage-neutral.
- Authentication, motorcycle ownership, entitlement locks, clear epochs, rate
  limits, and server authority remain unchanged.

## 5. iOS configuration changes

- Added the Always-and-When-in-Use location explanation.
- Enabled the `location` background mode.
- Enabled Expo Location iOS background tracking.
- Ride start requests foreground permission first, then background permission.
- The native status indicator remains visible while background tracking is active.

## 6. Android configuration changes

- Added `ACCESS_BACKGROUND_LOCATION`.
- Added `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_LOCATION`.
- Enabled Expo Location Android background tracking.
- Added an active-ride foreground-service notification.
- Uses balanced accuracy, 10-metre distance intervals, and 10-second time
  intervals rather than maximum-frequency GPS.

## 7. Tests added

- Durable active ride creation and recovery
- Account/motorcycle scope isolation
- Background point ingestion and duplicate rejection
- GPS noise, poor accuracy, and paused-state rejection
- Stop/finalization idempotency and stopped-ride recovery
- Offline outbox retention and reconnect replay
- Stable IDs and ISO timestamp serialization
- Concurrent HTTP finalization and one-time mileage
- Active-to-finalized mileage transition
- Mismatched replay conflict
- Invalid/out-of-order route rejection
- Cross-account motorcycle isolation
- Native permission/configuration contract checks

## 8. Tests passed

- `pnpm run test:phase1-17`: passed
- Phase 17 API suite: **43/43**
- Phase 17 mobile suite: **8/8**
- Full mobile suite: **89/89**
- Static production server suite: **5/5**
- Workspace TypeScript/typecheck: passed
- OpenAPI generation plus Zod 3 compatibility repair: passed
- API production build: passed
- Expo dependency compatibility: passed
- Expo Doctor: **18/18**
- iOS static export: passed
- Android static export: passed
- `git diff --check`: passed
- SAST: **0 findings**
- Privacy/dataflow scan: **0 findings**
- Dependency audit: **0 critical**; the previously documented upstream residual
  findings remain 5 high, 2 moderate, and 1 low.

Live development checks:

- `/api/healthz`: HTTP 200
- `/api/readyz`: HTTP 200
- API and Expo workflows: running cleanly

## 9. Real-device testing still required

Use native development or production builds, not Expo Go. Follow
`artifacts/rahal/PHASE17_MOBILE_TESTING.md` on both a physical iPhone and Android
phone.

Required evidence includes:

1. Start a ride and lock the phone while moving for several minutes.
2. Switch to media, browser, navigation, and phone-call flows.
3. Confirm route/time collection continues after returning.
4. Disable internet, continue moving, restore internet, and confirm one replay.
5. Exercise weak/lost GPS and denied background permission.
6. Reopen the app and confirm the same active or stopped-unsaved ride recovers.
7. Retry Stop and Save rapidly and confirm one completed ride.
8. Switch account/motorcycle during recovery and confirm no cross-scope route.
9. Confirm authoritative motorcycle mileage increments exactly once.

## 10. Known platform limitations

- RAHAL cannot guarantee continued tracking after the user force-quits/swipes
  away the app. iOS and Android may terminate background work under their normal
  lifecycle, battery, thermal, or permission policies.
- Background tracking requires native builds and granted OS permissions.
- If background permission is denied, foreground ride tracking remains available
  while the app is active, and the UI reports the limitation.
- Web and Expo Go are useful for UI and pure logic checks but do not prove native
  locked-screen background execution.

## 11. Remaining blockers

No remaining code blocker was found by the final architecture/security review.

Production acceptance remains conditional on completing and recording the
physical-device matrix above. Phase 18 was not started.