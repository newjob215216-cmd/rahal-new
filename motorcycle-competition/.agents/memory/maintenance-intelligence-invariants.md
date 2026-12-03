---
name: Maintenance intelligence invariants
description: Durable rules for deterministic manufacturer-backed maintenance scheduling, completion, and offline clients.
---

Manufacturer facts remain the only authority for maintenance intervals. Rules may normalize fact payloads for deterministic computation, but every result must retain exact source, version, chunk, fact, applicability, and conflict provenance.

**Why:** Selecting intervals from client input, an LLM, partial applicability, or unrelated source versions can produce unsafe service advice.

**How to apply:** Require exact UNKNOWN-aware applicability, fail closed on missing required context, malformed rules, unavailable versions, or unresolved conflicts, and never infer market/language from locale.

Use stable logical rule keys across evidence versions and bounded numeric occurrence identities across completions. Completion history is append-only, idempotent, owner-authorized on every replay, and recalculated from authoritative mileage/date/history under one transaction snapshot.

**Why:** Fact IDs change across versions, completion dates can arrive out of order, and mutable history or bike-agnostic receipts can rewind schedules or expose another motorcycle’s result.

**How to apply:** Bind operation receipts to owner, motorcycle, action, canonical context, and payload; derive recurrence from the maximum valid occurrence; deny edits/deletes of intelligence completion anchors; preserve legacy records separately.

All runtime retrieval and recurrence work must stay bounded. Severe-use adjustments apply only to canonical condition keys present in manufacturer evidence; unsupported or malformed keys are rejected.

**Why:** Unbounded lifetime history creates request-cost growth, while arbitrary severe-use flags silently change manufacturer intervals.

**How to apply:** Use fixed fact/conflict bounds and per-rule aggregate history summaries with indexed anchor lookup. Expose supported severe conditions to clients without exposing interval control.

Mobile clients cache and display server calculations but never reproduce interval math. Offline completion uses a durable, account-scoped, serialized outbox and keeps terminal conflicts until the rider resolves them.

**Why:** Local recalculation diverges from evidence, and account-switch or replay races can lose work or expose another account’s cached maintenance data.

**How to apply:** Send one canonical bike/rule/event completion operation, reuse the exact server applicability/severe context, generation-guard all async account work, recover in-flight entries after restart, and persist deletion before reporting success.

Maintenance-record evidence is independent of manufacturer knowledge status.
Verified OCR requires a recent, non-future receipt, globally unique
privacy-preserving invoice fingerprint, and monotonic accepted mileage.
Self-reported records use the same authoritative write command without claiming
document verification.

**Why:** Manufacturer evidence verifies schedule guidance, not that a rider's
service event occurred. Mixing the two can falsely mark records as verified or
hide valid unscheduled receipt history when manufacturer facts are absent.

**How to apply:** Route every maintenance insert through the shared command,
keep invoice duplicate errors generic, and merge complete record history into
read models separately from rule-key occurrence summaries.