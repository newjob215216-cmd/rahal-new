---
name: rahal-dev-loop
description: Coordinate RAHAL implementation, Umbrella Baseline reconciliation, authorized development-branch pushes and bounded same-commit CI feedback. Use for an implementation or development release request, or to determine that a discussion or review grants no write authority.
---

# RAHAL development loop

## Route the request

Read `replit.md` and the applicable Owner directives. Classify the request as
discussion, planning, read-only review, implementation or release. Do not
implement or write Git state for discussion, planning or read-only review.
Release, deployment, migration, Main changes and qualification are distinct
permissions; the development loop does not authorize them.

For coding, load `owner-authority` and `baseline-and-git-integrity` in full
before editing. Use the routing matrix in `replit.md`; list selected skills,
reasons and relevant unavailable skills at the start. Use `gate-slicer` for
connected cross-cutting work, `ci-test-orchestration` for CI, and
`test-failure-triage` with `independent-verification` for failure evidence.
Load `p212-u2-sqlite-native` before touching its boundaries.

## Reconcile, implement and verify

1. Build the Umbrella Baseline following `docs/engineering/README.md`. Record
   the pre-edit graph, local/remote refs, tree, staged entries/diff, working
   diff, untracked source, source manifest and applicable decision references.
   Reconcile historical differences semantically; never restore over newer
   edits or equate Git SHA, index checksum and Umbrella fingerprint.
2. Work sequentially in the designated Main Version workspace. Implement only
   approved behavior, preserve Owner edits and protected source, and run the
   scoped checks from the relevant skills. Keep the first results, record the
   exact commands and input identities, and prepare the complete diff, source
   manifest and evidence before Git writes.
3. Verify the branch, repository, remote tip, staged scope and entire outgoing
   history. Never commit or push secrets, corrupted/incomplete source,
   unexplained destructive changes or unrelated staged work. For an actual
   implementation with the standing Owner permission, make a descriptive
   commit and use an ordinary fast-forward push only to
   `chore/dev-workspace-auth-hardening`. Confirm the new remote tip and unchanged
   GitHub Main. Never force-push, rewrite history or bypass a write guard.

## Review the same pushed commit

4. During the active implementation session, identify the matching GitHub
   Actions run(s) by repository, branch and exact pushed SHA. Preserve the
   run IDs/attempts and wait for the required Fast, Component and Integration
   outcomes. When the unified Post-Push Review is operational, retrieve it and
   its referenced raw artifacts; confirm its SHA matches the remote branch
   tip. Before then, explicitly report that the unified review is unavailable
   and use only actual separate CI receipts. Do not dispatch reruns to fill
   missing evidence, infer success from absence, or claim an automatic webhook.
   Use `scripts/ci/dev_feedback.py` as documented in
   `docs/engineering/POST_PUSH_REVIEW.md`. Read-only handoff cannot publish;
   publication requires a clean reviewed candidate and one task-bound ledger.
5. Triage the complete original evidence before considering a repair. Apply
   only proven, locally testable, in-scope fixes, then push a new descriptive
   repair commit and recheck the matching SHA. Maximum three automatic repair
   cycles per implementation task, not per workflow or subtask. Stop earlier
   for an unchanged failure fingerprint, missing evidence, unavailable access,
   protected Health, Owner product decisions, security/privacy/retention,
   qualification, schema migrations or production operations. Preserve
   unrelated work; never infer repair authorization from CI output.
6. Report the verified development/Main identities, full diff/manifest,
   local checks, matching CI results, original failures, repair count and
   remaining blockers. Keep BLOCKED, NOT RUN and missing evidence distinct.
   No source/CI success alone closes U2 or activates U3/U4.
