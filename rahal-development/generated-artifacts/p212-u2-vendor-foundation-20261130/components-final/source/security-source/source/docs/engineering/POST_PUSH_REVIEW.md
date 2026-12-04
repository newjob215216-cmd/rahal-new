# Development CI and Post-Push Review

The Owner's Master Directive authorizes this workflow only on
`newjob215216-cmd/rahal:chore/dev-workspace-auth-hardening`. Replit's Main
Version workspace is not the GitHub `main` branch.

## What runs

One push workflow calls independent Fast, Component, and Integration jobs.
Fast runs both current workspace typechecks and the existing
`@workspace/api-server typecheck:historical-health` command. The historical
check is no-emit compilation of the approved maintained descendant with its
recorded dependency context, not fixture execution or native qualification.
Its exit code and raw log are required evidence just like the other Fast
commands; a historical diagnostic fails Fast rather than being hidden by
passing current-source checks.
The existing workflow definitions also retain `workflow_dispatch` for manual
diagnostics. Scheduled regression and manual U2 readiness remain distinct and
unchanged. GitHub's default-branch rules for scheduling and dispatch still
apply; this work does not publish anything to GitHub `main`.

After all workers reach a result, the final job always attempts aggregation
and a seven-day report upload. The post job has `contents: read` and
`actions: read`; the workers retain `contents: read`. Its GitHub-issued token
is limited to the download step and does not grant a source write. The report
appears in the job Summary and as `rahal-post-push-review-<run>-<attempt>`.
Whole-run supersession, a runner failure, or a failed checkout/upload can
still prevent delivery. Such absence is not success and does not authorize
a retry.

The report verifies the checkout SHA/tree, canonical per-job source inventory,
lockfile hash, exact push selection, original receipt/log SHA-256, original
GitHub job/run/attempt, and explicit test summary counts. Each raw artifact
retains its existing receipts and triage packet. Any unresolved required
failure, native blocker, skipped job, corrupt bundle or incomplete test count
prevents PASS. An intact `NOT APPLICABLE` selection is different from a check
that was needed but did not run. If someone manually reruns only failed jobs,
earlier-attempt artifacts cannot substitute for current-attempt evidence.

Native execution remains **Runtime Failure / BLOCKED / NOT RUN**. An ordinary
CI PASS does not qualify U2, close any unit, or activate U3/U4. The old separate
run receipts are still available but cannot establish a unified review.

## Active Agent session

Use the existing authenticated `gh` session. The following commands never
require printing, copying, or adding a credential. Outputs live only under
Git-ignored `generated-artifacts/ci`.

1. **Read-only, no publication.** From the exact commit in the current
   workspace (do not switch branches for an audit):

   ```sh
   python3 -B scripts/ci/dev_feedback.py handoff --sha <40-character-sha> \
     --output generated-artifacts/ci/<fresh-handoff> --wait-seconds 0
   ```

   This checks current development and Main refs, polls only the selected
   development SHA (up to a supplied bounded wait), downloads the original
   artifacts, reconstructs the review independently, and verifies the refs
   and run attempt again. It creates `handoff-receipt.json` and
   `verified-report.json` only when their evidence is available. A handoff
   with no session-recorded push base cannot authorize a repair.

2. **Only for implementation whose publication is already authorized.**
   Complete local changes, source/secret review, scoped checks, and the
   candidate manifest. Commit through the permitted workspace Git mechanism;
   never override a Git guard. Review the entire outgoing history and
   diff, including intermediate commits, before taking the plan hash from:

   ```sh
   python3 -B scripts/ci/dev_feedback.py preview --sha <candidate-sha>
   ```

   The read-only preview binds exact development/Main refs, source tree,
   every outgoing commit and touched path, and an outgoing diff digest. Use one
   unique `<implementation-session>` directory for the task. The publication
   command revalidates the preview, issues only the ordinary explicit
   fast-forward development push, and then performs the bound readback:

   ```sh
   python3 -B scripts/ci/dev_feedback.py publish --sha <candidate-sha> \
     --reviewed-plan-sha256 <reviewed-plan-digest> --round 0 \
     --output generated-artifacts/ci/<implementation-session>
   ```

   A denied push, moved remote, changed report or expired/missing evidence
   ends the attempt. No alternate index, force, dispatch, rerun or Main write
   is used. Already-published commits use the read-only path.

3. **Only after source-bound independent triage.** The active Agent may
   implement a proven, Owner-authorized, in-scope repair and run focused local
   checks. Use the same session directory, the next round number (1, 2, or 3)
   and the new candidate's reviewed plan. Pass `--decision` with a JSON file
   recording `approved_scope: true`, `locally_verified: true`,
   `protected_or_owner_decision_required: false`, the full
   `confirmed_fingerprints` list of independently confirmed findings, and
   `reviewer_evidence` citing the raw evidence and tests. The machine
   classifier cannot create approval. The runner stops before publication
   on unknown/incomplete evidence, repeated fingerprints, or protected
   Health, native, retention, migration and deployment paths. The Agent
   also stops for any product, security or privacy decision irrespective of
   file names. Never start a second ledger to evade the three-repair limit.

This is an active-session loop. It does not install a webhook or claim that a
finished GitHub run can summon an Agent. Replit's documented background Tasks
are a separate optional workflow and would use isolated workspaces; that is
not authorized for this linked RAHAL sequence.

## Usage and boundaries

The run-time ceiling of the development jobs is 20 + 20 + 45 + 5 = **90 runner
minutes per push**, or **360 runner minutes** for an initial push and all three
permitted repairs at timeout. Actual consumption is normally lower and depends
on cancellation, per-job rounding, quotas and storage. Use the included
allowance and a GitHub Actions budget with stop-usage if the account supports
it. Keep the seven-day artifact retention and avoid follow-up pushes after an
unchanged fingerprint. Review usage in the authorized GitHub Billing UI if the
current API credential cannot inspect it.

Use [Replit's documented usage limit and spend alerts](https://docs.replit.com/billing/managing-spend)
and an owner-chosen cap; prefer no paid overage when practical. Budget alerts
do not themselves stop usage. Account limits, paid services and purchases are
not changed by these scripts. Ordinary hosted CI minutes and Replit Agent usage
are separate. No optional cloud Agent path is enabled.
