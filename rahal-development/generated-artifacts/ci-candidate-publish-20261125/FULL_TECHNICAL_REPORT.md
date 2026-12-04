# Reviewed CI candidate — Development publication and hosted verification

## Scope and authority

The Owner explicitly selected “Publish reviewed CI candidate.” This authorized
publication of the already committed three-file candidate, not new source
changes, another commit, GitHub Main publication or native qualification.

The existing authority, baseline/Git integrity, development-loop, CI
orchestration and independent-verification procedures governed this operation.
No additional task, agent, branch, workspace, feature or skill was created.

## Exact publication and source

- Repository: `newjob215216-cmd/rahal`
- Branch: `chore/dev-workspace-auth-hardening`
- Published/local HEAD: `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`
- Parent / previous Development: `9f75dc6a4a3640f408008e3f8a0d2e1131833273`
- Tree: `4a9d35b17a47ec077d67924e7cd82dd7e3a40e39`
- Main before/after: `f53eabb3c6a552b603d9d169a146281a765d2f86`
- Subject: `Update post-push review docs and CI test scripts`

The complete diff is byte-identical to the previously reviewed candidate:
SHA-256 `ccaf5f5c75e8ae14bedf67fa6f12e3aba25ddff4a16f5c3916dd50582a2bd81a`.
Exactly three paths, 22 added lines:

1. `scripts/ci/commands.json`: require existing historical no-emit compilation
   in hosted Fast CI.
2. `scripts/ci/test_tooling.py`: regression coverage for the command selection
   and the no-native-execution boundary.
3. `docs/engineering/POST_PUSH_REVIEW.md`: matching coverage documentation.

Before publication the working tree and staged diff were clean. Fresh source
manifests, local/remote refs, index/staged identities and before-images were
captured. The read-only existing preview revalidated the exact outgoing commit,
parent, tree, paths, diff and refs; reviewed plan SHA-256:
`013b8a361ab514ec7e02270380d1bd6f1bca478fc5b717e0c49c73afd9056e73`.

The existing `dev_feedback.py publish` runner executed one ordinary explicit
fast-forward push and verified its remote readback. Its actual command,
reviewed plan, source identities, raw push log and original evidence are
included under publication-and-hosted/.

No stage or commit operation was attempted. The prior denied staging operation
was not retried, overridden or bypassed. No alternate index or Git metadata
edit. Automatic Stage/Commit remains NOT PROVEN; this is another verified
publication of an existing reviewed commit.

## Exact hosted run and evidence

- Workflow: RAHAL Development CI
- Run: 45697699126
- Attempt: 1
- URL: https://github.com/newjob215216-cmd/rahal/actions/runs/45697699126
- Source commit/tree: exact published identity above.
- Review artifact: 15061562928
- Fast job: 139499313223, GitHub success
- Integration job: 139499313558, GitHub success
- Component job: 139499313684, GitHub failure due to the explicit native blocker
- Unified review: BLOCKED, not PASS.

The original current-attempt worker artifacts, receipt/log SHA-256 values,
source manifests, measured tooling, test counts and run/job identities were
validated and the unified report independently reconstructed. Published JSON
and Markdown exactly matched the reconstruction. All 2,071 reported regular
source-file hashes were independently checked against published Git blobs.
No source-inventory or evidence issues were reported.

Dependency lock SHA-256:
`c84bc59c5f26021ebdcecce9519ffb3dea75447baa45c6d54970596d12fc2c32`.
Every worker's frozen `--ignore-scripts` dependency installation passed. That
does not build or qualify native components.

## Actual check results

| Check | Result |
|---|---|
| Current API application typecheck | PASS: 132 roots, zero diagnostics |
| Current API test typecheck | PASS: 294 roots, zero diagnostics |
| Historical TypeScript | PASS: 2 roots, zero diagnostics |
| Other selected workspace typechecks | PASS |
| Existing lint | PASS |
| Architecture, generated API clients and validators | PASS |
| Eight canonical skill mirrors | PASS |
| CI static configuration | PASS |
| Fast worker | PASS |
| Integration worker | PASS |
| Component worker overall | BLOCKED by native coverage |

