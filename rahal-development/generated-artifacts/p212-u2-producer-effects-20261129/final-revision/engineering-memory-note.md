---
name: SQLite VFS qualification
description: Same-engine SQLite integration, initialization, WAL and native lifetime boundaries.
---

Treat SQLite's documented C truth arguments as zero/nonzero, not an enum limited to 0 and 1. The approved engine passed 2 as its WAL shared-memory extension truth value during recovery.

**Why:** A real same-engine file-backed WAL exercise failed after synthetic callbacks had passed. The retained, authenticated Node source showed a temporary WAL writer-lock state of 2 reaching the public VFS call.

**How to apply:** Test the exact approved engine's ordinary WAL/recovery paths before declaring wrapper compatibility. Preserve every byte/extent check when interpreting truth arguments. Verified ordinary lock contention must remain retryable without being confused with uncertain writes, transport loss or release authority. A successful wrapper exercise with synthetic grants proves no Guardian/provider authority.

Do not infer native wrapper/descriptor retirement from a successful SQLite connection close.

**Why:** A file-backed development witness returned `sqlite3_close == SQLITE_OK` even when the VFS retirement callback reported uncertainty. SQLite can discard the underlying close error.

**How to apply:** Require independently correlated native close observations after the owning connection closes; retain unknown child/alias obligations. Local close observations never replace all-holder, mapping, provider-release or canonical-destruction evidence.

Explicit `BEGIN` does not itself establish a pager/WAL read snapshot.

**Why:** Deferred transactions remain `SQLITE_TXN_NONE` until a real database read. Backup can otherwise acquire its own temporary source transactions.

**How to apply:** After authenticating the source and before destination effects, perform a bounded authorized metadata read and require actual `SQLITE_TXN_READ`. Keep the outer transaction through Backup verification and catalog extraction.

Avoid a static dependency from a schema's private connection boundary back to a schema-dependent catalog consumer.

**Why:** That cycle can evaluate observation bounds before the schema plan has initialized, causing an ESM temporal-dead-zone failure even without opening SQLite.

**How to apply:** Defer loading the catalog consumer until the admitted operation. Keep preventive admission before that import as module loading itself has allocation/lifetime costs.

Global SQLite allocator installation requires a supported entrypoint before the same process initializes that engine. An extension receiving an open connection is not such an entrypoint; per-connection configuration is not a substitute.

**Why:** Installing a claimed allocator after initialization cannot establish preventive whole-engine accounting. Shutting down a live engine, substituting another engine, or changing the pinned runtime would violate the accepted runtime and ownership boundaries.

**How to apply:** Establish actual initialization order and source-bound allocator authority before installation. Confirm API capabilities from the real declarations, including calling-convention macros. If the supported pre-initialization hook is unavailable, leave that exact allocator boundary unresolved while continuing independent producer integration.
