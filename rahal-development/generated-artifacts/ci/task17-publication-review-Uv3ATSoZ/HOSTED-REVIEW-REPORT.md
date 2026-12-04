# RAHAL Task 17 — development synchronization and hosted evidence

## Publication

- Repository: `newjob215216-cmd/rahal`. Canonical configured origin: `https://github.com/newjob215216-cmd/rahal.git`. Effective workspace transport: `https://github.replit.internal/newjob215216-cmd/rahal.git`.
- Target: `refs/heads/chore/dev-workspace-auth-hardening`; one ordinary explicit fast-forward push, from `9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4` to `f2e92e38a4bea9300f36c29e0831b256c403b888` (tree `004b2e9b365291daf7ec90821b90275dc68a5793`).
- Owner-created candidate: 15 paths, 1,325 insertions, 34 deletions. Scope check compared every changed blob and candidate file mode with the existing 15-file archive. Existing commits match their prior source archives byte-for-byte. The complete linear history is four commits and 83 distinct paths, 4,011 insertions and 567 deletions. All per-commit changed paths and archive hashes are in `publication/outgoing-history.json`; the complete Git patch and exact path/status lists are included.
- GitHub Main stayed at `f53eabb3c6a552b603d9d169a146281a765d2f86`. Local branch, HEAD and tree stayed at the candidate and the worktree/index were clean after publication. No additional commit, rerun, dispatch, replay, repair, promotion, deployment or project source change was performed by this publication session.

## Same-commit hosted feedback

[RAHAL Development CI — 45393103308, attempt 1](https://github.com/newjob215216-cmd/rahal/actions/runs/45393103308/attempts/1) triggered by the push, ran all three workers, rendered the review, and uploaded the [unified artifact](https://github.com/newjob215216-cmd/rahal/actions/runs/45393103308/artifacts/14919752581). The verified report was independently reconstructed against the reviewed push base; it matches the published JSON and Markdown. A separate read-only handoff rebuilt byte-identical JSON without another Actions execution, without proof of push base in that handoff and without permission to repair. The CLI exited 1 for both handoffs because it verified FAIL, not because evidence was absent or invalid.

| Check | Recorded outcome | Original evidence |
|---|---|---|
| Fast | FAIL. `pnpm run typecheck` exited 2; 846 TypeScript diagnostic lines. Remaining Fast commands passed, including 65 tooling tests and 16 manifest tests. The diagnostic count matches the previously recorded baseline; this count is not a new cross-environment equivalence proof. | `handoff/raw/fast.zip`, `fast-00.log` |
| Component | BLOCKED. Pure checks passed 54/54. Native execution was NOT RUN because ordinary Node 22 CI does not meet the approved native runtime/build prerequisites. | `handoff/raw/component.zip`, `component-00.log`, `component-blocked-0.json` |
| Integration | FAIL. The primary API suite ran 132 tests: 128 passed, four failed. Two failures concern account-deletion expectations (Phase 8 and 12); two concern protected Health request/concurrency assertions (Phase 9). The other eight integration commands passed. Root cause is not inferred from these assertions. | `handoff/raw/integration.zip`, `integration-01.log` |

The unified workflow is operational; the application CI result is FAIL. No automatic repairs were taken: the current authorization is synchronization only, and this run includes protected Health findings and a blocked native route. U2 stays OPEN, U3/U4 stay inactive, and this run is not native qualification.
