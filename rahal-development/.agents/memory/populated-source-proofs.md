---
name: Populated source proof coverage
description: Optional model inputs can make source checks pass without validating the production binding consumers.
---

Verify the actual accounting consumer with all applicable source input groups
populated, not only its optional-input defaults.

**Why:** A loader repair passed scoped checks while the populated catalog
consumer correctly refused its stale source binding during evidence export.
The defaults had skipped that proof branch.

**How to apply:** After connected source changes, exercise the real populated
consumer and retain a stale-input negative control. Re-review each affected
binding; never suppress the refusal or equate an updated digest with approval.

Reconcile scanner identities as well as hashes after a lexical-scope refactor.
Moving an effect into a nested helper changes its scanner symbol even when its
call text is unchanged. Verify the exact site ID, offset and line in the joined
model; digest equality alone does not prove the binding is current.

When evaluating an archived source-proof module without restoring it, rewrite
only actual import declarations, not every textual `from './…'` match.

**Why:** These modules can contain quoted import text used to reconstruct a
historical source projection. A broad import rewrite changed that text inside
the proof itself and invalidated an otherwise intact before-image.

**How to apply:** Use import syntax or anchored import declarations, preserve
the original module hash, and compare the complete resulting model rather than
updating a stale digest merely because a current test failed.

Keep semantic anchors unique when adding another legitimate use of a native
API. Bind the existing and new calls to their distinct surrounding source
contexts; do not relax the proof's uniqueness requirement.

**Why:** A second valid statement-reference acquisition made a previously
unique API-call anchor ambiguous. The production callers were distinct, but
the text-based evidence model did not infer function scope.

**How to apply:** Reconcile all populated binding hashes and semantic anchors
together, including unchanged consumers inherited from the entry baseline.
Retain the refusal and distinguish inherited stale evidence from a new source
defect; neither a refreshed digest nor an unambiguous anchor is approval.
