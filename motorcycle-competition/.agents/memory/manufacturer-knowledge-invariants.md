---
name: Manufacturer knowledge invariants
description: Durable Phase 5 rules for applicability, trust, evidence retention, authorization, and user-data separation.
---

Manufacturer knowledge remains separate from user motorcycle data. Existing
source identities and maintenance-source relationships must be preserved.
Catalog sources may be unlinked, while linked sources must exactly match their
motorcycle's known manufacturer, model, model year, and engine size.

**Why:** Manufacturer evidence must remain reusable without overwriting,
reclassifying, or weakening private user records and historical relationships.

**How to apply:** Extend the source catalog additively. Do not replace source
IDs, invent provenance, or make catalog ingestion mutate user motorcycle data.

Reusable knowledge profiles are keyed by the complete normalized configuration:
manufacturer, model, model year, engine size, variant, market, and language.
UNKNOWN is a literal value in every optional dimension, never a wildcard.

**Why:** Sharing a profile across a missing regional, language, variant, or
engine boundary can silently apply the wrong safety or maintenance instruction.

**How to apply:** Build and query one canonical key from all seven dimensions.
Do not fall back to shorter legacy keys or broaden a known dimension to UNKNOWN.

Applicability is exact and UNKNOWN-aware. Omitted market/language/variant
context matches only explicit UNKNOWN values; known values require a complete,
explicit three-part context. Partial context must fail rather than broaden.

**Why:** Missing motorcycle dimensions are not evidence that a regional,
language-specific, or variant-specific document applies.

**How to apply:** Match all applicability dimensions exactly and normalize
missing dimensions to the literal UNKNOWN representation, including nullable
legacy model years.

For integration fixtures, schema-valid facts are not necessarily retrievable:
the immutable source-version identity, fact applicability, and motorcycle's
canonical catalog identity must all agree. Updating the source or the catalog
alone cannot repair a version snapshot that retained UNKNOWN dimensions.

**Why:** During regression cleanup, valid evidence inserts remained invisible
after changing the catalog engine size; the version snapshot still held its
default identity, so exact retrieval excluded the facts.

**How to apply:** Seed a complete source-version snapshot alongside the source
and fact, then verify the persisted motorcycle identity before interpreting an
empty evidence result. Do not loosen retrieval or trust checks to accommodate
incomplete fixtures.

Verification trust is constrained by provenance and parent evidence. Unknown
or legacy provenance cannot become official or verified, and child evidence
cannot claim stronger trust than its source and version parents.

**Why:** A trusted operator or direct database write must not be able to create
contradictory official-looking evidence without known origin.

**How to apply:** Enforce the rule in both API validation and PostgreSQL
constraints/triggers. Treat SYSTEM_EXTRACTED as an extraction state, not a
verification upgrade.

Manufacturer sources, versions, and facts are append-only evidence. Source
lifecycle state may change, but identity, applicability, provenance, checksum,
verification, and historical content may not be rewritten or deleted.

**Why:** Later citations and conflicts must continue to refer to the exact
evidence that existed when they were created.

**How to apply:** Add new versions or conflict records instead of rewriting
evidence. Keep internal storage locations out of API responses.

Knowledge mutations are deny-by-default and require an authenticated subject
explicitly listed in the knowledge-operator allowlist. Empty means no writers.

**Why:** Phase 5 intentionally avoids introducing a full administrator role
system while still requiring a narrow ingestion boundary.

**How to apply:** Keep ordinary reads authenticated and owner-scoped where
linked to private motorcycles; do not expose a public knowledge API.

Fact authority uses one canonical vocabulary across persistence, retrieval, AI,
and operator tools: MANUFACTURER_PRIMARY, MANUFACTURER_SECONDARY, DOCUMENTARY,
WORKSHOP_VERIFIED, DERIVED, GENERAL, and INSUFFICIENT_EVIDENCE. Verification
state is separate and cannot promote a weaker evidence level.

**Why:** Treating an official document locator as manufacturer-primary evidence
can mislabel imported or secondary material as authoritative safety guidance.

**How to apply:** Rank by the canonical evidence level, preserve explicit
conflicts, and represent missing exact evidence as INSUFFICIENT_EVIDENCE rather
than creating a guessed fact.

Canonical evidence backfills must be tested as upgrades with existing legacy
facts, not only on empty databases. Controlled backfills must account for every
append-only trigger installed by earlier migrations.

**Why:** A fresh schema can pass while a deployed database fails when an older
immutability trigger blocks the backfill.

**How to apply:** Seed the pre-upgrade evidence shape, keep immutability active,
run the migration, and prove the canonical values and constraints afterward.

A profile may become VERIFIED only when it has active, exactly linked, reviewed
source/version/fact evidence and no unresolved conflict. Evidence labels cannot
exceed the provenance and verification trust of their parents.

**Why:** Approval without evidence readiness, or an unverified primary label,
can cause unsafe material to outrank reviewed manufacturer instructions.

**How to apply:** Enforce readiness and trust ceilings on the server regardless
of which operator client initiates the review.