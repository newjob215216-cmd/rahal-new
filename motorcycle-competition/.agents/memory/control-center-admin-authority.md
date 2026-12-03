---
name: Control Center admin authority
description: Durable authorization and provisioning boundary for platform administrators.
---

Platform ADMIN authority must come from a dedicated server-owned principal, remain independent of workshop roles and client/Clerk metadata, and be checked on every administrative endpoint. Keep administrative APIs read-only until a separately authorized workflow requires mutations.

**Why:** Client-visible roles, self-service promotion, and reuse of domain-specific workshop authority would weaken the existing owner and entitlement boundaries. An empty-by-default admin registry makes initial elevation explicit rather than accidental.

**How to apply:** Provision initial or replacement administrators only through trusted out-of-band operations. Never add a public role mutation endpoint, automatic first-user promotion, or an ADMIN seed. Audit successful privileged access with bounded, non-sensitive metadata.