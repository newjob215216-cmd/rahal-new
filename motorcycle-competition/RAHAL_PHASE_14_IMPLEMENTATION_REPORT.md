# RAHAL Phase 14 — Backend Implementation Report

## Scope

Phase 14 includes the server-authoritative billing foundation and a minimal
Expo mobile/web monetization experience. No production store credentials,
live purchase flow, promotions, or Phase 15 work is included.

## Architecture changes

- Added provider-neutral Apple and Google adapter contracts with unconfigured
  adapters that deny verification and restore requests by default.
- Added authenticated billing state, entitlement, garage-access, purchase-sync,
  and restore APIs.
- Added an owner-lock based garage capacity reconciler. Motorcycle creation,
  sync/mutate creation, account migration, and ownership-transfer recipient
  admission validate capacity inside the relevant owner transaction.
- Added durable motorcycle access classification (`OWNED` versus
  `SUBSCRIPTION_ONLY`). Existing motorcycles are retained, permanent capacity
  growth promotes the earliest deterministic subscription-only rows, and
  surplus rows are locked rather than deleted.
- Added a 423 `GARAGE_MOTORCYCLE_LOCKED` guard across motorcycle-scoped
  routes/resources, with `/billing/garage-access` as the minimal listing for
  locked IDs. Locked data remains in PostgreSQL but cannot be read or mutated
  through owner-scoped APIs.
- Added the same server-authoritative resolver to storage upload claims and
  attachment/image downloads, AI conversation creation/messages/deletion,
  transfer validation, Passport preview/share operations, history writes,
  maintenance completion, health snapshot persistence, and public Passport
  and Sale Page composition. Public artifacts fail closed without deleting
  their retained records.

## Entitlement and garage model

The server exposes `included_garage`, `purchased_garage_slots`,
`plus_subscription`, and `premium_ai`. Permanent capacity is
`1 + purchased_garage_slots`; when Plus is currently access-granting, capacity
is `max(permanent capacity, 5)`, not permanent capacity plus five. Canceled
subscriptions continue to grant access through the provider-confirmed paid
period. Expired, refunded, and revoked source records remove only the
corresponding entitlement. Motorcycle history and ownership are never mutated
by billing.

## Subscription and provider records

Migration `0018_phase14_billing.sql` adds separate billing subscriptions,
entitlements, provider purchases, and provider event/audit records. Supported
subscription states are `ACTIVE`, `GRACE_PERIOD`, `PAST_DUE`, `CANCELED`,
`EXPIRED`, and `REVOKED`. Provider transaction and event identifiers are
unique. Event time/version ordering rejects replayed and out-of-order changes,
and a transaction already associated with another account is rejected.

## APIs

- `GET /api/billing`
- `GET /api/billing/entitlements`
- `GET /api/billing/garage-access`
- `POST /api/billing/purchases/sync`
- `POST /api/billing/purchases/restore`

All routes derive the account from authenticated server context. Client
subscription, entitlement, product, and payment-success claims are not used
to grant access.

## Mobile UX

- Added the account-accessible `monetization` route with a compact account plan
  row.
- The screen displays the server plan, used/available capacity, purchased
  permanent slots, premium AI entitlement foundation, provider/state, product
  identifiers, subscription-only locked motorcycles, and safe messaging for all
  supported subscription states.
- Upgrade Plus and buy garage controls are explicitly checkout placeholders; they
  explain that store checkout is not configured and never report a purchase.
- Restore Purchases uses the generated `restoreVerifiedPurchases` mutation for
  a user-selected Apple or Google provider, invalidates/refetches billing and
  access queries, and safely presents unconfigured provider HTTP 503 responses.
- Added stable billing testIDs and React Native Web-compatible `Screen`,
  safe-area, semantic color-token, and RTL-aware layout conventions. Client
  state is display-only and cannot grant capacity or unlock motorcycles.

## Security and deletion

Unconfigured providers fail safely without accepting arbitrary transaction IDs.
Only adapter-returned verified records are reconciled, and audit rows contain
safe identifiers and status metadata, never tokens or credentials. Billing
tables are included in account deletion ordering while motorcycle rows and all
history retain their existing deletion/ownership safeguards.

## OpenAPI, code generation, and validation

OpenAPI paths and schemas were added first, followed by canonical Orval
generation and the existing Zod 3 repair script. Final validation:

- Complete Phase 1–13 disposable PostgreSQL/API regression: **120/120 passed**.
- Focused Phase 14 disposable PostgreSQL/API suite: **8/8 passed**.
- Complete Expo mobile helper/localization regression: **69/69 passed**.
- Workspace library, API, Expo, mockup, and script typechecks: passed.
- API production bundle build: passed.
- Canonical OpenAPI code generation, Zod 3 repair, and generated-library
  typecheck: passed.
- Expo static bundle export for iOS: passed.
- Expo static bundle export for Android: passed.
- `git diff --check`: passed.
- Independent architecture and security review: **PASS**, with no remaining
  Phase 14 release blockers or observed security findings.
- Mobile-size preview screenshots were captured for the account and monetization
  routes with no browser runtime errors. The account route correctly showed the
  signed-out Clerk gate; authenticated plan data was not fabricated for visual
  validation.

The focused disposable PostgreSQL/API regression suite includes locked-route
denial and retention, storage upload/download denial, AI conversation/message
denial, sync capacity bypass, transfer validation/isolation/capacity, public
artifact fail-closed behavior, provider ordering and cross-account checks,
purchase promotion, entitlement expiry, and concurrency cases. Transfer
validation and confirmation now discover credential routing data without locks,
acquire source/recipient owner locks in sorted order, and only then
re-read/lock credentials and motorcycles; credential create/revoke uses the
same owner → credential → motorcycle order. The focused suite verifies this
ordering under concurrent validation, credential mutation, garage mutation,
and transfer confirmation.

## Known limitations and production prerequisites

The Apple and Google adapters intentionally have no credentials or network
verification implementation in this phase. Production requires secure
provider credentials, signed receipt/token verification, product catalog
configuration, webhook authentication, key rotation, provider clock/version
handling, and operational monitoring. Until configured, sync and restore deny
access safely.

## Completion statement

The Phase 14 backend and mobile foundation are implemented and validated within
the requested scope. Independent architecture and security review passed with
no remaining Phase 14 release blockers. Production billing integration remains
intentionally out of scope.