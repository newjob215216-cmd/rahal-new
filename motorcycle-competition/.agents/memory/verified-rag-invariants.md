---
name: Verified RAG invariants
description: Durable retrieval, grounding, audit, and conflict-bounding rules for RAHAL intelligence.
---

Verified RAG must use one backend-authoritative, referentially consistent bundle for provider input, classification, persistence, audit, and response. Exact applicability filters both sides of conflicts before ranking or limits. Retrieval rank must be applied before candidate truncation.

**Why:** Filtering or bounding at different stages can omit relevant evidence, leak inapplicable conflicts, create dangling conflict references, or make audit receipts unable to reconstruct the answer.

**How to apply:** Preserve source, version, fact, and originating chunk provenance. Validate model-selected manufacturer and user-context references against only the bounded payload actually sent. Derive confidence and knowledge status server-side from validated selected references. Keep immutable instructions in the system role and all dynamic text in a separately serialized user-role payload. When reducing context, drop whole conflict relationships and recompute required shared endpoints. Audit the complete ranked and selected reference sets plus deterministic truncation metadata without storing private raw text.

Provider failures can produce a successful, audited, citation-free class-guidance
answer; retrieval failures remain distinct errors. Regression fixtures should
prove the provider was invoked rather than treating a safe fallback as evidence
that the timeout seam was skipped.

**Why:** A stale timeout assertion hid later checks in a multi-seam test, and
successful fallback messages invalidated its assumption that the conversation
still contained no assistant replies.

**How to apply:** For provider-error tests, assert the fallback classification,
absence of invented citations, and provider invocation. For a subsequent
audit-write failure, compare messages before and after that failure rather than
assuming no earlier fallback replies exist.