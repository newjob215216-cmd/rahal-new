---
name: Compatibility smoke boundaries
description: Interpreting database-free checks without weakening the existing backend.
---

A database-free compatibility smoke can establish public transport and CORS
behavior, but must not assume a private request reaches authentication or
business handling.

**Why:** Existing distributed request protection can fail closed before route
authorization when its database is unavailable. An expected unauthorized
response was therefore the wrong oracle for a transport-only check.

**How to apply:** Keep missing-configuration failures visible, assert the real
unavailable response where appropriate, and label authenticated/database-backed
behavior unverified. Do not weaken request protection, invent successful
responses or broaden a source-consolidation check into a database campaign.
