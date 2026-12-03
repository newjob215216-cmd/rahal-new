---
name: Developer mock session boundary
description: Security constraints for RAHAL's Clerk-free development Garage session.
---

The developer mock session must always resolve to one fixed owner identity. Never let the client select or submit an arbitrary mock owner, and never treat a non-null sync identity alone as authentication.

**Why:** Expo bundle values are public, so the development bearer is only a mode signal, not a secret. Safety comes from independent server enforcement that accepts it only on a non-deployed development API, plus a client branch limited to development bundles.

**How to apply:** Any feature that broadens mock access must preserve both gates, keep production and preview denied, provision the fixed account through normal ownership records, and retain Clerk as the only production identity authority.