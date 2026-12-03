# Phase 11 Motorcycle Sale Trust Layer

## Scope

Phase 11 adds a Sale Page presentation over the authoritative motorcycle,
Phase 8 history, Phase 9 persisted Health, and Phase 10 Passport settings. It
is a trust/history layer, not a payment, escrow, auction, or ownership
transfer system.

## Listing state and authority

`motorcycle_sale_listings` stores only current-owner-bound presentation
settings, seller-authored text/contact configuration, status, and a digest of
an opaque public credential. It does not store mileage, maintenance,
history, ownership, or Health payloads. Public composition reads those
authoritative tables at request time. The listing is bound to the ownership
epoch that created it and all owner management queries require that epoch to
remain current.

Statuses are `DRAFT`, `ACTIVE`, `SOLD`, and `ARCHIVED`. Only the current owner
can mutate a listing. Ownership transfer archives listings bound to the
retired epoch in the transfer transaction, immediately removing both public
and management access.

## Privacy and provenance

Visibility sections default to false and are independently selected. History
rows retain their source provenance; seller text is rendered in a separate
seller-provided area and cannot mutate source records, mileage, ownership,
manufacturer data, or Health. Public Health is the latest persisted Phase 9
result and is never recalculated by a Sale Page read. Private document
records and object paths are not returned; selected documents are limited to
explicitly non-private summaries, and the existing Phase 10 safe attachment
policy leaves photos without a public binary authorization mechanism.

Seller name and contact are hidden unless explicitly enabled with affirmative
contact consent. Home address, exact location, ride GPS, account identifiers,
transfer credentials, and authentication tokens are never public.

## Credentials, concurrency, and public boundary

Each listing receives an independent 256-bit `RAHAL-SALE-` credential. Only
its SHA-256 digest is persisted and plaintext is returned once on successful
creation. Mutation receipts in `motorcycle_sale_listing_operations` bind
operation IDs to request hashes and responses. Owner mutations lock the
listing row and increment its revision.

Public JSON and HTML routes are fixed representations, read-only, rate
limited, no-store, CSP/frame denied, and use uniform unavailable responses for
invalid, expired, archived, revoked, deleted, or inaccessible listings.
Credential-bearing React Query hooks and query keys are removed by the
canonical post-generation repair; direct fetch functions remain available.

## Migration and operational prerequisites

Migration `0014_third_reavers.sql` is additive and its snapshot/journal entry
are contiguous after Phase 10 migration `0013_chilly_sheva_callister.sql`.
No production access or migration is part of this implementation. A
deployed contact provider/form endpoint and safe short-lived public binary
authorization remain prerequisites before enabling public contact forms or
photos.