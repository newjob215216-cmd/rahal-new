# RAHAL U2 Development publication and exact-commit CI verification

## Outcome

**Publication succeeded. GitHub Actions completed, but the result is not green.**

The existing reviewed commit was pushed once, without force, new commit,
staging, history rewrite or Git Write Guard workaround. The connected GitHub
integration independently verified the updated Development ref and unchanged
Main, retrieved the matching run and original logs/artifacts, and supported
independent reconstruction of the unified review.

| Publication fact | Verified value |
|---|---|
| Repository | `newjob215216-cmd/rahal` |
| Exact pushed SHA | `965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5` |
| Committed tree | `efeff615638cac32668da2efbbe711ac50005cb7` |
| Parent of tip | `93d4bd30a5da765a8ca7fa7f8beeae4d4613c056` |
| Updated ref | `refs/heads/chore/dev-workspace-auth-hardening` |
| Previous Development SHA | `1b6bf883b7704220dec1e290ad1ed99d0e70a72d` |
| Push type | Ordinary fast-forward, 29 commits |
| Full outgoing scope | 77 unique paths |
| Main before and after | `f53eabb3c6a552b603d9d169a146281a765d2f86` |
| Git Push exit code | `0` |
| Native Git Pane manual push needed | **No** |

The actual configured origin was preserved:
`https://github.replit.internal/newjob215216-cmd/rahal.git`.
GitHub API calls used the attached `github-source-control` integration. No
credential was read or copied into the model, Git configuration, source or
evidence. No signed download URL was retained.

## Authority and preflight

The current Owner attachment ending `1795895627005.txt` expressly authorizes
read-only preflight, a controlled Development-only push of the exact existing
HEAD when safe, and retrieval/waiting/inspection of matching GitHub Actions.
It does not authorize implementation, another commit, workflow/settings
changes, force-push, Main writes, deployment, migration, rerun or repair.

All preflight criteria passed before the actual push:

* Exact expected HEAD and branch; clean worktree and empty staged diff.
* Index bytes, entries, flags, source inventory and existing changes captured.
* Actual Development ref uniquely reconciled against the previously recorded
  SHA, not guessed from a UI label or capitalization.
* Remote Development proven ancestor of local HEAD: 29 ahead / 0 behind.
* Complete 29-commit history, every changed blob version, all individual diffs
  and the complete net diff reviewed, rather than only the final eleven files.
* All 77 touched paths confined to the three Owner-approved roots:
  `artifacts/rahal/lib/rawEvidence/persistence/`, `scripts/p212/`,
  `docs/authority/`.
* No detected credentials, unrelated change, protected Health/API/mobile
  change, migration, production configuration change, deployment or workflow
  modification. Approved U2 persistence production-source changes are present;
  no Production environment was changed or invoked.
* Source admissions/refusals, provider provenance and unresolved Guard
  decisions remain distinct from fixture/static-source evidence.
* Existing trigger definitions verified against authenticated GitHub content.
* GitHub repository/refs/workflow/run reads all returned HTTP 200; the
  connection had repository push permission and usable Actions read access.

`PREFLIGHT_REVIEW.md` contains the detailed review. Complete original diff
inputs, intermediate commit/path inventories and all scanned blob hashes are
included, not just an assurance or manifest.

### Preflight diagnostic failures retained

No actual push failed or was retried. Before the single actual push:

* A local upstream lookup reported that the configured upstream had no
  remote-tracking ref. Authenticated direct Git/API ref reads resolved the
  intended remote branch without fetch or configuration changes.
* An evidence tool initially assumed `github.com` rather than the configured
  supported Replit proxy. Its failed attempt and original script are retained;
  the repository and refs were independently verified before allowing the
  actual proxy URL. No URL rewrite or alternative authentication was used.
* The generic baseline collector refused a filename already occupied by
  preflight metadata. The preserved metadata was not overwritten; collection
  used the fresh `baseline-before-*` label.
* A pre-push evidence comparison initially compared a map containing `HEAD`
  with a heads-only query. It stopped before ledger creation or `git push`.
  All actual branch refs were proven identical. The comparison was corrected
  to use the same full query on both sides, including symbolic HEAD.

These were local diagnostic/evidence-tool issues, not GitHub CI failures,
source repairs, refused Git writes or attempts to circumvent a guard.

## Actual controlled push

```text
git push --porcelain --no-follow-tags origin \
  965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5:refs/heads/chore/dev-workspace-auth-hardening
```

The ordinary inherited Git environment was retained. No alternate executable,
index, token, remote, configuration or Git API write replaced this operation.
There was no `--force`, `--no-verify`, staging, new commit or tag publication.

`push.stdout`, `push.stderr`, `push-result.json` and `publication-ledger.json`
contain the actual command, timing, before refs, exit code and output hashes.
The native Git Write Guard did **not** block this push. This does not establish
that automated staging or committing is generally available.

Both immediate and final authenticated GitHub readbacks show Development at
the exact candidate SHA and Main still at its original SHA. The GitHub commit
object also matches the local tree and parent. Synchronization of this exact
Development commit is therefore proven; Main synchronization is neither
claimed nor permitted.

## Every triggered workflow and job

One exact-SHA push workflow was observed:

**RAHAL Development CI**, run **46184308694**, attempt **1**  
Event: `push`  
Branch: `chore/dev-workspace-auth-hardening`  
SHA: `965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5`  
Final GitHub status: **completed / failure**  
Final source-bound unified review: **BLOCKED**

Run: https://github.com/newjob215216-cmd/rahal/actions/runs/46184308694

