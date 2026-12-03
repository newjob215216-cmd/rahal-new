---
name: Deferred queue reference capture
description: Prevent self-referential deadlocks when a mutable promise queue is read by deferred work.
---

When a queue or lock defers invoking its callback, capture the current predecessor promise before scheduling the callback and before assigning the newly returned promise back to the queue reference.

**Why:** If the deferred callback reads the mutable queue reference after the new result has been published, it can select its own promise as its predecessor. The operation then waits on itself indefinitely, often leaving the UI in a permanent loading state without issuing its network request.

**How to apply:** Any code that combines a mutable promise-chain reference with another asynchronous lock or transaction should pass a captured predecessor into the deferred callback. Add a regression assertion or unit test that would fail if the callback reads the updated reference.