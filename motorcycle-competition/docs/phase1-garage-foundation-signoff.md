# Phase 1 Garage data foundation sign-off

Date: 2026-09-23

## Historical plate incident

**Classification: UNREPRODUCIBLE HISTORICAL INCIDENT.**

- **Observed:** In an earlier real-account Garage registration, the plate was visibly entered but a later authenticated motorcycle GET returned `plateNumber: null`. The motorcycle's initial revision was still 1.
- **Known:** The original creation request body and 201 response were not captured. The current client submits `plateNumber` with the other registration fields; the API inserts that field into the existing motorcycle plate column and returns it on owner-scoped reads.
- **Unknown:** Whether the earlier POST contained the plate, and therefore the exact boundary or cause of that earlier null value. No cause is inferred from the visible input alone.
- **Current reproduction:** With a new real Clerk development identity and a clean Garage, the live input, captured POST body, 201 response, and authenticated GET all contained the same test plate. Refresh preserved it. An authenticated PATCH changed only nickname and color; the plate, VIN, mileage, and owner stayed unchanged. Real logout/login and another GET preserved the plate. A different real identity received 404 for both read and mutation attempts. No developer-auth bypass was used.
- **Regression guard:** `artifacts/api-server/src/test/phase1-garage-foundation.integration.test.ts` exercises a plate-bearing create payload, the 201 response, database persistence, owner reads, unrelated nickname/color edits, another authenticated owner read, cross-account rejection, deletion, and restoration. Its account bootstrap represents the API side of a new authenticated read; the separate real-Clerk smoke covers actual logout/login.

No production behavior or schema was changed to address a cause that cannot be established. If the incident recurs, capture the actual POST body and response and a subsequent owner-scoped GET before selecting a fix.

## Current foundation verification

- Focused Phase 1 API, profile, ownership, and sync suites: **79/79 passed** across four files.
- Mobile photo-history continuation: **5/5 passed**. API integration covers owner-bound claim creation, upload completion and receipt replay, primary attachment and replay, replacement, old-asset unreferencing, removal, stale revision, expired claim rejection, and cross-account private-object denial. Mobile coverage includes one-shot expired-claim recovery.
- Phase 17 regression: **43/43 API** and **10/10 mobile** passed.
- Workspace TypeScript, API build, 48 ordered migration verification, Expo dependency check, Expo Doctor **21/21**, and `git diff --check` passed.

Photo UI is not part of the Phase 1 data foundation and was not added. During the live plate smoke, one sync pull returned a transient 503 before account bootstrap completed; later sync reads and the entire create/edit/relogin journey succeeded. This was not reproduced as a plate or data-loss failure.

## Pre-existing / out of scope

The earlier aggregate API integration run had **28 failures out of 126 tests**, mostly from legacy manufacturer-evidence fixtures plus older knowledge, maintenance, and sale contracts. An older AI test still expects an obsolete voice capability token. Older Phase 16/startup source-assertion failures were handled separately as test-contract drift. The motorcycle-profile `GO_BACK` issue is a separate Phase 2 UI matter. None of these was changed as part of this sign-off; passing focused foundation checks does not imply that the aggregate or full mobile suite is green.