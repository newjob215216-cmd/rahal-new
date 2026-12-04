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

- `replit.md`: concise project-wide rules.
- `AGENTS.md`: shared agent contract.
- `.agents/skills/{owner-authority,baseline-and-git-integrity,gate-slicer,ci-test-orchestration,independent-verification,p212-u2-sqlite-native}/SKILL.md`: canonical project procedures.
- `.github/copilot-instructions.md` and `.github/skills/`: review instructions and pointers to canonical procedures; no duplicate skill bodies.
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
The repository's existing ignore policy excludes `.agents/skills/`. Those six
canonical skills are installed locally without changing that policy; the
manifest explicitly includes `.agents/skills/*/SKILL.md`, but not private agent
memory or profiles. The delivery ZIP includes their actual contents. Ordinary
Git status will not list these ignored files.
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
