# RAHAL Engineering Acceleration Kit — adapted installation

## Authority

Installed following the Owner's explicit “Adapt and install” approval.
The supplied kit was a proposal, not authority to change application code,
create branches or activate CI. This adaptation preserves direct-Main
development and all existing engineering gates.

Original input:
`attached_assets/RAHAL_Engineering_Acceleration_Kit_1795464244768.zip`.
The original archive and historical evidence remain unchanged.

## Contents

- `replit.md`: the canonical Agent Operating Protocol and routing matrix.
- `AGENTS.md`: entry point to the canonical protocol.
- `.agents/skills/{owner-authority,baseline-and-git-integrity,gate-slicer,ci-test-orchestration,independent-verification,p212-u2-sqlite-native,test-failure-triage,rahal-dev-loop}/SKILL.md`: eight Owner-approved canonical procedures.
- `.github/copilot-instructions.md` and `.github/skills/`: review instructions and exact generated mirrors; never maintain separate bodies manually.
- This directory: task, gate-evidence and U2 breakdown templates.
- `scripts/rahal_source_manifest.py`: guarded working-snapshot creation/verification.
- `scripts/tests/test_rahal_source_manifest.py`: isolated tooling regressions; no application, database or provider execution.

## Adaptations

- Removed mandatory isolated branches, Agent Tasks and PR integration. Continue
  in the current Owner-designated Main Version workspace without Git writes.
- Replaced stale A40.20 continuity with clearly historical A40.22 continuity.
  The actual latest Owner directive and live source always govern.
- Retained separate source/build/test/runtime/qualification/closure evidence.
- CI instructions do not authorize CI creation. Replit execution does not use
  Docker or containers; separately authorized external CI needs its own runner
  and disposable-service discovery.
- The manifest refuses overwrite, suppresses optional Git writes, disables
  filesystem-monitor/untracked-cache refresh, records branch/HEAD/tree/index
  and redacted remotes, and compares file type, mode, size and content.
- No application implementation, gate qualification, CI workflow or runtime
  configuration is installed by this kit.

## Manifest usage

Choose a **new**, Git-ignored path inside this repository:

```sh
python3 scripts/rahal_source_manifest.py create \
  --output generated-artifacts/engineering-kit/unique-snapshot.json \
  --scope replit.md --scope AGENTS.md --scope docs/engineering \
  --scope .agents/skills --scope .github \
  --scope scripts/rahal_source_manifest.py \
  --scope scripts/tests/test_rahal_source_manifest.py
python3 scripts/rahal_source_manifest.py verify \
  --manifest generated-artifacts/engineering-kit/unique-snapshot.json
python3 -B -m unittest discover -s scripts/tests \
  -p 'test_rahal_source_manifest.py'
```

Creation fails if the output already exists, including a dangling symlink.
Outputs must be inside the repository, ignored by Git, outside `.git`, and
have no symlink parents. No commit is required or created.

The tool hashes regular source files and records symlink targets without
following them. It records missing tracked files. It excludes uploaded assets,
generated outputs, dependencies, Git internals and recognized credential
and database filenames **before reading their contents**. Excluded paths and policy are
recorded: this is a scoped source snapshot, not a whole-filesystem backup.
The ignore policy permits only the eight canonical skill files. The manifest's
existing `.agents/skills/*/SKILL.md` rule covers them, but not private agent memory
or profiles. CI's existing `.agents/skills` scope covers the development-loop
skill; no second source-manifest or mirror system is used.
Unknown secret filenames cannot be recognized automatically; review the path
inventory before using this tool in a repository that stores secrets in source.

Files exceeding 64 MiB or a total source budget of 256 MiB are refused, not
silently omitted. Unsupported file types/submodules, symlinked parents,
unmerged index entries and detected per-file or repository-identity/status
changes during collection are refused. This is not an atomic filesystem
snapshot; keep the selected source quiescent while collecting evidence.
Repeat `--scope` to select specific repository-relative files/directories;
verification reuses the manifest's recorded scope. Without it, all eligible
source is considered and a large repository can correctly exceed the budget.
The example snapshots this kit, not application source.
Verification does not execute code, contact a remote, or modify the manifest.

Exit codes: `0` exact scoped match; `1` source differences; `2` identical
scoped source but differing repository identity/state; `3` error/refusal.
Neither a snapshot nor a match proves Owner acceptance, runtime identity,
provider authority, qualification or unit closure.

