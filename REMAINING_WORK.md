# Remaining work and exact developer-start blockers

This is an honest handoff baseline, not production readiness, feature completion
or permission to perform any item below.

## What currently blocks real use

1. **No prepared disposable Development PostgreSQL database was provided or
   migrated.** The real API entry immediately runs cleanup/recovery workers.
   With outbound connections denied, liveness can run but readiness is 503 and
   workers fail. Before real use, separately authorize/provision the correct
   local schema/ledger and use disposable data.
2. **No shared Clerk test tenant/session was configured or exercised.**
   Build-only synthetic publishable values are not usable credentials. Real
   frontend/backend keys, origins/redirects and users must be configured
   securely. Signed-in UI and successful authenticated requests are unverified.
3. **Relocated output requires package-local dependencies.** The reproduced
   Google/AWS resolution failure is repaired for local development by a relative
   link. Copying only the output directory will still be unsupported.
4. **Location Jest discovery cannot find `jest`** in the frozen install:
   `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL Command "jest" not found`. This blocks that
   test command, not the verified web/API builds. No TypeScript-caused failure
   was established; no test framework/dependency policy repair was guessed.
5. **Optional Expo native DevTools requires `libglib-2.0.so.0`** in this Linux
   environment. Metro/web listener still ran. Native tooling setup remains
   developer/platform-specific and unverified; no native-library substitution
   was performed.

## Known inherited product gaps — not repaired

- **Legacy deletion is incompatible and can destroy valuable local state.**
  Companion `motorcycle-competition/artifacts/rahal/app/account.tsx` clears
  device-local state before calling legacy `DELETE /api/account`, then intends
  to delete identity. Development refuses that legacy lifecycle (409) and
  requires the confirmed `/api/account/deletion` disclosure/consent lifecycle.
  **Do not exercise account deletion with valuable local data.** Do not fake a
  success or silently bridge the consent/retention lifecycle.
- Garage revisions, destructive history/motorcycle operations, mileage
  authority, History/replay and ride persistence need workflow-specific
  compatibility review against Development's stricter semantics.
- Development-only account recovery/export, scanner consent/upload and
  motorcycle-component lifecycle interfaces lack corresponding Companion UI.
- Storage/R2, maps/navigation, AI/voice/media, workshops/passports/sales and
  billing remain provider/configuration-dependent. No live provider activity,
  successful optional workflows or payment operations were tested.
- Code generation was checked against the actual local spec **into ignored
  scratch only**; the original clean/regenerate, Zod-3 repair and broad library
  typecheck chain was not run. Generated contracts were not overwritten.
- Jest product suites, full TypeDoc output, broad E2E/security/CI campaigns,
  authenticated/database-backed workflows and historical archive completeness
  remain unverified. See focused results rather than inferring success.

## Protected work remains unchanged

Health V9 formulas/provenance, Health V2 protections, native qualification,
admission/refusal and provider/resource authority are untouched.
**P2.12 U2 stays OPEN; U3 and U4 remain inactive.**
No native/device/emulator/prebuild campaign, Guard Oracle approval, capacity
reservation, accounting closure, migration, deployment or production operation
was performed. A successful compile/import/liveness check closes none of these.

Only the handoff branch is published, via an open unmerged PR targeting
`integration/unified-app`. PR #1 and protected/source branches are not modified.
Do not automatically apply or merge handoff output into either original Replit
workspace.
