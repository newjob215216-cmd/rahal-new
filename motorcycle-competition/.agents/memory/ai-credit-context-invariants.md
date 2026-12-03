---
name: AI credit and context invariants
description: Durable authority, privacy, and transaction rules for advanced AI operations.
---

AI credits use one owner-account lock. Paid cycles follow the authoritative
provider period; free cycles use a stable account-month anchor. Unused credits
roll into the next cycle only up to the active presentation cap. Plan changes
reconcile the allowance delta while preserving valid unused credits within the
new cap; renewal must reconcile reserved operations rather than resetting
reserved totals independently. A successful response, committed charge, credit
snapshot, and replay result form one atomic outcome. Definitive failures refund
and terminal retries use a new request ID; only ambiguous outcomes reuse the
original ID.

**Why:** Separating these state transitions created windows where failed
responses could remain charged, rollover could orphan reservations, or retries
could replay a permanently refunded operation.

**How to apply:** Any new AI operation must use the shared reserve/commit/refund
state machine, bind owner-scoped request IDs to exact request hashes, and add
concurrency, rollover, failure-refund, and replay-mismatch tests.

Provider context must be owner-authorized, motorcycle-scoped, transfer-safe,
allowlisted, redacted, and hard-bounded before invocation. Manufacturer-specific
claims without selected applicable manufacturer evidence must be replaced by an
insufficiency response, not merely relabeled. Locked motorcycles and oversized
context fail before provider invocation without consuming credits.

General conversations are owner-scoped but have no motorcycle identity or
motorcycle-owned context. Selecting a motorcycle creates a separate immutable
conversation boundary; switching never mutates an existing conversation into a
different motorcycle context.

**Why:** Classification labels alone do not prevent fabricated claims or private
prior-owner data from reaching providers and users.

**How to apply:** New context sources need explicit safe projections,
cross-account and ownership-transfer tests, provider-input inspection, bounded
nested collections, and deterministic refusal when the total cap cannot be met.

Fresh private uploads require an atomic one-time claim consumption. Persisted
motorcycle records authorize their exact stored object path directly and take
precedence over stale upload claims. Failed or unavailable media processing must
refund credits and delete or schedule cleanup of unnecessary raw objects.

**Why:** Treating every object as a fresh upload blocked legitimate persisted
records, while unconsumed claims and orphaned files weakened replay and
retention guarantees.

**How to apply:** Keep storage authorization and AI media authorization aligned,
including maintenance receipts, documents, part photos, and motorcycle images;
test owner access, foreign denial, locked-bike denial, replay mismatch, and
cleanup.

Receipt OCR is a staged transaction: reserve before provider work, persist a
typed owner-and-motorcycle-bound proposal, then commit maintenance and credits
only after explicit confirmation. Cancel, expiry, and provider failure refund
exactly once. Remote object reads and provider calls must never run while
holding database transactions or owner locks.

**Why:** Provider latency inside a transaction creates lock contention, while
free-form model text or unbound proposals can mutate the wrong motorcycle,
double-charge retries, or save without rider consent.

**How to apply:** Validate bytes, signature, decoded dimensions, structured OCR
output, proposal expiry, owner, motorcycle revision, and request hash. Keep
commit/cancel idempotent and treat assistant prose as non-executable.

Missing exact manufacturer evidence must not produce fabricated exact-bike
specifications or a dead-end refusal. Return explicitly labeled class-level
guidance with assumptions, symptom-aware checks, and stop-riding escalation;
keep evidence references empty and classify it as general knowledge.

**Why:** Older, custom, and region-specific motorcycles often lack an exact
evidence match, but riders still need useful diagnostics. Pretending generic
estimates are manufacturer facts is unsafe, while refusing all help is not
useful.

**How to apply:** Keep exact capacities, torque values, intervals, and part
claims evidence-gated. General fallback may explain broadly applicable
mechanical principles and bounded uncertainty, and should ask for manual/VIN or
variant details when they would materially narrow the answer.

Conversational vision must use the same owner, motorcycle, conversation,
idempotency, and credit boundaries as text chat. Persist only a localized image
marker, prompt, and assistant answer in chat history; consume the upload claim
and delete raw images after settlement, with durable bounded cleanup retries.

**Why:** Session-only image answers break follow-up context, while persisting
private paths or raw uploads creates privacy and retention risk. Model-declared
policy metadata is untrusted and cannot authorize its own output.

**How to apply:** Separate receipt OCR from general vision by explicit document
intent, enforce motorcycle-domain output from answer text, reject unsupported
manufacturer specifications, and make cleanup failure unable to downgrade a
committed response.

Conversational routing must preserve the user's intent across bounded history.
Arabic colloquialisms for outings and rider spots, image questions, Turkish
equivalents, and route/weather follow-ups are general ride intents, not
mechanical symptoms. The provider persona stays within motorcycles, gear,
maintenance, routes, weather, and motorcycle images; politics, abuse, and
unrelated requests receive a brief non-moralizing redirect without echoing
their content.

**Why:** A rigid keyword gate can turn “where should we ride?” into an
overheating warning, while unconstrained provider output can answer unrelated
or abusive requests.

**How to apply:** Invoke the bounded conversational provider for contextual
follow-ups, classify route/image/weather before safety injection, and retain
the exact manufacturer evidence gate independently of conversational tone.