# Phase 5 Manufacturer Knowledge Architecture

Manufacturer knowledge is separate from user motorcycle records. The existing
`motorcycle_sources` table is the compatibility root and remains referenced by
`maintenance_schedules.source_id`. Its `motorcycle_id` is nullable so a
manufacturer catalog source does not need to be attached to a user's
motorcycle.

## Provenance graph

```text
motorcycle_sources
  └── manufacturer_source_versions
        └── manufacturer_extracted_chunks
motorcycle_sources
  └── manufacturer_facts ── optional extracted chunk
manufacturer_facts ── manufacturer_fact_conflicts ── manufacturer_facts
```

`motorcycle_sources` stores exact applicability (manufacturer, model, model
year, engine size, variant, market, and language), locator and document
metadata, retrieval/publication timestamps, provenance type, checksum, lifecycle
status, and verification state. Its applicability trigger compares every
dimension for linked sources. A catalog source without a motorcycle link is
allowed; when a motorcycle does not provide an optional dimension, the
normalized value is `UNKNOWN` and a linked source must use `UNKNOWN` for that
dimension. Omitted listing filters never broaden an exact match.
The motorcycle source listing accepts market, language, and variant only as an
all-or-nothing context. Omission selects only `UNKNOWN` dimensions; an explicit
three-part context selects only that exact market/language/variant.

`manufacturer_source_versions` is append-only at the database boundary: only
lifecycle `status` and `superseded_at` can change after insertion. Each content
checksum and version number is unique per source; API allocation locks the
source and uses `max(version_number) + 1`, preserving explicit gaps. A newer
version can be marked `SUPERSEDED` without deleting its evidence. Legacy source
types are normalized to `UNKNOWN` during migration.

`manufacturer_extracted_chunks` stores deterministic text chunks, ordering,
heading, page, offsets, and source-version identity. It contains no embeddings.
`manufacturer_facts` stores structured text/numeric/JSON values, explicit units,
confidence, applicability snapshot, excerpts, and source provenance. A
PostgreSQL triggers ensure a fact has all seven applicability dimensions and
that its source, version, and optional chunk form a consistent exact provenance
chain. Facts are immutable after insertion.

Verification is provenance-bound in PostgreSQL and in the API. Official or
verified sources require a real URL/document locator from URL retrieval or a
manufacturer portal; manual verification requires a manual upload. Child
versions, chunks, and facts cannot claim more trust than their source.
`SYSTEM_EXTRACTED` describes extraction state and does not confer trust.

`manufacturer_fact_conflicts` represents disagreements explicitly. Phase 5 does
not select a winning source automatically; later intelligence may consider
version recency, market, model year, variant, and source type.

## Controlled states

- Source/version lifecycle: `ACTIVE`, `SUPERSEDED`, `RETIRED`
- Verification: `UNVERIFIED`, `VERIFIED`, `OFFICIAL_SOURCE`,
  `MANUALLY_VERIFIED`, `SYSTEM_EXTRACTED`
- Source provenance: `URL_RETRIEVED`, `MANUAL_UPLOAD`,
  `MANUFACTURER_PORTAL`, `LEGACY_IMPORT`, `UNKNOWN`

Private Phase 5 ingestion is mounted under `/knowledge` and is protected by
the authenticated `RAHAL_KNOWLEDGE_OPERATOR_IDS` subject allowlist. An empty
allowlist denies every mutation; ordinary users cannot change provenance,
checksums, facts, or verification state. The router validates metadata,
calculates/checks SHA-256 checksums before persistence, retains historical
versions, and records idempotent operator actions through the existing audit
and sync receipt tables. Public manufacturer knowledge routes and role-based
admin tooling are intentionally not implemented.

Version DTOs intentionally omit the internal `storageKey`; it is never exposed
through API responses or OpenAPI schemas. Idempotency receipts bind an
operation to HTTP method, route/resource identifiers, and request body.