## Operating procedure

Read the governing Owner directive, reconcile live provenance, identify
authorized paths and execute only authorized work. Use templates when useful;
they do not require creating task agents or replacing implementation with plans.
Preserve historical evidence and produce fresh evidence for changed inputs.

### Umbrella Baseline evidence

Capture a fresh, access-restricted snapshot in ignored `generated-artifacts/`
before edits. Use the read-only Git options in `baseline-and-git-integrity`.
Record repository/branch/HEAD/tree, locally available parent graph and refs,
remote development/Main verified through the existing authenticated session,
staged entries, flags/extensions and both staged and unstaged binary diffs.
Preserve reconstructable, approved untracked source bytes and hashes without
reading excluded credential/database files. Record exclusions, available local
checkpoint/ref evidence, the governing Owner directive and prior bundle hashes.
Never treat a Git reflog, snapshot label or timestamp as proof of a UI checkpoint
ID or of its author. Reconcile historical items path by path; do not overlay
archives. Seal the snapshot read-only with per-file checksums. This prevents
accidental rewriting; it is not tamper-proof storage.

Use the existing v2 source manifest and, if the aggregate budget is exceeded,
partition it into disjoint directory scopes. Preserve all part manifests.
Union the `files` maps, the `missing_paths` (sorted and unique), and exclusions
other than `outside explicit source scope`. Verify the parts against the same
repository state and retain the union as `source-manifest.json`.

The `rahal-umbrella-baseline-v1` fingerprint is SHA-256 of an ASCII JSON object,
serialized with sorted keys and comma/colon separators with no whitespace.
Use these inputs:

| Key | Value |
|---|---|
| `format`, `repository`, `branch`, `head`, `tree` | Format above and exact repository, branch, commit and committed tree identifiers. |
| `parent_commit_graph_sha256` | SHA-256 of sorted `git log --all --reflog --format='%H %P'` lines with LF separators and a final LF. |
| `staged_content_sha256` | SHA-256 of raw `git ls-files --stage -z` bytes. Compare modes, object IDs, stages and paths against HEAD independently. |
| `working_diff_sha256` | SHA-256 of raw `git diff --binary --no-ext-diff --no-textconv --` bytes. Retain the staged diff separately. |
| `untracked_manifest_sha256` | SHA-256 of the canonically serialized per-path untracked entries, using v2 manifest metadata and explicit exclusions. |
| `source_manifest_sha256` | SHA-256 of the canonically serialized union (`files`, `missing_paths`, `excluded_paths`). |
| `references` | Applicable decision/evidence identities, for example `owner_master_directive_sha256` and `prior_stabilization_package_sha256`. |

Retain the inputs alongside the fingerprint, observed index hash and remote
ref evidence. Timestamp and index file bytes are observations, not fingerprint
inputs. Insufficient historical index evidence is a provenance limit, not
permission to restore, refresh or rewrite the index.

## Failed CI investigations

Use `test-failure-triage` and `TEST_FAILURE_TRIAGE_TEMPLATE.md`. The existing
evidence collector now exports `triage-packet.json` and `triage-report.md`;
these are deterministic evidence, not proven root causes. The nine-category
taxonomy and explicit confidence are defined in the canonical skill.

Offline packet generation from previously downloaded, explicit evidence:

```sh
python3 -B scripts/ci/triage.py \
  --input generated-artifacts/engineering-triage/unique/input \
  --output generated-artifacts/engineering-triage/unique/new-report
```

Optional `triage-context.json` in that input supplies repository, branch, failed
commit/tree, workflow, run ID, attempt, job, step, source-verification step and
artifact references. Optional `workspace_head/tree/index/status` distinguish
the current investigation from the failed checkout. Only
these fields are used; private environment dumps are neither needed nor exported.
Missing values stay explicit. Existing output is refused. The command does not
run tests, contact GitHub, retry, repair or write Git state.

Fingerprints group repeated symptoms across packets while keeping per-run/source
records separate; use `duplicate_groups` in the same tooling module. A matching
fingerprint is not evidence of a common cause. No database or service is needed.
See `TEST_FAILURE_TRIAGE_RETROSPECTIVE.md` for the preserved first-run review.
