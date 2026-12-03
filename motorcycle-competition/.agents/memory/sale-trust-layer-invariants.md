---
name: Sale trust layer invariants
description: Durable authority, lifecycle, privacy, and credential rules for RAHAL public Sale Pages.
---

Sale Listings store only seller presentation, explicit consent, lifecycle, and
credential state. Motorcycle identity, mileage, history, provenance, and Health
must always be composed live from their authoritative Phase 8–10 sources.

**Why:** Copying authoritative records into a listing would create a second
truth that a seller could stale or misrepresent.

**How to apply:** Keep all Sale mutation allowlists limited to seller text,
contact consent, section selection, expiry, operation ID, and expected revision.

Public Sale credentials are independent high-entropy bearer secrets, persisted
only as hashes, bound to the current ownership epoch, excluded from logs,
React Query keys, durable mobile storage, and stale-account responses.

**Why:** Permanent motorcycle identity, transfer credentials, database IDs, or
cached public credentials would enable enumeration or previous-owner access.

**How to apply:** Public reads must re-check current ownership and listing
status. Account changes must synchronously hide any displayed credential.

The lifecycle is exactly `DRAFT → ACTIVE|ARCHIVED`,
`ACTIVE → SOLD|ARCHIVED`, `SOLD → ARCHIVED`, with `ARCHIVED` terminal. SOLD
pages remain public trust records but never expose seller contact.

**Why:** One server/mobile lifecycle prevents contradictory controls and keeps
a sold record useful without allowing continued buyer contact.

**How to apply:** Enforce transitions under row lock with idempotency receipts,
request hashes, and expected revisions; reject invalid transitions as conflicts.

Public contact and sections default off and appear only through explicit
consent. Seller-provided content remains visually and structurally distinct
from RAHAL-authoritative records.

**Why:** Marketplace presentation must not imply that seller claims are
verified or silently disclose account information.

**How to apply:** Never infer contact from account data. Preserve provenance
labels exactly, use uniform unavailable responses, and expose attachments only
through an opaque authorization layer rather than storage paths.