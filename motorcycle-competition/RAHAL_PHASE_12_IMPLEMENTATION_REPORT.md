# RAHAL Phase 12 Implementation Report

## Implemented

- Additive migration `0016_phase12_workshop_network` with private workshop
  identity, permanent public-safe IDs, public profile fields, bounded map
  location, capabilities, status, timestamps, admin relation, and hash-only
  rotatable/revocable QR credentials.
- Additive hardening migration `0017_phase12_hardening` replaces legacy user
  foreign keys with explicit account-cleanup semantics and enforces that
  workshop-associated or workshop-verified provenance has a workshop
  association.
- Public JSON and CSP-protected HTML workshop profiles, safe QR resolution, and
  owner-authenticated discovery.
- Existing maintenance completion accepts a QR credential inside the
  owner-authorized, locked, idempotent write. It records
  `WORKSHOP_ASSOCIATED`; scanning never upgrades to `WORKSHOP_VERIFIED`.
- Workshop QR issue/rotate/revoke operations require configured operator or
  workshop-admin authority. No bearer secret is logged or written to audit
  payloads.
- Existing history, Passport, Sale, ownership continuity, and privacy
  composition remain authoritative; maintenance provenance is displayed from
  the authoritative maintenance record.
- Generic garage maintenance writes cannot create workshop provenance or
  upgrade authoritative maintenance records. Ownership transfer uses positive
  allowlists and excludes prior-owner notes, costs, receipts, routes,
  locations, storage keys, photos, attachments, operation metadata, and
  creator identity.
- QR issue, rotate, revoke, and QR-bearing maintenance completion share a
  workshop → credential → motorcycle lock order. Account deletion preserves
  workshop and maintenance evidence while removing administration authority
  and nulling QR creator identity.
- OpenAPI-first paths and schemas were added and canonical Orval/Zod codegen
  completed.
- Minimal rider flow added in English, Arabic RTL, and Turkish:
  workshop selection, honest manual QR credential fallback, explicit
  association confirmation, service selection, mileage, and save.
- Mobile QR credentials remain transient, are never written to the maintenance
  outbox, and are cleared on account/motorcycle identity changes and successful
  completion.

## Intentionally deferred

- Authenticated workshop verification confirmation action (no existing
  workshop-account confirmation authority exists).
- Workshop dashboard, full accounts, reviews/reputation, rewards/points,
  marketplace expansion, advanced map intelligence, and Phase 13+ work.
- Camera implementation; clients can resolve a QR string and use the server
  foundation until a production scanner is selected.

## Provider/deployment prerequisites

- Set `RAHAL_WORKSHOP_OPERATOR_IDS` for the existing trusted operator
  identities before creating profiles.
- Run additive migrations through the existing controlled/advisory-lock
  PostgreSQL runner in a disposable validation database first.
- Configure the deployment's public API host/CSP policy and select a
  production camera/QR provider for mobile.

## Verification performed

- OpenAPI validation and canonical generated clients/Zod: passed.
- Workspace library typecheck: passed.
- API server typecheck: passed.
- Workspace artifact typechecks and builds: passed. The Expo static builder
  supports a configurable Metro port so builds can coexist with managed
  preview workflows.
- Fast API suite: **39/39 passed**.
- Focused Phase 12 PostgreSQL suite: **13/13 passed**, covering invalid,
  revoked, and rotated QR credentials; enumeration resistance and rate
  limiting; administration boundaries; privacy and ownership; provenance;
  idempotency/concurrency; transfer continuity and private-field exclusion;
  generic-mutation hardening; provenance filters and database constraints;
  account deletion; public-profile CSP; Passport; and Sale.
- Full Phase 1–12 PostgreSQL regression: **116/116 passed**.
- Expo canonical suite: **58/58 passed**.
- Disposable migration/recovery validation: passed clean rebuild, populated
  legacy upgrade, drift rejection, destructive-SQL checks, backup/restore,
  `0015` compatibility (**11 assertions**), and concurrent runner
  serialization.
- Migration metadata: **18 contiguous entries through `0017`**.
- Development database only: `0016` and `0017` applied under the PostgreSQL
  advisory lock; verified **18 unique migration timestamps/hashes**, one
  `ON DELETE CASCADE` workshop-admin user foreign key, one `ON DELETE SET NULL`
  QR-creator foreign key, and the workshop-provenance check constraint.
- `git diff --check`: passed.
- API and Expo workflows restarted successfully with no Phase 12 runtime
  errors.
- Public workshop HTML preview:
  `screenshots/phase12-workshop-profile-final.jpg`.
- Mobile rider-flow preview:
  `screenshots/phase12-rahal-mobile-final.jpg`.
- The temporary development workshop/QR preview fixture was removed after
  capture.
- No production database, deployment, or production workflow was accessed.