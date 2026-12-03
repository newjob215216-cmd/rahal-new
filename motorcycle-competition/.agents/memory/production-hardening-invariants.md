---
name: Production hardening invariants
description: Durable Phase 16 rules for abuse controls, readiness, production configuration, and legacy object compatibility.
---

Production must fail closed on CORS, proxy trust, runtime configuration, sensitive rate-limit storage failures, and stale database migration heads. Use a bounded pre-auth IP limiter before auth/body work and an atomic shared limiter after identity resolution but before motorcycle entitlement guards.

**Why:** Process-local-only limits can be bypassed across replicas, attacker-controlled resource IDs can rotate keys, and post-guard limiting leaves locked or failing owner checks available for abuse. Forwarded IP headers are trustworthy only when explicit proxy peers are configured.

**How to apply:** Keep limiter keys to stable family, account, and trusted client IP inputs. Cover public credentials, billing, sync, AI/media, storage, transfer, account, workshop, map, Passport, and Sale families while retaining stricter route-specific limits. A published app may share its origin with the API without appearing in an injected cross-origin allowlist; accept only the exact request origin derived from Express's trusted host/protocol view, and keep every other browser origin on the explicit allowlist.

Runtime readiness verifies the exact committed migration count and latest migration SQL hash. Historical migration-file immutability belongs in CI rather than runtime.

**Why:** A stale database must not receive traffic, but databases that applied a historical migration before a legitimate repair can retain the earlier ledger hash and should not be permanently unready once the exact current head is applied.

**How to apply:** Return an opaque failure when connectivity, count, or head differs. Test removal/restoration of the latest ledger entry. Do not expose migration names or database details.

New private uploads and claims must use the canonical uploads namespace. Existing owner-scoped, traversal-safe legacy object references may remain readable/consumable only for backward compatibility.

**Why:** Rejecting all legacy references breaks previously persisted receipts and media claims, while accepting legacy paths for new storage operations widens the hardened namespace.

**How to apply:** Separate new storage-path validation from legacy persisted-reference validation; always require exact owner and motorcycle association and reject traversal, backslashes, NULs, and oversized paths.