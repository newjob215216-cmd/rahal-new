# First scoped TypeScript failure — local attempt 1

Format: rahal-triage-v1. No hosted workflow/run/job applies.
Bound HEAD f4524efe8f8f915af6b2d61e82954efb0ca9295e, tree
b394f3fc8c535e43b9538ca51408d1fae8cef537. Exact index, tool identity,
source hashes, command, outputs and exit code: `types-first.json` and raw logs.

- Observed: TS2345, new generator line 147, string not assignable to Disposition.
- Exit 1. Duration UNKNOWN (not recorded).
- Machine classifier NOT RUN.
- Reviewed classification: CONFIRMED Production Defect in new tooling typing,
  not a Guard SQL or baseline application defect.
- Proven cause: the retained reconciliation map's decision property is inferred
  as string; passing it directly to the new narrow Disposition parameter fails.
  Baseline diagnostics are empty.
- Hypotheses: none required; no dependency/runtime/race inference.
- Missing evidence: no runtime test has yet executed; reproducibility beyond this
  invocation UNVERIFIED.
- Smallest correction: validate the incoming source disposition at the local
  record-construction boundary, narrowing only retain/replace/drop; do not
  change retained source or weaken compiler options.
- Authority: current Owner directive permits this local packet-source fix
  and the scoped check after correction. No Git writes or qualification.
- First receipt/logs remain immutable; use a fresh label for the corrected check.
