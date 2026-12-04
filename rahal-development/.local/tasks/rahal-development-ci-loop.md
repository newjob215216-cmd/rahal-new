# Automate development CI feedback

## What & Why
Connect the authorized development-branch push policy to one same-commit Post-Push Review and a bounded session-bound Agent repair loop. Preserve the existing evidence system, manual diagnostics and Main; do not build a second competing CI system or claim an always-on Agent webhook.

Selected skills: owner-authority, baseline-and-git-integrity, gate-slicer, independent-verification, ci-test-orchestration and test-failure-triage, coordinated by the new development-loop skill. Native outputs remain explicitly Runtime Failure / BLOCKED / NOT RUN.

## Done looks like
- One push trigger on the authorized development branch orchestrates independent Fast, Component and Integration jobs and unconditional aggregation, without default-branch workflow_run dependence or duplicate execution.
- post-push-review.md appears in Actions Summary and a retention-bounded artifact, with same-SHA/tree/source/dependency identity, run attempts/jobs, tests, failure signatures, classifications/confidence, evidence links, missing evidence and an honest overall status.
- Existing raw evidence and manual diagnostics remain available. Required failure/BLOCKED/NOT RUN cannot produce overall PASS.
- A real session-bound orchestrator pushes safe candidates, polls matching runs, validates the current remote tip and retrieves complete evidence before bounded repairs. No unsupported claim of autonomous background Agent invocation is made.
- A repeatable read-only Agent handoff and a demonstrated development push/review cycle are delivered, with exact remote development/Main identities.
- GitHub usage/quota and supported Replit spending controls are investigated through authorized interfaces/documentation; safe limits are recommended without purchases or uncapped spending.

## Out of scope
No Main push/definition change, forced history, deployment, production migration, new secrets, paid AI services, automatic plan purchase, YouTube, native qualification or U3/U4. Never grant an evidence classifier authority to repair source.

## Steps
1. Review existing workflow triggers, evidence receipts, artifact names and permissions; choose one development orchestrator with reusable or independent jobs while preserving useful manual diagnostics.
2. Implement a strict same-commit aggregator and local fixtures for success, failed/blocked/skipped jobs, missing/corrupt evidence, mismatched SHA, repeated attempts and incomplete test counts.
3. Publish the unified Markdown report to Summary and a retained artifact even after failures, with read-only minimum permissions and preserved original raw evidence.
4. Implement session-bound polling/retrieval and read-only Agent handoff, using current authenticated access without exposing secrets; identify the minimal missing Actions permission if necessary.
5. Enforce at most three automatic repair cycles for this implementation effort and stop on repeated unchanged fingerprints, insufficient evidence, protected/policy changes, qualification, schema migration or production needs.
6. Validate workflow syntax, complete relevant tooling/mirror/manifest suites and report generation, then perform the authorized safe development push and retrieve matching CI evidence; preserve initial failures and do not retry blindly.
7. Consult official Replit documentation for spending controls and the optional Cloud Agent path, inspect authorized GitHub usage/quota, recommend bounded budgets and document limitations without purchasing or enabling uncapped billing.
8. Deliver the unified sample/actual report, full source/evidence archive, bounded-loop results, U2 dependency matrix, unresolved Owner decisions and proof Main/protected systems stayed unchanged.

## Relevant files
- `.github/workflows/rahal-fast.yml`
- `.github/workflows/rahal-component.yml`
- `.github/workflows/rahal-integration.yml`
- `.github/workflows/rahal-regression.yml`
- `.github/workflows/rahal-u2-qualification.yml`
- `scripts/ci/commands.json`
- `scripts/ci/evidence.py`
- `scripts/ci/triage.py`
- `scripts/ci/validate.mjs`
- `scripts/ci/test_tooling.py`
- `replit.md`
- `AGENTS.md`