| Workflow job | GitHub job ID | GitHub result | Evidence interpretation |
|---|---:|---|---|
| RAHAL Fast CI / `fast` | 141100651494 | **PASS** | Required ordinary Fast commands passed |
| RAHAL Component CI / `component` | 141100651789 | **FAIL** | SQLite/native coverage explicitly **BLOCKED / NOT RUN** |
| RAHAL Integration CI / `integration` | 141100651722 | **PASS** | Selected integration checks **NOT APPLICABLE**, not a claim that application integration tests ran |
| `post-push-review` | 141101526571 | **FAIL** | Aggregate **BLOCKED** result deliberately exits nonzero |

Fast, Component and Integration are reusable jobs within this one workflow
run. Separate standalone run IDs are not invented for them. No run/job was
cancelled, and none remains active.

The Development wrapper has the exact branch push filter and no path filter.
Scheduled Regression and U2 Qualification Readiness have no push trigger and
were not dispatched. No workflow definition or repository setting changed.

## Fast details

All eight recorded commands and frozen dependency installation returned zero:

1. `pnpm run typecheck`
2. `pnpm --filter @workspace/api-server run typecheck:historical-health`
3. `pnpm --filter expo-location run lint`
4. `pnpm run verify:architecture`
5. `python3 scripts/ci/sync_skills.py --check`
6. `node scripts/ci/validate.mjs`
7. Maintained source-manifest tooling regressions: **16 passed**.
8. Complete CI tooling regressions: **66 passed**.

The measured ordinary CI toolchain was Node `v22.23.5`, pnpm `10.26.1`,
Python `3.12.3`. It is explicitly not the frozen native qualification runtime.
Compilation and these 82 tooling tests are not native component acceptance.

The previous approved full R5 fixture receipt remains 30/30 for its exact
source/runtime inputs. It was not repeated locally or relabelled as hosted
native CI execution.

## Component failure: source-bound triage

**Observed symptom:** GitHub's changed-component step exited 1.

Original log `component-job.log`, lines 240–241, states:

```text
BLOCKED: SQLite/native component coverage requires the approved 26.13.0 image, native build inputs and complete current qualification wiring; never substituted by Node 22 tests.
Process completed with exit code 1.
```

The original artifact `component-blocked-0.json` records:

* `status=BLOCKED_NOT_RUN`
* `classification=Runtime Failure`
* `classification_disposition=BLOCKED`
* `UNIT_CLOSED=false`, U2 OPEN, U3/U4 NOT ACTIVATED.

**Proven technical cause:** The pushed paths select native coverage, and
`scripts/ci/run.py:206–207` records the explicit prerequisite blocker.
The measured Node 22 ordinary CI tooling does not substitute for the required
Node 26.13.0 native path. This proves the CI policy refusal, not a newly
discovered application assertion defect or an independently probed inventory
of every possible hosted executable.

**Classification:** Runtime Failure / BLOCKED / NOT RUN. The blocker and its
policy cause are confirmed; native correctness/acceptance remains unexecuted.
Do not change that into PASS or infer a production defect from exit code alone.

**Remaining dependency:** An accepted, source-bound native CI/qualification
execution arrangement with approved exact runtime/support identities, actual
native build inputs and current authorized wiring. Local fixture success is
not that contract. Current instructions authorize no repair, substitution,
dispatch or qualification attempt.

There is no concurrency/race evidence and no such claim.

## Post-push failure and independent review

The post-push aggregation was delivered successfully despite its nonzero job
result. Its published report is **BLOCKED**, not missing or silently successful.
`scripts/ci/post_push.py:334` returns nonzero whenever the aggregate is not PASS.
This is a consequence of the native blocker, not a separate proven compiler
or aggregation defect.

All four original GitHub artifacts were downloaded through the connected
integration:

| Artifact | ID |
|---|---:|
| Fast raw receipts/logs | 15279046699 |
| Component raw receipts/blocker | 15279275956 |
| Integration selection/receipts | 15279291644 |
| Unified Post-Push Review | 15278429514 |

Each downloaded archive exactly matched GitHub's advertised byte size and
SHA-256 digest. All internal checksum ledgers were independently verified.
The complete attempt-level workflow log archive and individual job logs are
also included.

The unchanged existing `scripts/ci/post_push.py` verifier reconstructed the
report offline from those original artifacts and actual job metadata, using
the recorded push base rather than trusting the report's own selection.

**The reconstructed JSON and rendered Markdown exactly equal the published
unified report.** Its source SHA/tree, lockfile hash, per-job source inventories,
command selections, logs, test counts, worker IDs and attempt all matched.
No evidence-integrity issue was found. This comparison uses the repository's
existing verifier, not a replacement acceptance engine. API transport replaced
only the documented CLI retrieval transport; no credential was exported.

## Preservation and remaining manual action

* Local HEAD, committed tree, branch and index checksum/entries/flags unchanged.
* All **4,784** eligible source entries unchanged; worktree remains clean.
* Exact eleven-file candidate preserved inside the full outgoing history.
* No implementation, stage, new commit, force-push, merge, reset, rebase,
  branch switch, Git workaround, workflow/settings edit, deployment, migration,
  API restart, live database/R2 access or qualification operation.
* Exactly one actual Git push. Zero repair cycles, dispatches or reruns.
* Main remained `f53eabb3c6a552b603d9d169a146281a765d2f86`.

**No manual Git Pane push or manual Actions lookup is necessary.** Publication
and retrieval are complete. Native CI remains blocked and would require a
separate approved scope/input resolution before further engineering/execution.
No such work was started.

**R3/R4/R5/U2 remain OPEN. U3/U4 remain inactive.** Application admission stays
CLOSED, native materialization REFUSED, capacity NOT_RESERVED and accounting
incomplete. CI success would not independently close those gates; this CI run
did not achieve overall success.
