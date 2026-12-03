# Phase 8 motorcycle history architecture

## Authority and composition

History is a bounded, server-side read composition over `maintenance_records`,
`rides`, `fuel_logs`, `expenses`, `parts`, `motorcycle_documents`, and
`motorcycle_ownerships`. Those tables remain the authoritative records and are
never copied into an editable history projection. Manufacturer facts and
maintenance schedules are not events; Phase 7 completion rows are rendered as
maintenance events with their existing verification and evidence metadata.

`motorcycle_history_events` is the one additive Phase 8 source table. It stores
only explicit owner-created `DAMAGE`, `INCIDENT`, and `NOTE` records. It is
motorcycle-scoped, uses `OWNER_REPORTED` provenance by default, and retains
corrections as append-only compensating rows. A correction points to the
original row; the timeline hides superseded rows without deleting them.

## Timeline contract

Every source row is assigned an opaque stable `h_` event ID derived from its
source type and source ID. Only that opaque event ID is returned publicly;
source record IDs are never exposed. Timeline details redact storage keys,
receipt/photo URLs, attachment paths, and ride locations, returning only safe
attachment counts. Ordering is deterministic:

1. event time descending, null last;
2. mileage descending, null last;
3. source creation time descending;
4. opaque event ID descending.

`GET /motorcycles/{motorcycleId}/history` uses a signed-by-encoding,
server-generated bounded cursor and a maximum page size of 100. It supports
event type, date, mileage, provenance, and source type filters. Detail lookup
re-runs the same authorized source composition, so an event ID is not a bearer
credential.

## Privacy and ownership

All endpoints require authentication and authorize against the current
motorcycle owner. The permanent `rahalMotorcycleId` and motorcycle records do
not change during transfer. Ownership periods are rendered as redacted
lifecycle facts only; owner IDs, credentials, and contact information are not
included. A previous owner is denied after transfer by the existing current
owner check. Documents are represented by existing object references and
attachment writes require an existing document or unconsumed upload claim.

## Writes, audit, and sync

Manual writes and corrections use the existing `sync_operations` idempotency
receipt pattern, with the operation hash bound to owner, motorcycle, action,
and payload. They are recorded in `audit_logs` and `sync_changes`. Correction
rows preserve the original record and provenance. Invalid operation replay,
attachment authorization, filters, pagination, and motorcycle access produce
structured error codes.

## Migration and operational boundary

Migration `0010_shiny_naoko.sql` is additive and was generated from the Drizzle
metadata after migration `0009_flat_squirrel_girl`. It has not been applied to
development or production by this implementation. Production backup,
migration approval, rollout, and object-storage verification remain deployment
prerequisites.
