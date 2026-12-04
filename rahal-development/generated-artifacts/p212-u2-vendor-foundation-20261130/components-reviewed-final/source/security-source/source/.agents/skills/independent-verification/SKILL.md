---
name: independent-verification
description: Review actual RAHAL source diffs and raw evidence read-only when the Owner requests verification, without trusting implementation summaries.
---

# Evidence review

Use `docs/engineering/GATE_EVIDENCE_TEMPLATE.md` to bind review criteria to
source and actual results. This skill alone does not authorize spawning another
agent, repeating tests or changing source.

1. Read the governing Owner criteria and exact base/live identity.
2. Compare actual authorized diffs, before-images, untracked additions and
   protected paths; distinguish source from reports and generated output.
3. Follow real production callers and state transitions. Synthetic fixtures,
   unused helpers and blanket refusals do not establish connected behavior.
4. Inspect raw command logs and current-input bindings. Compile-only evidence
   cannot prove tests, runtime loading, physical backing or qualification.
5. Classify each criterion as proven, failed, incomplete, blocked or not run.
   Preserve genuinely missing provider/Oracle/Owner inputs without inventing
   authority or using them to hide independent local gaps.
6. Verify predecessor closure before any claim about a later unit.

Return actionable findings first, with source locations, consequences and
evidence; then criteria and disposition. Do not merge, commit, change source,
run unrequested suites or demand unrelated fixes as part of a read-only review.

For failed CI, use `test-failure-triage` and independently check every conclusion
against the bound source and original logs/artifacts. Keep hypotheses and
provisional labels provisional. Distinguish product, test/fixture, environment
and evidence-harness defects. Reject a race claim without direct concurrency/
ordering evidence; timeout flags or HTTP 500 responses are not that evidence.
