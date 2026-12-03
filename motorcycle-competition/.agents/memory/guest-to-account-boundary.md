---
name: Guest-to-account boundary
description: Why guest data and screen selection must be treated separately across authentication.
---

Guest motorcycle records must be ephemeral in-memory only. Clear them when leaving Guest or becoming authenticated; never persist them in device storage, sync queues, APIs, analytics, or account bootstrap. Do not automatically migrate them.

**Why:** Physical-device feedback explicitly replaced the earlier persisted guest/migration design with a single shared RAHAL application whose only guest difference is permissions. Temporary data disappearing across restart and exit is required behavior, not data loss to repair.

**How to apply:** Centralize capabilities and keep account-backed operations closed for guests, while sharing real screens and controlled catalog selection. Any future save-to-account feature requires explicit authenticated consent and separate design; do not preserve guest records across authentication merely to enable it.

The unified ephemeral Guest architecture is accepted. Freeze further Guest changes unless physical testing identifies a concrete bug.

**Why:** The creator explicitly accepted the architecture after the rework and separated remaining Google authentication decisions from Guest work.

**How to apply:** Do not redesign Guest as part of auth diagnosis or build preparation; require a specific physical-test defect before changing it.