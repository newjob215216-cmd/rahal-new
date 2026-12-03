# RAHAL Phase 12: Workshop Network and Verification Foundation

## Boundaries

Phase 12 adds workshop identity and QR association without changing the
authoritative motorcycle, ownership, maintenance, health, Passport, Sale, or
map providers. A workshop has a private database key and a permanent public
identifier (`RAHAL-WS-` followed by 128 bits of random identity). Public
responses never contain private database identifiers or rider data.

## Evidence model

`maintenance_records` remains the authoritative maintenance source. The
additive `workshop_id` and `provenance` fields retain workshop evidence on the
record; they do not create a second history table. A normal rider completion
is `SELF_REPORTED`. A valid QR supplied to the existing completion transaction
sets `WORKSHOP_ASSOCIATED` only. `DOCUMENT_VERIFIED`,
`WORKSHOP_VERIFIED`, `MIXED_EVIDENCE`, and `UNKNOWN` are explicit vocabulary
for future evidence actions. There is intentionally no workshop verification
mutation until authenticated workshop confirmation authority exists.

Existing owner authorization, expected motorcycle revision/mileage checks,
operation hashes, idempotency receipts, row locks, audit events, ownership
epochs, and append-only history continue to govern maintenance writes.
Passport and Sale compose maintenance from that same source and display its
provenance.

## Workshop and QR security

Profiles expose only public-safe contact, location, capabilities, status, and
an aggregate associated-maintenance count. Locations are optional and bounded
latitude/longitude values, suitable for the existing map entity model.

QR credentials are 256 random bits in a non-sequential bearer string. Only a
SHA-256 digest is stored. Credentials are independently revocable and
rotatable; a QR resolves to a profile but never authenticates a workshop or
grants administration access. Audit payloads and request serializers contain
credential-free identifiers/status values. The HTML profile uses a per-response
nonce and a restrictive CSP.

## Administration and deployment

The initial authority model is the additive `workshop_admins` relation with
`WORKSHOP_ADMIN` and `WORKSHOP_OWNER` roles. Creation is restricted to the
existing operator allow-list (`RAHAL_WORKSHOP_OPERATOR_IDS`); subsequent QR
operations require that relation (or operator authority). This is deliberately
not a dashboard or a full workshop account system.

Migrations `0016_phase12_workshop_network` and `0017_phase12_hardening` are
additive and compatibility-safe
for databases that already have the Phase 12 shape. It must be applied by the
existing advisory-lock migration runner. No production access is required.