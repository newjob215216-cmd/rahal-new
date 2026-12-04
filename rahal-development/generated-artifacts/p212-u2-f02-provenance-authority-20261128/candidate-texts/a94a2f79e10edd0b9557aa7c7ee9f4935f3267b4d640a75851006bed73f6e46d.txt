# RAHAL Umbrella Baseline — Task #14 evidence

## Result

Local baseline reconciliation, operating protocol, eighth skill and focused
verification are complete. Explicit staging for the Owner-authorized ordinary
development push was refused by the Replit Git write guard before an index lock
could be created. No guard was overridden. There is no new GitHub commit, CI run
or unified Post-Push Review from this task.

| Authority | Permitted operation | Disposition |
|---|---|---|
| Project Owner Master Directive §§1–2 | Preserve and reconcile source; create a new Umbrella Baseline rather than stopping on historical SHA mismatch. | Reconciled and sealed. |
| Master Directive §§5–6 and the accepted Task #14 plan | Keep the active P2.12 unit open; update one existing protocol and add the eighth skill and exact mirror. | Implemented and locally verified. |
| Master Directive §§7–9 and the Owner's dependency revision | Develop in the current Main Version workspace, commit and ordinary push only to development when safe; do not use isolated copies or parallel builds. | Local implementation stayed in this workspace. Git staging was blocked; no commit or push. |
| Master Directive §§3–4, §§8–9 and the accepted dependency graph | Shared stabilization, unified CI implementation and account deletion are separate later tasks. | Left untouched; no inference of completed product or CI work. |
| Master Directive §§5, 7 and the explicit Health/U2 restrictions | Preserve Health V9 and native/gate boundaries. Never push Main, deploy or run production operations. | No protected or runtime source changed; no deployment, migration, live database/R2 access, service restart, or native qualification. |

## Reconciliation and identity

- Repository: `newjob215216-cmd/rahal`.
- Replit workspace: current Main Version, direct implementation; this is not the GitHub `main` branch.
- Git branch: `chore/dev-workspace-auth-hardening`.
- Local HEAD: `0578ae0c74b32ba9d275899885f1db27107f8e06`.
- Committed tree: `bf5f18ca3a7bc32f34c961e7f206a499a47fd9de`.
- GitHub development, before and after: `9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4`.
- GitHub Main, before and after: `f53eabb3c6a552b603d9d169a146281a765d2f86`.
- Reconciled Umbrella fingerprint: `93b6908d89d562b12ea2a6076ca83408dd5d178ab9035bd2b51187da9c49732f`.
  This is an SHA-256 over the documented canonical JSON inputs, not a Git commit
  ID, raw index hash or claim of completed qualification.

The historical development tip is the direct parent of the current local HEAD.
The intervening commit contains exactly the 30 previous stabilization paths.
Each of those files matches both its previous archive hash and the live HEAD
blob; no competing byte version or semantic overlap was found. There were no
pre-existing staged, unstaged or nonignored untracked changes to merge.
`prior-reconciliation.json` gives a disposition for every path.
`candidate-umbrella.json` binds the final local unstaged candidate separately.

The pre-edit evidence directory contains the locally available 100-commit
graph (including reflog reachability), refs, tree and index entries, raw
staged/unstaged diffs, empty untracked inventory, previous-package binding,
Owner directive and source manifest volumes. Files were sealed with SHA-256
and read-only permissions, not a claim of tamper-proof storage. The manifest
covers 4,673 source paths before edits and 4,675 afterward, without changing
the existing per-volume limits. The tracked `.npmrc` was excluded according
to the existing credential filename policy; its contents were not read.
Git path/status and changed-path comparison separately verify it did not change.

### Checkpoint and index evidence

Replit documents checkpoint History and File History as workspace UI features.
This audit did not roll back or change checkpoint state. Locally available
Git evidence includes the `refs/replit/agent-ledger` ref
`c11d595bb2af81cc3dd407945a23d7a9005854b7`: its tree is exactly the live HEAD
tree, and the live HEAD is its second parent. The local reflog records both
references updated at 2026-11-24 01:19:07 UTC. This confirms Git-level lineage,
not a UI checkpoint's ID, an individual author, or complete file history.
UI-only checkpoint/file-history records were not available to this audit.

The current index is valid v2/SHA-1 with exactly 4,674 stage-zero entries,
one `TREE` cache extension, no intent-to-add, assume-valid or skip-worktree
flags, and no unmerged entries. Every staged mode, object ID and path matches
HEAD. There was no staged diff at entry or after the refused staging command.

Historical index SHA-256 values `d6f6017f…` and `0a9c6594…` are present in the
prior evidence, but the corresponding raw files are unavailable. Current index
SHA-256 is `9ad6e607549d43f549501adcc8971c1f5a596810da81027146be8bb761b6eef3`
before and after this work. The historical checksum change cannot be exactly
reconstructed or attributed to a stat-cache refresh, extension refresh, or
Replit/Git writer. Evidence establishes current staged-content safety, not
historical byte equality. No corrective index operation was attempted.

## Scope and validation

The operating protocol lives in `replit.md`; `AGENTS.md` points to it instead of
maintaining a competing body. The protocol requires a pre-edit identity check,
selective skill loading, explicit authorization by operation, seven verified
routing cases, protected product boundaries and a bounded session-only CI
handoff. `rahal-dev-loop` is the eighth canonical skill, with an exact generated
GitHub mirror. The ignore policy continues to exclude other agent files.

Selected: Owner Authority and Baseline/Git Integrity for scope and preservation;
Gate Slicer for sequencing; Independent Verification for source/evidence;
CI Test Orchestration and Test Failure Triage for scoped validation and historical
failures; and P2.12 U2 SQLite Native for protected boundaries. All seven
existing canonicals were available and remain byte-identical to the pre-edit
manifest and to their mirrors. Skill authoring, Replit diagnostics/documentation
and task-execution/follow-up guidance were also consulted as applicable.

| Check | Result |
|---|---|
| Exact canonical/mirror comparison | 8 exact matches |
| Static routing, workflow YAML, commands and action pins | 7 routing cases, 5 workflows, 2 actions and 30 command references verified |
| CI tooling regression | 48 passed after fixing the fixture's obsolete seven-skill expectation; first failure preserved |
| Source-manifest regression | 16 passed |
| Candidate source manifest | Both disjoint volumes verify with no differences |
| Git whitespace and protected-path review | Passed; 7 modifications and 2 additions, only engineering instructions/tooling |
| Existing application or native suites | Not repeated; no relevant source change, no qualification |
| GitHub Actions from this candidate | Not run: no development push |

The bundle includes source for all nine task paths, seven before-images,
the local source diff, complete outgoing candidate (nine task paths plus the
30 inherited paths), raw check/guard evidence, final branch and Git identity,
and SHA-256 sums. The GitHub Actions architecture and unified report were not
implemented here. Task #15 (Stabilize shared application foundations) and
Task #17 (Automate development CI feedback) cover the outstanding local and
CI work. Task #16 (Complete account deletion lifecycle) remains downstream
of both. No duplicate follow-ups were proposed.

**P2.12:** U2 OPEN, U3/U4 NOT ACTIVATED, native Runtime Failure / BLOCKED / NOT
RUN. Health V9, Health V2, Task #8, Phase 1/2 and application admission/native
materialization/capacity/accounting boundaries were not changed.
