---
name: Health concurrency authority
description: Scope of the Owner's accepted fail-fast Health contract correction.
---

The Owner approved documenting the existing fail-fast Health response and
correcting the two maintained contention tests with a controlled real-database
witness. This did not authorize changing production locking, calculation,
retry behavior, authoritative history or frozen historical evidence.

**Why:** The Owner explicitly selected the narrow correction rather than an
all-success concurrency guarantee or a new production busy-response contract.
Conflicting historical all-200 assertions are not authority for either redesign.

**How to apply:** Consult the accepted disposition in
`docs/engineering/HEALTH_CONCURRENCY_OWNER_DECISION_MEMO.md` before further Health
changes. Do not generalize a witnessed lock failure to every generic 503.
Any production concurrency redesign needs a separate Owner decision.
