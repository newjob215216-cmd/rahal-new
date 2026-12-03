---
name: Garage foundation compatibility
description: Authority and compatibility boundaries when extending existing garage, offline sync, and historical motorcycle data.
---

Allow older offline clients to echo identity/configuration and mileage values only when they exactly match the server's current motorcycle; strip those echoes rather than treating them as mutations. Reject differing values and require dedicated authoritative commands for protected data. When adding a new foundation event or private asset relationship, cover REST creation, offline sync creation, and account migration rather than only one entry point.

**Why:** Rejecting every legacy echo breaks otherwise safe offline updates, while accepting a differing echo permits client-side identity or mileage changes. Multiple established creation paths can otherwise leave newly added provenance records inconsistent.

**How to apply:** Compare legacy echoes against the server row under the existing owner/revision lock, retain the established CAS/idempotency protocol, and record new foundation rows atomically at each authoritative ingress. For legacy backfill, mark provenance unknown rather than claiming verification.

When a profile field appears missing after registration, separate the browser's visible input, submitted POST body, server response, and fresh authenticated GET before choosing a fix. A client display mapper cannot explain a null value returned by the server; do not change production behavior based only on a historical browser observation that cannot be reproduced.

**Why:** A real Garage smoke initially showed a filled plate input followed by a null server plate, but no request body was captured. A later real-account reproduction captured a matching input, POST, response, refresh, and logout/login result with the plate intact. The first loss boundary remained unknowable rather than proving a server or mapper defect.

**How to apply:** Capture the actual creation request and response, plus a fresh owner-scoped GET, before patching plate or other profile-field persistence. Keep private values redacted in diagnostic reports.