The historical command now actually ran on GitHub:

`pnpm --filter @workspace/api-server run typecheck:historical-health`

Receipt `fast-01.json`, exit 0, raw log:
`[historical] 2 root files; 0 diagnostics`.
No diagnostic filtering, suppression, exclusion or runtime qualification.

### Executed test counts

| Group | Passed |
|---|---:|
| Manifest tooling | 16 |
| CI tooling including the added regression | 66 |
| Map provider unit coverage | 38 |
| GPS | 23 |
| History | 5 |
| Health | 61 |
| Passport | 19 |
| Storage component tests | 54 |
| API base suite | 50 |
| API integration suite | 167 |
| Phase 14 | 13 |
| Phase 15 | 27 |
| Phase 16 | 19 |
| Phase 17 | 43 |
| Phase 18 | 7 |
| Motorcycle knowledge | 31 |
| Curated catalog | 4 |
| **Total executed** | **643** |

All 643 executed tests passed, with zero failed, skipped, todo or cancelled.
Integration commands account for 361 tests. These counts do not include native
tests that were explicitly NOT RUN. No unchanged local suites were rerun;
the hosted workflow ran its actual required selection after the authorized push.
Earlier local 66-test and 16-test receipts remain preserved, separately labeled.

## Reviewed native blocker

Observed symptom: the GitHub component worker reports failure even though its
54 storage tests passed. The verified unified review classifies component
coverage as BLOCKED, not a failed storage-test assertion.

Original native receipt:

```json
{
  "status": "BLOCKED_NOT_RUN",
  "classification": "Runtime Failure",
  "classification_disposition": "BLOCKED",
  "reason": "SQLite/native component coverage requires the approved 26.13.0 image, native build inputs and complete current qualification wiring; never substituted by Node 22 tests.",
  "UNIT_CLOSED": false,
  "U2": "OPEN",
  "U3": "NOT ACTIVATED",
  "U4": "NOT ACTIVATED"
}
```

This is a declared unmet native-coverage prerequisite, not evidence of an
attempted native build/runtime failure or of a failed ordinary storage test.
The ordinary CI toolchain cannot substitute for the approved qualification
environment. Availability of those prerequisites elsewhere is not established
by this run.

No retry, workflow dispatch, changed selection, weakened blocker or repair was
performed. The publication helper exited 1 because the verified review was
BLOCKED; its push succeeded. No automatic repair cycle was started. Native
coverage must remain blocked until the actual approved environment, inputs,
wiring and qualification requirements are satisfied with appropriate authority.

## Preservation and final state

Remote Development and local HEAD are synchronized at the candidate SHA.
The remote commit API independently confirms its exact tree and parent.
GitHub Main remained unchanged. Fresh before-source manifests verified
unchanged after publication; local HEAD/tree, index and staged entries were
preserved. Working tree is CLEAN. `git diff --check` passed.

No application or Health source changed in this operation. No Health
calculation, lock, SQL, retry, snapshot, authoritative history, schema or
migration source was modified. The hosted integration suites used their
authorized isolated test fixtures, not live RAHAL databases or providers.
No local API restart, deployment, production migration, live database/R2 call,
Main promotion or GitHub Main push.

Original historical source bytes, failed receipts and archived packages remain
unchanged. The approved annotation descendant and its provenance are now
published and the historical compiler command has fresh hosted evidence.
Provider/legal/backup evidence gaps for final external account erasure remain
unchanged; Task 16 completion is not claimed.

Final status: publication VERIFIED; historical compilation PASS; all executed
tests PASS; overall hosted review BLOCKED. U2 OPEN; U3/U4 NOT ACTIVATED.
This is not full stabilization PASS or native/unit closure.
