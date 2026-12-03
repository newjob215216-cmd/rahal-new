# Phase 10 Motorcycle Passport & Secure Sharing Architecture

## Scope

Phase 10 is a read-only presentation and sharing layer over the authoritative
motorcycle, Phase 8 history, and Phase 9 health records. It does not create a
second history, ownership, maintenance, or health authority. Phase 11 features
(marketplace, communities, payments, and advanced location/AI/media features)
are out of scope.

## Data and ownership

`motorcycle_passport_shares` stores only share state: the current ownership
epoch, explicit visibility consent, a token digest, expiry/revocation state,
and audit/idempotency metadata. It stores no passport snapshot or copied source
record. `ownership_epoch` is a foreign key to
`motorcycle_ownerships.id`, with an additional `(ownership_epoch,
motorcycle_id)` consistency foreign key; public reads also require that epoch to be the
current ownership epoch for the motorcycle. This makes a transfer invalidate
old shares immediately without changing `rahalMotorcycleId` or deleting
historical records.

## Consent and profiles

`PRIVATE` is an owner-preview label and cannot be used to create or update a
public share. `PASSPORT_BASIC` and `PASSPORT_FULL` are labels only. A create
request must contain a complete `sections` object with every independent
boolean explicitly set. A profile never supplies or overrides those booleans.
Updates lock the persisted row and merge only supplied fields, preserving all
omitted consent.

Sections are composed deterministically:

- maintenance records are shown only in `maintenance`;
- parts are shown only in `parts`;
- expenses are shown only in `expenses`;
- Phase 8 DAMAGE/INCIDENT records are shown only in `damageIncidents`;
- documents are shown only when their explicit document IDs are selected;
- ownership is a timestamp/count summary without owner identity;
- photos/attachments are omitted because this phase has no safe public binary
  authorization mechanism;
- NOTE, RIDE, FUEL, and unselected categories are never included.

Maintenance, parts, and expense rows are represented by their dedicated
sections rather than duplicated into an editable passport history. The compact
`history` presentation is only a bounded, read-only union of already-selected
section rows and retains each source provenance exactly.

## Credential and public boundary

The share credential is a separate 256-bit random value with a
`RAHAL-PASSPORT-` presentation prefix. Only its SHA-256 digest is persisted.
The raw value is returned once and is not included in audit events or logs.
It is not a motorcycle ID, ownership ID, database ID, or transfer credential.
Public reads are read-only, rate limited, bounded, and return the same
non-revealing 404 for invalid, expired, revoked, deleted, or inaccessible
shares. JSON is deterministic at `/api/passport/{credential}` and HTML is
deterministic at `/api/passport/{credential}/page`.

The HTML renderer escapes all dynamic values and sends no-store, CSP,
frame-denial, content-type, referrer, and permissions security headers.
Documents expose safe summaries only; storage keys and private object URLs are
never returned.

## Health

Passport never calculates or persists health. When health consent is selected,
it reads the latest persisted Phase 9 snapshot for the current ownership epoch
through a read-only adapter. If no current snapshot exists, the section is
omitted rather than inventing a score.

## Client generation

OpenAPI is the contract source. The generated React client retains direct
public fetch functions but the canonical codegen repair removes React Query
hooks, query options, and credential-bearing query-key helpers for public
Passport operations. This prevents plaintext bearer values from entering
client caches or devtools without introducing a shared cache key.

## Migration and operational limits

Migration `0013_chilly_sheva_callister.sql` is additive and is not applied by
this implementation pass. Production access and production migration are not
permitted. Public binary attachment support remains intentionally omitted until
an existing secure short-lived authorization mechanism can be proven safe.