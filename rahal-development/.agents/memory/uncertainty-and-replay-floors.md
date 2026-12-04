---
name: Cleanup uncertainty and replay floors
description: Preserve transaction outcome uncertainty and authenticated monotonic floors across later operations.
---

Cleanup must never convert an uncertain durable outcome into a retry-safe failure. A successful SQL call also does not prove that COMMIT committed: inspect the driver's command tag.

**Why:** A server can commit before its acknowledgement is lost; a subsequent connection-release failure must not replace UNKNOWN with NOT_COMMITTED. PostgreSQL can also answer COMMIT with a ROLLBACK command tag after an aborted transaction.

**How to apply:** Review combined operation-plus-cleanup failures, not just each failure separately. Preserve the most conservative proven outcome and never retry implicitly.

Carry every authenticated rollback floor through all subsequent reads in a replay, including recursive predecessor verification.

**Why:** A second authenticated response can still be older than a previously verified response. Checking membership against that older head does not preserve the original monotonic guarantee.

**How to apply:** Each later head must be checked against the greatest head already verified; return the head actually used to finish verification.
