---
name: Health intelligence invariants
description: Durable authority, evidence, privacy, versioning, and offline rules for motorcycle health projections.
---

Health is a deterministic, versioned server projection of records available in
RAHAL. It is never an AI-generated mechanical judgment, inspection,
roadworthiness statement, safety certification, insurance assessment, or resale
guarantee.

**Why:** Sparse records and maintenance schedule compliance can otherwise be
mistaken for confirmed physical condition. The product must communicate what is
known, unknown, conflicting, and stale without creating false certainty.

**How to apply:** Missing or low-coverage evidence produces
`INSUFFICIENT_EVIDENCE` with a null score. A schedule that is not overdue is
maintenance-compliance evidence only. Component condition evidence requires an
actual supported completion and retains its real provenance; repeated
owner-reported records cannot become verified or reach inspection-like
confidence.

Snapshots are immutable, calculation-versioned, and deduplicated from a bounded
authoritative input fingerprint. Time-dependent decay must participate in
deterministic invalidation rather than silently reusing an indefinitely old
snapshot.

**Why:** Historical explanations must remain reproducible, while concurrent or
repeated recalculation must not create conflicting current truths.

**How to apply:** Formula changes require a new calculation version. Preserve
historical rows, collapse equal inputs, and expose only the authenticated
current ownership epoch through history. Transfer-safe health output uses
finite generic codes and never includes previous-owner identity, raw titles or
notes, paths, storage data, exact locations, credentials, or internal record
identifiers.

The client is display and cache only.

**Why:** Offline devices and old cached payloads must not become an independent
score authority.

**How to apply:** Cache only complete server snapshots under account-scoped
keys, mark hydrated data stale/cached/offline with its server timestamp, refresh
when online, suppress numeric scores for insufficient results, and never
calculate or adjust a score locally.