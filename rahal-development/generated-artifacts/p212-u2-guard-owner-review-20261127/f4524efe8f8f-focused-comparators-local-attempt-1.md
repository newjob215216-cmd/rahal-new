# First existing focused-regression invocation — local attempt 1

Format: rahal-triage-v1. No hosted workflow/run/job exists.
HEAD f4524efe8f8f915af6b2d61e82954efb0ca9295e; tree
b394f3fc8c535e43b9538ca51408d1fae8cef537.
Full command, measured executable, index/source hashes and output hashes:
`focused-comparators.json`, `.stdout`, `.stderr`. Exit 1.
Twenty selected tests passed; four failed. Do not summarize this aggregate as PASS.

## A. Three intentionally refused database constructors

- Observed: `GUARD_REVIEW_SQLITE_OPEN_FORBIDDEN` in guardCatalog test line 267
  and the two parameterized recursive_triggers cases at line 444.
- Cause: the task's test-name selection was broader than intended and selected
  SQL-execution tests, not only comparators. The ignored, task-local constructor
  guard refused all three BEFORE an engine open.
- Reviewed classification: CONFIRMED test-selection/configuration defect in
  task evidence orchestration, not a Guard implementation failure.
- Machine classifier NOT RUN. Duration unrecorded per failed case.
- No native database constructor was invoked. No production database access,
  installation or operational acceptance occurred.
- Disposition: preserve first failure; do not weaken the constructor guard,
  change the maintained SQL tests, or rerun these SQL cases.

## B. Existing operational proposal/test name conflict

- Observed: operationalGuards.node.test.ts line 28 expects
  `v2_permits_delete_guard`; actual proposal data contains `permits_delete_guard`.
- Proven cause of assertion: expectedNames[17] differs from the name generated
  by operationalGuards.node.ts proposalRows/OPERATIONAL_PROPOSAL_RECONCILIATION.
- Reviewed classification: UNKNOWN / INSUFFICIENT EVIDENCE for whether the
  intended correction belongs in production definition or maintained oracle.
  The exact source naming disagreement itself is CONFIRMED.
- It is not proof that either name is Owner-approved. Do not repair either side
  under this review-packet authorization.
- Disposition: bind both source hashes and symbols in the Owner packet, mark
  affected proposal CONFLICTING_EVIDENCE, expose the exact required resolution.
- Existing test failure is not rerun, hidden, or converted into a successful test.

## Shared boundaries / next authorized action

Reproducibility beyond this invocation UNVERIFIED. No race/runtime/provider
inference. Correct only new packet tooling to expose the discovered conflict,
add a focused test for that packet behavior, and rerun affected NEW packet tests
after their source changes. Reuse the twenty unchanged passing comparators'
original evidence. No automatic existing-test repair or unchanged batch rerun.
