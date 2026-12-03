---
name: Map intelligence invariants
description: Durable privacy, authority, and provider-boundary rules for RAHAL map and location features.
---

Map requests require authenticated identity, and motorcycle-aware filtering uses
only a motorcycle currently owned by that identity.

**Why:** Manufacturer context is private account data and must not be inferred
from arbitrary motorcycle identifiers.

**How to apply:** Resolve manufacturer server-side after ownership checks. Do
not trust manufacturer strings supplied by clients.

Precise rider location is request-scoped and must not enter globally shared
caches or persistent map history.

**Why:** Distances and nearby results can reveal or incorrectly reuse another
rider's origin even when raw coordinates are absent.

**How to apply:** Do not cache location-dependent results globally. Keep any
non-location search cache actor-scoped and bounded.

External map providers are fixed-origin adapters with streaming byte limits,
timeouts, bounded result/radius/route limits, and safe errors.

**Why:** Post-download size checks do not prevent memory exhaustion, and
caller-controlled provider URLs create proxy and SSRF risk.

**How to apply:** Reject URL-like provider parameters, cancel streams as soon as
the byte limit is crossed, and keep provider URLs inside adapters.

A manufacturer branch requires explicit official-source metadata; brand or name
similarity alone is insufficient.

**Why:** Manufacturer relevance does not establish official authorization.

**How to apply:** Preserve dealers as dealers unless provider evidence explicitly
marks a location official. Keep Phase 12 workshop verification unchanged.